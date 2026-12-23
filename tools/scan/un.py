from easel_fit import *
p=pickle.load(open('/tmp/r/easel_p.pkl','rb'));o,e1,e2,e3=frame(p);A=np.stack([e1,e2,e3])
def un(f,pt,ax,val):
    r,t=V[f'a{f}.jpg'];d=A@(r.T@np.linalg.inv(K)@np.array([*pt,1.]));c=A@(-r.T@t-o);return (c+d*(val-c[ax])/d[ax]).round(3)
w,d,BL,kL,BR,kR,z0,z1=p[4:12];print('w d',w,d)
if __name__=='__main__':
    for n,f,l,ax,v in [('shelf front face','0009',[(392.5,747.5),(392.5,725),(620,706)],2,0),('shelf ff','0089',[(374.5,882.5),(369.5,852.5),(509.5,700),(509.5,680)],2,0),
     ('mid ff','0009',[(410,1002.5),(412.5,1040),(657.5,915),(657.5,937.5)],2,0),('low ff','0009',[(447,1419),(454,1448),(700.5,1249),(704,1270.6)],2,0),('low ff 0089','0089',[(449.4+3,1500),(550,1201)],2,0)]:print(n,[un(f,q,ax,v).tolist() for q in l])
    # cheek: outer face of R
    for q in [(544.5,795),(562,872.5),(532,990),(472,1007.5)]:
        s=6.;
        for _ in range(5):r=un('0337',q,0,BR-kR*s);s=r[1]
        print('R cheek outer',r.tolist())
    st=7.05
    for n,f,l in [('shelf back edge','0089',[(482,665)]),('backbar outer','0184',[(197.5,752.5),(485,1012.5)]),('groove','0184',[(217.5,752),(487.5,990)]),('0337 top: shelf front, shelf back, bb front, bb back','0337',[(655,690),(688,722),(705,730)])]:
        print(n,[un(f,q,1,st).tolist() for q in l])
    print('top ends',[un('0009',q,2,0).tolist() for q in [(340,342),(580,335)]],[un('0184',q,2,d).tolist() for q in [(602,325),(240,160)]])
    print('floor ends',[un('0009',q,2,0).tolist() for q in [(447,1625),(735,1375)]])
    print('block 0184', [un('0184',q,1,7.05).tolist() for q in [(312,882),(340,892),(395,870)]])
    print('rod/floor',[ (np.array(un('0009',q,1,1.7))).tolist() for q in [(600,1430)]])
    def onfloor(f,pt):
        r,t=V[f'a{f}.jpg'];D_=r.T@np.linalg.inv(K)@np.array([*pt,1.]);c=-r.T@t;X=c-D_*c[2]/D_[2];return (A@(X-o)).round(3)
    print('rod foot',onfloor('0009',(592,1457)),onfloor('0337',(415,1403)),onfloor('0184',(293,1453)))
    print('back leg foot',onfloor('0337',(715,1545)),onfloor('0337',(736,1535)),onfloor('0089',(186,1350)),onfloor('0089',(175,1340)),onfloor('0009',(0,0)))
    for f,q in [('0184',(300,955)),('0184',(330,960)),('0337',(640,820))]:print('leg top on back bar back face?',un(f,q,2,.36))
