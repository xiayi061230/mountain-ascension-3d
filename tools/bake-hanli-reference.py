from pathlib import Path
from PIL import Image,ImageDraw,ImageFilter
import numpy as np
from scipy.ndimage import map_coordinates,gaussian_filter
P=Path(__file__).parent
source=Image.open(P/'skin-original.png').convert('RGB').resize((1536,1536),Image.Resampling.LANCZOS)
base=np.asarray(source,dtype=np.float32);H,W=base.shape[:2]
ref=Image.open(P/'ref/front.jpg').convert('RGB');ref=ref.resize((1000,round(ref.height*1000/ref.width)),Image.Resampling.LANCZOS)
r=np.asarray(ref,dtype=np.float32);hh,ww=r.shape[:2]
# Face-only safe mask. Do not project eyes or hair, which have independent 3D geometry.
mask=Image.new('L',ref.size);d=ImageDraw.Draw(mask)
d.polygon([(462,60),(505,52),(548,67),(563,100),(571,144),(560,187),(540,218),(519,244),(495,254),(472,243),(449,221),(429,190),(419,158),(420,119),(432,86)],fill=255)
d.ellipse((438,114,473,143),fill=0);d.ellipse((516,114,550,141),fill=0)
d.ellipse((463,186,529,219),fill=0);d.rectangle((429,41,566,86),fill=0);d.rectangle((430,97,479,118),fill=0);d.rectangle((509,94,559,118),fill=0)
mask=np.asarray(mask.filter(ImageFilter.GaussianBlur(5)),dtype=np.float32)/255
# Symmetric diffuse estimate to suppress photographed lighting while retaining reference skin colour.
xx=np.arange(ww);mx=np.clip(np.round(991-xx).astype(int),0,ww-1)
r_sym=.57*r+.43*r[:,mx]
# soft neutralization of broad shadow, preserve real skin microcontrast. Original screenshot contains cinematic shading;
# use moderate blend with CC0 skin, not a baked photographic billboard.
grey=r_sym.mean(2);blur=gaussian_filter(grey,14);adj=np.clip(155/(blur+1),.93,1.36);r_col=np.clip(gaussian_filter(r_sym,sigma=(2.7,2.7,0))*adj[:,:,None]*1.10+4,0,255)
tris=np.load(P/'face_uv_triangles.npy')
out=np.zeros_like(base);weights=np.zeros((H,W),np.float32)
for tri in tris:
 # UVs are bottom-up; each loop has its own atlas coordinate.
 uv=np.stack([tri[:,0]*(W-1),(1-tri[:,1])*(H-1)],1)
 a,b,c=uv;minx=max(0,int(np.floor(uv[:,0].min())));maxx=min(W-1,int(np.ceil(uv[:,0].max())));miny=max(0,int(np.floor(uv[:,1].min())));maxy=min(H-1,int(np.ceil(uv[:,1].max())))
 if maxx<minx or maxy<miny:continue
 den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
 if abs(den)<1e-7:continue
 Y,X=np.mgrid[miny:maxy+1,minx:maxx+1];u=((b[1]-c[1])*(X-c[0])+(c[0]-b[0])*(Y-c[1]))/den;v=((c[1]-a[1])*(X-c[0])+(a[0]-c[0])*(Y-c[1]))/den;t=1-u-v;ok=(u>=-.02)&(v>=-.02)&(t>=-.02)
 if not ok.any():continue
 q=np.stack([u[ok],v[ok],t[ok]],1)@tri[:,2:];x,y,z,nx,ny,nz=q.T
 px=360+x*2000;py=360+(1.68-z)*2000
 rx=(px-357)/1.74+493.5;ry=(py-327)/1.74+128
 w=map_coordinates(mask,[ry,rx],order=1,mode='constant',cval=0)
 # front facing skin and reference mask only; preserve physical shading on curved sides.
 facing=np.clip((-ny-.12)/.75,0,1);w*=facing*.44
 # blend down near physical eyelids, to avoid doubling rendered eye features.
 for cx in (-.0335,.0335):
  eye=np.exp(-((x-cx)/.013)**4-((z-1.696)/.006)**4);w*=1-.98*eye
 rgb=np.stack([map_coordinates(r_col[:,:,k],[ry,rx],order=1,mode='nearest') for k in range(3)],1)
 yy=Y[ok];xx=X[ok];out[yy,xx]+=rgb*w[:,None];weights[yy,xx]+=w
# Texture padding: mild diffusion in weighted UV areas to cover tiny raster cracks.
wwt=gaussian_filter(weights,.7);rgbt=np.stack([gaussian_filter(out[:,:,i],.7) for i in range(3)],2)/(wwt[:,:,None]+1e-8)
a=np.clip(wwt,0,.50)[:,:,None]
# Underlying skin albedo retains real pores and UV mapping; warmer/tanner over the full model.
base=base*np.array([.96,.91,.86])[None,None,:]
img=Image.fromarray(np.clip(base*(1-a)+rgbt*a,0,255).astype(np.uint8));img.save(P/'skin-animated-reference.jpg',quality=95,subsampling=0)
print('baked face pixels',int(np.count_nonzero(wwt>.04)),'mask max',wwt.max(),'triangles',len(tris))
