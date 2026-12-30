// Runtime motion authoring for the Hunyuan skeleton. The GLB mesh, skin weights and
// texture buffers remain intact. Gait samples use rest-space two-link IK, and all
// other clips retain the original authored poses with restrained secondary motion.
import * as T from './vendor/three.module.js';

const CACHE=new WeakMap(), TAU=Math.PI*2, rad=n=>n*Math.PI/180;
const X=new T.Vector3(1,0,0), Y=new T.Vector3(0,1,0), Z=new T.Vector3(0,0,1);
const e3=new T.Euler(), qtmp=new T.Quaternion();
const mix=(a,b,t)=>a+(b-a)*t;
const ease=t=>t*t*(3-2*t);
function swingFoot(p,restX,restY){
 const stance=.57, reach=.218, lift=.125;
 if(p<stance){
  const u=p/stance;
  // Ground-contact interval; the foot travels backwards in character space.
  return {point:new T.Vector3(restX,restY,mix(reach,-reach,u)),toe:5*Math.sin(Math.PI*u)**4};
 }
 const u=(p-stance)/(1-stance);
 // Rounded trajectory: toes lift, knee folds, then heel reaches ahead.
 return {point:new T.Vector3(restX,restY+lift*Math.sin(Math.PI*u)**1.5,mix(-reach,reach,ease(u))),toe:-13*Math.sin(Math.PI*u)+6*Math.sin(2*Math.PI*u)};
}
export function authorHanliMotions(asset,clone){
 if(CACHE.has(asset))return CACHE.get(asset);
 const source=clone(asset.scene), bones=new Map(), rest=new Map();
 source.updateMatrixWorld(true);
 source.traverse(b=>{if(b.isBone){bones.set(b.name,b);rest.set(b.name,{pos:b.position.clone(),quat:b.quaternion.clone(),scale:b.scale.clone(),world:b.getWorldQuaternion(new T.Quaternion()),wp:b.getWorldPosition(new T.Vector3())});}});
 const required=['hips','spine','chest','head','upper_armL','upper_armR','forearmL','forearmR','thighL','thighR','shinL','shinR','footL','footR'];
 if(!required.every(n=>bones.has(n))){CACHE.set(asset,asset.animations);return asset.animations}
 function reset(){for(const [n,b] of bones){let r=rest.get(n);b.position.copy(r.pos);b.quaternion.copy(r.quat);b.scale.copy(r.scale)}}
 function rotate(n,x=0,y=0,z=0){
  const b=bones.get(n),r=rest.get(n);if(!b)return;
  qtmp.setFromEuler(e3.set(rad(x),rad(y),rad(z),'YXZ'));
  b.quaternion.multiply(r.world.clone().invert().multiply(qtmp).multiply(r.world)).normalize();
 }
 function worldRotation(b,q){
  b.quaternion.copy(b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(q)).normalize();
  b.updateWorldMatrix(false,true);
 }
 function aimBone(b,child,target){
  const origin=b.getWorldPosition(new T.Vector3()),actual=child.getWorldPosition(new T.Vector3()).sub(origin).normalize(),desired=target.clone().sub(origin).normalize();
  const q=new T.Quaternion().setFromUnitVectors(actual,desired).multiply(b.getWorldQuaternion(new T.Quaternion()));
  worldRotation(b,q);
 }
 function solveLeg(side,target,toe){
  const t=bones.get('thigh'+side),s=bones.get('shin'+side),f=bones.get('foot'+side);
  const H=t.getWorldPosition(new T.Vector3()),K=s.getWorldPosition(new T.Vector3()),A=f.getWorldPosition(new T.Vector3());
  const l1=K.distanceTo(H),l2=A.distanceTo(K),dir=target.clone().sub(H);
  const distance=T.MathUtils.clamp(dir.length(),Math.abs(l1-l2)+.002,l1+l2-.002);
  dir.normalize();
  const a=(l1*l1-l2*l2+distance*distance)/(2*distance),b=Math.sqrt(Math.max(0,l1*l1-a*a));
  const pole=Z.clone().addScaledVector(dir,-Z.dot(dir)).normalize();
  const knee=H.clone().addScaledVector(dir,a).addScaledVector(pole,b);
  const ankle=H.clone().addScaledVector(dir,distance);
  aimBone(t,s,knee);aimBone(s,f,ankle);
  // Preserve the boot's actual neutral orientation, independent of shin bend.
  worldRotation(f,new T.Quaternion().setFromAxisAngle(X,rad(toe)).multiply(rest.get(f.name).world));
 }
 function run(p){
  const phase=p*TAU,w=Math.cos(phase),s=Math.sin(phase),bounce=(1-Math.cos(2*phase))*.5;
  // Lower hips at heel-strike, rise over the planted foot. A small lateral
  // transfer, pelvis yaw, counter-twist in the torso and steady gaze.
  let hips=bones.get('hips');hips.position.y+=-.054+.028*bounce;hips.position.x+=.025*s;hips.position.z+=.009*Math.sin(2*phase);
  rotate('hips',3,4*w,-2.2*s);rotate('spine',4,-3.8*w,1.8*s);rotate('chest',3.5,-4.2*w,1.1*s);
  rotate('neck',-4,2.4*w,-1.4*s);rotate('head',-3,1.8*w,-.7*s);
  for(const [side,sign] of [['L',1],['R',-1]]){
   const a=sign*w,s2=sign*Math.cos(phase-.42);
   // Opposite arm/leg swing, variable elbow flex and small wrist trailing.
   rotate('clavicle'+side,2*a,-2.1*a,-1.6*sign);
   rotate('upper_arm'+side,29*a+3,2.4*sign,-7.3*sign);
   rotate('forearm'+side,-17-16*(.5-.5*s2),0,1.8*sign);
   rotate('hand'+side,-4+5*sign*Math.sin(phase-.56),0,2*sign);
   rotate('coat'+side,-9.5*a+4,2.4*sign*Math.sin(phase-.28),-1.1*sign);
   rotate('coat_tip'+side,-5.5*sign*Math.cos(phase-.8),1.9*sign*Math.sin(phase-.8),1.4*sign*Math.cos(phase-.8));
  }
  rotate('hair01',5+3.7*Math.sin(phase-.72),2.1*Math.sin(phase-.5),2.7*Math.sin(phase-.8));
  rotate('hair02',4.4*Math.sin(phase-1.1),2.4*Math.sin(phase-.72),3.4*Math.sin(phase-1.0));
  source.updateMatrixWorld(true);
  for(const [side,offset] of [['L',0],['R',.5]]){
   const f=rest.get('foot'+side).wp, step=swingFoot((p+offset)%1,f.x,f.y);
   solveLeg(side,step.point,step.toe);
  }
 }
 function secondary(name,p){
  let phase=p*TAU;
  if(name==='Idle'){
   const breath=Math.sin(phase),shift=Math.sin(phase-.65);
   bones.get('hips').position.x+=.007*shift;
   bones.get('hips').position.y+=.004*breath;
   rotate('hips',0,.75*shift,-.7*shift);rotate('spine',.8*breath,-.60*shift,.6*shift);
   rotate('chest',1.45*breath,.35*shift,.45*shift);rotate('neck',-.4*breath,.8*shift);
   rotate('head',-.7*breath,-1.25*shift,.35*shift);
   rotate('clavicleL',-.8*breath,0,-.7*breath);rotate('clavicleR',-.8*breath,0,.7*breath);
   rotate('forearmL',1.2*shift,0,0);rotate('forearmR',-1.2*shift,0,0);
   rotate('hair01',.7*Math.sin(phase-.5),0,.8*Math.sin(phase-.5));rotate('hair02',1.1*Math.sin(phase-.9),0,1.2*Math.sin(phase-.9));
   return;
  }
  if(name==='Flight'){
   const wave=Math.sin(phase),lag=Math.sin(phase-.75);
   // Leg alignment is deliberately left exactly as authored; floating fabric,
   // shoulders and head move as one continuous wind-driven body.
   rotate('spine',2.5+2.4*wave,1.2*lag,1.3*wave);rotate('chest',2.6+1.4*lag,-1.8*wave,-.8*wave);
   rotate('neck',-2.4-1.4*lag);rotate('head',-2.4-1.3*lag);
   rotate('clavicleL',1.3*wave,0,-1.1*lag);rotate('clavicleR',1.1*lag,0,1.1*wave);
   rotate('forearmL',-3-2.7*lag,0,0);rotate('forearmR',-3-2.7*wave,0,0);
   rotate('hair01',9+2.5*lag,0,2*lag);rotate('hair02',5+3.2*Math.sin(phase-1.1),0,3.4*lag);
   return;
  }
  // Anticipation, release and trailing follow-through, all zero at both ends.
  const wind=p<.24?Math.sin(Math.PI*p/.24):0;
  const release=p>.16&&p<.61?Math.sin(Math.PI*(p-.16)/.45):0;
  const recover=p>.43?Math.sin(Math.PI*(p-.43)/.57):0;
  const lag=p>.30&&p<.92?Math.sin(Math.PI*(p-.30)/.62):0;
  const stab=name==='Attack',cast=name==='Cast',dash=name==='Dash';
  const twist=stab?-7*wind+8*release-3*recover:cast?-4*wind+5*release:0;
  bones.get('hips').position.y+=-.020*wind-.012*release+.018*recover;
  bones.get('hips').position.x+=(stab||cast?-.018:0)*release;
  rotate('hips',dash?5*release:2*release,twist*.45,stab?1.4*release:0);
  rotate('spine',-2*wind+(dash?9:4)*release,twist*.5,-1.2*release);
  rotate('chest',-2.5*wind+4.1*release,twist*.85,1.3*release);
  rotate('head',2*wind-3.4*release,-twist*.36,0);
  rotate('clavicleR',3*wind-2*release,0,0);rotate('clavicleL',2.4*wind-1.8*release,0,0);
  rotate('handR',3*wind-8*release+4*recover,0,stab?3.5*release:0);
  rotate('handL',-2*wind-3*release+3*recover,0,0);
  rotate('coatL',4.2*lag,twist*.28*lag,-1.5*lag);rotate('coatR',3.7*lag,twist*.28*lag,1.5*lag);
  rotate('coat_tipL',4.5*recover,0,2*lag);rotate('coat_tipR',4.5*recover,0,-2*lag);
  rotate('hair01',3.7*lag,twist*.37*lag,0);rotate('hair02',5.5*recover,twist*.4*recover,1.4*lag);
 }
 function author(clip){
  const duration=clip.duration,steps=Math.max(32,Math.ceil(duration*42)),times=Array.from({length:steps+1},(_,i)=>duration*i/steps);
  const trs=clip.tracks.map(t=>{const dot=t.name.lastIndexOf('.'),n=t.name.slice(0,dot),prop=t.name.slice(dot+1);return {track:t,b:bones.get(n),prop,interpolant:t.createInterpolant()}}).filter(t=>t.b);
  const output=new Map([...bones].map(([name])=>[name,{pos:[],quat:[],scale:[]}]));
  for(let i=0;i<=steps;i++){
   const p=i/steps,t=times[i];reset();
   if(clip.name==='Run')run(p);
   else{
    for(const {b,prop,interpolant} of trs)b[prop]?.fromArray(interpolant.evaluate(t));
    secondary(clip.name,p);
   }
   for(const [name,b] of bones){const o=output.get(name),q=b.quaternion;let k=o.quat.length;if(k&&q.x*o.quat[k-4]+q.y*o.quat[k-3]+q.z*o.quat[k-2]+q.w*o.quat[k-1]<0)q.set(-q.x,-q.y,-q.z,-q.w);o.pos.push(...b.position.toArray());o.quat.push(...q.toArray());o.scale.push(...b.scale.toArray());}
  }
  let tracks=[];for(const [name,o] of output){
   tracks.push(new T.VectorKeyframeTrack(name+'.position',times,o.pos),new T.QuaternionKeyframeTrack(name+'.quaternion',times,o.quat),new T.VectorKeyframeTrack(name+'.scale',times,o.scale));
  }
  return new T.AnimationClip(clip.name,duration,tracks);
 }
 let clips=asset.animations.map(author);reset();CACHE.set(asset,clips);return clips;
}
