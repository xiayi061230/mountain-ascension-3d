import fs from 'node:fs';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {GLTFLoader} from './dist/vendor/loaders/GLTFLoader.js';
import {clone} from './dist/vendor/utils/SkeletonUtils.js';
import {makeGlbHanli} from './dist/hanli-glb.js';
import {makeHero3} from './dist/hero3.js';
import {HEROES} from './dist/cultivation.js';
import {createMotionState} from './dist/character-motion.js';
globalThis.self=globalThis;globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}});globalThis.ProgressEvent??=class{};
const b=fs.readFileSync('dist/art/models/hanli.glb'),g=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
const actor=makeGlbHanli(g,clone);assert.ok(actor.gripSocket.parent.isBone);assert.equal(actor.gripSocket.parent.name,'handR');
actor.object.updateMatrixWorld(true);
const hand=actor.gripSocket.parent,handle=hand.worldToLocal(actor.sword.localToWorld(new T.Vector3(0,-.24,0))),tip=hand.worldToLocal(actor.sword.localToWorld(new T.Vector3(0,1.55,0)));
assert.ok(handle.distanceTo(actor.gripSocket.position)<1e-5);assert.ok(tip.z<handle.z-.7,'blade towards thumb, not wrist');assert.ok(Math.abs(tip.y-handle.y)<1e-5);
const motion=createMotionState();let t=0;function sample(seconds,fly=false,speed=0){const out=[];for(let i=0;i<Math.ceil(seconds*60);i++){t+=1/60;actor.update(t,speed,0,fly,motion.tick(1/60));actor.object.updateMatrixWorld(true);let L=actor.body.getObjectByName('footL'),R=actor.body.getObjectByName('footR');let lp=actor.object.worldToLocal(L.getWorldPosition(new T.Vector3())),rp=actor.object.worldToLocal(R.getWorldPosition(new T.Vector3()));out.push({gap:Math.abs(lp.x-rp.x),dz:Math.abs(lp.z-rp.z),dy:Math.abs(lp.y-rp.y)});}return out}
sample(.5,false);sample(.3,true);let fly=sample(1.8,true,52);motion.start('Cast');let cast=sample(.88,true,52);assert.equal(actor.sword.visible,false);const report={gripCenter:handle.toArray(),bladeDirection:tip.clone().sub(handle).normalize().toArray(),flight:{gap:[Math.min(...fly.map(v=>v.gap)),Math.max(...fly.map(v=>v.gap))],maxFrontBack:Math.max(...fly.map(v=>v.dz)),maxVertical:Math.max(...fly.map(v=>v.dy))},midairCast:{gap:[Math.min(...cast.map(v=>v.gap)),Math.max(...cast.map(v=>v.gap))]}};
console.log(JSON.stringify(report,null,2));
assert.ok(report.flight.gap[0]>.045&&report.flight.gap[1]<.22,'feet remain close but separate');
assert.ok(report.flight.maxFrontBack<.085&&report.midairCast.gap[1]<.22,'parallel legs through midair casting');
sample(.3,false,5);assert.equal(actor.sword.visible,true);
const swords=HEROES.filter(h=>['han','hong','li','wang'].includes(h.id));
for(const h of swords){const m=makeHero3(h);const weapon=m.sword;assert.ok(weapon.parent.isBone);const sword=weapon.children.find(c=>c.name.startsWith('青竹蜂云剑'));assert.ok(sword,h.id);m.object.updateMatrixWorld(true);const centre=weapon.worldToLocal(sword.localToWorld(new T.Vector3(0,-.24,0)));const tip=weapon.worldToLocal(sword.localToWorld(new T.Vector3(0,1.55,0)));assert.ok(centre.length()<1e-5);assert.ok(tip.x<-.4);}
