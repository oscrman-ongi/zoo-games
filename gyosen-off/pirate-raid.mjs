export const pirateMaxHP=120;
export const pirateMountSeconds=1.58, pirateFireInterval=.125;

// One tow attempt per encounter. Game time drives the rope, sound cues,
// marker and debit. No wall-clock callbacks can survive a restart.
// Hook during the second broadside. Keep the warning length and the
// original deadline for saving the catch, even with the longer fight.
export const towTime=Object.freeze({cast:2.8,hook:4.5,haul:5.5,lift:14.1,over:14.85});
export const partLife=Object.freeze({sail:4,plank:4,rope:3});
export const broadside=Object.freeze({
 hull:[0,1.55,1.84],sail:[0,5.78,.4],plank:[-4.32,1.58,2.44],port:[-4.32,1.58,2.14],
 winch:[4.08,2.34,2.08]
});
const clamp=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};

// Purchases consume oldest proceeds first. Walk backwards through the
// remaining net balance, counting non-fish income but never taking it.
// Each negative entry names its original landing, even on repeat raids.
function cargo(s){
 const taken=new Set(s.ledger.filter(e=>e.special==='pirate-loss').map(e=>e.source));
 let left=s.funds;
 for(let index=s.ledger.length-1;index>=0&&left>0;index--){
  const e=s.ledger[index];
  if(e.price<=0||taken.has(index))continue;
  const value=Math.min(left,e.price);
  if((!e.special||e.special==='oarfish'||e.special==='merchant-crab')&&(e.who==='player'||s.crew[e.who]))
   return {index,value,who:e.who,fish:e.fish};
  left-=value;
 }
 return null;
}
export function startRaid(s){
 return {...partLife,box:cargo(s),stage:'ready',at:0,loss:0,sailAt:null,plankAt:null,burst:null};
}
function change(r,stage,t){r.stage=stage;r.at=t;}
export function canCut(r){return r.stage==='hooked'||r.stage==='drag';}
export function tickRaid(s){
 const r=s.pirateRaid,t=s.phaseTime+1e-8;
 if(r.stage==='ready'&&t>=towTime.cast)change(r,'incoming',towTime.cast);
 if(r.stage==='incoming'&&t>=towTime.hook)change(r,'hooked',towTime.hook);
 if(r.stage==='hooked'&&t>=towTime.haul)change(r,'drag',towTime.haul);
 if(r.stage!=='drag'||t<towTime.over)return false;
 const box=r.box;
 if(!box||s.ledger.some(e=>e.special==='pirate-loss'&&e.source===box.index)){
  change(r,'empty',towTime.over);return false;
 }
 // Write the receipt and settle its owner's column once, in the same tick.
 const {value,who,fish,index}=box;
 change(r,'lost',towTime.over);r.loss=value;
 s.ledger.push({who,fish,price:-value,time:s.time,special:'pirate-loss',source:index});
 s.pool-=value;
 if(who==='player')s.playerEarnings-=value;
 else s.crew[who].earnings-=value;
 return true;
}
export function saveCargo(s){
 const r=s.pirateRaid;r.endTime=s.phaseTime;
 if(canCut(r))change(r,'saved',s.phaseTime);
}

// The lurch of the box and the scrape of each pull have the same timing.
export function haulProgress(t){
 const u=clamp((t-towTime.haul)/(towTime.lift-towTime.haul));
 return u-.86*Math.sin(8*Math.PI*u)/(8*Math.PI);
}
export function liftProgress(t){return smooth((t-towTime.lift)/(towTime.over-towTime.lift));}

// Only player input counts as tracking. Waves, impact shake and an enemy
// drifting under a held reticle cannot acquire the next part for the player.
export function sameBearing(burst,yaw,pitch){
 return burst&&Math.hypot(yaw-burst.yaw,pitch-burst.pitch)<.034;
}
export function needsTraverse(r,yaw,pitch,part){
 const b=r.burst;
 return !!(sameBearing(b,yaw,pitch)&&(b.hits>=6||part&&part!==b.part));
}
export function hitRaid(s,part,aim){
 const r=s.pirateRaid,t=s.phaseTime;
 switch(part){
  case 'hull': if(!s.pirateWeak)return false;break;
  case 'port': if(r.plank>0)return false;break;
  case 'rope': if(!canCut(r))return false;break;
  case 'sail': case 'plank': if(!r[part])return false;break;
  default:return false;
 }
 // A boolean aim is the simulation's existing pre-tracked weak spot input.
 // The play camera always supplies raw, pre-recoil angles for actual shots.
 if(aim){
  const {yaw,pitch}=aim;
  if(!Number.isFinite(yaw)||!Number.isFinite(pitch)||needsTraverse(r,yaw,pitch,part))return false;
  if(!sameBearing(r.burst,yaw,pitch))r.burst={part,yaw,pitch,hits:0};
  r.burst.hits++;
 }
 if(part==='hull'||part==='port')s.pirateHP=Math.max(0,s.pirateHP-(part==='port'?4:5));
 else if(--r[part]===0){
  if(part==='rope'){r.cutAt=aim.segment;change(r,'cut',t);}
  else r[part+'At']=t;
 }
 return true;
}
