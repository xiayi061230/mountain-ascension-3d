import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
globalThis.innerWidth=820;globalThis.innerHeight=369;globalThis.devicePixelRatio=1;globalThis.matchMedia=()=>({matches:true});
const els=new Map();function mock(){return {style:{setProperty(){}},dataset:{},classList:{add(){},remove(){},toggle(){}},querySelector(){return mock()},textContent:'',innerHTML:'',hidden:false,disabled:false,play(){return Promise.resolve()},pause(){}}}
globalThis.document={addEventListener(){},getElementById(id){if(!els.has(id))els.set(id,mock());return els.get(id)},querySelectorAll(){return []},hidden:false};globalThis.window={};let saved;
globalThis.localStorage={getItem(){return null},setItem(k,v){saved=JSON.parse(v)}};
const src=await fs.readFile('dist/game.js','utf8');
const harness=`
export function test(){
 scene=new T.Scene();world={obstacles:[],glowTex:new T.Texture()};for(let q of zones)q.y=height(q.x,q.z);flightSword=new T.Group();scene.add(flightSword);
 saveData.opts.music=saveData.opts.sfx=false;saveData.profile=profile={root:{id:'heaven',attrs:['木']},hero:'han',sect:'huang',method:'wuxing'};saveData.unlocked=1;saveData.substage=2;saveData.cultivationXP=19;level=0;mode='explore';buildPlayer();player.x=zones[0].x;player.z=zones[0].z;positionHero();
 toggleWingFlight();if(fly||wingFlying)throw Error('wing unlock gate failed');
 saveData.unlocked=2;currentBuild=calcBuild(profile,rank());toggleWingFlight();if(!wingFlying||!fly||!flightVisual?.visible||flightSword.visible)throw Error('wing flight failed');
 for(let i=0;i<80;i++)updatePlayer(.05);if(flightAltitude<7.15||flightAltitude>7.25)throw Error('flight height');
 let wings=flightVisual,meshCount=0,triangles=0;wings.traverse(o=>{if(o.isMesh){meshCount++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}});
 if(triangles<80000)throw Error('wing detailed model missing');
 let x=player.x,z=player.z;keys.add('w');for(let i=0;i<20;i++)updatePlayer(.05);keys.clear();let wingSpeed=Math.hypot(player.x-x,player.z-z);
 let old={...player};windEscape();let escape=dist(old,player);
 if(escape<27.9||escape>28.1||sk1CD<=0||!wings.visible||fxGroups.some(f=>f.kind==='wings'))throw Error('wind escape failed');
 toggleFlight();for(let i=0;i<80;i++)updatePlayer(.05);if(!fly||wingFlying||wings.visible||!flightSword.visible||Math.abs(flightAltitude-4)>.1)throw Error('sword switching failed');
 x=player.x;z=player.z;keys.add('w');for(let i=0;i<20;i++)updatePlayer(.05);keys.clear();let swordSpeed=Math.hypot(player.x-x,player.z-z);
 if(wingSpeed<=swordSpeed*1.4)throw Error('wing speed advantage');
 let water=null;for(let a=-380;a<380&&!water;a+=15)for(let b=-380;b<380;b+=15)if(height(a,b)<0){water={x:a,z:b};break}
 if(!water)throw Error('no water');moveTo(water.x,water.z);toggleWingFlight();toggleWingFlight();if(!wingFlying||!fly)throw Error('water landing should retain flight');
 teleport(0);if(fly||wingFlying||flightVisual.visible||flightAltitude!==0)throw Error('teleport flight reset');
 startTrial();if(fly||wingFlying||flightVisual.visible)throw Error('trial flight reset');let before={...player};useSkill1();let combatEscape=dist(before,player);if(combatEscape<4||sk1CD<=0||!fxGroups.some(f=>f.kind==='wings'))throw Error('combat wind escape missing');
 if(saveData.unlocked!==2||saveData.cultivationXP!==19||saveData.substage!==2)throw Error('flight changed cultivation');
 return {meshCount,triangles,wingFlightHeight:7.2,swordHeight:4,wingSpeed,swordSpeed,windEscape:escape,combatEscape,waterLandingBlocked:true,teleportReset:true,rankGate:true,rankPreserved:true}
}
`;
let tmp='dist/_verify_wing.mjs';
await fs.writeFile(tmp,src.replace(/init\(\);\s*$/,harness));
try{const m=await import('./'+tmp);console.log(JSON.stringify(m.test(),null,2));}finally{await fs.unlink(tmp)}
