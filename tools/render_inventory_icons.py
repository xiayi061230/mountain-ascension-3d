"""Original, transparent, PBR-style 3D inventory illustrations, rendered in Blender."""
import bpy, math, random, os
from mathutils import Vector, Quaternion
from math import sin, cos, pi
R=random.Random(31128)
OUT=os.path.join(os.getcwd(),'dist/art/items')
os.makedirs(OUT,exist_ok=True)
def mat(name,col,metal=0,rough=.35,emit=None):
 m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF')
 p.inputs['Base Color'].default_value=(*col,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough
 if emit:p.inputs['Emission Color'].default_value=(*col,1);p.inputs['Emission Strength'].default_value=emit
 return m
def apply(obj,m,smooth=False):
 obj.data.materials.append(m)
 if smooth and obj.type=='MESH':
  for p in obj.data.polygons:p.use_smooth=True
 return obj
def sphere(name,p,scale,m,ico=False,sub=2):
 if ico:bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=sub,radius=1,location=p)
 else:bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=1,location=p)
 o=bpy.context.object;o.name=name;o.scale=scale;return apply(o,m,not ico)
def tube(name,pts,r,m):
 c=bpy.data.curves.new(name,'CURVE');c.dimensions='3D';c.resolution_u=3;c.bevel_depth=r;c.bevel_resolution=3
 s=c.splines.new('POLY');s.points.add(len(pts)-1)
 for q,p in zip(s.points,pts):q.co=(*p,1)
 o=bpy.data.objects.new(name,c);bpy.context.collection.objects.link(o);apply(o,m);return o
def cyl(name,a,b,r1,r2,m,n=32):
 a,b=Vector(a),Vector(b);v=b-a
 bpy.ops.mesh.primitive_cone_add(vertices=n,radius1=r1,radius2=r2,depth=v.length,location=(a+b)/2)
 o=bpy.context.object;o.name=name;o.rotation_euler=v.to_track_quat('Z','Y').to_euler();return apply(o,m,True)
def torus(name,p,major,minor,m,rot=(0,0,0)):
 bpy.ops.mesh.primitive_torus_add(major_segments=64,minor_segments=12,location=p,major_radius=major,minor_radius=minor,rotation=rot)
 o=bpy.context.object;o.name=name;return apply(o,m,True)
def mesh(name,v,f,m):
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
 ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);return apply(ob,m)
def crystal(name,p,r,h,m,ang=0,lean=(0,0),n=5):
 x,y,z=p;v=[]
 for zz,rr in [(0,r*.62),(h*.22,r),(h*.76,r*.78)]:
  for i in range(n):
   a=i*2*pi/n+ang;v.append((x+rr*cos(a)+lean[0]*zz/h,y+rr*sin(a)+lean[1]*zz/h,z+zz))
 v.append((x+lean[0],y+lean[1],z+h));f=[tuple(range(n-1,-1,-1))]
 for j in range(2):
  for i in range(n):f.append((j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i))
 for i in range(n):f.append((2*n+i,2*n+(i+1)%n,3*n))
 return mesh(name,v,f,m)
def setup():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 sc=bpy.context.scene;sc.render.engine='CYCLES';sc.cycles.samples=24;sc.cycles.use_denoising=False;sc.render.resolution_x=256;sc.render.resolution_y=256;sc.render.resolution_percentage=100
 sc.render.image_settings.file_format='PNG';sc.render.image_settings.color_mode='RGBA';sc.render.film_transparent=True
 sc.world.color=(.27,.27,.27);sc.view_settings.view_transform='AgX'
 for loc,energy,size,color in [((2,-4,5),600,4,(1,.87,.72)),((-4,-1,2.7),430,3,(.47,.76,1)),((0,4,4.1),750,3,(.78,1,.92))]:
  bpy.ops.object.light_add(type='AREA',location=loc);o=bpy.context.object;o.data.energy=energy;o.data.shape='DISK';o.data.size=size;o.data.color=color;o.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
def render(name):
 sc=bpy.context.scene;bpy.context.view_layer.update();points=[]
 for o in sc.objects:
  if o.type in ('MESH','CURVE'):
   points += [o.matrix_world@Vector(v) for v in o.bound_box]
 mn=Vector([min(p[i] for p in points) for i in range(3)]);mx=Vector([max(p[i] for p in points) for i in range(3)]);center=(mn+mx)/2
 direction=Vector((3.5,-5.2,3.1)).normalized()
 bpy.ops.object.camera_add(location=center+direction*7.0);cam=bpy.context.object;cam.rotation_euler=(-direction).to_track_quat('-Z','Y').to_euler();cam.data.type='ORTHO';bpy.context.view_layer.update();inv=cam.matrix_world.inverted();projected=[inv@p for p in points];cam.data.ortho_scale=max(max(abs(p.x) for p in projected),max(abs(p.y) for p in projected))*2.28
 sc.camera=cam;sc.render.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
 print('ITEM_RENDERED',name,flush=True)
green=mat('嫩叶青翠',(.12,.46,.11),.03,.36);jade=mat('叶面灵光',(.29,.69,.19),.08,.26);vein=mat('叶脉',(.58,.80,.22),.1,.32);root=mat('药根',(.23,.13,.069),0,.61);flower=mat('灵花浅金',(.91,.67,.17),.1,.35);bud=mat('花心',(.75,.25,.07),.07,.4)
gold=mat('精金',(.85,.48,.08),.83,.27);palegold=mat('精金高光',(.98,.77,.27),.75,.22);darkmetal=mat('灰岩',(.16,.18,.23),.16,.64)
def herb():
 for k in range(7):
  a=k*2*pi/7;L=.64+(k%3)*.10;base=(cos(a)*.07,sin(a)*.07,-.12);end=(cos(a)*L*.42,sin(a)*L*.42,.83+(k%3)*.12)
  pts=[(base[0]*(1-t)+end[0]*t,base[1]*(1-t)+end[1]*t,base[2]*(1-t)+end[2]*t) for t in [0,.25,.5,.75,1]]
  tube('药茎',pts,.021,vein)
  for j,t in enumerate([.35,.60,.82]):
   base=Vector(pts[round(t*4)]);d=Vector((cos(a+j*.55),sin(a+j*.55),.47)).normalized();side=d.cross(Vector((0,0,1))).normalized();size=.60-j*.09; verts=[]
   for i in range(13):
    u=i/12;w=sin(pi*u)*size*.25;mid=base+d*size*u;mid.z+=.04*sin(pi*u)
    verts.extend([tuple(mid-side*w),tuple(mid+Vector((0,0,.045*sin(pi*u)))),tuple(mid+side*w)])
   faces=[]
   for i in range(12):
    for q in range(2):n=i*3+q;faces.append((n,n+3,n+4,n+1))
   o=mesh('灵草叶片',verts,faces,jade if j%2 else green);mod=o.modifiers.new('叶片厚度','SOLIDIFY');mod.thickness=.014
   tube('叶脉',[tuple(base+d*size*u+Vector((0,0,.09*sin(pi*u)))) for u in [0,.25,.5,.75,1]],.008,vein)
  if k%2==0:
   for j in range(5):
    q=j*2*pi/5;sphere('灵花瓣',(end[0]+.105*cos(q),end[1]+.105*sin(q),end[2]),(.11,.08,.045),flower)
   sphere('花心',end,(.075,.075,.075),bud)
 for j in range(6):
  a=j*2*pi/6;tube('药根',[(0,0,-.08),(.10*cos(a),.10*sin(a),-.22),(.24*cos(a),.24*sin(a),-.47),(.31*cos(a),.31*sin(a),-.57)],.025,root)
def ore():
 blue=mat('蓝灵石',(.10,.47,.72),.36,.22);light=mat('晶面',(.40,.81,.98),.27,.18);violet=mat('晶矿紫蓝面',(.18,.30,.56),.42,.27)
 sphere('矿脉底岩',(0,0,-.14),(.77,.51,.30),darkmetal,True,2)
 for x,y,r,h,a in [(0,.02,.30,1.32,.4),(-.39,.05,.20,.82,.15),(.35,-.10,.19,.98,1.2),(.05,.34,.21,.76,.8),(-.13,-.36,.18,.63,.4),(.39,.25,.14,.59,.7)]:
  crystal('六棱灵矿',(x,y,-.12),r,h,blue if h>.9 else light,a,(x*.20,y*.15),6)
 for i in range(10):
  a=i*2*pi/10;crystal('微晶',(cos(a)*.54,sin(a)*.37,-.13),.10,.22+(i%3)*.07,violet,a,n=5)
def pill():
 porcelain=mat('温润青瓷',(.43,.76,.65),.13,.23);white=mat('瓷釉',(.80,.96,.86),.06,.19);wood=mat('药瓶塞',(.30,.14,.056),0,.56);medicine=mat('回元丹',(.83,.39,.09),.35,.25)
 sphere('瓷药瓶',(0,.06,.47),(.43,.40,.52),porcelain)
 cyl('瓶颈',(0,.06,.79),(0,.06,1.13),.24,.21,white);torus('瓶口',(0,.06,1.08),.22,.045,gold);cyl('瓶塞',(0,.06,1.10),(0,.06,1.25),.16,.18,wood)
 for z in [.14,.74]:torus('金丝环',(0,.06,z),.33 if z==.14 else .34,.023,gold)
 for k in range(8):
  a=k*pi/4;tube('描金纹',[(.425*cos(a),.06+.396*sin(a),.46),(.41*cos(a+.1),.06+.37*sin(a+.1),.67)],.014,gold)
 for x,y,z,r in [(.48,-.34,.05,.18),(.20,-.60,.02,.16),(.70,-.09,-.02,.13)]:
  sphere('丹丸',(x,y,z),(r,r,r),medicine)
  torus('丹纹',(x,y,z),r*.94,.009,palegold,(.53,.25,.1))
def geng():
 base=sphere('精金矿石',(0,0,.14),(.70,.51,.46),darkmetal,True,2)
 for x,y,r,h,a in [(-.08,.05,.34,1.03,.4),(.41,.02,.21,.69,.2),(-.42,-.06,.21,.64,.9),(.09,.33,.20,.61,1.4),(.06,-.30,.22,.75,1.0)]:
  crystal('庚精结晶',(x,y,-.11),r,h,gold,a,(x*.20,0),5)
 for i in range(13):
  a=i*2*pi/13;crystal('金晶碎片',(cos(a)*.54,sin(a)*.37,-.13),.095,.19+(i%3)*.08,palegold,a,n=5)
def sword():
 blade=mat('翠竹剑刃',(.10,.65,.46),.64,.19);spine=mat('剑脊',(.56,.98,.75),.63,.15);grip=mat('剑柄',(.035,.16,.105),.12,.42)
 # Real blade with longitudinal ridges and bevel-like diamond cross section.
 verts=[(-.11,0,-.37),(0,-.055,-.37),(.11,0,-.37),(0,.055,-.37),(-.075,0,1.26),(0,-.033,1.26),(.075,0,1.26),(0,.033,1.26),(0,0,1.56)]
 f=[(0,1,2,3)]
 for i in range(4):f.append((i,(i+1)%4,4+(i+1)%4,4+i));f.append((4+i,4+(i+1)%4,8))
 sword=mesh('青竹竹节刃',verts,f,blade)
 for side in [-1,1]:tube('剑刃金线',[(side*.11,0,-.37),(side*.075,0,1.26),(0,0,1.56)],.009,palegold)
 tube('竹脊',[(0,-.056,-.36),(0,-.034,1.25),(0,0,1.56)],.014,spine)
 for z in [-.12,.35,.80]:tube('竹节纹',[(-.086,0,z),(0,-.056,z),(.086,0,z)],.014,palegold)
 cyl('剑柄',(0,0,-.86),(0,0,-.40),.067,.075,grip)
 for j in range(7):torus('缠柄金丝',(0,0,-.83+j*.055),.072,.012,gold)
 cyl('护手',(-.25,0,-.38),(.25,0,-.38),.058,.058,palegold);sphere('柄尾',(0,0,-.91),(.10,.08,.10),gold)
 # rotate the complete sword to a dynamic diagonal rather than upright.
 q=Quaternion(Vector((0,1,0)),.52)
 for o in list(bpy.context.scene.objects):
  if o.type in ('MESH','CURVE'):o.location=q@o.location;o.rotation_mode='QUATERNION';o.rotation_quaternion=q@o.rotation_quaternion
def core(grade):
 palettes={6:((.38,.80,.88),(.76,.99,1),(.12,.32,.42)),7:((.82,.47,.13),(1,.82,.38),(.35,.16,.08)),8:((.66,.075,.21),(1,.26,.36),(.27,.037,.14)),9:((.08,.57,.48),(.47,1,.83),(.14,.29,.33)),10:((.85,.53,.09),(1,.93,.38),(.35,.22,.05))}
 main,light,dark=palettes[grade]
 body=mat('妖丹内核',main,.50,.19);glow=mat('灵核光华',light,.34,.19,.6);shell=mat('丹纹',dark,.65,.26);g=sphere('妖丹',(0,0,.08),(.65,.65,.65),body)
 sphere('内核浮珠',(-.15,-.47,.30),(.16,.095,.14),glow)
 # each orb has grade-dependent raised flowing patterns, not a mere color swap
 for k in range(grade-3):
  a=k*2*pi/(grade-3)
  pts=[]
  for j in range(58):
   t=j/57;theta=a+t*(1.9 if grade==9 else 1.05)+.16*sin(t*4*pi);phi=.22+2.58*t
   rr=.654+.009*sin(t*pi);pts.append((rr*sin(phi)*cos(theta),rr*sin(phi)*sin(theta),.08+rr*cos(phi)))
  tube('玄纹',pts,.013 if grade<9 else .018,glow)
  for j in [8,29,47]:
   p=Vector(pts[j]);n=p.copy();n.z-=.08;n.normalize();ob=sphere('凝纹珠',p+n*.012,(.043,.043,.043),glow,True,2)
 if grade>=8:
  torus('外丹灵环',(0,0,.08),.77,.023,glow,(.5,1.1,.30))
 if grade==10:
  torus('金王灵环',(0,0,.08),.84,.030,palegold,(1.2,.0,.7))
  for i in range(7):
   a=i*2*pi/7;crystal('金丹浮晶',(.78*cos(a),.78*sin(a),.10),.075,.18,palegold,a,n=5)
 elif grade==7:
  for i in range(8):
   a=i*2*pi/8;crystal('狻猊丹焰',(.60*cos(a),.60*sin(a),-.20),.09,.32,glow,a,n=5)
 elif grade==6:
  for i in range(5):
   a=i*2*pi/5;crystal('琉璃晶簇',(.48*cos(a),.48*sin(a),-.42),.10,.30,glow,a,n=6)
 elif grade==8:
  for i in range(5):
   a=i*2*pi/5;sphere('毒灵凝滴',(.73*cos(a),.73*sin(a),.05+.13*sin(a*2)),(.065,.065,.10),glow)
tasks=[('herbs',herb),('ore',ore),('pills',pill),('geng',geng),('sword',sword)]+[(f'core{g}',lambda g=g:core(g)) for g in range(6,11)]
for name,fn in tasks:
 setup();fn();render(name)
