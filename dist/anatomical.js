// High-detail independent facial topology and UV materials from CC0 MakeHuman.
// Meshes are pre-fitted to each of the twelve character proportions.
import * as T from './vendor/three.module.js';
import {HEADS} from './art/characters/mesh-data.js';
const textures=new Map(), geometries=new Map(), materials=new Map();
const registry=new Set();
let pending=0;
export function onCharacterTexturesReady(fn){if(!pending){fn();return ()=>{}}registry.add(fn);return ()=>registry.delete(fn)}
function loadTexture(name){
 if(textures.has(name))return textures.get(name);
 if(!globalThis.document?.createElementNS)return null;
 pending++;const finish=()=>{pending--;if(!pending){for(const fn of registry){try{fn()}catch{}}registry.clear()}};
 const t=new T.TextureLoader().load('./art/characters/'+name,finish,undefined,finish);
 t.colorSpace=name.endsWith('.png')?T.NoColorSpace:T.SRGBColorSpace;t.anisotropy=8;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;textures.set(name,t);return t
}
if(globalThis.document?.createElementNS)for(const file of ['skin-m.webp','skin-f.webp','skin-old.webp','skin-normal.png','skin-roughness.png','iris.webp','iris-disc.webp','brow-m.webp','brow-f.webp','lash.webp','long01.webp','ponytail01.webp','long01-silver.webp','ponytail01-silver.webp'])loadTexture(file);
const decode=(encoded,Type)=>new Type(Uint8Array.from(atob(encoded),s=>s.charCodeAt(0)).buffer);
function geometry(id,part){
 const key=id+':'+part;if(geometries.has(key))return geometries.get(key);
 const [p,n,u,i]=HEADS[id].parts[part],pos=decode(p,Int16Array),norm=decode(n,Int8Array),uv=decode(u,Uint16Array),index=decode(i,Uint16Array);
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.BufferAttribute(Float32Array.from(pos,x=>x/10000),3));
 g.setAttribute('normal',new T.BufferAttribute(Float32Array.from(norm,x=>x/127),3));
 g.setAttribute('uv',new T.BufferAttribute(Float32Array.from(uv,x=>x/65535),2));
 g.setIndex(new T.BufferAttribute(index,1));g.computeBoundingSphere();g.userData={anatomical:true,id,part};geometries.set(key,g);return g;
}
const FACE={
 han:0xf7f5fa,nan:0xfff9ff,li:0xe8dace,hong:0xfff6f6,zi:0xfff6ff,yuan:0xe9e3f4,yin:0xf4f2ff,xin:0xf5e6d9,hanY:0xffefdf,lei:0xe4cdbc,man:0xcfae94,wang:0xf2d5d4,song:0xfff6fa
};
const HAIR={han:0xb1b4c1,nan:0xb7b4ba,li:0xa7a09a,hong:0xc1a5a0,zi:0xb9abc8,yuan:0xa9abbb,yin:0xdde3ed,xin:0xc9b8ad,hanY:0xbfb4ab,lei:0xc7cbd1,man:0xb9a6a0,wang:0x9e9aa9,song:0xbcb2b0};
function material(id,part){
 const key=id+':'+part;if(materials.has(key))return materials.get(key);
 let female=HEADS[id].female,skin=part==='skin'||part.startsWith('hand'),isHair=part==='hair';
 let color=skin?FACE[id]:part==='eyes'?0xfff5de:isHair?HAIR[id]:id==='lei'||id==='li'||id==='yin'?0x85817e:0x33272b;
 let file=skin?(id==='li'||id==='lei'?'skin-old.webp':'skin-'+(female?'f':'m')+'.webp'):part==='eyes'?'iris.webp':isHair?HEADS[id].hairStyle+(['yin','lei','li'].includes(id)?'-silver':'')+'.webp':part==='brows'?'brow-'+(female?'f':'m')+'.webp':'lash.webp';
 // Cutout cards retain their actual shaped alpha; no transparent surface over the eyes.
 let cutout=!skin&&part!=='eyes',m=new T.MeshPhysicalMaterial({color,map:loadTexture(file),roughness:skin?.59:part==='eyes'?.23:isHair?.56:.69,metalness:0,
  emissive:part==='eyes'?0x393939:0x000000,emissiveIntensity:part==='eyes'?.14:0,clearcoat:skin?.18:part==='eyes'?.55:isHair?.15:0,clearcoatRoughness:.48,side:cutout?T.DoubleSide:T.FrontSide,alphaTest:cutout?.43:0,
  anisotropy:isHair?.55:0,anisotropyRotation:Math.PI/2});
 if(skin){m.normalMap=loadTexture('skin-normal.png');m.normalScale.set(.37,.37);m.roughnessMap=loadTexture('skin-roughness.png');}m.userData.surface=skin?'skin':part==='eyes'?'eye':isHair?'hair':'detail';materials.set(key,m);return m
}
function anatomicalMesh(id,part){
 const m=new T.Mesh(geometry(id,part),material(id,part));m.name='anatomical-'+id+'-'+part;m.castShadow=part==='skin'||part.startsWith('hand');m.receiveShadow=true;return m;
}
export function addAnatomicalHead(parent,id){
 id=HEADS[id]?id:'han';let g=new T.Group();g.name='真人拓扑 · 面部/眼球/发丝';
 for(let part of ['skin','eyes','brows','lashes','hair'])g.add(anatomicalMesh(id,part));
 // Fitted eyeballs have a transparent corneal patch in the CC0 UV layout.
 // Place an independent curved iris and pupil against the exact globe coordinates.
 const eyePos=geometry(id,'eyes').attributes.position;
 for(const side of [-1,1]){
  let lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=0;i<eyePos.count;i++){let x=eyePos.getX(i);if(x*side<0)continue;for(let k=0;k<3;k++){let a=k===0?x:k===1?eyePos.getY(i):eyePos.getZ(i);lo[k]=Math.min(lo[k],a);hi[k]=Math.max(hi[k],a)}}
  const cx=(hi[0]+lo[0])*.5,cy=(hi[1]+lo[1])*.5+.001,cz=lo[2]-.0011;
  const radius=Math.min(.0102,(hi[0]-lo[0])*.27,(hi[1]-lo[1])*.25),vtx=[],uv=[],ix=[],N=40,R=5;
  for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){
   let t=j/R,a=i/N*Math.PI*2,x=Math.cos(a)*radius*t,y=Math.sin(a)*radius*t;
   vtx.push(x,y,.0024*t*t);uv.push(.5+x/(radius*2),.5+y/(radius*2));
   if(j&&i){let q=j*(N+1)+i;ix.push(q-N-2,q-1,q-N-1,q-N-1,q-1,q)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vtx,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeVertexNormals();
  const iris=new T.Mesh(geo,new T.MeshPhysicalMaterial({color:0xffffff,map:loadTexture('iris-disc.webp'),roughness:.25,metalness:0,clearcoat:.7,clearcoatRoughness:.18,side:T.DoubleSide,emissive:0x32201c,emissiveIntensity:.05}));
  iris.name='真实弧面虹膜';iris.position.set(cx,cy,cz);g.add(iris);
  const sparkle=new T.Mesh(new T.SphereGeometry(.0014,10,8),new T.MeshBasicMaterial({color:0xf4f6ff}));sparkle.position.set(cx-.0024,cy+.0033,cz-.0003);g.add(sparkle);
 }

 parent.add(g);return g
}
export function addAnatomicalHand(parent,id,side){id=HEADS[id]?id:'han';let m=anatomicalMesh(id,side===-1?'handL':'handR');parent.add(m);return m}
export function anatomicalStats(id){return Object.fromEntries(Object.entries(HEADS[id].parts).map(([k,v])=>[k,v[4]]))}
