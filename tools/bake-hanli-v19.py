from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np,sys
from scipy.ndimage import map_coordinates,gaussian_filter
P=Path(sys.argv[1]);r=Image.open(sys.argv[2]).convert('RGB')
base=np.asarray(Image.open(sys.argv[3]).convert('RGB').resize((1536,1536),Image.Resampling.LANCZOS),dtype=np.float32);H,W=base.shape[:2]
ra=np.asarray(r,dtype=np.float32)
# Single front reference calibration: eye centers (228,292)/(258,292), lips (243,321), chin (243,343)
# Real geometry supplies eyeballs, nose, eyelids and silhouette. The face atlas only receives skin color.
mask=Image.new('L',r.size);d=ImageDraw.Draw(mask)
d.polygon([(224,267),(239,262),(257,263),(269,275),(273,289),(272,308),(265,326),(254,340),(244,344),(232,340),(220,328),(216,312),(215,292),(218,277)],fill=255)
d.ellipse((220,285,236,298),fill=0);d.ellipse((249,285,265,298),fill=0)
d.rectangle((218,277,237,285),fill=0);d.rectangle((249,277,267,285),fill=0)
d.ellipse((235,296,251,318),fill=0);d.ellipse((229,313,257,330),fill=0)
mask=np.asarray(mask.filter(ImageFilter.GaussianBlur(1.6)),dtype=np.float32)/255
# Mild illumination removal: reference strongly lit on one side; long-wave correction only.
g=ra.mean(2);blur=gaussian_filter(g,7);fac=np.clip(147/(blur+1),.90,1.42)
ra=np.clip((ra*fac[:,:,None])*1.15+3,0,255)
# Preserve geometric pores in the underlying CC0 atlas, blend measured facial pigment and natural mouth line.
tris=np.load(P/'face_uv.npy');acc=np.zeros_like(base);weights=np.zeros((H,W),np.float32)
for tri in tris:
 uv=np.stack([tri[:,0]*(W-1),(1-tri[:,1])*(H-1)],1);a,b,c=uv
 x0=max(0,int(np.floor(uv[:,0].min())));x1=min(W-1,int(np.ceil(uv[:,0].max())));y0=max(0,int(np.floor(uv[:,1].min())));y1=min(H-1,int(np.ceil(uv[:,1].max())))
 if x1<x0 or y1<y0:continue
 den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
 if abs(den)<1e-8:continue
 yy,xx=np.mgrid[y0:y1+1,x0:x1+1];u=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den;v=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den;t=1-u-v;ok=(u>=-.015)&(v>=-.015)&(t>=-.015)
 if not ok.any():continue
 q=np.stack([u[ok],v[ok],t[ok]],1)@tri[:,2:];x,y,z,nx,ny,nz=q.T
 rx=243.1+x*440;ry=292.2+(1.699-z)*440
 w=map_coordinates(mask,[ry,rx],order=1,mode='constant',cval=0)*np.clip((-ny-.12)/.78,0,1)*.48
 rgb=np.stack([map_coordinates(ra[:,:,i],[ry,rx],order=1,mode='nearest') for i in range(3)],1)
 Y=yy[ok];X=xx[ok];acc[Y,X]+=rgb*w[:,None];weights[Y,X]+=w
ws=gaussian_filter(weights,.8);rgb=np.stack([gaussian_filter(acc[:,:,i],.8) for i in range(3)],2)/(ws[:,:,None]+1e-8)
alpha=np.clip(ws,0,.46)[:,:,None];base*=np.array([.91,.89,.88])[None,None,:]
Image.fromarray(np.clip(base*(1-alpha)+rgb*alpha,0,255).astype('uint8')).save(P/'face-v19.jpg',quality=95,subsampling=0)
print('Face UV projection pixels',np.count_nonzero(ws>.04))
