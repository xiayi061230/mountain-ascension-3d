import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {makeWorld,height,travelNodes,biome} from './dist/world.js';
import {DESERT_SITES,desertArray,desertRegion,canUseArray} from './dist/world-scale.js';
import {desertSpotsNear} from './dist/desert-beasts.js';
import {geographicName} from './dist/map-ui.js';
const scene=new T.Scene(),world=makeWorld(scene,{isSoftware:true},'low'),rows=[];
assert.equal(world.arrays.length,16);assert.equal(world.desertHubs.length,4);
for(let [i,q] of DESERT_SITES.entries()){
 const a=desertArray(q,i),p={x:a.x,z:a.z+1.5,y:height(a.x,a.z+1.5)};
 assert.equal(biome(p.x,p.z),'desert');assert.ok(desertRegion(p.x,p.z));
 assert.equal(geographicName(p.x,p.z),'天沙大陆 · '+q.name);
 assert.equal(canUseArray(travelNodes,p,{rank:2}).ok,true);
 assert.equal(canUseArray(travelNodes,p,{rank:1}).ok,false);
 assert.equal(canUseArray(travelNodes,p,{rank:2,airborne:true}).ok,false);
 world.update(0,0,'explore',p);
 let visibleMeshes=0,arch=0;scene.traverseVisible(o=>{if(o.isMesh&&o.parent?.position?.distanceTo(new T.Vector3())>=0&&!o.userData.terrainTile&&!o.userData.ocean)visibleMeshes++;if(o.isGroup&&Math.hypot(o.position.x-q.x,o.position.z-q.z)<65&&o.position.y>1){let n=0;o.traverseVisible(m=>{if(m.isMesh)n++});arch+=n;}});
 assert.ok(arch>100,q.name+' missing architecture');assert.ok(height(a.x,a.z)>3);
 const mobs=desertSpotsNear(p,height,world.obstacles,45);assert.ok(mobs.length>=2,q.name+' missing wildlife');assert.ok(mobs.every(m=>Math.hypot(m.x-a.x,m.z-a.z)>10));
 rows.push({site:q.name,array:a.id,visibleArchitecture:arch,wildlifeNear:mobs.length,ground:Math.round(p.y),terrain:world.terrainStream.stats()});
}
let p={x:-34000,z:31000,y:height(-34000,31000)};world.update(0,0,'explore',p);let n=0;world.ground.traverse(o=>{if(o.name==='风蚀砂岩群'||o.name==='荒漠耐旱灌丛')n+=o.count});assert.ok(n>100,'desert wilderness missing scatter');
assert.ok(desertSpotsNear(p,height,world.obstacles).length>=3);
console.log(JSON.stringify({rows,wildernessProps:n,wildernessWildlife:desertSpotsNear(p,height,world.obstacles).length},null,2));
