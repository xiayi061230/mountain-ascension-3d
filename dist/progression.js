// The character's realm is independent of the current exploration region.
export const SUBSTAGES=['初期','初期巅峰','中期','中期巅峰','后期','后期巅峰'];
export const MAJOR_COUNT=8;
const int=(v,max)=>Math.max(0,Math.min(max,Math.floor(Number(v)||0)));
export function stageNeed(rank,stage){return 30+rank*10+stage*6}
export function normalizeProgress(save,old){
  save.unlocked=int(save.unlocked,7);
  save.region=int(old?.region??save.unlocked,save.unlocked);
  save.substage=int(old?.substage??(save.unlocked===7&&save.cleared.includes(7)?5:0),5);
  save.ascended=save.unlocked===7&&Boolean(old?.ascended??save.cleared.includes(7));
  save.cultivationXP=Math.max(0,Math.min(stageNeed(save.unlocked,save.substage),Number(old?.cultivationXP)||0));
  if(save.ascended){save.substage=5;save.cultivationXP=stageNeed(7,5);}
  return save;
}
export function addCultivation(save,base,rate=1){
  const start=save.substage;
  if(save.ascended)return {gained:0,advanced:0};
  const gained=Math.max(0,Math.round(base*rate));
  save.cultivationXP+=gained;
  while(save.substage<5&&save.cultivationXP>=stageNeed(save.unlocked,save.substage)){
    save.cultivationXP-=stageNeed(save.unlocked,save.substage);save.substage++;
  }
  save.cultivationXP=Math.min(save.cultivationXP,stageNeed(save.unlocked,save.substage));
  return {gained,advanced:save.substage-start};
}
export function readyForBreakthrough(save){return !save.ascended&&save.substage===5&&save.cultivationXP>=stageNeed(save.unlocked,5)}
export function completeCultivationTrial(save,region,rate){
  const rank=save.unlocked;
  const result=addCultivation(save,(26+region*9)*Math.max(.15,1-(rank-region)*.15),rate);
  let major=false,final=false;
  if(region===rank&&readyForBreakthrough(save)){
    if(!save.cleared.includes(rank))save.cleared.push(rank);
    if(rank===7){save.ascended=true;final=true}
    else{save.unlocked=rank+1;save.substage=0;save.cultivationXP=0;major=true;}
  }
  return {...result,major,final,rankBefore:rank};
}

// Outdoor hunting can now raise both minor AND major realms. Additive save fields
// keep old trials/records intact; a kill does not falsely mark a trial as cleared.
export function completeWildCultivation(save,base,rate=1){
 const rankBefore=save.unlocked,stageBefore=save.substage;
 if(save.ascended)return {gained:0,advanced:0,major:false,final:false,rankBefore};
 const gained=Math.max(0,Math.round((Number(base)||0)*(Number(rate)||0)));
 if(!gained)return {gained:0,advanced:0,major:false,final:false,rankBefore};
 save.cultivationXP+=gained;let advanced=0,major=false,final=false;
 while(save.cultivationXP>=stageNeed(save.unlocked,save.substage)){
  const need=stageNeed(save.unlocked,save.substage);
  if(save.substage<5){save.cultivationXP-=need;save.substage++;advanced++;continue;}
  if(major){save.cultivationXP=need;break;} // Never skip multiple major realms on one kill.
  save.wildBreakthroughs=Array.isArray(save.wildBreakthroughs)?save.wildBreakthroughs:[];
  if(!save.wildBreakthroughs.includes(save.unlocked))save.wildBreakthroughs.push(save.unlocked);
  if(save.unlocked===MAJOR_COUNT-1){save.ascended=true;save.cultivationXP=need;final=true;break;}
  save.cultivationXP-=need;save.unlocked++;save.substage=0;major=true;advanced++;
 }
 return {gained,advanced,major,final,rankBefore,stageBefore};
}
