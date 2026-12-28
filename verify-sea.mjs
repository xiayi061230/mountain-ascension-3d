import fs from 'node:fs/promises';
globalThis.innerWidth=820;globalThis.innerHeight=369;globalThis.devicePixelRatio=1;globalThis.matchMedia=()=>({matches:true});
const els=new Map();function mock(){let ch=new Map();return {style:{setProperty(){},removeProperty(k){delete this[k]}},dataset:{},classList:{add(){},remove(){},toggle(){}},querySelector(k){if(!ch.has(k))ch.set(k,mock());return ch.get(k)},textContent:'',innerHTML:'',hidden:false,disabled:false,play(){return Promise.resolve()},pause(){},setAttribute(){}}}
globalThis.document={addEventListener(){},getElementById(id){if(!els.has(id))els.set(id,mock());return els.get(id)},querySelectorAll(){return []},hidden:false};globalThis.window={};globalThis.localStorage={getItem(){return null},setItem(){}};
const src=await fs.readFile('dist/game.js','utf8');
const harness=`
export function test(){
 scene=new T.Scene();camera=new T.PerspectiveCamera(53,820/369,.1,1750);world={obstacles:[],glowTex:new T.Texture()};for(let q of zones)q.y=height(q.x,q.z);saveData.opts.music=saveData.opts.sfx=false;saveData.profile=profile={root:{id:'heaven',attrs:['木']},hero:'han',sect:'huang',method:'qing'};saveData.unlocked=3;saveData.substage=2;saveData.cultivationXP=10;saveData.forged=36;gameReady=true;mode='explore';priorMode='explore';quality='low';buildPlayer();enterSea(0);
 if(!atSea()||mobs.length<3||mobs.some(m=>!m.wild))throw Error('outer sea population missing');
 let entrance=mobs.map(m=>[m.spec.name,m.spec.grade]);let m=mobs.find(m=>m.spec.grade===6&&dist(m,player)<12);if(!m)throw Error('no nearby glass beast');
 targetLock=m;attack();if(!projectiles.some(p=>p.target===m))throw Error('wild enemy cannot be targeted');
 let before=m.hp;for(let i=0;i<25;i++)updateCombatExtras(.05);if(m.hp>=before)throw Error('projectile did not damage wild beast');
 let rank0=saveData.unlocked,spotId=m.spot.id;
 hurtMob(m,1e4);if(saveData.seaCores[6]!==1||saveData.seaKills!==1||saveData.totalKills!==1||saveData.unlocked!==rank0)throw Error('hunter reward/progression invalid');
 syncSea();if(mobs.some(m=>m.spot?.id===spotId&&!m.dead))throw Error('instant respawn');
 player.x+=11;positionHero();let a=mobs.find(m=>m.wild&&!m.dead);a.x=player.x+1;a.z=player.z;a.y=player.y;a.attack=0;a.aggro=true;invul=0;shield=0;let hp=player.hp;updateWild(.05);if(player.hp>=hp)throw Error('wild enemy cannot attack');
 enterSea(2);if(!mobs.some(m=>m.spec.grade===10))throw Error('gold lair missing');
 let deep=mobs.map(m=>[m.spec.name,m.spec.grade]);enterSea(3);if(!mobs.some(m=>m.spec.grade===9))throw Error('feng lair missing');let feng=mobs.map(m=>[m.spec.name,m.spec.grade]);
 let spawned=seaSpots.length;let models=SEA_SPECIES.map((s,i)=>{let m=makeSeaModel(i),tris=0;m.object.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});return {name:s.name,grade:s.grade,triangles:tris}});
 teleport(0);if(mobs.some(m=>m.wild)||atSea()||saveData.unlocked!==rank0||saveData.seaCores[6]!==1)throw Error('travel did not preserve loot/rank');
 return {spawned,entrance,deep,feng,models,wildAttack:true,wildReward:true,wildRespawnDelay:true,rankPreserved:true,lootPreserved:true}
}
`;let tmp='dist/_verify_sea.mjs';await fs.writeFile(tmp,src.replace(/init\(\);\s*$/,harness));try{let m=await import('./'+tmp);console.log(JSON.stringify(m.test(),null,2));}finally{await fs.unlink(tmp)}
