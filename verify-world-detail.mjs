import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {makeWorld,zones,height,WORLD} from './dist/world.js';
const started=performance.now();
const scene=new T.Scene(),w=makeWorld(scene,{isSoftware:true},'low'),stats=w.detailStats;
assert.equal(zones.length,8);assert.equal(WORLD,41000);
assert.equal(Object.keys(stats.regions).length,8);
for(let q of zones){assert.ok(stats.regions[q.name].props>=60,q.name+' scene lacks detailed geometry');assert.ok(stats.regions[q.name].pavingQuads>=30);assert.equal(q.y,height(q.x,q.z));}
assert.ok(stats.coastSegments>300);assert.equal(Object.keys(stats.outerSea).length,6);assert.ok(Object.values(stats.outerSea).every(v=>v.props>0));
let tiles=0,terrainTriangles=0,details=0,instanceProps=0,triangleCount=0;
scene.traverse(o=>{if(o.userData.terrainTile){tiles++;terrainTriangles+=o.geometry.index.count/3;}if(o.userData.worldDetail){details++;o.traverse(c=>{if(c.isInstancedMesh){instanceProps+=c.count;triangleCount+=c.count*(c.geometry.index?.count||c.geometry.attributes.position.count)/3}else if(c.isMesh)triangleCount+=(c.geometry.index?.count||c.geometry.attributes.position.count)/3})}});
assert.equal(w.ground.children.length,97);assert.equal(tiles,194);assert.equal(terrainTriangles,81*(24*24*2+24*4*2)+16*(10*10*2+10*4*2));assert.ok(instanceProps>2000&&instanceProps<15000);
assert.ok(triangleCount<1700000); // added geometry across whole world, culled by chunk
w.update(0,0,'explore',{x:zones[0].x,z:zones[0].z,y:zones[0].y});
const visible=w.detail.chunks.filter(c=>c.root.visible);assert.ok(visible.length>0&&visible.length<w.detail.chunks.length/3);
let liveTris=0;for(let c of visible)c.root.traverse(o=>{if(o.isMesh)liveTris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)});
assert.ok(liveTris<600000);
for(let q of zones){w.update(0,0,'explore',{x:q.x,z:q.z,y:q.y});assert.ok(w.detail.chunks.some(c=>c.root.visible&&c.root.name===stats.regions[q.name].theme));}
w.update(0,0,'explore',{x:-37900,z:-14700,y:8});assert.ok(w.detail.chunks.some(c=>c.root.visible&&c.root.name==='妖王深海'));
console.log(JSON.stringify({terrainTiles:tiles,terrainTriangles,detailChunks:details,instanceProps,detailTriangles:Math.round(triangleCount),visibleChunksAtStart:visible.length,additionalVisibleTrianglesAtStart:Math.round(liveTris),constructionMs:Math.round(performance.now()-started),stats},null,2));
