// Independent desktop bindings and mobile layout preferences.
export const ACTIONS=[
 {id:'up',name:'向前',group:'移动',code:'KeyW'},
 {id:'left',name:'向左',group:'移动',code:'KeyA'},
 {id:'down',name:'向后',group:'移动',code:'KeyS'},
 {id:'right',name:'向右',group:'移动',code:'KeyD'},
 {id:'attack',name:'普攻',group:'战斗',code:'KeyJ'},
 {id:'dash',name:'闪避',group:'战斗',code:'Space'},
 {id:'skill1',name:'神通一',group:'战斗',code:'KeyQ'},
 {id:'skill2',name:'神通二',group:'战斗',code:'KeyE'},
 {id:'thunder',name:'辟邪神雷',group:'战斗',code:'KeyX'},
 {id:'array',name:'大庚剑阵',group:'战斗',code:'KeyC'},
 {id:'lockTarget',name:'锁定敌人',group:'战斗',code:'Tab'},
 {id:'interact',name:'交互',group:'探索',code:'KeyF'},
 {id:'fly',name:'御剑飞行',group:'探索',code:'KeyR'},
 {id:'wingFly',name:'风雷翅飞行',group:'探索',code:'KeyT'},
 {id:'bloodEscape',name:'燃血风雷遁 / 风雷盾',group:'探索',code:'KeyG'},
 {id:'mapBtn',name:'山海图',group:'界面',code:'KeyM'},
 {id:'bagBtn',name:'背包',group:'界面',code:'KeyB'},
 {id:'profileBtn',name:'道途',group:'界面',code:'KeyP'}
];
export const MOVEMENT=['up','left','down','right'];
export const MOVE_KEYS={up:'w',left:'a',down:'s',right:'d'};
export const ARROW_ACTION={ArrowUp:'up',ArrowLeft:'left',ArrowDown:'down',ArrowRight:'right'};
export const TOUCH_IDS=['attack','dash','skill1','skill2','thunder','array','lockTarget','interact','fly','wingFly','bloodEscape','joystick'];
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export function defaultBindings(){return Object.fromEntries(ACTIONS.map(a=>[a.id,a.code]))}
export function validCode(code){return /^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|Space|Tab|Enter|Backspace|Minus|Equal|BracketLeft|BracketRight|Semicolon|Quote|Comma|Period|Slash|Backslash|Backquote)$/.test(code||'')}
export function normalizeBindings(input={}){
 const out=defaultBindings();
 // Apply explicit assignments through the same swap rule used by the editor.
 for(const a of ACTIONS){const code=input?.[a.id];if(validCode(code)&&code!==out[a.id])assignBinding(out,a.id,code);}
 return out;
}
export function assignBinding(bindings,id,code){
 if(!ACTIONS.some(a=>a.id===id)||!validCode(code))return null;
 const prior=bindings[id],other=ACTIONS.find(a=>a.id!==id&&bindings[a.id]===code);
 bindings[id]=code;
 if(other)bindings[other.id]=prior;
 return {old:prior,code,swapped:other?.id||null};
}
export function keyLabel(code){const labels={Space:'空格',Tab:'Tab',Enter:'回车',Backspace:'退格',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',Semicolon:';',Quote:"'",Comma:',',Period:'.',Slash:'/',Backslash:'\\',Backquote:'`'};return labels[code]||String(code||'').replace(/^Key|^Digit/,'').replace(/^Numpad/,'小键盘');}
export function actionForCode(bindings,code){
 let found=ACTIONS.find(a=>bindings[a.id]===code);
 if(found)return found.id;
 const arrow=ARROW_ACTION[code];
 if(arrow&&bindings[arrow]===defaultBindings()[arrow])return arrow;
 return null;
}
export function codeForEvent(e){
 if(e.code)return e.code;
 const k=e.key;
 if(k===' ')return 'Space';if(/^[a-z]$/i.test(k||''))return 'Key'+k.toUpperCase();if(/^\d$/.test(k||''))return 'Digit'+k;return k;
}
export function orientation(width,height){return width>=height?'landscape':'portrait'}
export function normalizeLayouts(input={}){
 const out={landscape:{},portrait:{}};
 for(const mode of ['landscape','portrait'])for(const id of TOUCH_IDS){
  const p=input?.[mode]?.[id];
  if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y))out[mode][id]={x:clamp(p.x,0,1),y:clamp(p.y,0,1)};
 }
 return out;
}
export function normalizedCenter(x,y,width,height,buttonWidth,buttonHeight){
 const hw=Math.min(width/2,Math.max(0,buttonWidth/2)),hh=Math.min(height/2,Math.max(0,buttonHeight/2));
 return {x:clamp(x,hw,width-hw)/Math.max(1,width),y:clamp(y,hh,height-hh)/Math.max(1,height)};
}
export function displayCenter(p,width,height,buttonWidth,buttonHeight){
 return normalizedCenter(p.x*width,p.y*height,width,height,buttonWidth,buttonHeight);
}
export function applyTouchPositions(doc,layout,width,height,enabled){
 for(const id of TOUCH_IDS){
  const el=doc.getElementById(id);if(!el)continue;
  const p=enabled?layout?.[id]:null;
  if(!p){el.style.removeProperty?.('left');el.style.removeProperty?.('top');el.style.removeProperty?.('right');el.style.removeProperty?.('bottom');el.style.removeProperty?.('transform');continue}
  const r=(el.getBoundingClientRect?.()||{width:48,height:48}),bb=displayCenter(p,width,height,r.width||48,r.height||48);
  Object.assign(el.style,{left:(bb.x*100)+'%',top:(bb.y*100)+'%',right:'auto',bottom:'auto',transform:'translate(-50%, -50%)'});
 }
}
export function isMobileInput(width,match,navigatorObject){return !!(match?.('(pointer:coarse)')?.matches||navigatorObject?.maxTouchPoints>0||width<850)}
