// Motion states shared by the Blender actor and the remaining articulated characters.
export const MOTIONS=Object.freeze({Attack:.53,Cast:.92,Guard:.80,Array:1.40,Dash:.60});
export function createMotionState(){
 let serial=0,priority=null;
 return {start(name){if(!(name in MOTIONS))return 0;priority={name,remaining:MOTIONS[name],duration:MOTIONS[name],serial:++serial};return priority.duration},tick(dt){if(priority){priority.remaining=Math.max(0,priority.remaining-dt);if(!priority.remaining)priority=null;}return priority},clear(){priority=null},get active(){return priority}};
}
export const smooth=(a,b,dt,rate=15)=>a+(b-a)*(1-Math.exp(-Math.max(0,dt)*rate));
export const wave=(phase)=>Math.sin(phase*Math.PI*2);
// A predictable wind-up / release / recovery envelope for the non-GLB characters.
export function gesture(motion,attack){
 if(!motion&&!(attack>0))return {name:null,amount:0,phase:0};
 const name=motion?.name||'Attack',p=motion?1-motion.remaining/motion.duration:Math.max(0,1-attack/.53);
 const phase=Math.max(0,Math.min(1,p));
 const amount=phase<.20?-.28*Math.sin(phase/.20*Math.PI/2):phase<.43?-.28+1.28*Math.sin((phase-.20)/.23*Math.PI/2):Math.cos((phase-.43)/.57*Math.PI/2)**2;
 return {name,amount,phase};
}
