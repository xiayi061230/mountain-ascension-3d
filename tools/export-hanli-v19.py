import bpy,math,sys,json
from pathlib import Path
P=Path(sys.argv[sys.argv.index('--')+1]);rig=bpy.data.objects['HanLi_Rig'];bpy.ops.object.select_all(action='DESELECT')
# Preserve true high fidelity face topology and silhouette; decimate ornaments and fine groom for game.
rig.animation_data.action=None
for b in rig.pose.bones:b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0)
bpy.context.scene.frame_set(1)
total=0
for o in list(rig.children):
 if o.type!='MESH':continue
 bpy.context.view_layer.objects.active=o;o.select_set(True)
 o.data.calc_loop_triangles();n=len(o.data.loop_triangles);name=o.name
 target=38000 if 'Skin' in name else 4800 if '眼球' in name else 2000 if any(k in name for k in ('虹膜','睫毛','眉毛')) else 11500 if '发束' in name else 14500 if any(k in name for k in ('靛蓝','青黛','月白')) else 7500 if '金' in name or '铜' in name else 7000 if '玄铁' in name else 4100
 if n>target:
  mod=o.modifiers.new('Mobile topology budget','DECIMATE');mod.ratio=target/n;bpy.ops.object.modifier_move_up(modifier=mod.name);bpy.ops.object.modifier_apply(modifier=mod.name)
 o.data.calc_loop_triangles();total+=len(o.data.loop_triangles);print(name,n,len(o.data.loop_triangles),flush=True);o.select_set(False)
for im in bpy.data.images:
 if im.size[0]>1024 or im.size[1]>1024:
  k=min(1024/im.size[0],1024/im.size[1]);im.scale(round(im.size[0]*k),round(im.size[1]*k));im.pack()
for o in rig.children:o.select_set(True)
rig.select_set(True);bpy.context.view_layer.objects.active=rig
rig.animation_data.action=bpy.data.actions['Idle']
bpy.ops.export_scene.gltf(filepath=str(P/'hanli-v19.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_all_influences=False,export_image_format='AUTO')
print('MOBILE TRIANGLES',total,flush=True)
