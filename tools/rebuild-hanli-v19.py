"""Retopology-preserving Han Li rebuild against the owner's single frontal frame.
Actual geometry, UV maps and normalized skin weights; never a billboard."""
import bpy,bmesh,math,random,sys,numpy as np
from mathutils import Vector,Quaternion
from mathutils.bvhtree import BVHTree
from mathutils.geometry import interpolate_bezier
from collections import defaultdict
from pathlib import Path
P=Path(sys.argv[sys.argv.index('--')+1]);ref=Path(sys.argv[sys.argv.index('--')+2]);random.seed(392)
scene=bpy.context.scene;rig=bpy.data.objects['HanLi_Rig'];skin=bpy.data.objects['HanLi_Skin']
rig.animation_data.action=None
for b in rig.pose.bones:b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0)
scene.frame_set(1)
def clamp(x):return max(0,min(1,x))
def sm(x):x=clamp(x);return x*x*(3-2*x)
def mat(prefix):return next(m for m in bpy.data.materials if m.name.startswith(prefix))
def lin(c):
 c=c/255;return c/12.92 if c<=.04045 else ((c+.055)/1.055)**2.4
def pbr(name,hexcol,rough=.5,metal=0):
 rgb=tuple(lin(int(hexcol[i:i+2],16)) for i in [0,2,4]);m=bpy.data.materials.new(name);m.diffuse_color=(*rgb,1);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*rgb,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
def recolor(m,file):
 p=m.node_tree.nodes.get('Principled BSDF');n=next((n for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and any(l.to_socket==p.inputs['Base Color'] for l in n.outputs['Color'].links)),None)
 if not n:
  n=m.node_tree.nodes.new('ShaderNodeTexImage');m.node_tree.links.new(n.outputs['Color'],p.inputs['Base Color'])
 n.image=bpy.data.images.load(str(P/file),check_existing=True);n.image.pack();p.inputs['Roughness'].default_value=.53;p.inputs['Sheen Weight'].default_value=.25;return m
navy=recolor(mat('靛蓝'),'navy.png');teal=recolor(mat('青黛外袍'),'teal.png');ice=recolor(mat('月白交领'),'ice.png');black=recolor(mat('墨黑'),'black.png')
gold=pbr('V19 · 扫金浮雕铜','b6a06b',.32,.83);goldHi=pbr('V19 · 金边高光','d6c38e',.27,.86);goldDark=pbr('V19 · 暗铜压纹','786747',.40,.72)
red=pbr('V19 · 绛红丝绦','742a2a',.60);red.node_tree.nodes.get('Principled BSDF').inputs['Sheen Weight'].default_value=.4
hair=pbr('V19 · 黑檀发束','242225',.44);hairHi=pbr('V19 · 发束灰棕反光','403c38',.47);hairLo=pbr('V19 · 阴影发束','15171a',.49)
for m in (hair,hairHi,hairLo):
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Anisotropic'].default_value=.62;p.inputs['Specular IOR Level'].default_value=.15;p.inputs['Roughness'].default_value=.57
brow=pbr('V19 · 墨黑眉毛','292321',.71)
# sculpt reference frame proportions: narrower jaw, longer chin, stronger almond apertures,
# straight natural brows, less round nose, closed broader lips.
for o in rig.children:
 if o.type!='MESH':continue
 kind='skin' if o==skin else 'lash' if '睫毛' in o.name else 'iris' if '虹膜' in o.name else None
 if not kind:continue
 for v in o.data.vertices:
  x,y,z=v.co
  if z<1.51 or abs(x)>.14:continue
  ax=abs(x);front=sm((-.035-y)/.085)
  if kind=='skin':
   # widen upper eyelid openings around anatomical iris centers, keep cheek volume.
   eye=math.exp(-((ax-.035)/.026)**4-((z-1.696)/.018)**4)*front
   z+=(z-1.696)*.29*eye
   z+=.0010*eye
   # Reference lips ~.76 interocular distance, rather than old narrow mouth.
   mouth=math.exp(-((x/.039)**6+((z-1.650)/.019)**4))*front
   x*=1+.17*mouth
   dz=float(np.interp(z,[1.52,1.57,1.592,1.613,1.635,1.650,1.666,1.68,1.695,1.735],[0,0,-.003,-.006,-.009,-.010,-.003,-.001,0,0]));z+=dz*front
   # Lower face/chin has a narrow pointed contour.
   lower=math.exp(-((z-1.605)/.042)**2)
   x*=1-.09*lower*sm((ax-.035)/.036)
   z-=.007*math.exp(-((z-1.598)/.028)**2)*front
   nose=math.exp(-((x/.019)**4+((z-1.667)/.025)**4))*front
   x*=1-.15*nose;y+=.0025*nose
  elif kind=='lash':z=1.697+(z-1.696)*1.26
  elif kind=='iris':
   z=1.697+(z-1.698)*.98;x=math.copysign(.033+(abs(x)-.033)*.98,x)
  v.co=(x,y,z)
 o.data.update()
# Thumb side is -local Z. Natural grip around a transverse shaft at x=-.025, y=.10.
# Curl real fingers as curved mesh, not a disconnected prop. Thumb closes toward shaft.
b=rig.data.bones['hand.R'];inv=b.matrix_local.inverted();g=skin.vertex_groups['hand.R'].index
for v in skin.data.vertices:
 if not any(a.group==g and a.weight>.85 for a in v.groups):continue
 q=inv@v.co
 if q.y>.088 and q.z>-.065:
  a=clamp((q.y-.092)/.098)*1.85
  l=q.y-.092
  if l>0:
   rad=.049
   # Curl towards palm normal -X. Preserve phalanx thickness using local tangent.
   xx=q.x; q.x=xx*math.cos(a)-rad*(1-math.cos(a));q.y=.092+rad*math.sin(a)+xx*math.sin(a)
 elif q.z<-.048 and q.y>.035:
  f=sm((-q.z-.048)/.036);q.z+=.020*f;q.x-=.008*f;q.y+=.015*f
 v.co=b.matrix_local@q
skin.data.update()
# Remove the previous broad flat triangles, old eyebrows and heavy helmet-like locks.
for o in list(rig.children):
 if o.type!='MESH':continue
 if o.name.startswith('V17_') and not '颈部' in o.name:bpy.data.objects.remove(o,do_unlink=True)
# Retain original base body, but remove pre-existing high pin, old shoulder plating/central clasp.
def delete_where(o,func):
 bm=bmesh.new();bm.from_mesh(o.data);vv=[v for v in bm.verts if func(v.co)];bmesh.ops.delete(bm,geom=vv,context='VERTS');bm.to_mesh(o.data);bm.free();o.data.update()
for o in list(rig.children):
 if o.type!='MESH':continue
 if 'HanLi_4_' in o.name:delete_where(o,lambda v:v.z>1.70 or (v.z>1.25 and abs(v.x)>.135) or (.88<v.z<1.09 and abs(v.x)<.13 and v.y<-.13) or (v.z>1.45 and abs(v.x)<.15 and v.y<-.035))
 if 'HanLi_12_' in o.name:delete_where(o,lambda v:.86<v.z<1.09 and v.y<-.13)
 if 'HanLi_7_' in o.name:delete_where(o,lambda v:v.z>1.42 and abs(v.x)<.15 and v.y<-.035)
 if 'HanLi_8_' in o.name:delete_where(o,lambda v:(1.16<v.z<1.57 and abs(v.x)<.22 and v.y<-.095) or (1.12<v.z<1.49 and abs(v.x)>.28))
 # eliminate vertical stiff neck strip, allow new V crossover; reshape wide sleeves around arm chains.
 if any(k in o.name for k in ['HanLi_5_','HanLi_9_','HanLi_10_','HanLi_6_']):
  for v in o.data.vertices:
   x,y,z=v.co
   if z>1.46 and abs(x)<.11 and y<-.04:
    v.co.z-=.070*sm((z-1.46)/.11)*sm((.11-abs(x))/.09)
   if 1.08<z<1.56 and abs(x)<.143 and y<-.045:
    v.co.y+=.059*sm((.143-abs(x))/.040)*sm((z-1.08)/.035)
   if 1.0<z<1.48 and abs(x)>.25:
    center=.21+.21*clamp((1.45-z)/.45)
    v.co.x=math.copysign(center+(abs(x)-center)*.79,x)
 if 'HanLi_11_' in o.name or 'HanLi_10_' in o.name:
  for v in o.data.vertices:
   if v.co.z<.20 and abs(v.co.x)>.055:
    c=math.copysign(.166,v.co.x);v.co.x=c+(v.co.x-c)*.78
# Face surface and UV triangle gather for texture fitting against user's image.
skin.data.calc_loop_triangles();uv=skin.data.uv_layers.active.data
tri=[]
for tr in skin.data.loop_triangles:
 vs=[skin.data.vertices[i] for i in tr.vertices]
 if min(v.co.z for v in vs)<1.52 or max(v.co.y for v in vs)>-.025:continue
 tri.append([[*uv[i].uv,*v.co,*v.normal] for i,v in zip(tr.loops,vs)])
np.save(P/'face_uv.npy',np.asarray(tri,np.float32))
verts=[v.co.copy() for v in skin.data.vertices];faces=[list(p.vertices) for p in skin.data.polygons if min(skin.data.vertices[i].co.z for i in p.vertices)>1.505]
bvh=BVHTree.FromPolygons(verts,faces)
def surf(x,z,offset=.001):
 p,_,_,_=bvh.ray_cast(Vector((x,-.50,z)),Vector((0,1,0)),1)
 return (x,p.y-offset if p else -.143,z)
new=[]
def mesh(name,vs,fs,m,kind,uvs=None,solid=0):
 me=bpy.data.meshes.new(name);me.from_pydata(vs,[],fs);me.update();ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob);ob.data.materials.append(m)
 for q in me.polygons:q.use_smooth=True
 if uvs:
  la=me.uv_layers.new()
  for q in me.polygons:
   for k in q.loop_indices:la.data[k].uv=uvs[me.loops[k].vertex_index]
 if solid:
  mod=ob.modifiers.new('衣料真实厚度','SOLIDIFY');mod.thickness=solid
 new.append((ob,kind));return ob
def tube(name,pts,r,m,kind,radii=None,res=5):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=res;cu.bevel_depth=r;cu.bevel_resolution=2;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
 for i,(b,p) in enumerate(zip(sp.bezier_points,pts)):
  b.co=p;b.handle_left_type=b.handle_right_type='AUTO';b.radius=radii[i] if radii else 1
 o=bpy.data.objects.new(name,cu);scene.collection.objects.link(o);o.data.materials.append(m);new.append((o,kind));return o
def ribbon(name,func,mat,kind,N=18,R=30,solid=.0015):
 vs=[func(j/R,i/N) for j in range(R+1) for i in range(N+1)];fs=[]
 for j in range(R):
  for i in range(N):a=j*(N+1)+i;fs.append((a,a+1,a+N+2,a+N+1))
 return mesh(name,vs,fs,mat,kind,[(i/N,j/R) for j in range(R+1) for i in range(N+1)],solid)
# Thick slightly flattened sword eyebrows, actual mesh fitted to forehead surface.
for s in [-1,1]:
 def f(t,u):
  x=s*(.009+.050*t);z=1.720+.0037*math.sin(t*math.pi*.9)-.003*t
  w=(.0027+.0009*math.sin(t*math.pi))*(.20+.80*sm(t/.12))*(1-.85*t**2.2)
  return surf(x,z+(u-.5)*2*w,.0015)
 ribbon('参考剑眉',f,brow,'head',8,36,0)
 for j in range(30):
  t=j/30; x=s*(.011+.046*t);z=1.720+.0037*math.sin(t*math.pi*.9)-.003*t
  tube('眉丝',[surf(x,z-.002,.0016),surf(x+s*.002,z+.0015,.0019),surf(x+s*.004,z+.002,.0015)],.00022,brow,'head',[.4,1,.12],3)
# Sculpted irregular scalp: full swept back volume, low uneven front hairline, no tall bun.
hc=Vector((0,-.024,1.690))
def scalp(a,t,extra=0):
 front=max(0,math.cos(a));back=max(0,-math.cos(a))
 e=1.66-.70*front**2.8+.24*back+.12*math.sin(a*2+.4)*front
 ph=max(.012,e*t);d=Vector((math.sin(a)*math.sin(ph),-math.cos(a)*math.sin(ph),math.cos(ph)))
 hit,n,_,_=bvh.ray_cast(hc,d,.45)
 if hit is None:hit=hc+Vector((d.x*.095,d.y*.119,d.z*.129))
 bump=(.0065+.003*front+.00065*math.sin(a*37+ph*17)+.0004*math.cos(a*69-ph*12))*(.4+.6*sm(t/.25))
 return tuple(hit+d*(bump+extra))
ribbon('真实发际与发冠',lambda t,u:scalp(u*math.tau,t),hair,'head',128,40,.0018)
# Broad curved sculpted locks with small individual strand highlights.
def lock(name,points,width,depth,ma,kind='hair'):
 pp=[Vector(p) for p in points];samp=[]
 for i in range(len(pp)-1):
  a,b=pp[i],pp[i+1];h1=a+(pp[min(i+1,len(pp)-1)]-pp[max(i-1,0)])*.16;h2=b-(pp[min(i+2,len(pp)-1)]-pp[i])*.16;samp.extend(interpolate_bezier(a,h1,h2,b,10)[:-1])
 samp.append(pp[-1]);v=[];f=[];N=12
 for j,p in enumerate(samp):
  t=j/(len(samp)-1);d=(samp[min(j+1,len(samp)-1)]-samp[max(j-1,0)]).normalized();a=d.cross(Vector((0,1,0))).normalized();b=d.cross(a).normalized()
  k=(.42+.58*math.sin(math.pi*t))*(1-.95*t**8)
  for i in range(N):
   th=i/N*math.tau;v.append(p+k*(a*math.cos(th)*width+b*math.sin(th)*depth)*(1+.07*math.sin(th*6+t*10)))
   if j:f.append(((j-1)*N+i,(j-1)*N+(i+1)%N,j*N+(i+1)%N,j*N+i))
 return mesh(name,v,f,ma,kind)
for i in range(58):
 a=(i+.5)/58*math.tau;side=1 if math.sin(a)>0 else -1
 pts=[scalp(a+side*.87*(1-t)**1.55,t,.0008) for t in np.linspace(1,.055,14)]
 tube('后梳发冠细束',pts,.00095+random.random()*.00055,hair if i%5 else hairLo,'head',[.15]+[1]*12+[.05],4)
 if i%3==0:tube('发冠细反光',[(x,y-.0008,z+.0008) for x,y,z in pts],.00045,hairHi,'head', [.2]+[1]*(len(pts)-2)+[.1])
# Sweep separate tapered silk-like locks across the forehead margin in the supplied frame.
for i in range(10):
 t=i/9
 pts=[(.012-.018*t,-.079-.014*t,1.829-.008*t),(-.012-.020*t,-.121,1.812-.008*t),(-.041-.018*t,-.145,1.784-.007*t),(-.065-.010*t,-.149,1.752-.013*t),(-.080-.007*t,-.130,1.710-.012*t)]
 lock('侧分斜梳前额发束',pts,.0055+.0011*(i%3),.0019,hair if i%4 else hairLo,'head')
 if i%3==0:tube('斜梳细发纹',[(x,y-.0017,z) for x,y,z in pts],.00040,hairHi,'head',[.05,1,1,.7,.02])
# Swept lock at left temple, longer fine locks split neatly over both collar sides.
for s in [-1,1]:
 for i in range(16):
  t=i/15;pts=[(s*(.015+.035*t),-.100+.017*t,1.821-.004*t),(s*(.046+.025*t),-.145+.008*t,1.792),(s*(.069+.016*t),-.142,1.738),(s*(.078+.011*t),-.119,1.645),(s*(.094+.014*t),-.156,1.47),(s*(.105+.019*t),-.192,1.26),(s*(.099+.021*t),-.218,.99+.14*t)]
  lock('额鬓弧形长发',pts,.0036+.0016*(i%3),.0028,hair if i%5 else hairLo)
  if i%3==0:tube('额鬓纹理细丝',[(x,y-.002,z) for x,y,z in pts],.00033,hairHi,'hair',[.2]+[1]*5+[.08])
 for i in range(30):
  t=i/29;pts=[(s*(.01+.072*t),.053+.017*t,1.813-.033*t),(s*(.046+.043*t),.085+.019*t,1.63),(s*(.062+.060*t),.121+.026*t,1.39),(s*(.073+.068*t),.159+.021*t,1.14),(s*(.085+.092*t),.177+.018*t,.80+.22*t)]
  lock('背后细层长发',pts,.007+.0023*(i%4),.0055,hair if i%5 else hairLo)
  if i%4==0:tube('背髮束光泽',[(x,y+.004,z) for x,y,z in pts],.00036,hairHi,'hair',[.2,1,1,1,.1])
# Flat silver-gold hairpin partly hidden behind swept crown.
tube('束发短钗',[(-.076,.026,1.751),(-.044,.040,1.751),(.078,.041,1.748)],.0028,goldHi,'head',[.65,1,.6],4)
# Rebuild genuine layered cross-collar, dark V opening and two blue silk lapels.
# All panels conform to a curved chest surface; diagonal crossover runs to opposite waist.
# Wrap each lapel around the actual neckline, tuck the short side UNDER the long side.
def interp(t,arr):return float(np.interp(t,np.linspace(0,1,len(arr)),arr))
for side in [-1,1]:
 def inner(t,u):
  z=1.557-.234*t;cx=side*(.040*(1-t));w=.022+.015*math.sin(math.pi*t);x=cx+side*(u-.5)*w
  y=interp(t,[-.055,-.097,-.135,-.169,-.185])-.004*math.sin(u*math.pi)
  return(x,y,z)
 ribbon('黑色锦织V领',inner,black,'torso',20,40)
 # Left lapel crosses the chest to the waist; the other disappears beneath it halfway.
 def lapel(t,u):
  if side<0:
   z=interp(t,[1.562,1.51,1.453,1.365,1.255,1.15,1.055])
   cx=interp(t,[-.050,-.076,-.067,-.032,.019,.063,.102])
   y=interp(t,[-.054,-.10,-.144,-.177,-.189,-.192,-.183])
   w=interp(t,[.017,.035,.040,.043,.045,.041,.024])
  else:
   z=interp(t,[1.562,1.517,1.465,1.417,1.365,1.31])
   cx=interp(t,[.052,.072,.065,.048,.022,-.004])
   y=interp(t,[-.052,-.094,-.133,-.158,-.179,-.170])
   w=interp(t,[.018,.032,.038,.045,.040,.014])
  x=cx+(u-.5)*w*2
  return(x,y-.012-.0035*math.sin(u*math.pi*2)-.002*math.cos(t*math.pi*16+u*2),z+.003*math.sin(u*math.pi))
 ribbon('月白蓝灰真实交叠衽',lapel,ice,'torso',32,64,.0016)
 for u in [.04,.95]:tube('交领细滚边',[lapel(t,u) for t in np.linspace(0,1,40)],.0012,ice,'torso',[.20]+[1]*38+[.3])
# Long vertical deep-teal vest panels and pale steel-blue pleated front strips.
for s in [-1,1]:
 def vest(t,u):
  z=1.49-1.35*t;cx=s*(.158-.024*math.sin(math.pi*t)+.041*t);w=.026+.032*sm(t/.24)+.005*t;x=cx+s*(u-.5)*w*2
  y=-.113-.095*sm(t/.21)-.009*t+.035*(abs(x)/.22)**1.6-.0035*math.cos(u*math.tau)
  return(x,y,z)
 ribbon('青黛长襟',vest,teal,'garment',24,64,.003)
 for u in [.04,.96]:tube('长襟扫金边',[vest(t,u) for t in np.linspace(0,1,50)],.002,goldDark,'garment')
 def strip(t,u):
  z=1.006-.89*t;x=s*(.043+.022*t+(u-.5)*(.036+.012*t));y=-.219-.021*t-.009*math.cos(u*math.pi*4)
  return(x,y,z)
 ribbon('浅蓝长垂襟褶',strip,ice,'garment',24,55,.0017)
# Reference curved, sculptural metallic shoulder relief on teal enamel panel with wing-like contours.
def plate(s,t,u,offset=0):
 # top edge flares over deltoid, then curves sharply in toward chest
 ix=.115+.012*math.sin(math.pi*t);ox=.309-.150*t-.009*math.sin(t*math.pi)
 x=s*(ix+(ox-ix)*u)
 z=1.494+.019*u+.029*math.sin(u*math.pi)-.245*t+.021*math.sin(t*math.pi)*math.sin(u*math.pi)
 y=-.103-.041*t+.030*u-.019*math.sin(u*math.pi)-offset
 return x,y,z
for s in [-1,1]:
 ribbon('肩甲 · 锻金弧形外壳',lambda t,u:plate(s,t,u,.001),gold,'shoulder',42,38,.005)
 ribbon('肩甲 · 青蓝嵌面',lambda t,u:plate(s,.06+.88*t,.13+.72*u,.007),teal,'shoulder',36,36,.003)
 for u in [0,.12,.88,1]:
  tube('肩甲厚实起伏边缘',[plate(s,t,u,.012) for t in np.linspace(0,1,42)],.0042 if u in [0,1] else .0027,goldHi,'shoulder',[.4]+[1]*40+[.2])
 # Reference has long sweeping organic leaf relief, not evenly-spaced little rings.
 for k in range(4):
  def path(t):
   u=.20+k*.15+.21*math.sin(math.pi*t*1.35+k*.58)*(1-t)
   return plate(s,.015+.95*t,clamp(u),.017+.002*math.sin(math.pi*t))
  tube('弧面金叶主脉',[path(t) for t in np.linspace(0,1,42)],.0035 if k%2==0 else .0026,goldHi,'shoulder',[.25]+[1]*40+[.1])
 for k in range(4):
  t0=.10+k*.18
  for side in [-1,1]:
   pts=[plate(s,t0+.113*math.sin(v*math.pi),.50+side*.33*math.sin(v*math.pi*.95),.015) for v in np.linspace(0,1,24)]
   tube('弧甲如意透雕卷叶',pts,.0026,gold,'shoulder',[.1]+[1]*22+[.1])
# Reference ornate sculpted waist buckle with hanging layered metal pieces and two red tassels.
for k in range(4):
 z=1.055-k*.027;w=.077*(1-k*.13)
 for s in [-1,1]:
  tube('腰扣实体卷云浮雕',[(0,-.230,z+.018),(s*w*.42,-.229,z+.029),(s*w,-.217,z+.010),(s*w*.65,-.231,z-.008),(s*w*.25,-.239,z-.014),(0,-.234,z-.023)],.0061 if k<2 else .0048,goldHi,'hips',[.6,1,1,1,1,.5])
  for j in range(3):
   xx=w*(.23+.20*j)
   tube('腰扣镂叶支线',[(s*xx,-.238,z-.007),(s*(xx+.013),-.240,z+.005),(s*(xx+.017),-.226,z+.013)],.0025,goldDark,'hips',[.2,1,.16])
# pointed lower pendant
for s in [-1,1]:tube('腰扣垂饰',[(s*.032,-.233,.962),(s*.017,-.242,.940),(0,-.241,.911)],.005,gold,'hips',[1,1,.2])
for s in [-1,1]:
 x=s*.079
 for j in range(16):
  dx=(j%4-1.5)*.0025;dy=(j//4-1.5)*.0025
  tube('红丝流苏',[(x+dx,-.213+dy,.967),(x+dx,-.229+dy,.902),(x+dx*1.15,-.239+dy,.827),(x+dx*1.40,-.233+dy,.711+.008*(j%3))],.0013,red,'garment',[.35,1,1,.3])
 tube('流苏金属挂扣',[(x,-.218,.984),(x,-.223,.966),(x,-.227,.950)],.0044,goldHi,'hips',[.5,1,.5])
# Convert all new components, assign anatomically sensible bone weights.
kinds={o.name:k for o,k in new}
bpy.ops.object.select_all(action='DESELECT')
for o,k in new:o.select_set(True)
bpy.context.view_layer.objects.active=new[0][0];bpy.ops.object.convert(target='MESH')
created=list(bpy.context.selected_objects);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
groups=defaultdict(list)
def weights(k,v):
 x,y,z=v;side='L' if x<0 else 'R'
 if k=='head':return [('head',1)]
 if k=='hair':
  if z>1.58:return [('head',1)]
  if z>1.40:
   w=sm((z-1.40)/.18);return [('head',w),('hair01',1-w)]
  w=sm((z-.95)/.45);return [('hair01',w),('hair02',1-w)]
 if k=='shoulder':return [('chest',.45),('clavicle.'+side,.55)]
 if k=='hips':return [('hips',1)]
 if z>1.29:
  w=sm((z-1.29)/.15);return [('spine',1-w),('chest',w)]
 if z>1.05:
  w=sm((z-1.05)/.24);return [('hips',1-w),('spine',w)]
 if z>.88:
  w=sm((z-.88)/.17);return [('coat.'+side,1-w),('hips',w)]
 w=sm((z-.29)/.44);return [('coat.'+side,w),('coat_tip.'+side,1-w)]
for o in created:
 k=kinds[o.name];o.parent=rig;vg={b.name:o.vertex_groups.new(name=b.name) for b in rig.data.bones}
 for v in o.data.vertices:
  for n,w in weights(k,v.co):
   if w>1e-5:vg[n].add([v.index],w,'REPLACE')
 groups[o.data.materials[0].name].append(o)
for m,oo in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in oo:o.select_set(True)
 a=oo[0];bpy.context.view_layer.objects.active=a
 if len(oo)>1:bpy.ops.object.join()
 a.name='V19_'+m;mod=a.modifiers.new('PBR角色骨骼变形','ARMATURE');mod.object=rig
# Reference image hidden as non-rendering Blender board. Not shipped in web model.
img=bpy.data.images.load(str(ref));img.pack();ob=bpy.data.objects.new('用户参考图 · 元婴韩立',None);scene.collection.objects.link(ob);ob.empty_display_type='IMAGE';ob.data=img;ob.empty_display_size=1.7;ob.location=(-1.7,0,1.1);ob.rotation_euler=(math.pi/2,0,0);ob.hide_render=True;ob.hide_set(True)
# Visual source retains high detail and independent mesh, no image plane in render.
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(P/'HanLi_V19_stage.blend'))
print('V19 reference rebuild saved',flush=True)
