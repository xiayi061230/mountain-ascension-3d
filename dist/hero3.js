// Sculpted original Chinese-fantasy character meshes. Each wardrobe and silhouette
// follows the reference character's role, not a flat image or sprite.
// All body parts, clothing, hair, accessories and weapons are real 3D geometry.
import * as T from './vendor/three.module.js';
import {makeBambooSword} from './armory.js';
import {pbr} from './materials.js';
import {addAnatomicalHead,addAnatomicalHand} from './anatomical.js';
import {makeItemModel} from './item-models.js';
import {loadHanli,makeGlbHanli} from './hanli-glb.js';
import {smooth,gesture} from './character-motion.js';
const P={
 han:{coat:0x203d4d,trim:0xa99060,inner:0xa9b9c0,belt:0x202229,hair:0x242024,face:0xc69a79,cut:'swordsman',hairStyle:'half',shoulder:true}, 
 nan:{coat:0x9fbacf,trim:0xe9d6a7,inner:0xb84836,belt:0x403737,hair:0x23252a,face:0xe2bea5,cut:'lady',hairStyle:'crown',weapon:'ring'},
 li:{coat:0x90765b,trim:0xd9b682,inner:0xede0bd,belt:0x453638,hair:0x555455,face:0xb9977d,cut:'elder',hairStyle:'beard',weapon:'blade'},
 hong:{coat:0xbb7356,trim:0xe5b885,inner:0xca775d,belt:0x492721,hair:0x2a2429,face:0xd8ae98,cut:'lady',hairStyle:'crown',weapon:'sword'},
 zi:{coat:0x705183,trim:0xd2afd8,inner:0xdcd0e0,belt:0x40324c,hair:0x2b2630,face:0xe1beac,cut:'silk',hairStyle:'veil',weapon:'bell'},
 yuan:{coat:0x375b8d,trim:0xbc9f77,inner:0x7499bc,belt:0x262436,hair:0x28252c,face:0xd8bbc2,cut:'silk',hairStyle:'long',weapon:'staff'},
 yin:{coat:0xbfcbd0,trim:0xc6dbe2,inner:0xe7e3db,belt:0x9c4445,hair:0xc6c3c7,face:0xe3c5b6,cut:'silk',hairStyle:'long',weapon:'ring'},
 xin:{coat:0x567f88,trim:0xb4c9be,inner:0xe2d8bc,belt:0x38494b,hair:0x38302a,face:0xd6b49a,cut:'lady',hairStyle:'braid',weapon:'array'},
 hanY:{coat:0xc28fa0,trim:0xe8caba,inner:0xead6d6,belt:0x946b6c,hair:0x292824,face:0xd7b49a,cut:'lady',hairStyle:'braid',weapon:'bell'},
 lei:{coat:0x8c7444,trim:0xdac18e,inner:0xb8a177,belt:0x38363d,hair:0xbac1c5,face:0xbb9d8b,cut:'elder',hairStyle:'beard',weapon:'staff'},
 man:{coat:0x304477,trim:0xe5b468,inner:0x80603f,belt:0x40332b,hair:0x373033,face:0xb0825e,cut:'armor',hairStyle:'beard',shoulder:true,weapon:'fist'},
 wang:{coat:0x492c3b,trim:0xa88f82,inner:0x8f303c,belt:0x231c27,hair:0x23232d,face:0xc49e9a,cut:'armor',hairStyle:'mask',shoulder:true,weapon:'blade'},
 song:{coat:0x9abcc6,trim:0xc8d3cb,inner:0xe2e5df,belt:0x3d6473,hair:0x30292b,face:0xe2c4b6,cut:'song',hairStyle:'flower',weapon:'songfan'}
};
const S=new T.SphereGeometry(1,22,16),detailSphere=new T.SphereGeometry(1,32,22),C=new T.CylinderGeometry(1,1,1,18),B=new T.BoxGeometry(1,1,1),eyeG=new T.SphereGeometry(1,20,12);
const M=(color,roughness=.75,metalness=.03)=>new T.MeshStandardMaterial({color,roughness,metalness});
function add(g,geo,ma,x=0,y=0,z=0,sx=1,sy=1,sz=1){let m=new T.Mesh(geo,ma);m.position.set(x,y,z);m.scale.set(sx,sy,sz);m.castShadow=m.receiveShadow=true;g.add(m);return m}
function ell(g,m,x,y,z,sx,sy,sz){return add(g,detailSphere,m,x,y,z,sx,sy,sz)}
function box(g,m,x,y,z,sx,sy,sz){return add(g,B,m,x,y,z,sx,sy,sz)}
function cyl(g,m,x,y,z,r1,r2,h,n=18){return add(g,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
function curveMesh(g,m,pts,r=.012,segments=18){let c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));return add(g,new T.TubeGeometry(c,segments,r,6,false),m)}
let textile=null;
function clothTexture(){if(textile||!globalThis.document?.createElement)return textile;let can=document.createElement('canvas');can.width=can.height=256;let c=can.getContext('2d');c.fillStyle='#d7d5cb';c.fillRect(0,0,256,256);let sd=993;const rnd=()=>((sd=(Math.imul(sd,1664525)+1013904223)>>>0)/4294967296);for(let i=0;i<21000;i++){let x=rnd()*256,y=rnd()*256;c.fillStyle=rnd()>.5?'#fffced29':'#23292721';c.fillRect(x,y,1.6,.6)}for(let i=0;i<256;i+=4){c.fillStyle='#2c362924';c.fillRect(i,0,.7,256);c.fillRect(0,i,256,.6)}textile=new T.CanvasTexture(can);textile.wrapS=textile.wrapT=T.RepeatWrapping;textile.repeat.set(2,3);textile.colorSpace=T.SRGBColorSpace;return textile;}
function cloth(color,metal=false){return pbr(color,metal?'brocade':'silk',{side:T.DoubleSide});}
// Elliptic anatomical shell following measured body proportions with flowing cloth pleats.
function shell(rings,fold=0,count=48,start=-Math.PI,end=Math.PI){
 let p=[],uv=[],indices=[];for(let r=0;r<rings.length;r++){let [y,rx,rz,cz=0]=rings[r];for(let i=0;i<=count;i++){let a=start+(end-start)*i/count,f=1+fold*Math.sin(a*8+Math.cos(y*5)*.45)*(1.15-y*.28)+fold*.30*Math.cos(a*15);p.push(Math.sin(a)*rx*f,y,cz+Math.cos(a)*rz*f);uv.push(i/count,r/(rings.length-1));}if(r)for(let i=0;i<count;i++){let a=(r-1)*(count+1)+i,b=a+count+1;indices.push(a,a+1,b,a+1,b+1,b)}}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function panel(g,m,trim,side,rings,width=.41){let v=[],uv=[],ind=[],N=12;for(let j=0;j<rings.length;j++){const [y,rx,rz,offset]=rings[j];for(let i=0;i<=N;i++){let t=i/N,a=side*(offset+t*width);v.push(Math.sin(a)*rx,y+Math.sin(t*Math.PI)*.014,-Math.cos(a)*rz-.022);uv.push(t,j/(rings.length-1));}if(j)for(let i=0;i<N;i++){let a=(j-1)*(N+1)+i,b=a+N+1;ind.push(a,b,a+1,a+1,b,b+1)}}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ind);geo.computeVertexNormals();add(g,geo,m);for(let edge of [0,N]){let pts=rings.map((_,j)=>[v[(j*(N+1)+edge)*3],v[(j*(N+1)+edge)*3+1],v[(j*(N+1)+edge)*3+2]-.006]);curveMesh(g,trim,pts,.007,16);}}
// Sculpted accessory meshes layered over the fitted real hair cards.
function fittedHairOrnaments(g,m,trim,style,id,female){
 const metal=trim;let knot=new T.Group();knot.position.set(0,1.976,.095);g.add(knot);
 if(style==='half'||style==='crown'||style==='beard'||style==='flower'){
  let h=ell(knot,m,0,.037,.004,.066,.056,.058);for(let i=0;i<26;i++){let a=i*TAU/26,r=.049;
   curveMesh(knot,m,[[Math.sin(a)*r,.009,Math.cos(a)*r],[Math.sin(a+.35)*r,.060,Math.cos(a+.35)*r],[Math.sin(a+1)*.026,.088,Math.cos(a+1)*.026]],.0028,9);}
  let ring=add(knot,new T.TorusGeometry(.062,.006,7,36),metal,0,.013,0);ring.rotation.x=Math.PI/2;
  if(style==='half'){let pin=cyl(knot,metal,0,.047,.012,.0036,.005,.23,12);pin.rotation.z=Math.PI/2;ell(knot,metal,-.112,.047,.012,.009,.010,.009)}
  if(style==='crown'){for(let j=-3;j<=3;j++){let xx=j*.019;curveMesh(knot,metal,[[xx,.01,-.045],[xx*1.1,.057,-.049],[xx*.85,.098-Math.abs(j)*.012,-.034]],.0048,10);ell(knot,metal,xx*.85,.098-Math.abs(j)*.012,-.034,.008,.011,.008)}}
 }
 if(style==='flower'){
  // White silk flowers and delicate pearl pins follow the Wiki reference silhouette.
  const petal=pbr(0xf1eee3,'silk',{side:T.DoubleSide}), pearl=pbr(0xe9dfc3,'metal',{metalness:.18,roughness:.25});
  for(const [cx,cy,cz,size] of [[.10,1.92,.077,.025],[-.066,2.018,.076,.021],[.034,2.045,.095,.019]]){
   for(let j=0;j<6;j++){let a=j*TAU/6,o=ell(g,petal,cx+Math.cos(a)*size,cy+Math.sin(a)*size,cz,size*.84,size*.44,size*.25);o.rotation.z=a}
   ell(g,pearl,cx,cy,cz-.008,size*.36,size*.36,size*.3);
   curveMesh(g,trim,[[cx,cy,cz],[cx+.018,cy+.026,cz+.024],[cx+.04,cy+.060,cz+.025]],.0025,9);
  }
 }
 // Elder and warrior beard has tapered strand bundles following the real jaw.
 if(style==='beard'){let length=id==='lei'?.195:id==='li'?.115:.092;for(let i=0;i<22;i++){let u=(i-10.5)/10.5,x=u*.062;curveMesh(g,m,[[x,1.719,-.099],[x*.78,1.677,-.130],[x*.55,1.662-length*.61,-.126],[x*.40,1.654-length,-.100]],.005+(i%3)*.0015,13)}}
 if(style==='braid'){for(let side of [-1,1])for(let i=0;i<14;i++){let y=1.79-i*.047,x=side*(.142+Math.sin(i*1.8)*.012);let o=ell(g,m,x,y,.057,.026,.036,.027);o.rotation.z=side*Math.sin(i*1.7)*.38;}for(let side of [-1,1])cyl(g,metal,side*.14,1.145,.055,.030,.032,.027,12)}
 if(id==='zi'||id==='yuan'||id==='yin'||id==='hong'||id==='nan'){for(let side of [-1,1]){const c=curveMesh(g,metal,[[side*.102,1.954,.052],[side*.14,1.938,.051],[side*.162,1.901,.040]],.004,12);for(let k=0;k<3;k++){let x=side*(.132+k*.013);curveMesh(g,metal,[[x,1.936-k*.01,.041],[x+side*.007,1.85-k*.013,.033]],.0023,8);ell(g,metal,x+side*.007,1.85-k*.013,.033,.007,.013,.007)}}}
}
// Add a second articulated joint without replacing the existing costume mesh.
function jointedChain(parent,pivot){
 const root=new T.Bone(),joint=new T.Bone();root.name='proximal';joint.name='distal';joint.position.y=pivot;root.add(joint);parent.add(root);
 const pieces=parent.children.filter(o=>o!==root),skinned=[];
 for(const o of pieces){
  if(!o.isMesh){if(o.position.y<pivot){parent.remove(o);o.position.y-=pivot;joint.add(o)}continue}
  o.updateMatrix();const geo=o.geometry;
  if(!geo.boundingBox)geo.computeBoundingBox();
  const bb=geo.boundingBox.clone().applyMatrix4(o.matrix);
  if(bb.max.y<pivot-.035){parent.remove(o);o.position.y-=pivot;joint.add(o);continue}
  if(bb.min.y>pivot+.035)continue;
  const g=geo.clone().applyMatrix4(o.matrix),pos=g.attributes.position,idx=[],w=[];
  for(let i=0;i<pos.count;i++){let v=T.MathUtils.smoothstep(pivot-pos.getY(i),-.11,.11);idx.push(0,1,0,0);w.push(1-v,v,0,0)}
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(w,4));
  let mesh=new T.SkinnedMesh(g,o.material);mesh.name=o.name||'flexible sleeve';mesh.castShadow=o.castShadow;mesh.receiveShadow=o.receiveShadow;mesh.frustumCulled=false;
  parent.remove(o);parent.add(mesh);skinned.push(mesh);
 }
 parent.updateWorldMatrix(true,true);
 const skeleton=new T.Skeleton([root,joint]);for(let mesh of skinned)mesh.bind(skeleton);
 return joint;
}
function makeProceduralHero(h){
 const p=P[h.id]||P.han,object=new T.Group(),body=new T.Group();object.add(body);
 const female=h.sex==='f',heavy=p.cut==='armor',robe=cloth(p.coat),inner=cloth(p.inner),border=cloth(p.trim,true),skin=pbr(p.face,'skin',{vertexColors:true}),hair=pbr(p.hair,'hair',{side:T.DoubleSide}),hairHi=pbr(new T.Color(p.hair).lerp(new T.Color(0x8b796b),.14),'hair'),beltMat=pbr(p.belt,'leather'),gold=pbr(p.trim,'metal'),dark=pbr(p.belt,'leather'),white=pbr(0xe7d8c5,'skin',{roughness:.26}),pupil=pbr(0x3a2924,'metal',{roughness:.25,metalness:.01});
 // body proportions: neck/head = ~1/7 height, waist/shoulders and lower layered half-skirt.
 let waist=female?.155:heavy?.245:.185,shoulder=female?.235:heavy?.335:.264;
 add(body,shell([[.96,waist*.94,.135],[1.12,waist,.148],[1.29,shoulder*.92,.166],[1.47,shoulder,.153],[1.57,.150,.107]],.018,48),inner);
 const hem=female?(p.cut==='song'?.408:p.cut==='silk'?.378:.335):heavy?.295:.293;
 const lower=[[.18,hem,.207],[.26,hem*.98,.205],[.43,hem*.94,.19],[.57,hem*.84,.178],[.70,hem*.75,.165],[.84,waist*1.19,.15],[.94,waist*1.08,.145],[1.02,waist,.141]];
 add(body,shell(lower,.06,72),robe);
 // visible inner skirt panels with split outer robe and brocade piping.
 for(let s of [-1,1])panel(body,inner,border,s,[[.21,hem,.213,.025],[.44,hem*.94,.195,.021],[.70,hem*.77,.17,.06],[.92,waist*1.11,.151,.08],[1.04,waist,.15,.08]],.36);
 let top=[[1.01,waist,.148,.10],[1.14,waist*.96,.153,.17],[1.29,shoulder*.86,.17,.30],[1.46,shoulder,.165,.47],[1.56,.153,.115,.64]];
 for(let s of [-1,1])panel(body,robe,border,s,top,.81);
 // crossover lapels curve across the chest and trail downward as fabric strips.
 for(let s of [-1,1]){curveMesh(body,border,[[s*.125,1.56,-.087],[s*.145,1.44,-.157],[s*.088,1.28,-.188],[-s*.055,1.13,-.158],[-s*.107,1.02,-.150]],.028,19);curveMesh(body,inner,[[s*.093,1.56,-.106],[s*.118,1.45,-.17],[s*.068,1.29,-.191],[-s*.075,1.13,-.161]],.026,18)}
 let belt=add(body,shell([[.98,waist+.025,.16],[1.08,waist+.025,.16]],.018,48),beltMat);for(let yy of [.985,1.07])add(body,shell([[yy,waist+.030,.166],[yy+.014,waist+.030,.166]],0,36),border);
 let buckle=ell(body,gold,0,1.03,-.168,.087,.044,.021);ell(body,M(0x669b82,.45,.3),0,1.03,-.192,.036,.026,.012);
 for(let s of [-1,1]){let pouch=ell(body,dark,s*(waist+.01),.93,.012,.075,.105,.060);curveMesh(body,border,[[s*waist,1.03,-.01],[s*(waist+.042),.95,-.025],[s*(waist+.04),.88,-.02]],.010,11)}
 // Lower legs and joint groups, realistic foot volume.
 const leftLeg=new T.Group(),rightLeg=new T.Group();for(let [leg,s] of [[leftLeg,-1],[rightLeg,1]]){body.add(leg);leg.position.set(s*.105,.88,0);add(leg,shell([[-.72,.064,.079],[-.49,.070,.080],[-.26,.084,.091],[-.04,.100,.092]],.035,24),dark);let foot=ell(leg,dark,0,-.795,-.059,.079,.075,.153);box(leg,dark,0,-.846,-.061,.141,.028,.251);for(let i=0;i<5;i++){let b=cyl(leg,beltMat,0,-.63+i*.045,0,.073,.074,.027,14);b.scale.z=1.07}}
 // Arms articulated under layered flowing sleeves, hand shape includes palm and individual fingers.
 const armL=new T.Group(),armR=new T.Group();for(let [arm,s] of [[armL,-1],[armR,1]]){body.add(arm);arm.position.set(s*shoulder*.91,1.49,0);arm.rotation.z=s*.10;let sleeveR=female?(p.cut==='silk'?.157:.148):heavy?.149:.118;
  if(p.cut==='song'){
   const translucent=pbr(0xc3dbe0,'silk',{transparent:true,opacity:.70,depthWrite:false,side:T.DoubleSide,sheen:.9});
   add(arm,shell([[-.29,.058,.061],[-.16,.071,.070],[-.06,.078,.075],[.015,.072,.064]],.006,32),skin);
   add(arm,shell([[-.56,.166,.136],[-.48,.185,.141],[-.35,.154,.125],[-.23,.083,.075]],.076,48),translucent);
   add(arm,shell([[-.555,.161,.137],[-.535,.164,.138]],.037,40),border);
   for(let j=0;j<4;j++)curveMesh(arm,border,[[j*.047-.071,-.52,-.107],[j*.033-.050,-.43,-.125],[j*.021-.031,-.30,-.081]],.0026,12);
  }else{
  ell(arm,robe,0,-.080,0,.118,.116,.112);
  add(arm,shell([[-.52,sleeveR,sleeveR*.80],[-.46,sleeveR*1.03,sleeveR*.81],[-.36,sleeveR*.93,sleeveR*.84],[-.27,.111,.106],[-.18,.106,.104],[-.07,.108,.105]],.048,40),robe);
  add(arm,shell([[-.55,sleeveR+.007,sleeveR*.76],[-.51,sleeveR+.007,sleeveR*.76]],.035,32),border);
  }
  const handMesh=addAnatomicalHand(arm,h.id,s);
  if(s===1&&p.weapon!=='fist'){
   let g=handMesh.geometry.clone();g.computeBoundingBox();const bb=g.boundingBox,pa=g.attributes.position;
   const knuckle=bb.max.y+(bb.min.y-bb.max.y)*.54;
   for(let i=0;i<pa.count;i++){let x=pa.getX(i),y=pa.getY(i),z=pa.getZ(i);if(y<knuckle){let q=Math.min(1,(knuckle-y)/Math.max(.05,knuckle-bb.min.y)),a=q*1.68,r=.040;pa.setXYZ(i,x,knuckle-r*Math.sin(a)-z*Math.sin(a),z*Math.cos(a)-r*(1-Math.cos(a)));}}
   pa.needsUpdate=true;g.computeVertexNormals();handMesh.geometry=g;arm.userData.palmY=knuckle+.010;
  }
  if(h.id==='han'||heavy){for(let j=0;j<4;j++){let yy=-.35-j*.042;let g=shell([[yy-.022,.106,.087],[yy,.102,.086],[yy+.015,.091,.083]],.014,32);add(arm,g,j%2?dark:border);for(let k=0;k<5;k++){let a=(k-2)*.4;ell(arm,gold,Math.sin(a)*.106,yy-.007,-Math.cos(a)*.084,.005,.008,.004);}}}
  if(p.shoulder){for(let j=0;j<5;j++){let ww=.155-j*.006;const plate=add(arm,shell([[-.04-j*.05,ww,.138],[-.012-j*.05,ww*.93,.126],[.015-j*.05,ww*.78,.114]],.015,36),j===0?border:dark,s*.025,0,0);plate.rotation.z=s*.12;for(let k=0;k<3;k++){let a=(k-1)*.65;ell(arm,gold,s*.025+Math.sin(a)*ww,-.022-j*.05,-Math.cos(a)*.137,.009,.009,.006)}}}
 }
 add(body,shell([[1.50,.102,.090],[1.565,.085,.079],[1.613,.067,.067]],.004,44),inner);
 // Fitted anatomical mesh, independent eye globes and texture-mapped hair.
 const head=addAnatomicalHead(body,h.id);fittedHairOrnaments(body,hair,gold,p.hairStyle,h.id,female);
 if(h.id==='yin'){for(let side of [-1,1]){let sh=new T.Shape();sh.moveTo(-.046,0);sh.quadraticCurveTo(-.039,.06,0,.135);sh.quadraticCurveTo(.035,.065,.046,0);sh.closePath();let e=add(body,new T.ExtrudeGeometry(sh,{depth:.024,bevelEnabled:true,bevelSize:.008,bevelThickness:.006,bevelSegments:2}),hair,side*.096,1.992,.023);e.rotation.z=-side*.30;let e2=ell(body,pbr(0xceaaaf,'skin'),side*.096,2.041,.012,.021,.045,.009);e2.rotation.z=-side*.30;}}
 

 if(h.id==='han'){
  const bottle=makeItemModel('palm',{scale:.13});bottle.position.set(-waist-.042,.855,-.038);bottle.rotation.z=-.20;body.add(bottle);
  curveMesh(body,border,[[-waist,1.04,-.04],[-waist-.06,1.01,-.04],[-waist-.065,.995,-.04]],.006,12);}
 // Front face unobscured by the back scalp; costume-specific face decorations.
 if(p.hairStyle==='veil'){let v=[],u=[],idx=[],N=20;for(let j=0;j<=7;j++)for(let i=0;i<=N;i++){let x=(i/N*2-1)*.117,t=j/7;v.push(x,1.785-t*.095+.025*Math.abs(x/.117),-.106-.031*Math.cos(x/.117*Math.PI/2)-.009*Math.sin(t*5));u.push(i/N,t);if(j&&i){let a=j*(N+1)+i;idx.push(a-N-2,a-N-1,a-1,a-N-1,a,a-1)}}let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));geo.setIndex(idx);geo.computeVertexNormals();let mat=cloth(0xa98bb8);mat.transparent=true;mat.opacity=.48;mat.depthWrite=false;add(body,geo,mat);}
 if(p.hairStyle==='mask'){let sh=new T.Shape();sh.moveTo(-.108,.01);sh.quadraticCurveTo(0,.046,.108,.01);sh.lineTo(.092,-.034);sh.quadraticCurveTo(.056,-.015,0,-.019);sh.quadraticCurveTo(-.056,-.015,-.092,-.034);sh.closePath();let geo=new T.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:true,bevelSegments:3,bevelSize:.004,bevelThickness:.004});add(body,geo,dark,0,1.841,-.130);}
 if(female&&h.id!=='hanY'){for(let s of [-1,1]){curveMesh(body,gold,[[s*.143,1.81,.005],[s*.152,1.73,-.007],[s*.151,1.68,-.009]],.006,10);ell(body,border,s*.151,1.676,-.009,.012,.022,.012)}}
 // Raised brocade embroidery, layered silk hems, and handworked waist clasp.
 for(let s of [-1,1]){
  for(let k=0;k<4;k++){let r=.024+k*.012,centerX=s*(.17+.017*k),centerY=1.34-.018*k;let pts=[];for(let j=0;j<=20;j++){let a=j/20*Math.PI*2;pts.push([centerX+Math.cos(a)*r,centerY+Math.sin(a)*r*.69,-.176+Math.abs(centerX)*.13]);}curveMesh(body,border,pts,.0028,20);}
  for(let j=0;j<10;j++){let x=s*(.095+j*.025),z=-Math.sqrt(Math.max(0,.38*.38-x*x))*.69;curveMesh(body,border,[[x,.245,z],[x+s*.010,.29,z-.003],[x-s*.008,.33,z-.006],[x,.37,z+.006]],.0038,9);}
  const knot=ell(body,gold,s*.12,1.045,-.164,.033,.023,.018);curveMesh(body,border,[[s*.12,1.04,-.177],[s*.17,.97,-.151],[s*.155,.88,-.165],[s*.19,.72,-.175]],.008,16);
 }
 for(let j=0;j<5;j++){let a=j/5*Math.PI*2;ell(body,gold,Math.cos(a)*.068,1.031+Math.sin(a)*.031,-.192,.013,.010,.008);}
 if(p.cut==='song'){
  const gauze=pbr(0xdbe9e8,'silk',{side:T.DoubleSide,transparent:true,opacity:.72,depthWrite:false,sheen:.85});
  const blueGauze=pbr(0x78a9be,'silk',{side:T.DoubleSide,transparent:true,opacity:.82,depthWrite:false,sheen:.8});
  for(let side of [-1,1])for(let k=0;k<3;k++){
   const v=[],u=[],ix=[],N=12,R=24;for(let j=0;j<=R;j++){let t=j/R;
    let centerX=side*(waist*.83+.15*t+.10*Math.sin(t*Math.PI*(1+k*.17))),centerZ=-.14+.25*t+.13*Math.sin(t*3.6+k*.6);
    for(let i=0;i<=N;i++){let q=i/N*2-1,w=(.034+.033*Math.sin(t*Math.PI))*(1-.44*t);v.push(centerX+q*w,1.028-t*(.89-k*.05)+.019*q*Math.sin(t*6),centerZ+.028*Math.cos(q*Math.PI/2)+.022*Math.sin(t*8+q));u.push(i/N,t);if(j&&i){let a=j*(N+1)+i;ix.push(a-N-2,a-N-1,a-1,a-N-1,a,a-1)}}
   }let gg=new T.BufferGeometry();gg.setAttribute('position',new T.Float32BufferAttribute(v,3));gg.setAttribute('uv',new T.Float32BufferAttribute(u,2));gg.setIndex(ix);gg.computeVertexNormals();add(body,gg,k%2?blueGauze:gauze);
  }
  for(let side of [-1,1]){let cc=curveMesh(body,border,[[side*.014,1.013,-.16],[side*.075,1.035,-.177],[side*.127,1.015,-.16],[side*.165,.992,-.115]],.010,18);for(let k=0;k<5;k++){let xx=side*(.034+k*.022);let leaf=ell(body,gold,xx,1.036-k*.004,-.176+k*.008,.019,.013,.006);leaf.rotation.z=side*.55;}}
 }
 // Back cape has actual draped tessellation, hem and embroidered ribbons.
 const cape=new T.Group();cape.position.set(0,1.48,.133);body.add(cape);let vv=[],uv=[],idx=[],N=24,R=24;
 for(let j=0;j<=R;j++)for(let i=0;i<=N;i++){let t=j/R,u=i/N*2-1,xx=u*(shoulder*.83+.15*t),yy=-t*1.11,zz=.07+.16*t+.035*Math.sin(u*15+t*4);vv.push(xx,yy,zz);uv.push(i/N,t)}for(let j=0;j<R;j++)for(let i=0;i<N;i++){let a=j*(N+1)+i,b=a+N+1;idx.push(a,b,a+1,a+1,b,b+1)}let capeg=new T.BufferGeometry();capeg.setAttribute('position',new T.Float32BufferAttribute(vv,3));capeg.setAttribute('uv',new T.Float32BufferAttribute(uv,2));capeg.setIndex(idx);capeg.computeVertexNormals();add(cape,capeg,p.cut==='song'?pbr(0xc9dfe3,'silk',{side:T.DoubleSide,transparent:true,opacity:.62,depthWrite:false,sheen:.9}):robe);
 for(let side of [-1,1]){let pp=[];for(let j=0;j<=12;j++){let t=j/12;pp.push([side*(shoulder*.83+.15*t),-t*1.11,.07+.16*t+.035*Math.sin(side*15+t*4)])}curveMesh(cape,border,pp,.012,24);}
 // Embroidery ornaments along back of robe.
 for(let i=0;i<3;i++){let r=.044+i*.028;let t=add(cape,new T.TorusGeometry(r,.005,5,28),border,0,-.3,.138+i*.003);t.scale.y=1.28;}
 let ornament=ell(body,gold,0,1.43,.189,.070,.045,.020);
 const weapon=new T.Group();weapon.name='RightPalmGrip';weapon.position.set(.002,armR.userData.palmY??-.55,-.024);armR.add(weapon);
 if(h.id==='han'||p.weapon==='sword'||p.weapon==='blade'){let sw=makeBambooSword(true);sw.scale.setScalar(p.weapon==='blade'?1.11:.80);if(h.id!=='han')sw.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.material=o.material.clone();o.material.color.lerp(new T.Color(h.color),.50)}});sw.rotation.z=Math.PI/2;sw.position.x=-.24*sw.scale.x;weapon.add(sw);}
 else if(p.weapon==='ring'){const ringMat=pbr(h.color,'metal',{roughness:.23,metalness:.63});for(let rr of [.258,.285,.308]){let r=add(weapon,new T.TorusGeometry(rr,rr===.285?.018:.008,10,64),rr===.285?ringMat:gold,0,-.06,-.13);r.rotation.x=.16;}for(let i=0;i<8;i++){let a=i*TAU/8,x=Math.cos(a)*.283,y=-.06+Math.sin(a)*.283;let inset=ell(weapon,gold,x,y,-.14,.037,.028,.018);ell(weapon,ringMat,x,y,-.163,.023,.019,.012);curveMesh(weapon,gold,[[x,y,-.12],[Math.cos(a+.09)*.329,-.06+Math.sin(a+.09)*.329,-.13],[Math.cos(a+.16)*.29,-.06+Math.sin(a+.16)*.29,-.14]],.005,9)}}
 else if(p.weapon==='staff'){cyl(weapon,woodMat(p.belt),0,-.26,0,.023,.028,.90,24);for(let j=0;j<9;j++){cyl(weapon,gold,0,-.64+j*.092,0,.031,.031,.011,16)}ell(weapon,pbr(h.color,'metal',{roughness:.19,metalness:.46}),0,.24,0,.080,.115,.08);cyl(weapon,gold,0,.10,0,.052,.042,.11,24);for(let i=0;i<5;i++){let a=i*TAU/5;curveMesh(weapon,gold,[[Math.cos(a)*.033,.11,Math.sin(a)*.033],[Math.cos(a)*.11,.25,Math.sin(a)*.11],[Math.cos(a+.35)*.045,.39,Math.sin(a+.35)*.045]],.012,15)}}
 else if(p.weapon==='bell'){let rings=[[-.29,.15,.15],[-.26,.135,.135],[-.19,.099,.099],[-.10,.077,.077],[-.062,.061,.061]];add(weapon,shell(rings,0,56),gold,0,0,-.04);for(let yy of [-.29,-.25,-.09]){let rr=yy<-.24?.145:.075;let r=add(weapon,new T.TorusGeometry(rr,.008,8,48),border,0,yy,-.04);r.rotation.x=Math.PI/2;}for(let k=0;k<8;k++){let a=k*TAU/8;curveMesh(weapon,dark,[[Math.sin(a)*.128,-.25,Math.cos(a)*.128-.04],[Math.sin(a+.14)*.105,-.20,Math.cos(a+.14)*.105-.04],[Math.sin(a)*.082,-.12,Math.cos(a)*.082-.04]],.004,9)}ell(weapon,dark,0,-.28,-.04,.023,.042,.024);}
 else if(p.weapon==='songfan'){
  const fanMat=pbr(0xd8edf0,'silk',{side:T.DoubleSide,sheen:.85});let fan=new T.Group();fan.position.set(0,-.05,-.06);fan.rotation.z=-.26;weapon.add(fan);
  const disc=new T.CircleGeometry(.166,48);add(fan,disc,fanMat,0,.19,0);
  for(let r of [.168,.156])add(fan,new T.TorusGeometry(r,.005,7,60),border,0,.19,0);
  cyl(fan,beltMat,0,.023,0,.017,.018,.24,12);for(let j=0;j<7;j++){let a=-1.06+j*.353;curveMesh(fan,gold,[[0,.055,-.004],[Math.sin(a)*.095,.19+Math.cos(a)*.046,-.007],[Math.sin(a)*.147,.19+Math.cos(a)*.15,-.007]],.0026,14);}
  for(let j=0;j<5;j++){let a=j*TAU/5,pet=ell(fan,robe,Math.cos(a)*.036,.196+Math.sin(a)*.036,-.008,.024,.013,.003);pet.rotation.z=a;}ell(fan,gold,0,.196,-.012,.010,.010,.004);
 }
 else if(p.weapon==='array'){let d=add(weapon,new T.CylinderGeometry(.23,.26,.038,32),dark,0,-.11,-.17);d.rotation.x=Math.PI/2;for(let r of [.06,.115,.19,.235])add(weapon,new T.TorusGeometry(r,.007,8,48),gold,0,-.11,-.202);for(let j=0;j<16;j++){let a=j*TAU/16,x=Math.sin(a),y=Math.cos(a);curveMesh(weapon,gold,[[x*.124,-.11+y*.124,-.211],[x*.21,-.11+y*.21,-.211],[Math.sin(a+.08)*.19,-.11+Math.cos(a+.08)*.19,-.211]],.004,7)}ell(weapon,pbr(h.color,'metal'),0,-.11,-.23,.046,.046,.023);}
 if(p.weapon!=='sword'&&p.weapon!=='blade'&&h.id!=='han'&&weapon.children.length){
  const visual=new T.Group();for(const child of [...weapon.children]){weapon.remove(child);visual.add(child);}weapon.add(visual);
  if(p.weapon==='ring')visual.position.set(0,-.221,.132);
  else if(p.weapon==='staff'){visual.position.set(0,0,0);visual.rotation.z=.46;}
  else if(p.weapon==='bell')visual.position.set(0,.065,.04);
  else if(p.weapon==='songfan'){visual.position.set(0,.026,.06);visual.rotation.z=.10;}
  else if(p.weapon==='array')visual.position.set(0,-.16,.17);
 }
 if(heavy){body.scale.set(1.17,1.05,1.16)}else if(female){body.scale.set(.92,.97,.93)}
 const elbowL=jointedChain(armL,-.265),elbowR=jointedChain(armR,-.265),kneeL=jointedChain(leftLeg,-.38),kneeR=jointedChain(rightLeg,-.38);
 let lastTime=null,phase=0,runBlend=0,flyBlend=0;
 function update(t,speed,attack,fly,motion){
  let dt=lastTime===null?1/30:Math.min(.12,Math.max(0,t-lastTime));lastTime=t;
  runBlend=smooth(runBlend,fly?0:Math.min(1,speed/4.2),dt,13);flyBlend=smooth(flyBlend,fly?1:0,dt,10);
  phase+=dt*(6.8+4.8*runBlend);let a=Math.sin(phase),b=Math.cos(phase),f=flyBlend,r=runBlend;
  let idle=Math.sin(t*2.4),g=gesture(motion,attack),v=g.amount;
  let dl=-a*.68*r,dr=a*.68*r,el=-.20*r-.65*Math.max(0,a)*r,er=-.20*r-.65*Math.max(0,-a)*r,zl=-.13,zr=.13;
  dl+=.035*idle*(1-r);dr-=.035*idle*(1-r);el+=.045*idle;er-=.045*idle;
  if(f>.001){dl=dl*(1-f)+(.20+.12*Math.sin(t*3.4))*f;dr=dr*(1-f)+(.24-.12*Math.sin(t*3.4))*f;el=el*(1-f)-.25*f;er=er*(1-f)-.25*f;zl-=.40*f;zr+=.40*f;}
  switch(g.name){
   case'Attack':dr-=1.15*v;er-=.24+.52*Math.max(0,-v);zr+=.30*v;dl+=.22*v;break;
   case'Cast':dr-=1.38*v;er-=.26+.48*Math.max(0,-v);dl-=.55*v;el-=.36*v;zr+=.28*v;break;
   case'Guard':dl-=.72*v;dr-=.72*v;el-=.87*v;er-=.87*v;zl-=.17*v;zr+=.17*v;break;
   case'Array':dl-=.9*v;dr-=.9*v;zl-=.95*v;zr+=.95*v;el-=.32*v;er-=.32*v;break;
   case'Dash':dl+=.58*v;dr+=.58*v;zl-=.3*v;zr+=.3*v;break;
  }
  const set=(o,k,x)=>o.rotation[k]=smooth(o.rotation[k],x,dt,22);
  set(armL,'x',dl);set(armR,'x',dr);set(armL,'z',zl);set(armR,'z',zr);set(elbowL,'x',el);set(elbowR,'x',er);
  set(leftLeg,'x',a*.62*r+.12*f);set(rightLeg,'x',-a*.62*r+.12*f);set(leftLeg,'z',.117*f);set(rightLeg,'z',-.117*f);set(kneeL,'x',.72*Math.max(0,-b)*r+.17*f);set(kneeR,'x',.72*Math.max(0,b)*r+.17*f);
  set(body,'x',-.095*r-.13*f-(g.name==='Dash'?.19*v:0));set(body,'z',.038*a*r);set(body,'y',.055*a*r+(g.name==='Attack'?.18*v:g.name==='Cast'?.09*v:0));
  body.position.y=.018*(1-r)*(1-f)*idle+.04*Math.abs(b)*r+.16*f+.045*Math.sin(t*3.8)*f;
  set(cape,'x',-.3*r-.45*f+.074*Math.sin(t*4));set(cape,'z',.062*a*r+.035*Math.sin(t*2.5));
  object.userData.animation=g.name||(f>.5?'Flight':r>.15?'Run':'Idle');
 }
 return {object,body,armL,armR,elbowL,elbowR,leftLeg,rightLeg,kneeL,kneeR,cape,sword:weapon,update};
}
const TAU=Math.PI*2;const woodMat=c=>M(c,.79,.10);

// Existing roster stays intact. Use the true Blender asset for Han when ready.
export function makeHero3(h){
 if(h.id!=='han')return makeProceduralHero(h);
 const loaded=makeGlbHanli();if(loaded)return loaded;
 const fallback=makeProceduralHero(h);
 if(!globalThis.document)return fallback;
 let active=fallback;const wrapper=new T.Group();wrapper.add(fallback.object);
 const result={...fallback,object:wrapper,update(...args){active.update(...args)}};
 result.ready=loadHanli().then(asset=>{
  if(!asset)return false;
  const model=makeGlbHanli();if(!model)return false;
  wrapper.remove(fallback.object);wrapper.add(model.object);active=model;
  wrapper.userData.blenderGLB=true;wrapper.userData.modelRevision='hunyuan-v27-motion';result.body=model.body;result.sword=model.sword;
  return true;
 });
 return result;
}
