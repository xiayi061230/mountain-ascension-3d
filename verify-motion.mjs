import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {GLTFLoader} from './dist/vendor/loaders/GLTFLoader.js';
import {clone} from './dist/vendor/utils/SkeletonUtils.js';
import {makeGlbHanli} from './dist/hanli-glb.js';
import {makeHero3} from './dist/hero3.js';
import {HEROES} from './dist/cultivation.js';
import {createMotionState,MOTIONS} from './dist/character-motion.js';
// Node renders no image: decode placeholders solely to parse actual GLB skeleton/animation.
globalThis.self=globalThis;
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
if(!globalThis.ProgressEvent)globalThis.ProgressEvent=class{constructor(type,init){this.type=type;Object.assign(this,init)}};
const bytes=fs.readFileSync('dist/art/models/hanli.glb');
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
const actor=makeGlbHanli(gltf,clone);
const joints=(side)=>['upper_arm','forearm','hand'].map(n=>actor.body.getObjectByName(n+side));
const [upperL,elbowL,handL]=joints('L'),[upperR,elbowR,handR]=joints('R');
assert.ok(upperL&&elbowL&&handL&&upperR&&elbowR&&handR);
const worldPos=b=>b.getWorldPosition(new T.Vector3());
const motion=createMotionState();let t=0;
function sample(seconds,speed=0,flight=false){
 let out=[];for(let i=0;i<Math.ceil(seconds*60);i++){t+=1/60;actor.update(t,speed,0,flight,motion.tick(1/60));actor.object.updateMatrixWorld(true);
  out.push({l:worldPos(handL),r:worldPos(handR),lq:elbowL.quaternion.clone(),rq:elbowR.quaternion.clone(),state:actor.object.userData.animation});}
 return out
}
const range=(xs,k)=>Math.max(...xs.map(x=>x[k].z))-Math.min(...xs.map(x=>x[k].z));
const spread=(xs,k)=>Math.max(...xs.map(x=>x[k].x))-Math.min(...xs.map(x=>x[k].x));
const ang=(xs,k)=>Math.max(...xs.map(x=>x[k].angleTo(xs[0][k])))*180/Math.PI;
sample(.2);
let tracked=[];
actor.body.traverse(o=>{if(!o.isSkinnedMesh)return;const si=o.geometry.attributes.skinIndex,sw=o.geometry.attributes.skinWeight;
 for(const side of ['L','R']){const idx=o.skeleton.bones.findIndex(b=>b.name==='forearm'+side);if(idx<0)continue;for(let i=0;i<si.count;i++){if(si.getX(i)===idx&&sw.getX(i)>.6){tracked.push({side,o,i});break;}}}
});
function point(x){x.o.skeleton.update();const v=new T.Vector3().fromBufferAttribute(x.o.geometry.attributes.position,x.i);x.o.applyBoneTransform(x.i,v);return x.o.localToWorld(v)}
for (const x of tracked)x.start=point(x);
let run=[];let skinMovement={L:0,R:0};for(let k=0;k<84;k++){run.push(...sample(1/60,5.2));for(const x of tracked)skinMovement[x.side]=Math.max(skinMovement[x.side],point(x).distanceTo(x.start));}
// Measure the maximum movement over a full gait, not just the final sample.
assert.ok(skinMovement.L>.04&&skinMovement.R>.04,'actual weighted sleeve/forearm vertices deform');assert.ok(range(run,'l')>.12&&range(run,'r')>.12);assert.ok(ang(run,'lq')>15&&ang(run,'rq')>15);
const report={skinMovement,runHandForwardBack:[range(run,'l'),range(run,'r')],runElbowDegrees:[ang(run,'lq'),ang(run,'rq')],gestures:{}};
for(let n of ['Attack','Cast','Guard','Array','Dash']){
 sample(.25);motion.start(n);const a=sample(MOTIONS[n]-.02);assert.ok(a.some(x=>x.state===n));let l=range(a,'l'),r=range(a,'r'),s=spread(a,'l')+spread(a,'r');assert.ok(l+r+s>.18,n+' actual hand translation');report.gestures[n]={forwardBack:[l,r],spread:s};sample(.25);
}
let f=sample(2.2,10,true);assert.ok(range(f,'l')+spread(f,'l')>.06&&range(f,'r')+spread(f,'r')>.06);report.flightHandMotion=[range(f,'l'),range(f,'r')];
// Test rapid rerigger while same clip is executing.
motion.start('Attack');sample(.15);const elapsed=actor.actions.get('Attack').time;motion.start('Attack');sample(.017);assert.ok(actor.actions.get('Attack').time<elapsed);
for (const hero of HEROES){
 const a=makeHero3(hero),before=[];for(let i=0;i<70;i++){a.update(i/60,5,0,false);a.object.updateMatrixWorld(true);before.push({q:a.elbowR.quaternion.clone(),w:worldPos(a.elbowR)})}
 assert.ok(ang(before,'q')>12,hero.name);assert.ok(range(before,'w')>.15,hero.name);
 let skinned=[];a.object.traverse(o=>{if(o.isSkinnedMesh)skinned.push(o)});assert.ok(skinned.length>=2,hero.name);
}
report.proceduralRoster=HEROES.length;report.verifiedIndependentElbows=true;
console.log(JSON.stringify(report,null,2));
