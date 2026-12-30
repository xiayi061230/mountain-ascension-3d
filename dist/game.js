import {WORLD_SCALE,MAP_METRES,SEA_SCALED_SECTORS,ARRAY_RADIUS,LANDING_HEIGHT_BUFFER,zoneArray,seaArray,getTravelNodes,closestArray,canUseArray,distanceText,metresBetween,migrateV20Point,DESERT_SITES,desertArray,desertRegion,closestDesertSite} from './world-scale.js';
import {VIEW_LIMITS,angleWrap,easeAngle,sensitivity,cameraPointerRole,createOrbitGesture,orbitDelta,orbitPose} from './orbit-camera.js';
import {createMotionState} from './character-motion.js';
import * as T from './vendor/three.module.js';
import {zones,regions,WORLD,height,terrainColor,makeWorld} from './world.js';
import {makeHero3 as makeHero} from './hero3.js';
import {loadHanli} from './hanli-glb.js';
import {onCharacterTexturesReady} from './anatomical.js';
import {makeItemModel,makeWorldItem,itemName,ITEM_IDS,itemTriangleCount} from './item-models.js';
import {makeBambooSword,SwordSwarm,makeFormation} from './armory.js';
import {makeBeast} from './models.js';
import {makeMob3} from './mob3.js';
import {SoftwareRenderer} from './software.js';
import {makeFengleiWings,animateFenglei,setFengleiBlood} from './fenglei.js';
import {BLOOD_ESCAPE,bloodReserve,bloodStart,bloodTick,bloodSeconds} from './blood-escape.js';
import {playSFX,unlockSFX} from './sfx.js';
import {setIcon} from './icons.js';
import {makeEnvironment,enhanceScene} from './materials.js';
import {BOSSES,WIKI,HERO_ART,beastPages,beastArt} from './wiki.js';
import {mapRatio,mapCoord,geographicName,mapImage,paintAtlas,paintMinimap} from './map-ui.js';
import {SEA_SPECIES,SEA_SECTORS,inOuterSea,makeSeaSpots,seaSpotsNear,makeSeaModel} from './sea-beasts.js';
import {DESERT_SPECIES,desertSpotsNear} from './desert-beasts.js';
import {LAND_SPECIES,mainlandSpotsNear,speciesRank,wildCultivationBase} from './mainland-beasts.js';
import {SUBSTAGES,stageNeed,normalizeProgress,addCultivation,readyForBreakthrough,completeCultivationTrial,completeWildCultivation} from './progression.js';
import {createControlEditor} from './controls-editor.js';
import {actionForCode,codeForEvent,MOVE_KEYS} from './input-controls.js';
import {ROOTS,HEROES,SECTS,METHODS,ELEMENTS,attrColors,getBy,rollRoot,rootText,profileValid,calcBuild} from './cultivation.js';
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), TAU=Math.PI*2, dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z), rng=(a,b)=>a+Math.random()*(b-a);
const mobile=matchMedia('(pointer:coarse)').matches||innerWidth<850;
const realms=zones.map(z=>z.realm), story=['踏入黄枫谷，采集灵气并挑战银月狼幻影。','古剑坪凝灵，挑战火蟾兽幻影。','血色禁地中争夺灵珠，对战墨蛟幻影。','乱星海之上，迎战裂风兽幻影。','小极宫寒境，挑战寒蛟幻影。','蛮荒古境，挑战碧眼真蟾幻影。','天穹古阵汇集万法，迎战黑猊兽幻影。','登仙幻境，挑战五色孔雀幻影。'];
function freshSave(opts={}){return {revision:5,profile:null,unlocked:0,region:0,substage:0,cultivationXP:0,ascended:false,seaCores:{},seaKills:0,desertKills:0,landKills:0,wildBreakthroughs:[],waypoint:null,lastArrayId:null,cleared:[],herbs:0,ore:0,geng:0,forged:0,pills:2,totalKills:0,best:{},last:{x:zones[0].x,z:zones[0].z+17},opts:{quality:mobile?'low':'high',music:true,sfx:true,cameraSensitivity:1,...opts}}}
let saveData=freshSave();
try{const v=JSON.parse(localStorage.getItem('mountain-ascension-3d-v1'));if(v){saveData={...saveData,...v,opts:{...saveData.opts,...v.opts}};saveData.unlocked=clamp(+saveData.unlocked||0,0,7);if(!Array.isArray(saveData.cleared))saveData.cleared=[];if(!profileValid(saveData.profile)||saveData.profile?.partial)saveData.profile=null;if((v.revision||0)<3){saveData.last={x:zones[saveData.unlocked].x,z:zones[saveData.unlocked].z+4};saveData.revision=3;saveData.geng=saveData.unlocked>=3?1:0;saveData.forged=saveData.unlocked>=5?72:saveData.unlocked>=3?36:0}normalizeProgress(saveData,v);saveData.seaCores=saveData.seaCores&&typeof saveData.seaCores==='object'?saveData.seaCores:{};saveData.seaKills=Number(saveData.seaKills)||0;saveData.desertKills=Number(saveData.desertKills)||0;saveData.landKills=Number(saveData.landKills)||0;saveData.wildBreakthroughs=Array.isArray(saveData.wildBreakthroughs)?saveData.wildBreakthroughs:[];if(!saveData.waypoint||!Number.isFinite(saveData.waypoint.x)||!Number.isFinite(saveData.waypoint.z))saveData.waypoint=null;else saveData.waypoint={x:clamp(saveData.waypoint.x,-WORLD,WORLD),z:clamp(saveData.waypoint.z,-WORLD,WORLD)};if((v.revision||0)<5){if((v.revision||0)>=3)saveData.last=migrateV20Point(v.last,zones,SEA_SECTORS)||{x:zones[saveData.region].x,z:zones[saveData.region].z+17};saveData.waypoint=migrateV20Point(v.waypoint,zones,SEA_SECTORS);saveData.lastArrayId=null;}saveData.revision=5;if(!saveData.profile)saveData=freshSave(saveData.opts)}}catch{}
let training=false,trainingBefore=null,mana=100,thunderCD=0,arrayCD=0,projectiles=[],projectileSwarm=null,swarmTrace=null,formation=null,fxGroups=[],targetLock=null,bossRage=0,flightVisual=null,bloodEscapeActive=false,bloodAura=null,bloodTrail=null,bloodPath=[],bloodSample=0,modelThumbs=new Map(),lab=null;
const persist=()=>{if(training)return;try{localStorage.setItem('mountain-ascension-3d-v1',JSON.stringify(saveData))}catch{}};
const characterMotion=createMotionState();
function playMotion(name){attackAnim=characterMotion.start(name);}
let flightSword=null,playerShadow=null;let profile=saveData.profile,defaultProfile={root:{id:'three',attrs:['木','水','土']},hero:'han',sect:'huang',method:'wuxing'},draft=profile?structuredClone(profile):{root:null,hero:'han',sect:'huang',method:'wuxing'},level=saveData.region,mode='title',priorMode='explore',gameReady=false,quality=saveData.opts.quality,character,scene,camera,renderer,world,player={x:0,z:17,y:0,hp:110,dir:0},currentBuild=calcBuild(profile||defaultProfile,saveData.unlocked),keys=new Set(),joy={x:0,y:0},goal=null,fly=false,wingFlying=false,flightAltitude=0,camYaw=0,camPitch=VIEW_LIMITS.defaultPitch,camDist=VIEW_LIMITS.defaultZoom,viewYaw=0,viewPitch=VIEW_LIMITS.defaultPitch,viewDist=VIEW_LIMITS.defaultZoom,viewAnchor=new T.Vector3(),viewAnchorReady=false,cameraTarget=new T.Vector3(),moveVec=new T.Vector2(),pointerVec=new T.Vector2(),ray=new T.Raycaster(),time=0,trialTime=0,last=performance.now(),attackCD=0,sk1CD=0,sk2CD=0,dashCD=0,invul=0,shield=0,slow=0,attackAnim=0,qi=0,kills=0,phase='gather',spawnCD=0,orbCD=0,stormCD=0,boss=null,toastEnd=0,screenShake=0,uiTick=0,musicCtx=null,fx=[],orbs=[],mobs=[],hazards=[],resourceNodes=[],zonesFX=[],clockTick=0,beginCount=0,touchPointer=null,activeGoal=false;
const orbitGesture=createOrbitGesture();
let resetJoystick=()=>{};
function resetViewInput(){
 const canvas=renderer?.domElement;
 for(const id of orbitGesture.reset())try{if(canvas?.hasPointerCapture(id))canvas.releasePointerCapture(id)}catch{}
 resetJoystick();
}
function resetCameraView(){camYaw=angleWrap(player.dir);camPitch=VIEW_LIMITS.defaultPitch;camDist=VIEW_LIMITS.defaultZoom;viewAnchorReady=false;}
function persistPreferences(){if(!training){persist();return}try{let stored=JSON.parse(localStorage.getItem('mountain-ascension-3d-v1'))||freshSave();stored.opts={...stored.opts,...saveData.opts};localStorage.setItem('mountain-ascension-3d-v1',JSON.stringify(stored))}catch{}}
const controlUI=createControlEditor({
 getOptions:()=>saveData.opts,
 saveOptions:persistPreferences,
 settings:settingsMenu,notify,modal,selectButtons,bind,setMode,refresh
});
const travelNodes=getTravelNodes(zones,SEA_SECTORS);let pendingTravel=null;
const seaSpots=makeSeaSpots(),seaRespawns=new Map(),seaModelPool=new Map();let seaSpawnTick=0,seaWasInside=false,desertWasInside=false,mainlandWasInside=false,lastWildGain=null;
const atDesert=()=>!training&&desertRegion(player.x,player.z)&&height(player.x,player.z)>.35;
const atMainland=()=>!training&&!atSea()&&!atDesert()&&height(player.x,player.z)>.35;
const wildArea=()=>atSea()||atDesert()||atMainland();
const habitatOf=spot=>spot.habitat||(spot.land?'desert':'sea');
const modelPoolKey=spot=>habitatOf(spot)+'-'+spot.type;
const wildName=spec=>(spec.grade>10?realms[speciesRank(spec)]:spec.grade+'级')+' · '+spec.name;
const atSea=()=>inOuterSea(player.x,player.z)&&!training;
function dropWild(m,recycle=true){scene?.remove(m.model.object);if(recycle){let p=seaModelPool.get(modelPoolKey(m.spot))||[];if(p.length<3){p.push(m.model);seaModelPool.set(modelPoolKey(m.spot),p)}}m.dead=true;}
function clearWild(){for(let m of mobs.filter(m=>m.wild&&!m.dead))dropWild(m);mobs=mobs.filter(m=>!m.wild);if(targetLock?.wild)targetLock=null;}
function spawnWild(spot){
 let habitat=habitatOf(spot),spec=(habitat==='mainland'?LAND_SPECIES:spot.land?DESERT_SPECIES:SEA_SPECIES)[spot.type],key=modelPoolKey(spot),pool=seaModelPool.get(key)||[],model=pool.pop()||(habitat==='mainland'?makeMob3(spec.model):spot.land?makeBeast(spot.type===0?0:spot.type===1?6:2,true,spec):makeSeaModel(spot.type));seaModelPool.set(key,pool);
 const y=Math.max(.25,flatY(spot.x,spot.z))+(habitat!=='mainland'&&spot.type===3?2.5:.15);
 const m={x:spot.x,z:spot.z,y,model,hp:spec.hp,maxHp:spec.hp,speed:spec.speed,attack:1.2,hit:0,stun:0,big:false,wild:true,land:!!spot.land,habitat,type:spot.type,spot,spec,aggro:false,seed:Math.random()*TAU};
 model.object.position.set(m.x,m.y,m.z);scene.add(model.object);mobs.push(m);return m;
}
function syncSea(){
 for(const [id,until] of seaRespawns)if(until<=time)seaRespawns.delete(id);
 if(atMainland()){
  if(!mainlandWasInside){clearWild();mainlandWasInside=true;seaWasInside=desertWasInside=false;}
  for(const m of mobs.filter(m=>m.wild&&!m.dead&&dist(m,player)>48))dropWild(m);
  mobs=mobs.filter(m=>!m.dead);const seen=new Set(mobs.filter(m=>m.wild).map(m=>m.spot.id)),limit=quality==='high'?7:5;
  const candidates=mainlandSpotsNear(player,zones,travelNodes,height,world?.obstacles||[],42).filter(p=>!seen.has(p.id)&&(seaRespawns.get(p.id)||0)<=time).sort((a,b)=>Number(!!b.priority)-Number(!!a.priority)||dist(a,player)-dist(b,player));
  for(const spot of candidates){if(seen.size>=limit)break;if(dist(spot,player)<7)continue;spawnWild(spot);seen.add(spot.id)}return;
 }
 if(mainlandWasInside){clearWild();mainlandWasInside=false;}
 if(atDesert()){
  if(!desertWasInside){clearWild();desertWasInside=true;seaWasInside=false;notify('天沙大陆 · 沙海妖兽与遗迹',2.2);}
  for(let m of mobs.filter(m=>m.wild&&!m.dead&&dist(m,player)>43))dropWild(m);
  mobs=mobs.filter(m=>!m.dead);const seen=new Set(mobs.filter(m=>m.wild).map(m=>m.spot.id)),limit=quality==='high'?8:5;
  const candidates=desertSpotsNear(player,height,world?.obstacles||[],38).filter(p=>!seen.has(p.id)&&(seaRespawns.get(p.id)||0)<=time).sort((a,b)=>Number(!!b.priority)-Number(!!a.priority)||dist(a,player)-dist(b,player));
  for(let spot of candidates){if(seen.size>=limit)break;spawnWild(spot);seen.add(spot.id)}return;
 }
 if(desertWasInside){clearWild();desertWasInside=false;}
 if(!atSea()){if(seaWasInside){clearWild();seaWasInside=false;notify('已离开外星海妖兽海域',1.6)}return;}
 if(!seaWasInside){seaWasInside=true;notify('外星海 · 妖兽出没 · 高阶妖修请谨慎',2.7)}
 for(let m of mobs.filter(m=>m.wild&&!m.dead&&dist(m,player)>43))dropWild(m);
 mobs=mobs.filter(m=>!m.dead);
 // Finite mesh pool and streaming keep the full sea populated without rendering every pack at once.
 let activeSpots=new Set(mobs.filter(m=>m.wild).map(m=>m.spot.id)),limit=quality==='high'?9:6;
 let candidates=[...seaSpots,...seaSpotsNear(player)].filter(p=>dist(p,player)<34&&!activeSpots.has(p.id)&&(seaRespawns.get(p.id)||0)<=time).sort((a,b)=>(Number(!!b.priority)-Number(!!a.priority))||dist(a,player)-dist(b,player));
 for(let spot of candidates){if(activeSpots.size>=limit)break;spawnWild(spot);activeSpots.add(spot.id)}
}
function updateWild(dt){
 if(mode!=='explore'||training)return;
 if((seaSpawnTick-=dt)<=0){seaSpawnTick=.38;syncSea()}
 if(!wildArea())return;
 for(let m of mobs){
  if(!m.wild||m.dead||mode!=='explore')continue;
  m.hit=Math.max(0,m.hit-dt);m.stun=Math.max(0,m.stun-dt);m.attack=Math.max(0,m.attack-dt);
  let d=dist(m,player),home=dist(m,m.spot);
  if(d<(m.habitat==='mainland'?8.5:11)||m.hit>0)m.aggro=true;
  if((d>25||home>27)&&m.aggro)m.aggro=false;
  let target=m.aggro?player:{x:m.spot.x+Math.sin(time*.27+m.seed)*3.5,z:m.spot.z+Math.cos(time*.27+m.seed)*3.5};
  let td=dist(m,target),speed=m.stun?0:m.speed*(m.aggro?1:.22)*(slow>0?.5:1)*(formation&&dist(m,formation)<formation.r?.38:1);
  if(td>(m.aggro?Math.min(m.spec.reach*.63,2.8):.3)&&speed){let step=Math.min(speed*dt,td);let xx=m.x+(target.x-m.x)/td*step,zz=m.z+(target.z-m.z)/td*step;
   if(!m.land||height(xx,zz)>.35&&!world.obstacles.some(o=>Math.hypot(o.x-xx,o.z-zz)<o.r+.5)){m.x=xx;m.z=zz;}}
  // Prevent packs from occupying the same body volume during pursuit.
  for(let other of mobs){if(other===m||!other.wild||other.dead)continue;let dx=m.x-other.x,dz=m.z-other.z,dd=Math.hypot(dx,dz),gap=1.9+(m.type>=2?.35:0)+(other.type>=2?.35:0);if(dd<gap&&dd>.02){let push=Math.min(.6,(gap-dd)*dt*2.2);m.x=clamp(m.x+dx/dd*push,-WORLD,WORLD);m.z=clamp(m.z+dz/dd*push,-WORLD,WORLD);}}
  // Sea beasts can surface, leap and pursue flying cultivators vertically.
  let h=Math.max(.25,flatY(m.x,m.z));let altitude=m.aggro&&fly?Math.min(flightAltitude,7.2):m.habitat!=='mainland'&&m.type===3?2.5:.15;
  m.y+=(h+altitude-m.y)*Math.min(1,dt*4);
  m.model.object.position.set(m.x,m.y,m.z);m.model.object.rotation.y=Math.atan2(m.x-target.x,m.z-target.z);m.model.update(time+m.seed,speed,m.hit);
  if(m.aggro&&!travelAccess().ok&&d<m.spec.reach&&m.attack<=0&&Math.abs(player.y-m.y)<4&&!m.stun){
   m.attack=1.8+(m.type>=2?.5:0);let color=m.spec.accent;
   actualLightning(m,player,color);ringFX(player.x,player.z,1.2+m.type*.23,color,.55);
   const enemyRank=speciesRank(m.spec),sc=clamp(1+(enemyRank-rank())*.22,.4,1.65);
   hurt(m.spec.damage*sc,true);
  }
 }
 mobs=mobs.filter(m=>!m.dead);
}
function seaReward(m){
 if(m.dead||m.virtual||training||mode!=='explore')return;
 const spec=m.spec;seaRespawns.set(m.spot.id,time+(spec.grade>=9?65:22));
 dropWild(m);killSparks(m);if(targetLock===m)targetLock=null;
 const key=m.habitat==='mainland'?'landKills':m.land?'desertKills':'seaKills';
 saveData[key]=(saveData[key]||0)+1;saveData.totalKills=(saveData.totalKills||0)+1;
 saveData.seaCores[spec.grade]=(saveData.seaCores[spec.grade]||0)+1;saveData.ore+=spec.grade>=8?2:1;
 const oldHP=hpMax(),progress=completeWildCultivation(saveData,wildCultivationBase(spec,rank()),currentBuild.cult);
 if(progress.major||progress.advanced){currentBuild=calcBuild(profile,rank());player.hp=Math.min(hpMax(),player.hp+Math.max(0,hpMax()-oldHP));}
 if(progress.major&&progress.rankBefore>=2)saveData.geng=(saveData.geng||0)+1;
 player.hp=Math.min(hpMax(),player.hp+currentBuild.leech);
 let result='猎杀 '+wildName(spec)+' · 妖丹×1 · 修为 +'+progress.gained;
 if(progress.major)result+=' · 大境界突破 '+realmName();
 else if(progress.final)result+=' · 大乘圆满';
 else if(progress.advanced)result+=' · 小境界突破 '+realmName();
 lastWildGain={text:result,until:time+5};
 if(progress.major||progress.final){ringFX(player.x,player.z,3.2,0xf4d18b,1.7);tone(850,.38,.035);}
 persist();notify(result,3.3);effect('impact');refresh();
}
function travelAccess(){
 const unlocked=travelNodes.filter(a=>a.requiredRank<=rank());
 return canUseArray(unlocked,player,{active:!training&&(mode==='explore'||mode==='pause'&&priorMode==='explore'),airborne:fly||flightAltitude>.85,rank:rank()});
}
function markTravelPoint(point,{localAuto=false}={}){
 if(mode!=='explore')setMode('explore');
 saveData.waypoint={x:point.x,z:point.z};persist();
 if(localAuto&&metresBetween(player,point)<150)goal={x:point.x,z:point.z};
 refresh();
}
function requestTravel(node){
 if(!node||training||mode==='trial'||mode==='pause'&&priorMode==='trial'){notify('试炼期间不能离开');return false;}
 if(rank()<node.requiredRank){notify('当前境界尚未解锁该传送阵');return false;}
 const source=travelAccess();
 if(!source.ok){
  pendingTravel=node;
  const a=source.node;if(!a){notify('附近没有已解锁的传送阵');return false}
  markTravelPoint(a);
  notify(source.distance<=ARRAY_RADIUS?'先收翅或落剑，再进入传送阵':('请先抵达 '+a.name+' · '+distanceText(source.distance)+'，已标记导航点'),3.0);
  return false;
 }
 if(source.node.id===node.id){notify('已位于 '+node.name,1.6);setMode('explore');refresh();return false;}
 // Only this physical-gate check authorizes a normal cross-region jump.
 pendingTravel=null;saveData.lastArrayId=node.id;saveData.waypoint=null;
 if(node.kind==='sea')enterSea(node.index);else if(node.kind==='desert')enterDesert(node.index);else{currentBuild=calcBuild(profile,rank());teleport(node.index,{arriveAtArray:true});setMode('explore');refresh();notify('阵光流转 · 已抵达 '+node.name,2.6);}
 return true;
}
function guideToTrial(i){
 if(training||mode==='trial'||mode==='pause'&&priorMode==='trial')return;
 const q=zones[i];if(!q||i>rank())return;
 if(dist(q,player)<=150){level=i;markTravelPoint(q,{localAuto:true});notify('沿路前往 '+q.name+' · '+distanceText(dist(q,player)),2);return;}
 requestTravel(zoneArray(q,i));
}
function enterSea(which=0){
 if(!gameReady||rank()<2||mode==='trial'||mode==='pause'&&priorMode==='trial'){notify('结丹后开放外星海传送',1.5);return}
 clearWild();clearCastingVisuals();resetFlight();for(let f of fx)remove(f.o);fx=[];for(let z of zonesFX){remove(z.o);remove(z.inner)}zonesFX=[];
 const a=SEA_SECTORS[which]||SEA_SECTORS[0];level=Math.min(rank(),3);player.x=a.x;player.z=a.z+1.5;viewAnchorReady=false;
 player.dir=0;player.y=Math.max(.1,flatY(player.x,player.z));if(height(player.x,player.z)<.35){fly=true;wingFlying=canWing();if(wingFlying)ensureFlightWings();flightAltitude=wingFlying?7.2:4;}
 goal=null;setMode('explore');positionHero();if(camera){camera.position.set(player.x,player.y+5,player.z+13);camera.lookAt(player.x,player.y+1,player.z-2)}
 saveData.region=level;saveData.last={x:player.x,z:player.z};saveData.lastArrayId='sea-'+which;persist();world?.update?.(time,level,'explore',player);seaWasInside=true;desertWasInside=false;mainlandWasInside=false;seaSpawnTick=0;syncSea();refresh();notify('外星海 · '+a.name+' · 妖兽狩猎',2.3);
}
function enterDesert(i=0){
 const s=DESERT_SITES[i];if(!s)return;
 const a=desertArray(s,i);clearWild();clearCastingVisuals();resetFlight();for(let f of fx)remove(f.o);fx=[];for(let z of zonesFX){remove(z.o);remove(z.inner)}zonesFX=[];
 seaWasInside=false;desertWasInside=false;mainlandWasInside=false;player.x=a.x;player.z=a.z+1.5;player.y=flatY(player.x,player.z);player.dir=0;goal=null;viewAnchorReady=false;setMode('explore');world?.update?.(time,level,'explore',player);positionHero();
 if(camera){camera.position.set(player.x,player.y+5,player.z+12);camera.lookAt(player.x,player.y+1.2,player.z-2)}
 saveData.last={x:player.x,z:player.z};saveData.lastArrayId=a.id;saveData.waypoint=null;persist();seaSpawnTick=0;syncSea();refresh();notify('抵达 天沙大陆 · '+s.name,2.5);
}
function loseDesert(){
 const s=closestDesertSite(player);enterDesert(DESERT_SITES.indexOf(s));player.hp=hpMax();notify('已撤回最近天沙传送阵 · 修为与战利品保留',3);refresh();
}
function desertMenu(){
 if(training||mode==='trial'||mode==='pause'&&priorMode==='trial')return;stopForOverlay();
 const gate=travelAccess();modal('<div class="tag">天沙大陆 · 远方陆地</div><h2>天沙四境</h2><p>原著未详载城镇，四处据点为游戏原创探索区。结丹之后可由实体传送阵抵达。</p><div class="travel-gate-note"><b>'+(gate.ok?'阵法已激活 · 可以传送':'未进入传送阵')+'</b><span>'+(gate.node?gate.node.name+' · '+distanceText(gate.distance):'无可用阵址')+'</span><small>离开阵址只能标记导航；入阵并落地后方可通行。</small></div><div class="choices">'+DESERT_SITES.map((q,i)=>'<button data-desert="'+i+'" '+(rank()<2?'disabled':'')+'><strong>'+q.name+'传送阵</strong><small>'+q.desc+' · '+distanceText(dist(desertArray(q,i),player))+'</small></button>').join('')+'</div><button class="secondary" id="returnAtlas">返回山海图</button><button class="primary" id="backDesert">返回仙途</button>',true);
 selectButtons('[data-desert]',a=>requestTravel(desertArray(DESERT_SITES[+a.desert],+a.desert)));bind('returnAtlas',mapMenu);bind('backDesert',goBack);
}
function seaMenu(){
 if(training||mode==='trial'||mode==='pause'&&priorMode==='trial')return;stopForOverlay();
 const gate=travelAccess();
 modal('<div class="tag">外星海 · 猎妖海域</div><h2>万兽海图</h2><p>外星海全域分布妖兽，来自凡人维基的已核个体等级。高阶妖修有独立巢穴。跨海域只能由实体传送阵通行。</p><div class="travel-gate-note">'+(gate.ok?'已进入 '+gate.node.name+' · 可传送':('离最近传送阵 '+distanceText(gate.distance)+' · 选择海域只会标记导航，不能直接传送'))+'</div><div class="choices">'+SEA_SECTORS.map((a,i)=>'<button data-sea="'+i+'" '+(rank()<2?'disabled':'')+'><strong>'+a.name+'</strong><small>'+a.desc+' · '+distanceText(dist(a,player))+'</small></button>').join('')+'</div><div class="detailbox"><b>外海妖兽级别</b><br>'+SEA_SPECIES.map(a=>'<a class="wiki-link" href="'+a.source+'" target="_blank" rel="noopener noreferrer">'+a.grade+'级 · '+a.name+'</a> · '+a.realm).join('<br>')+'<br>猎获妖丹 '+Object.values(saveData.seaCores||{}).reduce((a,b)=>a+b,0)+' 枚 · 野外击杀 '+(saveData.seaKills||0)+'</div><button id="backSea" class="primary">返回仙途</button>',true);
 selectButtons('[data-sea]',a=>requestTravel(seaArray(SEA_SECTORS[+a.sea],+a.sea)));bind('backSea',goBack);
}
function loseSea(){
 clearWild();clearCastingVisuals();resetFlight();let n=closestArray(travelNodes.filter(a=>a.kind==='sea'),player);enterSea(n?.index??0);setMode('explore');player.hp=hpMax();notify('外星海遭遇强敌 · 已撤回最近安全传送阵，修为与妖丹保留',4);refresh();
}
function loseMainland(){clearWild();clearCastingVisuals();resetFlight();const a=closestArray(travelNodes.filter(n=>n.kind==='zone'&&n.requiredRank<=rank()),player);teleport(a?.index??0,{arriveAtArray:true});setMode('explore');player.hp=hpMax();invul=3;notify('野外战败 · 已撤回最近已解锁的陆上传送阵，修为与背包保留',4);refresh();}
// level is the arena/region index. Rank and substage are the persistent cultivation state.
const rank=()=>training?3:saveData.unlocked, minor=()=>training?5:saveData.substage;
const realmName=()=>realms[rank()]+SUBSTAGES[minor()];
const xpNeed=()=>stageNeed(rank(),minor()), xpPercent=()=>training?100:Math.floor(saveData.cultivationXP/xpNeed()*100);
const goalQi=()=>10+level*3, maxMob=()=>4+level, hpMax=()=>Math.round(currentBuild.hp+rank()*9+minor()*3);
function cultivationGain(base){if(training||!profile)return;let before=hpMax(),a=addCultivation(saveData,base,currentBuild.cult);if(a.advanced){player.hp=Math.min(hpMax(),player.hp+hpMax()-before);notify('小境界突破 · '+realmName(),2.4)}persist();if(profile&&gameReady){$('sect').textContent=currentBuild.sect.name+' · '+realmName();$('cultBar').style.width=xpPercent()+'%';$('cultLabel').textContent='修为 '+xpPercent()+'%'}return a;}

function safeAudio(){if(saveData.opts.sfx!==false)unlockSFX();const a=$('bgm');if(saveData.opts.music){a.volume=.24;const p=a.play();if(p?.catch)p.catch(()=>{})}}
function effect(kind){if(saveData.opts.sfx!==false)playSFX(kind)}
function tone(freq=.0,duration=.12,vol=.018,kind='sine'){if(saveData.opts.sfx===false||!freq)return;try{musicCtx||=new (window.AudioContext||window.webkitAudioContext)();if(musicCtx.state==='suspended')musicCtx.resume();let n=musicCtx.currentTime,o=musicCtx.createOscillator(),g=musicCtx.createGain();o.type=kind;o.frequency.setValueAtTime(freq,n);o.frequency.exponentialRampToValueAtTime(freq*.7,n+duration);g.gain.setValueAtTime(vol,n);g.gain.exponentialRampToValueAtTime(.001,n+duration);o.connect(g);g.connect(musicCtx.destination);o.start();o.stop(n+duration)}catch{}}
function notify(text,secs=2){$('toast').textContent=text;$('toast').classList.add('on');toastEnd=time+secs}
function active(){return mode==='explore'||mode==='trial'}
function applyQuestDrawer(){const collapsed=!!saveData.opts.questCollapsed,drawer=$('questDrawer'),content=$('questContent'),button=$('questToggle');if(!drawer||!content||!button)return;
 drawer.classList.toggle('quest-collapsed',collapsed);content.hidden=collapsed;button.setAttribute?.('aria-expanded',String(!collapsed));button.setAttribute?.('aria-label',collapsed?'展开任务':'收起任务');
 const mini=$('questMiniTitle');if(mini)mini.textContent=collapsed?'任务 '+String(level+1).padStart(2,'0')+'/08':'任务';
 const mark=$('questToggleMark');if(mark)mark.textContent=collapsed?'›':'‹';
}
function toggleQuestDrawer(){if(!active())return;saveData.opts.questCollapsed=!saveData.opts.questCollapsed;persistPreferences();applyQuestDrawer()}

function setMode(m){resetViewInput();mode=m;if(m!=='trial'){$('bossHud').hidden=true;$('hud').classList.remove('boss-active')}keys.clear();goal=null;joy.x=joy.y=0;resetKnob();if(active()){ $('modal').hidden=true;$('hud').hidden=false;}else{$('modal').hidden=false}}
function modal(html,wide=false){$('modal').classList.remove('title-screen');$('panel').className='panel'+(wide?' wide':'');$('panel').innerHTML=html;$('modal').hidden=false;$('panel').scrollTop=0;}
function bind(id,f){const e=$(id);if(e)e.onclick=f}
function selectButtons(sel,callback){document.querySelectorAll(sel).forEach(b=>b.onclick=()=>callback(b.dataset))}
function step(n){return '<div class="step">'+['测灵根','择修士','入宗门','选功法'].map((a,i)=>'<i class="'+(i===n?'on':'')+'">'+(i+1)+'. '+a+'</i>').join('')+'</div>'}
function attrs(root){return '<div class="attr">'+(root?.attrs||[]).map(a=>'<span style="color:'+attrColors[a]+'">'+a+'</span>').join('')+'</div>'}
function modelThumb(id,beast=false){const key=(beast?'b':'h')+id;if(modelThumbs.has(key))return modelThumbs.get(key);if(!document.createElement)return '';try{let v=new SoftwareRenderer();v.setSize(160,160);let ss=new T.Scene(),m=beast?makeBeast(+id,true):makeHero(getBy(HEROES,id));ss.add(m.object);let c=new T.PerspectiveCamera(33,1,.1,40);if(beast){c.position.set(4,3.0,-5.8);c.lookAt(0,1.15,.1)}else{c.position.set(.42,1.68,-2.76);c.lookAt(0,1.43,0)}v.render(ss,c);let url=v.domElement.toDataURL('image/png');modelThumbs.set(key,url);return url}catch(e){return ''}}
async function inspectModel(type,index,fromTitle=true,returnBag=false){lab=null;if(type==='hero'&&HEROES[index].id==='han')await loadHanli();const actor=type==='hero'?makeHero(HEROES[index]):null;const obj=type==='hero'?actor.object:type==='beast'?makeBeast(index,true).object:type==='wing'?makeFengleiWings():type==='item'&&index!=='sword'?makeItemModel(index):makeBambooSword(true);let name=type==='hero'?HEROES[index].name:type==='beast'?BOSSES[index].name:type==='wing'?'风雷翅':type==='item'&&index!=='sword'?itemName(index):'青竹蜂云剑';let triangles=0;obj.traverseVisible(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});modal('<div class="tag">三维模型检视 · 拖动旋转</div><h2>'+name+'</h2><div id="labView" class="labView"></div><div class="row"><button id="prev">上一件</button><button id="next">下一件</button><button id="back">'+(returnBag?'返回背包':'返回图鉴')+'</button></div>'+(type==='hero'?'<div class="row"><button id="modelFace">面部特写</button><button id="modelFull">全身检视</button></div><div class="row motion-preview"><button id="modelIdle">待机</button><button id="modelRun">奔跑</button><button id="modelCast">施法</button><button id="modelFlight">飞行</button></div>':'')+'<p class="note">实际游戏三维网格 · '+(obj.userData.blenderGLB?'混元高模衍生 · 26骨骼 · 8组动作 · ':'')+Math.round(triangles).toLocaleString('zh-CN')+' 个三角面。可360°旋转；非官方复刻模型。'+(type==='hero'?'<a class="wiki-link" target="_blank" rel="noopener noreferrer" href="'+HERO_ART[HEROES[index].id].page+'">查看 Wiki 原图及设定</a>':'')+'</p>');let sc=new T.Scene();sc.background=new T.Color(0x172932);let hemi=new T.HemisphereLight(0xe7f2f8,0x56614c,2.3),sun=new T.DirectionalLight(0xffe4c0,3.0);sun.position.set(-4,6,-5);sc.add(hemi,sun,obj);let box=new T.Box3().setFromObject(obj),center=box.getCenter(new T.Vector3()),size=box.getSize(new T.Vector3()),root=new T.Group();let faceCenter=null;if(type==='hero'){const face=obj.getObjectByName('anatomical-'+HEROES[index].id+'-skin');if(obj.userData.blenderGLB)faceCenter=new T.Vector3(0,1.86,-.13);else if(face)faceCenter=new T.Box3().setFromObject(face).getCenter(new T.Vector3());center.x=0;center.z=0;center.y=(faceCenter?.y||1.83)*.56;}sc.remove(obj);obj.position.sub(center);root.add(obj);sc.add(root);const stand=new T.Mesh(new T.CylinderGeometry(Math.max(.38,size.x*.5),Math.max(.43,size.x*.55),.10,48),new T.MeshStandardMaterial({color:0x546761,metalness:.15,roughness:.67}));stand.position.y=type==='hero'?-center.y-.05:-size.y*.5-.05;sc.add(stand);$('panel').classList.add('model-panel');let view=$('labView'),v;try{v=new T.WebGLRenderer({antialias:true,alpha:false});v.toneMapping=T.ACESFilmicToneMapping;v.toneMappingExposure=1.05;v.setPixelRatio(Math.min(devicePixelRatio,1.5));makeEnvironment(v,sc);}catch{v=new SoftwareRenderer()}let w=Math.min(700,Math.max(260,view.clientWidth||400)),vh=Math.min(400,Math.max(150,innerHeight-(type==='hero'&&innerWidth>innerHeight&&innerHeight<510?52:156)),w);v.setSize(w,vh);view.appendChild(v.domElement);let cam=new T.PerspectiveCamera(39,w/vh,.1,40),dist=Math.max(size.x,size.y,size.z)*(obj.userData.blenderGLB?1.76:1.52);lab={v,sc,root,cam,theta:Math.PI+.18,phi:.10,dist,drag:null,targetY:0,targetX:0,targetZ:0,actor,previewMode:null,previewMotion:createMotionState(),previewTime:0,previewTick:0};function move(){if(!lab)return;let a=lab;cam.position.set(a.targetX+Math.sin(a.theta)*a.dist,a.targetY+Math.sin(a.phi)*a.dist,a.targetZ+Math.cos(a.theta)*a.dist);cam.lookAt(a.targetX,a.targetY,a.targetZ);v.render(sc,cam)}move();const currentLab=lab;lab.draw=move;
 function preview(name){if(lab!==currentLab||!actor)return;lab.previewMode=name;lab.previewMotion.clear();if(name==='Cast')lab.previewMotion.start('Cast');for(let [id,a] of [['modelIdle','Idle'],['modelRun','Run'],['modelCast','Cast'],['modelFlight','Flight']])$(id)?.classList.toggle('selected',a===name);}
 bind('modelIdle',()=>preview('Idle'));bind('modelRun',()=>preview('Run'));bind('modelCast',()=>preview('Cast'));bind('modelFlight',()=>preview('Flight'));
 onCharacterTexturesReady(()=>{if(lab===currentLab)move()});bind('modelFace',()=>{lab.targetY=faceCenter?faceCenter.y-center.y+.035:size.y*.32;lab.targetX=faceCenter?faceCenter.x-center.x:0;lab.targetZ=faceCenter?faceCenter.z-center.z:0;lab.dist=Math.max(.65,dist*.25);lab.phi=.02;move()});bind('modelFull',()=>{lab.targetY=lab.targetX=lab.targetZ=0;lab.dist=dist;lab.phi=.1;move()});v.domElement.addEventListener('pointerdown',e=>{lab.drag={x:e.clientX,y:e.clientY};v.domElement.setPointerCapture(e.pointerId)});v.domElement.addEventListener('pointermove',e=>{if(!lab?.drag)return;lab.theta+=(e.clientX-lab.drag.x)*.008;lab.phi=clamp(lab.phi+(e.clientY-lab.drag.y)*.004,-.6,.65);lab.drag={x:e.clientX,y:e.clientY};move()});v.domElement.addEventListener('pointerup',()=>{if(lab)lab.drag=null});v.domElement.addEventListener('wheel',e=>{e.preventDefault();lab.dist=clamp(lab.dist+e.deltaY*.004,dist*.20,dist*1.8);move()},{passive:false});function close(){if(lab){try{lab.v.dispose?.()}catch{}lab=null}}function nav(d){close();let k=type==='sword'?0:index+d;if(type==='item'){let ids=['sword',...ITEM_IDS],n=(ids.indexOf(index)+d+ids.length)%ids.length;inspectModel('item',ids[n],fromTitle,returnBag)}else if(type==='wing')inspectModel('sword',0,fromTitle);else if(type==='sword')inspectModel('hero',d>0?0:HEROES.length-1,fromTitle);else if(type==='hero'&&(k<0||k>=HEROES.length))inspectModel('sword',0,fromTitle);else if(type==='beast'&&(k<0||k>=8))inspectModel('sword',0,fromTitle);else inspectModel(type,k,fromTitle)}bind('prev',()=>nav(-1));bind('next',()=>nav(1));bind('back',()=>{close();if(returnBag)inventoryMenu(index);else wikiMenu(fromTitle)});}
function artURL(id,beast=false){return (beast?beastArt[id]:HERO_ART[id]?.image)||modelThumb(id,beast)}
function modelPortrait(el,id,beast=false){let data=artURL(id,beast);el.referrerPolicy='no-referrer';el.onerror=()=>{el.onerror=null;el.src=modelThumb(id,beast)};if(data)el.src=data;else el.removeAttribute?.('src')}
function attachArtFallback(){document.querySelectorAll('img[data-hero-art],img[data-beast-art]').forEach(el=>{el.onerror=()=>{el.onerror=null;el.src=el.dataset.heroArt?modelThumb(el.dataset.heroArt):modelThumb(+el.dataset.beastArt,true)}})}
function isHan(){return currentBuild.hero.id==='han'}
function bladeTier(){return training?72:rank()<2?3:rank()<3?12:Math.max(12,saveData.forged||0)}
function useMana(n){if(training&&mana<n)mana=100;if(mana<n){notify('真元不足 · 稍候回复',.8);return false}mana-=n;return true}
function clearCastingVisuals(){characterMotion.clear();attackAnim=0;clearWingBurst();projectiles=[];projectileSwarm?.hide();if(swarmTrace){scene?.remove(swarmTrace);swarmTrace=null;}if(formation){formation.o.dispose();formation=null}for(let f of fxGroups){scene?.remove(f.o)}fxGroups=[];targetLock=null;}
function clearExtras(){clearCastingVisuals();thunderCD=arrayCD=0;mana=100;bossRage=0;}
function trainingStart(){if(!gameReady)return;safeAudio();trainingBefore={profile:profile,level:saveData.region};training=true;profile={root:{id:'heaven',attrs:['木']},hero:'han',sect:'huang',method:'qing'};level=3;clearTrial();buildPlayer();teleport(3,{arriveAtArray:false});setMode('explore');startTrial();qi=goalQi();startBoss();boss.hp=boss.maxHp=170;notify('试剑秘境 · 72剑已解锁 · 生命保底',2.6);refresh();}
function leaveTraining(){clearTrial();training=false;profile=trainingBefore?.profile||saveData.profile;level=saveData.region;trainingBefore=null;buildPlayer();let q=zones[level];player.x=q.x;player.z=q.z+10;positionHero();startScreen();}
function lockEnemy(){if(!active())return;targetLock=boss&&!boss.dead?boss:nearest(14);notify(targetLock?'神识锁定目标':'无敌人，技能朝当前方向释放',.9)}
function getTarget(range=9){return targetLock&&!targetLock.dead&&dist(player,targetLock)<range?targetLock:nearest(range)}
// Target-free casting uses a real point in the 3D world, never a fake enemy or reward.
function freeAim(distance=7,spread=0,ground=false){
 let d=player.dir+spread,x=clamp(player.x-Math.sin(d)*distance,-WORLD,WORLD),z=clamp(player.z-Math.cos(d)*distance,-WORLD,WORLD);
 return {x,z,y:Math.max(.1,flatY(x,z))+(ground?0:flightAltitude),virtual:true,dead:false};
}
function freeVolley(count,range,damage){let targets=Array.from({length:Math.min(count,8)},(_,i)=>freeAim(range,(i-(Math.min(count,8)-1)/2)*.065));volley(count,targets,damage)}

function addProjectile(target,damage,index=0,count=1,spread=.50){if(!target||target.dead)return;let ang=(index/(Math.max(1,count)))*Math.PI*2,origin=new T.Vector3(player.x+Math.sin(ang)*spread,player.y+1.35+(index%3)*.18,player.z+Math.cos(ang)*spread);const end=new T.Vector3(target.x,target.y+.9,target.z);projectiles.push({target,damage,origin,phase:-(index%12)*.032,duration:.25+Math.min(.55,origin.distanceTo(end)*.052),angle:ang,pos:origin.clone(),last:origin.clone(),dir:new T.Vector3(0,1,0),scale:.72+(index%4)*.075});if(projectiles.length>72)projectiles.splice(0,projectiles.length-72);}
function prepareSwarm(){if(!projectileSwarm&&scene)projectileSwarm=new SwordSwarm(scene,72);if(!swarmTrace&&scene){let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(72*6),3));g.setDrawRange(0,0);swarmTrace=new T.LineSegments(g,new T.LineBasicMaterial({color:0x8fffc5,transparent:true,opacity:.72,blending:T.AdditiveBlending,depthWrite:false}));swarmTrace.frustumCulled=false;scene.add(swarmTrace)}}
function volley(count,targets,damage){if(!targets.length)return;prepareSwarm();let n=Math.max(1,count);for(let i=0;i<n;i++){let target=targets[i%targets.length];addProjectile(target,damage*targets.length/n,i,n,1.0+Math.min(1,n*.016));}}
function actualLightning(a,b,color=0xf7cf73){let root=new T.Group();let top=new T.Vector3(a.x,a.y+1.6,a.z),end=new T.Vector3(b.x,b.y+.8,b.z);for(let j=0;j<4;j++){let pts=[top.clone()];for(let i=1;i<7;i++){let t=i/7,pp=top.clone().lerp(end,t);pp.x+=Math.sin(i*2.17+j*2)*.35;pp.y+=Math.sin(i*1.2+j)*.31;pp.z+=Math.cos(i*1.5+j)*.36;pts.push(pp)}pts.push(end.clone());let geo=new T.BufferGeometry().setFromPoints(pts),mat=new T.LineBasicMaterial({color:j%2?color:0xfff2b8,transparent:true,opacity:.95,blending:T.AdditiveBlending,depthWrite:false});root.add(new T.Line(geo,mat));}scene.add(root);fxGroups.push({o:root,l:.37,ttl:.37,kind:'lightning'});}
function thunder(){if(!active()||!isHan()||thunderCD>0)return;if(!training&&rank()<2){notify('结丹境开启辟邪神雷',1);return}if(!useMana(21))return;thunderCD=7.8;playMotion('Cast');let t=getTarget(12)||freeAim(8,0,true);if(!t.virtual)aimEnemy(t);else{actualLightning(player,t,0xffd98b);actualLightning({x:t.x,y:t.y+12,z:t.z},t,0xffd98b)}let nearby=mobs.filter(m=>!m.dead&&dist(t,m)<4.2);for(let m of nearby){actualLightning(player,m);hurtMob(m,(m.big?7.5:5.5)*currentBuild.damage,1.3)}ringFX(t.x,t.z,3.3,0xffd98b,.72);sparks(t.x,t.y+1,t.z,0xffd98b,38);notify('辟邪神雷',1.3);effect('thunder');refresh();}
function fengleiWings(){if(wingFlying||bloodEscapeActive){effect('wing');return}let g=makeFengleiWings(quality==='high');g.position.set(player.x,player.y+1.37,player.z);g.rotation.y=player.dir;scene.add(g);fxGroups.push({o:g,l:2.15,ttl:2.15,kind:'wings'});animateFenglei(g,0,1);effect('wing');}
function canWing(){return isHan()&&(training||rank()>=2)}
function canBloodEscape(){return isHan()&&(training||rank()>=BLOOD_ESCAPE.unlock)}
function ensureBloodAura(){
 if(!bloodAura){
  bloodAura=new T.Group();bloodAura.name='燃血风雷护体 · 持续灵气';
  const m=new T.MeshBasicMaterial({color:0xff7861,transparent:true,opacity:.50,depthWrite:false,blending:T.AdditiveBlending});
  const n=new T.MeshBasicMaterial({color:0xffd08b,transparent:true,opacity:.47,depthWrite:false,blending:T.AdditiveBlending});
  for(let k=0;k<3;k++){const r=new T.Mesh(new T.TorusGeometry(1.08+k*.12,k===1?.017:.025,7,64),k===1?n:m);r.rotation.set(k===0?Math.PI/2:.62+k*.51,k*.84,0);r.position.y=k===0?-.54:.11;bloodAura.add(r)}
  for(let i=0;i<5;i++){const pts=[];for(let j=0;j<15;j++){const a=i*TAU/5+j*.21,r=1.16+.08*Math.sin(j*8.2+i);pts.push(new T.Vector3(Math.cos(a)*r,-.73+j*.11,Math.sin(a)*r));}const arc=new T.Line(new T.BufferGeometry().setFromPoints(pts),new T.LineBasicMaterial({color:i%2?0xffe0a3:0xff624c,transparent:true,opacity:.68,depthWrite:false,blending:T.AdditiveBlending}));bloodAura.add(arc);}
  bloodAura.visible=false;scene.add(bloodAura);
  bloodTrail=new T.Group();bloodTrail.name='血影飞遁尾迹';for(let i=0;i<2;i++){let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(new Float32Array(18*3),3));g.setDrawRange(0,0);let line=new T.Line(g,new T.LineBasicMaterial({color:i?0xffbb82:0xff4d55,transparent:true,opacity:.86,depthWrite:false,blending:T.AdditiveBlending}));line.frustumCulled=false;bloodTrail.add(line)}
  bloodTrail.visible=false;scene.add(bloodTrail);
 }
 bloodAura.visible=true;bloodTrail.visible=true;return bloodAura
}
function stopBloodEscape(reason='',quiet=false){
 if(!bloodEscapeActive)return; bloodEscapeActive=false;
 if(flightVisual)setFengleiBlood(flightVisual,false);if(bloodAura)bloodAura.visible=false;if(bloodTrail)bloodTrail.visible=false;
 bloodPath=[];bloodSample=0;
 if(reason&&!quiet)notify(reason,2.2);
}
function toggleBloodEscape(){
 if(!active())return;if(bloodEscapeActive){stopBloodEscape(mode==='explore'?'燃血已止 · 恢复普通风雷翅':'燃血已止 · 风雷护体解除');positionHero();refresh();return}
 if(!canBloodEscape()){notify('韩立元婴期解锁血影风雷遁',1.8);return}
 const start=bloodStart(player.hp,hpMax(),training);if(!start.ok){notify('精血不足，无法催动血影风雷遁',1.8);return}
 player.hp=start.hp;playMotion('Guard');bloodEscapeActive=true;bloodPath=[];bloodSample=0;clearWingBurst();ensureFlightWings();setFengleiBlood(flightVisual,true);ensureBloodAura();
 if(mode==='explore'){fly=true;wingFlying=true;notify('燃血·风雷遁 · 105m/s基础遁速 · 再按关闭',2.3)}else{notify('燃血·风雷盾 · 持续护体减伤',2.2)}
 effect('bloodEscape');positionHero();refresh()
}
function tickBloodEscape(dt){
 if(!bloodEscapeActive)return;
 if(!active()||!canBloodEscape()){stopBloodEscape('',true);return}
 const result=bloodTick(player.hp,hpMax(),dt,training);player.hp=result.hp;
 if(!result.active){stopBloodEscape(mode==='explore'?'精血不足 · 已退回普通飞行':'精血不足 · 风雷护体解除');return}
}
function updateBloodVisual(dt){
 if(!bloodEscapeActive||!bloodAura)return;
 bloodAura.position.set(player.x,player.y+1.1,player.z);bloodAura.rotation.y=time*1.6;
 bloodSample+=dt;if(bloodSample>=.045){bloodSample=0;bloodPath.unshift({x:player.x,y:player.y,z:player.z,dir:player.dir});if(bloodPath.length>18)bloodPath.length=18}
 if(bloodTrail)for(let k=0;k<bloodTrail.children.length;k++){let line=bloodTrail.children[k],a=line.geometry.attributes.position,s=k===0?-1:1;for(let i=0;i<bloodPath.length;i++){let p=bloodPath[i];a.setXYZ(i,p.x+s*Math.cos(p.dir)*1.25,p.y+1.36,p.z-s*Math.sin(p.dir)*1.25)}a.needsUpdate=true;line.geometry.setDrawRange(0,bloodPath.length);line.visible=bloodPath.length>1;}
}

function clearWingBurst(){for(let f of fxGroups.filter(f=>f.kind==='wings')){scene?.remove(f.o);f.o.traverse(o=>{o.geometry?.dispose();if(o.isLine)o.material?.dispose()})}fxGroups=fxGroups.filter(f=>f.kind!=='wings')}
function ensureFlightWings(){if(!flightVisual){flightVisual=makeFengleiWings(quality==='high');flightVisual.name='韩立 · 风雷翅持续飞行';flightVisual.visible=false;scene.add(flightVisual)}return flightVisual}
function resetFlight(){stopBloodEscape('',true);fly=false;wingFlying=false;flightAltitude=0;if(flightVisual)flightVisual.visible=false;if(flightSword)flightSword.visible=false;}
function toggleWingFlight(){
 if(mode!=='explore')return;
 if(!canWing()){notify('韩立结丹期解锁风雷翅',1.6);return}
 if(wingFlying){
  if(height(player.x,player.z)<.35){notify('水面无法降落，先飞到陆地',1.6);return}
  stopBloodEscape('',true);fly=false;wingFlying=false;notify('收起风雷翅 · 降落',1.4);effect('wing');
 }else{
  clearWingBurst();ensureFlightWings();fly=true;wingFlying=true;notify('风雷翅 · 振翅凌空 · 按'+controlUI.keyText('skill1')+'风雷遁',2.4);effect('wing');
 }
 positionHero();refresh();
}
function windEscape(){
 if(mode!=='explore'||!canWing()||sk1CD>0)return;
 if(!useMana(12))return;sk1CD=4.8*currentBuild.cool;playMotion('Dash');invul=.9;
 let old={x:player.x,y:player.y,z:player.z};let d=player.dir;
 // Follow current control direction while moving, otherwise escape straight ahead.
 let mx=(keys.has('d')||keys.has('arrowright')?1:0)-(keys.has('a')||keys.has('arrowleft')?1:0)+joy.x;
 let mz=(keys.has('s')||keys.has('arrowdown')?1:0)-(keys.has('w')||keys.has('arrowup')?1:0)+joy.y;
 if(Math.hypot(mx,mz)>.1){let dx=mx*Math.cos(camYaw)+mz*Math.sin(camYaw),dz=-mx*Math.sin(camYaw)+mz*Math.cos(camYaw);d=Math.atan2(-dx,-dz);player.dir=d;}
 let distance=bloodEscapeActive&&wingFlying?42:wingFlying?28:fly?22:14;
 moveTo(old.x-Math.sin(d)*distance,old.z-Math.cos(d)*distance,true);
 goal=null;positionHero();let end={x:player.x,y:player.y,z:player.z};
 if(dist(old,end)>.1){actualLightning(old,end,0xbceaff);ringFX(old.x,old.z,2.8,0xa9e2ff,.65);sparks(end.x,end.y+1.2,end.z,0xc8efff,24)}
 fengleiWings();notify('风雷遁 · '+Math.round(dist(old,end))+'m',1.4);screenShake=.22;refresh();
}
function castArray(){if(!active()||!isHan()||arrayCD>0||formation)return;if(!training&&(rank()<3||bladeTier()<36)){notify(rank()<3?'元婴境开启大庚剑阵':'请在背包·炼器台祭炼36柄飞剑',1.6);return}if(!useMana(38))return;let t=getTarget(13)||(mode==='explore'?freeAim(5,0,true):null),x=t?t.x:player.x,z=t?t.z:player.z,y=flatY(x,z)+.055,count=training?72:bladeTier()>=72?72:36;let o=makeFormation(scene,new T.Vector3(x,y,z),count,7.3);formation={o,x,z,r:7.3,life:6.8,ttl:6.8,tick:.32,count};arrayCD=18;playMotion('Array');notify('大庚剑阵 · '+count+'柄飞剑',2.0);screenShake=.20;effect('array');refresh();}
function updateCombatExtras(dt){
 mana=Math.min(100,mana+dt*(training?23:mode==='trial'&&phase==='boss'?8.7:14));thunderCD=Math.max(0,thunderCD-dt);arrayCD=Math.max(0,arrayCD-dt);
 if(projectiles.length){let active=[];for(let f of projectiles){f.phase+=dt;if(f.phase<0)continue;let t=C01(f.phase/f.duration);let end=new T.Vector3(f.target.x,f.target.y+.8,f.target.z);let old=f.pos.clone();f.pos.copy(f.origin).lerp(end,t);let arch=Math.sin(t*Math.PI);f.pos.y+=arch*(.95+Math.abs(Math.cos(f.angle))*.90);f.pos.x+=Math.sin(f.angle)*arch*.58;f.pos.z+=Math.cos(f.angle)*arch*.58;f.dir.copy(f.pos).sub(old);if(f.dir.lengthSq()<.000001)f.dir.copy(end).sub(f.pos);if(t>=1){if(!f.target.dead){if(!f.target.virtual)hurtMob(f.target,f.damage,.05);sparks(f.target.x,f.target.y+.8,f.target.z,0xa4ffd0,3)}f.dead=true;}else active.push(f);}
  projectiles=projectiles.filter(f=>!f.dead);if(projectileSwarm){projectileSwarm.show(active.length,i=>({p:active[i].pos,dir:active[i].dir,s:active[i].scale}));if(swarmTrace){let a=swarmTrace.geometry.attributes.position;for(let i=0;i<active.length;i++){let f=active[i],back=f.pos.clone().addScaledVector(f.dir.clone().normalize(),-.83);a.setXYZ(i*2,...f.pos.toArray());a.setXYZ(i*2+1,...back.toArray())}a.needsUpdate=true;swarmTrace.geometry.setDrawRange(0,active.length*2)}}
 }else{projectileSwarm?.hide();if(swarmTrace)swarmTrace.geometry.setDrawRange(0,0)}
 if(formation){let f=formation;f.life-=dt;f.tick-=dt;f.o.update(f.ttl-f.life,f.ttl);if(f.tick<=0){f.tick=.46;let hit=mobs.filter(m=>!m.dead&&dist(m,f)<f.r);for(let m of hit){hurtMob(m,(m.big?2.35:1.15)*currentBuild.damage,m.big?.22:.55);if(formation!==f)break;}if(formation===f)ringFX(f.x,f.z,f.r,0xffdd91,.4);}if(formation===f&&f.life<=0){f.o.dispose();formation=null;}}
 for(let f of fxGroups){f.l-=dt;if(f.kind==='wings'){f.o.position.set(player.x,player.y+1.37,player.z);f.o.rotation.y=player.dir;f.o.scale.setScalar(.89+.11*Math.min(1,(f.ttl-f.l)*5));animateFenglei(f.o,f.ttl-f.l,f.l)}else if(f.kind==='role'){f.o.rotation.y+=dt*.76;f.o.scale.setScalar(.72+(1-f.l/f.ttl)*.6);f.o.traverse(o=>{if(o.isMesh&&o.material.transparent)o.material.opacity=Math.max(0,f.l/f.ttl)})}else f.o.traverse(o=>{if(o.isLine)o.material.opacity=Math.max(0,f.l/f.ttl)});if(f.l<=0){scene.remove(f.o);if(f.kind==='wings')f.o.traverse(o=>{o.geometry?.dispose();if(o.isLine)o.material?.dispose()})}}fxGroups=fxGroups.filter(f=>f.l>0);
}
const C01=n=>Math.min(1,Math.max(0,n));
function startScreen(){viewAnchorReady=false;camPitch=VIEW_LIMITS.defaultPitch;camDist=VIEW_LIMITS.defaultZoom;
 setMode('title');$('hud').hidden=true;
 const continueLabel=profile?'继续仙途':'初踏仙途',saveInfo=profile?getBy(HEROES,profile.hero).name+' · '+realmName():'新道友 · 随机测灵根';
 modal('<div class="launch-brand"><span class="launch-seal">道</span><span>独立三维修仙世界</span></div><div class="launch-copy"><p class="launch-kicker">山河浩渺 · 仙途无涯</p><h1>一念登仙</h1><div class="launch-sub">山 海 问 道</div><div class="launch-divider"></div><p class="launch-desc">执剑入山海，以一念问长生。</p></div><div class="launch-actions"><button id="startGame" class="launch-play"><span><b>'+continueLabel+'</b><small>'+saveInfo+'</small></span><i>入世</i></button><div class="launch-options"><button id="training"><span>剑</span><b>试剑秘境</b><small>韩立 · 72柄飞剑</small></button><button id="wikiBtn"><span>卷</span><b>山海图鉴</b><small>角色和法宝3D检视</small></button>'+(profile?'<button id="setupAgain"><span>轮</span><b>轮回重修</b><small>需二次确认</small></button>':'')+'</div></div><div class="launch-footer"><span>13 位修士 · 八大境界 · 自由探索</span><span>'+ (renderer?.isSoftware?'兼容 3D 模式':'WebGL 实时渲染')+' · V27 · 非官方同人</span></div>');
 $('modal').classList.add('title-screen');$('panel').classList.add('launch-panel');
 bind('startGame',()=>{safeAudio();if(profile)enterWorld(true);else setup(0)});bind('setupAgain',()=>confirmReset());bind('wikiBtn',()=>wikiMenu(true));bind('training',trainingStart);
}
function setup(n){setMode('setup');$('hud').hidden=true;if(n===0){let q=draft.root&&getBy(ROOTS,draft.root.id);modal(step(n)+'<div class="tag">黄枫谷 · 测灵石</div><h2>'+(q?'天命已定':'你的灵根是什么？')+'</h2><div class="stone">'+(q?'灵':'测')+'</div>'+(q?'<h3 style="margin:3px 0">'+q.name+'</h3>'+attrs(draft.root)+'<p>'+q.detail+'<br>基础聚灵效率 <b style="color:#f8d591">'+q.speed.toFixed(2)+'×</b></p><button id="next" class="primary">择一修士</button>':'<p>随机测出五行、真灵根、天灵根或冰雷风变异灵根。资质不同，修行速率不同；逆天亦有机缘。</p><button id="measure" class="primary">触摸测灵石</button>')+'<p class="note">同人平衡抽取概率：伪灵根60%、真灵根34%、天灵根4%、变异2%。不是原著统计。</p>');bind('measure',()=>{safeAudio();draft.root=rollRoot();tone(740,.45,.035);setup(0)});bind('next',()=>setup(1));return}
 if(n===1){const h=getBy(HEROES,draft.hero);modal(step(n)+'<div class="tag">仙途化身</div><h2>十三修士 · 选择本命</h2><div class="hero-grid">'+HEROES.map(a=>'<button data-hero="'+a.id+'" class="'+(draft.hero===a.id?'selected':'')+'"><img src="'+artURL(a.id)+'" data-hero-art="'+a.id+'" referrerpolicy="no-referrer" alt="'+a.name+'"><strong>'+a.name+'</strong><small>'+a.role+'</small></button>').join('')+'</div><div class="detailbox"><b>'+h.name+' · '+h.skill1+'</b> '+h.s1+'　　<b>'+h.skill2+'</b> '+h.s2+'</div><div class="row"><button id="back">回看灵根</button><button id="next" class="primary">选择宗门</button></div><p class="note">同人平行世界，随机灵根与原作人物固定设定分开；角色选图为凡人维基 AI 同人图，战斗采用自主三维角色网格。<a class="wiki-link" target="_blank" rel="noopener noreferrer" href="'+HERO_ART[h.id].page+'">查看凡人维基人物图鉴</a></p>',true);attachArtFallback();selectButtons('[data-hero]',a=>{draft.hero=a.hero;setup(1)});bind('back',()=>setup(0));bind('next',()=>setup(2));return}
 if(n===2){modal(step(n)+'<div class="tag">越国与乱星海</div><h2>寻一立身宗门</h2><p>'+rootText(draft.root)+'　属性相合额外聚灵加成。</p><div class="choices">'+SECTS.map(a=>'<button data-sect="'+a.id+'" class="'+(draft.sect===a.id?'selected':'')+'"><strong>'+a.name+'</strong><small>'+a.effect+'</small></button>').join('')+'</div><div class="row"><button id="back">选择修士</button><button id="next" class="primary">藏经阁</button></div>',true);selectButtons('[data-sect]',a=>{draft.sect=a.sect;setup(2)});bind('back',()=>setup(1));bind('next',()=>setup(3));return}
 if(n===3){const b=calcBuild({...draft,root:draft.root},rank());modal(step(n)+'<div class="tag">藏经阁 · 九重仙法</div><h2>选取修炼功法</h2><div class="choices">'+METHODS.map(m=>'<button data-method="'+m.id+'" class="'+(draft.method===m.id?'selected':'')+'" '+(m.req>saveData.unlocked?'disabled':'')+'><strong>'+m.name+'</strong><small>'+(m.req>saveData.unlocked?'🔒 '+realms[m.req]+'境开启':m.desc)+'</small></button>').join('')+'</div><div class="detailbox"><b>聚灵 '+b.cult.toFixed(2)+'×　生命 '+b.hp+'</b>　 '+b.sect.name+' · '+b.hero.name+' · '+b.method.name+'</div><div class="row"><button id="back">返回宗门</button><button id="next" class="primary">踏入山海</button></div><p class="note">功法名称源自作品，具体战斗数据、解锁和门派加成为独立游戏平衡。</p>',true);selectButtons('[data-method]',a=>{draft.method=a.method;setup(3)});bind('back',()=>setup(2));bind('next',()=>{if(getBy(METHODS,draft.method).req>saveData.unlocked)draft.method='wuxing';saveData.profile=profile={...draft,partial:false};persist();enterWorld(false)});}
}
function resetLife(){
 clearTrial();seaRespawns.clear();training=false;trainingBefore=null;
 saveData=freshSave(saveData.opts);lastWildGain=null;pendingTravel=null;profile=null;level=0;draft={root:null,hero:'han',sect:'huang',method:'wuxing'};
 priorMode='explore';currentBuild=calcBuild(defaultProfile,0);mana=100;attackCD=sk1CD=sk2CD=dashCD=thunderCD=arrayCD=invul=shield=slow=attackAnim=screenShake=trialTime=clockTick=0;bossRage=0;fly=false;targetLock=null;activeGoal=false;
 player.x=saveData.last.x;player.z=saveData.last.z;player.y=height(player.x,player.z);player.dir=0;player.hp=hpMax();
 for(const n of resourceNodes){if(n.used){n.used=false;scene.add(n.g,n.s)}}
 persist();setup(0);
}
function confirmReset(){const fromTitle=mode==='title';modal('<div class="tag">轮回重修 · 重新开始</div><h2>从炼气期另启一世？</h2><p>确认后清除当前角色的境界、关卡、战绩、灵草矿石、飞剑及丹药，重新随机测灵根、择修士、入宗门、选功法。仅保留画面、音效和操作设置，新一世从炼气第一关开始。</p><button id="yes" class="primary">确认重修 · 从炼气开始</button><button id="no" class="secondary">取消 · 保留存档</button>');bind('yes',resetLife);bind('no',()=>{if(fromTitle)startScreen();else profileMenu()})}
function buildPlayer(){characterMotion.clear();attackAnim=0;currentBuild=calcBuild(profile||defaultProfile,rank());if(character)scene.remove(character.object);character=makeHero(currentBuild.hero);scene.add(character.object);setIcon($('skill1'),currentBuild.hero.id==='han'?'wing':currentBuild.hero.guard==='thunder'?'thunder':['dash','blink','fox'].includes(currentBuild.hero.guard)?'dash':'shield');setIcon($('skill2'),currentBuild.hero.id==='han'?'volley':({fire:'fire',ice:'ice',thunder:'thunder',swords:'volley',array:'array'})[currentBuild.hero.attack]||'spirit');const portrait=$('heroPortrait');modelPortrait(portrait,currentBuild.hero.id);$('name').textContent=currentBuild.hero.name;$('rootSeal').textContent=profile?.root?.attrs?.[0]||'灵';$('rootSeal').style.color=attrColors[profile?.root?.attrs?.[0]]||'#f6db9c';$('skill1Name').textContent=currentBuild.hero.skill1;$('skill2Name').textContent=currentBuild.hero.skill2;$('sk1Icon').textContent=currentBuild.hero.orn;$('sk2Icon').textContent=currentBuild.hero.attack==='swords'?'剑':currentBuild.hero.orn;$('skill1').title=currentBuild.hero.s1;$('skill2').title=currentBuild.hero.s2;}
function enterWorld(resume=false){if(!gameReady)return;level=saveData.region;clearTrial();buildPlayer();let a=resume?saveData.last:{x:zones[level].x,z:zones[level].z+17};player.x=clamp(a.x,-WORLD,WORLD);player.z=clamp(a.z,-WORLD,WORLD);player.hp=hpMax();player.y=height(player.x,player.z);player.dir=0;fly=false;if(resume&&height(player.x,player.z)<.35){fly=true;wingFlying=canWing();if(wingFlying)ensureFlightWings();flightAltitude=wingFlying?7.2:4;}camYaw=0;camPitch=VIEW_LIMITS.defaultPitch;viewAnchorReady=false;camera.position.set(player.x+1,player.y+7,player.z+12);saveData.region=level;saveData.last={x:player.x,z:player.z};persist();setMode('explore');world?.update?.(time,level,'explore',player);safeAudio();notify('踏入'+zones[level].name.split('·')[0]+' · 仙途开启',2.5);refresh();positionHero();}
function stopForOverlay(){if(active())priorMode=mode;setMode('pause')}
function goBack(){setMode(priorMode==='trial'?'trial':'explore');safeAudio();refresh()}
function methodMenu(){const h=currentBuild.hero;modal('<div class="tag">藏经阁 · 功法更换</div><h2>研习仙法</h2><p>当前 '+currentBuild.method.name+' · 灵根 '+rootText(profile.root)+'</p><div class="choices">'+METHODS.map(m=>'<button data-method="'+m.id+'" class="'+(profile.method===m.id?'selected':'')+'" '+(m.req>saveData.unlocked?'disabled':'')+'><strong>'+m.name+'</strong><small>'+(m.req>saveData.unlocked?'🔒 '+realms[m.req]+'境开启':m.desc)+'</small></button>').join('')+'</div><button id="back" class="secondary">返回道途</button>',true);selectButtons('[data-method]',a=>{profile.method=a.method;saveData.profile=profile;persist();currentBuild=calcBuild(profile,rank());player.hp=Math.min(player.hp,hpMax());methodMenu()});bind('back',profileMenu)}
function profileMenu(){if(!profile)return;if(training){stopForOverlay();modal('<h2>试剑秘境</h2><p>韩立 · 72柄飞剑 · 按 Q 风雷翅、E 飞剑、X 神雷、C 大庚剑阵。</p><button id="back" class="primary">继续试剑</button><button id="leave" class="secondary">退出演练</button>');bind('back',goBack);bind('leave',leaveTraining);return;}stopForOverlay();let p=currentBuild;modal('<div class="tag">修行道途</div><h2>'+p.hero.name+' · '+realmName()+'</h2><div style="display:flex;gap:16px;align-items:center;justify-content:center"><img src="'+modelThumb(p.hero.id)+'" style="width:110px;border-radius:9px"><div style="text-align:left"><h3 style="margin:3px 0">'+p.sect.name+'</h3><p style="margin:3px 0">'+rootText(profile.root)+'<br>'+p.method.name+'<br>聚灵 '+p.cult.toFixed(2)+'×</p></div></div><a class="wiki-link" href="'+HERO_ART[p.hero.id].page+'" target="_blank" rel="noopener noreferrer">人物百科与原图</a><div class="detailbox realm-summary"><b>当前修为：'+realmName()+'</b><br>小境界 '+(minor()+1)+'/6 · 修为 '+saveData.cultivationXP+'/'+xpNeed()+' <br><span>'+zones[level].name+'（所在区域，不影响修为）</span></div><div class="detailbox"><b>'+p.hero.skill1+'</b> '+p.hero.s1+'<br><b>'+p.hero.skill2+'</b> '+p.hero.s2+'</div><button id="back" class="primary">返回仙途</button><button id="cultivation" class="secondary" '+(priorMode==='trial'?'disabled':'')+'>静室修炼 · 查看境界与突破</button><button id="method" class="secondary" '+(priorMode==='trial'?'disabled':'')+'>研习其他功法</button><button id="change" class="secondary" '+(priorMode==='trial'?'disabled':'')+'>保留灵根 · 更换修士及宗门</button><button id="re" class="secondary" '+(priorMode==='trial'?'disabled':'')+'>另启一世 · 从炼气重修</button>');bind('back',goBack);bind('method',methodMenu);bind('cultivation',cultivationMenu);bind('change',()=>{draft=structuredClone(profile);setup(1)});bind('re',confirmReset)}
function cultivationMenu(){
 stopForOverlay();
 const ready=readyForBreakthrough(saveData), done=saveData.ascended;
 const stageList=SUBSTAGES.map((name,i)=>'<div class="realm-step '+(i===minor()?'current':i<minor()?'past':'')+'"><b>'+realms[rank()]+name+'</b><span>'+(i<minor()?'已达成':i===minor()?'当前':'未达成')+'</span></div>').join('');
 modal('<div class="tag">静室 · 吐纳天地灵气</div><h2>'+realmName()+'</h2><div class="realm-meter"><i style="width:'+xpPercent()+'%"></i></div><p>修为 '+saveData.cultivationXP+' / '+xpNeed()+' · 灵根与功法效率 '+currentBuild.cult.toFixed(2)+'×<br>'+(done?'大乘圆满 · 修行已达顶峰':ready?'修为圆满，野外击杀妖兽或挑战本境妖王即可突破大境界。':'野外猎妖可获得修为、突破全部大小境界；试炼、采集和吐纳仍可修炼。')+'</p><div class="realm-list">'+stageList+'</div><button id="meditate" class="primary" '+(ready||done?'disabled':'')+'>闭关吐纳 · 3秒</button><button id="realmTrial" class="secondary">'+(ready?'前往本境渡劫':'前往本境试炼')+'</button><button id="back" class="secondary">返回道途</button>');
 bind('meditate',()=>{let b=$('meditate'),timeLeft=3;b.disabled=true;b.textContent='吐纳中 · 3秒';let timer=setInterval(()=>{if($('meditate')!==b||mode!=='pause'){clearInterval(timer);return}timeLeft--;if(timeLeft>0){b.textContent='吐纳中 · '+timeLeft+'秒';return}clearInterval(timer);cultivationGain(14+rank()*4);cultivationMenu();},1000)});
 bind('realmTrial',()=>guideToTrial(rank()));bind('back',profileMenu);
}
let atlasView=null;
function mapMenu(){
 if(!profile)return;if(training){notify('试剑中不能传送');return;}stopForOverlay();
 const locked=priorMode==='trial',gate=travelAccess(),loc=geographicName(player.x,player.z),pins=zones.map((q,i)=>'<button class="atlas-pin '+(i===level&&!atSea()?'active':'')+'" style="left:'+mapRatio(q.x)*100+'%;top:'+mapRatio(q.z)*100+'%" data-zone="'+i+'" '+(i>rank()||locked?'disabled':'')+' title="'+q.name+'" aria-label="'+(gate.ok?'传送到':'导航至')+q.name+'">'+(i+1)+'</button>').join('')+DESERT_SITES.map((q,i)=>'<button class="atlas-pin desert-pin" style="left:'+mapRatio(q.x)*100+'%;top:'+mapRatio(q.z)*100+'%" data-desert="'+i+'" '+(rank()<2||locked?'disabled':'')+' title="天沙大陆·'+q.name+'" aria-label="'+(gate.ok?'传送到':'导航至')+'天沙大陆·'+q.name+'">'+['城','泉','遗','峡'][i]+'</button>').join('');
 modal('<div class="atlas-head"><div><div class="tag">人界山河 · 地形舆图</div><h2>修仙山海图</h2></div><div class="atlas-position"><b>'+loc+'</b><small>'+realmName()+' · X '+Math.round(player.x)+' / Z '+Math.round(player.z)+'</small></div><button id="back" class="atlas-close" aria-label="关闭地图">返回</button></div><div class="atlas-grid"><section class="atlas-map-area"><div class="atlas-toolbar"><button id="atlasMinus" aria-label="缩小地图">−</button><span id="atlasZoom">1.0×</span><button id="atlasPlus" aria-label="放大地图">＋</button><button id="atlasLocate">定位我</button><button id="atlasOverview">全图</button></div><div class="atlas-wrap" id="atlasFrame"><div class="atlas-layer" id="atlasLayer"><canvas id="atlasCanvas" width="1200" height="1200" aria-label="真实世界地形、区域和导航"></canvas>'+pins+'<button id="outerSeaPin" class="atlas-pin sea-pin" style="left:'+mapRatio(-315*WORLD_SCALE)*100+'%;top:'+mapRatio(-142*WORLD_SCALE)*100+'%" '+(rank()<2||locked?'disabled':'')+' title="外星海猎妖">妖</button><div class="atlas-player" id="atlasPlayer" style="left:'+mapRatio(player.x)*100+'%;top:'+mapRatio(player.z)*100+'%"><i style="rotate:'+(-player.dir)+'rad"></i></div></div><span class="atlas-map-hint" id="atlasHint">84公里大世界 · 地图仅导航 / 阵内传送</span></div><div class="atlas-legend"><span><i class="me-marker"></i>当前位置</span><span><i class="travel-marker"></i>传送点</span><span><i class="danger-marker"></i>外海妖域</span><span><i class="guide-marker"></i>导航</span></div></section><aside class="atlas-side"><div class="travel-gate-note"><b>'+(gate.ok?'阵法已激活 · 可以传送':'未进入传送阵')+'</b><span>'+(gate.ok?gate.node.name:(gate.node?gate.node.name+' · '+distanceText(gate.distance):'无可用阵址'))+'</span><small>'+(gate.ok?'选择已解锁地点':'远距离必须走到阵内并落地；点目的地只会标记最近阵。')+'</small>'+(gate.ok||locked?'':'<button id="guideArray">导航至最近传送阵</button>')+(pendingTravel?'<small>目的地：'+pendingTravel.name+'</small>'+(gate.ok&&!locked?'<button id="confirmPendingTravel">确认传送至 '+pendingTravel.name+'</button>':''):'')+'</div><div class="atlas-route"><b>导航标记</b><span id="guideStatus"></span><button id="clearGuide">清除</button></div><button id="outerSea" class="secondary sea-entry" '+(rank()<2||locked?'disabled':'')+'>外星海 · 猎妖海域<small>结丹后开放传送</small></button><button id="desertEntry" class="secondary sea-entry" '+(rank()<2||locked?'disabled':'')+'>天沙大陆 · 四处传送阵<small>古城、绿洲、遗迹、峡谷</small></button><div class="atlas-list" aria-label="地图传送点">'+zones.map((q,i)=>'<button data-zone="'+i+'" '+(i>rank()||locked?'disabled':'')+'><span class="map-node">'+(i+1)+'</span><div><b>'+q.name+'</b><small>'+realms[i]+' · '+(i>rank()?'未开启':(gate.ok?'阵内可传送':'标记阵址')+' · '+distanceText(dist(q,player)))+'</small></div></button>').join('')+'<div class="tag" style="margin-top:12px">天沙大陆 · 探索据点</div>'+DESERT_SITES.map((q,i)=>'<button data-desert="'+i+'" '+(rank()<2||locked?'disabled':'')+'><span class="map-node">沙</span><div><b>'+q.name+'传送阵</b><small>'+q.desc+' · '+distanceText(dist(q,player))+' · '+(rank()<2?'结丹解锁':gate.ok?'阵内可传送':'导航至阵址')+'</small></div></button>').join('')+'</div><p class="atlas-note">84km × 84km 原创比例世界，地形按设定方位绘制，人物和建筑按米尺度。<a href="https://fanrenwiki.com/geography/" target="_blank" rel="noopener noreferrer">参考原图</a></p></aside></div>',true);
 $('panel').classList.add('atlas-panel');
 atlasView={zoom:1,x:0,y:0,drag:null};
 const frame=$('atlasFrame'),layer=$('atlasLayer'),canvas=$('atlasCanvas');
 function applyView(){if(!atlasView||!layer)return;let max=(atlasView.zoom-1)*frame.clientWidth/2;atlasView.x=clamp(atlasView.x,-max,max);atlasView.y=clamp(atlasView.y,-max,max);layer.style.transform='translate('+atlasView.x+'px,'+atlasView.y+'px) scale('+atlasView.zoom+')';layer.style.setProperty('--pin-scale',1/atlasView.zoom);$('atlasZoom').textContent=atlasView.zoom.toFixed(1)+'×';$('atlasMinus').disabled=atlasView.zoom<=1;$('atlasPlus').disabled=atlasView.zoom>=20;}
 function changeZoom(z){let old=atlasView.zoom;atlasView.zoom=clamp(z,1,20);atlasView.x*=atlasView.zoom/old;atlasView.y*=atlasView.zoom/old;applyView()}
 function locate(){atlasView.zoom=12;let d=frame.clientWidth;atlasView.x=(.5-mapRatio(player.x))*d*atlasView.zoom;atlasView.y=(.5-mapRatio(player.z))*d*atlasView.zoom;applyView();}
 bind('atlasMinus',()=>changeZoom(atlasView.zoom/1.6));bind('atlasPlus',()=>changeZoom(atlasView.zoom*1.6));bind('atlasLocate',locate);bind('atlasOverview',()=>{atlasView.zoom=1;atlasView.x=atlasView.y=0;applyView()});
 function routeUpdate(){let p=saveData.waypoint; $('guideStatus').textContent=p?'目标 '+distanceText(dist(player,p))+' · '+geographicName(p.x,p.z):'点击地形设置导航点';$('clearGuide').disabled=!p||locked;paintAtlas(canvas,player,p,rank());}
 bind('clearGuide',()=>{saveData.waypoint=null;pendingTravel=null;persist();routeUpdate()});bind('confirmPendingTravel',()=>{if(pendingTravel)requestTravel(pendingTravel)});bind('guideArray',()=>{if(gate.node){markTravelPoint(gate.node);notify('已标记 '+gate.node.name+' · '+distanceText(gate.distance),2.4)}});
 canvas.addEventListener('pointerdown',e=>{atlasView.drag={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,move:false};canvas.setPointerCapture(e.pointerId);e.preventDefault()});
 canvas.addEventListener('pointermove',e=>{let d=atlasView.drag;if(!d||d.id!==e.pointerId)return;let dx=e.clientX-d.lx,dy=e.clientY-d.ly;d.lx=e.clientX;d.ly=e.clientY;if(Math.hypot(e.clientX-d.x,e.clientY-d.y)>5)d.move=true;if(d.move&&atlasView.zoom>1){atlasView.x+=dx;atlasView.y+=dy;applyView()}});
 canvas.addEventListener('pointerup',e=>{let d=atlasView.drag;atlasView.drag=null;if(!d||d.id!==e.pointerId||d.move||locked)return;let r=canvas.getBoundingClientRect();saveData.waypoint={x:mapCoord((e.clientX-r.left)/r.width),z:mapCoord((e.clientY-r.top)/r.height)};persist();routeUpdate();notify('已设置导航点',1.3)});
 canvas.addEventListener('pointercancel',()=>atlasView.drag=null);frame.addEventListener('wheel',e=>{e.preventDefault();changeZoom(atlasView.zoom*(e.deltaY>0?0.85:1.18))},{passive:false});
 routeUpdate();if(mapImage&&!mapImage.complete)mapImage.addEventListener('load',()=>{if($('atlasCanvas')===canvas)routeUpdate()},{once:true});applyView();
 bind('outerSea',seaMenu);bind('outerSeaPin',seaMenu);bind('desertEntry',desertMenu);selectButtons('[data-zone]',a=>requestTravel(zoneArray(zones[+a.zone],+a.zone)));selectButtons('[data-desert]',a=>requestTravel(desertArray(DESERT_SITES[+a.desert],+a.desert)));bind('back',goBack);
}
let bagSelection='herbs';
function bagItems(){
 const coreCounts=saveData.seaCores||{};
 return [
  {id:'herbs',name:'灵草',qty:saveData.herbs||0,unit:'株',rarity:'green',grade:'一品 · 炼丹材料',desc:'山野灵气滋养的药草。三株灵草可以炼制一颗回元丹。',source:'大世界采集、试炼奖励'},
  {id:'ore',name:'灵矿',qty:saveData.ore||0,unit:'块',rarity:'blue',grade:'二品 · 炼器材料',desc:'带有灵力的结晶矿石，可与庚精搭配强化本命飞剑。',source:'大世界采矿、试炼与猎妖'},
  {id:'pills',name:'回元丹',qty:saveData.pills||0,unit:'颗',rarity:'purple',grade:'三品 · 恢复丹药',desc:'服用后恢复生命上限的35%。满血时不会消耗。',source:'灵草炼制、试炼奖励'},
  {id:'geng',name:'庚精',qty:saveData.geng||0,unit:'份',rarity:'gold',grade:'珍品 · 炼器材料',desc:'祭炼青竹蜂云剑所需的珍稀金属性材料，增强大庚剑阵。',source:'结丹及以上秘境试炼'},
  {id:'sword',name:'青竹蜂云剑',qty:isHan()&&rank()>=2?bladeTier():saveData.forged||0,unit:'柄',rarity:'gold',grade:'本命法宝 · 剑修',desc:'韩立的本命成套飞剑。结丹修习十二剑，元婴后可祭炼三十六剑，进阶后七十二剑。当前已祭炼 '+(saveData.forged||0)+' 柄。',source:'结丹解锁 · 庚精祭炼'},
  ...[...new Map([...LAND_SPECIES,...DESERT_SPECIES,...SEA_SPECIES].map(a=>[a.grade,a])).values()].sort((a,b)=>a.grade-b.grade).map(a=>({id:'core'+a.grade,name:(a.grade>10?realms[speciesRank(a)]:a.grade+'级')+'妖丹',qty:coreCounts[a.grade]||0,unit:'枚',rarity:a.grade<=4?'green':a.grade<=7?'blue':a.grade<=9?'purple':a.grade<=12?'gold':'red',grade:wildName(a),desc:'野外猎妖掉落的真实战利品；高阶妖丹等级为游戏平衡。',source:'大世界妖兽 · '+a.name}))
 ];
}
function itemPic(item,cls=''){return '<img class="'+cls+'" src="art/items/'+(item.id.startsWith('core')?'core'+clamp(+item.id.slice(4),6,10):item.id)+'.png" alt="'+item.name+'" decoding="async" draggable="false">'}
function inventoryMenu(selected){
 if(training){notify('试剑演练不使用正式道具');return;}stopForOverlay();
 const items=bagItems();if(typeof selected==='string'&&items.some(i=>i.id===selected))bagSelection=selected;const item=items.find(i=>i.id===bagSelection)||items[0];
 const owned=items.filter(i=>i.qty>0).length,cores=Object.values(saveData.seaCores||{}).reduce((a,b)=>a+b,0),full=player.hp>=hpMax()-.01;
 modal('<div class="bag-head"><div><div class="tag">储物袋 · 乾坤纳物</div><h2>我的背包</h2></div><div class="bag-summary">已持有 '+owned+'/'+items.length+' 类<br><small>妖丹 '+cores+' 枚 · 猎杀 '+((saveData.seaKills||0)+(saveData.desertKills||0)+(saveData.landKills||0))+' 只</small></div></div><div class="bag-layout"><div class="bag-grid" aria-label="背包物品格">'+items.map(a=>'<button class="bag-card '+(a.id===item.id?'bag-selected ':'')+(!a.qty?'bag-empty':'')+'" data-item="'+a.id+'" data-rarity="'+a.rarity+'" aria-label="'+a.name+'，持有'+a.qty+a.unit+'"><div class="bag-art">'+itemPic(a)+'<span class="bag-count">'+a.qty+'</span></div><b>'+a.name+'</b></button>').join('')+'</div><section class="bag-detail" data-rarity="'+item.rarity+'"><div class="bag-detail-head">'+itemPic(item,'bag-detail-image')+'<div><h3>'+item.name+'</h3><small>'+item.grade+'</small><strong>持有 '+item.qty+' '+item.unit+'</strong></div></div><p>'+item.desc+'</p><div class="bag-origin">获得途径：'+item.source+'</div><button id="item3d" class="secondary bag-3d-btn">旋转检视 · 真实3D模型</button><div class="bag-actions"><button id="craft" class="secondary" '+(saveData.herbs<3?'disabled':'')+'>炼丹（3灵草）</button><button id="drink" class="secondary" '+(saveData.pills<1||full?'disabled':'')+'>'+(full?'生命已满':'服用回元丹')+'</button><button id="forge" class="secondary">祭炼飞剑</button></div></section></div><button id="back" class="bag-back primary">返回仙途</button>',true);
 $('panel').classList.add('bag-panel');
 selectButtons('[data-item]',a=>inventoryMenu(a.item));bind('item3d',()=>inspectModel('item',item.id,false,true));bind('forge',forgeMenu);
 bind('craft',()=>{if(saveData.herbs>=3){saveData.herbs-=3;saveData.pills++;persist();effect('shield');inventoryMenu('pills');notify('炼制成功 · 回元丹×1',1.5)}});
 bind('drink',()=>{if(saveData.pills>0&&player.hp<hpMax()-.01){saveData.pills--;player.hp=Math.min(hpMax(),player.hp+hpMax()*.35);persist();effect('shield');inventoryMenu('pills');notify('服用回元丹 · 气血恢复',1.5)}});
 bind('back',goBack);
}
function forgeMenu(){
 let n=saveData.forged||0,ready36=saveData.unlocked>=3&&saveData.geng>=1&&saveData.ore>=2&&n<36,ready72=saveData.unlocked>=5&&saveData.geng>=2&&saveData.ore>=3&&n>=36&&n<72;
 const items=bagItems(),find=id=>items.find(i=>i.id===id);
 modal('<div class="tag">炼器台 · 庚精祭炼</div><div class="forge-hero">'+itemPic(find('sword'))+'<div><h2>青竹蜂云剑</h2><small>已祭炼 '+n+' 柄 · '+(n>=72?'七十二剑圆满':n>=36?'三十六剑阵':'待庚精祭炼')+'</small></div></div><p>元婴期后强化36柄本命飞剑，后续炼至72柄。祭炼消耗庚精与灵矿。</p><div class="forge-materials"><div>'+itemPic(find('geng'))+'<b>庚精 ×'+(saveData.geng||0)+'</b></div><div>'+itemPic(find('ore'))+'<b>灵矿 ×'+saveData.ore+'</b></div></div><button id="f36" class="secondary" '+(!ready36?'disabled':'')+'>祭炼36剑 · 庚精1 / 灵矿2</button><button id="f72" class="secondary" '+(!ready72?'disabled':'')+'>祭炼72剑 · 庚精2 / 灵矿3</button><button id="back" class="primary">返回储物袋</button>');
 bind('f36',()=>{if(ready36){saveData.geng--;saveData.ore-=2;saveData.forged=36;persist();effect('array');forgeMenu()}});
 bind('f72',()=>{if(ready72){saveData.geng-=2;saveData.ore-=3;saveData.forged=72;persist();effect('array');forgeMenu()}});
 bind('back',()=>inventoryMenu('sword'));
}
function wikiMenu(fromTitle=false){if(!fromTitle)stopForOverlay();modal('<div class="tag">山海志 · 凡人维基资料</div><h2>八境妖兽图鉴</h2><p>图鉴物种及设定参考凡人维基；此处为平行幻境的原创关卡，不表示原作实际遭遇顺序。韩立采用混元3D生成高模的独立游戏衍生模型，其余人物采用基础拓扑及独立造型；法宝、妖兽为自行建模。图鉴采用凡人维基 AI 同人图（非官方立绘）；点击角色或妖兽可查看可旋转的独立自制3D模型。本游戏为非官方同人创作。</p><div class="detailbox"><b>青竹蜂云剑 · 大庚剑阵</b> 木属性本命成套飞剑；本作以全新细长金雷竹剑身、镂纹护手、竹节剑脊承载御剑、剑影分光与剑阵。<a class="wiki-link" href="https://fanrenwiki.com/artifacts/qing-zhu-feng-yun-jian/" target="_blank" rel="noopener noreferrer">飞剑原始参考</a><a class="wiki-link" href="https://fanrenwiki.com/entities/da-geng-jian-zhen/" target="_blank" rel="noopener noreferrer">大庚剑阵设定</a><button id="inspectSword" class="secondary">查看原创青竹蜂云剑模型</button><button id="inspectWing" class="secondary">风雷翅 · 青铜鹏首与青蓝羽鳞 3D 检视</button><button id="inspectPalm" class="secondary">掌天瓶 · 古玉浮雕 3D 检视</button><button id="inspectProps" class="secondary">灵草、矿石、丹药、妖丹 · 全部3D检视</button><a class="wiki-link" href="https://fanrenwiki.com/artifacts/feng-lei-chi/" target="_blank" rel="noopener noreferrer">风雷翅 Wiki 参考</a><p>燃血·风雷遁：韩立元婴境解锁，以精血维持高速遁行和风雷护体。同人持续模式参考动画第195集血影遁；启动扣除4%生命上限，每秒扣除3%，达到保护阈值自动关闭。</p><a class="wiki-link" href="https://rmji.wiki/zh/recaps/195/" target="_blank" rel="noopener noreferrer">血影遁剧情参考</a><a class="wiki-link" href="https://www.sohu.com/a/865806123_568249" target="_blank" rel="noopener noreferrer">动画画面参考</a><a class="wiki-link" href="https://www.bilibili.com/opus/1101551138156576777" target="_blank" rel="noopener noreferrer">官方周边参考</a></div><h3>十三修士 · Wiki 图鉴与3D模型</h3><div class="inspect-grid">'+HEROES.map((h,i)=>'<button data-inspect-hero="'+i+'"><img src="'+artURL(h.id)+'" data-hero-art="'+h.id+'" referrerpolicy="no-referrer" alt="'+h.name+'"><b>'+h.name+'</b><small>查看3D模型</small></button>').join('')+'</div><h3>八境妖兽 · Wiki 图鉴与3D模型</h3><div class="bestiary">'+BOSSES.map((b,i)=>'<div class="beast-card"><b>'+realms[i]+' · '+b.name+'</b><a href="'+WIKI+'creatures/'+beastPages[i]+'/" target="_blank" rel="noopener noreferrer"><img loading="lazy" referrerpolicy="no-referrer" src="'+artURL(i,true)+'" data-beast-art="'+i+'" alt="'+b.name+' · Wiki AI 同人图"></a><small>'+b.desc+'<br>Wiki AI 同人图 · 点击原始来源</small><button data-inspect-beast="'+i+'" class="secondary">查看3D模型</button></div>').join('')+'</div><div class="wiki-sources"><a class="wiki-link" href="'+WIKI+'creatures/" target="_blank" rel="noopener noreferrer">灵兽灵虫原始图鉴</a><a class="wiki-link" href="'+WIKI+'characters/" target="_blank" rel="noopener noreferrer">角色原始素材页</a><a class="wiki-link" href="'+WIKI+'artifacts/" target="_blank" rel="noopener noreferrer">法宝图鉴</a><a class="wiki-link" href="'+WIKI+'geography/" target="_blank" rel="noopener noreferrer">地图资料</a><a class="wiki-link" href="'+WIKI+'copyright/" target="_blank" rel="noopener noreferrer">版权说明</a></div><button id="back" class="primary">返回</button>',true);attachArtFallback();bind('back',fromTitle?startScreen:goBack);bind('inspectSword',()=>inspectModel('sword',0,fromTitle));bind('inspectWing',()=>inspectModel('wing',0,fromTitle));bind('inspectPalm',()=>inspectModel('item','palm',fromTitle));bind('inspectProps',()=>inspectModel('item','herbs',fromTitle));selectButtons('[data-inspect-hero]',a=>inspectModel('hero',+a.inspectHero,fromTitle));selectButtons('[data-inspect-beast]',a=>inspectModel('beast',+a.inspectBeast,fromTitle));}
function settingsMenu(){stopForOverlay();modal('<div class="tag">画面 · 音效 · 操作</div><h2>游戏设置</h2><div class="choices" style="grid-template-columns:repeat(2,1fr)"><button id="qualityHigh" class="'+(quality==='high'?'selected':'')+'"><strong>高画质</strong><small>高清分辨率、动态阴影</small></button><button id="qualityLow" class="'+(quality==='low'?'selected':'')+'"><strong>流畅模式</strong><small>减少像素与关闭阴影</small></button></div><button id="toggleMusic" class="secondary">背景音乐：'+(saveData.opts.music?'开启':'关闭')+'</button><button id="toggleSfx" class="secondary">技能音效：'+(saveData.opts.sfx!==false?'开启':'关闭')+'</button><button id="hidePC" class="secondary">电脑技能栏：'+(saveData.opts.pcHideSkills?'隐藏':'显示')+'</button><button id="keyConfig" class="secondary">电脑键位调整</button><button id="touchConfig" class="secondary">手机技能自由布局</button><div class="camera-settings"><label for="viewSensitivity">视角灵敏度 <output id="viewSensitivityValue">'+Math.round(sensitivity(saveData.opts.cameraSensitivity)*100)+'%</output></label><input id="viewSensitivity" type="range" min="55" max="190" step="5" value="'+Math.round(sensitivity(saveData.opts.cameraSensitivity)*100)+'"><small>手机右半屏：滑动环绕、双指缩放；电脑：鼠标拖动、滚轮缩放。</small><button id="resetView" class="secondary">镜头恢复默认</button></div><button id="wiki" class="secondary">山海志 · 百科图鉴</button><button id="back" class="primary">返回</button><button id="home" class="secondary">返回标题（结束当前试炼）</button>');bind('qualityHigh',()=>{applyQuality('high');settingsMenu()});bind('qualityLow',()=>{applyQuality('low');settingsMenu()});bind('toggleMusic',()=>{toggleMusic();settingsMenu()});bind('toggleSfx',()=>{saveData.opts.sfx=saveData.opts.sfx===false;persist();if(saveData.opts.sfx)effect('shield');settingsMenu()});bind('hidePC',controlUI.flipDesktop);bind('keyConfig',controlUI.keyMenu);bind('touchConfig',controlUI.startTouch);$('viewSensitivity').oninput=e=>{$('viewSensitivityValue').textContent=e.target.value+'%';saveData.opts.cameraSensitivity=+e.target.value/100;persistPreferences()};bind('resetView',()=>{saveData.opts.cameraSensitivity=1;persistPreferences();resetCameraView();settingsMenu()});bind('wiki',()=>wikiMenu(false));bind('back',goBack);bind('home',()=>{if(training)leaveTraining();else{clearTrial();startScreen()}})}
function applyQuality(v){quality=v;saveData.opts.quality=v;renderer.setPixelRatio(v==='high'?Math.min(devicePixelRatio,1.65):1);renderer.shadowMap.enabled=v==='high';scene.traverse(o=>{if(o.isDirectionalLight&&o.shadow)o.shadow.needsUpdate=true});persist();resize()}
function toggleMusic(){saveData.opts.music=!saveData.opts.music;$('music').textContent=saveData.opts.music?'♫':'×';if(saveData.opts.music)safeAudio();else $('bgm').pause();persist()}
function teleport(i,{arriveAtArray=false}={}){clearWild();seaWasInside=desertWasInside=mainlandWasInside=false;resetFlight();clearCastingVisuals();for(let z of zonesFX){remove(z.o);remove(z.inner)}zonesFX=[];for(let f of fx)remove(f.o);fx=[];level=i;const z=zones[i],a=zoneArray(z,i);player.x=arriveAtArray?a.x:z.x;player.z=arriveAtArray?a.z+1.5:z.z+4;player.y=height(player.x,player.z);player.dir=0;goal=null;fly=false;viewAnchorReady=false;qi=kills=0;player.hp=hpMax();world?.update?.(time,level,'explore',player);positionHero();if(camera){camera.position.set(player.x,player.y+4.8,player.z+10);camera.lookAt(player.x,player.y+1.2,player.z-1.4)}if(!training){saveData.region=level;saveData.last={x:player.x,z:player.z};persist()}}
function flatY(x,z){let y=height(x,z);for(const q of zones)if(Math.hypot(x-q.x,z-q.z)<(q===zones[0]?8.65:7.3))y=Math.max(y,q.y+.24);return y}
function positionHero(){
 player.y=Math.max(.1,flatY(player.x,player.z))+flightAltitude;
 character.object.position.set(player.x,player.y,player.z);character.object.rotation.y=player.dir;
 if(playerShadow){playerShadow.position.set(player.x,flatY(player.x,player.z)+.032,player.z);playerShadow.scale.setScalar(flightAltitude>.3?.65:1);playerShadow.material.opacity=flightAltitude>.3?.14:.24;}
 if(flightSword){flightSword.visible=fly&&!wingFlying&&mode==='explore';flightSword.position.set(player.x,player.y-.10,player.z);flightSword.rotation.y=player.dir;}
 if(flightVisual){flightVisual.visible=fly&&wingFlying&&mode==='explore'||bloodEscapeActive&&mode==='trial';flightVisual.position.set(player.x,player.y+1.37,player.z);flightVisual.rotation.y=player.dir;flightVisual.scale.setScalar(1.08);if(flightVisual.visible)animateFenglei(flightVisual,time,1);}
 if(bloodEscapeActive&&bloodAura)bloodAura.position.set(player.x,player.y+1.1,player.z);
}
function addRing(x,z,r,color,opacity=1){let g=new T.RingGeometry(r*.94,r,64);g.rotateX(-Math.PI/2);let o=new T.Mesh(g,new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));o.position.set(x,flatY(x,z)+.065,z);scene.add(o);return o}
function addSprite(x,y,z,color,scale,opacity=.8){let o=new T.Sprite(new T.SpriteMaterial({map:world.glowTex,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));o.position.set(x,y,z);o.scale.set(scale,scale,1);scene.add(o);return o}
function remove(o){if(!o)return;scene.remove(o);if(o.geometry)o.geometry.dispose();if(o.material&&!Array.isArray(o.material))o.material.dispose()}
function sparks(x,y,z,color,count=12){const arr=new Float32Array(count*3),vv=[];for(let i=0;i<count;i++){arr.set([x,y,z],i*3);vv.push([rng(-2,2),rng(.6,4),rng(-2,2)])}let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(arr,3));let o=new T.Points(g,new T.PointsMaterial({map:world.glowTex,color,size:.26,transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending}));scene.add(o);fx.push({o,kind:'spark',l:.7,ttl:.7,vv})}
function ringFX(x,z,r,color,ttl=.6){const o=addRing(x,z,r,color,.95);o.scale.setScalar(.3);fx.push({o,kind:'ring',l:ttl,ttl})}
function beam(a,b,color){let v=new T.Vector3(b.x-a.x,(b.y||0)+.7-(a.y||0)-1.25,b.z-a.z),len=v.length();if(len<.05)return;let g=new T.CylinderGeometry(.024,.075,len,7);let o=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity:.88,blending:T.AdditiveBlending,depthWrite:false}));o.position.set((a.x+b.x)/2,((a.y||0)+1.25+(b.y||0)+.7)/2,(a.z+b.z)/2);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());scene.add(o);fx.push({o,kind:'beam',l:.25,ttl:.25});}
function slash(color,rad=2.9,start=player.dir-Math.PI*.72,end=player.dir+Math.PI*.72){let g=new T.RingGeometry(rad*.73,rad,38,1,start,end-start);g.rotateX(-Math.PI/2);let o=new T.Mesh(g,new T.MeshBasicMaterial({color,transparent:true,opacity:.9,side:T.DoubleSide,blending:T.AdditiveBlending,depthWrite:false}));o.position.set(player.x,player.y+.77,player.z);scene.add(o);fx.push({o,kind:'ring',l:.36,ttl:.36});}
const orbGeo=new T.OctahedronGeometry(.18,0);
function orb(x,z,value=1){let col=value>1?0xffd598:0x93ffe0,y=flatY(x,z)+.62,o=new T.Mesh(orbGeo,new T.MeshStandardMaterial({color:col,emissive:col,emissiveIntensity:1.3,metalness:.22,roughness:.25}));o.position.set(x,y,z);scene.add(o);let s=addSprite(x,y,z,col,.95,.75);orbs.push({x,z,y,o,s,value,offset:Math.random()*TAU})}
function spawnMob(x,z,big=false){let m=big?makeBeast(level,true):makeMob3(level);scene.add(m.object);const hp=big?14+level*7:1.8+level*.55;m.object.position.set(x,flatY(x,z),z);let row={x,z,y:flatY(x,z),model:m,hp,maxHp:hp,speed:big?1.7+level*.09:2.2+level*.20,attack:0,hit:0,stun:0,big};mobs.push(row);return row}
function spawner(big=false){let q=zones[level],a=rng(0,TAU),r=big?7.5:9.6;let x=q.x+Math.sin(a)*r,z=q.z+Math.cos(a)*r;return spawnMob(x,z,big)}
function startTrial(){
 if(mode==='trial')return;if(!training&&(mode!=='explore'||fly||flightAltitude>.85||dist(zones[level],player)>9.5)){notify('请先落地并走到当前试炼台');return;}clearTrial();level=training?3:clamp(level,0,saveData.unlocked);currentBuild=calcBuild(profile,rank());let q=zones[level];player.x=q.x;player.z=q.z+3;player.y=flatY(player.x,player.z);player.hp=hpMax();player.dir=0;fly=false;attackCD=sk1CD=sk2CD=dashCD=invul=shield=slow=0;trialTime=0;qi=0;kills=0;phase='gather';boss=null;spawnCD=1.1;orbCD=.5;stormCD=2.2;let n=10+level;
 for(let i=0;i<n;i++){let a=i*TAU/n+rng(-.15,.15),r=rng(2.0,7.6);orb(q.x+Math.sin(a)*r,q.z+Math.cos(a)*r,i%5===0?1.6:1)}
 for(let i=0;i<2+Math.floor(level/3);i++)spawner();
 setMode('trial');notify(realms[level]+'试炼 · 聚灵斩妖',2.4);ringFX(q.x,q.z,9,0xffd790,1.2);tone(230,.35,.03);refresh();
}
function startBoss(){phase='boss';boss=spawner(true);boss.hp=boss.maxHp=(22+level*8.7)*(profile.root.id==='heaven'&&level<2?.74:1);player.hp=Math.min(hpMax(),player.hp+14);stormCD=1.5;notify(BOSSES[level].name+' · 幻影现身',1.8);ringFX(boss.x,boss.z,5,0xffba8a,1.1);effect('impact')}
function killMob(m){if(m.dead)return;if(m.wild){seaReward(m);return}m.dead=true;scene.remove(m.model.object);killSparks(m);kills++;if(!training){saveData.totalKills++;if(!m.big)cultivationGain(Math.max(.25,1-(rank()-level)*.14));}player.hp=Math.min(hpMax(),player.hp+currentBuild.leech);if(!m.big&&mode==='trial'&&phase==='gather')orb(m.x,m.z,1.2);if(m.big&&mode==='trial'){boss=null;winTrial()}}
function killSparks(m){let h=currentBuild.hero;ringFX(m.x,m.z,1.5,h.color,.5);sparks(m.x,m.y+.5,m.z,h.color,15)}
function hurtMob(m,d,stun=0){if(m.dead||m.virtual)return;let power=m.wild?clamp(1+(rank()-speciesRank(m.spec))*.20,.48,1.65):1;m.hp-=d*power*(1+rank()*.035+minor()*.045);if(m.wild)m.aggro=true;m.hit=.22;m.stun=Math.max(m.stun,stun);sparks(m.x,m.y+.65,m.z,currentBuild.hero.color,6);if(m.hp<=0)killMob(m)}
function hurt(dmg,wild=false){if(invul>0||(mode!=='trial'&&!(wild&&mode==='explore'&&wildArea())))return;player.hp=Math.max(training?45:0,player.hp-dmg*currentBuild.resist*(shield>0?.48:1)*(bloodEscapeActive?BLOOD_ESCAPE.damageMultiplier:1));invul=.65;screenShake=.22;$('damageFlash').classList.add('on');setTimeout(()=>$('damageFlash').classList.remove('on'),150);effect('impact');if(player.hp<=0){if(wild){if(atDesert())loseDesert();else if(atSea())loseSea();else loseMainland()}else loseTrial()}}
function heal(n){player.hp=Math.min(hpMax(),player.hp+n)}
function nearest(max=7){let best=null,d=max;for(let m of mobs){const v=dist(m,player);if(!m.dead&&v<d){best=m;d=v}}return best}
function aimEnemy(m){if(m)player.dir=Math.atan2(player.x-m.x,player.z-m.z)}
function attack(){if(!active()||attackCD>0)return;let m=isHan()?getTarget(7.6*currentBuild.range):nearest(4.0*currentBuild.range);attackCD=.59*currentBuild.rate;playMotion('Attack');if(m)aimEnemy(m);if(isHan()){if(m)volley(1,[m],2.60*currentBuild.damage);else freeVolley(1,7.6*currentBuild.range,2.60*currentBuild.damage);}else{if(m){hurtMob(m,2.05*currentBuild.damage);beam(player,m,currentBuild.hero.color);}slash(currentBuild.hero.color,2.0)}effect('sword');refresh();}
function moveBlink(n){let d=player.dir;let x=player.x-Math.sin(d)*n,z=player.z-Math.cos(d)*n;moveTo(x,z,true);ringFX(player.x,player.z,1.65,currentBuild.hero.color,.55)}
function useDash(){if(!active()||dashCD>0)return;dashCD=2.8;playMotion('Dash');invul=.72;moveBlink(2.9);sparks(player.x,player.y+.8,player.z,0xa6f2d6,18);effect('dash');refresh()}
function useSkill1(){if(mode==='explore'&&canWing()){windEscape();return}if(!active()||sk1CD>0)return;const h=currentBuild.hero;if(!useMana(isHan()?12:8))return;sk1CD=4.8*currentBuild.cool;playMotion(['dash','blink','fox','thunder','blood'].includes(h.guard)?'Dash':'Guard');invul=.8;switch(h.guard){case'dash':moveBlink(training||rank()>=2?8.4:3.7);invul=1.55;if(training||rank()>=2)fengleiWings();break;case'heal':heal(20);invul=1.4;break;case'shield':invul=2;shield=3.5;break;case'blink':moveBlink(5);invul=1.2;mobs.filter(m=>dist(m,player)<2.8).forEach(m=>hurtMob(m,2));break;case'stealth':slow=3;invul=1.4;break;case'restore':heal(30);invul=1.2;break;case'fox':moveBlink(3.8);slow=2.8;invul=1.3;break;case'ward':shield=5;ringFX(player.x,player.z,3.6,h.color,2.0);break;case'petguard':heal(15);invul=1.7;mobs.filter(m=>dist(m,player)<3).forEach(m=>hurtMob(m,2));break;case'thunder':moveBlink(4.5);invul=1.4;mobs.filter(m=>dist(m,player)<3.8).forEach(m=>hurtMob(m,2.0));break;case'body':heal(16);shield=4;invul=1.3;break;case'songward':heal(13);shield=3.5;invul=1.25;ringFX(player.x,player.z,1.8,0xb7f6e9,1.9);ringFX(player.x,player.z,3.2,0xa5d9ee,1.2);for(let m of mobs.filter(m=>!m.dead&&dist(m,player)<3.1))hurtMob(m,1.4*currentBuild.damage,1.1);break;case'blood':player.hp=Math.max(1,player.hp-4);moveBlink(4.5);invul=1.9;break}
 ringFX(player.x,player.z,2.8,h.color,1);sparks(player.x,player.y+1,player.z,h.color,25);notify(isHan()?(canWing()?'风雷翅！':'遁术！'):h.skill1+'！');if(!(isHan()&&(training||rank()>=2)))effect(h.guard==='songward'?'songward':h.guard==='thunder'?'thunder':h.guard==='dash'||h.guard==='blink'?'dash':'shield');refresh()}
function zoneFX(x,z,r,color,dmg,kind='field'){let o=addRing(x,z,r,color,.82);let inner=addRing(x,z,r*.55,color,.35);zonesFX.push({x,z,r,o,inner,life:4.3,tick:0,dmg,kind});}
function aoe(m,dmg,stun=0){hurtMob(m,dmg,stun);beam(player,m,currentBuild.hero.color)}
function roleVisual(h,near){if(isHan())return;let g=new T.Group(),m=new T.MeshStandardMaterial({color:h.color,emissive:h.color,emissiveIntensity:1.1,metalness:.35,roughness:.39,transparent:true,opacity:.85,depthWrite:false}),at=near.find(m=>!m.dead&&dist(m,player)<7)||(mode==='explore'&&['cone','rain','chain','pets','songblade'].includes(h.attack)?freeAim(5,0,true):null);g.position.set(at?.x??player.x,flatY(at?.x??player.x,at?.z??player.z)+.14,at?.z??player.z);const add=(geo,x,y,z,rx=0,ry=0,rz=0)=>{let o=new T.Mesh(geo,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);g.add(o);return o};let kind=h.attack;
 if(kind==='fire'||kind==='sound'||kind==='array'||kind==='drain'){for(let i=1;i<=3;i++)add(new T.TorusGeometry(i*.89,.045+i*.007,7,64),0,.14+i*.13,0,Math.PI/2,0,0);for(let i=0;i<8;i++){let a=i*TAU/8;add(new T.OctahedronGeometry(kind==='array'?.20:.13),Math.sin(a)*2.4,.52+Math.sin(a)*.27,Math.cos(a)*2.4,0,a,.4)}}
 else if(kind==='freeze'){for(let i=0;i<12;i++){let a=i*TAU/12,r=1+(i%4)*.55;add(new T.ConeGeometry(.15+(i%3)*.09,1.55,5),Math.sin(a)*r,.67,Math.cos(a)*r,Math.cos(a)*.20,a,Math.sin(a)*.2)}}
 else if(kind==='chain'){if(near.length){for(let o of near.slice(0,6))actualLightning(player,o,0xcad4ff)}else{let t=freeAim(7,0,true);actualLightning(player,t,0xcad4ff);actualLightning({x:t.x,y:t.y+12,z:t.z},t,0xcad4ff);ringFX(t.x,t.z,2.8,0xcad4ff,.65)}}
 else if(kind==='rain'||kind==='cone'){for(let i=0;i<9;i++){let a=i*TAU/9,sw=makeBambooSword(false);sw.position.set(Math.sin(a)*1.9,1.9+(i%3)*.34,Math.cos(a)*1.9);sw.rotation.x=Math.PI*.85;sw.rotation.z=.2*Math.sin(a);sw.scale.setScalar(.66);g.add(sw);}}
 else if(kind==='pets'){for(let i=0;i<3;i++){let a=i*TAU/3,pet=makeMob3(0).object;pet.position.set(Math.sin(a)*1.7,.08,Math.cos(a)*1.7);pet.rotation.y=a;pet.scale.setScalar(.75);g.add(pet)}}
 else if(kind==='quake'){for(let i=0;i<15;i++){let a=i*TAU/15;add(new T.IcosahedronGeometry(.26+(i%3)*.11,0),Math.sin(a)*1.8,.45+(i%4)*.15,Math.cos(a)*1.8,a*.35,a,a*.3)}}
 else if(kind==='songblade'){
  const shape=new T.Shape();shape.moveTo(-.25,-.035);shape.quadraticCurveTo(0,.19,.25,-.035);shape.quadraticCurveTo(.045,.04,-.25,-.035);shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.025,bevelEnabled:true,bevelSize:.007,bevelThickness:.008,bevelSegments:2,curveSegments:18});
  for(let i=0;i<7;i++){let a=i*TAU/7,r=.65+i*.12;let o=add(geo,Math.sin(a)*r,.45+i*.15,Math.cos(a)*r,.18,a,.25*Math.sin(a));o.scale.setScalar(2.1)}
  for(let r of [1.2,2.25])add(new T.TorusGeometry(r,.025,7,64),0,.09,0,Math.PI/2,0,0);
 }
 else if(kind==='blood'){for(let i=0;i<6;i++){let a=i*TAU/6;add(new T.TorusGeometry(.75,.045,7,32),Math.sin(a)*1.6,.74,Math.cos(a)*1.6,.3,a,1.2)}}
 scene.add(g);fxGroups.push({o:g,l:1.35,ttl:1.35,kind:'role'});}
function useSkill2(){if(!active()||sk2CD>0)return;const h=currentBuild.hero,dam=currentBuild.damage,range=(isHan()?10.5:6.4)*currentBuild.range;if(!useMana(isHan()?20:14))return;sk2CD=7.4*currentBuild.cool;playMotion('Cast');let near=mobs.filter(m=>!m.dead).sort((a,b)=>dist(a,player)-dist(b,player));if(near.length)aimEnemy(near[0]);roleVisual(h,near);switch(h.attack){
 case'swords':{let targets=near.filter(m=>dist(m,player)<range).slice(0,8);let locked=getTarget(range);if(locked){targets=targets.filter(m=>m!==locked);targets.unshift(locked)}let n=Math.min(bladeTier(),training?24:18);if(targets.length)volley(n,targets,6.2*dam);else freeVolley(n,range,6.2*dam);sk2CD*=.85;break;}
 case'fire':near.filter(m=>dist(m,player)<range).forEach(m=>aoe(m,3.1*dam,.3));zoneFX(player.x,player.z,4,h.color,1.5*dam);break;
 case'cone':if(!near.length){let t=freeAim(range);beam(player,t,h.color);slash(h.color,3.3)}near.filter(m=>dist(m,player)<range&&Math.cos(Math.atan2(player.x-m.x,player.z-m.z)-player.dir)>.0).forEach(m=>aoe(m,6.3*dam));break;
 case'rain':if(!near.length){let t=freeAim(5,0,true);zoneFX(t.x,t.z,3,h.color,0)}near.slice(0,7).forEach(m=>{aoe(m,3.5*dam);zoneFX(m.x,m.z,2,h.color,.9*dam)});break;
 case'sound':slow=4;near.forEach(m=>aoe(m,2.5*dam,.3));break;
 case'drain':near.filter(m=>dist(m,player)<range).forEach(m=>{aoe(m,3.7*dam);heal(4)});zoneFX(player.x,player.z,4,h.color,1.4*dam,'drain');break;
 case'freeze':near.filter(m=>dist(m,player)<range*1.15).forEach(m=>aoe(m,3.8*dam,3.2));break;
 case'array':near.filter(m=>dist(m,player)<range).forEach(m=>aoe(m,2.8*dam,1.7));zoneFX(player.x,player.z,5.7,h.color,1.9*dam,'array');break;
 case'pets':near.slice(0,5).forEach(m=>aoe(m,5.6*dam));break;
 case'chain':near.slice(0,8).forEach(m=>aoe(m,4.1*dam,.6));break;
 case'quake':near.filter(m=>dist(m,player)<range*.8).forEach(m=>aoe(m,7.5*dam,1.0));sk2CD*=.8;break;
 case'songblade':{let targets=near.filter(m=>dist(m,player)<range*1.12).slice(0,6),target=targets[0]||freeAim(5,0,true);for(let m of targets)aoe(m,4.3*dam,1.2);zoneFX(target.x,target.z,3.2,h.color,.85*dam,'array');break;}case'blood':player.hp=Math.max(1,player.hp-6);near.filter(m=>dist(m,player)<range).forEach(m=>{aoe(m,5.8*dam);heal(4)});break;}
 if(!isHan())ringFX(player.x,player.z,range,h.color,1.0);sparks(player.x,player.y+1,player.z,h.color,40);screenShake=.14;notify((isHan()&&rank()<2?'剑影分光':h.skill2)+'！',1.8);effect(isHan()?'volley':({chain:'thunder',freeze:'ice',pets:'swarm',quake:'body',blood:'burst',songblade:'songblade'})[h.attack]||h.attack);refresh();}
function lightning(x,z,r=1.8){let ring=addRing(x,z,r,0xff735f,.93);let g=new T.CircleGeometry(r,56);g.rotateX(-Math.PI/2);let disk=new T.Mesh(g,new T.MeshBasicMaterial({color:0xdb483e,transparent:true,opacity:.24,depthWrite:false}));disk.position.set(x,flatY(x,z)+.05,z);scene.add(disk);hazards.push({x,z,r,ring,disk,t:Math.max(.68,1.32-level*.055),life:.45,hit:false})}
function hitLightning(h){ringFX(h.x,h.z,h.r*1.4,0xffdea0,.42);sparks(h.x,flatY(h.x,h.z)+.8,h.z,0xffdfa3,30);let p=[new T.Vector3(h.x+rng(-.8,.8),flatY(h.x,h.z)+14,h.z+rng(-.8,.8)), new T.Vector3(h.x+.2,flatY(h.x,h.z)+9,h.z-.25),new T.Vector3(h.x-.4,flatY(h.x,h.z)+6,h.z+.33),new T.Vector3(h.x+.35,flatY(h.x,h.z)+3,h.z-.1),new T.Vector3(h.x,flatY(h.x,h.z),h.z)];let g=new T.BufferGeometry().setFromPoints(p),o=new T.Line(g,new T.LineBasicMaterial({color:0xffedab,transparent:true,opacity:1,blending:T.AdditiveBlending}));scene.add(o);fx.push({o,kind:'beam',l:.25,ttl:.25});if(dist(h,player)<h.r+.27)hurt(15+level*1.5);effect('thunder')}
function clearTrial(){clearWild();seaWasInside=desertWasInside=mainlandWasInside=false;resetFlight();clearExtras();for(let o of orbs){remove(o.o);remove(o.s)}orbs=[];for(let m of mobs)scene.remove(m.model.object);mobs=[];for(let h of hazards){remove(h.ring);remove(h.disk)}hazards=[];for(let o of zonesFX){remove(o.o);remove(o.inner)}zonesFX=[];for(let f of fx)remove(f.o);fx=[];boss=null;qi=kills=0;phase='gather';}
function winTrial(){if(mode!=='trial')return;if(training){clearTrial();setMode('win');modal('<div class="tag">试剑秘境</div><h2>剑阵演练完成</h2><p>真实三维飞剑已完成实战演练，本次不影响你的正式境界或资源。</p><button id="back" class="primary">返回主界面</button><button id="retry" class="secondary">继续演练</button>');bind('back',leaveTraining);bind('retry',()=>{leaveTraining();trainingStart()});return;}const i=level,before=realmName(),progress=completeCultivationTrial(saveData,i,currentBuild.cult);if(i>=2)saveData.geng=(saveData.geng||0)+1;saveData.best[i]=Math.min(saveData.best[i]??999999,Math.floor(trialTime));saveData.pills++;saveData.herbs+=2;saveData.ore+=1;saveData.region=i;saveData.last={x:player.x,z:player.z};persist();
let ti=Math.floor(trialTime),ky=kills;clearTrial();setMode('win');tone(760,.5,.04);
let title=progress.final?'一念登仙':progress.major?'大境界突破 · '+realmName():progress.advanced?'小境界突破 · '+realmName():'试炼凯旋';
let detail=progress.major?'渡劫成功，从'+before+'突破至'+realmName()+'。新区域已开放。':progress.final?'大乘修为圆满，登仙幻境通过。':('当前修为 '+realmName()+' · '+saveData.cultivationXP+'/'+xpNeed()+'。'+(readyForBreakthrough(saveData)?'修为已满，前往本境试炼渡劫。':'继续吐纳或试炼积累修为。'));
modal('<div class="tag">天道见证 · '+(progress.major||progress.final?'破境成功':'试炼完成')+'</div><h2>'+title+'</h2><p>'+zones[i].name+'试炼通过。<br>'+detail+'<br>获得回元丹×1、灵草×2、灵矿×1。'+(i>=2?' 庚精×1（背包祭炼飞剑）':'')+'</p><div class="statrow"><div><b>'+ti+'s</b>用时</div><div><b>'+ky+'</b>击败妖灵</div><div><b>'+saveData.cleared.length+'/8</b>大境界破境</div></div><button id="next" class="primary">'+(progress.major?'前往本地传送阵 · '+realms[rank()]+'已解锁':progress.final?'登仙归来 · 问道不止':'返回本境继续修炼')+'</button><button id="roam" class="secondary">留在当前地图</button>');
bind('next',()=>{currentBuild=calcBuild(profile,rank());setMode('explore');if(progress.major){pendingTravel=zoneArray(zones[rank()],rank());markTravelPoint(zoneArray(zones[i],i),{localAuto:true});notify('请到本地传送阵前往新秘境',2.5)}else{markTravelPoint(zones[i]);}refresh()});bind('roam',()=>{currentBuild=calcBuild(profile,rank());setMode('explore');refresh()});}
function loseTrial(){if(mode!=='trial')return;if(training){clearTrial();setMode('dead');modal('<h2>试剑结束</h2><p>练习不改变正式存档。</p><button id="retry" class="primary">再次试剑</button><button id="back" class="secondary">返回</button>');bind('back',leaveTraining);bind('retry',()=>{leaveTraining();trainingStart()});return;}let n=kills,q=Math.floor(qi);clearTrial();setMode('dead');modal('<div class="tag">道心不灭 · 轮回再启</div><h2>试炼失利</h2><p>击败妖灵 '+n+' · 聚灵 '+q+'/'+goalQi()+'。<br>持续移动，利用闪避和本命技能避开雷圈。</p><button id="retry" class="primary">重试本境试炼</button><button id="roam" class="secondary">返回自由探索</button>');bind('retry',()=>{setMode('explore');startTrial()});bind('roam',()=>{teleport(level,{arriveAtArray:false});setMode('explore');refresh()});tone(130,.45,.03)}
function interaction(){
 if(mode==='explore'){
  const gate=travelAccess();
  if(gate.ok){mapMenu();return;}
  if(gate.distance<=ARRAY_RADIUS&&(fly||flightAltitude>.85)){notify('先收翅或落剑，再启用传送阵',1.6);return;}
  if(atSea()){seaMenu();return;}
  if(atDesert()){const n=resourceNodes.find(n=>!n.used&&dist(n,player)<3.2);if(n){pickupResource(n);return;}mapMenu();return;}
  const q=zones[level];if(dist(q,player)<9.0&&!fly){startTrial();return;}
  const node=resourceNodes.find(n=>!n.used&&dist(n,player)<3.2);if(node){pickupResource(node);return;}
  guideToTrial(level);
 }else if(mode==='trial')notify('试炼中，聚灵后击败'+BOSSES[level].name,1.5);
}
function toggleFlight(){
 if(mode!=='explore'){notify('试炼内禁止御剑',1.1);return}
 if(fly&&!wingFlying){if(height(player.x,player.z)<.35){notify('水面无法降落，先飞到陆地',1.6);return}fly=false;notify('落剑归地')}
 else{stopBloodEscape('',true);fly=true;wingFlying=false;notify('御剑飞行 · 移动加速')}
 ringFX(player.x,player.z,2,currentBuild.hero.color,.65);positionHero();refresh();
}
function pickupResource(n){if(n.used)return;n.used=true;scene.remove(n.g);scene.remove(n.s);saveData[n.kind]++;cultivationGain(3);persist();notify(n.kind==='herbs'?'获得灵草 +1':'获得灵矿 +1',1.2);tone(680,.12,.018)}
function makeResources(){let places=zones.flatMap(q=>[[-10,12],[12,10],[-18,-5],[8,18]].map(([x,z])=>[q.x+x,q.z+z]));for(const site of DESERT_SITES){for(let j=0;j<12;j++){let a=j*TAU/12,r=site.theme==='city'?30:site.theme==='oasis'?31:23;let x=site.x+Math.cos(a)*r,z=site.z+Math.sin(a)*r;if(height(x,z)>.35&&!world.obstacles.some(o=>Math.hypot(o.x-x,o.z-z)<o.r+.8)&&!travelNodes.some(n=>dist(n,{x,z})<7))places.push([x,z]);}}
 for(let i=0;i<places.length;i++){let [x,z]=places[i],y=flatY(x,z),kind=i%3===0?'ore':'herbs',g=new T.Group();g.position.set(x,y,z);scene.add(g);let model=makeWorldItem(kind);model.rotation.y=i*2.13;g.add(model);let s=addSprite(x,y+.8,z,kind==='herbs'?0x7af3ad:0xb4daff,1.0,.65);resourceNodes.push({x,z,g,s,kind,used:false})}}
function moveTo(x,z,fast=false){x=clamp(x,-WORLD,WORLD);z=clamp(z,-WORLD,WORLD);if(mode==='trial'){let q=zones[level],dx=x-q.x,dz=z-q.z,d=Math.hypot(dx,dz);if(d>10.3){x=q.x+dx/d*10.3;z=q.z+dz/d*10.3}}if(!fly&&mode==='explore')for(let ob of world.obstacles){let d=Math.hypot(x-ob.x,z-ob.z);if(d<ob.r+.45){let ox=x-ob.x,oz=z-ob.z,l=Math.hypot(ox,oz)||1;x=ob.x+ox/l*(ob.r+.45);z=ob.z+oz/l*(ob.r+.45)}}if(mode==='explore'&&!fly&&height(x,z)<.35){notify('水域须御剑或风雷翅飞越',.9);return;}player.x=x;player.z=z;player.y=Math.max(.1,flatY(x,z))+flightAltitude;}
function updatePlayer(dt){
 tickBloodEscape(dt);
 let mx=0,mz=0;if(keys.has('w')||keys.has('arrowup'))mz-=1;if(keys.has('s')||keys.has('arrowdown'))mz+=1;if(keys.has('a')||keys.has('arrowleft'))mx-=1;if(keys.has('d')||keys.has('arrowright'))mx+=1;mx+=joy.x;mz+=joy.y;
 let dx=mx*Math.cos(camYaw)+mz*Math.sin(camYaw),dz=-mx*Math.sin(camYaw)+mz*Math.cos(camYaw),l=Math.hypot(dx,dz);if(l>.01)goal=null;
 if(l<.01&&goal){dx=goal.x-player.x;dz=goal.z-player.z;l=Math.hypot(dx,dz);if(l<.28){goal=null;l=0}}
 let targetAltitude=fly&&mode==='explore'?(wingFlying?7.2:4):0;flightAltitude+=(targetAltitude-flightAltitude)*Math.min(1,dt*4);if(Math.abs(targetAltitude-flightAltitude)<.025)flightAltitude=targetAltitude;let speed=l>.01?(fly&&mode==='explore'?(wingFlying?(bloodEscapeActive?BLOOD_ESCAPE.flightSpeed:52):33):5.2*(bloodEscapeActive?BLOOD_ESCAPE.groundSpeedFactor:1))*currentBuild.speed:0;
 if(speed){let step=Math.min(speed*dt,goal?l:Infinity);moveTo(player.x+dx/l*step,player.z+dz/l*step);let d=Math.atan2(-dx,-dz);player.dir+=Math.atan2(Math.sin(d-player.dir),Math.cos(d-player.dir))*Math.min(1,dt*12);}
 const motion=characterMotion.tick(dt);character.update(time,speed,0,fly&&mode==='explore',motion);positionHero();
 if(mode==='explore'&&!training&&!atSea()){let i=zones.findIndex((q,j)=>j<=rank()&&dist(q,player)<82);if(i>=0&&i!==level){level=i;saveData.region=i;persist();}}
 if(mode==='explore'&&!training){for(let n of resourceNodes)if(!n.used&&dist(n,player)<1.4)pickupResource(n);if(clockTick>1.5){saveData.last={x:player.x,z:player.z};persist();clockTick=0}}
}
function updateTrial(dt){
 trialTime+=dt;spawnCD-=dt;orbCD-=dt;if(phase==='gather'&&spawnCD<=0){spawnCD=Math.max(.72,2-level*.14);if(mobs.filter(m=>!m.dead).length<maxMob())spawner()}
 if(phase==='gather'&&orbCD<=0){orbCD=1.15;const q=zones[level];if(orbs.length<8){let a=rng(0,TAU),r=rng(2,8);orb(q.x+Math.sin(a)*r,q.z+Math.cos(a)*r,Math.random()<.12?1.6:1)}}
 for(let o of orbs){let d=dist(o,player);if(d<1.75*currentBuild.magnet&&d>.14){o.x+=(player.x-o.x)/d*Math.min(d,dt*5);o.z+=(player.z-o.z)/d*Math.min(d,dt*5)}if(d<.56){o.dead=true;qi=Math.min(goalQi(),qi+o.value*currentBuild.cult);cultivationGain(Math.max(.25,o.value*(1-(rank()-level)*.12)));heal(currentBuild.healOrb);sparks(o.x,o.y,o.z,o.value>1?0xf9d79a:0xa1ffdb,10);tone(580+Math.random()*160,.09,.016);remove(o.o);remove(o.s)}else{let y=flatY(o.x,o.z)+.65+Math.sin(time*3+o.offset)*.11;o.o.position.set(o.x,y,o.z);o.o.rotation.y=time*1.4;o.s.position.copy(o.o.position)}}orbs=orbs.filter(o=>!o.dead);
 if(qi>=goalQi()&&kills>=3+level&&phase==='gather')startBoss();
 // foes pursue and attack. Boss has readable telegraphed lightning strikes.
 for(let m of mobs){if(mode!=='trial')break;if(m.dead)continue;m.hit=Math.max(0,m.hit-dt);m.stun=Math.max(0,m.stun-dt);m.attack=Math.max(0,m.attack-dt);let d=dist(m,player),speed=m.stun?0:m.speed*(slow>0?.42:1)*(formation&&dist(m,formation)<formation.r?.34:1);
 if(d> (m.big?1.38:.65)&&speed){m.x+=(player.x-m.x)/d*speed*dt;m.z+=(player.z-m.z)/d*speed*dt}m.y=flatY(m.x,m.z);m.model.object.position.set(m.x,m.y,m.z);m.model.object.rotation.y=Math.atan2(m.x-player.x,m.z-player.z);m.model.update(time,speed,m.hit);
 if(d<(m.big?1.9:.98)&&m.attack<=0){m.attack=m.big?1.7:1.2;if(!m.stun){hurt(m.big?9+level*1.65:5+level*.65);ringFX(m.x,m.z,m.big?2.2:1,0xffac93,.34)}}
 }
 mobs=mobs.filter(m=>!m.dead);
 if(phase==='boss'&&mode==='trial'){if(boss&&!boss.dead){let rage=boss.hp/boss.maxHp<.30?2:boss.hp/boss.maxHp<.62?1:0;if(rage>bossRage){bossRage=rage;notify(BOSSES[level].name+(rage===2?' · 暴走':' · 妖力激荡'),1.2);ringFX(boss.x,boss.z,3.1,zones[level].color,.6)}}stormCD-=dt;if(stormCD<=0){stormCD=Math.max(1.0,2.9-level*.13-bossRage*.23);let b=boss||player,typ=level%4;lightning(player.x,player.z,1.38+level*.085);if(typ===1||typ===3){let a=Math.atan2(player.z-b.z,player.x-b.x);for(let i=1;i<=3;i++)lightning(b.x+Math.cos(a)*i*2.2,b.z+Math.sin(a)*i*2.2,1.02+level*.06)}else if(typ===2){for(let i=0;i<4;i++){let a=i*TAU/4;lightning(player.x+Math.sin(a)*3.0,player.z+Math.cos(a)*3.0,1.03)}}else if(bossRage>0)lightning(b.x,b.z,2.2+bossRage*.35);}
 for(let h of hazards){h.t-=dt;if(h.t<=0&&!h.hit){h.hit=true;hitLightning(h);h.disk.material.opacity=.65}if(h.hit){h.life-=dt;h.disk.material.opacity=Math.max(0,h.life*.6)}else h.disk.material.opacity=.15+.15*Math.sin(time*16);if(h.life<=0){remove(h.ring);remove(h.disk)}}hazards=hazards.filter(h=>h.life>0)}
 // normal attacks auto-trigger in range but can be manually activated.
 if(attackCD<=0&&nearest((isHan()?5.2:2.25)*currentBuild.range))attack();
}
function updateFX(dt){updateCombatExtras(dt);for(let f of fx){f.l-=dt;if(f.kind==='ring'){let p=1-f.l/f.ttl;f.o.scale.setScalar(.28+.72*p);f.o.material.opacity=clamp(f.l/f.ttl,0,1)}else if(f.kind==='beam'){f.o.material.opacity=clamp(f.l/f.ttl,0,1)}else if(f.kind==='spark'){let a=f.o.geometry.attributes.position;for(let i=0;i<a.count;i++){let v=f.vv[i];a.setXYZ(i,a.getX(i)+v[0]*dt,a.getY(i)+v[1]*dt,a.getZ(i)+v[2]*dt);v[1]-=dt*6;}a.needsUpdate=true;f.o.material.opacity=clamp(f.l/f.ttl,0,1)}if(f.l<=0)remove(f.o)}fx=fx.filter(f=>f.l>0);
 for(let z of zonesFX){z.life-=dt;z.tick-=dt;if(z.tick<=0){z.tick=.75;for(let m of mobs)if(!m.dead&&dist(z,m)<z.r){hurtMob(m,z.dmg,z.kind==='array'?.9:0);if(z.kind==='drain')heal(1)}}z.o.material.opacity=Math.min(.8,z.life*.4);z.inner.material.opacity=Math.min(.45,z.life*.4);z.inner.rotation.y+=dt*.8;if(z.life<=0){remove(z.o);remove(z.inner)}}zonesFX=zonesFX.filter(z=>z.life>0)
}
function paintCooldown(id,cd,key,{locked=false,lockText='',cost=0,blocked=false}={}){
 let e=$(id),name=e.querySelector('b').textContent,number=e.querySelector('i');
 let cooling=!locked&&cd>0, label=cooling?(cd>=1?String(Math.ceil(cd)):Math.max(.1,cd).toFixed(1)):'';
 e.disabled=!active()||locked||cooling||blocked||mana<cost;
 e.classList.toggle('cooling',cooling);e.classList.toggle('skill-locked',locked);
 number.textContent=label;number.style.removeProperty?.('height');number.setAttribute?.('aria-hidden','true');
 e.querySelector('small').textContent=locked?lockText:key;
 e.setAttribute?.('aria-label',name+(locked?' '+lockText:cooling?' 冷却 '+label+'秒':mana<cost?' 真元不足':''));
}
function refresh(){controlUI.applyHUD();applyQuestDrawer();if(!profile)return;const K=controlUI.keyText;const hint=$('keyhint');if(hint)hint.textContent=[K('up'),K('left'),K('down'),K('right')].join('/')+' 移动 · '+K('attack')+'/'+K('skill1')+'/'+K('skill2')+' 斗法 · '+K('fly')+'御剑 · '+K('wingFly')+'风雷飞行 · '+K('thunder')+'神雷 · '+K('array')+'剑阵 · '+K('lockTarget')+'锁敌 · Esc设置';$('interact').querySelector('small').textContent=K('interact');$('fly').querySelector('small').textContent=K('fly');$('lockTarget').querySelector('small').textContent=K('lockTarget');$('sect').textContent=currentBuild.sect.name+' · '+realmName();$('hpBar').style.width=clamp(player.hp/hpMax()*100,0,100)+'%';$('hpLabel').textContent=Math.ceil(player.hp)+'/'+hpMax();$('qiBar').style.width=mana+'%';$('qiLabel').textContent='真元 '+Math.floor(mana)+'/100';$('cultBar').style.width=xpPercent()+'%';$('cultLabel').textContent=training?'演练修为':('修为 '+xpPercent()+'%');let q=zones[level],d=dist(q,player);$('regionName').textContent=atSea()?'外星海 · 妖兽海域':atDesert()?'天沙大陆 · '+closestDesertSite(player).name:geographicName(player.x,player.z);$('compass').textContent=['北','东北','东','东南','南','西南','西','西北'][Math.round(((-camYaw%TAU+TAU)%TAU)/TAU*8)%8]+' · '+String(Math.round(((-camYaw%TAU+TAU)%TAU)/TAU*360)).padStart(3,'0')+'°';$('mapDist').textContent=mode==='explore'&&saveData.waypoint?'导航 '+distanceText(dist(player,saveData.waypoint)):wildArea()&&mode==='explore'?'妖兽 '+mobs.filter(m=>m.wild&&!m.dead&&dist(m,player)<34).length+'只':(mode==='trial'?'试炼中':wingFlying?'风雷飞行 · '+distanceText(d):fly?'御剑飞行 · '+distanceText(d):'问道台 '+distanceText(d));$('realmStage').textContent=atSea()?'猎妖海域':atDesert()?'天沙探索':'区域 '+String(level+1).padStart(2,'0')+' / 08';
 if(mode==='trial'){$('questTitle').textContent=phase==='gather'?'清剿 · 凝聚灵气':'击败'+BOSSES[level].name;$('questText').textContent=phase==='gather'?'聚灵 '+Math.floor(qi)+'/'+goalQi()+' · 斩妖 '+Math.min(kills,3+level)+'/'+(3+level):(bossRage===2?'规避暴走术式 · 反击':'躲避预警阵圈 · 锁定弱点斗法');$('questAction').textContent='试炼进行中';$('questAction').disabled=true;$('questExtra').textContent='击杀 '+kills+' · '+Math.floor(trialTime)+'秒';$('questProgress').style.width=(phase==='gather'?qi/goalQi()*100:boss?(1-boss.hp/boss.maxHp)*100:100)+'%'}else if(atSea()){$('questTitle').textContent='外星海 · 猎妖';$('questText').textContent='猎杀妖兽可获得修为与境界突破；高阶妖修危险，遁走可脱离。';$('questAction').disabled=false;$('questAction').textContent='妖兽海图';$('questExtra').textContent='已猎杀 '+(saveData.seaKills||0)+'只 · 按等级取得妖丹';$('questProgress').style.width=xpPercent()+'%';}else if(atDesert()){$('questTitle').textContent='天沙大陆 · '+closestDesertSite(player).name;$('questText').textContent='猎杀沙妖、采集资源均得修为；远行须进入传送阵。';$('questAction').disabled=false;$('questAction').textContent='天沙舆图';$('questExtra').textContent='已猎杀 '+(saveData.desertKills||0)+'只 · 4处大陆传送阵';$('questProgress').style.width=xpPercent()+'%';}else{$('questTitle').textContent=realms[level]+'试炼台';$('questText').textContent='野外猎妖增长修为，累积可突破大小境界。'+story[level];$('questAction').disabled=false;$('questAction').textContent=d<9&&!fly?'开启试炼':'追踪问道台';$('questExtra').textContent=saveData.ascended?'大乘圆满 · 自由探索':readyForBreakthrough(saveData)?'修为圆满 · 野外猎妖或本境试炼突破':'修为 '+saveData.cultivationXP+'/'+xpNeed()+' · 道途可修炼';$('questProgress').style.width=xpPercent()+'%'}
 if(mode==='explore'&&lastWildGain&&time<lastWildGain.until)$('questExtra').textContent=lastWildGain.text;
 $('interact').querySelector('b').textContent=mode==='explore'&&travelAccess().ok?'传送阵':mode==='explore'&&atSea()?'海图':mode==='explore'&&atDesert()?'探索':mode==='explore'&&d<9?'试炼':'交互';$('travelBtn').innerHTML='<span>阵</span>'+(travelAccess().ok?'传送':'阵图');$('fly').querySelector('b').textContent=fly&&!wingFlying?'落剑':'御剑';$('fly').disabled=mode==='trial';$('wingFly').hidden=mode==='trial'||!isHan();$('wingFly').disabled=!canWing();$('wingFly').querySelector('b').textContent=wingFlying?'收翅':'风雷飞行';$('wingFly').querySelector('small').textContent=canWing()?K('wingFly'):'结丹解锁';$('wingFly').classList.toggle('wing-active',wingFlying);if(isHan()){$('skill1Name').textContent=training||rank()>=2?(mode==='explore'?'风雷遁':'风雷翅'):'遁术';$('skill2Name').textContent=training||rank()>=2?'青竹蜂云剑':'剑影分光';}
 paintCooldown('attack',attackCD,K('attack'));
 paintCooldown('dash',dashCD,K('dash'));
 paintCooldown('skill1',sk1CD,K('skill1'),{cost:isHan()?12:8});
 paintCooldown('skill2',sk2CD,K('skill2'),{cost:isHan()?20:14});
 const bossActive=!!(mode==='trial'&&phase==='boss'&&boss);$('hud').classList.toggle('han-mode',isHan());$('extraSkills').hidden=!isHan();$('combatHint').textContent=mode==='explore'&&fly?(wingFlying?'风雷翅飞行 · '+K('skill1')+'风雷遁 · '+K('bloodEscape')+'燃血 · '+K('wingFly')+'收翅':'御剑飞行 · '+K('fly')+'落剑'):isHan()?(training?'试剑 · 七十二剑':rank()<2?'飞剑术 · 炼气/筑基':rank()<3?'青竹蜂云剑 · 十二剑':(bladeTier()<36?'未祭炼 · 12剑':'庚精飞剑 · '+bladeTier()+'剑')):currentBuild.hero.role;for(let [id,cd,req,cost,key] of [['thunder',thunderCD,2,21,'X'],['array',arrayCD,3,38,'C']]){let locked=!training&&(rank()<req||(id==='array'&&bladeTier()<36));paintCooldown(id,cd,K(id),{locked,lockText:id==='array'&&rank()>=3?'待祭炼':realms[req]+'解锁',cost,blocked:id==='array'&&!!formation});}const bl=$('bloodEscape');if(bl){
 bl.hidden=!isHan();bl.disabled=!active()||!isHan()||!canBloodEscape();bl.classList.toggle('blood-active',bloodEscapeActive);bl.classList.toggle('skill-locked',!canBloodEscape());bl.setAttribute?.('aria-pressed',String(bloodEscapeActive));
 bl.querySelector('b').textContent=bloodEscapeActive?'止燃':'燃血遁';bl.querySelector('small').textContent=canBloodEscape()?K('bloodEscape'):'元婴解锁';bl.setAttribute?.('aria-label',bloodEscapeActive?'停止燃血风雷遁':'燃血风雷遁 · 启动消耗4%精血，每秒3%');
 const status=$('bloodStatus');if(status){status.hidden=!bloodEscapeActive;if(bloodEscapeActive)status.textContent='燃血中 · 每秒 −3% 精血 · '+Math.ceil(bloodSeconds(player.hp,hpMax(),training))+'s 至保护阈值';}
 $('hud').classList.toggle('blood-escaping',bloodEscapeActive);
 if(bloodEscapeActive)$('combatHint').textContent=mode==='explore'?'血影风雷遁 · '+K('bloodEscape')+'停止 · 高速飞行':'风雷盾持续护体 · 减伤45% · '+K('bloodEscape')+'关闭';
 }let wildTarget=mode==='explore'&&wildArea()?(targetLock?.wild&&!targetLock.dead&&dist(targetLock,player)<22?targetLock:nearest(16)):null;let wildActive=!!(wildTarget?.wild);$('bossHud').hidden=!(bossActive||wildActive);$('hud').classList.toggle('boss-active',bossActive);$('hud').classList.toggle('wild-active',wildActive);
 if(bossActive){const pct=clamp(boss.hp/boss.maxHp*100,0,100);$('bossName').textContent=BOSSES[level].name+' · 幻影';const bossPortrait=$('bossPortrait');bossPortrait.hidden=false;if(bossPortrait.dataset.model!==String(level)){bossPortrait.dataset.model=String(level);modelPortrait(bossPortrait,level,true);}$('bossHP').textContent=Math.ceil(pct)+'%';$('bossBar').style.width=pct+'%';}
 else if(wildActive){let spec=wildTarget.spec,pct=clamp(wildTarget.hp/wildTarget.maxHp*100,0,100);$('bossPortrait').hidden=true;$('bossName').textContent=wildName(spec);$('bossHP').textContent=Math.ceil(pct)+'%';$('bossBar').style.width=pct+'%';}

}
function drawMap(){paintMinimap($('mapCanvas'),{player,fly,trial:mode==='trial',worldMobs:mobs,resources:resourceNodes,waypoint:saveData.waypoint,quest:zones[level],atSea:atSea(),unlocked:rank(),targetLock});}
function wildLabels(){const box=$('wildLabels');if(!box)return;if(!wildArea()||mode!=='explore'){box.innerHTML='';return}
 let out=[];const occupied=['bossHud','attack','skill1','skill2','thunder','array','lockTarget','interact','dash','fly','wingFly','bloodEscape','joystick','mapBtn','settings','questTitle'].map(id=>$(id)?.getBoundingClientRect?.()).filter(r=>r&&r.width>0&&r.height>0);for(let m of mobs.filter(m=>m.wild&&!m.dead&&dist(m,player)<28)){let v=new T.Vector3(m.x,m.y+2.1+(m.type>=3?.55:0),m.z).project(camera);if(v.z<-1||v.z>1||Math.abs(v.x)>1||Math.abs(v.y)>1)continue;let x=(v.x*.5+.5)*innerWidth,y=(-v.y*.5+.5)*innerHeight;if(occupied.some(r=>x+59>r.left&&x-59<r.right&&y>r.top&&y-26<r.bottom))continue;
 out.push('<div class="wild-label grade-'+m.spec.grade+'" style="left:'+x+'px;top:'+y+'px"><b>'+wildName(m.spec)+'</b><i><em style="width:'+Math.max(0,m.hp/m.maxHp*100)+'%"></em></i></div>');}
 box.innerHTML=out.join('');
}
function label(){
 wildLabels();const container=$('worldLabels');if(!container)return;
 if(!active()||mode!=='explore'){container.innerHTML='';return;}
 const points=[];
 if(atDesert()){const site=closestDesertSite(player);points.push({...site,name:'天沙大陆 · '+site.name,array:false});}else if(!atSea())points.push({name:zones[level].name,x:zones[level].x,z:zones[level].z,array:false});
 const gate=travelAccess();if(gate.node)points.push({...gate.node,array:true});
 let markup='';
 for(const q of points){const d=dist(q,player);if(d>160)continue;const v=new T.Vector3(q.x,flatY(q.x,q.z)+(q.array?3.1:2.8),q.z).project(camera);if(v.z<1&&v.z>-1&&Math.abs(v.x)<1.06&&Math.abs(v.y)<1.05){markup+='<div class="worldtag '+(q.array?'array-tag':'')+'" style="left:'+((v.x*.5+.5)*innerWidth)+'px;top:'+((-v.y*.5+.5)*innerHeight)+'px"><span class="dot"></span><b>'+q.name+'</b> · '+distanceText(d)+'</div>';}}
 container.innerHTML=markup;
}

function updateCamera(dt){
 if(!viewAnchorReady||viewAnchor.distanceTo(new T.Vector3(player.x,player.y,player.z))>36){viewAnchor.set(player.x,player.y,player.z);viewYaw=camYaw;viewPitch=camPitch;viewDist=camDist;viewAnchorReady=true;}
 else{const fast=fly&&active();viewAnchor.lerp(new T.Vector3(player.x,player.y,player.z),1-Math.exp(-dt*(fast?17:15)));viewYaw=easeAngle(viewYaw,camYaw,dt);viewPitch+=(camPitch-viewPitch)*(1-Math.exp(-dt*25));viewDist+=(camDist-viewDist)*(1-Math.exp(-dt*18));}
 const flightBonus=fly&&mode==='explore'?(wingFlying?5:3):0;
 const p=orbitPose({anchor:viewAnchor,yaw:viewYaw,pitch:viewPitch,zoom:viewDist,flightBonus,trial:mode==='trial',ground:height,obstacles:world.obstacles});
 camera.position.set(p.x,p.y,p.z);cameraTarget.set(p.targetX,p.targetY,p.targetZ);
 if(screenShake>0){camera.position.x+=Math.sin(time*53)*screenShake*.12;camera.position.y+=Math.cos(time*49)*screenShake*.10}
 camera.lookAt(cameraTarget);
 world.cameraOcclusion?.(camera.position,player);
 // Camera heading and pitch are exposed as read-only canvas state.
 if(renderer?.domElement){renderer.domElement.dataset.viewYaw=String(Math.round(angleWrap(viewYaw)*180/Math.PI));renderer.domElement.dataset.viewPitch=String(Math.round(viewPitch*180/Math.PI));renderer.domElement.dataset.viewZoom=viewDist.toFixed(1);}
}

function update(dt){
 time+=dt;clockTick+=dt;world.update(time,level,mode==='trial'?'trial':'explore',player);if(active()){attackCD=Math.max(0,attackCD-dt);sk1CD=Math.max(0,sk1CD-dt);sk2CD=Math.max(0,sk2CD-dt);dashCD=Math.max(0,dashCD-dt);invul=Math.max(0,invul-dt);shield=Math.max(0,shield-dt);slow=Math.max(0,slow-dt);screenShake=Math.max(0,screenShake-dt);attackAnim=Math.max(0,attackAnim-dt);updatePlayer(dt);updateBloodVisual(dt);if(mode==='trial')updateTrial(dt);else if(mode==='explore')updateWild(dt);updateFX(dt);}
 else if(mode==='title'){character.update(time,0,0,false);camYaw=Math.sin(time*.11)*.12;}
 if(toastEnd&&time>toastEnd)$('toast').classList.remove('on');updateCamera(dt);if((uiTick+=dt)>.12){if(active()){refresh();drawMap();label()}uiTick=0}
}
function loop(now){let dt=Math.min(.16,(now-last)/1000);last=now;
 if(!document.hidden&&lab?.actor&&lab.previewMode){lab.previewTick+=dt;if(lab.previewTick>=(lab.v.isSoftware?.10:1/60)){const step=lab.previewTick;lab.previewTick=0;lab.previewTime+=step;if(lab.previewMode==='Cast'&&!lab.previewMotion.active)lab.previewMotion.start('Cast');let m=lab.previewMotion.tick(step);lab.actor.update(lab.previewTime,lab.previewMode==='Run'?5.2:0,0,lab.previewMode==='Flight',m);lab.draw();}}
 if(!document.hidden&&!lab){while(dt>.05){update(.05);dt-=.05}update(dt);renderer.render(scene,camera)}requestAnimationFrame(loop)}
function resize(){renderer.setSize(innerWidth,innerHeight);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();controlUI.resize()}
function resetKnob(){if($('knob'))$('knob').style.transform='translate(0,0)'}
function pick(e){let rect=renderer.domElement.getBoundingClientRect();pointerVec.set((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1);ray.setFromCamera(pointerVec,camera);let hit=ray.intersectObject(world.ground,true)[0];if(hit){let x=hit.point.x,z=hit.point.z;goal={x,z};ringFX(x,z,.65,0xffdea6,.5);}}
function attachInput(){for(let [id,icon] of [['attack','sword'],['dash','dash'],['interact','interact'],['fly','fly'],['wingFly','wing'],['bloodEscape','bloodWing'],['lockTarget','lock'],['thunder','thunder'],['array','array']])setIcon($(id),icon);
 const canvas=renderer.domElement;
 canvas.setAttribute('aria-label','三维游戏画面，手机右半屏滑动自由转动视角');
 canvas.addEventListener('contextmenu',e=>e.preventDefault());
 canvas.addEventListener('pointerdown',e=>{
  if(!active())return;
  const mobileInput=e.pointerType==='touch'||e.pointerType==='pen'||controlUI.mobile(),rect=canvas.getBoundingClientRect();
  const role=cameraPointerRole({mobile:mobileInput,clientX:e.clientX,left:rect.left,width:rect.width,button:e.button});
  if(!orbitGesture.begin({id:e.pointerId,x:e.clientX,y:e.clientY,role,button:e.button,mobile:mobileInput}))return;
  safeAudio();try{canvas.setPointerCapture(e.pointerId)}catch{}e.preventDefault();
 });
 canvas.addEventListener('pointermove',e=>{
  if(!active()||!orbitGesture.has(e.pointerId))return;const d=orbitGesture.move(e.pointerId,e.clientX,e.clientY);if(!d)return;
  const v=orbitDelta({yaw:camYaw,pitch:camPitch,zoom:camDist},d,saveData.opts.cameraSensitivity);
  camYaw=v.yaw;camPitch=v.pitch;camDist=v.zoom;e.preventDefault();
 });
 function endOrbit(e,cancel=false){
  const result=orbitGesture.end(e.pointerId,{cancel});if(result?.pick&&active())pick(e);
  if(result)try{if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)}catch{}
 }
 canvas.addEventListener('pointerup',e=>endOrbit(e));canvas.addEventListener('pointercancel',e=>endOrbit(e,true));canvas.addEventListener('lostpointercapture',e=>endOrbit(e,true));
 canvas.addEventListener('wheel',e=>{if(active()){e.preventDefault();camDist=clamp(camDist*Math.exp(e.deltaY*.0014),VIEW_LIMITS.zoomMin,VIEW_LIMITS.zoomMax)}},{passive:false});
 const j=$('joystick');let joyId=null;resetJoystick=()=>{if(joyId!==null)try{if(j.hasPointerCapture(joyId))j.releasePointerCapture(joyId)}catch{}joyId=null;joy.x=joy.y=0;resetKnob()};function joyUpdate(e){let b=j.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2,len=Math.hypot(x,y),max=b.width*.35,s=Math.min(max,len);if(len>0){joy.x=x/len*s/max;joy.y=y/len*s/max;$('knob').style.transform='translate('+x/len*s+'px,'+y/len*s+'px)'}else{joy.x=joy.y=0;resetKnob()}}
 j.addEventListener('pointerdown',e=>{if(!active()||joyId!==null)return;joyId=e.pointerId;j.setPointerCapture(e.pointerId);joyUpdate(e);e.preventDefault();goal=null});j.addEventListener('pointermove',e=>{if(e.pointerId===joyId)joyUpdate(e)});for(let ev of ['pointerup','pointercancel','lostpointercapture'])j.addEventListener(ev,e=>{if(e.pointerId===joyId){joyId=null;joy.x=joy.y=0;resetKnob()}});
 controlUI.installDrag();
 window.addEventListener('keydown',e=>{
  if(lab||e.isComposing)return;if(controlUI.handleKeyboard(e))return;if(e.ctrlKey||e.altKey||e.metaKey)return;
  const code=codeForEvent(e);if(code==='Escape'){e.preventDefault();if(active())settingsMenu();else if(mode==='setup'||mode==='title')startScreen();else if(profile)goBack();else startScreen();return}
  if(!active())return;const act=actionForCode(controlUI.bindings(),code);if(!act)return;e.preventDefault();
  if(MOVE_KEYS[act]){keys.add(MOVE_KEYS[act]);return}
  if(e.repeat&&['fly','wingFly','bloodEscape','interact','lockTarget','mapBtn','bagBtn','profileBtn'].includes(act))return;
  const commands={attack,skill1:useSkill1,skill2:useSkill2,dash:useDash,interact:interaction,fly:toggleFlight,wingFly:toggleWingFlight,bloodEscape:toggleBloodEscape,thunder,array:castArray,lockTarget:lockEnemy,mapBtn:mapMenu,bagBtn:inventoryMenu,profileBtn:profileMenu};commands[act]?.();
 });window.addEventListener('keyup',e=>{const act=actionForCode(controlUI.bindings(),codeForEvent(e));if(MOVE_KEYS[act])keys.delete(MOVE_KEYS[act])});window.addEventListener('blur',()=>{keys.clear();resetViewInput();goal=null});document.addEventListener('visibilitychange',()=>{if(document.hidden){resetViewInput();if(active())stopForOverlay(),modal('<h2>闭关片刻</h2><p>页面切换，已暂停修行。</p><button id="resume" class="primary">继续修行</button>'),bind('resume',goBack);$('bgm').pause()}else if(saveData.opts.music&&profile)safeAudio()});
 bind('questToggle',toggleQuestDrawer);applyQuestDrawer();bind('attack',attack);bind('thunder',thunder);bind('array',castArray);bind('lockTarget',lockEnemy);bind('skill1',useSkill1);bind('skill2',useSkill2);bind('dash',useDash);bind('interact',interaction);bind('fly',toggleFlight);bind('wingFly',toggleWingFlight);bind('bloodEscape',toggleBloodEscape);bind('mapBtn',mapMenu);bind('mapCanvas',mapMenu);bind('travelBtn',mapMenu);bind('bagBtn',inventoryMenu);bind('profileBtn',profileMenu);bind('settings',settingsMenu);bind('music',toggleMusic);bind('questAction',()=>{if(mode==='explore'){if(atSea()){seaMenu();return}if(atDesert()){mapMenu();return}if(dist(zones[level],player)<9&&!fly)startTrial();else guideToTrial(level)}});bind('full',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();else notify('当前浏览器不支持独立全屏')}catch{notify('当前浏览器不支持全屏')}});
}
document.addEventListener('error',e=>{let img=e.target;if(img?.tagName==='IMG'&&img.dataset.fallback&&img.src!==new URL(img.dataset.fallback,location.href).href){img.src=img.dataset.fallback;}},true);
async function bootStage(percent,label){
 const bar=$('bootFill'),step=$('bootStatus'),number=$('bootPercent');
 if(bar)bar.style.width=percent+'%';if(step)step.textContent=label;if(number)number.textContent=percent+'%';
 // Let the real progress indicator paint between initialization phases.
 await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
}
async function init(){
 try{
 await bootStage(12,'检测设备 · 初始化三维引擎');
 try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});renderer.domElement.dataset.renderer='webgl2';}catch(e){renderer=new SoftwareRenderer();quality='low';}
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.shadowMap.enabled=quality==='high';renderer.setPixelRatio(quality==='high'?Math.min(devicePixelRatio,1.65):1);$('game').appendChild(renderer.domElement);
 await bootStage(34,'构建山河地形 · 光照与场景');
 scene=new T.Scene();camera=new T.PerspectiveCamera(53,innerWidth/innerHeight,.1,1750);world=makeWorld(scene,renderer,quality);enhanceScene(scene);if(!renderer.isSoftware)makeEnvironment(renderer,scene);
 await bootStage(63,'载入角色、法宝与存档');
 buildPlayer();if(character.ready)await Promise.race([character.ready,new Promise(resolve=>setTimeout(resolve,8000))]);player.x=zones[0].x;player.z=zones[0].z+4;player.y=flatY(player.x,player.z);player.hp=hpMax();positionHero();camera.position.set(player.x,player.y+6,player.z+10);camera.lookAt(player.x,player.y+1.5,player.z-2);flightSword=new T.Group();let swordModel=makeBambooSword(true);swordModel.rotation.x=-Math.PI/2;swordModel.scale.setScalar(1.65);flightSword.add(swordModel);flightSword.visible=false;scene.add(flightSword);let shG=new T.CircleGeometry(.39,32);shG.rotateX(-Math.PI/2);playerShadow=new T.Mesh(shG,new T.MeshBasicMaterial({color:0x071d1d,transparent:true,opacity:.24,depthWrite:false}));scene.add(playerShadow);
 await bootStage(90,'生成采集点 · 完成操作绑定');
 makeResources();attachInput();resize();addEventListener('resize',resize);gameReady=true;$('music').textContent=saveData.opts.music?'♫':'×';
 await bootStage(100,'山海已开 · 仙途可入');
 startScreen();const boot=$('bootScreen');if(boot)boot.hidden=true;requestAnimationFrame(loop);
 }catch(e){console.error('游戏初始化失败',e);const step=$('bootStatus');if(step)step.textContent='初始化未完成，请重新加载。';const retry=$('bootRetry');if(retry){retry.hidden=false;retry.onclick=()=>location.reload()}}
}
init();
