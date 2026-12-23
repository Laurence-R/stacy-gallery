import pickle,numpy as np,cv2
from scipy.optimize import least_squares
import importlib.util,io,contextlib
with contextlib.redirect_stdout(io.StringIO()):
    exec(open('stool_fit.py').read())
SQ=[(1,-1),(1,1),(-1,1),(-1,-1)]
def legs(q):
    cx,cy,a,hb,ht,s=q[:6];R=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]);c=np.array([cx,cy]);O={}
    for l,(i,j) in zip('ABCD',SQ):
        o=np.array([(1,1),(-1,1),(-1,-1),(1,-1)])*s/2;O[l]=(np.c_[(np.array([i,j])*hb+o)@R.T+c,np.zeros(4)],np.c_[(np.array([i,j])*ht+o)@R.T+c,np.full(4,HT)])
    return O
def r2(q,full=False):
    O=legs(q);R=[]
    for f,d in C.items():
        for l,(lf,rt) in d.items():
            b,t=proj(O[l][0],f),proj(O[l][1],f);at=lambda y:b[:,0]+(t[:,0]-b[:,0])*(y-b[:,1])/(t[:,1]-b[:,1])
            R+= [at(y).min()-x for x,y in lf]+[at(y).max()-x for x,y in rt]
    return np.array(R)
best=None
for a0 in np.radians([161.7-180,161.7-90,161.7,161.7+90]):
    S2=least_squares(r2,[.087,.118,a0,1.07,.6,.18],loss='soft_l1',f_scale=3)
    if best is None or S2.cost<best.cost:best=S2
q=best.x
if __name__=='__main__':
    print('sym rms',np.sqrt((r2(q)**2).mean()),'q',q.round(4),'deg',np.degrees(q[2]))
    # seat outline
    clicks=[('0082',223,990),('0082',639.5,990),('0082',437,1170.5),('0082',457,822.5),('0306',417,850),('0306',897,880),('0004',489,840),('0004',790,840),('0004',640,738),('0004',645,921)]
    th=np.linspace(0,2*np.pi,240)
    def ring(c,r,z):return np.c_[c[0]+r*np.cos(th),c[1]+r*np.sin(th),np.full(240,z)]
    def rs(p):
        out=[]
        for f,x,y in clicks:
            A=np.vstack([proj(ring(p[:2],p[2]-p[4]*(1-np.cos(b)),p[3]-p[4]+p[4]*np.sin(b)),f) for b in np.linspace(-np.pi/2,np.pi/2,9)]);h=cv2.convexHull(A.astype(np.float32));out.append(cv2.pointPolygonTest(h,(float(x),float(y)),True))
        return np.array(out)
    s=least_squares(rs,[q[0],q[1],.97,3.27,.13],diff_step=1e-3,x_scale=[.1,.1,.1,.1,.05]);print('seat',s.x.round(3),'res',rs(s.x).round(1));pickle.dump(dict(q=q,seat=s.x,HT=HT),open('stool_q.pkl','wb'))
