import * as T from './vendor/three.module.js';
import {BOSSES} from './wiki.js';
import {pbr} from './materials.js';
const M=(color,rough=.7,metal=.0,emissive=0)=>pbr(color,metal>.35?'metal':rough>.72?'leather':'stone',{roughness:rough,metalness:metal,emissive,emissiveIntensity:emissive?.48:0});
const geo={sphere:new T.SphereGeometry(1,16,12),head:new T.SphereGeometry(1,24,18),cone:new T.CylinderGeometry(.12,.2,1,12),cyl:new T.CylinderGeometry(1,1,1,12),box:new T.BoxGeometry(1,1,1)};
function add(group,geometry,m,x,y,z,sx=1,sy=1,sz=1){const o=new T.Mesh(geometry,m);o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=true;o.receiveShadow=true;group.add(o);return o;}
function sphere(g,m,x,y,z,sx,sy,sz){return add(g,geo.sphere,m,x,y,z,sx,sy,sz)}
function box(g,m,x,y,z,sx,sy,sz){return add(g,geo.box,m,x,y,z,sx,sy,sz)}
function cyl(g,m,x,y,z,r1,r2,h,n=12){return add(g,new T.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
function robeGeometry(){
 let v=[],uv=[],idx=[],rings=[[.05,.35],[.32,.29],[.61,.23],[.94,.21],[1.18,.29],[1.34,.27],[1.42,.14]],count=36;for(let r=0;r<rings.length;r++)for(let i=0;i<=count;i++){const a=i/count*Math.PI*2;const [y,rad]=rings[r],flare=(1+Math.sin(a*9)*(.08+(1-y/1.42)*.09));v.push(Math.sin(a)*rad*flare,y,Math.cos(a)*rad*.70*flare);uv.push(i/count,y/1.42)}for(let r=0;r<rings.length-1;r++)for(let i=0;i<count;i++){let a=r*(count+1)+i,b=a+count+1;idx.push(a,a+1,b,a+1,b+1,b)}let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}
const robeGeo=robeGeometry();
export function makeHero(h){
 const g=new T.Group(),body=new T.Group();g.add(body);
 let robe=M(h.robe,.82),silk=M(h.color,.55),dark=M(0x1a3032,.68),gold=M(0xcdaa65,.4,.62),skin=M(h.id==='man'?0xc39774:0xe2bba0,.84),hair=M(['white','fox','elder'].includes(h.hair)?0xbfcbd0:0x1a232a,.58),boots=M(0x202c2d,.82),silver=M(0xd1e9e3,.2,.88,0x6cbbb3);
 add(body,robeGeo,robe,0,.22,0);let hem=cyl(body,silk,0,.27,0,.36,.36,.07,36);hem.scale.z=.72;let belt=cyl(body,dark,0,1.02,0,.222,.23,.09,24);belt.scale.z=.77;let belt2=cyl(body,gold,0,1.006,0,.234,.234,.018,24);belt2.scale.z=.77;
 // distinct layered hanfu front lapels and cloth panels
 let lap1=box(body,silk,-.105,1.31,-.186,.12,.48,.035);lap1.rotation.z=-.43;let lap2=box(body,silk,.105,1.31,-.186,.12,.48,.036);lap2.rotation.z=.43;box(body,gold,0,1.01,-.193,.12,.07,.05);
 let sash=box(body,silk,-.16,.69,-.16,.12,.71,.035);sash.rotation.z=-.10;let sash2=box(body,gold,.17,.57,-.12,.025,.60,.02);sash2.rotation.z=.08;box(body,gold,0,.46,-.20,.035,.255,.035);
 // legs and boots are visible beneath robe
 const leftLeg=new T.Group(),rightLeg=new T.Group();leftLeg.position.set(-.115,.46,0);rightLeg.position.set(.115,.46,0);body.add(leftLeg,rightLeg);for(let leg of [leftLeg,rightLeg]){cyl(leg,dark,0,-.19,0,.072,.064,.36);box(leg,boots,0,-.38,-.055,.145,.14,.25)}
 // shoulder articulations, flared sleeve, arms and hands
 const armL=new T.Group(),armR=new T.Group();armL.position.set(-.29,1.47,0);armR.position.set(.29,1.47,0);body.add(armL,armR);
 for(let [arm,sgn] of [[armL,-1],[armR,1]]){arm.rotation.z=sgn*.10;let shoulder=sphere(arm,robe,0,-.045,0,.135,.18,.14);let sleeve=cyl(arm,robe,0,-.27,0,.10,.19,.45,14);sleeve.rotation.z=-sgn*.12;let trim=cyl(arm,silk,sgn*.027,-.485,0,.188,.185,.06,16);trim.rotation.z=-sgn*.12;cyl(arm,skin,sgn*.03,-.52,0,.063,.062,.15);sphere(arm,skin,sgn*.03,-.61,0,.074,.087,.064)}
 cyl(body,skin,0,1.64,0,.082,.105,.19);
 let skull=add(body,geo.head,skin,0,1.83,0,.185,.235,.176);let earL=sphere(body,skin,-.18,1.82,0,.033,.063,.035);let earR=sphere(body,skin,.18,1.82,0,.033,.063,.035);
 sphere(body,hair,0,1.90,.052,.194,.22,.185);
 // face plate overlays hair at front, sculpted nose & eyes
 sphere(body,skin,0,1.815,-.075,.145,.167,.11);sphere(body,skin,0,1.82,-.169,.026,.044,.025);
 let eye=M(0x182529,.5);for(let s of [-1,1]){sphere(body,eye,s*.065,1.868,-.170,.03,.010,.013);let brow=box(body,hair,s*.064,1.897,-.166,.061,.013,.013);brow.rotation.z=s*.11}
 sphere(body,M(0xad7a69,.7),0,1.769,-.167,.036,.008,.012);
 let fringe=sphere(body,hair,-.085,1.995,-.080,.12,.10,.11);fringe.rotation.z=-.45;let bun=sphere(body,hair,0,2.083,.018,.095,.11,.098);cyl(body,gold,0,2.055,0,.102,.104,.032);
 if(['long','veil','braid','fox','crown'].includes(h.hair)){
  let fall=sphere(body,hair,0,1.52,.14,.19,.43,.09);for(let s of [-1,1]){let a=sphere(body,hair,s*.163,1.70,-.015,.046,.24,.065);a.rotation.z=-s*.15;}
 }
 if(h.hair==='crown'){box(body,gold,0,2.08,-.05,.23,.075,.05);for(let s of [-1,1]){let pr=cyl(body,gold,s*.08,2.15,-.03,.01,.028,.16,7);pr.rotation.z=s*.25;sphere(body,silk,s*.13,1.93,-.04,.035,.035,.035)}}
 if(h.hair==='fox'){for(let s of [-1,1]){let ear=cyl(body,hair,s*.115,2.11,.018,.006,.073,.24,6);ear.rotation.z=-s*.35;let inner=cyl(body,M(0xdca7be),s*.115,2.105,-.02,.004,.035,.13,6);inner.rotation.z=-s*.35}}
 if(h.hair==='beard'||h.hair==='elder'||h.hair==='white'){let beard=sphere(body,hair,0,1.65,-.11,.105,.14,.074);let must=sphere(body,hair,0,1.77,-.18,.098,.025,.025)}
 if(h.hair==='veil'){let veil=M(h.color,.8);veil.transparent=true;veil.opacity=.62;sphere(body,veil,0,1.80,-.13,.145,.087,.04)}
 if(h.hair==='mask'){box(body,dark,.06,1.873,-.165,.13,.065,.04)}
 // animated cape with gold chain and back folds
 const cape=new T.Group();cape.position.set(0,1.48,.18);body.add(cape);const capeg=new T.BufferGeometry();let v=[],ids=[];for(let y=0;y<=12;y++)for(let x=0;x<=12;x++){let u=x/12*2-1,t=y/12,xx=u*(.18+.14*t),yy=-t*.94,zz=.04+.12*t+.035*Math.cos(u*12)*t;v.push(xx,yy,zz)}for(let y=0;y<12;y++)for(let x=0;x<12;x++){let i=y*13+x;ids.push(i,i+13,i+1,i+1,i+13,i+14)}capeg.setAttribute('position',new T.Float32BufferAttribute(v,3));capeg.setIndex(ids);capeg.computeVertexNormals();let cm=M(h.robe,.82);cm.side=T.DoubleSide;add(cape,capeg,cm,0,0,0);for(let x of [-.18,.18]){let strip=box(cape,gold,x,-.23,.085,.016,.48,.012);strip.rotation.z=x*.15}
 // sword: bevelled blade shape, ornamental guard, corded hilt
 const sword=new T.Group();sword.position.set(.045,-.615,-.015);armR.add(sword);sword.rotation.z=-.17;sword.rotation.x=-.12;
 let blade=new T.Shape();blade.moveTo(-.05,0);blade.lineTo(-.068,.20);blade.lineTo(-.045,.76);blade.lineTo(0,.98);blade.lineTo(.045,.76);blade.lineTo(.068,.20);blade.lineTo(.05,0);blade.closePath();let bg=new T.ExtrudeGeometry(blade,{depth:.022,bevelEnabled:true,bevelThickness:.010,bevelSize:.009,bevelSegments:1,steps:1});add(sword,bg,silver,0,-.03,0);box(sword,dark,0,-.15,0,.077,.16,.07);box(sword,gold,0,.005,0,.25,.04,.07);sphere(sword,silk,0,-.25,0,.052,.05,.05);sword.rotation.z=Math.PI*.84;
 if(h.id==='man'){body.scale.set(1.22,1.05,1.19)} 
 return {object:g,body,armL,armR,leftLeg,rightLeg,cape,sword,update(time,speed,attack,fly){let move=Math.min(1,speed/4);let sw=Math.sin(time*12)*move*.43;leftLeg.rotation.x=sw;rightLeg.rotation.x=-sw;body.position.y=fly?.18+Math.sin(time*4)*.055:Math.sin(time*12)*move*.032;armL.rotation.x=-sw*.55;armR.rotation.x=attack>0?-1.1+Math.sin(attack*14)*1.1:sw*.4;armR.rotation.z=attack>0?-.55+.9*Math.sin(attack*11):.12;cape.rotation.x=-move*.25+Math.sin(time*3.3)*.06;if(fly){leftLeg.rotation.x=-.2;rightLeg.rotation.x=.28;cape.rotation.x=-.4}g.scale.setScalar(1)}};
}
export function makeBeast(kind=0,boss=false,override=null){
 if(boss)return makeBoss(kind,override);
 const g=new T.Group(),body=new T.Group();g.add(body);
 let palette=[0x334b40,0x635041,0x5b3441,0x34475e,0x51778a,0x5e476e,0x6e6540,0x755d40],p=palette[kind%8],accent=[0x82dbb8,0xe7b270,0xe87470,0x91c6ff,0xb7e8ff,0xba85f2,0xf6c46f,0xf1d3a1][kind%8];let fur=M(p,.92),dark=M(0x29383e,.88),horn=M(0xb39877,.7),eye=new T.MeshBasicMaterial({color:accent}),glow=M(accent,.42,.25,accent);
 sphere(body,fur,0,.79,0,.43,.44,.68);sphere(body,dark,0,.79,-.38,.38,.39,.47);sphere(body,fur,0,1.02,-.70,.32,.31,.34);sphere(body,dark,0,.93,-.97,.235,.18,.31);sphere(body,dark,0,.93,-1.205,.13,.093,.075);
 for(let s of [-1,1]){let ear=cyl(body,fur,s*.21,1.30,-.69,.01,.115,.32,6);ear.rotation.z=s*.42;let horn1=cyl(body,horn,s*.22,1.35,-.58,.005,.093,.40,7);horn1.rotation.z=-s*.38; sphere(body,eye,s*.158,1.11,-.96,.055,.044,.036);sphere(body,glow,s*.33,.85,-.32,.13,.13,.13)}
 const legs=[];for(let s of [-1,1])for(let z of [-.36,.39]){let leg=new T.Group();leg.position.set(s*.28,.63,z);body.add(leg);cyl(leg,fur,0,-.225,0,.13,.10,.46,10);sphere(leg,dark,0,-.49,-.055,.15,.095,.21);legs.push(leg)}
 const tail=new T.Group();tail.position.set(0,.82,.56);body.add(tail);let tg=cyl(tail,fur,0,.04,.27,.04,.12,.54,10);tg.rotation.x=Math.PI/2;let tip=sphere(tail,glow,0,.11,.54,.08,.09,.13);
 if(boss){g.scale.setScalar(1.8);let core=sphere(body,glow,0,1.27,.0,.22,.17,.20);for(let i=0;i<6;i++){let a=i*Math.PI/3;let spike=cyl(body,horn,Math.sin(a)*.27,1.10+Math.cos(a)*.13,.2+i*.07,.01,.105,.35,6);spike.rotation.z=a*.3;}}
 return {object:g,body,legs,tail,update(t,walk,hit){for(let i=0;i<legs.length;i++)legs[i].rotation.x=Math.sin(t*9+i*Math.PI*.85)*Math.min(.6,walk*.2);tail.rotation.y=Math.sin(t*4)*.3;body.position.y=Math.sin(t*8)*Math.min(.08,walk*.018);body.rotation.z=hit>0?Math.sin(hit*26)*.08:0}};
}

// Original high-detail mythic creatures constructed as actual animated Three.js geometry.
// Wiki descriptions determine morphology; no imported or lifted anime mesh.
const detailGeo=new T.IcosahedronGeometry(1,1);
const scalesGeo=new T.IcosahedronGeometry(1,0);
const bossSurfaceCache=new Map();
function bossSurface(kind){if(bossSurfaceCache.has(kind))return bossSurfaceCache.get(kind);if(!globalThis.document?.createElement)return null;const canvas=document.createElement('canvas');canvas.width=canvas.height=256;const c=canvas.getContext('2d');c.fillStyle='#c5c3bc';c.fillRect(0,0,256,256);let seed=8129;const R=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);for(let i=0;i<4200;i++){let x=R()*256,y=R()*256;c.strokeStyle=R()>.5?'#f5f2dc44':'#33383938';c.lineWidth=.7+R()*.7;c.beginPath();c.moveTo(x,y);c.lineTo(x+(kind==='wolf'||kind==='lion'?R()*3-1:2),y+(kind==='wolf'||kind==='lion'?5+R()*7:R()*3));c.stroke()}if(kind==='dragon'||kind==='bird'||kind==='peacock'){for(let y=0;y<256;y+=15)for(let x=-15;x<256;x+=16){const xx=x+(Math.floor(y/15)%2)*8;const grad=c.createLinearGradient(xx,y,xx,y+15);grad.addColorStop(0,'#f9f7e9ba');grad.addColorStop(1,'#2c303593');c.fillStyle=grad;c.strokeStyle='#4749478c';c.lineWidth=.8;c.beginPath();c.moveTo(xx,y);c.quadraticCurveTo(xx+12,y+1,xx+8,y+14);c.quadraticCurveTo(xx+2,y+9,xx,y);c.fill();c.stroke()}}else if(kind==='toad'){for(let i=0;i<250;i++){let x=R()*256,y=R()*256,r=1+R()*5;const gr=c.createRadialGradient(x-r*.25,y-r*.3,.2,x,y,r);gr.addColorStop(0,'#eee3b7ab');gr.addColorStop(.65,'#7f6b5670');gr.addColorStop(1,'#271d1620');c.fillStyle=gr;c.beginPath();c.arc(x,y,r,0,6.283);c.fill()}}let tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(2,2);bossSurfaceCache.set(kind,tex);return tex;}
function ell(g,m,x,y,z,sx,sy,sz){return add(g,geo.head,m,x,y,z,sx,sy,sz)}
function limb(g,m,p,q,r1,r2,n=10){
 const a=new T.Vector3(...p),b=new T.Vector3(...q),v=b.clone().sub(a);
 const o=add(g,new T.CylinderGeometry(r2,r1,v.length(),n),m,...a.clone().add(b).multiplyScalar(.5).toArray());
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;
}
function spike(g,m,p,q,r=.085){return limb(g,m,p,q,r,.005,8)}
function talon(g,m,x,y,z,s=1){for(let j=-1;j<=1;j++)spike(g,m,[x+j*.07*s,y,z],[x+j*.09*s,y-.025*s,z-.20*s],.035*s)}
function scaleArmor(g,m,radius,cy,cz,n=10,ratio=.72){for(let i=0;i<n;i++){const a=i/n*Math.PI*2; const o=add(g,scalesGeo,m,Math.sin(a)*radius,cy+Math.cos(a)*radius*ratio,cz,radius*.28,radius*.19,radius*.31);o.rotation.z=-a;}}
function makeBoss(index,override=null){
 const b=override||BOSSES[index%8],g=new T.Group(),body=new T.Group();g.add(body);
 const coat=M(b.color,.74,.12),dark=M(new T.Color(b.color).multiplyScalar(.52),.88,.08),highlight=M(new T.Color(b.color).lerp(new T.Color(0xabb6af),.36),.52,.18),horn=M(0xc4b69b,.43,.23),glow=M(b.accent,.42,.2,b.accent),eyes=new T.MeshBasicMaterial({color:b.accent});
 const surface=bossSurface(b.shape);if(surface){coat.map=surface;coat.bumpMap=surface;coat.bumpScale=.042;highlight.map=surface;dark.map=surface}
 let moving=[],wings=[],tail=[],floating=0;g.scale.setScalar(1.34);
 if(b.shape==='dragon'){
  // Continuous curved serpent body from a centerline, with sculpted scale ridges and articulated neck.
  let curve = new T.CatmullRomCurve3([new T.Vector3(0,1.87,-.86),new T.Vector3(0,1.35,-.24),new T.Vector3(0,.46,.43),new T.Vector3(.63,.37,1.12),new T.Vector3(1.25,.38,1.42),new T.Vector3(1.65,.42,.91),new T.Vector3(1.46,.43,.29),new T.Vector3(.96,.40,.42),new T.Vector3(.85,.35,1.04),new T.Vector3(1.31,.45,1.78),new T.Vector3(1.87,.77,2.04)]);
  let tubular=64,radial=12,positions=[],indices=[],uv=[];let frames=curve.computeFrenetFrames(tubular,false);
  for(let i=0;i<=tubular;i++){let t=i/tubular,center=curve.getPointAt(t),r=.32*(1-Math.pow(t,2.2))+.035;for(let j=0;j<=radial;j++){let a=j/radial*Math.PI*2,rr=r*(1+.025*Math.cos(j*5));let p=center.clone().addScaledVector(frames.normals[i],Math.cos(a)*rr).addScaledVector(frames.binormals[i],Math.sin(a)*rr);positions.push(...p.toArray());uv.push(t*5,j/radial)}if(i)for(let j=0;j<radial;j++){let x=(i-1)*(radial+1)+j,y=i*(radial+1)+j;indices.push(x,y,x+1,x+1,y,y+1)}}
  let geoBody=new T.BufferGeometry();geoBody.setAttribute('position',new T.Float32BufferAttribute(positions,3));geoBody.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geoBody.setIndex(indices);geoBody.computeVertexNormals();coat.side=T.DoubleSide;add(body,geoBody,coat,0,0,0);
  for(let i=2;i<25;i++){let t=i/27,p=curve.getPointAt(t),r=.32*(1-t*t)+.035;let n=frames.normals[Math.round(t*tubular)],bb=frames.binormals[Math.round(t*tubular)];for(let j=0;j<8;j++){let a=j*Math.PI/4,v=p.clone().addScaledVector(n,Math.cos(a)*r*.94).addScaledVector(bb,Math.sin(a)*r*.94);let ob=add(body,scalesGeo,j%2===0?highlight:dark,...v.toArray(),r*.31,r*.23,r*.32);ob.rotation.y=a;}spike(body,highlight,[p.x,p.y+r*.7,p.z],[p.x,p.y+r+.23*(1-t),p.z+.08],r*.26)}
  const head=new T.Group();head.position.set(0,1.9,-.90);body.add(head);moving.push(head);
  ell(head,coat,0,0,-.12,.38,.33,.46);ell(head,dark,0,-.1,-.55,.26,.16,.35);ell(head,coat,0,.03,-.49,.28,.17,.35);ell(head,highlight,0,.17,-.35,.29,.11,.32);
  for(let side of [-1,1]){ell(head,eyes,side*.27,.08,-.40,.072,.038,.055);spike(head,horn,[side*.24,.12,.13],[side*.48,.61,.35],.115);spike(head,highlight,[side*.30,0,-.1],[side*.66,.22,.07],.12);for(let k=0;k<4;k++){spike(head,horn,[side*(.13+k*.025),-.12,-.7+k*.13],[side*(.15+k*.025),-.27,-.68+k*.13],.026)}limb(head,horn,[side*.20,-.02,-.70],[side*.68,.13,-1.02],.026,.012,7)}
  g.scale.setScalar(1.16);
 }else if(b.shape==='toad'){
  ell(body,coat,0,.67,.17,.90,.6,.77);ell(body,highlight,0,.64,-.42,.77,.47,.54);ell(body,dark,0,.44,-.71,.62,.12,.23);
  for(let side of [-1,1]){ell(body,coat,side*.60,.94,-.42,.30,.33,.28);ell(body,eyes,side*.66,1.05,-.61,.18,.12,.075);ell(body,dark,side*.67,1.06,-.66,.043,.10,.025);let front=new T.Group();front.position.set(side*.53,.43,-.45);body.add(front);moving.push(front);limb(front,coat,[0,0,0],[side*.20,-.21,-.19],.17,.11);ell(front,highlight,side*.20,-.26,-.27,.23,.11,.26);talon(front,horn,side*.20,-.26,-.42,1.4);let rear=new T.Group();rear.position.set(side*.61,.54,.36);body.add(rear);moving.push(rear);ell(rear,coat,side*.2,-.05,.11,.38,.40,.45);ell(rear,highlight,side*.29,-.33,-.07,.27,.15,.28);talon(rear,horn,side*.29,-.34,-.24,1.5);}
  for(let i=0;i<33;i++){let a=i*2.39996,t=(i%9)/9,xx=Math.sin(a)*.65*t,zz=Math.cos(a)*.64*t+.18,yy=.71+.58*Math.sqrt(Math.max(0,1-t*t));add(body,detailGeo,i%3?highlight:glow,xx,yy,zz,.10+(i%3)*.025,.09,.11)}
  g.scale.setScalar(1.5);
 }else if(b.shape==='bird'||b.shape==='peacock'){
  const isPeacock=b.shape==='peacock';ell(body,coat,0,1.06,.02,.44,.51,.71);ell(body,highlight,0,1.25,-.40,.34,.49,.44);limb(body,coat,[0,1.2,-.29],[0,1.93,-.58],.27,.15);ell(body,highlight,0,1.96,-.63,.23,.23,.29);
  spike(body,horn,[0,1.93,-.79],[0,1.86,-1.25],.13);
  for(let side of [-1,1]){ell(body,eyes,side*.18,2.0,-.79,.054,.045,.048);limb(body,horn,[side*.24,.87,.12],[side*.27,.34,-.03],.07,.043);talon(body,horn,side*.27,.30,-.03,1.1);
   const wing=new T.Group();wing.position.set(side*.36,1.26,.11);body.add(wing);wings.push(wing);ell(wing,coat,side*.53,.02,.08,.79,.18,.41);for(let j=0;j<11;j++){let l=.69+j*.10,xx=side*(.40+j*.12),zz=.12+j*.066,ob=ell(wing,j%3?coat:highlight,xx,-.04,zz,.10,.082,l*.40);ob.rotation.y=side*(.35+j*.055);let p=spike(wing,j%2?highlight:dark,[xx,-.02,zz],[xx+side*.2,-.04,zz+l*.56],.10);}}
  if(isPeacock){let colors=[0xb181d6,0x4aa4a4,0x7bb772,0xe4be5f,0xa95775];for(let i=0;i<15;i++){let a=(i-7)*.14,top=[Math.sin(a)*2.2,1.05+Math.cos(a)*2.12,1.23],m=M(colors[i%5],.49,.28);let f=limb(body,m,[0,.91,.38],top,.035,.015,8);ell(body,m,top[0],top[1],top[2],.23,.36,.075);ell(body,glow,top[0],top[1],top[2]-.082,.10,.16,.049);ell(body,dark,top[0],top[1],top[2]-.12,.040,.067,.025)}}
  else{for(let i=0;i<7;i++)spike(body,highlight,[(i-3)*.10,.98,.53],[(i-3)*.23,1.06,1.58],.11)}
  for(let i=-1;i<=1;i++)spike(body,highlight,[i*.08,2.09,-.53],[i*.11,2.40,-.40],.044);
  floating=isPeacock?.06:.28;g.scale.setScalar(1.28);
 }else{
  let lion=b.shape==='lion';ell(body,coat,0,.97,.1,.54,.52,.94);ell(body,dark,0,1.06,-.49,.62,.60,.55);ell(body,coat,0,1.35,-.87,.40,.39,.39);ell(body,highlight,0,1.23,-1.13,.31,.23,.43);ell(body,dark,0,1.25,-1.49,.19,.105,.077);
  for(let side of [-1,1]){ell(body,eyes,side*.285,1.44,-1.07,.073,.047,.052);spike(body,coat,[side*.25,1.60,-.78],[side*.36,2.02,-.69],.16);spike(body,horn,[side*.28,1.57,-.64],[side*.53,2.10,-.36],lion?.115:.042);for(let z of [-.60,.58]){let leg=new T.Group();leg.position.set(side*.37,.82,z);body.add(leg);moving.push(leg);ell(leg,coat,0,-.13,.03,.17,.30,.18);limb(leg,highlight,[0,-.20,.02],[0,-.60,-.03],.12,.09);ell(leg,dark,0,-.66,-.08,.15,.10,.23);talon(leg,horn,0,-.64,-.25,1.2);}}
  for(let i=0;i<18;i++){let a=i*Math.PI*2/18;let x=Math.sin(a)*.50,y=1.15+Math.cos(a)*.46;spike(body,i%3?highlight:coat,[x,y,-.55],[x*1.28,y+.16,-.15],.13)}
  let tg=new T.Group();tg.position.set(0,1.03,.91);body.add(tg);tail.push(tg);limb(tg,coat,[0,0,0],[.12,.36,.58],.14,.10);limb(tg,coat,[.12,.36,.58],[.25,.42,1.10],.10,.05);ell(tg,highlight,.25,.42,1.10,.15,.13,.25);
  if(lion)for(let j=0;j<5;j++)scaleArmor(body,highlight,.50,1.0,.12+j*.15,9,.74);
 }
 // low-profile ground shadow and animated skill aura.
 const shadow=new T.Mesh(new T.CircleGeometry(1.15,32),new T.MeshBasicMaterial({color:0x000d12,transparent:true,opacity:.2,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.015;g.add(shadow);
 return {object:g,body,update(t,walk,hit){let f=Math.min(.65,walk*.15);moving.forEach((m,i)=>{m.rotation.x=Math.sin(t*7+i*Math.PI)*f*(b.shape==='dragon'?.20:.82);m.rotation.z=Math.sin(t*3+i)*f*.065;});wings.forEach((w,i)=>{w.rotation.z=Math.sin(t*5)*(.24+f)*(i===0?-1:1);});tail.forEach(o=>o.rotation.y=Math.sin(t*3)*.26);body.position.y=floating+Math.sin(t*5)*(.025+floating*.42+f*.07);body.rotation.z=hit>0?Math.sin(hit*26)*.045:0;}};
}
