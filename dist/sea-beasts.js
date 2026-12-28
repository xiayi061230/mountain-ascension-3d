import * as T from './vendor/three.module.js';
import {makeBeast} from './models.js';
import {WORLD_SCALE,SEA_BOUNDS,SEA_SCALED_SECTORS} from './world-scale.js';

// Species ranks are specific encountered individuals in the Fanren fan Wiki.
// Numeric combat statistics, population density and creature-form designs are original game tuning.
export const SEA_SPECIES=[
 {id:'glass',name:'琉璃兽',grade:6,realm:'结丹中期级（游戏近似）',shape:'glass',color:0xccf3ff,accent:0x90edee,hp:27,damage:6,speed:3.2,reach:4.5,source:'https://fanrenwiki.com/creatures/',note:'乱星海六级个体；晶莹淡白，乳白长丝与晶球。'},
 {id:'suan',name:'狻猊兽',grade:7,realm:'结丹后期级（游戏近似）',shape:'lion',color:0xca893d,accent:0xf9d48a,hp:44,damage:9,speed:4.2,reach:3.0,source:'https://fanrenwiki.com/factions/',note:'万丈海王族，资料记载七级狻猊个体；兽形为同人演绎。'},
 {id:'poison',name:'毒蛟',grade:8,realm:'元婴初期级（游戏近似）',shape:'dragon',color:0x982e42,accent:0xff535c,hp:70,damage:12,speed:4.5,reach:5.0,source:'https://fanrenwiki.com/article/han-li-yuan-ying-zhan-ji/',note:'八级化形毒蛟，红鳞蛟形。'},
 {id:'feng',name:'裂风兽·风希',grade:9,realm:'元婴中期级（游戏近似）',shape:'bird',color:0x56786b,accent:0xa3f6db,hp:105,damage:17,speed:7.5,reach:6.0,source:'https://fanrenwiki.com/characters/feng-xi/',note:'九级裂风兽化形妖修；本游戏采用其族类兽形演绎。'},
 {id:'gold',name:'金蛟王',grade:10,realm:'元婴后期级（游戏近似）',shape:'dragon',color:0xc79b39,accent:0xffec9a,hp:155,damage:22,speed:6.0,reach:6.8,source:'https://fanrenwiki.com/characters/jin-jiao-wang/',note:'外星海十级蛟龙妖修；本游戏为金蛟兽形演绎。'}
];
export const SEA_SECTORS=SEA_SCALED_SECTORS;
export const inOuterSea=(x,z)=>x>=SEA_BOUNDS.left&&x<=SEA_BOUNDS.right&&z>=SEA_BOUNDS.top&&z<=SEA_BOUNDS.bottom;
const rand01=(i)=>{let v=Math.sin(i*131.17+27.82)*43758.5453;return v-Math.floor(v)};
const nearArray=(x,z)=>SEA_SECTORS.some(a=>Math.hypot(a.x-x,a.z-z)<8.5);
function normalType(x,n){const r=rand01(n+777),depth=(-x/WORLD_SCALE-227)/183;return depth<.34?(r<.75?0:1):depth<.68?(r<.30?0:r<.75?1:2):(r<.20?0:r<.49?1:2);}
export function makeSeaSpots(){
 // Dense local habitat clusters remain at normal monster scale around each destination;
 // distant wilderness is populated with deterministic streamed cells instead of 100x-sparse meshes.
 let spots=[];
 for(let k=0;k<SEA_SECTORS.length;k++){
  const a=SEA_SECTORS[k];
  for(let iz=-3;iz<=3;iz++)for(let ix=-3;ix<=3;ix++){
   let n=k*100+(iz+3)*7+ix+4,x=a.x+ix*15+(rand01(n)-.5)*6,z=a.z+iz*15+(rand01(n+327)-.5)*6;
   if(!inOuterSea(x,z)||nearArray(x,z))continue;
   spots.push({id:'sector-'+n,x,z,type:normalType(x,n)});
  }
 }
 const a=SEA_SECTORS[0],d=SEA_SECTORS[2],f=SEA_SECTORS[3];
 spots.push({id:'entrance-glass',x:a.x-7.2,z:a.z+1.5,type:0,priority:true},{id:'entrance-suan',x:a.x+9,z:a.z+7,type:1,priority:true},{id:'feng-lair',x:f.x-11,z:f.z-7,type:3,priority:true},{id:'gold-lair',x:d.x-12,z:d.z+6,type:4,priority:true});
 return spots;
}
export function seaSpotsNear(player,radius=45){
 if(!inOuterSea(player.x,player.z))return [];
 const cell=18,cx=Math.floor(player.x/cell),cz=Math.floor(player.z/cell),n=Math.ceil(radius/cell)+1,spots=[];
 for(let iz=cz-n;iz<=cz+n;iz++)for(let ix=cx-n;ix<=cx+n;ix++){
  let seed=ix*928371+iz*12713,x=ix*cell+3+rand01(seed)*12,z=iz*cell+3+rand01(seed+327)*12;
  if(!inOuterSea(x,z)||nearArray(x,z)||SEA_SECTORS.some(a=>Math.hypot(a.x-x,a.z-z)<63)||Math.hypot(player.x-x,player.z-z)>radius+5)continue;
  spots.push({id:'open-'+ix+'-'+iz,x,z,type:normalType(x,seed)});
 }
 return spots;
}
function glassBeast(){
 const root=new T.Group(),body=new T.Group();root.add(body);
 const pearl=new T.MeshStandardMaterial({color:0xc5e9eb,metalness:.37,roughness:.2,emissive:0x29535d,emissiveIntensity:.35}),edge=new T.MeshStandardMaterial({color:0x92dee5,metalness:.46,roughness:.21}),white=new T.MeshStandardMaterial({color:0xf2ffff,emissive:0x8bdde7,emissiveIntensity:.48}),dark=new T.MeshStandardMaterial({color:0x315d6d,roughness:.45});
 const sphere=(g,m,x,y,z,sx,sy,sz)=>{let o=new T.Mesh(new T.SphereGeometry(1,20,13),m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);g.add(o);return o};
 const spike=(g,m,x,y,z,r,l,rz=0,rx=0)=>{let o=new T.Mesh(new T.ConeGeometry(r,l,10),m);o.position.set(x,y,z);o.rotation.set(rx,0,rz);g.add(o);return o};
 sphere(body,pearl,0,.78,.05,.54,.48,.95);sphere(body,pearl,0,.85,-.70,.46,.43,.49);sphere(body,dark,0,.74,-1.04,.31,.14,.22);
 let fins=[],tail=new T.Group();body.add(tail);tail.position.set(0,.67,.84);
 sphere(tail,edge,0,0,.33,.12,.45,.48).rotation.x=.1;
 for(let s of [-1,1]){
  sphere(body,white,s*.32,.94,-.98,.09,.075,.10);sphere(body,dark,s*.34,.94,-1.04,.032,.047,.043);
  let fin=new T.Group();body.add(fin);fin.position.set(s*.40,.65,.02);sphere(fin,edge,s*.22,0,0,.46,.09,.31).rotation.z=s*.24;fins.push(fin);
  for(let j=0;j<8;j++){let z=-.25+j*.15;spike(body,j%2?white:edge,s*.43,.85,z,.075,.15,-s*1.1);}
  for(let j=0;j<3;j++){let pts=Array.from({length:12},(_,k)=>new T.Vector3(s*(.20+k*.035),.45-.05*k+Math.sin(k*.55+j)*.042,-.83+j*.18+k*.06));let g=new T.TubeGeometry(new T.CatmullRomCurve3(pts),14,.023,6,false);body.add(new T.Mesh(g,white));}
 }
 for(let j=0;j<11;j++){let zz=-.39+j*.13;spike(body,j%2?white:edge,0,1.17-Math.abs(j-4)*.028,zz,.095,.28,.02,j*.02);}
 root.scale.setScalar(1.3);root.userData.seaModel='glass';
 return {object:root,body,update(t,speed,hit){tail.rotation.y=Math.sin(t*6)*(.25+.06*speed);fins.forEach((o,i)=>o.rotation.z=(i?1:-1)*Math.sin(t*5)*.24);body.position.y=Math.sin(t*3)*.09;body.rotation.z=hit>0?Math.sin(hit*25)*.08:0;}};
}
export function makeSeaModel(type){
 const data=SEA_SPECIES[type];
 if(type===0)return glassBeast();
 let m=makeBeast(type===1?6:type===3?3:2,true,{...data});
 m.object.scale.multiplyScalar([1,1.08,1.35,1.25,1.85][type]);m.object.userData.seaModel=data.id;
 return m;
}
