import bpy,math,json
from pathlib import Path
P=Path(__file__).resolve().parent
rig=bpy.data.objects['HanLi_Rig'];bpy.ops.object.select_all(action='DESELECT')
tot=0
for o in rig.children:
 if o.type!='MESH':continue
 bpy.context.view_layer.objects.active=o;o.select_set(True)
 o.data.calc_loop_triangles();n=len(o.data.loop_triangles)
 m=o.data.materials[0].name
 # Priority: face, eye, hair shape, folds, then tiny ornaments.
 target=26000 if '皮肤' in m else 4800 if '眼球' in m else 2400 if '睫毛' in m or '眉毛' in m or '虹膜' in m else 12500 if '发束' in m or '发丝' in m else 9000 if ('靛蓝' in m or '青黛' in m or '玄铁' in m) else 7600 if '鎏金' in m or '暗金' in m or '浮雕' in m else 4500
 if n>target:
  mod=o.modifiers.new('Mobile topology LOD','DECIMATE');mod.ratio=target/n
  # decimate before skeleton deformation
  bpy.ops.object.modifier_move_up(modifier=mod.name)
  bpy.ops.object.modifier_apply(modifier=mod.name)
 o.data.calc_loop_triangles();tot+=len(o.data.loop_triangles);print(m,n,len(o.data.loop_triangles),flush=True);o.select_set(False)
# Reduce texture size for the portable web GLB. Keep originals packed in the .blend.
for im in bpy.data.images:
 if im.size[0]>1024 or im.size[1]>1024:
  scale=min(1024/im.size[0],1024/im.size[1]);im.scale(round(im.size[0]*scale),round(im.size[1]*scale));im.pack()
for o in rig.children:o.select_set(True)
rig.select_set(True);bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(P/'hanli-web.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=True,export_animation_mode='ACTIONS',export_skins=True,export_all_influences=False,export_image_format='AUTO')
print('WEB TRIANGLES',tot,flush=True)
