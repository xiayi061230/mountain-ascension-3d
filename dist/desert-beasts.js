// Original desert wildlife, not asserted canon species or levels.
import {DESERT_SITES,desertArray,desertRegion} from './world-scale.js';
export const DESERT_SPECIES=[
 {name:'赤砂狼',grade:4,shape:'wolf',color:0xb47c4c,accent:0xffbf76,hp:20,damage:4.3,speed:3.5,reach:3},
 {name:'风蚀岩兽',grade:6,shape:'lion',color:0xa2886a,accent:0xf6d08e,hp:37,damage:7.2,speed:3.2,reach:3.7},
 {name:'赤甲沙蛟',grade:7,shape:'dragon',color:0xb45e39,accent:0xffb265,hp:55,damage:10,speed:4.1,reach:4.4}
];
const hash=n=>{let x=Math.sin(n*127.1+33.3)*43758.5453;return x-Math.floor(x)};
export function desertSpotsNear(point,height,obstacles=[],r=45){
 if(!desertRegion(point.x,point.z)||height(point.x,point.z)<.35)return [];
 let n=Math.ceil(r/20)+1,cx=Math.floor(point.x/20),cz=Math.floor(point.z/20),out=[];
 const good=(x,z)=>desertRegion(x,z)&&height(x,z)>1.5&&!DESERT_SITES.some((s,i)=>Math.hypot(x-s.x,z-s.z)<(s.theme==='city'?26:s.theme==='oasis'?29:15)||Math.hypot(x-desertArray(s,i).x,z-desertArray(s,i).z)<10)&&!obstacles.some(a=>Math.hypot(x-a.x,z-a.z)<a.r+1.8);
 for(let iz=cz-n;iz<=cz+n;iz++)for(let ix=cx-n;ix<=cx+n;ix++){
 const seed=ix*8213+iz*33907,x=ix*20+3+hash(seed)*14,z=iz*20+3+hash(seed+29)*14;
 if(Math.hypot(x-point.x,z-point.z)>r||!good(x,z))continue;
 let type=hash(seed+54)<.55?0:hash(seed+151)<.72?1:2;
 out.push({id:'desert-wild-'+ix+','+iz,x,z,type,land:true});
 }
 for(let [i,s] of DESERT_SITES.entries()){
 for(let j=0;j<4;j++){let x=s.x+(j%2?1:-1)*(32+j*2),z=s.z-12+j*8;if(Math.hypot(x-point.x,z-point.z)<=r&&good(x,z))out.push({id:'desert-hub-'+i+'-'+j,x,z,type:s.theme==='ruin'||s.theme==='canyon'?1+j%2:0,land:true,priority:true})}
 }
 return out;
}
