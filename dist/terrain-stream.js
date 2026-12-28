// Bounded metre-scale terrain streaming for the 84 km atlas.
// Nine fine tiles across per axis on low/high modes; outer ring has a coarser 180m LOD.
// Rebuild only upon crossing a 180m cell boundary; inactive cache entries have no scene presence.
import * as T from './vendor/three.module.js';
const FINE=60,COARSE=180,NEAR_SIDE=9,FAR_SIDE=5,CACHE_LIMIT=133;
const bark=new T.MeshStandardMaterial({color:0x695447,roughness:.96}),leaf=new T.MeshStandardMaterial({color:0xffffff,roughness:.95}),stone=new T.MeshStandardMaterial({color:0x89908b,roughness:.95});
const gTrunk=new T.CylinderGeometry(.13,.25,3.6,7),gRock=new T.IcosahedronGeometry(1,0),gCanopy=new T.IcosahedronGeometry(1,1);
const desertStone=new T.MeshStandardMaterial({color:0xffffff,roughness:.98}),dryBrush=new T.MeshStandardMaterial({color:0x9a8754,roughness:.96});
const d=new T.Object3D();
function hash(i,j,k){let n=Math.sin(i*173.67+j*89.54+k*13.37)*43758.5453;return n-Math.floor(n)}
function cloudPlacement(g,x,z,h,biome,height,width,isLocal){
 let trees=[],rocks=[],desertRocks=[],scrub=[];let i=Math.round(x/FINE),j=Math.round(z/FINE);
 for(let k=0;k<26;k++){let px=x+(hash(i,j,k*3)-.5)*width*.94,pz=z+(hash(i,j,k*3+1)-.5)*width*.94;if(isLocal(px,pz))continue;let py=height(px,pz);if(py<1.4)continue;let slope=Math.abs(height(px+1,pz)-py)+Math.abs(height(px,pz+1)-py);if(slope>1.25)continue;
  let b=biome(px,pz),s=.6+hash(i,j,k*3+2)*1.3;if(b==='desert'){if(hash(i,j,k+200)<.38)desertRocks.push([px,py,pz,s]);else if(hash(i,j,k+424)<.65)scrub.push([px,py,pz,s]);continue;}if(b!=='ice'&&hash(i,j,k+100)<(b==='forest'?.82:b==='grass'?.27:.54))trees.push([px,py,pz,s,b]);else if(hash(i,j,k+200)<.60)rocks.push([px,py,pz,s]);}
 const ins=(mesh,n,px,py,pz,sx,sy,sz,rx=0,ry=0,rz=0)=>{d.position.set(px-x,py,pz-z);d.scale.set(sx,sy,sz);d.rotation.set(rx,ry,rz);d.updateMatrix();mesh.setMatrixAt(n,d.matrix)};
 if(trees.length){let trunks=new T.InstancedMesh(gTrunk,bark,trees.length),canopies=new T.InstancedMesh(gCanopy,leaf,trees.length*3);
  trees.forEach(([px,py,pz,s,b],n)=>{ins(trunks,n,px,py+1.8*s,pz,s,s,s);for(let k=0;k<3;k++){let a=k*2.4;ins(canopies,n*3+k,px+Math.sin(a)*.45*s,py+(3.25+k*.32)*s,pz+Math.cos(a)*.45*s,(1.24-k*.14)*s,.54*s,(1.12-k*.13)*s,0,a,0);canopies.setColorAt(n*3+k,new T.Color().setHSL(.24+hash(i,j,n*10+k)*.05,b==='forest'?.42:.31,.27+hash(i,j,k+n)*.13));}});trunks.computeBoundingSphere();canopies.computeBoundingSphere();g.add(trunks,canopies);}
 if(desertRocks.length){let rr=new T.InstancedMesh(gRock,desertStone,desertRocks.length*3);rr.name='风蚀砂岩群';desertRocks.forEach(([px,py,pz,s],n)=>{
  let tall=hash(i,j,n+230)>.88,sz=s*(tall?3.2:1.1);for(let k=0;k<3;k++){let a=k*2.4+hash(i,j,n)*6,m=.8-k*.14;ins(rr,n*3+k,px+Math.sin(a)*s*.25,py+sz*(k*.43+.22),pz+Math.cos(a)*s*.25,sz*m,sz*.25,sz*.68*m,.12*Math.sin(a),a,.08);rr.setColorAt(n*3+k,new T.Color().setHSL(.085+.022*k,.33,.37+.10*(k%2)+.09*hash(i,j,n+77)));}});rr.computeBoundingSphere();g.add(rr);}
 if(scrub.length){let rr=new T.InstancedMesh(gTrunk,dryBrush,scrub.length*3);rr.name='荒漠耐旱灌丛';scrub.forEach(([px,py,pz,s],n)=>{for(let k=0;k<3;k++){let a=k*2.094+hash(i,j,n)*6;ins(rr,n*3+k,px+Math.sin(a)*s*.16,py+s*.22,pz+Math.cos(a)*s*.16,.22*s,.15*s,.22*s,.52*Math.cos(a),a,.52*Math.sin(a))}});rr.computeBoundingSphere();g.add(rr);}
 if(rocks.length){let rr=new T.InstancedMesh(gRock,stone,rocks.length);rocks.forEach(([px,py,pz,s],n)=>ins(rr,n,px,py+.12*s,pz,s*.52,s*.37,s*.65,.1,hash(i,j,n)*6,.2));rr.computeBoundingSphere();g.add(rr);}
}
export function createTerrainStream(ground,{height,terrainColor,surface,seaMat,quality,software,biome,isLocal,initial}){
 const nearSub=quality==='high'?36:24,farSub=quality==='high'?18:10;
 const active=new Map(),cache=new Map();let cellX=null,cellZ=null,countCreated=0;
 const waterGeo=new Map();
 function tile(key,x,z,size,sub,near){
  let g=new T.Group();g.name='世界地表瓦片 '+key;g.position.set(x,0,z);g.userData.streamTile=true;
  let geometry=new T.PlaneGeometry(size,size,sub,sub);geometry.rotateX(-Math.PI/2);
  let a=geometry.attributes.position,uv=geometry.attributes.uv,colors=[],c=new T.Color(),wet=false;
  for(let i=0;i<a.count;i++){let wx=x+a.getX(i),wz=z+a.getZ(i),h=height(wx,wz);a.setY(i,h);uv.setXY(i,wx/8,wz/8);terrainColor(wx,wz,h,c,true);colors.push(c.r,c.g,c.b);if(h<.15)wet=true;}
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();
  let o=new T.Mesh(geometry,surface);o.userData.terrainTile=true;o.receiveShadow=true;g.add(o);
  // Mesh skirts cover T-junctions between fine and coarser neighbouring tiles.
  let skirt=[],indices=[],sc=[];const v=(i)=>[a.getX(i),a.getY(i),a.getZ(i)];
  const edge=[...Array.from({length:sub},(_,i)=>i),...Array.from({length:sub},(_,i)=>(i+1)*(sub+1)-1),...Array.from({length:sub},(_,i)=>(sub+1)*(sub+1)-1-i),...Array.from({length:sub},(_,i)=>(sub-i)*(sub+1))];
  // The right edge starts at the actual upper-right corner.
  edge.splice(sub,sub,...Array.from({length:sub},(_,i)=>sub+i*(sub+1)));
  for(let k=0;k<edge.length;k++){let vi=edge[k],vj=edge[(k+1)%edge.length],p=v(vi),q=v(vj),s=skirt.length/3;
   skirt.push(...p,...q,p[0],p[1]-7,p[2],q[0],q[1]-7,q[2]);indices.push(s,s+2,s+1,s+1,s+2,s+3);for(let l=0;l<4;l++){let j=l%2?vj:vi;sc.push(colors[j*3],colors[j*3+1],colors[j*3+2]);}}
  let sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(skirt,3));sg.setAttribute('color',new T.Float32BufferAttribute(sc,3));sg.setIndex(indices);sg.computeVertexNormals();
  // Terrain uses a texture; skirts have compatible UVs too.
  let suv=[];for(let i=0;i<skirt.length;i+=3)suv.push((x+skirt[i])/8,(z+skirt[i+2])/8);sg.setAttribute('uv',new T.Float32BufferAttribute(suv,2));let so=new T.Mesh(sg,surface);so.userData.terrainTile=true;so.receiveShadow=true;g.add(so);
  if(wet){let wg=waterGeo.get(size);if(!wg){wg=new T.PlaneGeometry(size,size);wg.rotateX(-Math.PI/2);waterGeo.set(size,wg);}let w=new T.Mesh(wg,seaMat);w.position.y=.02;w.userData.ocean=true;g.add(w);}
  if(near)cloudPlacement(g,x,z,null,biome,height,size,isLocal);
  countCreated++;return {g,key,near};
 }
 function dispose(entry){entry.g.traverse(o=>{if(o.isMesh&&o.geometry!==gTrunk&&o.geometry!==gCanopy&&o.geometry!==gRock&&!o.userData.ocean)o.geometry.dispose();if(o.isInstancedMesh)o.dispose?.()});}
 function update(player){
  if(!player)return false;let cx=Math.floor(player.x/COARSE),cz=Math.floor(player.z/COARSE);
  if(cx===cellX&&cz===cellZ)return false;cellX=cx;cellZ=cz;
  let keys=new Map(),fx=cx*3+1,fz=cz*3+1;
  // 81 near + 16 outer tiles. Adjacent fine tiles meet coarse edges at precisely
  // the same coordinate; skirts guard their different vertex samples.
  for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){let i=fx+dx,j=fz+dz,key='n:'+i+','+j;keys.set(key,[(i+.5)*FINE,(j+.5)*FINE,FINE,nearSub,true])}
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)if(Math.abs(dx)>1||Math.abs(dz)>1){let i=cx+dx,j=cz+dz,key='f:'+i+','+j;keys.set(key,[(i+.5)*COARSE,(j+.5)*COARSE,COARSE,farSub,false])}
  for(let [k,e] of active)if(!keys.has(k)){ground.remove(e.g);active.delete(k);cache.set(k,e)}
  for(let [k,args] of keys){if(active.has(k))continue;let e=cache.get(k);if(e)cache.delete(k);else e=tile(k,...args);active.set(k,e);ground.add(e.g);}
  while(cache.size>CACHE_LIMIT-active.size){let k=cache.keys().next().value;if(k===undefined)break;dispose(cache.get(k));cache.delete(k);}
  return true;
 }
 update(initial);
 return {update,stats:()=>({active:active.size,cached:cache.size,total:active.size+cache.size,maxTotal:CACHE_LIMIT,nearSub,farSub,created:countCreated,cellX,cellZ})};
}
