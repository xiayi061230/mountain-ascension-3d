// Original 3D meshes and animated spell geometry, modelled from lore/reference.
// The model is not a pasted illustration: sculpted cross-section, bevels, nodes,
// gilded edges, guard, grip wrapping, pommel. Sword points along local +Y.
import * as T from './vendor/three.module.js';
import {pbr} from './materials.js';
const M=(color,metalness=.45,roughness=.36,emissive=0)=>new T.MeshPhysicalMaterial({color,metalness,roughness,emissive,emissiveIntensity:emissive?.75:0,clearcoat:.7,clearcoatRoughness:.22});
const jade=M(0x147e64,.62,.24,0x06452b),light=M(0x64e7b2,.65,.22,0x70e0a2),gold=M(0xe8bb70,.82,.22,0x8b4e15),grip=M(0x183e32,.3,.62),steel=M(0xdce9dd,.9,.25);
const axis=new T.Vector3(0,1,0),tmp=new T.Object3D();
function mesh(g,m,x=0,y=0,z=0){let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;return o}
// Real slender bamboo sword: continuous diamond bevel with hardened edge and recessed central fuller.
// All components share geometry/materials in the swarm, high-detail individual inspection adds carvings.
function bladeGeom(detail=false){
 const rings=detail?60:24,sides=12,p=[],uv=[],col=[],idx=[];
 const cross=[[-1,0],[-.82,.25],[-.30,.62],[-.13,1],[.13,1],[.30,.62],[.82,.25],[1,0],[.82,-.25],[.30,-.62],[.13,-1],[-.13,-1],[-.30,-.62],[-.82,-.25]],N=cross.length;
 for(let j=0;j<=rings;j++){
  let t=j/rings,y=-.01+t*1.56;
  let w=.091*(1-.26*t)*(1+.15*Math.sin(t*Math.PI));if(t>.81)w*=Math.max(.008,Math.pow((1-t)/.19,.68));
  const thick=.031*(1-.48*t)*Math.max(.04,Math.min(1,(1-t)/.065));
  for(let k=0;k<N;k++){let [ux,uz]=cross[k],x=ux*w,z=uz*thick;
   p.push(x,y,z);uv.push(k/N,t);let c=new T.Color(Math.abs(ux)>.95?0xd7c991:Math.abs(ux)>.75?0x72ceb3:Math.abs(ux)<.15?0x286c56:0x318b73);
   c.lerp(new T.Color(0x74e9bc),.08*Math.sin(t*27+k)**2);col.push(c.r,c.g,c.b);}
  if(j)for(let k=0;k<N;k++){let a=(j-1)*N+k,b=(j-1)*N+(k+1)%N,c=j*N+k,d=j*N+(k+1)%N;idx.push(a,c,b,b,c,d)}
 }
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g
}
const blade=bladeGeom(false),highBlade=bladeGeom(true),bladeM=pbr(0xffffff,'metal',{vertexColors:true,metalness:.67,roughness:.24,clearcoat:.54,clearcoatRoughness:.20,emissive:0x0b3628,emissiveIntensity:.17,side:T.DoubleSide});
function wire(points,mat,r=.006){let c=new T.CatmullRomCurve3(points.map(v=>new T.Vector3(...v)));return mesh(new T.TubeGeometry(c,points.length*3,r,6,false),mat)}
function leaf(s){const shape=new T.Shape();shape.moveTo(0,.012);shape.quadraticCurveTo(s*.085,.10,s*.227,.065);shape.quadraticCurveTo(s*.176,-.055,s*.034,-.044);shape.closePath();return new T.ExtrudeGeometry(shape,{depth:.042,bevelEnabled:true,bevelSegments:3,bevelSize:.012,bevelThickness:.010,steps:1,curveSegments:12});}
const guardL=leaf(-1),guardR=leaf(1);
export function makeBambooSword(detail=true){
 const o=new T.Group();o.name='青竹蜂云剑 · 金雷竹锻造';
 o.add(mesh(detail?highBlade:blade,bladeM));
 for(let s of [-1,1]){const g=mesh(s===1?guardR:guardL,gold,0,-.047,-.021);o.add(g)}
 let core=mesh(new T.SphereGeometry(1,16,10),jade,0,-.025,0);core.scale.set(.062,.069,.047);o.add(core);
 o.add(mesh(new T.CylinderGeometry(.035,.041,.36,14),grip,0,-.24,0));let neck=mesh(new T.CylinderGeometry(.047,.039,.055,14),gold,0,-.073,0);o.add(neck);
 let pom=mesh(new T.SphereGeometry(.060,14,10),jade,0,-.435,0);pom.scale.set(.82,.65,.70);o.add(pom);
 let collar=mesh(new T.CylinderGeometry(.046,.042,.045,14),gold,0,-.414,0);o.add(collar);
 if(detail){
  for(let s of [-1,1])for(let face of [-1,1]){
   let pp=[];for(let j=0;j<=16;j++){let t=j/16;let w=.091*(1-.26*t)*(1+.15*Math.sin(t*Math.PI));if(t>.81)w*=Math.max(.008,Math.pow((1-t)/.19,.68));pp.push([s*w*.88,-.01+1.56*t,face*.006*(1-t)])}o.add(wire(pp,gold,.0036));
   for(let k=0;k<5;k++){let y=.16+k*.235,r=.040*(1-.065*k);o.add(wire([[-r,y,face*.025],[0,y+.019,face*.031],[r,y,face*.025]],light,.0034))}
  }
  for(let s of [-1,1]){o.add(wire([[0,-.034,-.048],[s*.072,-.021,-.048],[s*.139,.009,-.045],[s*.196,.017,-.035]],jade,.007));for(let k=0;k<3;k++){let x=s*(.075+k*.042);o.add(wire([[x,-.020,-.046],[x+s*.027,.002,-.046],[x+s*.037,.032,-.038]],steel,.0028))}}
  for(let face of [-1,1]){let gem=mesh(new T.SphereGeometry(1,20,12),light,0,-.03,face*.050);gem.scale.set(.031,.046,.009);o.add(gem)}
  // Spiral silk grip wrap and engraved pommel collar.
  let pts=[];for(let k=0;k<=120;k++){let t=k/120,a=t*Math.PI*20;pts.push([Math.sin(a)*(.036+.005*t),-.087-t*.322,Math.cos(a)*(.036+.005*t)])}o.add(wire(pts,gold,.0035));
 }
 return o;
}
// Batched real three-dimensional blade array; geometry + material for each submesh
// shared across instances. The complete sword silhouette remains readable in motion.
export class SwordSwarm{
 constructor(scene,count=72){this.count=count;this.root=new T.Group();scene.add(this.root);this.root.visible=false;let sample=makeBambooSword(false);sample.updateMatrixWorld(true);this.pieces=[];sample.traverse(o=>{if(!o.isMesh)return;let b=new T.InstancedMesh(o.geometry,o.material,count);b.frustumCulled=false;this.root.add(b);this.pieces.push({b,local:o.matrixWorld.clone()})});this.matrix=new T.Matrix4();this.positions=Array.from({length:count},()=>new T.Vector3());}
 show(count,transform){let n=Math.min(this.count,count);this.root.visible=n>0;for(let {b} of this.pieces)b.count=n;for(let i=0;i<n;i++){let {p,dir,s=1}=transform(i,n);this.positions[i].copy(p);tmp.position.copy(p);tmp.quaternion.setFromUnitVectors(axis,dir.clone().normalize());tmp.scale.setScalar(s);tmp.updateMatrix();for(let {b,local} of this.pieces){this.matrix.multiplyMatrices(tmp.matrix,local);b.setMatrixAt(i,this.matrix)}}for(let {b} of this.pieces)b.instanceMatrix.needsUpdate=true;}
 hide(){this.root.visible=false;}
 dispose(scene){scene.remove(this.root);}
}
export function makeFormation(scene,center,count=36,radius=7){
 const group=new T.Group();group.position.copy(center);scene.add(group);
 // Concentric golden formation channels and interlocking sword-thread polygons.
 const line=new T.LineBasicMaterial({color:0xffd884,transparent:true,opacity:.68,blending:T.AdditiveBlending,depthWrite:false});
 const wire=new T.LineBasicMaterial({color:0x9bffbf,transparent:true,opacity:.38,blending:T.AdditiveBlending,depthWrite:false});
 function trace(points,m){const g=new T.BufferGeometry().setFromPoints(points.map(p=>new T.Vector3(...p)));group.add(new T.Line(g,m));}
 for(let rr of [radius,radius*.94,radius*.76,radius*.70,radius*.32])trace(Array.from({length:97},(_,i)=>[Math.sin(i*Math.PI/48)*rr,.025,Math.cos(i*Math.PI/48)*rr]),line);
 for(let n=0;n<12;n++){let a=n*Math.PI/6,b=a+Math.PI*.66,c=a-Math.PI*.66;trace([[Math.sin(a)*radius,0,Math.cos(a)*radius],[Math.sin(b)*radius*.76,0,Math.cos(b)*radius*.76],[Math.sin(c)*radius*.76,0,Math.cos(c)*radius*.76],[Math.sin(a)*radius,0,Math.cos(a)*radius]],wire)}
 // 36 gold radial inscription segments, rising formation pillars and braided sword channels.
 for(let j=0;j<36;j++){let a=j*Math.PI/18,rr=radius*.88,da=.027;
   trace([[Math.sin(a-da)*rr,.05,Math.cos(a-da)*rr],[Math.sin(a)*rr*1.07,.05,Math.cos(a)*rr*1.07],[Math.sin(a+da)*rr,.05,Math.cos(a+da)*rr]],line);}
 for(let k=0;k<6;k++){let a=k*Math.PI/3,rr=radius*.96;trace([[Math.sin(a)*rr,.05,Math.cos(a)*rr],[Math.sin(a)*rr*.98,.72,Math.cos(a)*rr*.98],[Math.sin(a)*rr*.92,1.37,Math.cos(a)*rr*.92]],wire);}
 const threads=new T.BufferGeometry();threads.setAttribute('position',new T.BufferAttribute(new Float32Array(Math.ceil(count/3)*2*3),3));let l=new T.LineSegments(threads,line);group.add(l);
 const bladeSwarm=new SwordSwarm(scene,72);let ticks=0;
 return {group,bladeSwarm,center:center.clone(),count,radius,update(t,duration=6){const progress=Math.min(1,t/.45),sweep=Math.max(0,Math.min(1,(duration-t)/.55)),r=radius*(.38+.62*progress);group.scale.set(progress,1,progress);line.opacity=.64*sweep;wire.opacity=.36*sweep;const arr=threads.attributes.position;bladeSwarm.show(count,(i,n)=>{let ring=i%3,slot=Math.floor(i/3),k=(slot/(n/3))*Math.PI*2+(ring%2?-1:1)*t*.68+ring*.19,R=r*(.63+.18*ring),y=.92+ring*.54+Math.sin(t*3+i)*.18;let p=new T.Vector3(center.x+Math.sin(k)*R,center.y+y,center.z+Math.cos(k)*R),dir=new T.Vector3(-Math.sin(k),-.07-.18*Math.sin(t*3+i),-Math.cos(k));if(i%3===0){let j=Math.floor(i/3)*2;arr.setXYZ(j,p.x-center.x,p.y-center.y,p.z-center.z);let a=k+Math.PI*.42;arr.setXYZ(j+1,Math.sin(a)*R*.90,.16+ring*.36,Math.cos(a)*R*.90);}return {p,dir,s:.58+.09*ring}});arr.needsUpdate=true;},dispose(){scene.remove(group);bladeSwarm.dispose(scene)}};
}
