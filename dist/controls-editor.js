import {ACTIONS,MOVEMENT,TOUCH_IDS,defaultBindings,normalizeBindings,assignBinding,keyLabel,codeForEvent,validCode,normalizeLayouts,normalizedCenter,orientation,applyTouchPositions,isMobileInput} from './input-controls.js';
export function createControlEditor(api){
 const $=id=>document.getElementById(id), opts=()=>api.getOptions();
 let kind=null,capture=null,keyDraft=null,layoutDraft=null,drag=null,notice='',lastLayoutSignature='',bindingSignature='',bindingCache=null;
 const bindings=()=>{const sig=JSON.stringify(opts().keyBindings||{});if(!bindingCache||sig!==bindingSignature){bindingSignature=sig;bindingCache=normalizeBindings(opts().keyBindings)}return {...bindingCache}};
 const keyText=id=>keyLabel(bindings()[id]);
 const mobile=()=>isMobileInput(innerWidth,globalThis.matchMedia,globalThis.navigator);
 const orient=()=>orientation(innerWidth,innerHeight);
 function applyHUD(force=false){
  const h=$('hud');if(!h)return;
  const editing=kind==='touch';
  h.classList.toggle('pc-hide-skills',!mobile()&&!editing&&!!opts().pcHideSkills);
  h.classList.toggle('layout-edit',editing);
  // Apply normalized positions only on resize, change or explicit edit to avoid per-frame layout recalculation.
  const data=editing?layoutDraft:normalizeLayouts(opts().mobileLayout);
  const enabled=editing||mobile(),mode=orient(),positions=data?.[mode]||{};
  const signature=JSON.stringify([enabled,mode,innerWidth,innerHeight,positions]);
  if(force||signature!==lastLayoutSignature){
   applyTouchPositions(document,positions,innerWidth,innerHeight,enabled);lastLayoutSignature=signature;
  }
 }
 function flipDesktop(){opts().pcHideSkills=!opts().pcHideSkills;api.saveOptions();applyHUD(true);api.settings()}
 function keyMenu(){
  if(kind!=='keys'){kind='keys';capture=null;keyDraft=bindings();notice=''}
  const groups=[...new Set(ACTIONS.map(a=>a.group))];
  api.modal('<div class="tag">电脑 · 操作键位</div><h2>自定义键盘</h2><p>点击某个按键，再按新的键。已有绑定自动交换；Esc 保留为返回/暂停键。</p><div class="key-editor">'+groups.map(g=>'<section><h3>'+g+'</h3>'+ACTIONS.filter(a=>a.group===g).map(a=>'<button class="key-entry '+(capture===a.id?'capturing':'')+'" data-rebind="'+a.id+'"><span>'+a.name+'</span><kbd>'+(capture===a.id?'请按键…':keyLabel(keyDraft[a.id]))+'</kbd></button>').join('')+'</section>').join('')+'</div><p id="remapNotice" class="key-notice">'+(notice||'键位修改需要保存才能生效。')+'</p><div class="control-editor-actions"><button id="keyDefault">恢复默认</button><button id="keyCancel">取消</button><button id="keySave" class="primary">保存键位</button></div>',true);
  $('panel').classList.add('key-panel');
  api.selectButtons('[data-rebind]',a=>{capture=a.rebind;notice='按下要绑定的新按键，Esc 取消。';keyMenu()});
  api.bind('keyDefault',()=>{keyDraft=defaultBindings();capture=null;notice='已恢复默认，保存后生效。';keyMenu()});
  api.bind('keyCancel',()=>closeKeys(false));api.bind('keySave',()=>closeKeys(true));
 }
 function closeKeys(save){if(save){opts().keyBindings={...keyDraft};api.saveOptions();api.notify('电脑键位已保存')}
  kind=null;capture=null;keyDraft=null;api.settings();}
 function handleKeyboard(e){
  if(kind==='touch'){
   if(e.code==='Escape'||e.key==='Escape'){e.preventDefault();finishTouch(false);return true}
   return true;
  }
  if(kind!=='keys')return false;
  if(!capture){if(e.key==='Escape'){e.preventDefault();closeKeys(false);return true}return true}
  if(e.ctrlKey||e.altKey||e.metaKey)return true;
  e.preventDefault();e.stopPropagation();
  if(e.key==='Escape'){capture=null;notice='已取消本次选键。';keyMenu();return true}
  const code=codeForEvent(e);
  if(!validCode(code)){notice='此按键不可绑定，请使用字母、数字、方向键、空格或Tab。';keyMenu();return true}
  const action=ACTIONS.find(a=>a.id===capture),r=assignBinding(keyDraft,capture,code);
  notice=action.name+' → '+keyLabel(code)+(r?.swapped?'，已与'+ACTIONS.find(a=>a.id===r.swapped).name+'交换':'');capture=null;keyMenu();return true;
 }
 function startTouch(){
  kind='touch';layoutDraft=normalizeLayouts(opts().mobileLayout);drag=null;api.setMode('layout');$('modal').hidden=true;$('hud').hidden=false;
  $('hud').classList.add('layout-edit','han-mode');$('extraSkills').hidden=false;$('wingFly').hidden=false;const blood=$('bloodEscape');if(blood)blood.hidden=false;
  for(const id of TOUCH_IDS){let el=$(id);if(el&&el.tagName==='BUTTON'){el.disabled=false;el.classList.remove('cooling','skill-locked')}}
  const bar=document.createElement('div');bar.id='layoutEditor';bar.innerHTML='<div><b>手机技能布局</b><small id="layoutOrientation"></small></div><button id="touchDefault">恢复默认</button><button id="touchCancel">取消</button><button id="touchSave">保存</button><p>拖动技能或摇杆摆放；横竖屏分别保存。退出编辑后才可施法。</p>';$('hud').append(bar);
  api.bind('touchDefault',()=>{layoutDraft[orient()]={};applyHUD(true);api.notify('已恢复当前屏幕默认布局')});api.bind('touchCancel',()=>finishTouch(false));api.bind('touchSave',()=>finishTouch(true));
  $('layoutOrientation').textContent=orient()==='landscape'?'横屏布局':'竖屏布局';applyHUD(true);
 }
 function finishTouch(save){
  if(kind!=='touch')return;
  if(save){opts().mobileLayout=normalizeLayouts(layoutDraft);api.saveOptions();api.notify('手机技能布局已保存')}
  kind=null;layoutDraft=null;drag=null;$('layoutEditor')?.remove();$('hud').classList.remove('layout-edit');api.setMode('pause');applyHUD(true);api.refresh();api.settings();
 }
 function installDrag(){
  for(const id of TOUCH_IDS){const el=$(id);if(!el)continue;
   el.addEventListener('pointerdown',e=>{if(kind!=='touch')return;e.preventDefault();e.stopImmediatePropagation();const r=el.getBoundingClientRect();drag={id,pointer:e.pointerId,dx:e.clientX-r.left-r.width/2,dy:e.clientY-r.top-r.height/2};el.setPointerCapture?.(e.pointerId);el.classList.add('dragging')},true);
   el.addEventListener('pointermove',e=>{if(kind!=='touch'||drag?.id!==id||drag.pointer!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();let r=el.getBoundingClientRect();layoutDraft[orient()][id]=normalizedCenter(e.clientX-drag.dx,e.clientY-drag.dy,innerWidth,innerHeight,r.width,r.height);applyHUD(true)},true);
   for(const ev of ['pointerup','pointercancel'])el.addEventListener(ev,e=>{if(kind!=='touch'||drag?.id!==id||drag.pointer!==e.pointerId)return;e.preventDefault();e.stopImmediatePropagation();drag=null;el.classList.remove('dragging')},true);
   el.addEventListener('click',e=>{if(kind==='touch'){e.preventDefault();e.stopImmediatePropagation()}},true);
  }
 }
 function resize(){if(kind==='touch'&&$('layoutOrientation'))$('layoutOrientation').textContent=orient()==='landscape'?'横屏布局':'竖屏布局';applyHUD(true)}
 return {bindings,keyText,mobile,applyHUD,flipDesktop,keyMenu,startTouch,handleKeyboard,installDrag,resize,isEditing:()=>!!kind};
}
