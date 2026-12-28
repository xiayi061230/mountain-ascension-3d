import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
globalThis.innerWidth=900;globalThis.innerHeight=600;globalThis.devicePixelRatio=1;globalThis.matchMedia=()=>({matches:false});
const els=new Map();function mock(){return {style:{},dataset:{},classList:{add(){},remove(){},toggle(){}},querySelector(){return mock()},textContent:'',innerHTML:'',hidden:false,disabled:false,play(){return Promise.resolve()},pause(){}}}
globalThis.document={addEventListener(){},getElementById(id){if(!els.has(id))els.set(id,mock());return els.get(id)},querySelectorAll(){return []},hidden:false};globalThis.window={};globalThis.localStorage={getItem(){return null},setItem(){}};
const src=await fs.readFile('dist/game.js','utf8');
const harness=`
export function simulation(){
 scene=new T.Scene();world={glowTex:new T.Texture(),obstacles:[]};
 for(const z of zones)z.y=height(z.x,z.z);
 saveData.opts.music=false;let results=[],skillPairs=[];
 for(const h of HEROES){profile={root:{id:'three',attrs:['金','木','土']},hero:h.id,sect:'san',method:'wuxing'};saveData.profile=profile;level=0;saveData.unlocked=7;mode='explore';buildPlayer();startTrial();useSkill1();useSkill2();if(sk1CD<=0||sk2CD<=0)throw Error('skill failure '+h.name);skillPairs.push([h.name,h.guard,h.attack]);clearTrial()}
 for(let lv=0;lv<8;lv++){let successes=0,attempts=4;for(let test=0;test<attempts;test++){
 let seed=lv*2317+test*89+11;Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 let h=HEROES[(lv*3+test)%12],r=ROOTS[(lv+test)%6];profile={root:{id:r.id,attrs:r.id==='variant'?['雷']:ELEMENTS.slice(0,r.n)},hero:h.id,sect:SECTS[(lv+test)%12].id,method:METHODS.filter(m=>m.req<=lv)[test%METHODS.filter(m=>m.req<=lv).length].id};saveData.profile=profile;saveData.unlocked=7;level=lv;mode='explore';buildPlayer();startTrial();let frames=0;for(;frames<4500&&mode==='trial';frames++){let dt=.04;time+=dt;attackCD=Math.max(0,attackCD-dt);sk1CD=Math.max(0,sk1CD-dt);sk2CD=Math.max(0,sk2CD-dt);dashCD=Math.max(0,dashCD-dt);invul=Math.max(0,invul-dt);shield=Math.max(0,shield-dt);slow=Math.max(0,slow-dt);
 if(sk2CD<=0&&mobs.some(m=>!m.dead&&dist(m,player)<6.4))useSkill2();
 if(sk1CD<=0&&(player.hp<hpMax()*.7||hazards.some(h=>!h.hit&&h.t<.45&&dist(h,player)<h.r+.3)))useSkill1();
 if(mode!=='trial')break;
 let opts=[];if(phase==='gather'){opts=orbs.filter(o=>!o.dead).map(o=>({x:o.x,z:o.z}))}else{let q=zones[lv];for(let i=0;i<16;i++){let a=i*TAU/16,dx=Math.sin(a),dz=Math.cos(a);let x=player.x+dx*3,z=player.z+dz*3;if(Math.hypot(x-q.x,z-q.z)<10)opts.push({x,z})}
 if(boss)opts.push({x:boss.x+1.75,z:boss.z+1.0})}
 function score(o){let d=dist(o,player),sc=phase==='gather'?d:boss?Math.abs(dist(o,boss)-2.0)*2.2:d;for(let h of hazards)if(!h.hit&&dist(h,o)<h.r+.4)sc+=40;for(let m of mobs)if(!m.dead&&!m.big&&dist(m,o)<.95)sc+=7;return sc}
 opts.sort((a,b)=>score(a)-score(b));let o=opts[0];if(o){let dx=o.x-player.x,dz=o.z-player.z,d=Math.hypot(dx,dz);if(d>.15){let st=Math.min(d,4.6*currentBuild.speed*dt);player.dir=Math.atan2(-dx,-dz);moveTo(player.x+dx/d*st,player.z+dz/d*st)}}
 if(attackCD<=0&&nearest(3.7))attack();if(mode==='trial')updateTrial(dt);updateFX(dt);
 if(mode==='trial'&&player.hp<=0)loseTrial()
 }
 if(mode==='win')successes++;clearTrial();}
 results.push({lv:lv+1,successes,attempts});}
 return {results,skillPairs,roots:ROOTS.map(r=>[r.id,r.speed,r.weight]),methodCount:METHODS.length,sectCount:SECTS.length};
}
`;
await fs.writeFile('dist/_verify_game.mjs',src.replace(/init\(\);\s*$/,harness));
try{const m=await import('./dist/_verify_game.mjs');const r=m.simulation();assert.equal(r.skillPairs.length,12);assert.equal(new Set(r.skillPairs.map(a=>a[1])).size,12);assert.equal(new Set(r.skillPairs.map(a=>a[2])).size,12);assert(r.results.every(v=>v.successes>0),'each level must be solvable');assert.equal(r.roots.reduce((s,r)=>s+r[2],0),100);console.log(JSON.stringify(r,null,2));}finally{await fs.unlink('dist/_verify_game.mjs')}
