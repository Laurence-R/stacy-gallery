import pickle,numpy as np,cv2
from scipy.optimize import least_squares
D=pickle.load(open('/tmp/r/easel.pkl','rb'));K,V=D['K'],D['V']
def proj(X,f):
    r,t=V[f'a{f}.jpg'];c=np.asarray(X)@r.T+t;return c[:,:2]/c[:,2:]*K[0,0]+K[:2,2]
E={'0009':dict(LBO=[(315,345),(370,985),(386,1187),(421.6,1614.7)],LFO=[(328,375.6),(352.5,660),(375,950),(401.3,1252),(434.6,1614.7)],LFI=[(362,345),(382.5,610),(407.5,1010),(423.8,1223),(454,1611)],RBI=[(554.8,341.6),(586,575),(638,880),(689.6,1187),(722,1375.6)],RFI=[(570.6,345),(605,590),(640,840),(699,1194),(729.5,1379)],RFO=[(593,337.8),(627.5,585),(661,860),(715,1183.6),(741.8,1369.8)]),
'0089':dict(LBO=[(205.9,208),(249.5,485),(269.5,610),(336,1045),(342,1107),(432.7,1690.5)],LFO=[(261.8,215.6),(297,485),(327,730),(354.5,980),(382.7,1194),(453,1712)],LFI=[(301,215.6),(332,495),(367,850),(382,980),(395,1114.5),(461.7,1672)],RBI=[(434,185),(465.5,495),(509.5,905),(532.7,1107),(549,1281)],RFI=[(469,185),(550.8,1129)],RFO=[(490,189),(542,880),(560,1143),(569,1290)]),
'0184':dict(RBO=[(214.4,185),(210.6,442),(205,610),(200,960)],RBI=[(256.7,185),(245,442),(237.5,610)],RFI=[(303.6,185),(284.7,442),(271,610),(252.5,960)],LBI=[(602,329),(592,442),(570,610),(535,885),(500,1162),(447.7,1625)],LBO=[(674,367),(665,450),(537.5,1160),(472,1603.7)],LFO=[(718,367),(489,1574.7)]),
'0337':dict(RFO=[(595.5,401),(537,635),(469.5,870),(407.5,1110),(275,1555)],RBO=[(650.7,401),(579.5,635),(472,1005),(435,1110),(297.5,1555)],RBI=[(684,401),(599.5,635),(455,1110),(302.5,1550)],LFI=[(761.9,394),(679.5,650),(515,1155)])}
def frame(p):
    x0,y0,ph,al=p[:4];e1=np.array([np.cos(ph),np.sin(ph),0]);h=np.array([-np.sin(ph),np.cos(ph),0])  # h = away from the viewer in front
    e2=np.cos(al)*np.array([0,0,1])+np.sin(al)*h;e3=np.cos(al)*h-np.sin(al)*np.array([0,0,1]);return np.array([x0,y0,0]),e1,e2,e3
def W(p,L):
    o,e1,e2,e3=frame(p);L=np.atleast_2d(L);return o+L[:,:1]*e1+L[:,1:2]*e2+L[:,2:3]*e3
def edge(p,n):
    w,d=p[4:6];q=p[6:8] if n[0]=='L' else p[8:10];off=(0,0) if n[0]=='L' else p[10:12];sg=-1 if n[0]=='L' else 1;z=0 if n[1]=='F' else d;i=w if n[2]=='I' else 0
    return W(p,[[sg*(q[0]-i-q[1]*s),s,z+off[0]+off[1]*s] for s in (0.,9.)])
def res(p,full=False):
    R=[]
    for f,d in E.items():
        for n,pts in d.items():
            a,b=proj(edge(p,n),f);u=(b-a)/np.linalg.norm(b-a)
            for x,y in pts:R.append((f,n,(x,y),(np.array([x,y])-a)@np.array([-u[1],u[0]])))
    return R if full else np.array([r[3] for r in R])
if __name__=='__main__':
    R=np.load('/tmp/r/easel_R.npy');c=R[9:]
    H=np.load('/tmp/r/easel_hull.npy');best=None
    for ph0 in (np.arctan2(R[1],R[0]),np.arctan2(R[1],R[0])+np.pi):
        for al in (.2,-.2):
            if ph0<2.5 and np.arctan2(R[1],R[0])<2.5 and ph0==np.arctan2(R[1],R[0]):continue
            h=np.array([-np.sin(ph0),np.cos(ph0)]);o=c-h*al*6
            S=least_squares(res,[*o,ph0,al,.25,.25,1.55,.1,1.55,.1,0,0],loss='soft_l1',f_scale=2,bounds=([-9,-9,-9,-1,.05,.05,.3,-1,.3,-1,-1,-1],[9,9,9,1,.6,.6,3,1,3,1,1,1]))
            if best is None or S.cost<best.cost:best=S
    p=best.x;r=res(p);print('rms',np.sqrt((r**2).mean()),'p',p.round(4),'deg',np.degrees(p[2:4]))
    for q in res(p,True):
        if abs(q[3])>5:print(q)
    pickle.dump(p,open('/tmp/r/easel_p.pkl','wb'))
