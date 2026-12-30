// Shapes exported from original Blender models (the same objects used for the inventory artwork).
import * as T from './vendor/three.module.js';
import {ITEM_MESHES} from './art/items/mesh-data.js';
const prototypes=new Map();
function decode(s,C){return new C(Uint8Array.from(atob(s),x=>x.charCodeAt(0)).buffer)}
const names={herbs:'灵草',ore:'灵矿',pills:'回元丹',geng:'庚精',palm:'掌天瓶',core1:'一级妖丹',core3:'三级妖丹',core4:'四级妖丹',core11:'化神妖丹',core13:'炼虚妖丹',core15:'合体妖丹',core17:'大乘妖丹',core6:'六级妖丹',core7:'七级妖丹',core8:'八级妖丹',core9:'九级妖丹',core10:'十级妖丹'};
export const ITEM_IDS=Object.keys(names);
export function itemName(id){return names[id]||(/^core\d+$/.test(id)?(Number(id.slice(4))>10?({11:'化神',13:'炼虚',15:'合体',17:'大乘'}[Number(id.slice(4))]||'高阶'):id.slice(4)+'级')+'妖丹':'法宝')}
const coreAlias=id=>/^core\d+$/.test(id)?'core'+Math.max(6,Math.min(10,Number(id.slice(4)))):id;
export function makeItemModel(id,{ground=false,scale=1}={}){
 let base=prototypes.get(id);
 if(!base){base=new T.Group();for(const [props,p,n,i,big,count] of ITEM_MESHES[coreAlias(id)]||ITEM_MESHES.ore){
  const [r,g,b,m,rough,em]=props,col=(r<<16)|(g<<8)|b;
  let geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(Float32Array.from(decode(p,Int16Array),a=>a/10000),3));
  geo.setAttribute('normal',new T.BufferAttribute(Float32Array.from(decode(n,Int8Array),a=>a/127),3));
  geo.setIndex(new T.BufferAttribute(decode(i,big?Uint32Array:Uint16Array),1));geo.computeBoundingSphere();
  let mat=new T.MeshPhysicalMaterial({color:col,metalness:m,roughness:rough,emissive:col,emissiveIntensity:em,clearcoat:m>.3?.35:.12,clearcoatRoughness:.27,side:T.DoubleSide});
  const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true;base.add(mesh);
 }base.name='Blender · '+itemName(id);prototypes.set(id,base)}
 const g=base.clone(true);if(ground){const b=new T.Box3().setFromObject(g);for(let o of g.children)o.position.y-=b.min.y}g.scale.setScalar(scale);return g
}
export function itemTriangleCount(id){return (ITEM_MESHES[coreAlias(id)]||[]).reduce((a,m)=>a+m[5],0)}
// A smaller render mesh for repeated herbs; exact high-detail Blender herb is used in the inventory viewer.
let herbLOD=null;
export function makeWorldItem(id){
 if(id!=='herbs')return makeItemModel(id,{ground:true,scale:.56});
 if(!herbLOD){
  herbLOD=new T.Group();const leaf=new T.MeshPhysicalMaterial({color:0x62ad37,roughness:.46,metalness:.03,side:T.DoubleSide,clearcoat:.28}),vein=new T.MeshStandardMaterial({color:0xa5cc50,roughness:.5}),gold=new T.MeshPhysicalMaterial({color:0xe8b046,roughness:.37,metalness:.15}),center=new T.MeshStandardMaterial({color:0xc06e26});
  for(let k=0;k<7;k++){
   let a=k/7*Math.PI*2,dx=Math.cos(a),dz=Math.sin(a),height=.62+(k%3)*.045;
   let stem=new T.CatmullRomCurve3([new T.Vector3(0,0,0),new T.Vector3(dx*.045,height*.45,dz*.045),new T.Vector3(dx*.16,height,dz*.16)]);
   herbLOD.add(new T.Mesh(new T.TubeGeometry(stem,9,.013,5,false),vein));
   for(let j=0;j<3;j++){
    let t=.26+j*.23,p=stem.getPoint(t),ang=a+j*.86,fx=Math.cos(ang),fz=Math.sin(ang),L=.22-j*.035,v=[],idx=[];
    for(let i=0;i<=9;i++){let q=i/9,w=Math.sin(q*Math.PI)*L*.29;for(let side of [-1,0,1])v.push(p.x+fx*L*q-fz*w*side,p.y+.15*q+(1-side*side)*w*.26,p.z+fz*L*q+fx*w*side);if(i)for(let n=0;n<2;n++){let b=(i-1)*3+n;idx.push(b,b+3,b+1,b+1,b+3,b+4)}}
    let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();herbLOD.add(new T.Mesh(geo,leaf));
   }
   if(k%2===0){let p=stem.getPoint(1);for(let j=0;j<5;j++){let a=j*Math.PI*2/5,m=new T.Mesh(new T.SphereGeometry(1,8,5),gold);m.position.copy(p).add(new T.Vector3(Math.cos(a)*.057,0,Math.sin(a)*.057));m.scale.set(.065,.026,.035);m.rotation.y=-a;herbLOD.add(m)}let m=new T.Mesh(new T.SphereGeometry(.035,9,6),center);m.position.copy(p);herbLOD.add(m)}
  }
 }return herbLOD.clone(true)
}
