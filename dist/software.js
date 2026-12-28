// Real perspective triangle renderer for browsers/embedded WebViews without WebGL.
// Uses the same Three.js scene graph, transforms, animated 3D meshes and gameplay.
import * as T from './vendor/three.module.js';
import {height} from './world.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
const toSrgb=x=>Math.round(clamp(x,0,1)**.46*255);
function colRGB(c){return c?[toSrgb(c.r),toSrgb(c.g),toSrgb(c.b)]:[130,155,147]}
const typeCache=new Map(), texCache=new WeakMap();
function sampleTexture(t){if(!t?.image)return null;if(texCache.has(t))return texCache.get(t);try{let im=t.image,w=im.width,h=im.height,canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;let c=canvas.getContext('2d');c.drawImage(im,0,0,w,h);let obj={w,h,data:c.getImageData(0,0,w,h).data,rx:t.repeat.x,ry:t.repeat.y,wrapX:t.wrapS===T.RepeatWrapping,wrapY:t.wrapT===T.RepeatWrapping,flipY:t.flipY!==false};texCache.set(t,obj);return obj;}catch{return null}}

function simplified(g){if(!g)return g;const p=g.parameters||{},type=g.type,key=type+JSON.stringify(p);
 if(!['SphereGeometry','CylinderGeometry','CircleGeometry','RingGeometry','TorusGeometry','IcosahedronGeometry'].includes(type))return g;
 if(typeCache.has(key))return typeCache.get(key);let q=g;
 if(type==='SphereGeometry')q=new T.SphereGeometry(p.radius,10,7);
 if(type==='CylinderGeometry')q=new T.CylinderGeometry(p.radiusTop,p.radiusBottom,p.height,Math.min(8,p.radialSegments||8),1,p.openEnded,p.thetaStart,p.thetaLength);
 if(type==='IcosahedronGeometry'&&p.detail>1)q=new T.IcosahedronGeometry(p.radius,1);
 // preserve rings' orientation because world geometries might have been rotated
 if(type==='CircleGeometry'||type==='RingGeometry'||type==='TorusGeometry')q=g;
 typeCache.set(key,q);return q;}
const vm=new T.Matrix4(),wm=new T.Matrix4(),tmpM=new T.Matrix4(),im=new T.Matrix4(),vp=new T.Vector3(),camWorld=new T.Vector3();
const fog=[125,145,153];
export class SoftwareRenderer{
 constructor(){this.domElement=document.createElement('canvas');this.domElement.dataset.renderer='software3d';this.ctx=this.domElement.getContext('2d',{alpha:false});this.shadowMap={enabled:false};this.isSoftware=true;this.width=800;this.height=450;this.pr=1;this.packets=[];this.frame=0;this.ground=null;}
 setPixelRatio(r){this.pr=r}
 setSize(w,h){let scale=Math.min(1,(h>w?620:860)/w,(h>w?780:560)/h);this.width=Math.max(1,Math.round(w*scale));this.height=Math.max(1,Math.round(h*scale));this.domElement.width=this.width;this.domElement.height=this.height;this.domElement.style.width=w+'px';this.domElement.style.height=h+'px';this.image=this.ctx.createImageData(this.width,this.height);this.pixels=new Uint32Array(this.image.data.buffer);this.depth=new Float32Array(this.width*this.height);}
 getGround(){if(this.ground)return this.ground;let g=new T.PlaneGeometry(334,334,84,84);g.rotateX(-Math.PI/2);let a=g.attributes.position,colors=[];let c=new T.Color();for(let i=0;i<a.count;i++){let x=a.getX(i),z=a.getZ(i),y=height(x,z);a.setY(i,y);let slope=Math.abs(height(x+1,z)-y)+Math.abs(height(x,z+1)-y);let f=(Math.sin(x*.23)*Math.cos(z*.17)+1)/2;
 if(y>25||slope>1.65)c.setHSL(.52,.16,.19+clamp(y/180,0,.23)+f*.07);else c.setHSL(.25+f*.08,.30,.15+f*.10);colors.push(c.r,c.g,c.b)}
 g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();this.ground=g;return g}
 render(scene,cam){
 const ctx=this.ctx,W=this.width,H=this.height,cx=W/2,cy=H/2,focal=H/(2*Math.tan(cam.fov*Math.PI/360));
 scene.updateMatrixWorld(true);cam.updateMatrixWorld(true);camWorld.setFromMatrixPosition(cam.matrixWorld);let inverse=cam.matrixWorldInverse.elements,packets=this.packets;packets.length=0;
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#708f9c');sky.addColorStop(.53,'#c4d0b9');sky.addColorStop(1,'#a4b2a1');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // Sun projection and atmospheric glow.
 let s=new T.Vector3(-150,95,-130);s.project(cam);if(s.z>0&&s.z<1){let x=(s.x*.5+.5)*W,y=(-s.y*.5+.5)*H;let r=H*.08;let rg=ctx.createRadialGradient(x,y,0,x,y,r*3);rg.addColorStop(0,'#ffefb6b0');rg.addColorStop(1,'#ffefb600');ctx.fillStyle=rg;ctx.fillRect(x-r*3,y-r*3,r*6,r*6);ctx.fillStyle='#fff0c2';ctx.beginPath();ctx.arc(x,y,r*.35,0,Math.PI*2);ctx.fill()}
 function camTransform(x,y,z){return [inverse[0]*x+inverse[4]*y+inverse[8]*z+inverse[12],inverse[1]*x+inverse[5]*y+inverse[9]*z+inverse[13],-(inverse[2]*x+inverse[6]*y+inverse[10]*z+inverse[14])]}
 function project(p){return [cx+p[0]/p[2]*focal,cy-p[1]/p[2]*focal,p[2]]}
 function pushTriangle(a,b,c,color,alpha=1,tex=null,uv=null,cutoff=0){let min=Math.min(a[2],b[2],c[2]),max=Math.max(a[2],b[2],c[2]);if(max<.15||min>185)return;
 if(min>.15){let pa=project(a),pb=project(b),pc=project(c);if(Math.max(pa[0],pb[0],pc[0])<0||Math.min(pa[0],pb[0],pc[0])>W||Math.max(pa[1],pb[1],pc[1])<0||Math.min(pa[1],pb[1],pc[1])>H)return;let area=(pb[0]-pa[0])*(pc[1]-pa[1])-(pb[1]-pa[1])*(pc[0]-pa[0]);if(Math.abs(area)<.08)return;packets.push({p:[pa,pb,pc],d:(a[2]+b[2]+c[2])/3,color,alpha,tex,uv,cutoff});return}
 let pts=[a,b,c],out=[],us=[];for(let i=0;i<3;i++){let p=pts[i],q=pts[(i+1)%3],inside=p[2]>.15,next=q[2]>.15;if(inside){out.push(p);if(uv)us.push(uv[i]);}if(inside!==next){let t=(.15-p[2])/(q[2]-p[2]);out.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,.15]);if(uv){let a=uv[i],b=uv[(i+1)%3];us.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}}if(out.length<3)return;for(let i=1;i<out.length-1;i++)pushTriangle([out[0][0],out[0][1],out[0][2]+.00001],[out[i][0],out[i][1],out[i][2]+.00001],[out[i+1][0],out[i+1][1],out[i+1][2]+.00001],color,alpha,tex,uv?[us[0],us[i],us[i+1]]:null,cutoff);}
 function drawGeom(g,mat,matrix,instanceColor,ground=false,skinned=null){
 if(!g?.attributes?.position)return;if(mat?.alphaTest>0&&mat.map&&!mat.map.image)return;const original=g;g=ground?g:simplified(g);const p=g.attributes.position,idx=g.index?.array,va=g.attributes.color;let texture=sampleTexture(mat?.map),uvAttr=g.attributes.uv;let base=instanceColor||colRGB(mat?.color),alpha=mat?.transparent?mat.opacity:1;if(mat?.isShaderMaterial)base=[42,105,124];if(mat?.isMeshBasicMaterial&&mat.blending===T.AdditiveBlending)alpha*=.8;
 let [wx,wy,wz]=[matrix.elements[12],matrix.elements[13],matrix.elements[14]];
 if(!ground){let cc=camTransform(wx,wy,wz);const dd=Math.hypot(wx-camWorld.x,wz-camWorld.z);if(cc[2]<-8||dd>105||cc[2]>135)return;if(cc[2]>0&&Math.abs(cc[0])>cc[2]*W/H*.70+13)return}
 const e=matrix.elements,vv=new Array(p.count),ww=new Array(p.count),sv=new T.Vector3();if(skinned)skinned.skeleton.update();for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);if(skinned){sv.set(x,y,z);skinned.applyBoneTransform(i,sv);x=sv.x;y=sv.y;z=sv.z}let a=e[0]*x+e[4]*y+e[8]*z+e[12],b=e[1]*x+e[5]*y+e[9]*z+e[13],c=e[2]*x+e[6]*y+e[10]*z+e[14];ww[i]=[a,b,c];vv[i]=camTransform(a,b,c)}
 let count=idx?idx.length:p.count;for(let i=0;i<count;i+=3){let ia=idx?idx[i]:i,ib=idx?idx[i+1]:i+1,ic=idx?idx[i+2]:i+2;if(ic===undefined||!vv[ic])continue;let a=vv[ia],b=vv[ib],c=vv[ic],d=(a[2]+b[2]+c[2])/3;if(Math.max(a[2],b[2],c[2])<.15||d>185)continue;let wa=ww[ia],wb=ww[ib],wc=ww[ic],u=[wb[0]-wa[0],wb[1]-wa[1],wb[2]-wa[2]],v=[wc[0]-wa[0],wc[1]-wa[1],wc[2]-wa[2]],nx=u[1]*v[2]-u[2]*v[1],ny=u[2]*v[0]-u[0]*v[2],nz=u[0]*v[1]-u[1]*v[0],len=Math.hypot(nx,ny,nz)||1;nx/=len;ny/=len;nz/=len;
 // back face cull standard materials, keep two-sided translucent effects
 if(!ground&&mat?.side!==T.DoubleSide&&!mat?.transparent&&nx*(camWorld.x-wa[0])+ny*(camWorld.y-wa[1])+nz*(camWorld.z-wa[2])<-.04)continue;
 let smoothN=g.attributes.normal;if(!ground&&smoothN&&mat?.isMeshStandardMaterial){let lx=(smoothN.getX(ia)+smoothN.getX(ib)+smoothN.getX(ic))/3,ly=(smoothN.getY(ia)+smoothN.getY(ib)+smoothN.getY(ic))/3,lz=(smoothN.getZ(ia)+smoothN.getZ(ib)+smoothN.getZ(ic))/3,wx=e[0]*lx+e[4]*ly+e[8]*lz,wy=e[1]*lx+e[5]*ly+e[9]*lz,wz=e[2]*lx+e[6]*ly+e[10]*lz,ln=Math.hypot(wx,wy,wz)||1;nx=wx/ln;ny=wy/ln;nz=wz/ln;}let light=mat?.isMeshBasicMaterial?1:.53+.46*Math.max(0,nx*-.48+ny*.78+nz*-.40);if(ground)light=.64+.35*Math.max(0,nx*-.5+Math.abs(ny)*.78+nz*-.37);if(mat?.userData?.surface==='skin')light=.66+.37*Math.max(0,nx*-.48+ny*.78+nz*-.40);
 let rgb=base;if(va){rgb=[base[0]*toSrgb((va.getX(ia)+va.getX(ib)+va.getX(ic))/3)/255,base[1]*toSrgb((va.getY(ia)+va.getY(ib)+va.getY(ic))/3)/255,base[2]*toSrgb((va.getZ(ia)+va.getZ(ib)+va.getZ(ic))/3)/255]}
 let fogg=clamp((d-30)/140,0,.82);if(mat?.emissiveIntensity>0)light=1.05;
 let spec=0;if(mat?.isMeshPhysicalMaterial&&!ground){const cam=[camWorld.x-wa[0],camWorld.y-wa[1],camWorld.z-wa[2]],len=Math.hypot(...cam)||1;let hx=cam[0]/len-.48,hy=cam[1]/len+.78,hz=cam[2]/len-.40,hl=Math.hypot(hx,hy,hz)||1;const dot=Math.max(0,(nx*hx+ny*hy+nz*hz)/hl);spec=Math.pow(dot,Math.max(5,68*(1-(mat.roughness??.6))))*(.12+.24*(mat.metalness??0)+.15*(mat.clearcoat??0));}
 let color=rgb.map((v,j)=>Math.round(clamp((v*light+spec*245)*(1-fogg)+fog[j]*fogg,0,255)));pushTriangle(a,b,c,color,alpha,texture,texture&&uvAttr?[[uvAttr.getX(ia),uvAttr.getY(ia)],[uvAttr.getX(ib),uvAttr.getY(ib)],[uvAttr.getX(ic),uvAttr.getY(ic)]]:null,mat?.alphaTest||0);}
 }
 const tempColor=new T.Color();let groundDrawn=false;scene.traverseVisible(o=>{
 if(o.isMesh){if(o.geometry?.type==='SphereGeometry'&&o.geometry.parameters.radius>100)return;let mat=Array.isArray(o.material)?o.material[0]:o.material;if(!mat||mat.opacity===0)return;
 if(o.userData.terrainTile||o.userData.ocean){let e=o.matrixWorld.elements;if(Math.hypot(e[12]-camWorld.x,e[14]-camWorld.z)<153)drawGeom(o.geometry,mat,o.matrixWorld,null,true);return;}
 if(o.geometry?.type==='PlaneGeometry'&&o.geometry.parameters.width>300){if(!groundDrawn){drawGeom(this.getGround(),mat,new T.Matrix4(),null,true);groundDrawn=true}return;}
 if(o.isInstancedMesh){let n=o.count;let grass=o.geometry.attributes.position.count===6&&n>500;for(let i=0;i<n;i+=grass?10:1){if(o.userData.hiddenInstances?.has(i))continue;o.getMatrixAt(i,im);wm.multiplyMatrices(o.matrixWorld,im);let x=wm.elements[12],z=wm.elements[14];let r=Math.hypot(x-camWorld.x,z-camWorld.z);if(r>85||(grass&&r>22))continue;let co=null;if(o.instanceColor){o.getColorAt(i,tempColor);co=colRGB(tempColor)}drawGeom(o.geometry,mat,wm,co)}}
 else drawGeom(o.geometry,mat,o.matrixWorld,null,false,o.isSkinnedMesh?o:null);}
 else if(o.isSprite){let e=o.matrixWorld.elements,x=e[12],y=e[13],z=e[14],p=camTransform(x,y,z);if(p[2]>.15&&p[2]<120){let xy=project(p);if(xy[0]<-100||xy[0]>W+100||xy[1]<-100||xy[1]>H+100)return;let rx=Math.hypot(e[0],e[1],e[2])*focal/p[2]*.45,ry=Math.hypot(e[4],e[5],e[6])*focal/p[2]*.45;packets.push({sprite:true,x:xy[0],y:xy[1],rx:Math.min(110,rx),ry:Math.min(110,ry),color:colRGB(o.material.color),alpha:o.material.opacity,d:p[2]})}}
 else if(o.isLine||o.isPoints){let a=o.geometry.attributes.position,e=o.matrixWorld.elements;let pts=[];for(let i=0;i<a.count;i++){let xx=a.getX(i),yy=a.getY(i),zz=a.getZ(i),p=camTransform(e[0]*xx+e[4]*yy+e[8]*zz+e[12],e[1]*xx+e[5]*yy+e[9]*zz+e[13],e[2]*xx+e[6]*yy+e[10]*zz+e[14]);if(p[2]>.1&&p[2]<140)pts.push(project(p));else pts.push(null)}let color=colRGB(o.material.color).join(',');if(o.isLine){for(let i=1;i<pts.length;i++)if(pts[i]&&pts[i-1])packets.push({line:[pts[i-1],pts[i]],d:(pts[i][2]+pts[i-1][2])/2,color:'rgb('+color+')',alpha:o.material.opacity??1})}else for(let p of pts)if(p)packets.push({sprite:true,x:p[0],y:p[1],rx:2.5,ry:2.5,color:colRGB(o.material.color),alpha:o.material.opacity??1,d:p[2]});}
 });
 // Rasterize all opaque triangles into a real perspective depth buffer rather than
 // painter-order drawing. This prevents ground, roofs and arena surfaces from hiding players.
 const pix=this.pixels,depth=this.depth;
 depth.fill(0);
 for(let y=0;y<H;y++){const t=y/H,r=Math.round(79+(174-79)*t),g=Math.round(106+(177-106)*t),b=Math.round(132+(166-132)*t);pix.fill((255<<24)|(b<<16)|(g<<8)|r,y*W,(y+1)*W)}
 function raster(p){
 const A=p.p[0],B=p.p[1],C=p.p[2],x0=A[0],y0=A[1],x1=B[0],y1=B[1],x2=C[0],y2=C[1];
 const minX=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),maxX=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)-.5));
 const minY=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),maxY=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)-.5));
 if(maxX<minX||maxY<minY)return;
 const den=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2);if(Math.abs(den)<.00001)return;
 const dw0x=(y1-y2)/den,dw0y=(x2-x1)/den,dw1x=(y2-y0)/den,dw1y=(x0-x2)/den;
 const iz0=1/A[2],iz1=1/B[2],iz2=1/C[2];let r0=((y1-y2)*(minX+.5-x2)+(x2-x1)*(minY+.5-y2))/den,r1=((y2-y0)*(minX+.5-x2)+(x0-x2)*(minY+.5-y2))/den;
 const rgb=p.color,tex=p.tex,uv=p.uv,pv=(255<<24)|(rgb[2]<<16)|(rgb[1]<<8)|rgb[0],opacity=p.alpha??1,opaque=opacity>=.99;
 for(let y=minY;y<=maxY;y++){let w0=r0,w1=r1,index=y*W+minX;for(let x=minX;x<=maxX;x++,index++,w0+=dw0x,w1+=dw1x){
 const w2=1-w0-w1;if(w0<-.0001||w1<-.0001||w2<-.0001)continue;
 const inv=w0*iz0+w1*iz1+w2*iz2;if(inv+1e-7<depth[index])continue;
 if(opaque){if(tex&&uv){let uu=((w0*uv[0][0]*iz0+w1*uv[1][0]*iz1+w2*uv[2][0]*iz2)/inv)*tex.rx,vv=((w0*uv[0][1]*iz0+w1*uv[1][1]*iz1+w2*uv[2][1]*iz2)/inv)*tex.ry;uu=tex.wrapX?uu-Math.floor(uu):clamp(uu,0,.99999);vv=tex.wrapY?vv-Math.floor(vv):clamp(vv,0,.99999);let ti=(Math.min(tex.h-1,Math.floor((tex.flipY?1-vv:vv)*tex.h))*tex.w+Math.min(tex.w-1,Math.floor(uu*tex.w)))*4,rr=Math.round(rgb[0]*tex.data[ti]/255),gg=Math.round(rgb[1]*tex.data[ti+1]/255),bb=Math.round(rgb[2]*tex.data[ti+2]/255);if(p.cutoff&&tex.data[ti+3]/255<p.cutoff)continue;depth[index]=inv;pix[index]=(255<<24)|(bb<<16)|(gg<<8)|rr;}else{depth[index]=inv;pix[index]=pv;}}else{const old=pix[index],rr=Math.round((old&255)*(1-opacity)+rgb[0]*opacity),gg=Math.round(((old>>>8)&255)*(1-opacity)+rgb[1]*opacity),bb=Math.round(((old>>>16)&255)*(1-opacity)+rgb[2]*opacity);pix[index]=(255<<24)|(bb<<16)|(gg<<8)|rr;}
 }r0+=dw0y;r1+=dw1y}
 }
 for(let p of packets)if(p.p&&(p.alpha??1)>=.99)raster(p);
 const translucent=packets.filter(p=>p.p&&(p.alpha??1)<.99).sort((a,b)=>b.d-a.d);for(let p of translucent)raster(p);
 ctx.putImageData(this.image,0,0);
 let effects=packets.filter(p=>p.sprite||p.line).sort((a,b)=>b.d-a.d);
 for(let p of effects){ctx.globalAlpha=p.alpha??1;if(p.sprite){let xx=Math.round(p.x),yy=Math.round(p.y);if(xx>=0&&xx<W&&yy>=0&&yy<H&&depth[yy*W+xx]>1/p.d+.012&&p.rx<18)continue;
 const rx=Math.max(1,p.rx),ry=Math.max(1,p.ry);ctx.save();ctx.translate(p.x,p.y);ctx.scale(rx,ry);let g=ctx.createRadialGradient(0,0,.04,0,0,1);g.addColorStop(0,'rgba('+p.color.join(',')+',1)');g.addColorStop(.36,'rgba('+p.color.join(',')+',.45)');g.addColorStop(1,'rgba('+p.color.join(',')+',0)');ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();continue}
 if(p.line){ctx.strokeStyle=p.color;ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(p.line[0][0],p.line[0][1]);ctx.lineTo(p.line[1][0],p.line[1][1]);ctx.stroke()}}
 ctx.globalAlpha=1;
 }
}
