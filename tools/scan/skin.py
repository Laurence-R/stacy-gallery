import numpy as np,cv2,pickle,sys,io,contextlib,trimesh
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
OBJ=sys.argv[1];OUT=sys.argv[2];U=.155            # one scene unit in metres: a terrazzo floor tile is 1.95 units and 30.3 cm
D=pickle.load(open(f'/tmp/r/{OBJ}.pkl','rb'));K,V=D['K'],D['V'];T=[]   # tiles: name, grid of points (h,w,3), normals
def tile(n,a,b,c,d,den,out=None,kind='g',nu=None):   # quad a-b (u) / d-c, bilinear
    a,b,c,d=map(np.asarray,(a,b,c,d));w=max(6,int(max(np.linalg.norm(b-a),np.linalg.norm(c-d))*den));h=max(6,int(max(np.linalg.norm(d-a),np.linalg.norm(c-b))*den))
    N=np.cross(b-a,d-a);N=N/np.linalg.norm(N)
    if out is not None and N@(a-out)<0:return tile(n,b,a,d,c,den,out,kind)
    u=((np.arange(w)+.5)/w)[None,:,None];v=((np.arange(h)+.5)/h)[:,None,None];P=(a*(1-u)+b*u)*(1-v)+(d*(1-u)+c*u)*v
    T.append(dict(n=n,P=P,N=np.broadcast_to(N,P.shape),quad=(a,b,c,d),k=kind))
def box(n,c,den,kind='g',skip=()):
    m=c.mean(0)
    for i,f in enumerate([(0,1,2,3),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]):
        if i not in skip:tile(f'{n}{i}',*[c[j] for j in f],den,m,kind)
extra=[]
if OBJ=='easel':
    with contextlib.redirect_stdout(io.StringIO()):
        sys.argv=['x'];from easel_parts import *;Pt=parts()
    w3=lambda L:o+np.asarray(L)@A
    for n,c in Pt.items():box(n,w3(c),150,'w' if n in('rod','block') else 'g')
    pegs=[]
    for f,a,b in(('0009',(428.8,1422.7),(470,1473)),('0009',(715,1223),(770.8,1258))):
        s=un(f,a,2,0.);best=min(np.linspace(-1.2,-.1,45),key=lambda t:np.hypot(*(proj(o+np.array([[s[0],s[1],t]])@A,f)[0]-b)));e=s+[0,0,best];pegs.append((s+[0,0,.1],e))
        print('peg',s,best)
else:
    with contextlib.redirect_stdout(io.StringIO()):
        src=open('/tmp/r/stool_draw.py').read().split('def draw')[0];exec(src)
    for l in 'ABCD':box(l,np.r_[O[l][0],O[l][1]],150,'w')
    for i,b in enumerate(bars):box(f'bar{i}',np.asarray(b),150,'w',(0,1))
    cx,cy,rr,zt,rd=seat;rd=.13;R0=rr-rd*.75
    X=lambda x,y,z:np.stack(np.broadcast_arrays(x,y,z),-1).astype(float)
    n=560;g=((np.arange(n)+.5)/n*2-1)*R0;gx,gy=np.meshgrid(g,g);P=X(cx+gx,cy+gy,zt);T.append(dict(n='top',P=P,N=np.broadcast_to([0,0,1.],P.shape),k='w',quad=None,disc=True))
    NS=8;prof=[(np.sin(b),np.cos(b)) for b in np.linspace(0,np.pi,40)]
    th_=lambda t:(np.cos(t),np.sin(t))
    for i in range(NS):
        t=(i+(np.arange(110)+.5)/110)/NS*2*np.pi;b=((np.arange(44)+.5)/44)*np.pi;tt,bb=np.meshgrid(t,b);sx=lambda b:R0+rd*.75*np.sin(b)
        P=X(cx+sx(bb)*np.cos(tt),cy+sx(bb)*np.sin(tt),zt-rd+rd*np.cos(bb));N=X(np.sin(bb)*np.cos(tt),np.sin(bb)*np.sin(tt),np.cos(bb));T.append(dict(n=f'rim{i}',P=P,N=N,k='w',quad=None,rim=i))
# ---- depth maps of the model itself, half size
S=.5
def tris():
    L=[]
    for t in T:
        if t['quad']:a,b,c,d=t['quad'];L.append((a,b,c,d))
        else:
            P=t['P'];st=(40,40) if t.get('disc') else (4,10);h,w=P.shape[:2];I=list(range(0,h-1,st[0]))+[h-1];J=list(range(0,w-1,st[1]))+[w-1]
            for i,i2 in zip(I,I[1:]):
                for j,j2 in zip(J,J[1:]):
                    if t.get('disc') and np.hypot(*(P[(i+i2)//2,(j+j2)//2,:2]-[cx,cy]))>R0:continue
                    L.append((P[i,j],P[i,j2],P[i2,j2],P[i2,j]))
    return np.array(L)
Q=tris()
def cam(n):
    r,t=V[n];im=cv2.imread(f'/tmp/r/{OBJ}_u/{n}');z=np.full((960,540),1e9,np.float32);c=Q@r.T+t;yy,xx=np.mgrid[0:960,0:540]
    for q in c:
        if q[:,2].min()<.3:continue
        p=(q[:,:2]/q[:,2:]*K[0,0]+K[:2,2])*S;x0,y0=np.maximum(np.floor(p.min(0)).astype(int)-1,0);x1,y1=np.ceil(p.max(0)).astype(int)+2
        if x0>=540 or y0>=960 or x1<=0 or y1<=0:continue
        m=np.zeros((min(y1,960)-y0,min(x1,540)-x0),np.uint8);cv2.fillConvexPoly(m,np.int32(np.round((cv2.convexHull(p.astype(np.float32))[:,0]-[x0,y0])*16)),1,shift=4)
        G=np.c_[p,np.ones(4)];co,*_=np.linalg.lstsq(G,1/q[:,2],rcond=None);iz=co[0]*xx[y0:y0+m.shape[0],x0:x0+m.shape[1]]+co[1]*yy[y0:y0+m.shape[0],x0:x0+m.shape[1]]+co[2]
        zz=np.where((m>0)&(iz>1e-3),1/np.maximum(iz,1e-3),1e9);sl=z[y0:y0+m.shape[0],x0:x0+m.shape[1]];np.minimum(sl,zz,out=sl)
    far=cv2.dilate(z,np.ones((3,3)));near=cv2.erode(z,np.ones((3,3)))
    g=cv2.cvtColor(im,cv2.COLOR_BGR2GRAY);sh=np.sqrt(cv2.Laplacian(g,cv2.CV_32F)[300:1700].var());hsv=cv2.cvtColor(cv2.GaussianBlur(im,(0,0),1),cv2.COLOR_BGR2HSV)
    return n,im,near,far,sh,hsv
names=sorted(V)[::1 if OBJ=='stool' else 1]
with ThreadPoolExecutor(4) as ex:CAM=list(ex.map(cam,names))
med=np.median([c[4] for c in CAM]);print(len(CAM),'frames',len(T),'tiles, sharpness',med)
def look(c,t):
    n,im,near,far,sh,hsv=c;r,tr=V[n];P=t['P'].reshape(-1,3);X_=P@r.T+tr;z=X_[:,2];uv=X_[:,:2]/z[:,None]*K[0,0]+K[:2,2];C_=-r.T@tr;d_=C_-P;L=np.linalg.norm(d_,axis=1);co=(d_*t['N'].reshape(-1,3)).sum(1)/L
    ok=(z>.3)&(uv[:,0]>4)&(uv[:,0]<1075)&(uv[:,1]>4)&(uv[:,1]<1915)&(co>.12);ui=np.clip((uv*S).astype(int),0,[539,959])
    zn,zf=near[ui[:,1],ui[:,0]],far[ui[:,1],ui[:,0]];tol=.06 if t['k']!='w' or OBJ=='stool' else .05
    ok&=(zn>z-tol-.05/np.maximum(co,.2));ok&=(zf<z+.55)      # nothing in front, no background right beside
    sc=np.where(ok,np.clip(co,0,1)**1.3/L**1.0*min(1.4,sh/med)**1.5,0);return uv.astype(np.float32),ok,sc
def samp(im,uv,shape):return cv2.remap(im,uv[:,0].reshape(shape).astype(np.float32),uv[:,1].reshape(shape).astype(np.float32),cv2.INTER_CUBIC)
def paint(t):
    shp=t['P'].shape[:2];R=[look(c,t) for c in CAM];tot=np.array([r[2].sum() for r in R]);out=np.zeros((*shp,3),np.float32);have=np.zeros(shp,bool);wt=None;used=[]
    order=np.argsort(-tot)
    for step in range(5):
        gain=[r[2].reshape(shp)[~have].sum() for r in R];i=int(np.argmax(gain))
        if gain[i]<=0 or (~have).mean()<.01:break
        uv,ok,_=R[i];ok=ok.reshape(shp);c=samp(CAM[i][1],uv,shp).astype(np.float32)
        hs=cv2.remap(CAM[i][5],uv[:,0].reshape(shp),uv[:,1].reshape(shp),cv2.INTER_NEAREST).astype(int)
        H_,S_,V_=hs[...,0],hs[...,1],hs[...,2];big=t['n'].startswith(('top','rim'))
        grey=(S_<(48 if t['k']=='g' else 60))&(V_>62)&(V_<(208 if t['k']=='g' else 200))
        if t['k']=='g':grey|=(H_<60)&(S_>40)&(V_<150)&(S_<140)
        if t['n'].startswith('rod'):grey|=(H_>62)&(H_<104)&(S_>45)
        grey=cv2.morphologyEx(grey.astype(np.uint8),cv2.MORPH_CLOSE,np.ones((3,3)))
        if not big and min(shp)>4:
            nl,lb,st,_=cv2.connectedComponentsWithStats(grey,connectivity=4);B=np.unique(np.r_[lb[0],lb[-1],lb[:,0],lb[:,-1]]);bad=np.isin(lb,[q for q in B if q and st[q,4]>5])
            ok&=~(cv2.dilate(bad.astype(np.uint8),np.ones((3,3)))>0)
        if t['n'].startswith('rim'):ok[int(shp[0]*.5):]=False
        if t['n'].startswith('rod'):ok&=~(cv2.dilate((V_>128).astype(np.uint8),np.ones((5,5)))>0)
        new=ok&~have
        if new.sum()<4:R[i]=(uv,ok.reshape(-1),R[i][2]*0);continue
        ov=ok&have
        if ov.sum()>30:c*=np.clip(np.median(out[ov],0)/np.maximum(np.median(c[ov],0),1),.6,1.6)
        if have.any():
            a=np.clip(cv2.distanceTransform(have.astype(np.uint8),cv2.DIST_L2,3)/6,0,1)[...,None];out=np.where(ov[...,None],out*a+c*(1-a),out)
        out[new]=c[new];have|=new;used.append((CAM[i][0],round(new.mean(),2)));R[i]=(uv,ok.reshape(-1),R[i][2]*0)
    return out,have,used
def edge(shp):
    m=np.ones(shp,bool);k=max(2,int(min(shp)*.22));m[k:-k,k:-k]=False;return m
cv2.setNumThreads(1)
with ThreadPoolExecutor(4) as ex:R=list(ex.map(paint,T))
means={'g':None,'w':None}
for k in means:
    px=[r[0][r[1]] for r,t in zip(R,T) if t['k']==k and r[1].any() and not t['n'].startswith(('top','rim'))]
    if px:means[k]=np.median(np.concatenate(px),0)
for t,(c,h,u) in zip(T,R):
    if h.mean()<.03:c[:]=means[t['k']]*.8;cov=0
    else:
        cov=h.mean();im8=c.clip(0,255).astype(np.uint8);c=cv2.inpaint(im8,(~h).astype(np.uint8),4,cv2.INPAINT_TELEA) if not h.all() else im8
    c=c.astype(np.float32)
    if t['n'].startswith('rim'):c*=np.interp(np.arange(c.shape[0])/c.shape[0],[0,.5,1],[1,1,.32])[:,None,None]
    t['img']=c.clip(0,255).astype(np.uint8);t['cov']=cov
    print(t['n'],t['img'].shape[:2],'cov %.2f'%cov,u[:3])
pickle.dump(T,open(f'/tmp/r/{OBJ}_tiles.pkl','wb'))
if OBJ=='easel':pickle.dump(pegs,open('/tmp/r/pegs.pkl','wb'))
