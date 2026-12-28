import fs from 'node:fs/promises';
globalThis.innerWidth=820;globalThis.innerHeight=369;globalThis.devicePixelRatio=1;globalThis.matchMedia=()=>({matches:true});
const els=new Map();function mock(){let ch=new Map();return {style:{setProperty(){},removeProperty(k){delete this[k]}},dataset:{},classList:{add(){},remove(){},toggle(){}},querySelector(k){if(!ch.has(k))ch.set(k,mock());return ch.get(k)},textContent:'',innerHTML:'',hidden:false,disabled:false,play(){return Promise.resolve()},pause(){},setAttribute(){}}}
globalThis.document={addEventListener(){},getElementById(id){if(!els.has(id))els.set(id,mock());return els.get(id)},querySelectorAll(){return []},hidden:false};globalThis.window={};globalThis.localStorage={getItem(){return null},setItem(){}};
const src=await fs.readFile('dist/game.js','utf8');
const harness=`
export function test(){
 scene=new T.Scene();world={obstacles:[],glowTex:new T.Texture()};for(let q of zones)q.y=height(q.x,q.z);saveData.opts.music=saveData.opts.sfx=false;saveData.unlocked=3;saveData.substage=2;saveData.cultivationXP=17;saveData.forged=36;const results=[];
 for(let h of HEROES){
   clearTrial();profile={root:{id:'heaven',attrs:['木']},hero:h.id,sect:'huang',method:'wuxing'};saveData.profile=profile;mode='explore';level=0;buildPlayer();player.x=zones[0].x;player.z=zones[0].z+4;player.dir=0;player.hp=hpMax()-25;positionHero();attackCD=sk1CD=sk2CD=dashCD=0;mana=100;
   refresh();if($('attack').disabled||$('skill1').disabled||$('skill2').disabled)throw Error('open world button disabled '+h.name);
   attack();let attackOK=attackCD>0&&(isHan()?projectiles.length===1:fx.length>0);if(!attackOK)throw Error('attack not cast '+h.name);
   useSkill1();if(sk1CD<=0)throw Error('Q not cast '+h.name);
   useSkill2();if(sk2CD<=0)throw Error('E not cast '+h.name);
   let cd=$('skill2').querySelector('i').textContent;if(!/^\\d/.test(cd))throw Error('missing numeric cd '+h.name);
   if(isHan()){let initialSwordCount=projectiles.length;thunder();castArray();if(thunderCD<=0||arrayCD<=0||!formation||formation.count!==36||initialSwordCount<13)throw Error('Han advanced spells failed');if(projectiles.some(p=>!p.target.virtual))throw Error('fake enemy target');let oldKills=saveData.totalKills;for(let i=0;i<35;i++)updateCombatExtras(.05);if(saveData.totalKills!==oldKills||projectiles.length!==0)throw Error('targetless projectile reward/cleanup');let remain=arrayCD;teleport(0);if(formation||arrayCD!==remain)throw Error('teleport should clear geometry but keep cooldown');}
   results.push({name:h.name,normalAttack:attackOK,q:sk1CD>0,e:sk2CD>0,cooldownNumber:cd});
 }
 clearTrial();saveData.unlocked=0;saveData.forged=0;profile={root:{id:'three',attrs:['木','水','土']},hero:'han',sect:'huang',method:'wuxing'};saveData.profile=profile;mode='explore';level=0;buildPlayer();attackCD=sk1CD=sk2CD=0;mana=100;
 useSkill1();useSkill2();thunder();castArray();if(sk1CD<=0||sk2CD<=0||thunderCD>0||arrayCD>0||!$('thunder').disabled||!$('array').disabled)throw Error('early realm lock or basic skill failed');
 if(saveData.totalKills!==0||saveData.cultivationXP!==17||saveData.substage!==2)throw Error('free spells changed progression');
 return {heroes:results,all26:true,hanFreeProjectiles:true,thunderInWorld:true,arrayInWorld:true,lockedSkillsPreserved:true,cooldownOnTeleportPreserved:true,virtualTargetsGrantNoRewards:true}
}
`;
let tmp='dist/_verify_world_skills.mjs';await fs.writeFile(tmp,src.replace(/init\(\);\s*$/,harness));
try {let m=await import('./'+tmp);console.log(JSON.stringify(m.test(),null,2));} finally{await fs.unlink(tmp)}
