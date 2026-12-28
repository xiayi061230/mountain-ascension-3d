import bpy, math, random, os, json
from mathutils import Vector
from pathlib import Path
P=Path(__file__).resolve().parent
random.seed(81)
scene=bpy.context.scene
def mat_by(prefix):return next(m for m in bpy.data.materials if m.name.startswith(prefix))
def pbr(name,col,rough=.45,metal=0):
 m=bpy.data.materials.new(name);m.use_nodes=True;m.diffuse_color=(*col,1);p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*col,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;return m
def direct(m,filename,alpha=False,normal=None):
 nt=m.node_tree;p=nt.nodes.get('Principled BSDF')
 for n in list(nt.nodes):
  if n.type not in ('BSDF_PRINCIPLED','OUTPUT_MATERIAL'):nt.nodes.remove(n)
 n=nt.nodes.new('ShaderNodeTexImage');n.image=bpy.data.images.load(str(P/filename),check_existing=True);n.image.pack();nt.links.new(n.outputs['Color'],p.inputs['Base Color'])
 if alpha:nt.links.new(n.outputs['Alpha'],p.inputs['Alpha']);m.surface_render_method='DITHERED'
 if normal:
  t=nt.nodes.new('ShaderNodeTexImage');t.image=bpy.data.images.load(str(normal),check_existing=True);t.image.colorspace_settings.name='Non-Color';t.image.pack()
  no=nt.nodes.new('ShaderNodeNormalMap');no.inputs['Strength'].default_value=.33;nt.links.new(t.outputs['Color'],no.inputs['Color']);nt.links.new(no.outputs[0],p.inputs['Normal'])
 return m
for prefix,filename in [('靛蓝','blue.jpg'),('青黛外袍','teal.jpg'),('月白交领','ice.jpg'),('墨黑','black.jpg'),('腰封皮革','leather.jpg')]:
 m=mat_by(prefix);direct(m,filename,normal=P/'weave.jpg');m.node_tree.nodes.get('Principled BSDF').inputs['Sheen Weight'].default_value=.22
skin=mat_by('皮肤');direct(skin,'skin-m.png',normal=P.parent/'mountain3d/dist/art/characters/skin-normal.png');skin.node_tree.nodes.get('Principled BSDF').inputs['Subsurface Weight'].default_value=.055
hair=mat_by('长发');direct(hair,'long01.png',True);hair.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.52
brow=mat_by('眉毛');direct(brow,'brow-m.png',True)
lash=mat_by('睫毛');direct(lash,'lash.png',True)
gold=mat_by('鎏金');gold.node_tree.nodes.get('Principled BSDF').inputs['Metallic'].default_value=.83
goldDark=mat_by('暗金底');thread=mat_by('暗金绣线');hairSolid=mat_by('束发 | 丝状');hairHi=mat_by('束发 | 高光')
# Remove floating exhibit weapon; game equips its own sword on right-hand bone.
for o in list(bpy.data.objects):
 if o.name.startswith(('CC0 真实人体','青竹蜂云剑','金雷竹剑刃','墨绿剑柄','青玉剑格','剑首','柄缠金线')):
  bpy.data.objects.remove(o,do_unlink=True)
def curve(name,pts,rad,ma,radii=None):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=7;cu.bevel_depth=rad;cu.bevel_resolution=2;sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(pts)-1)
 for i,(b,p) in enumerate(zip(sp.bezier_points,pts)):b.co=p;b.handle_left_type='AUTO';b.handle_right_type='AUTO';b.radius=radii[i] if radii else (.13 if i==len(pts)-1 else .8 if i==0 else 1)
 ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob);ob.data.materials.append(ma);return ob
def ell(name,location,scale,ma,n=24):
 bpy.ops.mesh.primitive_uv_sphere_add(segments=n,ring_count=16,location=location);o=bpy.context.object;o.name=name;o.scale=scale;o.data.materials.append(ma)
 for p in o.data.polygons:p.use_smooth=True
 return o
# New independent sclera/iris, fitted to original eyelids. Real curved iris not a painted black socket.
eye=bpy.data.objects['真实独立眼球'];eye.data.materials.clear()
white=pbr('眼球 · 湿润象牙白',(.84,.80,.73),.23);eye.data.materials.append(white)
iris=pbr('虹膜 · 棕色放射组织',(.12,.07,.035),.24);direct(iris,'iris-disc.png');iris.node_tree.nodes.get('Principled BSDF').inputs['Coat Weight'].default_value=.44
for s in [-1,1]:
 pts=[v.co for v in eye.data.vertices if v.co.x*s>0]
 cx=(min(v.x for v in pts)+max(v.x for v in pts))/2;cy=min(v.y for v in pts)-.0007;cz=(max(v.z for v in pts)+min(v.z for v in pts))/2+.0007
 rr=.0071;N=36;R=6;vs=[];uv=[];fs=[]
 for j in range(R+1):
  for i in range(N+1):
   t=j/R;a=i/N*math.tau;x=t*rr*math.cos(a);z=t*rr*math.sin(a);vs.append((cx+x,cy+.0023*t*t,cz+z));uv.append((.5+x/(rr*2),.5+z/(rr*2)))
   if i and j:
    q=j*(N+1)+i;fs.append((q-N-2,q-N-1,q,q-1))
 me=bpy.data.meshes.new('iris');me.from_pydata(vs,[],fs);me.update();layer=me.uv_layers.new()
 for poly in me.polygons:
  poly.use_smooth=True
  for k in poly.loop_indices:layer.data[k].uv=uv[me.loops[k].vertex_index]
 o=bpy.data.objects.new('虹膜 '+str(s),me);bpy.context.collection.objects.link(o);o.data.materials.append(iris)
# Sculpt a new swept half-up hairstyle, no rectangular hair cards.
for o in list(bpy.data.objects):
 if o.name.startswith(('额侧梳理细发','两鬓垂发','发髻丝束','长发主层','束发髻核心')):bpy.data.objects.remove(o,do_unlink=True)
for m in (hairSolid,hairHi):
 p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(.009,.006,.005,1) if m==hairSolid else (.021,.014,.010,1);p.inputs['Roughness'].default_value=.49;p.inputs['Specular IOR Level'].default_value=.27;p.inputs['Anisotropic'].default_value=.60
def scalp(a,t):
 # Raised side part; smooth scalp envelope with fine carved ridges.
 front=max(0,math.cos(a));back=max(0,-math.cos(a));e=1.63-.62*front**2+.36*back+.085*math.sin(a*2)
 ph=t*e;groove=1+.011*math.cos(a*46+ph*8)+.005*math.sin(a*67-ph*3)
 return (math.sin(a)*.105*math.sin(ph)*groove,-.027-.151*math.cos(a)*math.sin(ph)*groove,1.690+.150*math.cos(ph)*groove)
N=128;R=26;vs=[scalp(i/N*math.tau,j/R) for j in range(R+1) for i in range(N+1)];fs=[]
for j in range(R):
 for i in range(N):q=j*(N+1)+i;fs.append((q,q+1,q+N+2,q+N+1))
me=bpy.data.meshes.new('scalp');me.from_pydata(vs,[],fs);me.update()
for f in me.polygons:f.use_smooth=True
o=bpy.data.objects.new('头皮雕刻发层',me);scene.collection.objects.link(o);o.data.materials.append(hairSolid)
# Groomed swept ribbon locks are tapered in both dimensions, not straight rods.
for i in range(58):
 a=i/58*math.tau;pts=[]
 for j in range(7):
  t=1-j/6*.90;aa=a+.80*(1-t)*math.sin(a+.40);x,y,z=scalp(aa,t);pts.append((x*1.028,y-.002*math.cos(a),z+.0025))
 curve('梳理发束',pts,.0027 if i%3 else .0045,hairSolid,[.25,.8,1,1,.85,.55,.10])
 if i%3==0:curve('贴面细发高光',[(x,y-.0015*math.cos(a),z+.0015) for x,y,z in pts],.00047,hairHi)
bun=ell('束发髻核心',(0,.043,1.840),(.034,.035,.026),hairSolid,40)
for i in range(28):
 a=i*math.tau/28;r=.032
 curve('发髻环绕细束',[(r*math.sin(a),.043+r*math.cos(a),1.829),(.026*math.sin(a+.52),.043+.026*math.cos(a+.52),1.859),(.006*math.sin(a+1.2),.043+.006*math.cos(a+1.2),1.866)],.0021,hairSolid)
def lock(name,pts,width,thick,ma):
 # smooth interpolated real volumetric lock mesh with sectional taper and strand grooves
 from mathutils.geometry import interpolate_bezier
 P=[Vector(p) for p in pts];samples=[]
 for i in range(len(P)-1):
  a=P[i];b=P[i+1];h1=a+(P[min(i+1,len(P)-1)]-P[max(0,i-1)])*.15;h2=b-(P[min(i+2,len(P)-1)]-a)*.15
  samples.extend(interpolate_bezier(a,h1,h2,b,9)[:-1])
 samples.append(P[-1]);v=[];f=[];u=12
 for j,p in enumerate(samples):
  t=j/(len(samples)-1);d=(samples[min(j+1,len(samples)-1)]-samples[max(0,j-1)]).normalized();a=d.cross(Vector((0,1,0))).normalized();b=d.cross(a).normalized();scale=(.22+.78*math.sin(math.pi*min(1,t*.81+.14)))*(1-t**3)+.012
  for k in range(u):
   th=k/u*math.tau;fac=1+.06*math.cos(th*5+t*6);v.append(p+(a*math.cos(th)*width+b*math.sin(th)*thick)*scale*fac)
   if j:f.append(((j-1)*u+k,(j-1)*u+(k+1)%u,j*u+(k+1)%u,j*u+k))
 me=bpy.data.meshes.new(name);me.from_pydata(v,[],f);me.update()
 for p in me.polygons:p.use_smooth=True
 ob=bpy.data.objects.new(name,me);scene.collection.objects.link(ob);ob.data.materials.append(ma)
for s in [-1,1]:
 for i in range(10):
  t=i/9;z0=1.77-.027*t;xx=s*(.059+.025*t)
  pts=[(xx,-.105+.025*t,z0),(s*(.082+.012*t),-.105,1.696),(s*(.082+.018*t),-.132,1.55),(s*(.101+.026*t),-.148,1.35),(s*(.111+.046*t),-.154,1.09+.22*t)]
  lock('额侧垂发细束',pts,.007+.003*(i%3),.005,hairSolid)
  if i%2==0:curve('额侧发丝高光',[(a,b-.006,c) for a,b,c in pts],.00050,hairHi)
 for i in range(17):
  t=i/16;xx=s*(.014+.078*t);yy=.070-.004*t
  pts=[(xx,yy,1.790-.05*t),(s*(.045+.075*t),.113+.016*t,1.61),(s*(.068+.107*t),.15+.026*t,1.35),(s*(.090+.124*t),.18+.030*t,1.10),(s*(.08+.146*t),.182+.030*t,.78+.18*t)]
  lock('背部层叠发束',pts,.014+(i%3)*.003,.009,hairSolid)
  if i%2==0:curve('背部丝缕',[(a,b+.009,c) for a,b,c in pts],.0006,hairHi)
# A few asymmetric swept locks soften the hairline and frame the forehead.
for i in range(8):
 t=i/7
 pts=[(-.012-.008*t,-.142,1.819),(-.038-.020*t,-.163,1.799),(-.066-.015*t,-.173,1.758),(-.079-.012*t,-.147,1.706),(-.087-.012*t,-.136,1.64+.05*t)]
 lock('额侧垂发细束',pts,.0045+.001*(i%3),.0035,hairSolid)
for o in bpy.data.objects:
 if o.name.startswith(('金质束发簪','簪尾雕珠')):o.location.z+=.030
 if o.type=='MESH' and o.name.startswith('韩立 · 面部'):
  for v in o.data.vertices:
   x,y,z=v.co
   if 1.54<z<1.68 and abs(x)<.12:
    fac=1-.065*math.sin(math.pi*(z-1.54)/.14);v.co.x*=fac
# sculpted metalwork filigree on shoulder and fasteners: tapered leaves, scrolling ornamental cords
for s in [-1,1]:
 for j in range(5):
  cx=s*(.215+j*.010);cz=1.486-j*.029
  for k in (-1,1):
   pts=[]
   for t in [i/30 for i in range(31)]:
    a=t*math.tau*1.1;r=.019*(1-t*.8);pts.append((cx+s*(.025+r*math.cos(a)),k*.058-.005+r*math.sin(a)*.45,cz+.016+r*math.sin(a)*.58))
   curve('肩甲镂金卷叶',pts,.0019,gold,[.6]+[1]*29+[.1])
 for j in range(6):
  z=1.38-j*.044;cx=s*(.124-j*.005);cy=-.137-.008*math.sin(j*.7)
  curve('襟饰双叶金绣',[(cx,cy,z-.022),(cx+s*.023,cy-.004,z),(cx,cy-.006,z+.015),(cx-s*.013,cy,z)],.0017,thread)
 # loose narrow fabric ties down waist, separate from embroidered skirt
 for j in range(2):
  x=s*(.097+j*.039)
  curve('腰际垂绦',[(x,-.167,1.019),(x+s*.021,-.183,.93),(x+s*.042,-.184,.78),(x+s*.061,-.19,.60)],.006 if j==0 else .004,mat_by('墨黑'))
  ell('玉珠扣', (x,-.183,.94-j*.04),(.012,.008,.015),mat_by('青玉'),18)
# leg garment under long robe
for s in [-1,1]:
 o=ell('真实腿部裤装',(s*.126,.006,.50),(.091,.091,.38),mat_by('墨黑'),24)
# Slim broad robe hem, within mobile character silhouette; keep actual fitted geometry.
for o in bpy.data.objects:
 if o.type not in ['MESH','CURVE']:continue
 if o.name.startswith(('靛蓝长袍','青黛外袍','外袍','长袍下摆','暗金回云纹')):
  if o.type=='MESH':
   for v in o.data.vertices:
    z=v.co.z
    if z<1.0:v.co.x*=.87+.13*max(0,z)
  else:
   for sp in o.data.splines:
    for b in sp.bezier_points:
     z=b.co.z
     if z<1.0:b.co.x*=.87+.13*max(0,z)
# Tighten billowing sleeves around their rig centre, preserve cuff alignment and trim.
for o in bpy.data.objects:
 if not o.name.startswith(('宽袖','袖口金绣','月白袖衬','袖面流云')):continue
 def narrow(p):
  x,y,z=p;side=-1 if x<0 else 1
  t=max(0,min(1,(1.45-z)/.50));center=side*(.205+.22*t)
  return Vector((center+(x-center)*(.99-.22*math.sin(math.pi*t)),y*(.98-.10*math.sin(math.pi*t)),z))
 if o.type=='MESH':
  inv=o.matrix_world.inverted()
  for v in o.data.vertices:v.co=inv@narrow(o.matrix_world@v.co)
 elif o.type=='CURVE':
  inv=o.matrix_world.inverted()
  for sp in o.data.splines:
   for b in sp.bezier_points:b.co=inv@narrow(o.matrix_world@b.co)
# Select character and apply mesh modifiers with render-quality geometry. Low-res narrow threads retain physical profiles.
bpy.ops.object.select_all(action='DESELECT')
exclude={'展台','Plane'}
objs=[o for o in scene.objects if o.type in ['MESH','CURVE'] and o.name not in exclude and not any(m.name.startswith(('深墨展台','摄影棚地面')) for m in o.data.materials if m)]
for o in objs:
 if o.type=='CURVE':o.data.resolution_u=min(o.data.resolution_u,7);o.data.bevel_resolution=min(o.data.bevel_resolution,1)
 for m in o.modifiers:
  if m.type=='SUBSURF':m.levels=min(m.levels,1)
 o.select_set(True)
bpy.context.view_layer.objects.active=objs[0];bpy.ops.object.convert(target='MESH')
objs=list(bpy.context.selected_objects);bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
# Armature: deform bones plus hair and coat secondary chains. Bind all garment and detail vertices with normalized weights.
bpy.ops.object.select_all(action='DESELECT')
arm=bpy.data.armatures.new('HanLi_Skeleton');rig=bpy.data.objects.new('HanLi_Rig',arm);scene.collection.objects.link(rig);bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
def bone(name,h,t,parent=None):
 b=arm.edit_bones.new(name);b.head=h;b.tail=t
 if parent:b.parent=arm.edit_bones[parent]
 return b
bone('root',(0,0,0),(0,0,.20));bone('hips',(0,0,.87),(0,0,1.07),'root');bone('spine',(0,0,1.07),(0,0,1.30),'hips');bone('chest',(0,0,1.30),(0,0,1.49),'spine');bone('neck',(0,-.015,1.49),(0,-.029,1.60),'chest');bone('head',(0,-.029,1.60),(0,-.033,1.82),'neck')
bone('hair01',(0,.10,1.66),(0,.16,1.33),'head');bone('hair02',(0,.16,1.33),(0,.22,.88),'hair01')
for s,side in [(-1,'L'),(1,'R')]:
 bone('clavicle.'+side,(0,0,1.44),(s*.206,-.008,1.45),'chest')
 bone('upper_arm.'+side,(s*.206,-.008,1.45),(s*.340,-.06,1.20),'clavicle.'+side)
 bone('forearm.'+side,(s*.340,-.06,1.20),(s*.418,-.215,1.015),'upper_arm.'+side)
 bone('hand.'+side,(s*.418,-.215,1.015),(s*.448,-.326,.91),'forearm.'+side)
 bone('thigh.'+side,(s*.125,0,.89),(s*.13,0,.47),'hips')
 bone('shin.'+side,(s*.13,0,.47),(s*.17,0,.12),'thigh.'+side)
 bone('foot.'+side,(s*.17,0,.12),(s*.17,-.16,.07),'shin.'+side)
 bone('coat.'+side,(s*.13,0,1.04),(s*.18,0,.53),'hips')
 bone('coat_tip.'+side,(s*.18,0,.53),(s*.27,.01,.14),'coat.'+side)
bpy.ops.object.mode_set(mode='OBJECT');rig.show_in_front=True
def clamp(x):return max(0,min(1,x))
def mix(a,b,t):t=clamp(t);return [(a,1-t),(b,t)]
def weights(o,p):
 x,y,z=p;side='L' if x<0 else 'R'; ax=abs(x);n=o.name
 if n.startswith(('虹膜','真实独立眼球','真实眉毛','真实睫毛','束发','梳理发束','贴面细发','发髻','头皮雕刻发层','金质束发簪','簪尾')):return [('head',1)]
 if n.startswith(('长发主层','额侧垂发','额侧发丝','背部层叠','背部丝缕')):
  if z>1.57:return mix('hair01','head',(z-1.57)/.12)
  return mix('hair02','hair01',(z-1.07)/.35)
 if n.startswith('韩立'):
  if z>1.49 and ax<.17:return mix('neck','head',(z-1.51)/.10)
  return [('hand.'+side,1)]
 if n.startswith(('肩甲','玄铁铆钉','宽袖','袖口','月白袖衬','袖面')):
  if z>1.34:return mix('upper_arm.'+side,'clavicle.'+side,(z-1.34)/.16*.55)
  return mix('forearm.'+side,'upper_arm.'+side,(z-1.10)/.22)
 if n.startswith(('乌皮靴','靴底','长靴','真实腿')):
  if z<.18:return mix('foot.'+side,'shin.'+side,(z-.09)/.11)
  return mix('shin.'+side,'thigh.'+side,(z-.36)/.24)
 if z<1.05:
  if z>.86:return mix('coat.'+side,'hips',(z-.86)/.19)
  # continuous centerline waist seam, blend both coat sides near center
  t=clamp((x+.09)/.18);a=clamp((z-.39)/.28)
  return [('coat.L',(1-t)*a),('coat.R',t*a),('coat_tip.L',(1-t)*(1-a)),('coat_tip.R',t*(1-a))]
 if z>1.47:return mix('chest','neck',(z-1.47)/.13)
 if z>1.20:return mix('spine','chest',(z-1.20)/.18)
 return mix('hips','spine',(z-1.04)/.17)
for o in objs:
 o.parent=rig
 vg={b.name:o.vertex_groups.new(name=b.name) for b in arm.bones}
 for v in o.data.vertices:
  ws=[(n,w) for n,w in weights(o,v.co) if w>.0001];total=sum(w for n,w in ws)
  for n,w in ws:vg[n].add([v.index],w/total,'REPLACE')
# Merge by material to reduce draw calls, preserve separate skin/face mesh for gallery camera.
from collections import defaultdict
groups=defaultdict(list)
for o in objs:groups[tuple(m.name for m in o.data.materials)].append(o)
merged=[]
for names,oo in groups.items():
 bpy.ops.object.select_all(action='DESELECT')
 for o in oo:o.select_set(True)
 active=oo[0];bpy.context.view_layer.objects.active=active
 if len(oo)>1:bpy.ops.object.join()
 if '皮肤' in active.data.materials[0].name:active.name='HanLi_Skin'
 else:active.name='HanLi_'+str(len(merged))+'_'+active.data.materials[0].name.split('|')[0]
 mod=active.modifiers.new('Skeleton deformation','ARMATURE');mod.object=rig;mod.use_vertex_groups=True
 merged.append(active)
# Four authored looping/clamped skeletal animations. All local rotations are actual keyframes.
scene.render.fps=30
def pose(action,frames,fn):
 rig.animation_data_create();rig.animation_data.action=None
 for b in rig.pose.bones:b.rotation_mode='XYZ';b.rotation_euler=(0,0,0);b.location=(0,0,0)
 for f in frames:
  scene.frame_set(f);d=fn(f)
  for b in rig.pose.bones:
   b.rotation_euler=d.get(b.name,(0,0,0));b.keyframe_insert(data_path='rotation_euler',frame=f,group=b.name)
 if rig.animation_data.action:rig.animation_data.action.name=action
 act=rig.animation_data.action;act.use_fake_user=True;rig.animation_data.action=None
 return act
def idle(f):
 a=math.sin((f-1)/60*math.tau)
 return {'spine':(.018*a,0,.010*a),'chest':(.015*a,0,0),'head':(.01*a,.025*a,0),'hair01':(.03*a,.015*a,0),'hair02':(.045*a,0,.017*a),'coat_tip.L':(.035*a,0,.012*a),'coat_tip.R':(-.035*a,0,-.012*a)}
def run(f):
 a=math.sin((f-1)/24*math.tau);b=math.cos((f-1)/24*math.tau)
 return {'spine':(.08,0,.035*a),'chest':(.02,.05*a,0),'upper_arm.L':(-.40*a,0,.03),'upper_arm.R':(.40*a,0,-.03),'forearm.L':(.17+.16*max(0,a),0,0),'forearm.R':(.17+.16*max(0,-a),0,0),'thigh.L':(.52*a,0,0),'thigh.R':(-.52*a,0,0),'shin.L':(-.55*max(0,-b),0,0),'shin.R':(-.55*max(0,b),0,0),'coat.L':(.25*a,0,0),'coat.R':(-.25*a,0,0),'coat_tip.L':(.15*a,0,.025),'coat_tip.R':(-.15*a,0,-.025),'hair01':(-.13,.025*a,0),'hair02':(-.20,0,.04*a)}
def attack(f):
 t=(f-1)/30;a=math.sin(math.pi*t)
 return {'chest':(.03*a,-.30*a,.12*a),'upper_arm.R':(-.95*a,0,-.62*a),'forearm.R':(.54*a,.17*a,0),'hand.R':(.12*a,0,-.16*a),'upper_arm.L':(.24*a,0,.28*a),'head':(0,.12*a,0),'coat.L':(.08*a,0,.08*a),'coat.R':(-.08*a,0,-.12*a),'hair01':(.07*a,-.18*a,0)}
def flight(f):
 a=math.sin((f-1)/48*math.tau)
 return {'spine':(.045,0,.018*a),'upper_arm.L':(-.13,0,.28),'upper_arm.R':(-.12,0,-.28),'forearm.L':(.12,0,0),'forearm.R':(.12,0,0),'thigh.L':(-.20,0,0),'thigh.R':(.19,0,0),'shin.R':(-.15,0,0),'coat.L':(-.15,0,.09),'coat.R':(-.15,0,-.09),'coat_tip.L':(-.28+.09*a,0,.04),'coat_tip.R':(-.28-.08*a,0,-.04),'hair01':(-.24,0,.04*a),'hair02':(-.34+.07*a,0,.08*a)}
acts=[pose('Idle',range(1,62,10),idle),pose('Run',range(1,26,4),run),pose('Cast',range(1,32,5),attack),pose('Flight',range(1,50,8),flight)]
for b in rig.pose.bones:b.rotation_euler=(0,0,0);b.location=(0,0,0)
scene.frame_set(1)
# Keep actions on the native armature and include named animation clips in GLB via actions export.
rig.animation_data.action=acts[0]
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True)
for o in merged:o.select_set(True)
bpy.context.view_layer.objects.active=rig
scene.render.engine='CYCLES';scene.cycles.samples=36;scene.cycles.use_denoising=False;scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.10
# Adjust studio framing; actual 3D model is rendered directly in Blender.
cam=bpy.data.objects['面部近景'];cam.location=(.10,-2.0,1.72);cam.rotation_euler=(Vector((0,-.035,1.57))-cam.location).to_track_quat('-Z','Y').to_euler();cam.data.lens=86
full=bpy.data.objects['全身角色实拍'];full.location=(1.20,-4.85,1.80);full.rotation_euler=(Vector((0,-.015,.93))-full.location).to_track_quat('-Z','Y').to_euler();full.data.lens=77
scene.camera=full;scene.render.resolution_x=900;scene.render.resolution_y=1200
bpy.ops.wm.save_as_mainfile(filepath=str(P/'韩立_精修骨骼版.blend'))
# Keep exports selected-only; no studio light/camera or exhibit objects.
bpy.ops.export_scene.gltf(filepath=str(P/'hanli.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_all_influences=False,export_image_format='AUTO')
report={'meshes':len(merged),'triangles':0,'bones':len(arm.bones),'actions':[a.name for a in acts]}
for o in merged:o.data.calc_loop_triangles();report['triangles']+=len(o.data.loop_triangles)
(P/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print(report,flush=True)
scene.render.filepath=str(P/'韩立_全身精修.png');bpy.ops.render.render(write_still=True)
scene.camera=cam;scene.render.resolution_x=900;scene.render.resolution_y=1125;scene.render.filepath=str(P/'韩立_面部精修.png');bpy.ops.render.render(write_still=True)
