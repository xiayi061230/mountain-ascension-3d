import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {HEADS} from './dist/art/characters/mesh-data.js';
import {HEROES} from './dist/cultivation.js';
import {makeHero3} from './dist/hero3.js';
import {anatomicalStats} from './dist/anatomical.js';
import {makeItemModel,itemTriangleCount,ITEM_IDS,makeWorldItem} from './dist/item-models.js';
import {makeBambooSword,SwordSwarm,makeFormation} from './dist/armory.js';
import {makeFengleiWings} from './dist/fenglei.js';
const count=o=>{let n=0;o.traverse(a=>{if(a.isMesh)n+=(a.geometry.index?.count||a.geometry.attributes.position.count)/3});return n};
assert.equal(HEROES.length,13);
assert.equal(new Set(Object.values(HEADS).map(d=>d.parts.skin[0])).size,13);
const heroes=[];
for(const h of HEROES){
 const model=makeHero3(h);const stats=anatomicalStats(h.id);
 assert.equal(stats.skin,8640);assert.ok(stats.handL>=3000&&stats.handR>=3000);assert.ok(stats.eyes>=2000);
 assert.ok(model.object.getObjectByName('anatomical-'+h.id+'-skin'));
 assert.equal(model.object.getObjectByName('真实弧面虹膜').geometry.attributes.uv.count>0,true);
 assert.ok(model.object.getObjectByName('anatomical-'+h.id+'-handL'));
 model.update(1,1,.7,false);model.update(2,4,0,true);
 let b=new T.Box3().setFromObject(model.object);assert.ok(Number.isFinite(b.min.x)&&b.max.y>1.7);
 heroes.push({name:h.name,anatomicalTriangles:Object.values(stats).reduce((a,b)=>a+b,0),totalTriangles:count(model.object)});
}
assert.equal(ITEM_IDS.length,10);
let items=ITEM_IDS.map(id=>{const mesh=makeItemModel(id);assert.equal(count(mesh),itemTriangleCount(id));assert.ok(count(mesh)>500);return {id,triangles:count(mesh)}});
for(let id of ['herbs','ore']){let m=makeWorldItem(id);assert.ok(count(m)>200);}
const sword=makeBambooSword(true),wing=makeFengleiWings();assert.ok(count(sword)>10000);assert.ok(count(wing)>80000);
const scene=new T.Scene(),swarm=new SwordSwarm(scene);swarm.show(72,(i,n)=>({p:new T.Vector3(i/10,1,0),dir:new T.Vector3(0,1,0),s:1}));assert.equal(swarm.count,72);
const formation=makeFormation(scene,new T.Vector3(),72);formation.update(1,6);assert.equal(formation.count,72);
console.log(JSON.stringify({heroes,items,sword:count(sword),wing:count(wing),distinctFaces:true,animatedArticulation:true,physicalItemMesh:true,swordSwarm:72},null,2));
