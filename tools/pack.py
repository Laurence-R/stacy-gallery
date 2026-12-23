# packs the baked light into one picture and writes where each surface sits in it
import json, numpy as np
from PIL import Image
T='/tmp/w/'; maps=json.load(open(T+'maps.json')); raw=np.fromfile(T+'light.bin',np.float32).reshape(-1,6);raw[~np.isfinite(raw).all(1)]=-1;raw=raw.ravel(); PAD=3; W=1024
tiles=[];o=0
for m in maps:
    n=m['nu']*m['nv'];t=raw[o*6:(o+n)*6].reshape(m['nv'],m['nu'],6).copy();o+=n
    bad=t[...,0]<0
    for _ in range(60):   # fill texels hidden under furniture from their neighbours
        if not bad.any(): break
        p=np.pad(np.where(bad[...,None],0,t),((1,1),(1,1),(0,0)));w=np.pad((~bad).astype(float),1)
        s=p[:-2,1:-1]+p[2:,1:-1]+p[1:-1,:-2]+p[1:-1,2:];k=w[:-2,1:-1]+w[2:,1:-1]+w[1:-1,:-2]+w[1:-1,2:]
        f=bad&(k>0);t[f]=s[f]/k[f][:,None];bad&=~f
    t[bad]=0
    # denoise: the lamps' own light keeps its edges; bounced light is soft by nature, so its grain can be smoothed over a wider reach
    def clean(t,steps,tol):
        for step in steps:
            p=np.pad(t,((step,step),(step,step),(0,0)),'edge');acc=t.copy()*2;ws=np.full(t.shape[:2]+(1,),2.);H0,W0=t.shape[:2]
            for dy in (0,step,2*step):
                for dx in (0,step,2*step):
                    if dy==dx==step: continue
                    q=p[dy:dy+H0,dx:dx+W0];d=np.abs(q-t).mean(-1,keepdims=True)/(t.mean(-1,keepdims=True)+.02);g=np.exp(-(d/tol)**2);acc+=q*g;ws+=g
            t=acc/ws
        return t
    t=clean(t[...,:3],(1,2,1),.06)+clean(t[...,3:],(1,2,4,8,4,2,1),.35)
    tiles.append(t)
order=sorted(range(len(tiles)),key=lambda i:-tiles[i].shape[0]);pos={};x=y=h=0
for i in order:
    H,Wd=tiles[i].shape[:2]
    if x+Wd+2*PAD>W:x=0;y+=h;h=0
    pos[i]=(x+PAD,y+PAD);x+=Wd+2*PAD;h=max(h,H+2*PAD)
H=(y+h+3)//4*4;A=np.zeros((H,W,3))
for i,t in enumerate(tiles):
    X,Y=pos[i];p=np.pad(t,((PAD,PAD),(PAD,PAD),(0,0)),'edge');A[Y-PAD:Y-PAD+p.shape[0],X-PAD:X-PAD+p.shape[1]]=p
e=A*1.0; k=.8; e=np.where(e>k,k+(1.12-k)*(1-np.exp(-(e-k)/(1.12-k))),e)/1.12   # soft shoulder; the page multiplies by 1.12
s=np.where(e<=.0031308,e*12.92,1.055*np.clip(e,1e-9,1)**(1/2.4)-.055)
s=np.clip(s*255,0,255).round().astype(np.uint8)
Image.fromarray(s).save('img/light.webp',lossless=True,method=6);Image.fromarray(s).save(T+'light.png')
open('lightmap.js','w').write('// made by tools/pack.py: [x, y, width, height] of each surface in img/light.webp\nexport const size = [%d, %d];\nexport const at = %s;\n'%(W,H,json.dumps([[*pos[i],tiles[i].shape[1],tiles[i].shape[0]] for i in range(len(tiles))],separators=(',',':'))))
for n,i in (('floor lobby',0),('hall floor',6),('hall n',8),('hall w',10),('night w',16),('lobby n',2)): print(n,tiles[i].mean().round(3),np.percentile(tiles[i],99).round(3))
print('atlas',W,H)
# light on the studio's furniture, one colour for each point: the bounced part is averaged with its neighbours, then stored as sqrt(light / 1.6)
import base64
d=np.maximum(raw[o*6:].reshape(-1,6),0);tri=np.fromfile(T+'studio-tri.bin',np.int32).reshape(-1,3);b=d[:,3:]
for _ in range(3):
    s=b.copy();w=np.ones((len(b),1))
    for i,j in ((0,1),(1,2),(2,0),(1,0),(2,1),(0,2)): np.add.at(s,tri[:,i],b[tri[:,j]]);np.add.at(w,tri[:,i],1)
    b=s/w
e=d[:,:3]+b;e=np.where(e>k,k+(1.12-k)*(1-np.exp(-(e-k)/(1.12-k))),e)
q=(np.sqrt(np.clip(e/1.6,0,1))*255).round().astype(np.uint8)
open('studiolight.js','w').write('// made by tools/pack.py: the light on every point of studio.js\nexport const baked = "'+base64.b64encode(q.tobytes()).decode()+'";\n')
print('studio points',len(q),'mean',e.mean().round(3))
