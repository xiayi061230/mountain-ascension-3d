import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {WORLD,MAP_WIDTH,zones,regions,height,travelNodes,makeWorld} from './dist/world.js';
import {ARRAY_RADIUS,metresBetween,getTravelNodes,SEA_SCALED_SECTORS} from './dist/world-scale.js';
assert.equal(WORLD,41000);assert.equal(MAP_WIDTH,84000);
assert.equal(zones.length,8);assert.equal(regions.length,11);
assert.equal(zones[0].x,29000);assert.equal(zones[0].z,-20500);
assert.ok(metresBetween(zones[0],zones[1])>8000);assert.ok(metresBetween(zones[0],zones[3])>42000);
let nodes=getTravelNodes(zones);assert.deepEqual(nodes,travelNodes);assert.equal(nodes.length,16);
const scene=new T.Scene(),t=performance.now(),world=makeWorld(scene,{isSoftware:true},'low');
const constructionMs=Math.round(performance.now()-t);assert.equal(world.arrays.length,16);
for(let [i,node] of nodes.entries()){
 let a=world.arrays[i];assert.equal(a.node.id,node.id);assert.equal(a.object.position.x,node.x);assert.equal(a.object.position.z,node.z);
 if(i<8){assert.equal(node.x,zones[i].x);assert.equal(node.z,zones[i].z+26);}
 else if(i<12){assert.equal(node.x,SEA_SCALED_SECTORS[i-8].x);assert.equal(node.z,SEA_SCALED_SECTORS[i-8].z);}else{assert.ok(node.kind==='desert');}
 assert.ok(height(node.x,node.z)>3);
 for(let j=0;j<16;j++){let a=j*Math.PI/8,x=node.x+Math.cos(a)*(ARRAY_RADIUS+.35),z=node.z+Math.sin(a)*(ARRAY_RADIUS+.35);assert.ok(Math.abs(height(x,z)-height(node.x,node.z))<.01,'landing terrace');}
 assert.ok(a.object.userData.isPhysicalTravelArray);let meshes=0; a.object.traverse(o=>{if(o.isMesh)meshes++});assert.ok(meshes>70,'physical array geometry');
}
assert.equal(world.terrainStream.stats().active,97);assert.equal(world.terrainStream.stats().nearSub,24);let maxTotal=0,moves=[];
for(let point of [...nodes,{x:40900,z:40900},{x:-40900,z:-40900},{x:5000,z:-30000}]){
 let from=performance.now();world.update(1,0,'explore',{x:point.x,z:point.z,y:height(point.x,point.z)});
 let ss=world.terrainStream.stats();maxTotal=Math.max(maxTotal,ss.total);assert.equal(ss.active,97);assert.ok(ss.cached<=36&&ss.total<=133);
 // Only active tiles are attached, and they cover this player's exact coordinate.
 assert.equal(world.ground.children.length,97);assert.ok(world.ground.children.some(g=>g.userData.streamTile&&Math.abs(g.position.x-point.x)<30.01&&Math.abs(g.position.z-point.z)<30.01));
 moves.push({id:point.id||'edge',x:point.x,z:point.z,ms:Math.round(performance.now()-from),total:ss.total});
}
assert.ok(world.detailStats.coastSegments>100);assert.equal(Object.keys(world.detailStats.regions).length,8);
assert.ok(Object.values(world.detailStats.outerSea).every(v=>v.props>0));
assert.ok(world.detail.chunks.every(c=>Math.abs(c.x)>1000||Math.abs(c.z)>1000),'no old-scale phantom details');
console.log(JSON.stringify({mapWidth:MAP_WIDTH,worldBound:WORLD,zoneDistances:[metresBetween(zones[0],zones[1]),metresBetween(zones[0],zones[3])],arrays:world.arrays.map(a=>({id:a.node.id,x:a.node.x,z:a.node.z,y:a.y})),constructionMs,maxTotal,stream:world.terrainStream.stats(),moves,detailStats:{props:world.detailStats.props,shore:world.detailStats.coastSegments,regions:Object.keys(world.detailStats.regions).length}},null,2))
