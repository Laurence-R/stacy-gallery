// Path-traced light bake: reads the scene from bake.mjs, writes six floats per texel: RGB straight from the lamps, then RGB bounced off the room (1 = fully lit white).
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V;
static inline V v(float x,float y,float z){V r={x,y,z};return r;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} static inline V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline V norm(V a){return mul(a,1/sqrtf(dot(a,a)));}
typedef struct{int ax;float c,a0,a1,b0,b1;V alb;}Rect; typedef struct{float lo[3],hi[3];V alb;}Box;
typedef struct{V p,d;float i,ci,co,j;V col;}Spot; typedef struct{float x0,x1,z0,z1,y,le;}Pan;
typedef struct{V o,u,w;int nu,nv;}Surf;
static Rect R[600];static Box B[400];static int nM;static float GL[3]={1e9f,1e9f,1e9f},GH[3]={-1e9f,-1e9f,-1e9f}; /* boxes past nM (easel, stool) share one outer box */
static Spot L[80];static Pan P[10];static Surf S[400];static int nR,nB,nL,nP,nS;
typedef struct{float lo[3],h;int n[3];unsigned char*v;}Vox; /* the studio's furniture as small cubes: r, g, b, filled */
static Vox X[4];static int nX;
static float vox(Vox*g,const float*O,const float*D,const float*I,float best,V*n,V*alb){
  float t0=1e-4f,t1=best;int ax=-1;for(int k=0;k<3;k++){float a=(g->lo[k]-O[k])*I[k],b=(g->lo[k]+g->n[k]*g->h-O[k])*I[k];if(a>b){float t=a;a=b;b=t;}if(a>t0){t0=a;ax=k;}if(b<t1)t1=b;if(t0>t1)return -1;}
  int c[3],st[3];float tm[3],td[3];for(int k=0;k<3;k++){float q=(O[k]+D[k]*t0-g->lo[k])/g->h;c[k]=(int)floorf(q);if(c[k]<0)c[k]=0;if(c[k]>=g->n[k])c[k]=g->n[k]-1;st[k]=D[k]>0?1:-1;td[k]=fabsf(g->h*I[k]);tm[k]=(g->lo[k]+(c[k]+(D[k]>0))*g->h-O[k])*I[k];}
  int skip=ax<0?2:0;float t=t0; /* a ray that starts inside leaves the cubes it starts in */
  for(;;){unsigned char*q=g->v+4*((size_t)(c[2]*g->n[1]+c[1])*g->n[0]+c[0]);if(q[3]){if(!skip){if(ax<0)ax=0;*alb=v(q[0]/255.f,q[1]/255.f,q[2]/255.f);float s=D[ax]>0?-1:1;*n=v(ax==0?s:0,ax==1?s:0,ax==2?s:0);return t;}skip--;}else skip=0;
    int k=tm[0]<tm[1]?(tm[0]<tm[2]?0:2):(tm[1]<tm[2]?1:2);t=tm[k];if(t>=t1)return -1;c[k]+=st[k];if(c[k]<0||c[k]>=g->n[k])return -1;tm[k]+=td[k];ax=k;}}
static inline float rnd(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return (*s>>8)*(1.f/16777216.f);}
// nearest hit; returns t, fills normal and albedo
static float hit(V o,V d,float tmax,V*n,V*alb,int any){
  float O[3]={o.x,o.y,o.z},D[3]={fabsf(d.x)<1e-7f?1e-7f:d.x,fabsf(d.y)<1e-7f?1e-7f:d.y,fabsf(d.z)<1e-7f?1e-7f:d.z},I[3]={1/D[0],1/D[1],1/D[2]};float best=tmax;int f=0;
  for(int i=0;i<nR;i++){Rect*r=&R[i];int a=r->ax,b=(a+1)%3,c=(a+2)%3;float t=(r->c-O[a])*I[a];if(!(t>1e-4f&&t<best))continue;float p=O[b]+t*D[b],q=O[c]+t*D[c];
    if(p<r->a0||p>r->a1||q<r->b0||q>r->b1)continue;if(any)return t;best=t;f=1;*alb=r->alb;float s=D[a]>0?-1:1;*n=v(a==0?s:0,a==1?s:0,a==2?s:0);}
  int gB=nB;if(nM<nB){float t0=1e-4f,t1=best;for(int k=0;k<3;k++){float a=(GL[k]-O[k])*I[k],b=(GH[k]-O[k])*I[k];if(a>b){float t=a;a=b;b=t;}if(a>t0)t0=a;if(b<t1)t1=b;}if(t0>t1)gB=nM;}
  for(int i=0;i<gB;i++){Box*x=&B[i];float t0=1e-4f,t1=best;int ax=-1;for(int k=0;k<3;k++){float a=(x->lo[k]-O[k])*I[k],b=(x->hi[k]-O[k])*I[k];if(a>b){float t=a;a=b;b=t;}if(a>t0){t0=a;ax=k;}if(b<t1)t1=b;if(t0>t1)break;}
    if(t0>t1||ax<0)continue;if(any)return t0;best=t0;f=1;*alb=x->alb;float s=D[ax]>0?-1:1;*n=v(ax==0?s:0,ax==1?s:0,ax==2?s:0);}
  for(int i=0;i<nX;i++){float t=vox(&X[i],O,D,I,best,n,alb);if(t>0){if(any)return t;best=t;f=1;}}
  return f?best:-1;}
static V direct(V p,V n,unsigned*s,float cap){V e=v(0,0,0),nn,al;
  for(int i=0;i<nP;i++){Pan*q=&P[i];V t=v(q->x0+(q->x1-q->x0)*rnd(s),q->y,q->z0+(q->z1-q->z0)*rnd(s));V d=sub(t,p);float r2=dot(d,d),r=sqrtf(r2);d=mul(d,1/r);float c=dot(d,n);if(c<=0||d.y<=0)continue;
    float w=c*d.y/r2*(q->x1-q->x0)*(q->z1-q->z0)*q->le/M_PI;if(w>cap)w=cap;if(w<1e-5f)continue;if(hit(p,d,r-.02f,&nn,&al,1)>0)continue;e=add(e,v(w,w,w*.985f));}
  for(int i=0;i<nL;i++){Spot*l=&L[i];V t=add(l->p,v((rnd(s)-.5f)*l->j,(rnd(s)-.5f)*l->j*.5f,(rnd(s)-.5f)*l->j));V d=sub(t,p);float r2=dot(d,d),r=sqrtf(r2);d=mul(d,1/r);float c=dot(d,n);if(c<=0)continue;
    float k=-dot(d,l->d);if(k<=l->co)continue;float a=k>=l->ci?1:(k-l->co)/(l->ci-l->co);a=a*a*(3-2*a);float w=l->i*a*c/r2/M_PI;if(w<1e-5f)continue;if(hit(p,d,r,&nn,&al,1)>0)continue;e=add(e,mul(l->col,w));}
  return e;}
static V cosdir(V n,unsigned*s){float u=rnd(s),p=6.2831853f*rnd(s),r=sqrtf(u),z=sqrtf(1-u);V a=fabsf(n.x)>.5f?v(0,1,0):v(1,0,0);V t=norm(cross(n,a)),b=cross(n,t);return add(add(mul(t,r*cosf(p)),mul(b,r*sinf(p))),mul(n,z));}
// light arriving at p on a surface that faces n: straight from the lamps in e0, after bouncing in e
static void gather(V p,V n,unsigned*sd,V*e0,V*e){V nn=n,th=v(1,1,1);
  for(int b=0;b<5;b++){if(b)*e=add(*e,had(th,direct(p,nn,sd,1.2f)));else *e0=add(*e0,direct(p,nn,sd,20.f));if(b==4)break;V d=cosdir(nn,sd),m,al;float t=hit(p,d,100,&m,&al,0);if(t<0)break;th=had(th,al);if(b>1){float pr=fmaxf(th.x,fmaxf(th.y,th.z));if(rnd(sd)>pr)break;th=mul(th,1/pr);}p=add(add(p,mul(d,t)),mul(m,.0015f));nn=m;}}
int main(int c,char**a){int spp=atoi(a[3]);FILE*f=fopen(a[1],"r");char k[8];
  while(fscanf(f,"%7s",k)==1){
    if(k[0]=='R'){Rect*r=&R[nR++];fscanf(f,"%d %f %f %f %f %f %f %f %f",&r->ax,&r->c,&r->a0,&r->a1,&r->b0,&r->b1,&r->alb.x,&r->alb.y,&r->alb.z);}
    else if(k[0]=='B'||k[0]=='G'){Box*b=&B[nB++];if(k[0]=='B')nM=nB;fscanf(f,"%f %f %f %f %f %f %f %f %f",b->lo,b->hi,b->lo+1,b->hi+1,b->lo+2,b->hi+2,&b->alb.x,&b->alb.y,&b->alb.z);if(k[0]=='G')for(int j=0;j<3;j++){GL[j]=fminf(GL[j],b->lo[j]);GH[j]=fmaxf(GH[j],b->hi[j]);}}
    else if(k[0]=='L'){Spot*l=&L[nL++];fscanf(f,"%f %f %f %f %f %f %f %f %f %f %f %f %f",&l->p.x,&l->p.y,&l->p.z,&l->d.x,&l->d.y,&l->d.z,&l->i,&l->ci,&l->co,&l->col.x,&l->col.y,&l->col.z,&l->j);}
    else if(k[0]=='P'){Pan*p=&P[nP++];fscanf(f,"%f %f %f %f %f %f",&p->x0,&p->x1,&p->z0,&p->z1,&p->y,&p->le);}
    else if(k[0]=='S'){Surf*s=&S[nS++];fscanf(f,"%f %f %f %f %f %f %f %f %f %d %d",&s->o.x,&s->o.y,&s->o.z,&s->u.x,&s->u.y,&s->u.z,&s->w.x,&s->w.y,&s->w.z,&s->nu,&s->nv);}
  }fclose(f);fprintf(stderr,"%d rects %d boxes %d spots %d panels %d surfaces\n",nR,nB,nL,nP,nS);
  float*pt=0;int np=0;{FILE*q=fopen(a[4],"rb");int m;fread(&m,4,1,q);for(;nX<m;nX++){Vox*x=&X[nX];fread(x->lo,4,3,q);fread(&x->h,4,1,q);fread(x->n,4,3,q);size_t z=(size_t)x->n[0]*x->n[1]*x->n[2]*4;x->v=malloc(z);fread(x->v,1,z,q);}fread(&np,4,1,q);pt=malloc(np*24);fread(pt,24,np,q);fclose(q);}
  FILE*g=fopen(a[2],"wb");
  for(int i=0;i<nS;i++){Surf s=S[i];V n=norm(cross(s.u,s.w));int N=s.nu*s.nv;float*buf=malloc(N*24);
    #pragma omp parallel for schedule(dynamic,16)
    for(int k=0;k<N;k++){unsigned sd=(i*7919u+k)*2654435761u+12345u;if(!sd)sd=1;for(int z=0;z<4;z++)rnd(&sd);V e=v(0,0,0),e0=v(0,0,0);int x=k%s.nu,y=k/s.nu;
      V c0=add(s.o,add(mul(s.u,(x+.5f)/s.nu),add(mul(s.w,(y+.5f)/s.nv),mul(n,.002f))));int in=0;
      for(int b=0;b<nB;b++)if(c0.x>B[b].lo[0]&&c0.x<B[b].hi[0]&&c0.y>B[b].lo[1]&&c0.y<B[b].hi[1]&&c0.z>B[b].lo[2]&&c0.z<B[b].hi[2])in=1;
      if(in){for(int j=0;j<6;j++)buf[k*6+j]=-1;continue;}
      for(int q=0;q<spp;q++){V p=add(s.o,add(mul(s.u,(x+rnd(&sd))/s.nu),add(mul(s.w,(y+rnd(&sd))/s.nv),mul(n,.002f))));gather(p,n,&sd,&e0,&e);}
      buf[k*6]=e0.x/spp;buf[k*6+1]=e0.y/spp;buf[k*6+2]=e0.z/spp;buf[k*6+3]=e.x/spp;buf[k*6+4]=e.y/spp;buf[k*6+5]=e.z/spp;}
    fwrite(buf,24,N,g);free(buf);}
  float*o=malloc(np*24);int sp=spp*2;
  #pragma omp parallel for schedule(dynamic,64)
  for(int k=0;k<np;k++){float*q=pt+k*6;unsigned sd=(k+77u)*2654435761u+999u;if(!sd)sd=1;for(int z=0;z<4;z++)rnd(&sd);V n=v(q[3],q[4],q[5]),p=add(v(q[0],q[1],q[2]),mul(n,nX?X[0].h*1.5f:.002f)),e=v(0,0,0),e0=v(0,0,0);for(int s=0;s<sp;s++)gather(p,n,&sd,&e0,&e);o[k*6]=e0.x/sp;o[k*6+1]=e0.y/sp;o[k*6+2]=e0.z/sp;o[k*6+3]=e.x/sp;o[k*6+4]=e.y/sp;o[k*6+5]=e.z/sp;}
  fwrite(o,24,np,g);fclose(g);return 0;}
