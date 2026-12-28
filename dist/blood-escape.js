// Original gameplay interpretation of the Blood Shadow Escape in episode 195.
// Health is game HP ("精血"), not a separate real-world resource.
export const BLOOD_ESCAPE={unlock:3,entryFraction:.04,drainFraction:.03,reserveFraction:.12,flightSpeed:105,groundSpeedFactor:1.70,damageMultiplier:.55};
export function bloodReserve(maxHp,training=false){return Math.max(training?45:1,maxHp*BLOOD_ESCAPE.reserveFraction)}
export function bloodStart(hp,maxHp,training=false){const reserve=bloodReserve(maxHp,training),entry=maxHp*BLOOD_ESCAPE.entryFraction;return hp>reserve+entry+maxHp*.025?{ok:true,hp:hp-entry,reserve}:{ok:false,hp,reserve}}
export function bloodTick(hp,maxHp,dt,training=false){const reserve=bloodReserve(maxHp,training),cost=Math.max(0,dt)*maxHp*BLOOD_ESCAPE.drainFraction;
 if(hp<=reserve)return {hp,active:false,drained:0,reserve};
 let after=Math.max(reserve,hp-cost);return {hp:after,active:after>reserve+.0001,drained:hp-after,reserve};
}
export function bloodSeconds(hp,maxHp,training=false){return Math.max(0,(hp-bloodReserve(maxHp,training))/(maxHp*BLOOD_ESCAPE.drainFraction||1))}
