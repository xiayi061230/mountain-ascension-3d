// Wind-thunder wings: independent mesh based on the animated series' bronze/teal
// feather arrays and avian heads (see art/wing-references.txt). Not an official mesh.
import * as T from './vendor/three.module.js';
import {pbr} from './materials.js';
const V=(x,y,z)=>new T.Vector3(x,y,z),mix=(a,b,t)=>a.clone().lerp(b,t);
const wingMat=pbr(0xffffff,'metal',{vertexColors:true,metalness:.71,roughness:.28,clearcoat:.38,clearcoatRoughness:.24,side:T.DoubleSide});
const bronze=pbr(0xb98a42,'metal',{metalness:.84,roughness:.32}),darkGold=pbr(0x76512c,'metal',{metalness:.78,roughness:.39}),edgeGold=pbr(0xe0b871,'metal',{metalness:.85,roughness:.22}),eyeMat=new T.MeshPhysicalMaterial({color:0x8ef3ff,emissive:0x49c5ff,emissiveIntensity:.8,metalness:.28,roughness:.18}),navy=pbr(0x15506e,'metal',{metalness:.68,roughness:.33});
let meshDetail=1;
const pal={
 primary:[0x927249,0x126384,0x0b324d],
 teal:[0xb99a59,0x168caf,0x174762],
 bronze:[0x896131,0xb58a55,0x70472e],
 gold:[0xb18b50,0xe2bf73,0x8d652c]
};
function tube(points,r,mat,seg){return new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),seg||Math.max(8,points.length*3),r,5,false),mat)}
function ell(parent,mat,pos,scale){let m=new T.Mesh(new T.SphereGeometry(1,24,16),mat);m.position.copy(pos);m.scale.set(...scale);m.castShadow=true;parent.add(m);return m}
function path(a,b,c,d){return new T.CubicBezierCurve3(V(...a),V(...b),V(...c),V(...d));}
// Each curved feather consists of two closed cambered surfaces, sculpted center
// shaft and oblique barb ridges. Different palettes across the rows reproduce the
// teal/bronze banding and hooked, pointed outer remiges in the animation.
function feather(curve,width,kind,seed,side){
 const R=Math.max(7,Math.round((kind==='primary'?18:kind==='gold'?10:12)*meshDetail)),C=meshDetail===1?(kind==='primary'?8:6):(kind==='primary'?6:4),positions=[],uv=[],colors=[],idx=[],N=(R+1)*(C+1),base=new T.Color(pal[kind][0]),mid=new T.Color(pal[kind][1]),tip=new T.Color(pal[kind][2]);
 let ribPoints=[];
 for(let layer=0;layer<2;layer++)for(let j=0;j<=R;j++){
  let t=j/R,ct=curve.getPoint(t),d=curve.getTangent(t),lateral=V(-d.y,d.x,0).normalize();
  let profile=Math.pow(Math.sin(Math.PI*t),kind==='primary'?.68:.50)*(kind==='primary'?(1.05-.14*t):(.75+.44*t));
  for(let i=0;i<=C;i++){
   let u=i/C*2-1,serration=Math.abs(u)>.73?Math.sin(t*82+seed)*.013:0;
   let h=.018*Math.sin(Math.PI*t)*(1-u*u)+.009*Math.cos((t-.17*Math.abs(u))*Math.PI*32)*Math.sin(Math.PI*t)*Math.abs(u);
   let centerRidge=.023*Math.max(0,1-Math.abs(u)*3.7)*Math.sin(t*Math.PI);
   let q=ct.clone().addScaledVector(lateral,u*width*(profile+serration));q.z+=(layer===0?1:-1)*(.006+h+centerRidge);
   positions.push(q.x,q.y,q.z);uv.push(i/C,t);
   let c=t<.31?mix(base,mid,t/.31):mix(mid,tip,(t-.31)/.69);
   let band=.90+.10*Math.sin(t*76-u*Math.sign(u)*3.1+seed);
   c.multiplyScalar(band*(.88+.12*(1-Math.abs(u))));
   if(Math.abs(u)<.13)c.lerp(new T.Color(kind==='primary'||kind==='teal'?0x52a7c0:0xecd08c),.44);
   if(Math.abs(u)>.87)c.lerp(new T.Color(kind==='primary'?0x0b384e:0x73502c),.38);
   colors.push(c.r,c.g,c.b);
  }
 }
 for(let l=0;l<2;l++)for(let j=0;j<R;j++)for(let i=0;i<C;i++){let a=l*N+j*(C+1)+i,b=a+C+1;if(l===0)idx.push(a,b,a+1,a+1,b,b+1);else idx.push(a,a+1,b,a+1,b+1,b)}
 for(let j=0;j<R;j++)for(let i of [0,C]){let a=j*(C+1)+i,b=a+C+1;idx.push(a,a+N,b,a+N,b+N,b)}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(idx);g.computeVertexNormals();
 let feather=new T.Mesh(g,wingMat);feather.castShadow=feather.receiveShadow=true;
 // raised central vane taper; metal fiber highlighted on both visible surfaces.
 for(let t of [.02,.22,.43,.65,.82,.97]){let q=curve.getPoint(t);q.z+=.024*Math.sin(t*Math.PI)+.007;ribPoints.push(q);}
 feather.add(tube(ribPoints,kind==='primary'?.0048:.0031,kind==='primary'||kind==='teal'?navy:edgeGold,12));return feather
}
function birdHead(pivot,s){
 // A sculptural golden raptor head at the root joint, with crest, eye socket,
 // hooked beak and stepped neck plates, instead of the old spherical clasp.
 const g=new T.Group();g.position.set(s*.45,.64,.095);pivot.add(g);g.name='雷鹏骨翅 · 金铜神禽首';
 ell(g,darkGold,V(s*.008,-.07,.045),[.14,.19,.11]);
 ell(g,bronze,V(s*.02,.055,.035),[.153,.126,.111]);
 ell(g,edgeGold,V(-s*.07,.064,-.005),[.088,.093,.105]);
 for(let side of [-1,1]){
  // Eye inset on front and rear sides, strong hood ridge.
  const z=side*.110;
  ell(g,darkGold,V(-s*.066,.062,z),[.047,.029,.015]);
  ell(g,eyeMat,V(-s*.073,.066,z+side*.008),[.017,.011,.009]);
  g.add(tube([V(-s*.111,.088,z),V(-s*.059,.104,z+side*.005),V(s*.016,.085,z)],.012,edgeGold,10));
 }
 // Integral tightly-curved hooked raptor beak; tapered cross-sections.
 const rings=[[-.075,.048,.059,.055],[-.133,.033,.056,.043],[-.183,.004,.043,.032],[-.213,-.034,.028,.021],[-.195,-.067,.009,.006]],pts=[],ix=[],N=12;
 for(let j=0;j<rings.length;j++){let [x,y,ry,rz]=rings[j];for(let i=0;i<N;i++){let a=i/N*Math.PI*2;pts.push(s*x,y+ry*Math.cos(a),rz*Math.sin(a));if(j){let u=(j-1)*N+i,v=(j-1)*N+(i+1)%N,w=j*N+i,k=j*N+(i+1)%N;ix.push(u,v,w,v,k,w)}}}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(ix);geo.computeVertexNormals();let beak=new T.Mesh(geo,edgeGold);beak.material.side=T.DoubleSide;g.add(beak);
 // Carved overlapping crest and neck armor, following the bird motif.
 for(let i=0;i<9;i++){let q=i/8;const c=path([s*(.015+.018*i),.09-.003*i,.038],[s*(.07+.022*i),.18-.012*i,.032],[s*(.13+.023*i),.17-.014*i,.04],[s*(.20+.020*i),.10-.018*i,.075]);g.add(feather(c,.034-.0015*i,'gold',i,s));}
 for(let row=0;row<3;row++)for(let i=0;i<6;i++){
  let t=i/5,z=(t-.5)*.17,x=s*(.015+row*.038),y=-.01-row*.061;
  g.add(feather(path([x,y,z],[x+s*.048,y-.03,z],[x+s*.083,y-.06,z],[x+s*.121,y-.12,z]),.035,'gold',i+row*6,s));
 }
}
// Merge feather detail into material-specific batches while retaining articulated roots.
function batchWing(pivot){
 pivot.updateMatrixWorld(true);const inv=pivot.matrixWorld.clone().invert(),batches=new Map(),remove=[];
 pivot.traverse(o=>{if(!o.isMesh)return;const m=o.material,g=o.geometry,a=g.attributes;if(!a.position)return;let b=batches.get(m);if(!b){b={p:[],n:[],u:[],c:[],i:[]};batches.set(m,b)}
 const mat=new T.Matrix4().multiplyMatrices(inv,o.matrixWorld),norm=new T.Matrix3().getNormalMatrix(mat),start=b.p.length/3,v=new T.Vector3(),n=new T.Vector3();
 for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(mat);b.p.push(v.x,v.y,v.z);if(a.normal)n.fromBufferAttribute(a.normal,i).applyMatrix3(norm).normalize();else n.set(0,1,0);b.n.push(n.x,n.y,n.z);b.u.push(a.uv?a.uv.getX(i):0,a.uv?a.uv.getY(i):0);if(m.vertexColors)b.c.push(a.color?a.color.getX(i):1,a.color?a.color.getY(i):1,a.color?a.color.getZ(i):1)}
 if(g.index){for(let i=0;i<g.index.count;i++)b.i.push(start+g.index.getX(i))}else for(let i=0;i<a.position.count;i++)b.i.push(start+i);remove.push(o)});
 for(let o of remove){o.parent?.remove(o);o.geometry.dispose()}
 for(let [m,b] of batches){let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('normal',new T.Float32BufferAttribute(b.n,3));geo.setAttribute('uv',new T.Float32BufferAttribute(b.u,2));if(m.vertexColors)geo.setAttribute('color',new T.Float32BufferAttribute(b.c,3));geo.setIndex(b.i);let mesh=new T.Mesh(geo,m);mesh.castShadow=mesh.receiveShadow=true;pivot.add(mesh)}
}
export function makeFengleiWings(detail=true){
 const prior=meshDetail;meshDetail=detail?1:.78;const root=new T.Group(),wings=[],arcs=[];root.name='风雷翅 · 金铜鹏首 · 蓝青镀鳞 · 多层主羽';
 for(const s of [-1,1]){
  const p=new T.Group();p.position.set(s*.13,.04,.13);root.add(p);wings.push([p,s]);const side=(x,y,z)=>[s*x,y,z];
  const spine=[V(0,.02,.02),V(s*.24,.31,.07),V(s*.49,.63,.13),V(s*.99,.79,.23),V(s*1.55,.73,.34),V(s*1.89,.50,.38)];
  p.add(tube(spine,.047,darkGold,28));p.add(tube(spine.map(v=>v.clone().add(V(0,.032,-.027))),.016,edgeGold,28));
  // Long outer blade feathers: tapered, backswept, dark blue with bronze roots.
  for(let i=0;i<18;i++){let t=i/17;
   let ax=.24+1.41*t,ay=.23+.50*Math.sin(t*Math.PI*.63),az=.06+.24*t;
   let bx=.62+2.00*t,by=-.92+.56*t+.88*t*t,bz=.28+.19*t;
   let c=path(side(ax,ay,az),side(ax+.17,ay-.33,az+.045),side(bx-.24,by+.10,bz-.05),side(bx,by,bz));
   p.add(feather(c,.081+.041*Math.sin(t*Math.PI),'primary',i,s));
  }
  // Four deliberately overlapping shield-feather rows: cyan, copper, blue and gold.
  const rows=[
   {n:17,k:'teal',a:.22,b:1.55,dy:.37,length:.75,w:.094,z:.00},
   {n:16,k:'bronze',a:.24,b:1.40,dy:.43,length:.56,w:.085,z:-.030},
   {n:15,k:'teal',a:.24,b:1.20,dy:.52,length:.40,w:.074,z:-.058},
   {n:13,k:'gold',a:.20,b:.94,dy:.59,length:.31,w:.067,z:-.082}];
  for(let row=0;row<rows.length;row++){let q=rows[row];for(let i=0;i<q.n;i++){
   let t=i/(q.n-1),x=q.a+(q.b-q.a)*t,y=.10+q.dy*Math.sin(t*Math.PI*.70)+row*.052,z=.05+.18*t+q.z;
   // Smaller coverts overlap the long main feathers; alternating strata are sculpted.
   let c=path(side(x,y,z),side(x+.14,y-.14,z+.02),side(x+.25+q.length*t*.37,y-q.length*.74,z+.07),side(x+.29+q.length*t*.50,y-q.length*(.88-.28*t),z+.083));
   p.add(feather(c,q.w*(1-.14*t),q.k,i+row*17,s));
  }}
  // The animated prop has overlapping teal-and-copper scale feathers on the rear face as well.
  // Rear flight camera should never show only a single flat layer of blue primaries.
  const rear=[
   {n:16,k:'teal',a:.21,b:1.47,y:.29,L:.73,w:.092,z:.19},
   {n:15,k:'bronze',a:.23,b:1.37,y:.41,L:.55,w:.080,z:.23},
   {n:14,k:'teal',a:.23,b:1.17,y:.49,L:.40,w:.070,z:.25},
   {n:11,k:'gold',a:.24,b:.88,y:.60,L:.28,w:.061,z:.28}];
  for(let row=0;row<rear.length;row++){let q=rear[row];for(let i=0;i<q.n;i++){
   let t=i/(q.n-1),x=q.a+(q.b-q.a)*t,y=q.y*Math.sin(t*Math.PI*.70)+.10+row*.027,z=q.z+.17*t;
   const c=path(side(x,y,z),side(x+.14,y-.13,z+.027),side(x+.22+q.L*t*.25,y-q.L*.63,z+.12),side(x+.29+q.L*t*.44,y-q.L*(.93-.26*t),z+.14));
   p.add(feather(c,q.w*(1-.13*t),q.k,60+i+row*14,s));
  }}
  birdHead(p,s);
  for(let j=0;j<4;j++)p.add(tube([V(s*.00,.03,.015),V(s*.17,.18+j*.025,.035),V(s*.37,.42+j*.035,.08),V(s*.53,.55+j*.014,.113)],.014-j*.002,j===0?edgeGold:bronze,12));
  batchWing(p);
  // Bright golden divine thunder + cyan wind electric arcs run along the actual feathers.
  for(let i=0;i<7;i++){
   let pos=new Float32Array(19*3),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));const line=new T.Line(g,new T.LineBasicMaterial({color:i%3===0?0xffd891:0x82e5ff,transparent:true,opacity:.75,depthWrite:false,blending:T.AdditiveBlending}));line.frustumCulled=false;p.add(line);arcs.push({line,s,i});
  }
 }
 root.userData.wings=wings;root.userData.arcs=arcs;animateFenglei(root,0,1);meshDetail=prior;return root
}
export function animateFenglei(root,t,life=1){
 for(let [w,s] of root.userData.wings){w.rotation.y=s*(.13+Math.sin(t*7.6)*.12);w.rotation.z=s*(.045+Math.cos(t*8.6)*.16);w.rotation.x=-.08+Math.sin(t*9.2)*.08;}
 for(let {line,s,i} of root.userData.arcs){const a=line.geometry.attributes.position;const phase=t*11+i*2.7;
  for(let j=0;j<a.count;j++){let q=j/(a.count-1),x=s*(.12+(1.74+i*.07)*q),y=.10+.52*Math.sin(q*2.0)+.14*Math.sin(q*8.5+i)+.040*Math.sin(phase+j*9.3),z=.08+.32*q+.12*Math.cos(i+q*4)+.045*Math.sin(phase+j*7.7);a.setXYZ(j,x,y,z)}
  a.needsUpdate=true;line.material.opacity=(.28+.58*Math.sin(t*17+i*2)**2)*Math.min(1,life*5);line.visible=Math.sin(t*21+i*2.1)>-.50;
 }
}

// Instance-only coloration. The ordinary blue/bronze wings and the model gallery
// retain their own materials; no shared material is modified.
export function setFengleiBlood(root,on){
 if(!root||root.userData.blood===on)return;
 let state=root.userData.bloodMeshes;
 if(!state){state=[];root.traverse(o=>{if(!o.isMesh)return;const regular=o.material,tinted=regular.clone();tinted.color?.lerp(new T.Color(0xf27961),.58);if(tinted.emissive){tinted.emissive.setHex(0xb7211e);tinted.emissiveIntensity=.48}state.push({o,regular,tinted})});root.userData.bloodMeshes=state}
 root.userData.blood=on;
 for(const {o,regular,tinted} of state)o.material=on?tinted:regular;
 for(const {line,i} of root.userData.arcs||[])line.material.color.setHex(on?(i%3===0?0xffd59b:0xff665c):(i%3===0?0xffd891:0x82e5ff));
}
