import bpy,sys
from pathlib import Path
from mathutils import Vector
P=Path(sys.argv[sys.argv.index('--')+1]);s=bpy.context.scene;r=bpy.data.objects['HanLi_Rig']
s.render.engine='CYCLES';s.cycles.samples=18;s.cycles.use_denoising=False;s.cycles.use_adaptive_sampling=True;s.cycles.adaptive_threshold=.14
s.render.resolution_percentage=100
r.animation_data.action=bpy.data.actions['Idle'];s.frame_set(1)
c=bpy.data.objects['面部近景'];c.data.type='ORTHO';c.data.ortho_scale=.36;c.location=(0,-2,1.68);c.rotation_euler=(Vector((0,0,1.68))-c.location).to_track_quat('-Z','Y').to_euler();s.camera=c;s.render.resolution_x=s.render.resolution_y=640
s.render.filepath=str(P/'V19_面部.png');bpy.ops.render.render(write_still=True)
c.data.type='ORTHO';c.data.ortho_scale=2.02;c.location=(0,-4,1.02);c.rotation_euler=(Vector((0,0,1.02))-c.location).to_track_quat('-Z','Y').to_euler()
s.render.resolution_x=600;s.render.resolution_y=880;s.render.filepath=str(P/'V19_全身.png');bpy.ops.render.render(write_still=True)
# Verify close leg pose in actual mesh with source action as well.
r.animation_data.action=bpy.data.actions['Flight'];s.frame_set(13);s.render.filepath=str(P/'V19_飞行.png');bpy.ops.render.render(write_still=True)
