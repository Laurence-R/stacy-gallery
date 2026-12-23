import sys;sys.argv=['x'];exec(open('stool_model.py').read().split("if __name__")[0])
seat=pickle.load(open('stool_q.pkl','rb'))['seat'];q=pickle.load(open('stool_q.pkl','rb'))['q']
O=legs(q);cx,cy,a,hb,ht,s=q;Rm=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]])
half=lambda z:hb+(ht-hb)*z/HT
LOW=(1.0,.215,.15);HIGH=(1.85,.235,.13)
def bar(axis,sign,z,h,d):
    H=half(z);L_=H-s/2;P=[]
    for k in (-1,1):
        for dz,dd in((-1,-1),(1,-1),(1,1),(-1,1)):
            o=sign*half(z)+dd*d/2;v=(k*L_,o) if axis==0 else (o,k*L_);P.append([*(np.array(v)@Rm.T+[cx,cy]),z+dz*h/2])
    return np.array(P)
# A(+,-) B(+,+) C(-,+) D(-,-): A-B share +x ; C-D share -x ; B-C share +y ; D-A share -y
bars=[bar(1,1,*LOW),bar(1,-1,*LOW),bar(0,1,*HIGH),bar(0,-1,*HIGH)]
def draw(f,b,z):
    im=cv2.imread(f'stool_u/a{f}.jpg')
    def ln(A,B,c):
        A,B=proj([A,B],f);cv2.line(im,tuple(np.int32(np.round(A*16))),tuple(np.int32(np.round(B*16))),c,1,cv2.LINE_AA,4)
    for l in 'ABCD':
        for i in range(4):ln(O[l][0][i],O[l][1][i],(0,255,255));ln(O[l][0][i],O[l][0][(i+1)%4],(0,255,255))
    for P_ in bars:
        for i in range(4):ln(P_[i],P_[i+4],(0,255,0))
        for k in(0,4):
            for i in range(4):ln(P_[k+i],P_[k+(i+1)%4],(0,255,0))
    th=np.linspace(0,2*np.pi,90)
    for r,zz in((seat[2]-seat[4],seat[3]),(seat[2],seat[3]-seat[4]),(seat[2]-seat[4],seat[3]-2*seat[4])):
        c=np.c_[seat[0]+r*np.cos(th),seat[1]+r*np.sin(th),np.full(90,zz)]
        for i in range(89):ln(c[i],c[i+1],(255,0,255))
    x0,y0,x1,y1=b;return cv2.resize(im[y0:y1,x0:x1],None,fx=z,fy=z,interpolation=cv2.INTER_CUBIC)
A=[draw('0004',(410,720,850,1320),1.6),draw('0082',(200,800,680,1460),1.45),draw('0233',(250,480,760,1220),1.3),draw('0306',(240,680,920,1560),1.09)]
h=max(i.shape[0] for i in A);cv2.imwrite('sd.jpg',np.hstack([cv2.copyMakeBorder(i,0,h-i.shape[0],0,4,0) for i in A]),[1,93])
