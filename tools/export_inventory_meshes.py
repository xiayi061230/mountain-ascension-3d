"""Export original Blender inventory object geometry for in-game real 3D viewing.
The artwork generator's material colors and actual mesh surfaces are retained.
No screenshot is projected onto geometry.
"""
import bpy, json, base64, math, numpy as np
from pathlib import Path
src=Path('tools/render_inventory_icons.py').read_text().split('tasks=')[0]
src=src.replace('segments=32,ring_count=20','segments=18,ring_count=12').replace('c.bevel_resolution=3','c.bevel_resolution=1').replace('major_segments=64,minor_segments=12','major_segments=32,minor_segments=6')
exec(compile(src,'render_inventory_icons.py','exec'))
def palm():
 jade=mat('温润古玉 · 墨绿瓶壁',(.018,.20,.105),.24,.21)
 raised=mat('玉脉浅翠',(.20,.58,.29),.25,.25)
 neck=mat('古铜瓶口',(.30,.22,.06),.73,.30)
 # Carved pear-shaped bottle, 52 curved ring sections, hollow collar.
 rings=[(0,.21),(.035,.28),(.10,.33),(.20,.38),(.35,.41),(.54,.39),(.72,.31),(.89,.22),(1.00,.15),(1.12,.126),(1.22,.15),(1.26,.15)]
 vv=[];ff=[];N=64
 for j,(z,r) in enumerate(rings):
  for i in range(N):
   a=2*pi*i/N;f=1+.012*cos(a*8)
   vv.append((r*cos(a)*f,r*sin(a)*f,z))
  if j:
   for i in range(N):ff.append(((j-1)*N+i,(j-1)*N+(i+1)%N,j*N+(i+1)%N,j*N+i))
 ff.append(tuple(range(N-1,-1,-1)))
 ob=mesh('掌天瓶玉胎',vv,ff,jade);mo=ob.modifiers.new('玉壁厚度','SOLIDIFY');mo.thickness=.023;su=ob.modifiers.new('手工磨抛','SUBSURF');su.levels=1
 for p in ob.data.polygons:p.use_smooth=True
 cyl('瓶塞',(0,0,1.22),(0,0,1.34),.12,.12,neck);torus('瓶颈束环',(0,0,1.22),.15,.018,neck)
 # Leaf-like relief lines follow the curved jade surface.
 for k in range(8):
  a=2*pi*k/8
  pts=[]
  for j in range(31):
   t=j/30;z=.13+.76*t;theta=a+.13*sin(t*pi*2);r=float(np.interp(z,[q[0] for q in rings],[q[1] for q in rings]))+.009
   pts.append((r*cos(theta),r*sin(theta),z))
  tube('叶形浅浮雕',pts,.008,raised)
  for j in range(3):
   t=.23+j*.19;z=.13+.76*t;theta=a+.13*sin(t*pi*2);r=float(np.interp(z,[q[0] for q in rings],[q[1] for q in rings]))+.009
   for side in [-1,1]:
    tube('瓶壁玉纹分脉',[(r*cos(theta),r*sin(theta),z),((float(np.interp(z+.04,[q[0] for q in rings],[q[1] for q in rings]))+.008)*cos(theta+side*.12),(float(np.interp(z+.04,[q[0] for q in rings],[q[1] for q in rings]))+.008)*sin(theta+side*.12),z+.04),((float(np.interp(z+.09,[q[0] for q in rings],[q[1] for q in rings]))+.008)*cos(theta+side*.20),(float(np.interp(z+.09,[q[0] for q in rings],[q[1] for q in rings]))+.008)*sin(theta+side*.20),z+.09)],.004,raised)
 for z,r in [(.085,.327),(1.10,.132)]:torus('玉壁云纹环',(0,0,z),r,.011,raised)
def binary(a):return base64.b64encode(np.asarray(a).tobytes()).decode('ascii')
def color_to_srgb(x):return 12.92*x if x<=.0031308 else 1.055*x**(1/2.4)-.055
def export(name):
 bpy.context.view_layer.update();depg=bpy.context.evaluated_depsgraph_get();groups={}
 for o in list(bpy.context.scene.objects):
  if o.type not in ('MESH','CURVE'):continue
  e=o.evaluated_get(depg);me=e.to_mesh();me.calc_loop_triangles()
  if not me.materials: e.to_mesh_clear();continue
  nmat=o.matrix_world.to_3x3().inverted().transposed()
  for tri in me.loop_triangles:
   m=me.materials[tri.material_index];p=m.node_tree.nodes.get('Principled BSDF')
   c=[max(0,min(1,float(v))) for v in p.inputs['Base Color'].default_value[:3]];mat=[int(round(color_to_srgb(v)*255)) for v in c]+[round(p.inputs['Metallic'].default_value,3),round(p.inputs['Roughness'].default_value,3),round(p.inputs['Emission Strength'].default_value,3)]
   k=tuple(mat)
   if k not in groups:groups[k]=[[],[],[],{}]
   vs,ns,idx,seen=groups[k]
   for loopidx,vertidx in zip(tri.loops,tri.vertices):
    v=o.matrix_world@me.vertices[vertidx].co;normal=nmat@me.corner_normals[loopidx].vector;normal.normalize()
    # Blender Z-up -> Three Y-up; right handed transform.
    pos=(v.x,v.z,-v.y);nor=(normal.x,normal.z,-normal.y)
    a=tuple(int(round(x*10000)) for x in pos);n=tuple(int(round(x*127)) for x in nor);key=a+n
    if key not in seen:seen[key]=len(vs)//3;vs.extend(a);ns.extend(n)
    idx.append(seen[key])
  e.to_mesh_clear()
 result=[]
 for key,(v,n,i,_) in groups.items():
  itype='<u2' if len(v)//3<65536 else '<u4'
  result.append([list(key),binary(np.array(v,dtype='<i2')),binary(np.array(n,dtype='i1')),binary(np.array(i,dtype=itype)),itype=='<u4',len(i)//3])
 print('EXPORTED',name,sum(a[-1] for a in result),len(result),flush=True)
 return result
tasks=[('herbs',herb),('ore',ore),('pills',pill),('geng',geng),('palm',palm)]+[(f'core{g}',lambda g=g:core(g)) for g in range(6,11)]
out={}
for name,fn in tasks:
 setup();fn();out[name]=export(name)
Path('dist/art/items/mesh-data.js').write_text('/* Original Blender prop mesh export; actual 3D geometry. */\nexport const ITEM_MESHES='+json.dumps(out,separators=(',',':'))+';\n')
