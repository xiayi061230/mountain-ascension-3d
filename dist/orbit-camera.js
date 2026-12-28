// Input routing + 3D orbit math shared by mobile and desktop.
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
export const VIEW_LIMITS=Object.freeze({pitchMin:-.58,pitchMax:1.17,zoomMin:5.8,zoomMax:22,defaultPitch:.30,defaultZoom:10});
export const angleWrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const easeAngle=(a,b,dt,rate=27)=>a+angleWrap(b-a)*(1-Math.exp(-Math.max(0,dt)*rate));
export function sensitivity(v){return clamp(Number.isFinite(+v)?+v:1,.55,1.9)}
// Right-half touches are reserved for camera input, never ground pathfinding.
// A left-side short tap still selects a destination; desktop supports drag and click everywhere.
export function cameraPointerRole({mobile,clientX,left,width,button=0}){
 if(!mobile)return button===0||button===2?'view':'ignore';
 return clientX>=left+width*.5?'view':'ground';
}
export function createOrbitGesture(){
 const touches=new Map();let primary=null,drag=false,hadPinch=false,lastDistance=0;
 const reset=()=>{const ids=[...touches.keys()];touches.clear();primary=null;drag=false;hadPinch=false;lastDistance=0;return ids};
 function begin({id,x,y,role,button=0,mobile=false}){
  if(role==='ignore'||touches.has(id))return false;
  if(role==='ground'&&touches.size)return false;
  if(touches.size>=2)return false;
  // A second touch participates in zoom only if both started on the camera side.
  if(touches.size&&(!mobile||role!=='view'||touches.get(primary)?.role!=='view'))return false;
  touches.set(id,{id,x,y,sx:x,sy:y,role,button,mobile});
  if(primary===null){primary=id;drag=false;hadPinch=false}
  else{hadPinch=true;drag=true;const [a,b]=touches.values();lastDistance=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  return true;
 }
 function move(id,x,y){
  const p=touches.get(id);if(!p)return null;
  let dx=x-p.x,dy=y-p.y;p.x=x;p.y=y;
  if(touches.size===2){let [a,b]=touches.values(),d=Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),scale=lastDistance/d;lastDistance=d;return {zoomScale:scale,drag:true}}
  if(id!==primary)return null;
  if(p.role==='ground'){if(Math.hypot(x-p.sx,y-p.sy)>7)drag=true;return null;}
  const threshold=p.mobile?3.5:5;
  if(!drag&&Math.hypot(x-p.sx,y-p.sy)>=threshold){drag=true;dx=x-p.sx;dy=y-p.sy;}
  if(!drag)return null;
  return {dx,dy,drag:true,zoomScale:1};
 }
 function end(id,{cancel=false}={}){
  const p=touches.get(id);if(!p)return null;
  // A camera-side tap on touch must be inert, a short desktop left click still walks.
  let pick=!cancel&&!drag&&!hadPinch&&p.button===0&&(p.role==='ground'||!p.mobile)&&id===primary;
  touches.delete(id);
  if(touches.size){primary=touches.keys().next().value;drag=true;hadPinch=true;lastDistance=0}
  else{primary=null;drag=false;hadPinch=false;lastDistance=0}
  return {pick};
 }
 return {begin,move,end,reset,has:id=>touches.has(id),get active(){return touches.size>0},get count(){return touches.size}};
}
export function orbitDelta(view,event,sens=1){
 const k=sensitivity(sens);
 return {yaw:angleWrap(view.yaw-(event.dx||0)*.0085*k),pitch:clamp(view.pitch+(event.dy||0)*.0062*k,VIEW_LIMITS.pitchMin,VIEW_LIMITS.pitchMax),zoom:clamp(view.zoom*(event.zoomScale||1),VIEW_LIMITS.zoomMin,VIEW_LIMITS.zoomMax)};
}
// Continuous 360-degree orbit around the character. Ground/trees/temple collision
// shorten the boom, never invert it or teleport through the character.
export function orbitPose({anchor,yaw,pitch,zoom,flightBonus=0,trial=false,ground,obstacles=[]}){
 pitch=clamp(pitch,VIEW_LIMITS.pitchMin,VIEW_LIMITS.pitchMax);
 const radius=(trial?Math.min(zoom,10.8):zoom)+flightBonus;
 const dirX=Math.sin(yaw),dirZ=Math.cos(yaw),horizontal=Math.cos(pitch)*radius;
 const pivotY=anchor.y+1.40;
 let ax=dirX*horizontal,az=dirZ*horizontal,ay=Math.sin(pitch)*radius;
 let x=anchor.x+ax,z=anchor.z+az;
 const minimum=ground(x,z)+.68;
 let groundLift=Math.max(0,minimum-(pivotY+ay));
 let rawY=pivotY+ay+groundLift,cut=1;
 const ls=ax*ax+az*az,hlen=Math.sqrt(ls);
 // Radial collision tests consistent with the existing game's obstacle list.
 for(const ob of obstacles){
  const t=((ob.x-anchor.x)*ax+(ob.z-anchor.z)*az)/(ls||1);
  if(t<.04||t>1.18)continue;
  // Foliage between the hero and camera is handled by the world visibility pass;
  // only collide if the lens itself would be inside a physical trunk.
  if(ob.isTree&&(t<.83||Math.hypot(x-ob.x,z-ob.z)>ob.r+.34))continue;
  const perp=Math.hypot(anchor.x+ax*t-ob.x,anchor.z+az*t-ob.z),rr=(ob.isTree?ob.r:(ob.cameraR||ob.r))+.25;
  if(perp>=rr)continue;
  const y=pivotY+(rawY-pivotY)*clamp(t,0,1);
  if(Number.isFinite(ob.cameraMinY)&&y<ob.cameraMinY-.25)continue;
  if(Number.isFinite(ob.cameraMaxY)&&y>ob.cameraMaxY+.30)continue;
  cut=Math.min(cut,Math.max(.20,t-Math.sqrt(Math.max(0,rr*rr-perp*perp))/Math.max(.001,hlen)-.035));
 }
 // Prevent the lens from tunnelling into a nearby hillside; elevation of
 // a low orbit is raised to the closest clear point.
 for(let i=1;i<=10;i++){
  const t=i/10*cut,px=anchor.x+ax*t,pz=anchor.z+az*t;
  const lineY=pivotY+(rawY-pivotY)*t;
  if(ground(px,pz)+.35>lineY){cut=Math.min(cut,Math.max(.20,t-.075));break;}
 }
 x=anchor.x+ax*cut;z=anchor.z+az*cut;
 let y=Math.max(pivotY+(rawY-pivotY)*cut,ground(x,z)+.68);
 // When ground prevents an upward-looking orbit, lift gaze instead of clipping below world.
 const gazeLift=pitch<0?Math.min(6.0,Math.max(groundLift,y-(pivotY+ay*cut))):0;
 const lead=1.15*Math.cos(pitch);
 return {x,y,z,targetX:anchor.x-dirX*lead,targetY:pivotY+gazeLift,targetZ:anchor.z-dirZ*lead,cut,pitch};
}
