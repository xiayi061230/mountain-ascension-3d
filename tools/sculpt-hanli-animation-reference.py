import bpy, math, random, json
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import interpolate_bezier
from pathlib import Path
P=Path(__file__).resolve().parent
random.seed(170)
scene=bpy.context.scene;rig=bpy.data.objects['HanLi_Rig'];skin=bpy.data.objects['HanLi_Skin']
def mat(prefix):return next(m for m in bpy.data.materials if m.name.startswith(prefix))
def pbr(name,col,rough=.45,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*col,1);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
def clamp(x):return max(0,min(1,x))
def smooth(x):x=clamp(x);return x*x*(3-2*x)
# Actual frame landmarks, measured using same 134px eye spacing.
# On 720x720 ortho face render: old eyes (290,327)/(424,327), mouth centre y490, chin y574.
# Matched animation frame: eyes aligned, mouth y454, chin y545; cheeks ~15% narrower.
def deform(v,kind):
 x,y,z=v
 if z<1.50 or abs(x)>.14:return
 ax=abs(x);front=smooth((-.035-y)/.085)
 if kind=='skin':
  # Narrow cheekbones and lower jaw while maintaining orbital spacing.
  cheek=math.exp(-((z-1.658)/.057)**2)
  lateral=smooth((ax-.038)/.036)
  x*=1-.17*cheek*lateral
  # Closed lips and compact lower face, slightly angular jaw.
  zz=z
  shift=np.interp(z,[1.50,1.54,1.573,1.60,1.615,1.64,1.6515,1.67,1.69,1.74,1.82],[0,.004,.0145,.017,.018,.012,.006,.002,0,0,0])
  z+=float(shift)*(.50+.50*front)
  mouth=math.exp(-((ax/.026)**6+((zz-1.615)/.016)**4))*front
  z+=(1.615-zz)*.23*mouth
  # Subtle stronger nasal dorsum and defined chin, not a flat texture.
  nose=math.exp(-((x/.013)**2+((zz-1.665)/.035)**2))*front
  y-=.0028*nose
  x*=1-.12*math.exp(-((x/.016)**2+((zz-1.655)/.025)**2))*front
  jaw=math.exp(-((zz-1.583)/.017)**2)*front
  y-=.0027*jaw
  # Reduce orbital aperture into the animation's restrained almond eyes.
  eye=math.exp(-((abs(x)-.0335)/.024)**4-((zz-1.696)/.013)**4)*front
  z+=(1.696-zz)*.34*eye+.0018*(abs(x)-.0335)/.018*eye
 elif kind=='lash':
  z+=(1.696-z)*.34+.0018*(abs(x)-.0335)/.018
 elif kind=='iris':
  # Iris stays a real curved physical surface; slightly reduce apparent diameter vertically.
  z=1.698+(z-1.698)*.94
  x=math.copysign(.0322+(abs(x)-.0322)*1.07,x)
 return (x,y,z)
for o in rig.children:
 if o.type!='MESH':continue
 kind='skin' if o==skin else 'lash' if '睫毛' in o.name else 'iris' if '虹膜' in o.name else None
 if kind:
  for v in o.data.vertices:
   q=deform(v.co,kind)
   if q:v.co=q
  o.data.update()
# Bake source mesh positions into arrays so a reference-guided base-colour atlas can be reconstructed.
skin.data.calc_loop_triangles();uv=skin.data.uv_layers.active.data
triangles=[]
for tr in skin.data.loop_triangles:
 vs=[skin.data.vertices[i] for i in tr.vertices]
 if min(v.co.z for v in vs)<1.52 or max(v.co.y for v in vs)>-.025:continue
 triangles.append([[*uv[q].uv,*v.co,*v.normal] for q,v in zip(tr.loops,vs)])
np.save(P/'face_uv_triangles.npy',np.asarray(triangles,dtype=np.float32))
m=skin.data.materials[0];tex=next(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and 'skin-m' in n.image.name)
im=tex.image;print('skin texture',im.name,im.size[:],flush=True)
if im.packed_file:(P/'skin-original.png').write_bytes(im.packed_file.data)
else:im.filepath_raw=str(P/'skin-original.png');im.file_format='PNG';im.save()
# Accurate head surface for new groom and eyebrow placement.
verts=[v.co.copy() for v in skin.data.vertices];faces=[list(p.vertices) for p in skin.data.polygons if min(skin.data.vertices[i].co.z for i in p.vertices)>1.505]
bvh=BVHTree.FromPolygons(verts,faces,all_triangles=False)
def front_surface(x,z,offset=.001):
 hit,n,_,_=bvh.ray_cast(Vector((x,-.56,z)),Vector((0,1,0)),1)
 return (x,hit.y-offset if hit else -.145,z)
def curve(name,pts,r,ma,radii=None,res=6,bevel=2):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=res;cu.bevel_depth=r;cu.bevel_resolution=bevel;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
 for i,(b,p) in enumerate(zip(sp.bezier_points,pts)):
  b.co=p;b.handle_left_type=b.handle_right_type='AUTO';b.radius=radii[i] if radii else (.2 if i==len(pts)-1 else .65 if i==0 else 1)
 o=bpy.data.objects.new(name,cu);scene.collection.objects.link(o);o.data.materials.append(ma);return o
def mesh(name,vs,fs,ma,uvs=None,solid=0):
 m=bpy.data.meshes.new(name);m.from_pydata(vs,[],fs);m.update();o=bpy.data.objects.new(name,m);scene.collection.objects.link(o);o.data.materials.append(ma)
 for p in m.polygons:p.use_smooth=True
 if uvs:
  layer=m.uv_layers.new()
  for p in m.polygons:
   for i in p.loop_indices:layer.data[i].uv=uvs[m.loops[i].vertex_index]
 if solid:
  mod=o.modifiers.new('Physical thickness','SOLIDIFY');mod.thickness=solid
 return o
new=[]
# Hand-sculpted angulated eyebrow silhouettes match the frame's prominent V eyebrows.
for o in list(rig.children):
 if '眉毛' in o.name:bpy.data.objects.remove(o,do_unlink=True)
brown=pbr('动画参照 · 墨棕剑眉',(.032,.018,.012),.69)
for s in [-1,1]:
 N=30;vs=[];fs=[]
 for j in range(N+1):
  t=j/N;x=s*(.010+.051*t)
  z=1.709+.0085*math.sin(t*math.pi*.92)-.004*t
  width=.0007+.0021*(1-t)**.75*math.sin(math.pi*t)**.45
  for k in range(4):
   q=k/3*2-1;vs.append(front_surface(x,z+q*width,.0011))
   if j and k:
    a=j*4+k;fs.append((a-5,a-4,a,a-1))
 new.append(mesh('剑眉实形'+str(s),vs,fs,brown))
 for j in range(20):
  t=j/20;x=s*(.011+.049*t);z=1.709+.0085*math.sin(t*math.pi*.92)-.004*t
  new.append(curve('眉毛独立细丝',[front_surface(x,z-.0014,.0015),front_surface(x+s*.0024,z+.0015,.0018),front_surface(x+s*.0035,z+.0026,.0015)],.00022,brown,res=3,bevel=1))
# Remove old helmet-like geometry; ray-fit new scalp, then sweep real strand locks back.
for o in list(rig.children):
 if '束发' in o.name:bpy.data.objects.remove(o,do_unlink=True)
hair=pbr('动画参照 · 乌黑真实发束',(.008,.0045,.003),.54)
hair.node_tree.nodes.get('Principled BSDF').inputs['Anisotropic'].default_value=.68
hair.node_tree.nodes.get('Principled BSDF').inputs['Specular IOR Level'].default_value=.20
hi=pbr('动画参照 · 发丝细高光',(.013,.008,.005),.63)
lo=pbr('动画参照 · 深墨发束',(.004,.0025,.002),.50)
head_center=Vector((0,-.026,1.688))
def scalp(a,t,extra=.003):
 front=max(0,math.cos(a));back=max(0,-math.cos(a))
 e=1.60-.64*(front**2.5)+.30*back+.070*math.sin(a*2)
 ph=max(.018,t*e);d=Vector((math.sin(a)*math.sin(ph),-math.cos(a)*math.sin(ph),math.cos(ph)))
 hit,normal,_,_=bvh.ray_cast(head_center,d,.40)
 if not hit:hit=head_center+Vector((d.x*.088,d.y*.106,d.z*.128));normal=d
 if normal.dot(d)<0:normal=-normal
 # Slight sculpted fluting; front follows the actual head surface, not a big round shell.
 ridge=(.0011*math.sin(a*59+ph*11)+.0006*math.sin(a*89-ph*6))
 return tuple(hit+d*(extra+ridge))
N=128;R=30;vs=[scalp(i/N*math.tau,j/R,.0045) for j in range(R+1) for i in range(N+1)];fs=[]
for j in range(R):
 for i in range(N):a=j*(N+1)+i;fs.append((a,a+1,a+N+2,a+N+1))
new.append(mesh('贴合头皮 · 不规则发际线',vs,fs,hair))
# Sweep paths from irregular front hairline backwards toward crown. Flatter profile, fine tapered ribbons.
for i in range(92):
 a=(i+.4)/92*math.tau;side=1 if math.sin(a)>=0 else -1;pts=[]
 for j in range(10):
  t=1-j/9*.92
  aa=a+side*.90*(1-t)**1.3+math.sin(a*3)*.09*(1-t)
  pts.append(scalp(aa,t,.0072))
 new.append(curve('梳理背向发束',pts,.00115+random.random()*.00115,hair if i%4 else lo,[.07,.6,1,1,.98,.93,.75,.56,.35,.08],6,1))
 if i%3==0:new.append(curve('发丝细线',[tuple(Vector(p)+Vector((0,-.00035,.00045))) for p in pts],.00027,hi,res=5,bevel=1))
# Volumetric lofted tapered hair lock.
def lock(name,pts,w,th,ma):
 pts=[Vector(p) for p in pts];samples=[]
 for i in range(len(pts)-1):
  a,b=pts[i],pts[i+1]
  h1=a+(pts[min(i+1,len(pts)-1)]-pts[max(i-1,0)])*.16;h2=b-(pts[min(i+2,len(pts)-1)]-a)*.16
  samples.extend(interpolate_bezier(a,h1,h2,b,10)[:-1])
 samples.append(pts[-1]);vs=[];fs=[];N=10
 for j,p in enumerate(samples):
  t=j/(len(samples)-1);d=(samples[min(j+1,len(samples)-1)]-samples[max(j-1,0)]).normalized();a=d.cross(Vector((0,1,0))).normalized();b=d.cross(a).normalized();s=((.25+.75*math.sin(math.pi*min(1,t*.8+.15)))*(1-t**3)+.012)*(.02+.98*smooth(t/.18))
  for k in range(N):
   tht=k/N*math.tau;vs.append(p+(a*math.cos(tht)*w+b*math.sin(tht)*th)*s)
   if j:fs.append(((j-1)*N+k,(j-1)*N+(k+1)%N,j*N+(k+1)%N,j*N+k))
 return mesh(name,vs,fs,ma)
# side-swept bangs: narrow long strand on left, broad sweep back on right.
for s in [-1,1]:
 for i in range(9):
  t=i/8
  if s<0:
   pts=[(-.005-.018*t,-.103,1.813),(-.036-.022*t,-.151,1.787),(-.056-.019*t,-.158,1.737),(-.070-.013*t,-.148,1.68),(-.075-.012*t,-.143,1.56),(-.090-.017*t,-.151,1.34),(-.113-.018*t,-.157,1.0+.16*t)]
  else:
   pts=[(.042+.024*t,-.086,1.804),(.063+.013*t,-.121,1.767),(.079+.009*t,-.102,1.698),(.083+.010*t,-.117,1.56),(.097+.014*t,-.142,1.35),(.116+.013*t,-.151,1.02+.18*t)]
  new.append(lock('额角长发束',pts,.0036+.0015*(i%3),.0024,hair if i%3 else lo))
  if i%3==0:new.append(curve('额角细发丝',[(x,y-.002,z) for x,y,z in pts],.00035,hi,res=7,bevel=1))
 for i in range(25):
  t=i/24;pts=[(s*(.014+.066*t),.043+.019*t,1.795-.02*t),(s*(.052+.042*t),.086+.025*t,1.62),(s*(.065+.078*t),.135+.024*t,1.37),(s*(.081+.099*t),.165+.027*t,1.12),(s*(.086+.143*t),.172+.028*t,.77+.23*t)]
  new.append(lock('背部长发分束',pts,.008+.003*(i%4),.007,hair if i%3 else lo))
  if i%3==0:new.append(curve('背部长发细丝',[(x,y+.007,z) for x,y,z in pts],.00046,hi,res=6,bevel=1))
# Hair tie at posterior crown as seen in the animation profile (not a tall topknot).
for i in range(22):
 a=i/22*math.tau
 pts=[(.029*math.sin(a),.067+.024*math.cos(a),1.801),(.025*math.sin(a+.7),.081+.022*math.cos(a+.7),1.824),(.013*math.sin(a+1.5),.078+.013*math.cos(a+1.5),1.835)]
 new.append(curve('后冠束发',pts,.0023,hair,res=7,bevel=2))
# Change original pin's position gently: older V16 pin is too high; move only its highest vertices.
for o in rig.children:
 if '鎏金黄铜' in o.name:
  for v in o.data.vertices:
   if v.co.z>1.83:v.co.z-=.037;v.co.y+=.030
# Actual robe collar has V-neck and deep black inner fabric; lower the stiff front stand-up strip.
for o in rig.children:
 if o.type!='MESH' or not any(k in o.name for k in ['靛蓝','月白','墨黑','青黛','暗金','鎏金']):continue
 for v in o.data.vertices:
  x,y,z=v.co
  if z>1.50 and abs(x)<.105 and y<-.041:
   amt=smooth((z-1.50)/.077)*smooth((.105-abs(x))/.085)*smooth((-.041-y)/.04)
   v.co.z-=.040*amt
# Model neck down to exposed V collar. Shape conforms to longer animation neck.
neckmat=pbr('自然颈部基色',(.40,.245,.17),.53)
neckmat.node_tree.nodes.get('Principled BSDF').inputs['Subsurface Weight'].default_value=.09
rings=[(1.40,.082,.073,-.015),(1.453,.067,.067,-.019),(1.50,.051,.058,-.021),(1.56,.050,.048,-.015),(1.585,.049,.044,-.008)]
vs=[];fs=[];N=64
for z,rx,ry,cy in rings:
 for k in range(N):a=k/N*math.tau;vs.append((rx*math.sin(a),cy-ry*math.cos(a),z))
for j in range(len(rings)-1):
 for k in range(N):a=j*N+k;b=j*N+(k+1)%N;fs.append((a,b,b+N,a+N))
new.append(mesh('交领V口内真实颈部',vs,fs,neckmat))
# Shoulder ornament from animation: wide gold sculpted U-flared panels with teal enamel insets;
# black scaled sleeve plates under it. Use closed-surface meshed armor, hand-drawn 3D raised filigree.
gold=mat('鎏金黄铜');steel=mat('玄铁甲片');teal=mat('青黛外袍')
gold.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.56,.365,.16,1)
gold.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.30
whitegold=pbr('动画参照 · 银鎏金浮雕边',(.70,.54,.28),.29,.85)
black=pbr('动画参照 · 玄铁鳞皮',(.018,.024,.026),.48,.53)
def plate(s,t,u,offset=0):
 # t=0 upper shoulder, t=1 lower front point. u=0 inner, u=1 outer edge.
 ix=.107+.022*t;ox=.298-.128*t+.018*math.sin(t*math.pi); x=s*(ix+(ox-ix)*u)
 z=1.482+.032*math.sin(u*math.pi/2)-.244*t+.019*math.sin(math.pi*u)*math.sin(math.pi*(1-t))
 y=-.094-.047*t+.019*u-.016*math.sin(u*math.pi)-offset
 return (x,y,z)
for s in [-1,1]:
 # Renormalize winding for mirrored panel, thickness independent.
 N=32;R=24;vs=[plate(s,j/R,i/N,.004) for j in range(R+1) for i in range(N+1)];fs=[]
 for j in range(R):
  for i in range(N):a=j*(N+1)+i;f=(a,a+1,a+N+2,a+N+1);fs.append(f if s>0 else f[::-1])
 new.append(mesh('元婴肩部鎏金护片'+str(s),vs,fs,gold,solid=.0038))
 # Teal inset leaves retain broad gold margins; layering is actual geometry.
 vs2=[plate(s,.055+(j/R)*.86,.115+(i/N)*.73,.0088) for j in range(R+1) for i in range(N+1)]
 new.append(mesh('珐琅青黛肩甲内衬'+str(s),vs2,fs,teal,[(i/N,j/R) for j in range(R+1) for i in range(N+1)],solid=.0013))
 for u in [0,.105,.89,1]:
  new.append(curve('肩甲镂金边线',[plate(s,j/28,u,.012) for j in range(29)],.0035 if u in [0,1] else .0017,whitegold,res=4,bevel=2))
 # Curves flowing from shoulder tip: reference's nested leaf-shaped loops and curled gold veins.
 for k in range(4):
  pts=[]
  for j in range(33):
   t=j/32;angle=t*math.pi*2.0;r=(.28+k*.025)*(1-.78*t);u=.50+r*math.cos(angle+.1*k);v=.14+.14*k+r*.62*math.sin(angle)
   pts.append(plate(s,v,clamp(u),.016))
  new.append(curve('肩甲层叠金叶卷纹',pts,.0024 if k%2==0 else .0017,whitegold,[.2]+[1]*31+[.10],res=5,bevel=2))
 for k in range(2):
  pts=[plate(s,.09+j/25*.85,.20+k*.60+.045*math.sin(j/25*math.pi*2.2+k),.016) for j in range(26)]
  new.append(curve('肩甲长流金丝',pts,.0025,whitegold,res=4,bevel=2))
 # Dark underplate edge follows the shoulder curve; rows of real small brass studs.
 for r in range(5):
  z=1.45-r*.024
  for k in range(8):
   u=k/7;x=s*(.25+.055*math.sin(u*math.pi));y=-.069+.138*u
   # small four-facet metal studs in actual mesh
   r0=.003;verts=[(x-r0,y,z),(x+r0,y,z),(x,y-r0,z),(x,y+r0,z),(x+s*.002,y,z+r0)]
   new.append(mesh('玄甲铆钉',verts,[(0,2,4),(2,1,4),(1,3,4),(3,0,4),(0,3,1,2)],gold))
# Gold belt reference has sculptural central stacked cloud clasp, not a simple oval.
for k in range(3):
 for s in [-1,1]:
  z=1.055-k*.030;x=s*.015
  new.append(curve('腰封如意镂雕',[(x,-.203,z),(s*.044,-.199,z+.017),(s*.068,-.190,z+.006),(s*.051,-.202,z-.013),(s*.022,-.208,z)],.0041,whitegold,res=7,bevel=2))
# convert and skin all new components by semantic regions without disturbing original action data.
bpy.ops.object.select_all(action='DESELECT')
for o in new:o.select_set(True)
bpy.context.view_layer.objects.active=new[0];bpy.ops.object.convert(target='MESH')
new=list(bpy.context.selected_objects);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
from collections import defaultdict
groups=defaultdict(list)
for o in new:
 n=o.name; m=o.data.materials[0].name
 # Groups by material and region; real skin normalized.
 def ws(v):
  x,y,z=v;side='L' if x<0 else 'R'
  if any(k in n for k in ['剑眉','眉毛','贴合头皮','梳理','发丝细线','后冠']):return [('head',1)]
  if any(k in n for k in ['长发分束','额角','长发细丝']):
   if z>1.57:return [('head',1)]
   a=clamp((z-1.09)/.37);return [('hair01',a),('hair02',1-a)]
  if '颈部' in n:return [('neck',1)]
  if '肩' in n or '玄甲' in n:return [('chest',.40),('clavicle.'+side,.60)]
  return [('hips',1)]
 o.parent=rig;vg={b.name:o.vertex_groups.new(name=b.name) for b in rig.data.bones}
 for v in o.data.vertices:
  for k,w in ws(v.co):
   if w>.0001:vg[k].add([v.index],w,'REPLACE')
 groups[m].append(o)
for m,oo in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in oo:o.select_set(True)
 a=oo[0];bpy.context.view_layer.objects.active=a
 if len(oo)>1:bpy.ops.object.join()
 a.name='V17_'+m
 mod=a.modifiers.new('Skeleton skin','ARMATURE');mod.object=rig;mod.use_vertex_groups=True
scene.frame_set(1)
# Reference board as hidden non-rendering image empties; only linked references remain private source.
for filename,loc in [('front.jpg',(-1.4,0,1.6)),('three-quarter.jpg',(1.4,0,1.6))]:
 img=bpy.data.images.load(str(P/'ref'/filename));img.pack()
 o=bpy.data.objects.new('动画截图参照 '+filename,None);scene.collection.objects.link(o);o.empty_display_type='IMAGE';o.data=img;o.empty_display_size=1.3;o.location=loc;o.rotation_euler=(math.pi/2,0,0);o.hide_render=True;o.hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'HanLi_refined_stage.blend'))
print('V17 reference sculpt saved',flush=True)
