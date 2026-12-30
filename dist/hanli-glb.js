// Real Blender GLB character, independently bound to 26 bones, with named glTF clips.
// A single lazily cached template is cloned with independent skeleton instances.
import * as T from './vendor/three.module.js';
import {makeBambooSword} from './armory.js';
import {makeItemModel} from './item-models.js';
import {MOTIONS} from './character-motion.js';
import {authorHanliMotions} from './hanli-motion.js';
let template=null,pending=null,cloneSkeleton=null;
export async function loadHanli(){
 if(template)return template;
 if(!globalThis.document||import.meta.url.startsWith('file:'))return null;
 if(!pending)pending=(async()=>{
  const [{GLTFLoader},{clone}]=await Promise.all([import('./vendor/loaders/GLTFLoader.js'),import('./vendor/utils/SkeletonUtils.js')]);
  const gltf=await new GLTFLoader().loadAsync(new URL('./art/models/hanli.glb?v=hunyuan26',import.meta.url).href);
  cloneSkeleton=clone;
  gltf.scene.traverse(o=>{if(o.isMesh){
   o.castShadow=o.receiveShadow=true;o.frustumCulled=false;
   const mat=o.material;
   if(mat?.name?.includes('眉毛')||mat?.name?.includes('睫毛')){mat.alphaTest=.38;mat.transparent=false;mat.depthWrite=true;mat.side=T.DoubleSide;}
   if(mat?.name?.includes('皮肤'))mat.userData.surface='skin';
  }});
  if(!gltf.scene.getObjectByName('HanLi_Rig')||!gltf.animations.some(a=>a.name==='Run'))throw Error('HanLi GLB missing rig or clips');
  template=gltf;return gltf;
 })().catch(e=>{console.warn('Blender GLB fallback',e);pending=null;return null;});
 return pending;
}
export function makeGlbHanli(asset=template,clone=cloneSkeleton){
 if(!asset||!clone)return null;
 const object=new T.Group(),body=clone(asset.scene);
 body.name='HanLi_Blender_GLB';body.rotation.y=Math.PI;body.scale.setScalar(1.10);object.add(body);
 object.userData.blenderGLB=true;object.userData.modelRevision='hunyuan-v27-motion';
 const clips=authorHanliMotions(asset,clone),mixer=new T.AnimationMixer(body),actions=new Map(clips.map(c=>[c.name,mixer.clipAction(c)]));
 const skeleton=[];body.traverse(o=>{if(o.isBone)skeleton.push(o)});
 let state='Idle',last=null,serial=-1,transition=null,velocity=0,lift=0;actions.get(state)?.play();
 const hand=body.getObjectByName('handR')||body.getObjectByName('hand.R')||body.getObjectByName('hand_R');
 // The revised Hunyuan mesh has a wider palm; grip is fitted to its actual skinned vertex bounds.
 // The model origin is at the guard; put its actual handle midpoint inside the palm.
 const sword=makeBambooSword(false),gripSocket=new T.Group(),gripScale=.52;
 gripSocket.name='RightPalmGrip';gripSocket.position.set(-.031,.071,-.049);
 gripSocket.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(0,0,-1));
 gripSocket.add(sword);sword.scale.setScalar(gripScale);sword.position.set(0,.24*gripScale,0);
 if(hand)hand.add(gripSocket);else object.add(gripSocket);
 sword.visible=false;
 // During flight all gestures keep parallel legs, including a mid-air sword cast.
 const flightClip=clips.find(c=>c.name==='Flight'),lowerFlight=[];
 if(flightClip)for(const tr of flightClip.tracks){const [name,property]=tr.name.split('.');if(!/^(?:thigh|shin|foot|coat|coat_tip)[LR]$/.test(name)&&!/^coattip[LR]$/.test(name))continue;
  const bone=body.getObjectByName(name);if(!bone||property!=='quaternion')continue;lowerFlight.push({bone,interp:tr.createInterpolant()});
 }
 let lowerBlend=0;

 const palm=makeItemModel('palm',{scale:.12});palm.position.set(-.218,.94,-.16);object.add(palm);
 function setAction(name,restart=false){
  if(name===state&&!restart)return;
  const next=actions.get(name);if(!next)return;
  transition={age:0,duration:name==='Flight'?.24:name==='Run'||name==='Idle'?.19:.13,pose:skeleton.map(b=>({q:b.quaternion.clone(),p:b.position.clone(),s:b.scale.clone()}))};
  for(const action of actions.values())if(action!==next)action.stop();
  next.reset();next.enabled=true;next.setEffectiveWeight(1);next.setEffectiveTimeScale(1);
  if(MOTIONS[name]){next.setLoop(T.LoopOnce,1);next.clampWhenFinished=true;next.timeScale=next.getClip().duration/MOTIONS[name];}
  else{next.setLoop(T.LoopRepeat,Infinity);next.clampWhenFinished=false;}
  next.play();state=name;
 }
 function update(t,speed,attack,fly,motion){
  const dt=last===null?1/30:Math.min(.12,Math.max(0,t-last));last=t;
  velocity+=(Math.min(9,speed)-velocity)*(1-Math.exp(-dt*12));
  const requested=motion?.name||(attack>.01?'Attack':fly?'Flight':velocity>(state==='Run'?.20:.36)?'Run':'Idle');
  const next=actions.has(requested)?requested:attack>.01?'Cast':'Idle';
  const restart=!!motion&&serial!==motion.serial;
  if(motion)serial=motion.serial;
  setAction(next,restart);
  if(next==='Run')actions.get('Run').timeScale=Math.min(1.48,Math.max(.78,velocity/4.35));
  if(next==='Flight')actions.get('Flight').timeScale=speed>1?1.25:.82;
  mixer.update(dt);
  if(transition){transition.age+=dt;let u=Math.min(1,transition.age/transition.duration),w=u*u*(3-2*u);
   for(let i=0;i<skeleton.length;i++){const b=skeleton[i],p=transition.pose[i];b.quaternion.slerp(p.q,1-w);b.position.lerp(p.p,1-w);b.scale.lerp(p.s,1-w);}
   if(u===1)transition=null;
  }
  // Preserve flight leg silhouette independent of upper-body casting state.
  lowerBlend+=(Number(fly)-lowerBlend)*(1-Math.exp(-dt*16));
  if(lowerBlend>.01&&flightClip){const phase=(t*(speed>1?1.25:.82))%flightClip.duration;
   for(const {bone,interp} of lowerFlight){const q=new T.Quaternion().fromArray(interp.evaluate(phase));bone.quaternion.slerp(q,lowerBlend);}
  }
  // Han Li controls the flying sword remotely; only directly grasps it for ground running/normal attacks.
  sword.visible=!!hand&&!fly&&(next==='Run'||next==='Attack');
  lift+=(Number(fly)-lift)*(1-Math.exp(-dt*8));
  body.position.y=lift*(.13+Math.sin(t*3.8)*.035);
  body.rotation.x=lift*(.045+Math.min(.11,velocity*.012));
  object.userData.animation=state;
 }
 return {object,body,sword,gripSocket,update,mixer,actions,ready:Promise.resolve(true)};
}
