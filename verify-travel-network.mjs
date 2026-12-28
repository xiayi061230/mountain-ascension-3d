import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {zones,height,MAP_WIDTH,WORLD} from './dist/world.js';
import {WORLD_SCALE,getTravelNodes,SEA_SCALED_SECTORS,ARRAY_RADIUS,migrateV20Point,distanceText,canUseArray,metresBetween,zoneArray,DESERT_SITES,desertArray} from './dist/world-scale.js';
import {seaSpotsNear,inOuterSea} from './dist/sea-beasts.js';
import {mapRatio,mapCoord} from './dist/map-ui.js';
assert.equal(MAP_WIDTH,84000);assert.equal(WORLD,41000);
assert.equal(zones[0].x,29000);assert.equal(zones[0].z,-20500);
assert.ok(metresBetween(zones[0],zones[1])>8000);assert.ok(metresBetween(zones[0],zones[3])>42000);
const travelNodes=getTravelNodes(zones,SEA_SCALED_SECTORS);assert.equal(travelNodes.length,16);
for(const n of travelNodes){assert.ok(height(n.x,n.z)>.35);assert.ok(Math.abs(mapCoord(mapRatio(n.x))-n.x)<1e-6);}
assert.deepEqual(migrateV20Point({x:290,z:-188},zones),{x:29000,z:-20483});
assert.deepEqual(migrateV20Point({x:4,z:4},zones),{x:400,z:400});
assert.equal(distanceText(42000),'42.0km');
assert.equal(canUseArray(travelNodes,{x:29000,z:-20483},{rank:7}).ok,false);
assert.equal(canUseArray(travelNodes,travelNodes[0],{rank:7,airborne:true}).ok,false);
assert.equal(canUseArray(travelNodes,travelNodes[0],{rank:7}).ok,true);
const wild={x:-36000,z:-24500};assert.ok(inOuterSea(wild.x,wild.z));assert.ok(seaSpotsNear(wild,45).length>5);
globalThis.innerWidth=820;globalThis.innerHeight=369;globalThis.devicePixelRatio=1;globalThis.matchMedia=()=>({matches:true});
const els=new Map(),saved=new Map();function mock(){let ch=new Map();return {style:{setProperty(){},removeProperty(k){delete this[k]}},dataset:{},classList:{add(){},remove(){},toggle(){}},querySelector(k){if(!ch.has(k))ch.set(k,mock());return ch.get(k)},textContent:'',innerHTML:'',hidden:false,disabled:false,play(){return Promise.resolve()},pause(){},setAttribute(){}}}
globalThis.document={addEventListener(){},getElementById(id){if(!els.has(id))els.set(id,mock());return els.get(id)},querySelectorAll(){return []},hidden:false};globalThis.window={};globalThis.localStorage={getItem(k){return saved.get(k)||null},setItem(k,v){saved.set(k,v)}};
saved.set('mountain-ascension-3d-v1',JSON.stringify({revision:4,profile:{root:{id:'heaven',attrs:['木']},hero:'han',sect:'huang',method:'qing'},unlocked:3,region:0,substage:2,cultivationXP:17,cleared:[0,1,2],forged:36,herbs:11,ore:8,geng:3,pills:4,seaKills:2,seaCores:{6:1},last:{x:290,z:-188},waypoint:{x:233,z:-145},opts:{quality:'low',music:false,sfx:false}}));
const src=await fs.readFile('dist/game.js','utf8');
const harness=`
export function test(){
 scene=new T.Scene();camera=new T.PerspectiveCamera(53,820/369,.1,1750);world={obstacles:[],glowTex:new T.Texture()};for(let q of zones)q.y=height(q.x,q.z);gameReady=true;mode='explore';priorMode='explore';buildPlayer();
 if(saveData.revision!==5||saveData.last.x!==29000||saveData.last.z!==-20483)throw Error('save migration');
 player.x=saveData.last.x;player.z=saveData.last.z;player.y=flatY(player.x,player.z);player.hp=hpMax();
 const from={x:player.x,z:player.z},dest=zoneArray(zones[3],3);
 if(requestTravel(dest)!==false||player.x!==from.x||player.z!==from.z||saveData.waypoint.z!==zones[0].z+26)throw Error('remote jump not denied/navigation not set');
 player.x=zones[0].x;player.z=zones[0].z+26;player.y=flatY(player.x,player.z);fly=true;flightAltitude=4;
 if(requestTravel(dest)!==false||player.x!==zones[0].x)throw Error('airborne jump not denied');
 fly=false;flightAltitude=0;if(requestTravel(zoneArray(zones[7],7))!==false)throw Error('rank lock bypass');
 if(!requestTravel(dest)||Math.abs(player.x-dest.x)>1e-6||Math.abs(player.z-dest.z)>2)throw Error('actual portal travel missing');
 if(saveData.unlocked!==3||saveData.substage!==2||saveData.cultivationXP!==17||saveData.forged!==36||saveData.seaCores[6]!==1||saveData.herbs!==11)throw Error('save changed');
 const desert=desertArray(DESERT_SITES[0],0);if(!requestTravel(desert)||!atDesert()||dist(player,desert)>2)throw Error('desert travel');
 if(saveData.unlocked!==3||saveData.substage!==2||saveData.cultivationXP!==17||saveData.forged!==36||saveData.herbs!==11)throw Error('desert travel reset');
 for(let i=1;i<DESERT_SITES.length;i++){const site=desertArray(DESERT_SITES[i],i);if(!requestTravel(site)||!atDesert()||dist(player,site)>2)throw Error('desert travel '+i);}
 player.x+=12;let noJump={x:player.x,z:player.z};if(requestTravel(dest)||dist(player,noJump)>0)throw Error('desert remote jump');player.x-=12;
 const s=seaArray(SEA_SECTORS[0],0);if(!requestTravel(s)||!atSea()||dist(s,player)>2||mobs.length<3)throw Error('sea array travel');
 player.x+=100;positionHero();let p={x:player.x,z:player.z};if(requestTravel(zoneArray(zones[0],0))||dist(p,player)>0)throw Error('remote sea return bypass');
 // A remote trial button cannot directly jump to the arena.
 const before={x:player.x,z:player.z};startTrial();if(mode==='trial'||dist(before,player)>0)throw Error('remote trial bypass');
 return {revision:saveData.revision,mapKm:MAP_METRES/1000,remoteDenied:true,airborneDenied:true,rankLock:true,validTravel:true,desertTravel:true,desertRemoteDenied:true,seaTravel:true,seaRemoteDenied:true,trialRemoteDenied:true,cultivationAndLootPreserved:true}
}`;
const tmp='dist/_verify_travel_network.mjs';await fs.writeFile(tmp,src.replace(/init\(\);\s*$/,harness));try{let test=await import('./'+tmp);console.log(JSON.stringify(test.test(),null,2));}finally{await fs.unlink(tmp)}
