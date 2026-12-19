export const merchantKind={salvageHook:'salvage',mirrorCamera:'mirror',iceTicket:'crab'};
export const timings={
 salvage:{intro:9,outro:4},
 mirror:{intro:26.4,outro:4.3},
 crab:{intro:8.3,outro:3.6},
};
export const SALVAGE_SIDES=Object.freeze([1,-1,1]);
const haulSeconds=7.4;
const crabLength=11;
export function beginMerchantEvent(kind,{ondas=false,aboard=null,random=Math.random}={}){
 return {kind,stage:'intro',age:0,time:0,ondas,aboard,lane:0,danger:0,beat:0,beatAge:0,beatLength:haulSeconds,impact:null,
  haulSide:SALVAGE_SIDES[0],haulTension:0,haulReady:false,cutCount:0,
  strikes:0,remaining:kind==='crab'?crabLength:0,realSide:kind==='mirror'&&random()<.5?-1:1,
  choice:null,pulls:0,open:false,lastPull:-1,arc:-1,cue:'', cueSeq:0};
}
function stage(e,next){e.stage=next;e.age=0;}
function outcome(e,win){stage(e,win?'win':'lose');e.open=false;return true;}
function finishSnag(e,cut){
 e.impact={cut,hit:!cut,lane:e.lane||e.haulSide,age:0};
 e.cue=cut?'salvageCut':'impact';e.cueSeq++;
 if(cut)e.cutCount++;else if(++e.strikes>=2)return outcome(e,false);
 if(++e.beat===SALVAGE_SIDES.length)return outcome(e,true);
 e.beatAge=0;e.remaining=e.beatLength;e.haulSide=SALVAGE_SIDES[e.beat];
 e.haulReady=false;e.haulTension=0;e.lane=0;
 return true;
}
export function merchantChoice(e,value){
 if(!e||e.stage!=='play')return false;
 if(e.kind==='salvage'){
  if(e.impact)return false;
  if(value==='haulLeft'||value==='haulRight'){
   e.lane=value==='haulLeft'?-1:1;
   return true;
  }
  if(value==='cut'&&e.haulReady)return finishSnag(e,true);
  return false;
 }
 if(e.kind==='mirror'&&[-1,1].includes(value)){e.choice=value;return outcome(e,value!==e.realSide);}
 if(e.kind==='crab'&&e.choice===null&&['arrow','fish'].includes(value)){
  e.choice=value;e.remaining=crabLength-e.age;return true;
 }
 if(e.kind==='crab'&&value==='pull'&&e.choice&&e.open&&e.lastPull!==e.arc){
  e.lastPull=e.arc;e.pulls++;e.open=false;
  if(e.pulls===3)return outcome(e,true);
  e.cue='pull';e.cueSeq++;return true;
 }
 return false;
}
export function tickMerchantEvent(e,dt,tilt=0){
 const {intro,outro}=timings[e.kind];
 e.time+=dt;e.age+=dt;
 if(e.impact){e.impact.age+=dt;if(e.impact.age>.58)e.impact=null;}
 if(e.stage==='intro'){
  if(e.age>=intro-1e-8){stage(e,'play');e.remaining=e.kind==='crab'?crabLength:e.kind==='salvage'?e.beatLength:0;}
  return false;
 }
 if(e.stage==='win'||e.stage==='lose')return e.age>=outro-1e-8;
 if(e.kind==='salvage'){
  if(e.impact)return false;
  if(Math.abs(tilt)>.55)e.lane=Math.sign(tilt);
  const tight=e.lane===e.haulSide;
  e.haulTension=Math.max(0,Math.min(1,e.haulTension+dt*(tight?2.6:-3.6)));
  if(!e.haulReady&&e.haulTension>=.999){e.cue='tension';e.cueSeq++;}
  e.haulReady=tight&&e.haulTension>=.999;
  e.beatAge+=dt;e.remaining=Math.max(0,e.beatLength-e.beatAge);
  if(e.remaining<=1e-8)finishSnag(e,false);
 }else if(e.kind==='crab'){
  e.remaining=Math.max(0,crabLength-e.age);
  const cycle=1.58, elapsed=e.age%cycle;
  e.arc=Math.floor(e.age/cycle);
  e.open=!!e.choice&&elapsed>=.29&&elapsed<1.10&&e.lastPull!==e.arc;
  if(e.remaining<=1e-8)outcome(e,false);
 }
 return false;
}
