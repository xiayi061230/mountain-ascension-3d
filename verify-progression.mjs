import assert from 'node:assert/strict';
import {SUBSTAGES,stageNeed,normalizeProgress,addCultivation,readyForBreakthrough,completeCultivationTrial} from './dist/progression.js';
const make=()=>({unlocked:0,region:0,substage:0,cultivationXP:0,cleared:[],ascended:false});
const records=[];
let s=make();
for(let rank=0;rank<8;rank++){
  assert.equal(s.unlocked,rank);
  for(let j=0;j<6;j++){
    assert.equal(s.substage,j);
    addCultivation(s,stageNeed(rank,j)-1);
    assert.equal(s.substage,j);
    assert.equal(readyForBreakthrough(s),false);
    addCultivation(s,1);
    records.push([rank,SUBSTAGES[j]]);
  }
  assert.equal(readyForBreakthrough(s),true);
  if(rank){let lower=completeCultivationTrial(s,rank-1,2);assert.equal(lower.major,false);assert.equal(s.unlocked,rank);assert.equal(s.substage,5);}
  let actual=completeCultivationTrial(s,rank,1);
  if(rank<7){assert(actual.major);assert.equal(s.unlocked,rank+1);assert.equal(s.substage,0);assert.equal(s.cultivationXP,0);}
  else{assert(actual.final);assert(s.ascended);}
}
assert.equal(records.length,48);assert.equal(s.cleared.length,8);
let legacy=normalizeProgress({unlocked:3,cleared:[0,1,2]},{});assert.equal(legacy.unlocked,3);assert.equal(legacy.region,3);assert.equal(legacy.substage,0);
let tele=normalizeProgress({unlocked:3,cleared:[0,1,2]},{region:0,substage:3,cultivationXP:24});assert.equal(tele.unlocked,3);assert.equal(tele.region,0);assert.equal(tele.substage,3);assert.equal(tele.cultivationXP,24);
let slow=make(),fast=make();addCultivation(slow,20,.75);addCultivation(fast,20,1.8);assert(fast.substage>slow.substage);
let noSkip=make();completeCultivationTrial(noSkip,0,1);assert.equal(noSkip.unlocked,0);assert.equal(noSkip.substage,0);
console.log(JSON.stringify({all48Stages:records,majorBreakthroughs:s.cleared,legacy,travelPersistence:tele,rootRateDifferent:true,earlyTrialCannotSkip:true},null,2));
