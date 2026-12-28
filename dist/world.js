import * as T from './vendor/three.module.js';
import {addWorldDetail} from './world-detail.js';
import {createTerrainStream} from './terrain-stream.js';
import {WORLD_SCALE,WORLD_METRES,MAP_METRES,SEA_BASE_SECTORS,SEA_SCALED_SECTORS,getTravelNodes,ARRAY_RADIUS,DESERT_SITES,desertRegion} from './world-scale.js';
// Human realm schematic based on the visible Fanren Wiki atlas:
// east: Tiannan -> grassland -> Dajin, north boundless sea,
// west: inner/outer sea, Wulong sea & Tiansha continent, Beiming peninsula.
// 3D relief and adventure arena positions are original, gameplay-scale interpretations.
export const WORLD=WORLD_METRES, MAP_WIDTH=MAP_METRES;
const baseRegions=[
 {name:'天南',x:285,z:-190,c:0xb6a376},{name:'极西之地',x:168,z:-168,c:0xc9a174},
 {name:'慕兰 · 天澜草原',x:285,z:-66,c:0x9ab778},{name:'大晋',x:234,z:128,c:0xb5a276},
 {name:'北冥 · 冰海',x:85,z:-59,c:0xb5dae4},{name:'乱星海',x:-135,z:-164,c:0x79b9b6},
 {name:'外星海',x:-315,z:-142,c:0x73a5b6},{name:'五龙海',x:-185,z:107,c:0x83ba9d},
 {name:'天沙大陆',x:-315,z:310,c:0xd3a27a},{name:'无边海',x:190,z:-335,c:0x8db6cd},{name:'蛮荒山林',x:320,z:250,c:0x64936f}
];
const baseZones=[
 {name:'黄枫谷·太岳山门',realm:'炼气',region:'天南',x:290,z:-205,color:0xc9b378,type:'wood'},
 {name:'太岳山·藏剑台',realm:'筑基',region:'天南',x:233,z:-145,color:0xe4c180,type:'sword'},
 {name:'血色禁地·墨蛟潭',realm:'结丹',region:'天南',x:338,z:-152,color:0xd68c6f,type:'ruin'},
 {name:'乱星海·虚天殿',realm:'元婴',region:'乱星海',x:-132,z:-158,color:0x79bed4,type:'sea'},
 {name:'北冥·小极宫',realm:'化神',region:'北冥 · 冰海',x:85,z:-59,color:0xa8daf0,type:'ice'},
 {name:'大晋·昆吾山',realm:'炼虚',region:'大晋',x:205,z:125,color:0xcbc4a0,type:'gold'},
 {name:'蛮荒山林·伏魔坛',realm:'合体',region:'蛮荒山林',x:330,z:240,color:0x9cd2a1,type:'forest'},
 {name:'五龙海·飞升幻阵',realm:'大乘',region:'五龙海',x:-185,z:107,color:0xffdf9a,type:'heaven'}
];
export const regions=baseRegions.map(q=>({...q,x:q.x*WORLD_SCALE,z:q.z*WORLD_SCALE}));
export const zones=baseZones.map(q=>({...q,x:q.x*WORLD_SCALE,z:q.z*WORLD_SCALE}));
export const travelNodes=getTravelNodes(zones);
const settlementsBase=[[285,-68,6,'wood'],[158,-167,4,'ruin'],[-315,-142,4,'wood'],[240,208,8,'gold'],[-209,-214,3,'wood']];
const localAreas=[...zones.map(q=>({wx:q.x,wz:q.z,x:q.x/WORLD_SCALE,z:q.z/WORLD_SCALE,inner:68,outer:210})),
 ...SEA_SCALED_SECTORS.map(q=>({wx:q.x,wz:q.z,x:q.x/WORLD_SCALE,z:q.z/WORLD_SCALE,inner:65,outer:210})),
 ...settlementsBase.map(([x,z])=>({wx:x*WORLD_SCALE,wz:z*WORLD_SCALE,x,z,inner:50,outer:170}))];
function localArea(x,z){for(let q of localAreas){let dx=x-q.wx,dz=z-q.wz;if(Math.abs(dx)>q.outer||Math.abs(dz)>q.outer)continue;let d2=dx*dx+dz*dz;if(d2<q.outer*q.outer)return {q,dx,dz,d:Math.sqrt(d2)}}return null}
const isLocal=(x,z)=>{let q=localArea(x,z);return !!q&&q.d<q.q.inner+8||DESERT_SITES.some(p=>Math.hypot(x-p.x,z-p.z)<77);};
const TAU=Math.PI*2,C=(n,a,b)=>Math.max(a,Math.min(b,n)),smooth=t=>t*t*(3-2*t);
let seed=300431;export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}export const rnd=(a,b)=>a+(b-a)*rand();
const hash=(x,z)=>{const r=Math.sin(x*127.1+z*311.7)*43758.5453;return r-Math.floor(r)};
function noise(x,z){let i=Math.floor(x),j=Math.floor(z),s=smooth(x-i),t=smooth(z-j);return (hash(i,j)*(1-s)+hash(i+1,j)*s)*(1-t)+(hash(i,j+1)*(1-s)+hash(i+1,j+1)*s)*t}
function fbm(x,z){return .52*noise(x,z)+.27*noise(2*x+19,2*z-7)+.14*noise(4.2*x+31,4.2*z-9)+.07*noise(8.1*x,8.1*z)}
const land=[
 [282,-181,115,86,1.14],[267,-67,77,100,1.08],[228,113,168,190,1.21],[298,230,116,101,1.05],
 [87,-55,54,93,1.06],[150,9,70,70,1.0],[160,-169,48,55,.92],
 [-130,-160,53,45,1.2],[-165,-248,13,11,.82],[-105,-244,15,11,.84],[-93,-221,12,10,.78],[-61,-154,14,13,.84],[-100,-93,19,12,.83],[-179,-113,17,13,.89],[-244,-171,17,19,.85],[-254,-85,10,13,.78],[-193,-212,31,23,.98],[-72,-198,28,21,1.1],[-64,-112,31,21,.96],[-219,-110,29,21,.98],
 [-315,-148,49,83,1.15],[-350,-55,21,29,.95],[-267,-230,27,32,1.05],
 [-185,105,47,35,1.14],[-225,76,16,13,.9],[-151,59,11,13,.79],[-169,170,10,11,.85],[-264,102,17,14,.88],[-103,82,12,11,.85],[-225,155,27,26,1.08],[-129,139,33,21,.99],[-102,219,20,22,.91],
 [-315,303,83,81,1.12],[-232,285,30,38,.97],[-50,40,12,14,.92],[-82,264,25,25,.9]
];
const peaks=[[300,-254,45,33],[353,-202,42,27],[205,-208,29,24],[185,-120,19,20],[100,-93,56,45],[61,-30,46,28],[165,64,45,44],[322,110,39,38],[358,202,55,44],[199,246,47,38],[-169,-202,17,23],[-320,-185,38,26],[-218,66,20,25],[-310,276,48,39]];
function baseLandMask(x,z){let n=0;for(let [cx,cz,rx,rz,k] of land){const a=(x-cx)/rx,b=(z-cz)/rz;n=Math.max(n,k-(a*a+b*b)*.9);}return n+(fbm(x*.039,z*.039)-.5)*.56+(noise(x*.11,z*.11)-.5)*.12}
function baseHeight(x,z){
 let mask=baseLandMask(x,z);let h=(mask-.25)*15+(fbm(x*.068,z*.068)-.5)*8;
 if(mask<.26)h=Math.min(-.85,h-3.1);else{for(let [cx,cz,amp,s] of peaks){const d=((x-cx)**2+(z-cz)**2)/(s*s);if(d<5)h+=amp*Math.exp(-d*1.5)*(.65+.45*fbm(x*.07,z*.07));}h+=Math.pow(fbm(x*.028,z*.028),2)*5;}
 for(let q of baseZones){let d=Math.hypot(x-q.x,z-q.z),island=q.type==='sea'||q.type==='heaven',reach=island?32:29;if(d<reach){const flat=island?3.8:q.type==='ice'?13.1:8.5;h=h+(flat-h)*(1-smooth(C((d-13)/(reach-13),0,1)));}}
 return h;
}
export function landMask(x,z){return baseLandMask(x/WORLD_SCALE,z/WORLD_SCALE)}
export function height(x,z){
 const X=x/WORLD_SCALE,Z=z/WORLD_SCALE;let macro=baseHeight(X,Z);
 // Mountain relief is geographically extensive; local architectural metre scale is
 // preserved around all settlements. Underwater depth remains below sea level.
 let h=macro>0?macro*8:macro*2.5;
 h+=(fbm(x*.005,z*.005)-.5)*(h>2?11:2);
 let local=localArea(x,z);if(local){let {q,dx,dz,d}=local,lh=baseHeight(q.x+dx,q.z+dz),t=smooth(C((d-q.inner)/(q.outer-q.inner),0,1));h=lh+(h-lh)*t;}
 // Sand dunes read at metre scale across the continent rather than a uniformly
 // enlarged height surface. Sculpt broad terraces around actual settlements.
 if(desertRegion(x,z)&&h>2){
  h+=Math.sin(x*.036+Math.sin(z*.019)*1.8)*2.4+Math.sin(z*.051+x*.011)*1.4;
  for(const site of DESERT_SITES){let d=Math.hypot(x-site.x,z-site.z);if(d>180)continue;
   const plateau=Math.max(9,baseHeight(site.x/WORLD_SCALE,site.z/WORLD_SCALE)*8);
   const t=smooth(C((d-65)/115,0,1));h=plateau+(h-plateau)*t;
  }
 }
 // Walkable landing terraces are generated from the exact shared physical array nodes.
 for(let node of travelNodes){let dx=x-node.x,dz=z-node.z;if(Math.abs(dx)>22||Math.abs(dz)>22)continue;let d=Math.hypot(dx,dz);if(d>22)continue;
  let flat=node.kind==='desert'?Math.max(9,baseHeight(DESERT_SITES[node.index].x/WORLD_SCALE,DESERT_SITES[node.index].z/WORLD_SCALE)*8):node.kind==='sea'?3.8:(zones[node.index].type==='ice'?13.1:zones[node.index].type==='sea'||zones[node.index].type==='heaven'?3.8:8.5);
  let q=1-smooth(C((d-7.5)/14.5,0,1));h=h+(flat-h)*q;
 }
 return h;
}
export function biome(x,z){x/=WORLD_SCALE;z/=WORLD_SCALE;if(x>25&&x<136&&z<26&&z>-134)return 'ice';if(x>235&&z>170)return 'forest';if(x>190&&z>-102&&z<-12)return 'grass';if(x>90&&x<200&&z<-120||x<-240&&z>230)return 'desert';if(x<0)return 'sea';return 'temperate';}
const mats=new Map();
function mat(color,roughness=.8,metalness=.06,emissive=0){let key=[color,roughness,metalness,emissive].join('/');if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness,metalness,emissive,emissiveIntensity:emissive?.95:0}));return mats.get(key)}
function tex(type){
 if(!globalThis.document?.createElement)return null;
 let c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=type==='roof'?'#9a9a94':type==='stone'?'#d4d0c2':type==='wood'?'#b9a38a':'#d8dbd2';ctx.fillRect(0,0,256,256);let sd=8291;const r=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296);
 // Multi-scale original woven ground/stone texture: mottled soil, tiny mineral grains,
 // and grass shade. Unlike flat terrain paint, the world-space UV repeats continuously.
 if(type==='earth'){
  ctx.fillStyle='#c9cec2';ctx.fillRect(0,0,256,256);
  for(let i=0;i<340;i++){let x=r()*256,y=r()*256,rr=2+r()*19,g=ctx.createRadialGradient(x,y,0,x,y,rr);
   g.addColorStop(0,r()>.53?'#f7f4e42a':'#3f4a363b');g.addColorStop(1,'#80917900');ctx.fillStyle=g;ctx.fillRect(x-rr,y-rr,rr*2,rr*2)}
  for(let i=0;i<1900;i++){let x=r()*256,y=r()*256,rr=.22+r()*1.3;ctx.fillStyle=r()>.4?'#f8f1de18':'#50584c23';ctx.beginPath();ctx.ellipse(x,y,rr*1.3,rr*.63,r()*6.28,0,6.28);ctx.fill()}
 }
 for(let i=0;i<18000;i++){let x=r()*256,y=r()*256,s=.4+r()*2.6;ctx.fillStyle=type==='earth'?(r()>.45?'#f8efdc07':'#293b350b'):(r()>.45?'#f8efdc14':'#293b3526');ctx.fillRect(x,y,s*(type==='wood'?6:1),type==='wood'?.55:s)}
 if(type==='roof'){for(let y=0;y<256;y+=18){let g=ctx.createLinearGradient(0,y,0,y+18);g.addColorStop(0,'#111820b0');g.addColorStop(.35,'#d5d9d453');g.addColorStop(1,'#24313878');ctx.fillStyle=g;ctx.fillRect(0,y,256,18)}for(let x=0;x<256;x+=19){ctx.fillStyle='#17232b7a';ctx.fillRect(x,0,2,256)}}
 if(type==='stone'){for(let y=0;y<256;y+=52){ctx.fillStyle='#413c356e';ctx.fillRect(0,y,256,2);for(let x=(y/52%2)*29;x<256;x+=57)ctx.fillRect(x,y,1.5,52)}}
 let t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t;
}
const gBox=new T.BoxGeometry(1,1,1),gRock=new T.IcosahedronGeometry(1,1),gSphere=new T.SphereGeometry(1,12,8),gCone=new T.ConeGeometry(1,1,9),gPalmLeaf=new T.SphereGeometry(1,5,4),gCyl=new T.CylinderGeometry(1,1,1,12);
function mesh(g,m,group,x,y,z,sx=1,sy=1,sz=1){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;group.add(o);return o}
function box(g,m,x,y,z,w,h,d){return mesh(gBox,m,g,x,y,z,w,h,d)}
function cyl(g,m,x,y,z,r1,r2,h,n=12){return mesh(new T.CylinderGeometry(r1,r2,h,n),m,g,x,y,z)}
function tube(g,m,start,end,r1,r2){let a=new T.Vector3(...start),b=new T.Vector3(...end),v=b.clone().sub(a);let o=mesh(new T.CylinderGeometry(r2,r1,v.length(),9),m,g,...a.add(b).multiplyScalar(.5).toArray());o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
export function terrainColor(x,z,h,out=new T.Color(),fast=false){
 let n=fbm(x*.115,z*.115),a=fbm(x*.017,z*.017);if(h<0)return out.setHSL(.53,.29,.16+.08*n);if(h<2)return out.setHSL(.095+.025*n,.23+.09*n,.37+.15*n);
 if(desertRegion(x,z)){
  // This plateau is hot desert; height alone must not make it snow-covered.
  let dune=fbm(x*.07,z*.07),micro=fbm(x*.24,z*.24),oasis=DESERT_SITES[1],green=C(1-Math.hypot(x-oasis.x,z-oasis.z+6)/18,0,1);
  let sand=new T.Color().setHSL(.085+.027*dune,.42+.09*micro,.39+.13*n+.04*a);
  if(green>0)sand.lerp(new T.Color().setHSL(.20,.32,.34+.12*n),green*.78);
  return out.copy(sand);
 }
 let base=new T.Color().setHSL(.205+n*.078,.27+.12*n,.22+.14*n);
 // Meadow/soil patches break the flat generic green. The original terrain height and
 // traversal boundaries remain exact; this is a physical vertex-painted surface.
 let micro=fbm(x*.22+19,z*.22-31),soil=C((.40-micro)*2.1,0,.34);
 base.lerp(new T.Color().setHSL(.10,.18,.24+.10*a),soil);
 let X=x/WORLD_SCALE,Z=z/WORLD_SCALE;let huang=C(1-Math.hypot(x-zones[0].x,z-zones[0].z)/120,0,1),forbidden=C(1-Math.hypot(x-zones[2].x,z-zones[2].z)/120,0,1);
 base.lerp(new T.Color().setHSL(.14,.25,.30+n*.13),huang*.30).lerp(new T.Color().setHSL(.055,.18,.21+n*.10),forbidden*.35);
 let snow=C((1-Math.hypot((X-86)/75,(Z+58)/102))*1.4,0,1);snow=Math.max(snow,C((h-(isLocal(x,z)?36:230))/(isLocal(x,z)?21:170),0,1));let desert=C((1-Math.hypot((X-150)/69,(Z+170)/69))*1.4,0,1);desert=Math.max(desert,C((1-Math.hypot((X+312)/95,(Z-302)/88))*1.28,0,1));let forest=C((1-Math.hypot((X-327)/145,(Z-235)/138))*1.25,0,1);
 base.lerp(new T.Color().setHSL(.09,.34,.34+.13*n),desert).lerp(new T.Color().setHSL(.29,.37,.16+.09*n),forest).lerp(new T.Color().setHSL(.55,.11,.56+.14*n),snow);let sx=fast?Math.max(0,h>110?.9+n*.65:0):Math.abs(height(x+1,z)-h)+Math.abs(height(x,z+1)-h);base.lerp(new T.Color().setHSL(.12,.10,.24+.09*n),Math.min(.58,Math.max(0,sx-1.0)*.21));return out.copy(base);
}
export function makeWorld(scene,renderer,quality){
 seed=300431;scene.background=new T.Color(0x9baebe);scene.fog=new T.FogExp2(0x94a8ad,.0048);
 let skyG=new T.SphereGeometry(1350,32,18),sky=new T.Mesh(skyG,new T.ShaderMaterial({side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 v;void main(){vec3 d=normalize(v);float h=max(0.,d.y);vec3 c=mix(vec3(.86,.79,.65),vec3(.25,.39,.55),pow(h,.40));vec3 s=normalize(vec3(-.62,.45,-.65));float q=max(0.,dot(d,s));c+=vec3(.8,.38,.08)*pow(q,15.)*.55;c=mix(c,vec3(1.,.93,.73),smoothstep(.9992,.9998,q));gl_FragColor=vec4(c,1.);}' }));scene.add(sky);
 const hemi=new T.HemisphereLight(0xe8eff7,0x384a41,1.65),sun=new T.DirectionalLight(0xffe0b0,3.0);scene.add(hemi,sun,sun.target);sun.position.set(-32,55,-39);sun.castShadow=quality==='high';sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44,near:1,far:152});sun.shadow.bias=-.0003;sun.shadow.normalBias=.045;
 const terrainMap=tex('earth'),stoneMap=tex('stone'),roofMap=tex('roof'),woodMap=tex('wood');if(terrainMap)terrainMap.repeat.set(1,1);
 const surface=new T.MeshStandardMaterial({vertexColors:true,roughness:.98,map:terrainMap});const ground=new T.Group();scene.add(ground);
 const seaUniform={t:{value:0}};const seaMat=new T.ShaderMaterial({uniforms:seaUniform,side:T.DoubleSide,vertexShader:'varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float t;varying vec3 p;void main(){vec2 v=p.xz;float a=sin(dot(v,vec2(.39,.22))+t*.60);float b=sin(dot(v,vec2(-.18,.66))-t*.67);float ripple=sin(dot(v,vec2(.95,-.84))+a*.7+t*1.1);float swell=.54*a+.30*b+.16*ripple;vec3 n=normalize(vec3(.15*cos(dot(v,vec2(.39,.22))+t*.6)+.05*ripple,1.,.12*cos(dot(v,vec2(-.18,.66))-t*.67)));vec3 eye=normalize(cameraPosition-p);float fres=pow(1.-max(0.,dot(n,eye)),3.);vec3 c=mix(vec3(.045,.16,.205),vec3(.085,.36,.365),.58+swell*.25);c=mix(c,vec3(.39,.54,.57),fres*.37);float sparkle=pow(max(0.,dot(reflect(-normalize(vec3(-.62,.65,-.54)),n),eye)),68.);c+=vec3(.55,.51,.35)*sparkle*.45;c+=vec3(.08,.15,.16)*pow(max(0.,swell),11.);gl_FragColor=vec4(c,1.);}' });
 const terrainStream=createTerrainStream(ground,{height,terrainColor,surface,seaMat,quality,software:!!renderer?.isSoftware,biome,isLocal,initial:zones[0]});
 sky.position.set(zones[0].x,0,zones[0].z);
 let stone=mat(0xb2aea0,.94),stoneD=mat(0x53625e),wood=mat(0x634539,.83),roof=mat(0x344f58,.6,.14),cream=mat(0xc1b79b),red=mat(0x753a32),gold=mat(0xd7ad64,.39,.65),lantern=mat(0xf8c879,.6,.0,0xeaa755),jademat=mat(0x2a6957,.49,.31);stone.map=stoneMap;wood.map=woodMap;roof.map=roofMap;
 const obstacles=[],beacons=[],temples=[],localGroups=[],root=new T.Group();scene.add(root);
 function modelAt(x,z,y=height(x,z)){let g=new T.Group();g.position.set(x,y,z);root.add(g);localGroups.push(g);return g}
 function buildRoof(g,x,y,z,w,d,h,material=roof){let v=[],ind=[],uv=[],N=18,R=8;function pt(side,u,t){let hh=w*.5*(1-t)+w*.105*t,hhz=d*.5*(1-t)+d*.045*t,curv=h*(1-Math.cos(t*Math.PI/2))+.12*h*t,up=Math.pow(Math.abs(u),4)*.52*h*(1-t)**3;return side===0?[u*hh,y+curv+up,hhz]:side===1?[hh,y+curv+up,-u*hhz]:side===2?[-u*hh,y+curv+up,-hhz]:[-hh,y+curv+up,u*hhz]}
  for(let side=0;side<4;side++){let start=v.length/3;for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){let p=pt(side,i/N*2-1,j/R);v.push(p[0]+x,p[1],p[2]+z);uv.push(i/N*w*.8,j/R*3)}for(let j=0;j<R;j++)for(let i=0;i<N;i++){let a=start+j*(N+1)+i,b=a+N+1;ind.push(a,b,a+1,a+1,b,b+1)}for(let u of [-1,1]){let path=[];for(let j=0;j<=R;j++){let p=pt(side,u,j/R);path.push(new T.Vector3(p[0]+x,p[1]+.04,p[2]+z))}let l=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(path),12,.045,5,false),gold);g.add(l);}}
  let geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(v,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.setIndex(ind);geometry.computeVertexNormals();let rm=material.clone();rm.side=T.DoubleSide;mesh(geometry,rm,g,0,0,0);box(g,gold,x,y+h+.12,z,w*.22,.16,.22);
  for(let s of [-1,1]){let top=cyl(g,gold,x+s*w*.13,y+h+.22,z,.025,.13,.40,8);top.rotation.z=s*.35;}
 }
 function temple(x,z,w,d,floors=1,variant='wood',rot=0){let g=modelAt(x,z);g.rotation.y=rot;let m=variant==='desert'?mat(0x84653d,.88):variant==='ice'?mat(0x85b3c2):variant==='ruin'?stoneD:roof;let wall=variant==='desert'?mat(0xd5b185,.93):variant==='ice'?mat(0xc6dce1):cream;let pillars=variant==='desert'?mat(0x91613d):variant==='gold'?mat(0x8d653e):red;
  let low=g.position.y;for(let a of [-1,1])for(let b of [-1,1]){let dx=a*w*.48,dz=b*d*.48,wx=x+dx*Math.cos(rot)-dz*Math.sin(rot),wz=z+dx*Math.sin(rot)+dz*Math.cos(rot);low=Math.min(low,height(wx,wz))}let drop=Math.max(.4,g.position.y-low+.25);box(g,stoneD,0,-drop*.5,0,w+1.0,drop,d+1.0);box(g,stoneD,0,.23,0,w+1.0,.46,d+1.0);box(g,stone,0,.57,0,w+.58,.24,d+.58);
  for(let j=0;j<5;j++){let yy=.11+j*.12,zz=d*.5+.8-j*.19;box(g,stone,0,yy,zz,w*.56,.21,.50)}
  let base=.72,ww=w,dd=d;
  for(let f=0;f<floors;f++){let H=Math.max(2.0,2.8-.19*f);box(g,wall,0,base+H*.51,0,ww*.82,H,dd*.80);
   for(let a of [-1,1])for(let j=0;j<=4;j++){let xx=(j-2)*ww*.21;cyl(g,pillars,xx,base+H*.5,a*dd*.42,.13,.18,H,12);box(g,gold,xx,base+.13,a*dd*.42,.40,.14,.40);box(g,wood,xx,base+H-.15,a*dd*.42,.47,.19,.47)}
   for(let side of [-1,1])for(let i=0;i<4;i++){let xx=(i-1.5)*ww*.22,zz=side*dd*.405;
    box(g,wood,xx,base+H*.51,zz,ww*.18,H*.78,.11);for(let j=0;j<6;j++)box(g,gold,xx-ww*.07+j*ww*.028,base+H*.5,zz+side*.074,.021,H*.71,.035);for(let j=0;j<4;j++)box(g,gold,xx,base+.38+j*H*.18,zz+side*.073,ww*.15,.035,.04);
   }
   box(g,wood,0,base+H,0,ww*1.03,.18,dd*1.03);box(g,gold,0,base+H+.10,0,ww*1.05,.055,dd*1.05);buildRoof(g,0,base+H+.15,0,ww*1.20,dd*1.24,1.12,m);base+=H+1.10;ww*=.70;dd*=.70;
  }
  for(let side of [-1,1]){let xx=side*w*.45,zz=d*.48;box(g,wood,xx,1.65,zz,.42,.12,.39);box(g,lantern,xx,1.39,zz,.28,.47,.28);box(g,gold,xx,1.12,zz,.35,.075,.35)}
  obstacles.push({x,z,r:Math.max(w,d)*.47,cameraR:Math.max(w,d)*.60,cameraMinY:g.position.y-.25,cameraMaxY:g.position.y+base+1.0});temples.push(g);return g;
 }
 function gate(x,z,scale=1,rot=0,type='wood'){let g=modelAt(x,z);g.rotation.y=rot;g.scale.setScalar(scale);let color=type==='ice'?stoneD:red;for(let s of [-1,1]){box(g,stoneD,s*2.25,.23,0,.62,.46,.70);cyl(g,color,s*2.25,2.33,0,.20,.26,4.05,13);box(g,gold,s*2.25,4.32,0,.69,.21,.66);for(let j=0;j<3;j++)box(g,wood,s*2.25,4.49+j*.17,0,.65+j*.12,.14,.55+j*.08)}box(g,wood,0,4.14,0,5.15,.55,.55);box(g,gold,0,4.52,0,5.60,.14,.60);buildRoof(g,0,4.64,0,7.0,2.5,1.15);box(g,stoneD,0,3.95,.32,2.4,.70,.12);if(globalThis.document?.createElement){let ca=document.createElement('canvas');ca.width=384;ca.height=112;let c=ca.getContext('2d');c.fillStyle='#172b31';c.fillRect(0,0,384,112);c.strokeStyle='#cbb281';c.lineWidth=7;c.strokeRect(5,5,374,102);c.fillStyle='#e7d3a4';c.font='bold 54px serif';c.textAlign='center';let q=zones.reduce((best,t)=>Math.hypot(t.x-x,t.z-z)<Math.hypot(best.x-x,best.z-z)?t:best,zones[0]);c.fillText(q.name.split('·')[1].slice(0,4),192,76);let t=new T.CanvasTexture(ca);t.colorSpace=T.SRGBColorSpace;let m=new T.MeshBasicMaterial({map:t,side:T.DoubleSide});mesh(new T.PlaneGeometry(2.26,.57),m,g,0,3.95,.391);}
  for(let side of [-1,1]){box(g,lantern,side*1.80,3.55,.1,.28,.42,.27);box(g,gold,side*1.80,3.83,.1,.36,.10,.35)}
  return g;
 }
 function path(x1,z1,x2,z2,width=2.3){let p=[],ind=[],uv=[],n=Math.ceil(Math.hypot(x2-x1,z2-z1)/1.5),dx=x2-x1,dz=z2-z1,L=Math.hypot(dx,dz)||1,cx=(x1+x2)/2,cz=(z1+z2)/2;for(let i=0;i<=n;i++){let t=i/n,xx=x1+t*dx,zz=z1+t*dz;for(let s of [-1,1]){let x=xx+s*dz/L*width/2,z=zz-s*dx/L*width/2;p.push(x-cx,height(x,z)+.075,z-cz);uv.push(s===1?1:0,i*.72)}if(i){let a=(i-1)*2;ind.push(a,a+2,a+1,a+1,a+2,a+3)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();let m=stone.clone();m.side=T.DoubleSide;let o=mesh(g,m,root,cx,0,cz);o.castShadow=false}
 function lanternPost(x,z,q){let g=modelAt(x,z),ice=q.type==='ice';cyl(g,stoneD,0,.18,0,.38,.48,.36,8);cyl(g,stone,0,1.09,0,.16,.21,1.62,12);box(g,wood,0,1.87,0,.52,.14,.52);box(g,lantern,0,2.16,0,.37,.49,.37);for(let a of [-1,1])for(let b of [-1,1])box(g,gold,a*.20,2.15,b*.20,.04,.52,.04);let cap=cyl(g,ice?jademat:roof,0,2.52,0,.025,.51,.34,4);cap.rotation.y=Math.PI/4}
 function arena(q,k){q.y=height(q.x,q.z);let g=modelAt(q.x,q.z,q.y),sz=k===0?9:7.7;let sides=['wood','ruin','gold'].includes(q.type)?8:48;
   cyl(g,stoneD,0,-.025,0,sz,sz+.20,.45,sides);cyl(g,q.type==='ice'?mat(0x8aaab7,.65):stone,0,.17,0,sz-.15,sz-.07,.20,sides);
   const fm=new T.MeshBasicMaterial({color:q.color,transparent:true,opacity:.88,side:T.DoubleSide});for(let r of [.32,.60,.88]){let rg=new T.RingGeometry(sz*r-.025,sz*r+.025,96);rg.rotateX(-Math.PI/2);mesh(rg,fm,g,0,.282,0)}
   // Engraved radial channels, edge slabs and stepped threshold are real meshes.
   for(let j=0;j<24;j++){let a=j*TAU/24,o=box(g,j%2?stoneD:gold,Math.sin(a)*sz*.78,.29,Math.cos(a)*sz*.78,.043,.017,sz*.16);o.rotation.y=a;let edge=box(g,stoneD,Math.sin(a)*sz*.97,.28,Math.cos(a)*sz*.97,1.1,.12,.19);edge.rotation.y=a;}
   for(let s of [-1,1]){for(let j=0;j<5;j++)box(g,stone,0,.025+j*.046,s*(sz+.65-j*.14),3.2,.09,.33);}
   let dirs=[.79,2.35,3.92,5.49];for(let a of dirs)lanternPost(q.x+Math.sin(a)*(sz+.8),q.z+Math.cos(a)*(sz+.8),q);
   path(q.x,q.z+sz+1,q.x,q.z+24,3);path(q.x,q.z-sz-1,q.x,q.z-20,2.7);
   if(q.type==='wood'){gate(q.x,q.z-13,1.18);temple(q.x,q.z-23,12,8.5,1);for(let s of [-1,1]){temple(q.x+s*13,q.z-20,6,5.8,2);temple(q.x+s*14,q.z+14,5.3,4.6,1);}}
   if(q.type==='sword'){gate(q.x,q.z-14,.9);temple(q.x,q.z-26,10,7,2);for(let j=0;j<7;j++){let a=j*Math.PI/3.5,xx=q.x+Math.cos(a)*13,zz=q.z+Math.sin(a)*13,ob=modelAt(xx,zz);let b=cyl(ob,stoneD,0,.20,0,.74,1.04,.4,8);let blade=box(ob,mat(0x94b2b3,.36,.75),0,1.54,0,.28,2.45,.115);blade.rotation.z=(j%2?.14:-.14);let tip=cyl(ob,gold,0,2.93,0,.015,.22,.42,4);tip.rotation.y=.785;box(ob,gold,0,.72,0,.87,.14,.26);}}
   if(q.type==='ruin'){for(let j=0;j<15;j++){let a=j*TAU/15,xx=q.x+Math.cos(a)*13,zz=q.z+Math.sin(a)*13,ob=modelAt(xx,zz);box(ob,stoneD,0,.25,0,1.7,.5,1.7);let c=cyl(ob,mat(0x686a63),0,1.82,0,.37,.48,3.1,12);c.rotation.z=(j%4-1.5)*.12;box(ob,stone,0,3.38,0,.90,.21,.80);for(let t=0;t<3;t++){let rock=mesh(gRock,stoneD,ob,rnd(-1.2,1.2),.16,rnd(-1.2,1.2),.4,.25,.51);rock.rotation.y=rnd(0,6)}}gate(q.x,q.z-19,.68,0,'ruin');}
   if(q.type==='sea'){gate(q.x,q.z-13,1.07);temple(q.x,q.z-24,14,10,3);for(let s of [-1,1]){temple(q.x+s*16,q.z-20,7,6,2);let dock=modelAt(q.x+s*14,q.z+17);box(dock,wood,0,.16,0,3.1,.25,9);for(let j=0;j<6;j++){box(dock,wood,1.4,.58,j*1.4-3.8,.14,1.3,.14);box(dock,wood,-1.4,.58,j*1.4-3.8,.14,1.3,.14)}}}
   if(q.type==='ice'){gate(q.x,q.z-13,1.25,0,'ice');temple(q.x,q.z-24,13,9,3,'ice');for(let s of [-1,1])temple(q.x+s*14,q.z-18,6.5,6,2,'ice');for(let j=0;j<12;j++){let a=j*TAU/12,ob=modelAt(q.x+Math.cos(a)*13.4,q.z+Math.sin(a)*13.4);let crystal=mesh(new T.ConeGeometry(.7,2.7,6),mat(0x9bd2dd,.32,.35,0x125d76),ob,0,1.35,0);crystal.rotation.z=Math.sin(j)*.27}}
   if(q.type==='gold'||q.type==='heaven'){gate(q.x,q.z-13,1.42);temple(q.x,q.z-25,14,10,3,'gold');for(let s of [-1,1]){temple(q.x+s*15,q.z-22,8,7,2,'gold');for(let j=0;j<4;j++){let x=q.x+s*(12+j*1.2),z=q.z+9+j*2;lanternPost(x,z,q);}}}
   if(q.type==='forest'){for(let j=0;j<12;j++){let a=j*TAU/12,ob=modelAt(q.x+Math.cos(a)*14,q.z+Math.sin(a)*14);let c=cyl(ob,stoneD,0,1.5,0,.29,.45,2.9,8);c.rotation.z=rnd(-.17,.17);box(ob,jademat,0,2.92,0,.65,.25,.65)}}
   let gem=mesh(new T.OctahedronGeometry(.27),mat(q.color,.42,.20,q.color),g,0,1.18,0);beacons.push({gem,q});}
 zones.forEach(arena);
 const arrays=[];
 function physicalArray(node){
  const y=height(node.x,node.z),g=modelAt(node.x,node.z,y),R=ARRAY_RADIUS;
  g.name=node.name;g.userData.travelArrayId=node.id;g.userData.isPhysicalTravelArray=true;
  const edgeMat=mat(node.kind==='sea'?0x6c9099:0x7b8178,.72,.08),glow=new T.MeshBasicMaterial({color:node.color,side:T.DoubleSide,transparent:true,opacity:.92});
  // Stone foundation at walking level; no central collider and a flat arrival terrace.
  cyl(g,stoneD,0,-.10,0,R+.53,R+.65,.42,12);cyl(g,edgeMat,0,.075,0,R+.18,R+.22,.14,12);
  cyl(g,stone,0,.12,0,R-.06,R,.075,64);
  let ring=new T.Group();g.add(ring);
  for(let rr of [1.25,2.21,3.45,4.29]){let geo=new T.RingGeometry(rr-.045,rr+.045,96);geo.rotateX(-Math.PI/2);mesh(geo,glow,ring,0,.193,0).castShadow=false;}
  for(let i=0;i<24;i++){let a=i*TAU/24;let p=box(ring,glow,Math.sin(a)*3.95,.195,Math.cos(a)*3.95,.055,.035,.54);p.rotation.y=a;let k=box(ring,glow,Math.sin(a)*2.78,.196,Math.cos(a)*2.78,.042,.028,.90);k.rotation.y=a+.65;}
  for(let i=0;i<8;i++){let a=i*TAU/8+Math.PI/8,x=Math.sin(a)*4.38,z=Math.cos(a)*4.38;
   cyl(g,stoneD,x,.25,z,.39,.51,.48,8);
   cyl(g,edgeMat,x,1.15,z,.20,.27,1.58,8);
   cyl(g,gold,x,1.93,z,.33,.34,.14,8);
   mesh(new T.OctahedronGeometry(.26),mat(node.color,.35,.20,node.color),g,x,2.23,z,.76,1.04,.76);
  }
  // Physical stone markers and illuminated array inscription; independent of map UI.
  let gem=mesh(new T.OctahedronGeometry(.35),mat(node.color,.35,.24,node.color),g,0,3.0,0);
  if(globalThis.document?.createElement){let ca=document.createElement('canvas');ca.width=640;ca.height=128;let cc=ca.getContext('2d');cc.fillStyle='#18323b';cc.fillRect(0,0,640,128);cc.strokeStyle='#bda976';cc.lineWidth=6;cc.strokeRect(5,5,630,118);cc.fillStyle='#f5e5a4';cc.font='bold 49px serif';cc.textAlign='center';cc.fillText(node.name,320,84,592);let tx=new T.CanvasTexture(ca);tx.colorSpace=T.SRGBColorSpace;
   let m=new T.MeshBasicMaterial({map:tx,side:T.DoubleSide});let pole=cyl(g,stoneD,5.2,.85,-3.2,.12,.20,1.7,8);mesh(new T.PlaneGeometry(3.5,.70),m,g,5.2,1.65,-3.07);}
  arrays.push({node,object:g,ring,gem,y});return g;
 }
 travelNodes.forEach(physicalArray);

 // Additional settlements across the actual atlas, not only the eight arenas.
 for(let [bx,bz,n,kind] of settlementsBase){let x=bx*WORLD_SCALE,z=bz*WORLD_SCALE;
  if(height(x,z)<2)continue;gate(x,z,.7);for(let j=0;j<n;j++){let a=j*TAU/n,r=10+2*(j%2),xx=x+Math.cos(a)*r,zz=z+Math.sin(a)*r;if(height(xx,zz)>1.5)temple(xx,zz,4.5+1.2*(j%3),4.0,1+(j%3===0?1:0),kind,a+.4)}}
 // Tiansha has four fully built, independently visitable hubs. No meshes are
 // stretched by the 100x geographic scale; the surrounding desert is streamed.
 const sand=mat(0xb99365,.94),sandLight=mat(0xe2bb84,.94),sandDark=mat(0x805943,.88),teal=mat(0x267a77,.46,.10);
 sand.map=stoneMap;sandLight.map=stoneMap;
 const desertHubs=[];
 function desertLabel(g,name,x,y,z,w=4){if(!globalThis.document?.createElement)return;const c=document.createElement('canvas');c.width=512;c.height=128;
  let ctx=c.getContext('2d');ctx.fillStyle='#57402d';ctx.fillRect(0,0,512,128);ctx.strokeStyle='#f2c781';ctx.lineWidth=6;ctx.strokeRect(4,4,504,120);ctx.fillStyle='#ffeac1';ctx.textAlign='center';ctx.font='bold 56px serif';ctx.fillText(name,256,88,470);const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:tx,side:T.DoubleSide}),g,x,y,z);}
 function sandTower(x,z,h=7,r=1.5){const g=modelAt(x,z);cyl(g,sandDark,0,.23,0,r*1.15,r*1.25,.46,8);cyl(g,sand,0,h*.5,0,r*.78,r,h,8);
  for(let y=.6;y<h;y+=.62)cyl(g,sandLight,0,y,0,r*(1-.22*y/h)+.025,r*(1-.22*y/h)+.025,.055,8);
  cyl(g,sandDark,0,h,0,r*.96,r*.86,.22,8);mesh(gSphere,teal,g,0,h+.65,0,r*.93,.85,r*.93);cyl(g,gold,0,h+1.40,0,.02,.11,.48,8);
  for(let i=0;i<8;i++){let a=i*TAU/8;box(g,sandDark,Math.sin(a)*r*.84,h-.58,Math.cos(a)*r*.84,.15,.53,.15)}
  obstacles.push({x,z,r:r*.88,cameraR:r,cameraMinY:g.position.y,cameraMaxY:g.position.y+h+1});return g;}
 function desertWall(g,x,z,w,d){box(g,sandDark,x,.27,z,w+.18,.54,d+.18);box(g,sand,x,2.05,z,w,3.5,d);box(g,sandLight,x,3.81,z,w+.17,.21,d+.17);
  for(let i=0;i<Math.ceil(Math.max(w,d)/1.5);i++){let a=i*1.5-Math.max(w,d)/2+.6;box(g,sandLight,x+(w>d?a:0),4.15,z+(d>w?a:0),w>d?.65:w,.54,d>w?.65:d)}
  // Segment colliders keep walking through the actual open gateway possible.
  let steps=Math.ceil(Math.max(w,d)/1.4);for(let i=0;i<steps;i++){let a=(i+.5)/steps-.5;obstacles.push({x:g.position.x+x+(w>d?a*w:0),z:g.position.z+z+(d>w?a*d:0),r:.55,cameraR:.83,cameraMinY:g.position.y,cameraMaxY:g.position.y+4.5})}
 }
 function palm(x,z,s=1){let g=modelAt(x,z);const a=rnd(-.35,.35);for(let i=0;i<7;i++){let tr=cyl(g,sandDark,a*i*.18,(i+.5)*.59*s,0,.12*s,.17*s,.61*s,9);tr.rotation.z=-a*.30;}
  for(let i=0;i<9;i++){let aa=i*TAU/9,pts=[];for(let j=0;j<10;j++){let q=j/9,rr=q*2.25*s;pts.push(new T.Vector3(Math.sin(aa)*rr+a*1.1,4.1*s+Math.sin(q*Math.PI)*.65*s-q*q*.8*s,Math.cos(aa)*rr))}
   const curve=new T.CatmullRomCurve3(pts);let rib=mesh(new T.TubeGeometry(curve,10,.033*s,5,false),mat(0x545d2f),g,0,0,0);
   for(let j=2;j<9;j++){let p=pts[j],f=1-j/11,L=.62*f*s;for(let side of [-1,1]){let l=mesh(gPalmLeaf,mat(i%2?0x507a39:0x71964b),g,p.x+Math.cos(aa)*side*L*.48,p.y-.08*s,p.z-Math.sin(aa)*side*L*.48,L,.055*s,.22*s);l.rotation.y=-aa; l.rotation.z=side*.25;}}
  }return g;}
 for(const site of DESERT_SITES){let x=site.x,z=site.z,h=height(x,z),g=modelAt(x,z,h);g.name='天沙大陆 · '+site.name;g.userData.desertHub=site.theme;desertHubs.push(g);
  path(x,z+16,x,z-30,4.2);path(x-29,z,x+29,z,3.8);
  if(site.theme==='city'){
   // Open gateway toward the array; wall towers and inward-facing market stalls.
   desertWall(g,-19,0,1.2,34);desertWall(g,19,0,1.2,34);desertWall(g,0,-17,39,1.2);
   desertWall(g,-12.2,17,14,1.2);desertWall(g,12.2,17,14,1.2);
   for(let a of [-1,1])for(let b of [-1,1])sandTower(x+a*19,z+b*17,6.7,1.7);
   let ent=modelAt(x,z+17);box(ent,sandDark,0,3.8,0,7.6,.6,1.5);for(let a of [-1,1])box(ent,sandLight,a*3.25,1.8,0,1.1,3.6,1.35);desertLabel(ent,site.name,0,3.72,1.0,4.4);
   temple(x,z-10,11,7.5,2,'desert');for(let a of [-1,1])for(let j=0;j<3;j++){
    const xx=x+a*10,zz=z-4+j*6;let stall=modelAt(xx,zz);box(stall,sandDark,0,.62,0,3,1.05,2);for(let u of [-1,1])for(let v of [-1,1])box(stall,wood,u*1.35,1.7,v*.88,.12,2.6,.12);
    let aw=box(stall,mat(j%2?0xbc7443:0x527d77,.85),0,3,0,3.5,.14,2.4);aw.rotation.x=.12;
    for(let k=0;k<5;k++)cyl(stall,j%2?sand:sandLight,-1.0+k*.5,1.25,0,.14,.22,.40,9);
   }
   for(let a of [-1,1]){palm(x+a*7,z+8,.83);sandTower(x+a*9,z-10,5.3,1.05);}
  }else if(site.theme==='oasis'){
   // Raised, masonry-edged spring with actual water, lush palms and pavilions.
   const r=8;let basin=modelAt(x,z-6);cyl(basin,sandDark,0,.12,0,r+.35,r+.46,.26,64);cyl(basin,mat(0x407e7a,.24,.28),0,.23,0,r-.32,r-.32,.055,64);
   let rg=new T.RingGeometry(r-.22,r+.42,64);rg.rotateX(-Math.PI/2);mesh(rg,sandLight,basin,0,.38,0);
   obstacles.push({x,z:z-6,r:7.8,cameraR:0,cameraMinY:h,cameraMaxY:h+.35});
   for(let i=0;i<12;i++){let a=i*TAU/12;palm(x+Math.sin(a)*12,z-6+Math.cos(a)*11,rnd(.73,1.04));}
   for(let a of [-1,1])temple(x+a*20,z-9,7,5,1,'desert',a*.3);let sign=modelAt(x,z+7);desertLabel(sign,site.name,0,2.6,0,4);
  }else if(site.theme==='ruin'){
   let altar=modelAt(x,z-9);for(let i=0;i<3;i++)box(altar,i%2?sandDark:sandLight,0,.19+i*.37,0,12-i*2,.4,10-i*2);
   for(let j=0;j<16;j++){let a=j*TAU/16,xx=x+Math.sin(a)*15,zz=z-9+Math.cos(a)*15,g2=modelAt(xx,zz);let ht=1.2+(j%4)*.9;
    cyl(g2,sandDark,0,.22,0,.92,1.15,.44,8);let pole=cyl(g2,sand,0,ht*.5+.42,0,.42,.58,ht,10);pole.rotation.z=(j%3-1)*.16;
    for(let k=0;k<4;k++)mesh(gRock,sandDark,g2,rnd(-1.4,1.4),.25,rnd(-1.4,1.4),rnd(.35,.8),.25,.48);obstacles.push({x:xx,z:zz,r:.65,cameraR:.75,cameraMinY:g2.position.y,cameraMaxY:g2.position.y+ht+1});
   }
   mesh(new T.OctahedronGeometry(1),mat(0xe3b457,.4,.4,0xbf7229),altar,0,2.6,0,.75,1.5,.75);let sign=modelAt(x,z+7);desertLabel(sign,site.name,0,2.4,0,4);
  }else{
   // Eroded rock canyon on both flanks with strata, broken mining frames and crystals.
   for(let s of [-1,1])for(let j=0;j<11;j++){let xx=x+s*(15+rnd(0,8)),zz=z-34+j*6,r=rnd(2.6,4.8),ht=rnd(5,12),g2=modelAt(xx,zz);
    for(let k=0;k<5;k++){let o=mesh(gRock,k%2?sand:sandDark,g2,rnd(-.25,.25),ht*(k+.5)/5,0,r*(1-k*.07),ht*.16,r*.95);o.rotation.y=rnd(0,TAU);}
    obstacles.push({x:xx,z:zz,r:r*.79,cameraR:r,cameraMinY:g2.position.y,cameraMaxY:g2.position.y+ht});
   }
   for(let a of [-1,1]){let m=modelAt(x+a*9,z-5);for(let j=0;j<6;j++)mesh(new T.OctahedronGeometry(1),mat(0x75d2d1,.36,.3,0x376d65),m,rnd(-1.5,1.5),rnd(.4,1.1),rnd(-1.5,1.5),.22,rnd(.55,1.4),.23);
    temple(x+a*8,z-18,5.3,5,1,'desert');}let sign=modelAt(x,z+5);desertLabel(sign,site.name,0,2.4,0,4);
  }
  for(let i=0;i<8;i++){let xx=x+(i%2?1:-1)*5.5,zz=z-26+Math.floor(i/2)*8;if(site.theme!=='oasis')lanternPost(xx,zz,{type:'wood'});}
 }
 // Vegetation: branch joints + irregular overlapping tapered needle foliage as min-cost instanced meshes.
 let treePositions=[],rocks=[],grasses=[];for(let q of zones){for(let j=0;j<100;j++){let a=rnd(0,TAU),r=rnd(19,59),x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r,y=height(x,z),slope=Math.abs(height(x+1,z)-y)+Math.abs(height(x,z+1)-y);if(y>2&&y<36&&slope<1.5&&!zones.some(t=>Math.hypot(t.x-x,t.z-z)<17)&&!obstacles.some(t=>Math.hypot(t.x-x,t.z-z)<t.r+2)&&!travelNodes.some(t=>Math.hypot(x-t.x,z-t.z)<8)){let b=biome(x,z);if(b!=='ice'&&b!=='desert'&&j%2===0)treePositions.push({x,y,z,s:rnd(.70,1.8),b});else rocks.push({x,y,z,s:rnd(.45,2.8),b});}if(j%3===0&&y>2&&slope<1.4)grasses.push({x,y,z});}}
 let nt=treePositions.length,treeTrunk=new T.InstancedMesh(new T.CylinderGeometry(.11,.23,3.4,9),wood,nt),canopy=new T.InstancedMesh(new T.IcosahedronGeometry(1,2),mat(0x657960,.9),nt*6),branches=new T.InstancedMesh(new T.CylinderGeometry(.05,.11,1.5,7),wood,nt*4),dummy=new T.Object3D();scene.add(treeTrunk,branches,canopy);treeTrunk.castShadow=branches.castShadow=canopy.castShadow=quality==='high';treeTrunk.receiveShadow=canopy.receiveShadow=true;
 function ins(m,i,x,y,z,sx,sy,sz,rx,ry,rz,c){dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx||0,ry||0,rz||0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);if(c)m.setColorAt(i,c)}
 treePositions.forEach(({x,y,z,s,b},i)=>{let a=rnd(0,TAU);ins(treeTrunk,i,x,y+1.64*s,z,s,s,s,.035,a,-.055);obstacles.push({x,z,r:.22*s,cameraR:2.12*s,isTree:true,cameraMinY:y+1.40*s,cameraMaxY:y+4.75*s});for(let j=0;j<4;j++){let r=a+j*2.39;ins(branches,i*4+j,x+Math.sin(r)*.52*s,y+(1.7+j*.29)*s,z+Math.cos(r)*.52*s,.9*s,s,.9*s,Math.sin(r)*.77,r,Math.cos(r)*.72);}for(let j=0;j<6;j++){let r=a+j*2.39,h=2.05+j*.38,radius=(1.30-j*.13)*s,off=(.83-j*.11)*s;let c=new T.Color().setHSL(.24+rnd(0,.07),b==='forest'?.46:.31,rnd(.23,.39));ins(canopy,i*6+j,x+Math.sin(r)*off,y+h*s,z+Math.cos(r)*off,radius,.49*s+radius*.13,radius*.85,rnd(-.18,.18),r,rnd(-.2,.2),c)}})
 // Camera-safe foliage: a tree that obscures the character or fills the lens
 // temporarily hides only its rendered instances, without moving its collision.
 // Cache true transforms once; restore automatically as the view turns.
 const savedCanopies=Array.from({length:nt*6},(_,i)=>{let m=new T.Matrix4();canopy.getMatrixAt(i,m);return m;});
 const savedBranches=Array.from({length:nt*4},(_,i)=>{let m=new T.Matrix4();branches.getMatrixAt(i,m);return m;});
 const savedTrunks=Array.from({length:nt},(_,i)=>{let m=new T.Matrix4();treeTrunk.getMatrixAt(i,m);return m;});
 const treeHide=new Set(),trunkHide=new Set(),zero=new T.Matrix4().makeScale(0,0,0);
 // Software compatibility renderer also skips hidden instances rather than rasterizing degenerate triangles.
 canopy.userData.hiddenInstances=new Set();branches.userData.hiddenInstances=new Set();treeTrunk.userData.hiddenInstances=new Set();
 function cameraOcclusion(camera,player){
  if(!camera||!player)return;
  const tx=player.x,ty=player.y+1.25,tz=player.z,dx=camera.x-tx,dy=camera.y-ty,dz=camera.z-tz,L=dx*dx+dy*dy+dz*dz||1;
  const next=new Set(),nextTrunks=new Set(),range=Math.sqrt(dx*dx+dz*dz)+5;
  const hit=(x,y,z,rx,ry,rz)=>{
   let x0=(tx-x)/rx,y0=(ty-y)/ry,z0=(tz-z)/rz,vx=dx/rx,vy=dy/ry,vz=dz/rz,vv=vx*vx+vy*vy+vz*vz||1;
   let t=C(-(x0*vx+y0*vy+z0*vz)/vv,0,1),xx=x0+t*vx,yy=y0+t*vy,zz=z0+t*vz;
   return xx*xx+yy*yy+zz*zz<1;
  };
  for(let i=0;i<nt;i++){
   let {x,y,z,s}=treePositions[i];if(Math.hypot(x-tx,z-tz)>range)continue;
   if(hit(x,y+3.05*s,z,2.55*s,2.05*s,2.55*s)||Math.hypot(camera.x-x,camera.z-z)<2.45*s&&camera.y>y+1.05*s&&camera.y<y+5.05*s)next.add(i);
   if(hit(x,y+1.55*s,z,.38*s,1.8*s,.38*s))nextTrunks.add(i);
  }
  let dirty=false;for(let i of treeHide)if(!next.has(i)){
   treeHide.delete(i);for(let j=0;j<6;j++){canopy.setMatrixAt(i*6+j,savedCanopies[i*6+j]);canopy.userData.hiddenInstances.delete(i*6+j)}
   for(let j=0;j<4;j++){branches.setMatrixAt(i*4+j,savedBranches[i*4+j]);branches.userData.hiddenInstances.delete(i*4+j)}dirty=true;
  }
  for(let i of next)if(!treeHide.has(i)){
   treeHide.add(i);for(let j=0;j<6;j++){canopy.setMatrixAt(i*6+j,zero);canopy.userData.hiddenInstances.add(i*6+j)}
   for(let j=0;j<4;j++){branches.setMatrixAt(i*4+j,zero);branches.userData.hiddenInstances.add(i*4+j)}dirty=true;
  }
  if(dirty){canopy.instanceMatrix.needsUpdate=true;branches.instanceMatrix.needsUpdate=true;}
  let dirtyT=false;for(let i of trunkHide)if(!nextTrunks.has(i)){treeTrunk.setMatrixAt(i,savedTrunks[i]);treeTrunk.userData.hiddenInstances.delete(i);trunkHide.delete(i);dirtyT=true}
  for(let i of nextTrunks)if(!trunkHide.has(i)){treeTrunk.setMatrixAt(i,zero);treeTrunk.userData.hiddenInstances.add(i);trunkHide.add(i);dirtyT=true}
  if(dirtyT)treeTrunk.instanceMatrix.needsUpdate=true;
  return {hiddenCanopyTrees:treeHide.size,hiddenTrunks:trunkHide.size};
 }
 let rm=new T.InstancedMesh(gRock,mat(0x808b86,.9),rocks.length);scene.add(rm);rm.castShadow=quality==='high';rocks.forEach(({x,y,z,s,b},i)=>ins(rm,i,x,y-s*.17,z,s*rnd(.7,1.3),s*rnd(.55,.85),s,rnd(-.4,.4),rnd(0,TAU),rnd(-.4,.4),new T.Color().setHSL(b==='ice'?.53:.19,b==='ice'?.14:.10,rnd(.28,.49))));
 // Bamboo stands and mountain shrubs around the first two regions.
 for(let q of zones.slice(0,3)){for(let j=0;j<30;j++){let a=rnd(0,TAU),r=rnd(20,36),x=q.x+Math.cos(a)*r,z=q.z+Math.sin(a)*r,y=height(x,z);if(y<2||obstacles.some(ob=>Math.hypot(ob.x-x,ob.z-z)<ob.r+1)||travelNodes.some(t=>Math.hypot(t.x-x,t.z-z)<8))continue;let g=modelAt(x,z,y);let H=rnd(2.6,4.3);cyl(g,mat(0x627e44,.85),0,H*.5,0,.038,.061,H,7);for(let k=1;k<=6;k++){let yy=H*k/7;cyl(g,mat(0x8ea861,.86),0,yy,0,.061,.061,.033,7);if(k>2){let a=k*2.4;let leaf=mesh(gSphere,mat(0x627b40,.72),g,Math.cos(a)*.25,yy+.12,Math.sin(a)*.25,.11,.018,.46);leaf.rotation.set(.28,a,.25);}}}}
 // Decorative reeds and grass clumps around accessible ground.
 let gp=new T.BufferGeometry();gp.setAttribute('position',new T.Float32BufferAttribute([-.09,0,0,.08,0,0,.02,.36,0,0,0,-.10,0,0,.09,.02,.34,.02],3));gp.computeVertexNormals();let gm=new T.InstancedMesh(gp,new T.MeshStandardMaterial({color:0x77915d,side:T.DoubleSide,roughness:1}),grasses.length*10);scene.add(gm);grasses.forEach((v,i)=>{for(let j=0;j<10;j++){let x=v.x+rnd(-2,2),z=v.z+rnd(-2,2),h=height(x,z),s=rnd(.65,2.0);ins(gm,i*10+j,x,h+.02,z,s,s,s,0,rnd(0,TAU),0,new T.Color().setHSL(.25,.38,rnd(.33,.55)))}})
 if(renderer?.isWebGLRenderer){batchArchitecture(root,[...beacons.map(b=>b.gem),...arrays.flatMap(a=>{let out=[];a.object.traverse(o=>out.push(o));return out})]);}
 const detailRoot=new T.Group();detailRoot.name='V20 精细大世界';scene.add(detailRoot);const detail=addWorldDetail(detailRoot,zones,height,obstacles,quality,!!renderer?.isSoftware,travelNodes);
 let glowTex=new T.Texture();if(globalThis.document?.createElement){let can=document.createElement('canvas');can.width=can.height=64;let c=can.getContext('2d'),g=c.createRadialGradient(32,32,1,32,32,32);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.2,'rgba(255,255,255,.66)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64);glowTex=new T.CanvasTexture(can)}
 return {ground,obstacles,glowTex,beacons,travelNodes,arrays,desertHubs,terrainStream,detailStats:detail.stats,detail,cameraOcclusion,update(t,level,phase,player){terrainStream.update(player);detail.update(player);for(let a of arrays){a.ring.rotation.y=t*.18;a.gem.rotation.y=t*.55;a.gem.position.y=3.0+Math.sin(t*2.1+a.node.index)*.14;}if(player)sky.position.set(player.x,Math.max(0,player.y-5),player.z);if(renderer?.isSoftware&&player){for(let g of localGroups)g.visible=Math.hypot(g.position.x-player.x,g.position.z-player.z)<118;}seaUniform.t.value=t;beacons.forEach((b,i)=>{b.gem.visible=i===level&&phase!=='trial';b.gem.rotation.y=t*.7;b.gem.position.y=1.25+Math.sin(t*2)*.19});if(player){sun.position.set(player.x-32,player.y+55,player.z-39);sun.target.position.set(player.x,player.y,player.z)}}};
}

function batchArchitecture(root,exclude=[]){root.updateMatrixWorld(true);const skip=new Set(exclude),groups=new Map(),prims=new Set(['BoxGeometry','CylinderGeometry','SphereGeometry','IcosahedronGeometry','ConeGeometry']);root.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||skip.has(o)||!prims.has(o.geometry.type)||Array.isArray(o.material)||o.material.transparent)return;let e=o.matrixWorld.elements,cx=Math.floor(e[12]/34)*34,cz=Math.floor(e[14]/34)*34;let key=[o.geometry.type,JSON.stringify(o.geometry.parameters),o.material.uuid,cx,cz,o.castShadow,o.receiveShadow].join('|');let entry=groups.get(key);if(!entry){entry={geo:o.geometry,material:o.material,cx,cz,objects:[]};groups.set(key,entry)}entry.objects.push(o)});const batches=new T.Group();batches.name='static architecture instances';root.add(batches);const inv=new T.Matrix4(),matx=new T.Matrix4();for(let e of groups.values()){if(e.objects.length<3)continue;let b=new T.InstancedMesh(e.geo,e.material,e.objects.length);b.position.set(e.cx,0,e.cz);b.castShadow=e.objects[0].castShadow;b.receiveShadow=e.objects[0].receiveShadow;inv.makeTranslation(-e.cx,0,-e.cz);for(let i=0;i<e.objects.length;i++){let o=e.objects[i];matx.multiplyMatrices(inv,o.matrixWorld);b.setMatrixAt(i,matx)}b.instanceMatrix.needsUpdate=true;b.computeBoundingSphere();batches.add(b);for(let o of e.objects)o.parent.remove(o)}}
