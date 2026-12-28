// World-detail pass for the eight realms and the open sea. Original, gameplay-scale scenery.
// All landmarks/teleports retain their coordinates. Decorative surfaces follow the existing
// authoritative height function; detail props are chunked and culled in the same way as the world.
import * as T from './vendor/three.module.js';
import {WORLD_SCALE,WORLD_METRES,SEA_SCALED_SECTORS} from './world-scale.js';
const TAU=Math.PI*2;
const C=(n,a,b)=>Math.max(a,Math.min(b,n));
const gBox=new T.BoxGeometry(1,1,1),gRock=new T.IcosahedronGeometry(1,0),gRockHi=new T.IcosahedronGeometry(1,1),gTrunk=new T.CylinderGeometry(.64,1,1,7),gTip=new T.ConeGeometry(1,1,7),gLeaf=new T.BufferGeometry();
// Folded leaves, genuinely three-dimensional with a raised center vein.
gLeaf.setAttribute('position',new T.Float32BufferAttribute([0,0,0,-.20,.46,0,0,1,0,0,.48,.10,0,0,0,0,.48,.10,0,1,0,.20,.46,0],3));
gLeaf.setIndex([0,1,3,1,2,3,4,5,7,5,6,7]);gLeaf.computeVertexNormals();
const mat=(c,r=.82,m=0,e=0)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e,emissiveIntensity:e?.55:0});
const stone=mat(0xffffff,.95),rock=mat(0xffffff,.97),wood=mat(0x725043,.9),leaf=mat(0xffffff,.9),ice=mat(0xc3e5ea,.32,.14),gold=mat(0xd6b16d,.43,.51),roof=mat(0x446672,.66,.06),plaster=mat(0xe5d6b7,.92),lantern=mat(0xffc879,.58,0,0xb86f20),dark=mat(0x343e43,.92),crystal=mat(0x91c8d9,.37,.23,0x274957),redwood=mat(0x784337,.8),reeds=mat(0xffffff,.9);
leaf.side=T.DoubleSide;reeds.side=T.DoubleSide;
let seed=216004;
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
const range=(a,b)=>a+(b-a)*rng(),pick=a=>a[Math.floor(rng()*a.length)],col=v=>new T.Color(v);
const d=new T.Object3D(),tmp=new T.Vector3(),up=new T.Vector3(0,1,0);
// Per-zone instance collector; no individual meshes for hundreds of small props.
function bucket(parent,name,x,z){
 const root=new T.Group();root.name=name;root.position.set(x,0,z);parent.add(root);
 let lists=new Map(),verts=[],colors=[],normals=[],quads=0,props=0;
 function add(geo,material,wx,y,wz,sx,sy,sz,rx=0,ry=0,rz=0,tint=null,orient=null){
  let key=geo.uuid+material.uuid,list=lists.get(key);if(!list){list={geo,material,items:[]};lists.set(key,list)}
  d.position.set(wx-x,y,wz-z);d.scale.set(sx,sy,sz);if(orient)d.quaternion.copy(orient);else d.rotation.set(rx,ry,rz);d.updateMatrix();
  list.items.push([d.matrix.clone(),tint==null?null:col(tint)]);props++;
 }
 function link(geo,material,a,b,r,tint=null){
  let av=new T.Vector3(...a),bv=new T.Vector3(...b),v=bv.clone().sub(av);let q=new T.Quaternion().setFromUnitVectors(up,v.clone().normalize()),p=av.add(bv).multiplyScalar(.5);
  add(geo,material,p.x,p.y,p.z,r,v.length(),r,0,0,0,tint,q);
 }
 function tri(a,b,c,tint){let co=col(tint),av=new T.Vector3(a[0],a[1],a[2]),bv=new T.Vector3(...b),cv=new T.Vector3(...c);
  let nn=bv.sub(av).cross(cv.sub(av)).normalize();for(let v of [a,b,c]){verts.push(v[0]-x,v[1],v[2]-z);colors.push(co.r,co.g,co.b);normals.push(nn.x,nn.y,nn.z);}}
 function quad(a,b,c,e,tint){tri(a,b,c,tint);tri(a,c,e,tint);quads++;}
 function end(){
  for(let {geo,material,items} of lists.values()){
   let o=new T.InstancedMesh(geo,material,items.length);o.name='detail:'+name+':'+geo.type;let has=items.some(v=>v[1]);items.forEach(([m,c],i)=>{o.setMatrixAt(i,m);if(has)o.setColorAt(i,c||col(0xffffff))});
   o.instanceMatrix.needsUpdate=true;o.receiveShadow=true;o.castShadow=false;o.computeBoundingSphere();root.add(o);}
  if(verts.length){let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.computeBoundingSphere();
   const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide});let o=new T.Mesh(g,m);o.name=name+'-paving';o.receiveShadow=true;root.add(o);}
  root.userData.worldDetail=true;root.userData.props=props;root.userData.pavingQuads=quads;return root;
 }
 return {root,add,link,quad,end};
}
function safeAt(x,z,r,zone,obstacles,height,slope=1.1){
 if(Math.hypot(x-zone.x,z-zone.z)<11||Math.hypot(x-zone.x,z-zone.z-26)<r+7.2)return false;
 if(Math.abs(x-zone.x)<3&&Math.abs(z-zone.z)<27)return false;
 if(height(x,z)<.6)return false;let y=height(x,z);
 if(Math.abs(height(x+1,z)-y)+Math.abs(height(x,z+1)-y)>slope)return false;
 if(obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+r+.4))return false;
 // four actual harvesting nodes use these offsets; keep their approach clear.
 if([[-10,12],[12,10],[-18,-5],[8,18]].some(([a,b])=>Math.hypot(x-zone.x-a,z-zone.z-b)<r+1.2))return false;
 return true;
}
function pathPaving(b,q,height,palette,high){
 let r=q.type==='wood'?9:7.7,rows=high?21:15,cols=4;
 for(let s of [-1,1])for(let i=0;i<rows;i++)for(let j=0;j<cols;j++){
  let zz=q.z+s*(r+.8+i*.77),xx=q.x+(j-1.5)*.73,w=.70,h=.70;
  if(height(xx,zz)<.4)continue;
  let x0=xx-w/2,x1=xx+w/2,z0=zz-h/2,z1=zz+h/2,f=(x,z)=>[x,height(x,z)+.116,z];
  // Mesh above the previous continuous path, seam width denotes individual stone.
  b.quad(f(x0,z0),f(x0,z1),f(x1,z1),f(x1,z0),pick(palette));
  // bevel-like dark grout boundary left and right
  if(j===0||j===cols-1){let x=xx+(j===0?-.42:.42);b.add(gBox,stone,x,height(x,zz)+.10,zz,.13,.12,.70,0,0,0,palette[0]);}
 }
 // Broken radial paved walkway just outside the ritual platform, inside combat-free radius ≈10.
 for(let i=0;i<32;i++){
  let a=i*TAU/32,radius=r+2.3;if(Math.abs(Math.sin(a))<.25||Math.abs(Math.sin(a-.79))<.12)continue;
  let wx=q.x+Math.sin(a)*radius,wz=q.z+Math.cos(a)*radius,y=height(wx,wz);
  if(y>.4)b.add(gBox,stone,wx,y+.052,wz,.72,.10,.32,0,a,0,pick(palette));
 }
}
function stoneLantern(b,x,z,h,tint=0x8e9382,scale=1){
 const A=(geo,m,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,c=null)=>b.add(geo,m,x,h+y*scale,z,sx*scale,sy*scale,sz*scale,rx,ry,rz,c);
 A(gBox,stone,x,.15,z,.62,.28,.62,0,Math.PI/4,0,tint);A(gTrunk,stone,x,.73,z,.13,.98,.13,0,0,0,tint);
 A(gBox,stone,x,1.26,z,.53,.13,.53,0,0,0,tint);A(gBox,lantern,x,1.47,z,.28,.30,.28);
 for(let i of [-1,1])for(let j of [-1,1])A(gBox,dark,x+i*.18*scale,1.48,z+j*.18*scale,.047,.44,.047);
 A(gTip,roof,x,1.8,z,.43,.27,.43,0,Math.PI/4);
}
function fern(b,x,y,z,s,tint){
 for(let j=0;j<6;j++){let a=j*TAU/6+range(-.24,.24),L=range(.5,.86)*s;
 b.add(gLeaf,leaf,x,y+.02,z,L*.8,L,L*.8,.75,a,.27,tint);
 b.add(gLeaf,leaf,x+Math.sin(a)*L*.18,y+.08*s,z+Math.cos(a)*L*.18,L*.45,L*.72,L*.5,1.02,a,-.22,tint);}
}
function rootedTree(b,x,y,z,size,colors,pine=false){
 let H=size*(pine?4.65:3.8),base=[x,y,z],top=[x+size*.24,y+H,z-size*.13];
 b.link(gTrunk,wood,base,top,.18*size);
 for(let arm=0;arm<5;arm++){
  let a=arm*2.39,at=.35+arm*.105,h=y+H*at,r=(1.4-arm*.13)*size,root=[x+size*.24*at,h,z-size*.13*at],end=[root[0]+Math.sin(a)*r,h+(.72-arm*.06)*size,root[2]+Math.cos(a)*r];
  b.link(gTrunk,wood,root,end,.078*size);
  // A real hierarchy of multiple side branches and increasingly small leaf clusters.
  for(let j=0;j<3;j++){let aa=a+(j-1)*.72,p=[end[0]+Math.sin(aa)*size*.53,end[1]+size*(j===1?.40:.15),end[2]+Math.cos(aa)*size*.53];b.link(gTrunk,wood,end,p,.045*size);
   b.add(gRockHi,leaf,p[0],p[1]+size*.14,p[2],size*(pine?.86:.68),size*(pine?.23:.45),size*.63,0,aa,0,pick(colors));}
 }
 b.add(gRockHi,leaf,top[0],top[1],top[2],size*.66,pine?size*.48:size*.62,size*.65,0,0,0,pick(colors));
}
function crystals(b,x,y,z,s,colors){
 for(let i=0;i<5;i++){let a=i*2.4,k=i===0?1:range(.32,.75),r=s*k;
 b.add(gTip,crystal,x+Math.sin(a)*s*.42,y+r*.66,z+Math.cos(a)*s*.42,r*.22,r*1.38,r*.21,range(-.25,.25),a,range(-.25,.25),pick(colors));}
}
function ruinStone(b,x,y,z,s,tint){
 b.add(gBox,stone,x,y+.13*s,z,1.1*s,.25*s,1.0*s,0,range(-.1,.1),0,tint);
 for(let j=0;j<3;j++){let h=(j+.65)*.34*s;b.add(gRockHi,rock,x+.04*s*j,y+h,z,(.5-j*.045)*s,.29*s,.46*s,range(-.15,.15),range(0,TAU),range(-.2,.2),tint);}
}
function swordStela(b,x,y,z,s){
 b.add(gBox,dark,x,y+.13*s,z,.88*s,.26*s,.86*s,0,Math.PI/4);
 b.add(gBox,stone,x,y+.35*s,z,.56*s,.18*s,.55*s,0,Math.PI/4,0,0x92938b);
 b.add(gBox,gold,x,y+.57*s,z,.65*s,.11*s,.18*s,0,.1);
 b.add(gBox,ice,x,y+1.23*s,z,.16*s,1.28*s,.085*s,0,.1,-.08);
 b.add(gTip,ice,x-.05*s,y+1.96*s,z,.12*s,.34*s,.08*s,0,.1,-.08);
 b.add(gBox,gold,x,y+.38*s,z,.12*s,.38*s,.10*s,0,.1);
}
function harborPier(b,x,z,a,s,height){
 let H=.36;
 for(let j=0;j<12;j++){
  let jz=z+Math.cos(a)*(j-5.5)*.5*s,jx=x+Math.sin(a)*(j-5.5)*.5*s;
  if(height(jx,jz)>H+.05)continue;
  b.add(gBox,wood,jx,H,jz,2.1*s,.15,.47*s,0,a);
  for(let side of [-1,1]){let xx=jx+Math.cos(a)*side*.98*s,zz=jz-Math.sin(a)*side*.98*s;if(j%3===0)b.add(gTrunk,wood,xx,-.45,zz,.10,1.9,.10);if(j>1)b.add(gBox,wood,xx,H+.63,zz,.07,.075,.49*s,0,a);}
 }
}
function skiff(b,x,z,a,s){
 // Hull planks and raised bow with true individually modeled seats and mast.
 for(let j=0;j<10;j++){let zz=(j-4.5)*.43*s,w=(.66+.58*Math.sin((j+.5)/10*Math.PI))*s,wx=x+Math.sin(a)*zz,wz=z+Math.cos(a)*zz;
  b.add(gBox,wood,wx,.19+s*.03,wz,w,.16*s,.43*s,0,a);
  for(let side of [-1,1]){let ox=Math.cos(a)*side*w*.46,oz=-Math.sin(a)*side*w*.46;b.add(gBox,redwood,wx+ox,.40+Math.abs(j-4.5)*.025*s,wz+oz,.14*s,.35*s,.46*s,0,a,side*.24);}
  if(j===3||j===6)b.add(gBox,wood,wx,.43,wz,w*.90,.10,.18,0,a);
 }
 b.add(gTrunk,wood,x,1.50*s,z,.065*s,2.65*s,.065*s);
 const pp=[[-.04,2.5],[-.04,.62],[1.2,.80],[.93,2.25]].map(([xx,yy])=>[x+Math.cos(a)*xx*s,yy*s,z-Math.sin(a)*xx*s]);
 b.quad(pp[0],pp[1],pp[2],pp[3],0xd8d4b9);
}
function reef(b,x,z,s){
 b.add(gRockHi,rock,x,.09,z,s*.78,s*.42,s,range(-.2,.2),range(0,TAU),range(-.2,.2),0x74817a);
 for(let j=0;j<4;j++){let a=j*2.39;b.add(gRock,rock,x+Math.sin(a)*s*.73,.02,z+Math.cos(a)*s*.73,s*.28,s*.21,s*.30,range(-.4,.4),a,0,0x677875);}
}
const layouts={
 wood:{palette:[0x9d9b80,0xaca992,0x8e927f,0xb9b5a1],trees:[0xa38043,0xc2a35d,0x917243,0x8c9b57],ground:[0x87974c,0xa0aa60,0x54783f],feature:'秋枫古道'},
 sword:{palette:[0x8d918e,0xa5aaa6,0x777e7d,0xb3bcb3],trees:[0x405d50,0x6f8765,0x859e73],ground:[0x718e54,0x597749,0x908d55],feature:'剑冢石阵'},
 ruin:{palette:[0x706b60,0x867064,0x8c8274,0x5d6560],trees:[0x785450,0x844b42,0x667759],ground:[0xa18542,0x79914e,0x8e5849],feature:'墨蛟遗迹'},
 sea:{palette:[0x9d9f8e,0xb6baac,0x83988f,0xc0c3ad],trees:[0x628a69,0x7f9b66,0x4d775a],ground:[0x72955f,0x77aca1,0x97b591],feature:'虚天海港'},
 ice:{palette:[0xa4c8d3,0xc6dde2,0x91b7ca,0xd9e9e8],trees:[],ground:[0x9db4b8,0xc0ced0,0x8fc6d0],feature:'小极宫冰晶'},
 gold:{palette:[0xc0af86,0xaf9b6d,0xd1bd8a,0xb8ac92],trees:[0xac8d4e,0xc3ae64,0x7b9062],ground:[0x7d9560,0xa4ad70,0x8f8f57],feature:'昆吾山金阶'},
 forest:{palette:[0x787e6b,0x8b987c,0x667e68,0x9b9b7d],trees:[0x386f4f,0x4f8459,0x78a268,0x689758],ground:[0x3c814e,0x679b51,0x8ba95a],feature:'蛮荒密林'},
 heaven:{palette:[0xbbad8b,0xd8c69a,0xb3ae9c,0xd3d7bb],trees:[0xd1b876,0x96bc87,0xb9a66b],ground:[0x91ba81,0xc1c18a,0x76a28c],feature:'五龙飞升台'}
};
export function addWorldDetail(parent,zones,height,obstacles,quality,software,travelNodes=[]){
 seed=216004;const high=quality==='high',chunks=[],stats={regions:{},outerSea:{},coastSegments:0,props:0,quads:0};
 for(let q of zones){
  const def=layouts[q.type],b=bucket(parent,def.feature,q.x,q.z);pathPaving(b,q,height,def.palette,high);
  // Geometry-rich decor at the outskirts. Preserve main paths, trial ring and harvest nodes.
  let used=[],actual=0,tries=high?300:220,target=high?32:23;
  for(let i=0;i<tries&&actual<target;i++){
   let a=range(0,TAU),r=range(13.5,30.5),x=q.x+Math.sin(a)*r,z=q.z+Math.cos(a)*r,rad=2.25;
   if(!safeAt(x,z,rad,q,obstacles,height,1.6)||used.some(o=>Math.hypot(x-o.x,z-o.z)<3.4))continue;
   let y=height(x,z),s=range(.55,1.1),c=pick(def.palette);used.push({x,z});actual++;
   if(q.type==='ice'){if(actual%3!==0)crystals(b,x,y,z,s*range(1.1,1.8),[0xb8dde4,0x76aec9,0xe1f1ec]);else ruinStone(b,x,y,z,s,0xb0c7c9);continue;}
   if(actual%7===0){stoneLantern(b,x,z,y,c,s*.83);continue;}
   if(q.type==='sword'&&actual%2===0){swordStela(b,x,y,z,s);continue;}
   if(q.type==='ruin'&&actual%2===0){ruinStone(b,x,y,z,s,c);for(let j=0;j<3;j++)b.add(gRock,rock,x+range(-1.6,1.6),y+.18,z+range(-1.6,1.6),.45,.28,.35,0,range(0,TAU),0,c);continue;}
   if(q.type==='heaven'&&actual%3===0){stoneLantern(b,x,z,y,0xcec8a8,s);crystals(b,x+.7*s,y,z-.5*s,s*.8,[0xe7dbaa,0xb6ede0]);continue;}
   if(actual%4===0||q.type==='forest'&&actual%2===0){rootedTree(b,x,y,z,s*1.22,def.trees,q.type==='sword'||q.type==='sea');continue;}
   if(actual%2===0){b.add(gRockHi,rock,x,y+.12*s,z,s*.66,s*.38,s*.85,range(-.4,.4),range(0,TAU),range(-.3,.3),c);}
   for(let j=0;j<(high?3:2);j++){let xx=x+range(-.7,.7),zz=z+range(-.7,.7);fern(b,xx,height(xx,zz),zz,s*.63,pick(def.ground));}
  }
  // Region-specific low-cost landmark detail: perimeter fence/posts and plank docks.
  let edges=high?20:14;
  for(let side of [-1,1])for(let i=0;i<edges;i++){
   let zz=q.z+(i-edges/2)*1.08,xx=q.x+side*(q.type==='forest'?16.0:14.7);
   if(!safeAt(xx,zz,.45,q,obstacles,height,.8))continue;
   let h=height(xx,zz),tint=pick(def.palette);
   if(q.type==='ice'){
    b.add(gBox,stone,xx,h+.25,zz,.36,.46,.37,0,0,0,tint);b.add(gTip,crystal,xx,h+.64,zz,.21,.44,.21,0,0,0,0xa7d4e3);
   }else if(q.type==='ruin'){
    if(i%3===0)ruinStone(b,xx,h,zz,.70,tint);
   }else{
    b.add(gBox,stone,xx,h+.16,zz,.40,.32,.40,0,0,0,tint);
    b.add(gTrunk,q.type==='forest'?wood:stone,xx,h+.65,zz,.105,.84,.105,0,0,0,q.type==='forest'?null:tint);
    b.add(gBox,q.type==='forest'?wood:stone,xx,h+1.09,zz,.34,.16,.34,0,Math.PI/4,0,q.type==='forest'?null:tint);
    if(i+1<edges&&safeAt(xx,zz+1.08,.4,q,obstacles,height,.8)){let next=height(xx,zz+1.08);b.link(gBox,q.type==='forest'?wood:stone,[xx,h+.64,zz],[xx,next+.64,zz+1.08],.105,q.type==='forest'?null:tint);}
   }
  }
  const root=b.end();chunks.push({root,x:q.x,z:q.z,range:software?58:115});stats.regions[q.name]={theme:def.feature,props:root.userData.props,pavingQuads:root.userData.pavingQuads};stats.props+=root.userData.props;stats.quads+=root.userData.pavingQuads;
 }
 // Trace the actual shoreline at the same water height used by world.js. A coarse grid
 // locates coast segments, then bisection places foam strips on the wet side of the coast.
 const step=6,n=28,coast=new Map();
 function cross(a,b,ha,hb){if((ha>.10)===(hb>.10))return null;
  let [ax,az]=a,[bx,bz]=b;for(let i=0;i<7;i++){let mx=(ax+bx)/2,mz=(az+bz)/2,hm=height(mx,mz);if((hm>.10)===(ha>.10)){ax=mx;az=mz;ha=hm}else{bx=mx;bz=mz;hb=hm;}}
  return [(ax+bx)/2,(az+bz)/2];
 }
 // Detailed shore strips are generated only around local authored islands, not
 // the entire 84 km atlas. Streamed terrain still renders beaches/water elsewhere.
 for(let c of [...zones,...SEA_SCALED_SECTORS]){
 const startX=Math.floor(c.x/step)*step-n*step/2,startZ=Math.floor(c.z/step)*step-n*step/2,vals=new Float32Array((n+1)*(n+1));
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++)vals[j*(n+1)+i]=height(startX+i*step,startZ+j*step);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){
  let p=j*(n+1)+i,x=startX+i*step,z=startZ+j*step,hs=[vals[p],vals[p+1],vals[p+n+2],vals[p+n+1]],ps=[[x,z],[x+step,z],[x+step,z+step],[x,z+step]];
  if(hs.every(v=>v>.10)||hs.every(v=>v<=.10))continue;
  let pts=[];for(let k=0;k<4;k++){let c=cross(ps[k],ps[(k+1)%4],hs[k],hs[(k+1)%4]);if(c)pts.push(c)}
  for(let k=0;k+1<pts.length;k+=2){
   let [ax,az]=pts[k],[bx,bz]=pts[k+1],dx=bx-ax,dz=bz-az,L=Math.hypot(dx,dz);if(L<.1)continue;
   let mx=(ax+bx)/2,mz=(az+bz)/2,nx=-dz/L,nz=dx/L;if(height(mx+nx*.9,mz+nz*.9)>.1){nx=-nx;nz=-nz;}
   let cx=Math.floor(mx/42)*42+21,cz=Math.floor(mz/42)*42+21,key=cx+','+cz,b=coast.get(key);if(!b){b=bucket(parent,'海岸潮汐',cx,cz);coast.set(key,b);}
   // Wet-sand and foamy edges slightly above animated water. Two bands, no collider.
   let a=[ax+nx*.15,.09,az+nz*.15],c=[bx+nx*.15,.09,bz+nz*.15],d=[bx+nx*.82,.09,bz+nz*.82],e=[ax+nx*.82,.09,az+nz*.82];
   b.quad(a,c,d,e,0x8ec8c1);
   if(stats.coastSegments%2===0)b.quad([ax+nx*.80,.095,az+nz*.80],[bx+nx*.80,.095,bz+nz*.80],[bx+nx*1.04,.095,bz+nz*1.04],[ax+nx*1.04,.095,az+nz*1.04],0xcbe4dc);
   // occasional shoreline boulder, restrained so boats and passage remain clear
   if(!software&&stats.coastSegments%16===0&&height(mx+nx*.48,mz+nz*.48)<.18)reef(b,mx+nx*.5,mz+nz*.5,range(.43,.85));
   stats.coastSegments++;
  }
 }
 }
 for(let b of coast.values()){let root=b.end();chunks.push({root,x:root.position.x,z:root.position.z,range:software?90:160});stats.quads+=root.userData.pavingQuads;stats.props+=root.userData.props;}
 // Outer sea, islands and harbor scatter independent from encounter locations. All props are
 // decorative, low in the water and placed away from the official starting/fight coordinates.
 const maritime=[{x:zones[3].x,z:zones[3].z,type:'虚天殿海港'},{x:zones[7].x,z:zones[7].z,type:'五龙海港'},...SEA_SCALED_SECTORS.map(s=>({...s,type:s.name}))];
 for(let m of maritime){
  let b=bucket(parent,m.type,m.x,m.z),n=0;
  for(let i=0;i<240&&n<(high?13:8);i++){
   let a=range(0,TAU),rr=range(22,m.x===-132*WORLD_SCALE||m.x===-319*WORLD_SCALE?66:44),x=C(m.x+Math.cos(a)*rr,-WORLD_METRES+3,WORLD_METRES-3),z=C(m.z+Math.sin(a)*rr,-WORLD_METRES+3,WORLD_METRES-3);
   if(height(x,z)>-.25||height(x,z)<-12||(x<-227*WORLD_SCALE&&z<-28*WORLD_SCALE&&z>-288*WORLD_SCALE&&Math.hypot(x-m.x,z-m.z)<13))continue;
   if(n===0&&m.x>-227*WORLD_SCALE)skiff(b,x,z,range(0,TAU),.95);
   else if(n===1&&m.x>-227*WORLD_SCALE)harborPier(b,x,z,a,.9,height);
   else reef(b,x,z,range(.7,1.6));
   n++;
  }
  let root=b.end();chunks.push({root,x:m.x,z:m.z,range:software?82:140});stats.outerSea[m.type]={props:root.userData.props,pavingQuads:root.userData.pavingQuads};stats.props+=root.userData.props;stats.quads+=root.userData.pavingQuads;
 }
 // Frustum culling handles individual batches on GPU; distance culling also prevents the
 // software renderer from inspecting every matrix and triangle across the complete atlas.
 function update(player){if(!player)return;for(let c of chunks)c.root.visible=Math.hypot(c.x-player.x,c.z-player.z)<c.range;}
 return {chunks,stats,update};
}
