import pycolmap,numpy as np,cv2,sys,os,pickle
o=sys.argv[1];R='/tmp/r/'
rec=pycolmap.Reconstruction(R+o+'_m/0');cam=list(rec.cameras.values())[0];f,cx,cy,k=cam.params;print(o,'f',f,'k',k,cam.width,cam.height)
K=np.array([[f,0,cx],[0,f,cy],[0,0,1]]);D=np.array([k,0,0,0]);os.makedirs(R+o+'_u',exist_ok=True)
V={}
for im in rec.images.values():
    if not im.has_pose: continue
    T=im.cam_from_world() if callable(im.cam_from_world) else im.cam_from_world
    M=np.array(T.matrix());V[im.name]=(M[:,:3],M[:,3])
    if not os.path.exists(R+o+'_u/'+im.name): cv2.imwrite(R+o+'_u/'+im.name,cv2.undistort(cv2.imread(R+o+'_sel/'+im.name),K,D),[1,95])
P=np.array([p.xyz for p in rec.points3D.values()]);C=np.array([-r.T@t for r,t in V.values()]);col=np.array([p.color for p in rec.points3D.values()])
# floor plane by RANSAC, up = towards the cameras
rng=np.random.default_rng(0);best=(0,None);S=np.median(np.linalg.norm(C-C.mean(0),axis=1))
for _ in range(4000):
    a,b,c=P[rng.choice(len(P),3,False)];n=np.cross(b-a,c-a);l=np.linalg.norm(n)
    if l<1e-9: continue
    n/=l;q=(np.abs((P-a)@n)<S*.006).sum()
    if q>best[0]:best=(q,(a,n))
a,n=best[1];inl=np.abs((P-a)@n)<S*.006;c0=P[inl].mean(0);n=np.linalg.svd(P[inl]-c0,full_matrices=False)[2][2]
if ((C-c0)@n).mean()<0:n=-n
print('floor points',inl.sum(),'of',len(P),'camera heights',np.percentile((C-c0)@n,[0,50,100]),'ring radius',S)
# look point: where the optical axes meet
A=np.zeros((3,3));b=np.zeros(3)
for r,t in V.values():
    d=r[2];Q=np.eye(3)-np.outer(d,d);c=-r.T@t;A+=Q;b+=Q@c
L=np.linalg.solve(A,b);x=np.cross(n,[0,0,1.]);x/=np.linalg.norm(x);y=np.cross(n,x);W=np.stack([x,y,n]);o0=L-((L-c0)@n)*n
print('axis meet height',(L-c0)@n)
W2={k:(r@W.T,t+r@o0) for k,(r,t) in V.items()}
pickle.dump(dict(K=K,V=W2,P=(P-o0)@W.T,col=col),open(R+o+'.pkl','wb'))
Q=(P-o0)@W.T;print('cams xy',np.round(np.array([-r.T@t for r,t in W2.values()])[::12],2).tolist())
