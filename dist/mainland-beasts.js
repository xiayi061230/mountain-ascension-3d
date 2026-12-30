// Regional wild encounters. Names/levels above the familiar realm ranges are
// game-balanced interpretations, not authoritative fictional canon.
import {desertRegion,SEA_BOUNDS,WORLD_METRES} from './world-scale.js';
const names=['青林妖狼','赤岩蟾','玄鳞妖蛟','疾风灵禽','霜脊寒蛟','碧纹巨蟾','黑岩猊兽','五彩灵禽'];
const grades=[1,3,6,8,11,13,15,17];
const colors=[0x5a8767,0xb67b43,0x78464f,0x6a9aaf,0x8bcddd,0x4cae86,0x9a8572,0x9ad2b6];
export const LAND_SPECIES=names.map((name,rank)=>({name,rank,grade:grades[rank],model:rank,hp:12+rank*17,damage:2.8+rank*2.6,speed:3.1+rank*.31,reach:2.5+rank*.24,accent:colors[rank]}));
export function speciesRank(spec){
 if(Number.isInteger(spec?.rank))return Math.min(7,Math.max(0,spec.rank));
 const grade=Number(spec?.grade)||1;
 return grade<=2?0:grade<=4?1:grade<=7?2:grade<=10?3:Math.min(7,4+Math.floor((grade-11)/2));
}
const hash=n=>{const x=Math.sin(n*127.1+17.3)*43758.5453;return x-Math.floor(x)};
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const landZone=(p,zones)=>zones.reduce((best,z,i)=>dist(p,z)<dist(p,zones[best])?i:best,0);
const sea=(x,z)=>x>=SEA_BOUNDS.left&&x<=SEA_BOUNDS.right&&z>=SEA_BOUNDS.top&&z<=SEA_BOUNDS.bottom;
export function mainlandSpotsNear(p,zones,arrays,height,obstacles=[],radius=42){
 if(sea(p.x,p.z)||desertRegion(p.x,p.z)||height(p.x,p.z)<.35)return [];
 const i=landZone(p,zones),z=zones[i],out=[],seen=new Set();
 const safe=(x,z)=>Math.abs(x)<WORLD_METRES&&Math.abs(z)<WORLD_METRES&&!sea(x,z)&&!desertRegion(x,z)&&!zones.some(a=>Math.hypot(x-a.x,z-a.z)<13)&&!arrays.some(a=>Math.hypot(x-a.x,z-a.z)<10)&&!obstacles.some(a=>Math.hypot(x-a.x,z-a.z)<a.r+1.1)&&height(x,z)>.55;
 const add=(id,x,z,priority=false)=>{
  if(seen.has(id)||Math.hypot(x-p.x,z-p.z)>radius||!safe(x,z))return;
  // Exclude walls and abruptly sloping terrain without expensive global sampling.
  const h=height(x,z);
  if(Math.abs(height(x+2,z)-h)>2.4||Math.abs(height(x,z+2)-h)>2.4)return;
  if(out.some(o=>Math.hypot(x-o.x,z-o.z)<4.5))return;
  let type=landZone({x,z},zones);
  out.push({id:'land-'+id,x,z,type,land:true,habitat:'mainland',priority});seen.add(id);
 };
 // Fixed nearby camps make all eight settlements useful for hunting.
 if(dist(p,z)<95){
  for(let j=0;j<10;j++){const a=(j/10)*Math.PI*2+.31,r=23+(j%3)*8;add('hub-'+i+'-'+j,z.x+Math.sin(a)*r,z.z+Math.cos(a)*r,true);}
 }
 const cell=17,cx=Math.floor(p.x/cell),cz=Math.floor(p.z/cell),n=Math.ceil(radius/cell)+1;
 for(let ix=cx-n;ix<=cx+n;ix++)for(let iz=cz-n;iz<=cz+n;iz++){
  const seed=ix*8213+iz*33907,x=ix*cell+2+hash(seed)*13,z=iz*cell+2+hash(seed+29)*13;
  add(ix+','+iz,x,z);
 }
 return out;
}
export function wildCultivationBase(spec,rank){
 // Same-realm kills pay a meaningful amount, higher realms pay more, trivial
 // foes still yield a little; neither idle spells nor simulated targets pay.
 let enemy=speciesRank(spec),gap=enemy-rank;
 const multiplier=gap>=0?Math.min(1.7,1+gap*.23):Math.max(.1,Math.pow(.55,-gap));
 return Math.max(1,(8+enemy*3+Math.max(0,(Number(spec.grade)||1)-enemy*2)*.4)*multiplier);
}
