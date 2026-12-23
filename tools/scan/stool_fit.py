import pickle,numpy as np,cv2
from scipy.optimize import least_squares
D=pickle.load(open('stool.pkl','rb'));K,V,P,col=D['K'],D['V'],D['P'],D['col']
z=P[:,2];h,e=np.histogram(z[(np.hypot(P[:,0],P[:,1])<2)&(z>.4)],bins=np.arange(.4,5,.05));i=h.argmax();print('seat top about',e[i],h[i],'pts')
q=P[(np.abs(z-e[i]-.02)<.12)&(np.hypot(P[:,0],P[:,1])<2.2)];n=np.linalg.svd(q-q.mean(0),full_matrices=False)[2][2];n*=np.sign(n[2]);print('seat normal',n,'mean',q.mean(0),'thick',np.std((q-q.mean(0))@n))
def proj(X,f):
    r,t=V[f'a{f}.jpg'];c=np.asarray(X)@r.T+t;return c[:,:2]/c[:,2:]*K[0,0]+K[:2,2]
C={'0004':dict(A=([(487.5,895),(447.5,1045),(431,1130)],[(524,890),(480,1045),(459,1135)]),B=([(635,930),(633.5,1285)],[(678.5,930),(670,1280)]),C=([(751.5,910),(784,1115)],[(784,875),(813.5,1100)]),D=([(592.5,930),(589,1000)],[(617.5,940),(615,1000)])),
'0082':dict(A=([(279.5,1130),(265,1430)],[(324.5,1180),(299.5,1420)]),B=([(552,1160),(604.5,1415)],[(593,1125),(634.5,1407)])),
'0233':dict(D=([(317.6,659.4),(290.7,1167.7)],[(369.6,677),(336.7,1161.7)]),A=([(601.6,701),(629.7,862.7),(681.8,1191.6)],[(720.6,1191.6),(695.5,1018),(644.7,695)]),C=([(382.8,719),(386.3,976)],[(423.4,719),(414.5,976)]),B=([],[(705.7,982)])),
'0306':dict(C=([(414.6,883),(268,1260)],[(459.5,937),(402.7,1062.7),(316,1254)]),D=([(656.8,1038.8),(562.9,1523)],[(731.6,1032.8),(677.7,1248)]),A=([(781,1026.8),(754,1230)],[(830,1014.9),(785.4,1239)]),B=([(519,991),(498.3,1056.7)],[(545,1009),(522,1068.7)]))}
HT=e[i]-.25
def corners(b,t,s,a,s2):
    u=np.array([np.cos(a),np.sin(a)])*s/2;w=np.array([-np.sin(a),np.cos(a)])*s2/2;o=[(1,1),(-1,1),(-1,-1),(1,-1)]
    return np.array([[*(b+i*u+j*w),0] for i,j in o]),np.array([[*(t+i*u+j*w),HT] for i,j in o])
L='ABCD'
def res(p,full=False):
    R=[];s,a,s2=p[16:19]
    for f,d in C.items():
        for l,(lf,rt) in d.items():
            k=L.index(l)*4;b,t=corners(p[k:k+2],p[k+2:k+4],s,a,s2);b,t=proj(b,f),proj(t,f)
            at=lambda y:b[:,0]+(t[:,0]-b[:,0])*(y-b[:,1])/(t[:,1]-b[:,1])
            for x,y in lf:R.append((f,l,'L',at(y).min()-x))
            for x,y in rt:R.append((f,l,'R',at(y).max()-x))
    return R if full else np.array([r[3] for r in R])
def ray(f,x,y,zz):
    r,t=V[f'a{f}.jpg'];d=r.T@np.linalg.inv(K)@np.array([x,y,1.]);c=-r.T@t;return (c+d*(zz-c[2])/d[2])[:2]
b0=[ray('0004',445,1140,0),ray('0004',652,1290,0),ray('0004',800,1115,0),ray('0004',602,1005,0)]
print('bases',np.round(b0,2).tolist());cen=np.mean(b0,0);ax=b0[1]-b0[0]
p0=np.r_[np.concatenate([np.r_[b,cen+(b-cen)*.7] for b in b0]),.22,np.arctan2(ax[1],ax[0]),.22]
S=least_squares(res,p0,loss='soft_l1',f_scale=3);p=S.x
for r in res(p,True):
    if abs(r[3])>4:print(r)
print('rms',np.sqrt((res(p)**2).mean()));
for k in range(4):print(L[k],'base',p[4*k:4*k+2].round(3),'top',p[4*k+2:4*k+4].round(3))
print('section',p[16],p[18],'angle',np.degrees(p[17]),'HT',HT)
c=np.array([[*p[4*k:4*k+2],0] for k in range(4)]);print('sides',[round(np.linalg.norm(c[k]-c[(k+1)%4]),3) for k in range(4)],'diag',np.linalg.norm(c[0]-c[2]),np.linalg.norm(c[1]-c[3]))
pickle.dump(dict(p=p,HT=HT,seat=(q.mean(0),n)),open('stool_fit.pkl','wb'))
# seat points from above
r=np.hypot(*(q[:,:2]-c[:,:2].mean(0)).T);print('radius pct',np.percentile(r,[50,90,95,98,99.5]),'leg centre',c[:,:2].mean(0))
