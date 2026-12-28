import {regions,zones,MAP_WIDTH,height,terrainColor} from './world.js';
import {SEA_SECTORS,inOuterSea} from './sea-beasts.js';
import {WORLD_SCALE,WORLD_METRES,SEA_BOUNDS,getTravelNodes,closestArray,distanceText,DESERT_SITES,desertRegion,closestDesertSite} from './world-scale.js';
const HALF=MAP_WIDTH/2,TAU=Math.PI*2;
export const mapRatio=v=>(v+HALF)/MAP_WIDTH;
export const mapCoord=r=>Math.max(-WORLD_METRES,Math.min(WORLD_METRES,r*MAP_WIDTH-HALF));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function geographicName(x,z){
 if(inOuterSea(x,z))return '外星海';
 if(desertRegion(x,z)&&height(x,z)>.35){let s=closestDesertSite({x,z});return Math.hypot(s.x-x,s.z-z)<160?'天沙大陆 · '+s.name:'天沙大陆';}
 const q=zones.reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b);
 if(Math.hypot(q.x-x,q.z-z)<31)return q.name;
 const zone=regions.reduce((a,b)=>Math.hypot(a.x-x,a.z-z)<Math.hypot(b.x-x,b.z-z)?a:b);return height(x,z)<.35&&Math.hypot(zone.x-x,zone.z-z)>78*WORLD_SCALE?'无名海域':zone.name;
}
export const mapImage=typeof Image==='function'?new Image():null;
if(mapImage)mapImage.src='art/maps/world-topographic.png';
const loaded=()=>mapImage?.complete&&mapImage.naturalWidth>0;
let localPatch=null;
// At kilometre/meter zoom, sample actual local height and terrain colour, not blurry enlargement of atlas.
function drawLocalTerrain(c,w,h,cx,cz,span){
 if(!globalThis.document?.createElement)return false;
 const step=Math.max(8,span/9),x0=Math.round(cx/step)*step,z0=Math.round(cz/step)*step,pad=step*2,cover=span+pad;
 const key=[x0,z0,Math.round(span)].join('/');
 if(!localPatch||localPatch.key!==key){
  const n=40,can=document.createElement('canvas');can.width=can.height=n;const ct=can.getContext('2d'),img=ct.createImageData(n,n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let x=x0+(i/(n-1)-.5)*cover,z=z0+(j/(n-1)-.5)*cover,y=height(x,z),color=terrainColor(x,z,y,undefined,true),off=(j*n+i)*4;
   if(y<.35){img.data[off]=26;img.data[off+1]=67;img.data[off+2]=86;}
   else{let slope=Math.max(-.18,Math.min(.18,(height(x+1,z)-y)*.06));img.data[off]=Math.round(Math.min(1,Math.max(0,color.r)**.455*(1+slope))*255);img.data[off+1]=Math.round(Math.min(1,Math.max(0,color.g)**.455*(1+slope))*255);img.data[off+2]=Math.round(Math.min(1,Math.max(0,color.b)**.455*(1+slope))*255);}
   img.data[off+3]=255;
  }
  ct.putImageData(img,0,0);localPatch={key,can,x0,z0,cover};
 }
 const p=localPatch,n=p.can.width,sw=span/p.cover*n,sx=(cx-span*.5-p.x0+p.cover*.5)/p.cover*n,sy=(cz-span*.5-p.z0+p.cover*.5)/p.cover*n;
 c.imageSmoothingEnabled=true;c.drawImage(p.can,sx,sy,sw,sw,0,0,w,h);return true;
}
function drawTerrain(c,w,h,cx=0,cz=0,span=MAP_WIDTH){
 c.fillStyle='#1c3548';c.fillRect(0,0,w,h);
 if(span<=550&&drawLocalTerrain(c,w,h,cx,cz,span))return;
 if(!loaded())return;
 let sx=mapRatio(cx-span/2)*mapImage.naturalWidth,sy=mapRatio(cz-span/2)*mapImage.naturalHeight,sw=span/MAP_WIDTH*mapImage.naturalWidth,sh=span/MAP_WIDTH*mapImage.naturalHeight;
 let ix=clamp(sx,0,mapImage.naturalWidth),iy=clamp(sy,0,mapImage.naturalHeight),ex=clamp(sx+sw,0,mapImage.naturalWidth),ey=clamp(sy+sh,0,mapImage.naturalHeight);
 if(ex>ix&&ey>iy){c.imageSmoothingEnabled=true;c.drawImage(mapImage,ix,iy,ex-ix,ey-iy,(ix-sx)/sw*w,(iy-sy)/sh*h,(ex-ix)/sw*w,(ey-iy)/sh*h);}
}
function diamond(c,x,y,r,color,edge='#101f2d'){
 c.beginPath();c.moveTo(x,y-r);c.lineTo(x+r,y);c.lineTo(x,y+r);c.lineTo(x-r,y);c.closePath();c.fillStyle=color;c.fill();c.strokeStyle=edge;c.lineWidth=1.4;c.stroke();
}
function directionArrow(c,x,y,a,size,color){
 c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.moveTo(0,-size);c.lineTo(size*.58,size*.68);c.lineTo(0,size*.22);c.lineTo(-size*.58,size*.68);c.closePath();c.fillStyle=color;c.fill();c.lineWidth=1.7;c.strokeStyle='#0c1c27';c.stroke();c.restore();
}
export function paintAtlas(el,player,waypoint,unlocked){
 if(!el)return;const c=el.getContext('2d'),w=el.width,h=el.height,C=(x,z)=>[mapRatio(x)*w,mapRatio(z)*h];drawTerrain(c,w,h);
 // Actual game terrain, scale grid and a deliberately schematic outer-sea boundary.
 c.lineWidth=1.2;c.strokeStyle='#d8d0b523';for(let d=-400*WORLD_SCALE;d<=400*WORLD_SCALE;d+=100*WORLD_SCALE){let x=mapRatio(d)*w,y=mapRatio(d)*h;c.beginPath();c.moveTo(x,0);c.lineTo(x,h);c.moveTo(0,y);c.lineTo(w,y);c.stroke()}
 const p=C(SEA_BOUNDS.left,SEA_BOUNDS.top),q=C(SEA_BOUNDS.right,SEA_BOUNDS.bottom);c.fillStyle='#b4414424';c.fillRect(p[0],p[1],q[0]-p[0],q[1]-p[1]);c.strokeStyle='#ffd29aab';c.lineWidth=3;c.setLineDash([12,8]);c.strokeRect(p[0],p[1],q[0]-p[0],q[1]-p[1]);c.setLineDash([]);
 for(let s of SEA_SECTORS){let [x,y]=C(s.x,s.z);diamond(c,x,y,8,'#e9a16f','#3d2525')}
 for(let s of DESERT_SITES){let [x,y]=C(s.x,s.z);diamond(c,x,y,9,'#eac17b','#57391f')}
 c.textAlign='center';c.textBaseline='middle';c.font='600 38px system-ui, sans-serif';c.lineWidth=7;c.lineJoin='round';
 const offset={'天南':[0,-48],'大晋':[38,-58],'乱星海':[0,-57],'外星海':[-8,42],'北冥 · 冰海':[-10,-44],'极西之地':[0,-36],'慕兰 · 天澜草原':[0,-36],'五龙海':[0,-48],'天沙大陆':[0,28],'蛮荒山林':[0,-50],'无边海':[0,0]};
 for(let r of regions){let [x,y]=C(r.x,r.z),[dx,dy]=offset[r.name]||[0,-36];c.strokeStyle='#102b39d9';c.strokeText(r.name,x+dx,y+dy);c.fillStyle=r.name==='外星海'?'#ffe4b7':'#f6edca';c.fillText(r.name,x+dx,y+dy)}
 if(waypoint){let [ax,ay]=C(player.x,player.z),[bx,by]=C(waypoint.x,waypoint.z);c.lineWidth=4;c.strokeStyle='#ffe1a1';c.setLineDash([11,8]);c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();c.setLineDash([]);diamond(c,bx,by,14,'#ffe3a1')}
 // North compass and game-distance scale.
 c.strokeStyle='#ddc89d';c.lineWidth=2;c.strokeRect(2,2,w-4,h-4);
 c.save();c.translate(w-72,76);c.fillStyle='#10283be5';c.beginPath();c.arc(0,0,45,0,TAU);c.fill();c.strokeStyle='#c9c09c';c.lineWidth=2;c.stroke();directionArrow(c,0,0,0,18,'#f9dcb0');c.font='700 26px system-ui';c.textAlign='center';c.fillStyle='#fff0cd';c.fillText('北',0,-58);c.restore();
 const scale=w*10000/MAP_WIDTH;c.strokeStyle='#eddfbe';c.fillStyle='#e2d3ae';c.lineWidth=4;c.beginPath();c.moveTo(36,h-36);c.lineTo(36,h-22);c.lineTo(36+scale,h-22);c.lineTo(36+scale,h-36);c.stroke();c.font='25px system-ui';c.textAlign='left';c.fillText('10km',38,h-49);
}
export function paintMinimap(el,state){
 if(!el)return;const {player,fly,trial,worldMobs,resources,waypoint,quest,atSea,unlocked,targetLock}=state,c=el.getContext('2d'),w=el.width,h=el.height,center=w/2;
 const radius=trial?20:fly?112:52,scale=(center-9)/radius,span=w/scale;
 const conv=(x,z)=>[center+(x-player.x)*scale,center+(z-player.z)*scale];
 const onMap=(x,y)=>Math.hypot(x-center,y-center)<center-12;
 c.clearRect(0,0,w,h);c.save();c.beginPath();c.arc(center,center,center-1,0,TAU);c.clip();drawTerrain(c,w,h,player.x,player.z,span);
 c.fillStyle='#0c1c2915';c.fillRect(0,0,w,h);c.strokeStyle='#d8e8e327';c.lineWidth=1.1;
 for(let r of [.33,.66,1]){c.beginPath();c.arc(center,center,(center-10)*r,0,TAU);c.stroke()}
 c.beginPath();c.moveTo(center,9);c.lineTo(center,h-9);c.moveTo(9,center);c.lineTo(w-9,center);c.stroke();
 if(atSea){const a=conv(SEA_BOUNDS.left,SEA_BOUNDS.top),b=conv(SEA_BOUNDS.right,SEA_BOUNDS.bottom);c.strokeStyle='#edc0818c';c.setLineDash([5,5]);c.strokeRect(a[0],a[1],b[0]-a[0],b[1]-a[1]);c.setLineDash([])}
 for(let i=0;i<zones.length;i++){let q=zones[i],[x,y]=conv(q.x,q.z);if(!onMap(x,y))continue;diamond(c,x,y,i<=unlocked?5:3.5,i<=unlocked?'#d9bd79':'#8796a0');}
 if(!trial){for(const a of getTravelNodes(zones,SEA_SECTORS)){let [x,y]=conv(a.x,a.z);if(!onMap(x,y))continue;c.beginPath();c.arc(x,y,7,0,TAU);c.strokeStyle=a.requiredRank<=unlocked?'#b4f7f2':'#81929b';c.lineWidth=2.2;c.stroke();diamond(c,x,y,4,'#d3f2f2');}}
 if(!trial){for(let n of resources){if(n.used)continue;let [x,y]=conv(n.x,n.z);if(!onMap(x,y))continue;diamond(c,x,y,2.8,n.kind==='herbs'?'#a1f0af':'#9ddcff');}}
 for(let m of worldMobs){if(m.dead)continue;let [x,y]=conv(m.x,m.z);if(!onMap(x,y))continue;let r=m.big||m.spec?.grade>=9?5:3.8;c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=m.big||m.spec?.grade>=9?'#ffc66b':'#ff8077';c.fill();c.strokeStyle='#351b24';c.lineWidth=1.5;c.stroke();if(m===targetLock){c.beginPath();c.arc(x,y,r+3,0,TAU);c.strokeStyle='#fff4da';c.stroke()}}
 const goal=waypoint||(!atSea&&!desertRegion(player.x,player.z)?quest:null);
 if(!trial&&goal){
  let [x,y]=conv(goal.x,goal.z),d=Math.hypot(x-center,y-center);if(d>3){let a=Math.atan2(y-center,x-center),lim=center-15,ex=center+Math.cos(a)*Math.min(d,lim),ey=center+Math.sin(a)*Math.min(d,lim);
   c.beginPath();c.moveTo(center,center);c.lineTo(ex,ey);c.setLineDash([5,4]);c.strokeStyle='#ffe5a7c9';c.lineWidth=2.4;c.stroke();c.setLineDash([]);
   if(d>lim)directionArrow(c,ex,ey,a+Math.PI/2,8,'#ffe4a0');else diamond(c,x,y,7,'#ffdf8c');
  }
 }
 c.beginPath();c.arc(center,center,10,0,TAU);c.fillStyle='#071620a8';c.fill();directionArrow(c,center,center,-player.dir,12,'#9ff9e4');
 c.restore();c.beginPath();c.arc(center,center,center-2,0,TAU);c.lineWidth=3;c.strokeStyle='#b4cabeaa';c.stroke();c.font='700 19px system-ui';c.textAlign='center';c.textBaseline='middle';
 for(let [label,x,y] of [['北',center,13],['东',w-13,center],['南',center,h-13],['西',13,center]]){c.fillStyle=label==='北'?'#fff0c7':'#cddce2';c.strokeStyle='#0c1b28';c.lineWidth=3;c.strokeText(label,x,y);c.fillText(label,x,y);}
 // North-fixed, compact range badge in the lower right.
 c.font='600 13px system-ui';c.textAlign='right';c.fillStyle='#e1e8e8';c.strokeStyle='#0e2029';c.lineWidth=3;c.strokeText(radius+'m',w-29,h-29);c.fillText(radius+'m',w-29,h-29);
}
