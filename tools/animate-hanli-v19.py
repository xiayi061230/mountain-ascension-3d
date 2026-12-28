"""Author motions in Blender rig's actual rest basis; preserve geometry and UVs."""
import bpy,math,sys
from mathutils import Quaternion,Vector
from pathlib import Path
out=Path(sys.argv[sys.argv.index('--')+1])
out.mkdir(parents=True,exist_ok=True)
rig=bpy.data.objects['HanLi_Rig'];scene=bpy.context.scene;scene.render.fps=30
rig.animation_data_clear()
for act in list(bpy.data.actions):bpy.data.actions.remove(act)
bones=rig.pose.bones
rest={b.name:b.bone.matrix_local.to_quaternion() for b in bones}
D=math.pi/180
def q(name,x=0,y=0,z=0):
 # Use rig-space axes (not guessed Euler axes on Blender diagonal limb bones).
 rot=Quaternion((0,0,1),z*D)@Quaternion((0,1,0),y*D)@Quaternion((1,0,0),x*D)
 return rest[name].inverted()@rot@rest[name]
def neutral():
 d={'spine':(2,0,0),'chest':(-2,0,0),'neck':(0,0,0),'head':(0,0,0)}
 for s,side in [(-1,'L'),(1,'R')]:
  d['upper_arm.'+side]=(8,-s*2,0)
  d['forearm.'+side]=(8,0,0)
  d['hand.'+side]=(0,0,s*4)
 return d
def idle(t):
 d=neutral();a=math.sin(t*math.tau);b=math.sin(t*math.tau*2)
 d.update(spine=(2+1.5*a,1.2*a,.6*b),chest=(-2+1.5*a,.7*b,1.5*a),head=(1.0*b,-.9*a,-2*a),neck=(.8*a,0,0),hair01=(2*a,1.2*b,1*a),hair02=(4*a,1.5*b,2*a))
 for s,side in [(-1,'L'),(1,'R')]:
  d['clavicle.'+side]=(0,s*1.2*a,0)
  d['upper_arm.'+side]=(8+3*a+s*b,-s*(2+1.1*a),s*.7*b)
  d['forearm.'+side]=(8+4*a+s*b,0,0)
  d['hand.'+side]=(2*a,0,s*(4+b*2))
  d['coat_tip.'+side]=(2*a,1.2*s*b,0)
  if side=='L':
   d['upper_arm.L']=(-2+2*a,-22-1.5*b,0);d['forearm.L']=(-12+2*b,-36-2*a,0);d['hand.L']=(8,-9,-1)
  else:
   d['upper_arm.R']=(11,12,-1);d['forearm.R']=(10,6,0)
  d['thigh.'+side]=(0,s*3,0);d['shin.'+side]=(0,s*2,0)
 return d,(0,0,0)
def run(t):
 a=math.sin(t*math.tau);b=math.cos(t*math.tau);c=math.cos(t*math.tau*2);d=neutral()
 d.update(spine=(10,2*a,8*a),chest=(3,-3*a,-13*a),hips=(0,3*a,6*a),neck=(-8,0,0),head=(-4,0,3*a),hair01=(-7,1.5*b,2*a),hair02=(-13+6*c,3*b,3*a))
 for s,side in [(-1,'L'),(1,'R')]:
  swing=s*a
  d['clavicle.'+side]=(0,-s*(3+2*b),-swing*4)
  d['upper_arm.'+side]=(2-42*swing,-s*(2+3*max(0,swing)),swing*4)
  d['forearm.'+side]=(-25-38*max(0,swing),0,-s*4)
  d['hand.'+side]=(5+8*swing,0,s*5)
  d['thigh.'+side]=(35*swing,0,0)
  d['shin.'+side]=(12+48*max(0,-s*b),0,0)
  d['foot.'+side]=(-9-15*max(0,s*b),0,0)
  d['coat.'+side]=(21*swing+7,-s*4,1.5*a)
  d['coat_tip.'+side]=(12*swing+9,-s*(3+4*b),0)
 return d,(0,0,.025*(1-c))
def flight(t):
 a=math.sin(t*math.tau);b=math.cos(t*math.tau);d=neutral()
 d.update(spine=(12,2*a,3*a),chest=(3,0,-3*a),head=(-11,0,2*a),neck=(-3,0,0),hips=(0,2*b,0),hair01=(-18+5*a,6*b,0),hair02=(-28+10*b,4*a,5*a))
 for s,side in [(-1,'L'),(1,'R')]:
  d['clavicle.'+side]=(0,-s*4,0)
  d['upper_arm.'+side]=(28+4*s*a,s*(8+2*b),s*3)
  d['forearm.'+side]=(-17+4*a,0,s*3)
  d['hand.'+side]=(5+7*b,-s*8,s*10)
  d['thigh.'+side]=(8+s*1.1,s*6.7,0)
  d['shin.'+side]=(9+s*1.2,s*2.4,0)
  d['foot.'+side]=(10,-s*6,0)
  d['coat.'+side]=(9+2*a,s*2,0)
  d['coat_tip.'+side]=(16+4*b,s*3,1*a)
 return d,(0,0,.025*a)
# Distinct cinematic gestures with anticipation, pronounced release and follow-through.
# Each tuple is expressed in rig-space (forward is -Y).
GESTURES={
 'Attack':[(0,{}),(.18,{'chest':(3,0,17),'upper_arm.R':(32,-15,-12),'forearm.R':(-47,0,5),'upper_arm.L':(-12,5,5)}),(.42,{'chest':(9,0,-22),'upper_arm.R':(-69,-8,-13),'forearm.R':(10,-5,0),'hand.R':(-18,0,-15),'upper_arm.L':(18,10,15),'forearm.L':(-25,0,0),'hips':(2,0,12)}),(.68,{'chest':(7,0,-12),'upper_arm.R':(-38,8,18),'forearm.R':(-16,0,-12),'hand.R':(8,0,8),'upper_arm.L':(10,5,0)}),(1,{})],
 'Cast':[(0,{}),(.20,{'chest':(-3,0,8),'upper_arm.R':(-25,-18,10),'forearm.R':(-65,0,-14),'upper_arm.L':(-22,18,-10),'forearm.L':(-65,0,14)}),(.45,{'chest':(6,0,-10),'upper_arm.R':(-73,-16,-8),'forearm.R':(-7,0,-12),'hand.R':(-13,0,-14),'upper_arm.L':(-33,23,6),'forearm.L':(-39,0,10),'head':(2,0,-9)}),(.75,{'upper_arm.R':(-58,-22,-10),'forearm.R':(-12,0,-3),'upper_arm.L':(-21,12,-6),'forearm.L':(-25,0,0)}),(1,{})],
 'Guard':[(0,{}),(.25,{'upper_arm.L':(-36,25,-6),'upper_arm.R':(-36,-25,6),'forearm.L':(-63,0,-18),'forearm.R':(-63,0,18),'chest':(-4,0,0)}),(.52,{'upper_arm.L':(-48,17,3),'upper_arm.R':(-48,-17,-3),'forearm.L':(-45,0,-15),'forearm.R':(-45,0,15),'hand.L':(15,0,-12),'hand.R':(15,0,12),'chest':(3,0,0)}),(.76,{'upper_arm.L':(-32,16,0),'upper_arm.R':(-32,-16,0),'forearm.L':(-36,0,-12),'forearm.R':(-36,0,12)}),(1,{})],
 'Array':[(0,{}),(.20,{'upper_arm.L':(-26,27,10),'upper_arm.R':(-28,-27,-10),'forearm.L':(-68,0,-20),'forearm.R':(-68,0,20),'chest':(-6,0,0)}),(.48,{'upper_arm.L':(-60,72,0),'upper_arm.R':(-66,-72,0),'forearm.L':(-8,0,5),'forearm.R':(-8,0,-5),'hand.L':(-16,0,0),'hand.R':(-16,0,0),'chest':(-6,0,0),'head':(-8,0,0),'coat.L':(0,13,0),'coat.R':(0,-13,0)}),(.72,{'upper_arm.L':(-42,66,5),'upper_arm.R':(-42,-66,-5),'forearm.L':(-14,0,4),'forearm.R':(-14,0,-4),'chest':(2,0,0)}),(1,{})],
 'Dash':[(0,{}),(.22,{'spine':(22,0,0),'chest':(9,0,0),'head':(-15,0,0),'upper_arm.L':(32,18,0),'upper_arm.R':(34,-18,0),'forearm.L':(-14,0,0),'forearm.R':(-14,0,0),'thigh.L':(-24,0,0),'thigh.R':(22,0,0),'shin.R':(37,0,0),'hair01':(-27,0,0),'hair02':(-40,0,0),'coat_tip.L':(48,0,0),'coat_tip.R':(48,0,0)}),(.60,{'spine':(16,0,0),'head':(-11,0,0),'upper_arm.L':(22,32,0),'upper_arm.R':(22,-32,0),'forearm.L':(-9,0,0),'forearm.R':(-9,0,0),'hair01':(-15,0,0),'hair02':(-28,0,0),'coat_tip.L':(30,0,0),'coat_tip.R':(30,0,0)}),(1,{})]
}
def gesture(name,t):
 pts=GESTURES[name];base=neutral()
 for k in range(len(pts)-1):
  ta,da=pts[k];tb,db=pts[k+1]
  if t<=tb+1e-8:
   a=max(0,min(1,(t-ta)/(tb-ta)));a=a*a*(3-2*a)
   d={**base}
   for n in set(da)|set(db):
    v=da.get(n,base.get(n,(0,0,0)));w=db.get(n,base.get(n,(0,0,0)))
    d[n]=tuple((1-a)*x+a*y for x,y in zip(v,w))
   return d,(0,0,0)
 return base,(0,0,0)
def make_action(name,frames,fn):
 rig.animation_data_create();rig.animation_data.action=None
 for b in bones:b.rotation_mode='QUATERNION';b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0)
 for f in range(frames+1):
  frame=f+1;scene.frame_set(frame);d,loc=fn(f/frames)
  for b in bones:
   b.rotation_quaternion=q(b.name,*d.get(b.name,(0,0,0)))
   b.keyframe_insert(data_path='rotation_quaternion',frame=frame,group=b.name)
  b=bones['hips'];b.location=rest['hips'].inverted()@Vector(loc);b.keyframe_insert(data_path='location',frame=frame,group=b.name)
 act=rig.animation_data.action;act.name=name;act.use_fake_user=True;rig.animation_data.action=None
 return act
acts=[make_action('Idle',84,idle),make_action('Run',24,run),make_action('Flight',48,flight)]
for n,f in [('Attack',16),('Cast',28),('Guard',24),('Array',42),('Dash',18)]:acts.append(make_action(n,f,lambda t,n=n:gesture(n,t)))
for b in bones:b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0)
rig.animation_data.action=acts[0];scene.frame_set(1)
# Replace diffuse albedo with the user-photo-projected face map.
skin=bpy.data.objects['HanLi_Skin'];m=skin.data.materials[0];p=m.node_tree.nodes.get('Principled BSDF')
tex=next(n for n in m.node_tree.nodes if n.type=='TEX_IMAGE' and any(l.to_socket==p.inputs['Base Color'] for l in n.outputs['Color'].links))
tex.image=bpy.data.images.load(str(out/'face-v19.jpg'));tex.image.pack()
p.inputs['Roughness'].default_value=.48;p.inputs['Subsurface Weight'].default_value=.085
# Same skin tone for exposed neck.
for m in bpy.data.materials:
 if m.name.startswith('自然颈部基色'):
  m.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.33,.22,.16,1)
 # Hairline and gold colours remain physical PBR.
# Save high-resolution rig with all actions and the supplied hidden reference.
bpy.ops.wm.save_as_mainfile(filepath=str(out/'韩立_V19用户截图重制.blend'))
bpy.ops.object.select_all(action='DESELECT')
rig.select_set(True);bpy.context.view_layer.objects.active=rig
print('CLIPS',[(a.name,a.frame_range[:]) for a in acts],flush=True)
