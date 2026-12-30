import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import * as T from './dist/vendor/three.module.js';
import {zones,height,makeWorld,travelNodes} from './dist/world.js';
import {mainlandSpotsNear,LAND_SPECIES,wildCultivationBase} from './dist/mainland-beasts.js';
import {stageNeed,completeWildCultivation,normalizeProgress} from './dist/progression.js';

let s={unlocked:0,region:0,substage:0,cultivationXP:0,cleared:[],ascended:false};
let records=[];
for(let r=0;r<8;r++){
 assert.equal(s.unlocked,r);
 for(let t=0;t<6;t++){
  assert.equal(s.substage,t);
  let res=completeWildCultivation(s,stageNeed(r,t)-1,1);assert.equal(res.major,false);assert.equal(s.substage,t);
  res=completeWildCultivation(s,1,1);
  if(t<5)assert.equal(s.substage,t+1);
  else if(r<7)assert.equal(res.major,true);
  else assert.equal(res.final,true);
  records.push([r,t]);
 }
}
assert.equal(s.wildBreakthroughs.length,8);assert.equal(s.cleared.length,0);assert(s.ascended);assert.equal(s.region,0);
assert.strictEqual(completeWildCultivation(s,10000).gained,0);
let capped={unlocked:2,region:0,substage:5,cultivationXP:stageNeed(2,5),cleared:[0,1]};
let p=completeWildCultivation(capped,5,1);assert(p.major);assert.equal(capped.unlocked,3);assert.equal(capped.cultivationXP,5);assert.equal(capped.region,0);
assert(wildCultivationBase(LAND_SPECIES[0],7)<wildCultivationBase(LAND_SPECIES[0],0));
assert(wildCultivationBase(LAND_SPECIES[3],2)>wildCultivationBase(LAND_SPECIES[2],2));
const scene0=new T.Scene(),w0=makeWorld(scene0,{isSoftware:true},'low'),rows=[];
for(let i=0;i<8;i++){
 const q=zones[i],p={x:q.x,z:q.z+17,y:height(q.x,q.z+17)};
 w0.update(0,i,'explore',p);
 const spots=mainlandSpotsNear(p,zones,travelNodes,height,w0.obstacles,42);
 assert(spots.length>=2,q.name+' has no accessible wild monsters');
 assert(spots.every(m=>m.land&&m.type===i&&height(m.x,m.z)>.55&&travelNodes.every(a=>Math.hypot(a.x-m.x,a.z-m.z)>=10)));
 rows.push({region:q.name,spawns:spots.length,rank:i});
}
globalThis.innerWidth=820;globalThis.innerHeight=369;globalThis.devicePixelRatio=1;globalThis.matchMedia=()=>({matches:true});
const els=new Map();function mock(){let ch=new Map();return {style:{setProperty(){},removeProperty(k){delete this[k]}},dataset:{},classList:{add(){},remove(){},toggle(){}},querySelector(k){if(!ch.has(k))ch.set(k,mock());return ch.get(k)},textContent:'',innerHTML:'',hidden:false,disabled:false,play(){return Promise.resolve()},pause(){},setAttribute(){}}}
globalThis.document={addEventListener(){},getElementById(id){if(!els.has(id))els.set(id,mock());return els.get(id)},querySelectorAll(){return []},hidden:false};
globalThis.window={};const persisted={};globalThis.localStorage={getItem(){return null},setItem(k,v){persisted[k]=JSON.parse(v)}};
const src=await fs.readFile('dist/game.js','utf8');
const harness=`
export function test(){
 scene=new T.Scene();camera=new T.PerspectiveCamera(53,820/369,.1,1750);
 world={obstacles:[],glowTex:new T.Texture()};for(let q of zones)q.y=height(q.x,q.z);
 saveData=freshSave({music:false,sfx:false});profile=saveData.profile={root:{id:'heaven',attrs:['木']},hero:'han',sect:'huang',method:'wuxing'};
 quality='low';gameReady=true;mode='explore';priorMode='explore';level=0;buildPlayer();player.x=zones[0].x;player.z=zones[0].z+17;player.y=flatY(player.x,player.z);player.hp=hpMax();syncSea();
 if(!atMainland()||mobs.length<2||mobs.some(m=>m.habitat!=='mainland'))throw Error('initial land encounters missing');
 let first=mobs[0];player.x=first.x+3;player.z=first.z;positionHero();targetLock=first;
 for(let i=0;i<16&&!first.dead;i++){attackCD=0;attack();for(let j=0;j<22;j++)updateCombatExtras(.05);}
 if(!first.dead||saveData.landKills!==1||saveData.cultivationXP<=0||saveData.seaCores[1]!==1)throw Error('actual sword hits did not award wild XP');
 let oldKills=saveData.totalKills;hurtMob(first,1e4);if(saveData.totalKills!==oldKills)throw Error('duplicate kill reward');
 let priorXP=saveData.cultivationXP;let beforeRank=rank();let second=mobs.find(x=>!x.dead);saveData.substage=5;saveData.cultivationXP=stageNeed(0,5)-1;
 hurtMob(second,1e4);
 if(rank()!==1||saveData.wildBreakthroughs[0]!==0||saveData.cleared.length!==0||saveData.region!==0)throw Error('major wilderness breakthrough failed');
 if(!$('sect').textContent.includes('筑基')||!$('questExtra').textContent.includes('大境界突破'))throw Error('cultivation HUD not refreshed');
 if(!bagItems().some(i=>i.id==='core1'&&i.qty===2)||!itemPic(bagItems().find(i=>i.id==='core1')).includes('core6.png'))throw Error('land loot missing from bag/model');
 let xp=saveData.cultivationXP,loot=saveData.seaCores[1];syncSea();if(mobs.some(m=>m.spot.id===second.spot.id))throw Error('instant respawn');
 teleport(1,{arriveAtArray:true});if(rank()!==1||saveData.cultivationXP!==xp||saveData.seaCores[1]!==loot)throw Error('travel reset wild progress');
 player.x+=14;player.y=flatY(player.x,player.z);syncSea();invul=0;hurt(999999,true);
 if(atSea()||atDesert()||rank()!==1||saveData.cultivationXP!==xp||saveData.seaCores[1]!==loot||player.hp<=0)throw Error('land defeat reset progression or wrongly traveled to sea');
 return {actualSwordKill:true,initialXP:priorXP,majorBreakthrough:beforeRank+' -> '+rank(),newXP:xp,killCount:saveData.landKills,cores:loot,lootVisible:true,duplicateRewardPrevented:true,respawnProtected:true,regionAndProgressPreserved:true,landDefeatSafe:true,ui:$('sect').textContent};
}
`;
const tmp='dist/_verify_wild_v27.mjs';await fs.writeFile(tmp,src.replace(/init\(\);\s*$/,harness));
try {const m=await import('./'+tmp);console.log(JSON.stringify({all48OutdoorStages:records.length,worldWildlife:rows,...m.test(),stored:!!persisted['mountain-ascension-3d-v1']},null,2));}finally{await fs.unlink(tmp)}
