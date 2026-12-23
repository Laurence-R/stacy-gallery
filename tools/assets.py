# Prepares the texture files from Lin's original photos: straightens the reliefs, trims each bead to its real outline.
import numpy as np, glob
from PIL import Image, ImageOps
UP='/mnt/project-files/uploads/hearth/*'
OUT='/home/user/gallery/img/'
g=lambda s:ImageOps.exif_transpose(Image.open(glob.glob(UP+s)[0])).convert('RGB')
def persp(src,quad,w,h):
    # quad: TL,TR,BR,BL in source pixels
    dst=[(0,0),(w,0),(w,h),(0,h)];A=[];B=[]
    for (X,Y),(x,y) in zip(dst,quad):
        A+=[[X,Y,1,0,0,0,-x*X,-x*Y],[0,0,0,X,Y,1,-y*X,-y*Y]];B+=[x,y]
    c=np.linalg.solve(np.array(A,float),np.array(B,float))
    return src.transform((w,h),Image.PERSPECTIVE,tuple(c),Image.BICUBIC)
pair=g('c3ea5e468ebe')
Q={'petal-plate':[(62,130),(705,140),(700,983),(63,981)],'petal-board':[(121,213),(630,215),(630,911),(126,911)],
   'blind-plate':[(799,139),(1436,146),(1414,987),(789,979)],'blind-board':[(868,219),(1376,223),(1362,916),(861,911)]}
if __name__=='__main__':
    for k,q in Q.items():
        w=np.hypot(q[1][0]-q[0][0],q[1][1]-q[0][1]);h=np.hypot(q[3][0]-q[0][0],q[3][1]-q[0][1]);s=1.5
        persp(pair,q,int(w*s),int(h*s)).save(OUT+k+'.jpg',quality=90);print(k,w,h)
    # round relief: fit the circle from edge points, then crop to it
    im=g('e3ce560624bb');cx,cy,R=549,757,464
    im.crop((int(cx-R*.995),int(cy-R*.995),int(cx+R*.995),int(cy+R*.995))).resize((1024,1024),Image.LANCZOS).save(OUT+'cover-disc.jpg',quality=90)
    g('22958b77d7d7').save(OUT+'reach.jpg',quality=88)
    i=g('7edc25844df8');i.save(OUT+'glow.jpg',quality=88);print('glow',i.size)
    # beads: walk outwards from the centre to the outline, fit an ellipse, straighten it into a circle
    import json
    order=json.load(open('/home/user/gallery/tools/beads.json'))
    # outline of each bead, read off by eye: centre x, y, radius x, y (in a 400px view of the crop 280,430..840,990)
    ELL=[(187,157,122,130),(180,186,122,124),(186,174,139,129),(206,216,130,131),(185,163,132,141),(223,160,148,144),
         (193,157,126,128),(206,200,118,126),(203,186,127,133),(203,166,148,141),(202,215,150,146),(193,152,139,148)]
    for n,(s,(cx,cy,rx,ry)) in enumerate(zip(order,ELL),1):
        S=640;k=1.4*.95;q=2/S;x,y=280+cx*1.4,430+cy*1.4
        g(s).transform((S,S),Image.AFFINE,(rx*k*q,0,x-rx*k,0,ry*k*q,y-ry*k),Image.BICUBIC).save(OUT+f'beads/b{n:02d}.jpg',quality=88)
    al=np.load('/tmp/v/al.npy')[898:898+1107]
    rgba=np.zeros(al.shape+(4,),np.uint8);rgba[...,:3]=(244,240,230);rgba[...,3]=(al*255).round()
    Image.fromarray(rgba).save('/tmp/w/lace-raw.png')
