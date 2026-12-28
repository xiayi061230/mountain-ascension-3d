import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
import {bloodStart,bloodTick,bloodSeconds,BLOOD_ESCAPE} from './dist/blood-escape.js';
import {normalizeBindings,normalizeLayouts,actionForCode} from './dist/input-controls.js';
assert.equal(bloodStart(100,100).hp,96);
assert.equal(bloodTick(96,100,2).hp,90);
assert.equal(bloodTick(13,100,5).hp,12);
assert.equal(bloodTick(13,100,5).active,false);
assert.equal(bloodStart(13,100).ok,false);
assert.equal(bloodTick(4,100,2).hp,4);
assert.equal(bloodSeconds(96,100),28);
assert.equal(bloodTick(46,100,1,true).hp,45);
assert.equal(actionForCode(normalizeBindings({attack:'KeyG'}),'KeyG'),'attack');
assert.ok(normalizeLayouts({landscape:{bloodEscape:{x:.6,y:.4}}}).landscape.bloodEscape);
globalThis.innerWidth=820;globalThis.innerHeight=369;globalThis.devicePixelRatio=1;globalThis.matchMedia=()=>({matches:true});
const els=new Map();function mock(){let child=new Map();return {style:{setProperty(){},removeProperty(k){delete this[k]}},dataset:{},classList:{add(){},remove(){},toggle(){}},querySelector(k){if(!child.has(k))child.set(k,mock());return child.get(k)},textContent:'',innerHTML:'',hidden:false,disabled:false,play(){return Promise.resolve()},pause(){},setAttribute(){}}}
globalThis.document={addEventListener(){},getElementById(id){if(!els.has(id))els.set(id,mock());return els.get(id)},querySelectorAll(){return []},hidden:false};globalThis.window={};globalThis.localStorage={getItem(){return null},setItem(){}};
const src=await fs.readFile('dist/game.js','utf8');
const harness=`
export function test(){
 scene=new T.Scene();world={obstacles:[],glowTex:new T.Texture()};for(let q of zones)q.y=height(q.x,q.z);flightSword=new T.Group();scene.add(flightSword);
 saveData.opts.music=saveData.opts.sfx=false;saveData.profile=profile={root:{id:'heaven',attrs:['木']},hero:'han',sect:'huang',method:'wuxing'};
 saveData.unlocked=2;saveData.substage=3;saveData.cultivationXP=38;level=0;mode='explore';buildPlayer();player.x=zones[0].x;player.z=zones[0].z;positionHero();player.hp=hpMax();
 toggleBloodEscape();if(bloodEscapeActive)throw Error('unlock gate');
 saveData.unlocked=3;currentBuild=calcBuild(profile,rank());player.hp=hpMax();let max=hpMax();
 toggleBloodEscape();if(!bloodEscapeActive||!fly||!wingFlying||!flightVisual.visible||!flightVisual.userData.blood||!bloodAura.visible)throw Error('blood start visuals or flight');
 if(Math.abs(player.hp/max-.96)>.0001)throw Error('activation cost');
 let hp=player.hp,xx=player.x,zz=player.z;keys.add('w');for(let i=0;i<20;i++){updatePlayer(.05);updateBloodVisual(.05)}keys.clear();
 const boostSpeed=dist(player,{x:xx,z:zz});if(boostSpeed<100||Math.abs((hp-player.hp)/max-.03)>.001)throw Error('boost speed/drain '+boostSpeed);
 toggleBloodEscape();if(bloodEscapeActive||!wingFlying||bloodAura.visible||flightVisual.userData.blood)throw Error('manual stop');
 hp=player.hp;for(let i=0;i<20;i++)updatePlayer(.05);if(Math.abs(hp-player.hp)>.001)throw Error('continued drain');
 player.hp=max*.20;toggleBloodEscape();if(!bloodEscapeActive)throw Error('low but enough');
 for(let i=0;i<100;i++)updatePlayer(.05);
 if(bloodEscapeActive||!fly||!wingFlying||player.hp<max*.1199||player.hp>max*.1201)throw Error('reserve safe stop');
 if(saveData.unlocked!==3||saveData.substage!==3||saveData.cultivationXP!==38)throw Error('cultivation mutated');
 teleport(0);if(bloodEscapeActive||bloodAura.visible||wingFlying)throw Error('teleport cleanup');
 mode='explore';startTrial();player.hp=hpMax();invul=0;shield=0;let base=player.hp;hurt(10);let regular=base-player.hp;
 invul=0;player.hp=hpMax();toggleBloodEscape();if(!bloodEscapeActive||fly||!flightVisual.visible)throw Error('trial shield');
 let before=player.hp;invul=0;hurt(10);let shielded=before-player.hp;
 if(Math.abs(shielded/regular-.55)>.001)throw Error('shield reduction');
 clearTrial();if(bloodEscapeActive||bloodAura.visible||flightVisual.visible)throw Error('trial cleanup');
 profile={...profile,hero:'song'};mode='explore';buildPlayer();player.hp=hpMax();toggleBloodEscape();if(bloodEscapeActive)throw Error('other hero unlocked blood skill');
 return {activationPercent:4,drainPercentPerSecond:3,reservePercent:12,boostSpeed,shieldedDamage:shielded,normalDamage:regular,damageMultiplier:shielded/regular,normalFlightRetained:true,autoStop:true,rankPreserved:true};
}
`;
const tmp='dist/_verify_blood.mjs';await fs.writeFile(tmp,src.replace(/init\(\);\s*$/,harness));
try{const m=await import('./'+tmp);console.log(JSON.stringify(m.test(),null,2))}finally{await fs.unlink(tmp)}
