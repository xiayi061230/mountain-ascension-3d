import fs from 'node:fs';
import zlib from 'node:zlib';
import {height,biome,MAP_WIDTH} from '../dist/world.js';
import {WORLD_SCALE,desertRegion} from '../dist/world-scale.js';
// Render the actual game world heightfield once, not unrelated decorative map art.
const N=960,H=new Float32Array(N*N),world=(n)=>(n+.5)/N*MAP_WIDTH-MAP_WIDTH/2;
for(let y=0;y<N;y++)for(let x=0;x<N;x++)H[y*N+x]=height(world(x),world(y));
const clamp=(a,l=0,h=1)=>Math.max(l,Math.min(h,a)),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t),sample=(x,y)=>H[clamp(y,0,N-1)*N+clamp(x,0,N-1)],rgb=(v)=>Math.round(clamp(v,0,255));
const palette={temperate:[98,132,95],forest:[67,115,85],grass:[145,151,101],desert:[174,146,100],ice:[160,191,188],sea:[88,132,114]};
const row=1+N*3,raw=Buffer.alloc(row*N);
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const h=H[y*N+x],wx=world(x),wz=world(y),dx=sample(x-1,y)-sample(x+1,y),dz=sample(x,y-1)-sample(x,y+1),slope=clamp((dx*.7+dz*.55)*.075,-.32,.32),tex=(Math.sin(wx*1.42+wz*.63)+Math.sin(wz*.96-wx*.32))*.8;
 let color;
 if(h<.35){
  const deep=clamp((-h)/34),swell=Math.sin(wx*.14+wz*.32)*Math.cos(wz*.17-wx*.11);
  color=mix([46,104,114],[18,45,69],deep);color=color.map((v,i)=>v+swell*1.9+tex);
  if(sample(x-1,y)>=.35||sample(x+1,y)>=.35||sample(x,y-1)>=.35||sample(x,y+1)>=.35)color=mix(color,[123,175,160],.58);
 }else{
  const fall=(cx,cz,rx,rz)=>{const t=clamp(1-Math.hypot((wx/WORLD_SCALE-cx)/rx,(wz/WORLD_SCALE-cz)/rz));return t*t*(3-2*t)};
  let base=wx<0?palette.sea:palette.temperate;
  base=mix(base,palette.grass,fall(285,-66,115,100)*.83);
  base=mix(base,palette.forest,fall(320,230,150,130)*.92);
  base=mix(base,palette.desert,Math.max(fall(165,-168,90,78),fall(-315,310,110,100))*.95);
  const snow=fall(85,-59,82,120);
  base=mix(base,palette.ice,snow*.95);
  color=mix(base,[204,189,155],clamp((h-40)/416)*.62);
  if(!desertRegion(wx,wz)&&(snow>.1||h>230))color=mix(color,[208,218,217],clamp((h-230)/170+snow*.54)*.73);
  if(desertRegion(wx,wz))color=mix(color,[192,151,96],.60);
  const shore=clamp((18-h)/16);
  color=mix(color,[169,171,123],shore*.75);
  let contour=(Math.floor(h/40)!==Math.floor(sample(x-1,y)/40)||Math.floor(h/40)!==Math.floor(sample(x,y-1)/40))?.065:0;
  color=color.map((v,i)=>v*(1+slope-contour)+tex);
 }
 const i=y*row+1+x*3;raw[i]=rgb(color[0]);raw[i+1]=rgb(color[1]);raw[i+2]=rgb(color[2]);
}
function crc(b){let c=0xffffffff;for(let v of b){c^=v;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}return (c^0xffffffff)>>>0}
function chunk(type,d){let t=Buffer.from(type),a=Buffer.alloc(4),b=Buffer.alloc(4);a.writeUInt32BE(d.length);b.writeUInt32BE(crc(Buffer.concat([t,d])));return Buffer.concat([a,t,d,b])}
let hdr=Buffer.alloc(13);hdr.writeUInt32BE(N,0);hdr.writeUInt32BE(N,4);hdr[8]=8;hdr[9]=2;
fs.writeFileSync('dist/art/maps/world-topographic.png',Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));
console.log('Topographic map',N,N,fs.statSync('dist/art/maps/world-topographic.png').size);
