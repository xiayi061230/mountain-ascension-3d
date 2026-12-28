// World coordinates are metres. Geographic centres are 100 times farther
// apart than V20, while local encounters/structures retain original metre sizes.
export const WORLD_SCALE=100,BASE_WORLD=410,BASE_MAP_WIDTH=840;
export const WORLD_METRES=BASE_WORLD*WORLD_SCALE,MAP_METRES=BASE_MAP_WIDTH*WORLD_SCALE;
export const SEA_BASE_SECTORS=[
 {name:'外海浅礁',x:-265,z:-231,desc:'六至七级妖兽较多'},
 {name:'万丈海',x:-319,z:-147,desc:'狻猊群、毒蛟出没'},
 {name:'妖王深海',x:-379,z:-147,desc:'十级金蛟王巢穴，高危海域'},
 {name:'裂风巢',x:-373,z:-189,desc:'九级裂风兽风希（游戏点位）'}
];
export const SEA_SCALED_SECTORS=SEA_BASE_SECTORS.map(s=>({...s,x:s.x*WORLD_SCALE,z:s.z*WORLD_SCALE}));
export const SEA_BOUNDS=Object.freeze({left:-410*WORLD_SCALE,right:-227*WORLD_SCALE,top:-288*WORLD_SCALE,bottom:-28*WORLD_SCALE});
// Fictional exploration sites on the otherwise sparsely described Tiansha continent.
// Their coordinates use the existing atlas, not claimed canonical distances.
export const DESERT_SITES=[
 {name:'流沙古城',x:-31500,z:31000,theme:'city',desc:'城门、市集、石塔、灵矿',color:0xf2ce89},
 {name:'月泉绿洲',x:-31500,z:29900,theme:'oasis',desc:'月泉、古亭、灵草',color:0x9be0c2},
 {name:'赤砂遗迹',x:-35500,z:32800,theme:'ruin',desc:'断柱、古祭坛、沙妖',color:0xe4a36e},
 {name:'风蚀峡谷',x:-27600,z:33400,theme:'canyon',desc:'岩谷、矿藏、妖兽巢',color:0xd7ac79}
];
export function desertArray(s,i){return {id:'desert-'+i,kind:'desert',index:i,name:'天沙大陆·'+s.name+'传送阵',x:s.x,z:s.z+20,color:s.color,requiredRank:2}}
export const desertRegion=(x,z)=>((x+31500)/8800)**2+((z-30300)/8700)**2<1.15&&z>23000;
export const closestDesertSite=point=>DESERT_SITES.reduce((a,b)=>metresBetween(a,point)<metresBetween(b,point)?a:b);
export const ARRAY_RADIUS=4.8,LANDING_HEIGHT_BUFFER=1.8;
export function zoneArray(q,i){return {id:'zone-'+i,kind:'zone',index:i,name:q.name+'传送阵',x:q.x,z:q.z+26,color:q.color,requiredRank:i}}
export function seaArray(s,i){return {id:'sea-'+i,kind:'sea',index:i,name:s.name+'传送阵',x:s.x,z:s.z,color:0x8bd4d8,requiredRank:2}}
export function getTravelNodes(zones,sea=SEA_SCALED_SECTORS){return zones.map(zoneArray).concat(sea.map(seaArray),DESERT_SITES.map(desertArray))}
export const metresBetween=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function distanceText(m){m=Math.max(0,m);return m>=1000?(m/1000).toFixed(m<10000?2:1)+'km':Math.round(m)+'m'}
export function closestArray(nodes,point){return nodes.reduce((a,b)=>!a||metresBetween(b,point)<metresBetween(a,point)?b:a,null)}
export function canUseArray(nodes,point,{active=true,airborne=false,rank=0}={}){
 const node=closestArray(nodes,point);const distance=node?metresBetween(node,point):Infinity;
 return {node,distance,ok:!!node&&active&&!airborne&&distance<=ARRAY_RADIUS&&rank>=node.requiredRank};
}
// Older coordinates around a familiar settlement retain local metre offsets;
// elsewhere the position follows the expanded macro-geography.
export function migrateV20Point(point,scaledZones,scaledSectors=SEA_SCALED_SECTORS){
 if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.z))return null;
 const centres=[...scaledZones,...scaledSectors].map(q=>({x:q.x/WORLD_SCALE,z:q.z/WORLD_SCALE,wx:q.x,wz:q.z}));
 let q=centres.reduce((a,b)=>!a||metresBetween(a,point)>metresBetween(b,point)?b:a,null);
 const d=q?metresBetween(q,point):Infinity;
 const clamp=v=>Math.max(-WORLD_METRES,Math.min(WORLD_METRES,v));
 if(q&&d<=70)return {x:clamp(q.wx+point.x-q.x),z:clamp(q.wz+point.z-q.z)};
 return {x:clamp(point.x*WORLD_SCALE),z:clamp(point.z*WORLD_SCALE)};
}
