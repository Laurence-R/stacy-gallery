from un import *
TOP=9.0
def hexa(front,back):  # two quads (x,s,e3)
    return np.array(front+back,float)
def upright(sd):
    sg=-1 if sd=='L' else 1;B,k=(BL,kL) if sd=='L' else (BR,kR);z=(0,0) if sd=='L' else (z0,z1)
    X=lambda s,i:sg*(B-(w if i else 0)-k*s);Z=lambda s,b:z[0]+z[1]*s+(d if b else 0)
    fl=lambda b:(np.sin(-np.arcsin(-e3[2]))*0+(Z(0,b)*-e3[2])/e2[2])  # where the leg meets the floor
    q=lambda b:[(X(fl(b),0),fl(b),Z(0,b)),(X(fl(b),1),fl(b),Z(0,b)),(X(TOP,1),TOP,Z(TOP,b)),(X(TOP,0),TOP,Z(TOP,b))]
    return hexa(q(0),q(1))
inL=lambda s:-(BL-w-kL*s)
inR=lambda s:BR-w-kR*s
def bar(sa,sb,za,zb,m=0):
    T=m;return hexa([(inL(sa),sa-T,za),(inR(sa),sa+T,za),(inR(sb),sb+T,za),(inL(sb),sb-T,za)],[(inL(sa),sa-T,zb),(inR(sa),sa+T,zb),(inR(sb),sb+T,zb),(inL(sb),sb-T,zb)])
def cheek(sd):
    sg=-1 if sd=='L' else 1;B,k=(BL,kL) if sd=='L' else (BR,kR);zz=0. if sd=='L' else z0+z1*7
    P=[(6.52,.165),(7.57,.165),(7.31,.36),(6.78,.36)];tk=.17
    return np.array([(sg*(B-k*s),s,z+zz) for s,z in P]+[(sg*(B-k*s-tk),s,z+zz) for s,z in P])
def beam(a,b,u,v):  # centre line a..b with half extents u,v (vectors)
    a,b,u,v=map(np.array,(a,b,u,v));c=[-u-v,u-v,u+v,-u+v];return np.array([a+i for i in c]+[b+i for i in c],float)
foot=np.array([-.05,.8,3.25]);
def leg():
    a,b=np.load('/tmp/r/leg.npy');u=b-a;za=(o+a@A)[:,2];zb=(o+b@A)[:,2];return np.r_[a,a+u*(za/(za-zb))[:,None]]
def parts():
    P={'L':upright('L'),'R':upright('R'),'shelf':bar(6.93,7.06,-.03,.13,-.04),'back':bar(6.89,7.13,.175,.26,-.03),'mid':bar(5.17,5.36,.015,.165),'low':bar(1.69,1.92,.1,.17),'cL':cheek('L'),'cR':cheek('R'),
       'leg':leg(),
       'rod':np.r_[np.load('/tmp/r/rod.npy')[0],np.load('/tmp/r/rod.npy')[1]],
       'block':hexa([(-.115,7.15,.01),(-.005,7.15,.01),(-.015,7.39,.01),(-.125,7.39,.01)],[(-.115,7.15,.32),(-.005,7.15,.32),(-.015,7.39,.32),(-.125,7.39,.32)])}
    return P
EDGE=[(0,1),(1,2),(2,3),(3,0),(4,5),(5,6),(6,7),(7,4),(0,4),(1,5),(2,6),(3,7)]
C_={'L':(0,255,255),'R':(0,255,255),'shelf':(255,0,255),'back':(0,128,255),'mid':(255,0,255),'low':(255,0,255),'cL':(255,255,0),'cR':(255,255,0),'leg':(0,0,255),'rod':(255,255,255),'block':(0,0,255)}
def draw(f,b,z,P=None):
    P=P or parts();im=cv2.resize(cv2.imread(f'/tmp/r/easel_u/a{f}.jpg')[b[1]:b[3],b[0]:b[2]],None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC)
    for n,c in P.items():
        q=(proj(o+c@A,f)-[b[0],b[1]])*z
        for i,j in EDGE:cv2.line(im,tuple(np.int32(q[i]*16)),tuple(np.int32(q[j]*16)),C_[n],1,cv2.LINE_AA,4)
    return im
def sheet(out,L):
    I=[draw(*l) for l in L];h=max(i.shape[0] for i in I);cv2.imwrite(out,np.hstack([cv2.copyMakeBorder(i,0,h-i.shape[0],0,4,0) for i in I]),[1,93])
if __name__=='__main__':
    sheet('/tmp/r/ed.jpg',[('0009',(280,300,780,1660),.9),('0089',(160,130,620,1740),.76),('0184',(0,130,740,1680),.79),('0337',(220,220,880,1600),.88)])
    sheet('/tmp/r/ed2.jpg',[('0009',(300,560,720,1080),1.6),('0184',(140,560,660,1240),1.22),('0337',(400,620,760,1120),1.66)])
    sheet('/tmp/r/ed3.jpg',[('0184',(0,860,400,1660),1.2),('0337',(560,760,780,1600),1.2),('0009',(380,640,560,1140),1.5),('0089',(150,960,340,1400),1.8)])
