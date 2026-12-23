from easel_parts import *
from scipy.optimize import least_squares
import glob
names=sorted(V)[::2]
def ends(q):
    a=np.array([q[0],7.4,q[1]]);b=np.array([q[2],.1,q[4]]);u=(b-a)/np.linalg.norm(b-a);x=np.array([np.cos(q[7]),0,np.sin(q[7])]);v=np.cross(u,x);v/=np.linalg.norm(v);x=np.cross(v,u);c=[-x*q[5]-v*q[6],x*q[5]-v*q[6],x*q[5]+v*q[6],-x*q[5]+v*q[6]];return np.array([a+i for i in c]),np.array([b+i for i in c])
q=np.array([-.09,0.,.354,.1,.359,.055,.022,0.])
HS={}
def run(im):
    if im not in HS:
        g=cv2.GaussianBlur(cv2.imread('/tmp/r/easel_u/'+im),(0,0),1.5);HS[im]=cv2.cvtColor(g,cv2.COLOR_BGR2HSV)
    return HS[im]
def meas(q,rad):
    M=[];a0,b0=ends(q)
    for n in names:
        f=n[1:-4];a,b=proj(o+a0@A,f),proj(o+b0@A,f);h=run(n);m=((h[...,2]<118)&((h[...,0]<30)|(h[...,0]>150)|(h[...,2]<60)))
        for t in np.r_[np.linspace(.36,.68,8),np.linspace(.84,.97,4)]:
            ca,cb=a+(b-a)*t,0;y=int(round(ca[:,1].mean()))
            if not 5<y<1915 or abs(b[:,1]-a[:,1]).min()<120:continue
            X=a[:,0]+(b[:,0]-a[:,0])*(y-a[:,1])/(b[:,1]-a[:,1]);l,r=X.min(),X.max();c=int((l+r)/2)
            if not 80<c<1000:continue
            row=m[y];
            if row[c-3:c+4].mean()<.7:continue
            i=c
            while i>0 and row[max(0,i-3):i].any():i-=1
            j=c
            while j<1079 and row[j+1:j+4].any():j+=1
            if abs(i-l)<rad and abs(j-r)<rad:M.append((f,y,i,j))
    return M
def rs(q,M):
    a0,b0=ends(q);R=[];cache={}
    for f,y,l,r in M:
        if f not in cache:cache[f]=(proj(o+a0@A,f),proj(o+b0@A,f))
        a,b=cache[f];X=a[:,0]+(b[:,0]-a[:,0])*(y-a[:,1])/(b[:,1]-a[:,1]);R+=[X.min()-l,X.max()-r]
    return np.array(R)
for rad in (30,20,12,8):
    M=meas(q,rad);S=least_squares(rs,q,args=(M,),loss='soft_l1',f_scale=2);q=S.x;print(rad,len(M),q.round(3).tolist(),'med|r|',np.median(abs(rs(q,M))).round(2))
np.save('/tmp/r/rod.npy',np.array(ends(q)))
