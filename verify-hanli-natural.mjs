import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {GLTFLoader} from './dist/vendor/loaders/GLTFLoader.js';
import {clone} from './dist/vendor/utils/SkeletonUtils.js';
import {authorHanliMotions} from './dist/hanli-motion.js';
import {makeGlbHanli} from './dist/hanli-glb.js';
import {createMotionState} from './dist/character-motion.js';
globalThis.self=globalThis;globalThis.ProgressEvent??=class{};globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});
const buf=fs.readFileSync('dist/art/models/hanli.glb'),g=await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength),'');
const ref=clone(g.scene);ref.updateMatrixWorld(true);const restY=ref.getObjectByName('footL').getWorldPosition(new T.Vector3()).y;
const clips=authorHanliMotions(g,clone);assert.strictEqual(clips,authorHanliMotions(g,clone),'generated clips cached per GLB');
const run=clips.find(c=>c.name==='Run'),actor=clone(g.scene),mixer=new T.AnimationMixer(actor),action=mixer.clipAction(run);action.play();
const samples=[],bone=n=>actor.getObjectByName(n),wp=n=>bone(n).getWorldPosition(new T.Vector3());
for(let i=0;i<240;i++){let p=i/240;mixer.setTime(run.duration*p);actor.updateMatrixWorld(true);samples.push({p,L:wp('footL'),R:wp('footR'),hl:wp('handL'),hr:wp('handR'),hips:wp('hips'),chest:bone('chest').quaternion.clone(),coat:bone('coat_tipL').quaternion.clone(),hair:bone('hair02').quaternion.clone()});}
const range=(a,key,axis)=>Math.max(...a.map(v=>v[key][axis]))-Math.min(...a.map(v=>v[key][axis]));
const ang=(a,key)=>Math.max(...a.map(v=>v[key].angleTo(a[0][key])))*180/Math.PI;
const plant={L:0,R:0};for(let x of samples)for(let [s,off] of [['L',0],['R',.5]]){const p=(x.p+off)%1;if(p>.025&&p<.545)plant[s]=Math.max(plant[s],Math.abs(x[s].y-restY));}
const gait={footStanceError:plant,swingLift:{L:range(samples,'L','y'),R:range(samples,'R','y')},stepTravel:{L:range(samples,'L','z'),R:range(samples,'R','z')},hipVertical:range(samples,'hips','y'),hipLateral:range(samples,'hips','x'),armTravel:{L:range(samples,'hl','z'),R:range(samples,'hr','z')},chestRotationDeg:ang(samples,'chest'),robeRotationDeg:ang(samples,'coat'),hairRotationDeg:ang(samples,'hair')};
assert.ok(plant.L<.012&&plant.R<.012,'rest ankle height stable through stance');assert.ok(gait.swingLift.L>.10&&gait.swingLift.R>.10,'both swing feet lift');assert.ok(gait.stepTravel.L>.38&&gait.stepTravel.R>.38);assert.ok(gait.hipVertical>.02&&gait.hipLateral>.035);assert.ok(gait.armTravel.L>.34&&gait.armTravel.R>.34);assert.ok(gait.chestRotationDeg>6&&gait.robeRotationDeg>7&&gait.hairRotationDeg>6);
// Actual runtime transition: transitions must not jump a hand when movement starts,
// stops, or a rapid repeated skill interrupts the current pose.
const a=makeGlbHanli(g,clone),motion=createMotionState();let time=0;
function tick(speed=0,fly=false){time+=1/60;a.update(time,speed,0,fly,motion.tick(1/60));a.object.updateMatrixWorld(true);return a.body.getObjectByName('handR').getWorldPosition(new T.Vector3())}
const transitions={};function test(label,change){let old=a.body.getObjectByName('handR').getWorldPosition(new T.Vector3());let next=change();transitions[label]=next.distanceTo(old);assert.ok(transitions[label]<.085,label+' does not snap');}
for(let i=0;i<20;i++)tick();test('startRun',()=>tick(5.2));for(let i=0;i<45;i++)tick(5.2);test('stopRun',()=>tick());for(let i=0;i<25;i++)tick();
test('startCast',()=>{motion.start('Cast');return tick()});for(let i=0;i<15;i++)tick();test('retriggerCast',()=>{motion.start('Cast');return tick()});
console.log(JSON.stringify({gait,transitions,clipSamples:run.tracks[0].times.length,meshBytes:buf.length},null,2));
