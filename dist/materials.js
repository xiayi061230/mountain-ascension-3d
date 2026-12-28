import * as T from './vendor/three.module.js';
const cache=new Map();
function texture(kind,channel){
 const key=kind+':'+channel;if(cache.has(key))return cache.get(key);if(!globalThis.document?.createElement)return null;
 const n=256,c=document.createElement('canvas');c.width=c.height=n;let g=c.getContext('2d'),im=g.createImageData(n,n),a=im.data;
 let seed=71931;const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const field=(x,y)=>{let q=Math.sin(x*.181+Math.sin(y*.07)*1.9)*Math.cos(y*.193+Math.sin(x*.09));let f=Math.sin(x*1.57)*Math.sin(y*1.57),grain=Math.sin(x*2.7+y*.19);switch(kind){case 'silk':return .5+.062*f+.024*Math.sin((x+y)*.12)+.025*q;case 'brocade':return .5+.07*f+.075*Math.sin(x*.25)*Math.cos(y*.25)+.045*Math.cos((x-y)*.12);case 'leather':return .5+.13*q+.07*Math.sin(x*.79+y*.89)+.07*grain;case 'skin':return .5+.033*q+.023*Math.sin(x*1.7)*Math.cos(y*1.5);case 'hair':return .5+.16*Math.sin(x*.76+Math.sin(y*.034))+.04*Math.sin(x*1.22);case 'metal':return .5+.037*Math.sin(y*1.65+x*.03)+.02*q;case 'stone':return .5+.19*q+.05*Math.sin((x+y)*.18)+.08*f;default:return .5+.15*q+.05*f}}
 const v=(x,y)=>field((x+n)%n,(y+n)%n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let k=(y*n+x)*4,f=v(x,y),rough=.5,RGB;
 if(channel==='normal'){let dx=(v(x+1,y)-v(x-1,y))*.82,dy=(v(x,y+1)-v(x,y-1))*.82,z=1,mag=Math.hypot(dx,dy,z);RGB=[128-127*dx/mag,128-127*dy/mag,128+127*z/mag]}
 else if(channel==='roughness'){let base={silk:.48,brocade:.47,leather:.70,skin:.55,hair:.47,metal:.27,stone:.83}[kind]||.65;let b=255*Math.min(.97,Math.max(.12,base+(f-.5)*.55));RGB=[b,b,b]}
 else {let b=kind==='skin'?245+(f-.5)*45:kind==='hair'?225+(f-.5)*85:kind==='metal'?241+(f-.5)*55:220+(f-.5)*90;let delta=(rnd()-.5)*(kind==='skin'?2:8);RGB=[b+delta,b+delta,b+delta]}
 a[k]=RGB[0];a[k+1]=RGB[1];a[k+2]=RGB[2];a[k+3]=255}
 g.putImageData(im,0,0);let t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(kind==='skin'?1:kind==='hair'?2:3,kind==='skin'?1:3);t.anisotropy=8;t.colorSpace=channel==='color'?T.SRGBColorSpace:T.NoColorSpace;cache.set(key,t);return t;
}
export function pbr(color,kind='silk',opts={}){
 const base={silk:{roughness:.48,metalness:.02,sheen:.7,sheenColor:0xafc8c9,sheenRoughness:.55,clearcoat:.07},brocade:{roughness:.44,metalness:.22,sheen:.45,sheenColor:0xf4dca1,clearcoat:.24},leather:{roughness:.68,metalness:.02,clearcoat:.18},skin:{roughness:.55,metalness:0,clearcoat:.1,clearcoatRoughness:.55},hair:{roughness:.46,metalness:.02,anisotropy:.5,anisotropyRotation:Math.PI/2,clearcoat:.37,clearcoatRoughness:.43},metal:{roughness:.28,metalness:.82,clearcoat:.4},stone:{roughness:.84,metalness:.01}}[kind]||{roughness:.65,metalness:.01};
 const m=new T.MeshPhysicalMaterial({color,...base,...opts});
 if(globalThis.document?.createElement){m.map=texture(kind,'color');m.normalMap=texture(kind,'normal');m.normalScale.set(kind==='skin'?.14:kind==='metal'?.17:.48,kind==='skin'?.14:kind==='metal'?.17:.48);m.roughnessMap=texture(kind,'roughness')}
 return m;
}
export function makeEnvironment(renderer,scene){
 if(!renderer?.isWebGLRenderer||!globalThis.document?.createElement)return;
 try{
 const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),y=g.createLinearGradient(0,0,0,256);y.addColorStop(0,'#b1c4d0');y.addColorStop(.45,'#667e8b');y.addColorStop(.57,'#716d5b');y.addColorStop(1,'#303c3b');g.fillStyle=y;g.fillRect(0,0,512,256);
 for(const [x,z,r,col] of [[120,62,74,'#fff3d4'],[365,78,82,'#d6e9ff'],[260,118,55,'#efe9da']]){let a=g.createRadialGradient(x,z,1,x,z,r);a.addColorStop(0,col);a.addColorStop(.3,col+'90');a.addColorStop(1,col+'00');g.fillStyle=a;g.fillRect(x-r,z-r,r*2,r*2)}
 let tex=new T.CanvasTexture(c);tex.mapping=T.EquirectangularReflectionMapping;tex.colorSpace=T.SRGBColorSpace;let pmrem=new T.PMREMGenerator(renderer);const target=pmrem.fromEquirectangular(tex);scene.environment=target.texture;scene.environmentIntensity=.77;tex.dispose();pmrem.dispose();
 }catch(e){console.warn('Environment lighting fallback',e)}
}
export function enhanceScene(scene){const done=new Set();scene.traverse(o=>{if(!o.isMesh||!o.material)return;for(let m of Array.isArray(o.material)?o.material:[o.material]){if(!m.isMeshStandardMaterial||done.has(m)||m.transparent||m.isMeshBasicMaterial||m.vertexColors)continue;done.add(m);if(m.map){m.map.anisotropy=8;if(!m.normalMap&&!m.bumpMap){m.bumpMap=m.map;m.bumpScale=.035}}else if(o.geometry?.attributes?.uv&&m.roughness>.65&&m.metalness<.3&&globalThis.document?.createElement){m.normalMap=texture('stone','normal');m.normalScale=new T.Vector2(.21,.21);m.roughnessMap=texture('stone','roughness')}}})}
