import numpy as np,cv2,pickle,sys,trimesh
from PIL import Image
OBJ,OUT=sys.argv[1:3];U=.155;T=pickle.load(open(f'/tmp/r/{OBJ}_tiles.pkl','rb'))
V,F,UV,N=[],[],[],[];PAD=3
for t in T:
    if t['img'].shape[0]>t['img'].shape[1]:   # lay long strips flat
        t['img']=np.transpose(t['img'],(1,0,2));t['flip']=True
if OBJ=='easel':
    peg=(np.array([140,182,214.])*np.interp(np.arange(32),[0,8,16,24,31],[.8,1.06,.8,.5,.8])[None,:,None]*np.ones((8,1,1))).clip(0,255).astype(np.uint8);T.append(dict(n='peg',img=peg,peg=1))
W=1030 if OBJ=='stool' else 1420;x=y=rowh=0;place=[]
for i in sorted(range(len(T)),key=lambda i:-T[i]['img'].shape[0]):
    h,w=T[i]['img'].shape[:2];w+=2*PAD;h+=2*PAD
    if x+w>W:x=0;y+=rowh;rowh=0
    place.append((i,x,y));x+=w;rowh=max(rowh,h)
H=y+rowh;A=np.zeros((H,W,3),np.uint8);print('atlas',W,H)
def add(P,uv,n):
    k=sum(map(len,V));h,w=P.shape[:2];V.append(P.reshape(-1,3));UV.append(uv.reshape(-1,2));N.append(n.reshape(-1,3));I=np.arange(h*w).reshape(h,w)+k
    a,b,c,d=I[:-1,:-1].ravel(),I[:-1,1:].ravel(),I[1:,1:].ravel(),I[1:,:-1].ravel();q=np.r_[np.c_[a,b,c],np.c_[a,c,d]]
    p3=P.reshape(-1,3);tri=p3[q-k];fn_=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]);kk=int(np.linalg.norm(fn_,axis=1).argmax());fn=fn_[kk]*np.sign(1)
    if fn@n.reshape(-1,3)[q[kk,0]-k]<0:q=q[:,::-1]
    F.append(q)
for i,x,y in place:
    t=T[i];im=t['img'];h,w=im.shape[:2];A[y:y+h+2*PAD,x:x+w+2*PAD]=cv2.copyMakeBorder(im,PAD,PAD,PAD,PAD,cv2.BORDER_REPLICATE)
    if t.get('peg'):t['at']=(x+PAD+.5,31/W,1-(y+PAD+4)/H);continue
    def uv(u,v):  # u,v in 0..1 over the untransposed tile
        if t.get('flip'):u,v=v,u
        return np.stack([(x+PAD+u*w)/W,1-(y+PAD+v*h)/H],-1)
    if t.get('disc'):
        P=t['P'];n=P.shape[0];c=P.reshape(-1,3).mean(0);R0=(P[0,-1,0]-P[0,0,0])/2*n/(n-1);k=72;th=np.linspace(0,2*np.pi,k+1);r=np.linspace(0,1,7)[:,None]
        X=r*np.cos(th),r*np.sin(th);Q=np.stack([c[0]+X[0]*R0,c[1]+X[1]*R0,np.full(X[0].shape,c[2])],-1);add(Q,uv((X[0]+1)/2,(X[1]+1)/2),np.broadcast_to([0,0,1.],Q.shape))
    elif t['quad'] is None:
        P=t['P'];h_,w_=P.shape[:2];ci=T[[q['n'] for q in T].index('top')]['P'].reshape(-1,3).mean(0);NS=8;j=t['rim'];from_=(j+np.linspace(0,1,10))/NS*2*np.pi;b=np.linspace(0,np.pi,13)
        rr=np.hypot(P[...,0]-ci[0],P[...,1]-ci[1]);zz=P[...,2];bb=(np.arange(h_)+.5)/h_*np.pi;Rm=rr.max();Rn=np.interp(0,bb,rr.mean(1));z0,z1=zz.max(),zz.min();rd=(z0-z1)/2/np.cos(bb[0]);zc=(z0+z1)/2;R0=(rr.min()-Rm*np.sin(bb[0]))/(1-np.sin(bb[0]))
        tt,B=np.meshgrid(from_,b);s=R0+(Rm-R0)*np.sin(B);Q=np.stack([ci[0]+s*np.cos(tt),ci[1]+s*np.sin(tt),zc+rd*np.cos(B)],-1);n=np.stack([np.sin(B)*np.cos(tt),np.sin(B)*np.sin(tt),np.cos(B)],-1)
        add(Q,uv((tt-from_[0])/(from_[-1]-from_[0]),B/np.pi),n)
        if j==0:t0=(R0,zc-rd,ci)
    else:
        a,b,c,d=map(np.asarray,t['quad']);g=np.array([[a,b],[d,c]]);add(g,uv(np.array([[0,1.],[0,1.]]),np.array([[0,0],[1.,1.]])),np.broadcast_to(t['N'][0,0],g.shape))
        if t['n']=='A2':dark=uv(np.array([[.5]]),np.array([[.5]]))[0,0]
if OBJ=='stool':   # the underside of the seat
    R0,z,c=t0;th=np.linspace(0,2*np.pi,49);Q=np.array([[[c[0]+r*np.cos(t),c[1]+r*np.sin(t),z] for t in th] for r in (0,R0)]);add(Q,np.broadcast_to(dark,(2,49,2)),np.broadcast_to([0,0,-1.],Q.shape));org=np.array([c[0],c[1],0]);R=np.eye(3)
else:
    import io,contextlib;keep=dict(V=V,A=A,F=F,UV=UV,N=N,W=W,H=H,T=T,x=x,y=y,OUT=OUT,OBJ=OBJ)
    with contextlib.redirect_stdout(io.StringIO()):
        sys.argv=['x'];from easel_parts import *
    pg=next(t for t in T if t.get('peg'))['at'];w3=lambda L:o+np.asarray(L)@A_
    A_=np.stack([e1,e2,e3]);globals().update(keep)
    for a,b in pickle.load(open('/tmp/r/pegs.pkl','rb')):
        th=np.linspace(0,2*np.pi,15);L=[]
        for f,r in((0,.036),(.78,.036),(.84,.055),(.97,.055),(1,.04),(1,0)):
            c=a+(b-a)*f;L.append([c+[r*np.cos(t),r*np.sin(t),0] for t in th])
        Q=w3(np.array(L));nn=np.array([[[np.cos(t),np.sin(t),0] for t in th]]*5+[[[0,0,-1]]*15])@A_;add(Q,np.broadcast_to(np.stack([pg[0]/W+np.linspace(0,1,15)*pg[1],np.full(15,pg[2])],-1),(*Q.shape[:2],2)),nn)
    h=np.array([-np.sin(p[2]),np.cos(p[2]),0]);R=np.stack([e1,h,[0,0,1]]);org=o+h*1.4
V=(np.concatenate(V)-org)@R.T*U;N=np.concatenate(N)@R.T;tr=lambda a:np.stack([a[:,0],a[:,2],-a[:,1]],-1);V,N=tr(V),tr(N);F=np.concatenate(F);V[:,1]=np.maximum(V[:,1],0)
im=Image.fromarray(A[:,:,::-1]);import io as _io
b=_io.BytesIO();im.save(b,'JPEG',quality=90);im=Image.open(b)
m=trimesh.Trimesh(V,F,vertex_normals=N,process=False,visual=trimesh.visual.TextureVisuals(uv=np.concatenate(UV),material=trimesh.visual.material.PBRMaterial(baseColorTexture=im,roughnessFactor=.7,metallicFactor=0)))
m.export(OUT);print(OBJ,len(V),'verts',len(F),'tris','size',np.round(np.ptp(V,0),3),'min',V.min(0).round(3),__import__('os').path.getsize(OUT));Image.fromarray(A[:,:,::-1]).save(f'/tmp/r/{OBJ}_atlas.png')
import json
G='/home/user/gallery/';UVa=np.concatenate(UV);json.dump(dict(p=V.round(4).ravel().tolist(),uv=UVa.round(5).ravel().tolist(),i=F.ravel().tolist()),open(G+f'models/{OBJ}.json','w'),separators=(',',':'));Image.fromarray(A[:,:,::-1]).save(G+f'img/{OBJ}.jpg',quality=88)
