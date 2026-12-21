import {packStaff,restoreStaff} from './house-staff.mjs';
import {packVisitors,restoreVisitors} from './visitors.mjs';
import {restoreDemolition,destroyed,demolitionById} from './demolition.mjs';
import {bladeIds,isBlade} from './blades.mjs';
// A single, expiring, origin-local checkpoint. Only simulation data crosses
// document boundaries: no audio, animation, input, renderer or wall-time ticks.
import {fresh,block,inHouse,hides,patrol,loot,keySpots,routes,beginPatrol,W,H,T} from './world.mjs';
import {doorBlocks} from './owner-room.mjs';
import {activeLure,lureCooldowns} from './sound-lures.mjs';
import {galleryStairs,galleryWalkable,galleryY} from './balcony.mjs';
import {galleryCircuit,stairPosition} from './garu-floors.mjs';
import {northLimit,courtNorth,westLimit} from './villa-plan.mjs';
import {penthouseLoot} from './penthouse.mjs';
import {initProps,props,mountedGear,frontStands,rearStands,bladeStands} from './props.mjs';
import {fixtureById} from './hidden-fortune.mjs';
import {outdoorFurniture} from './garden.mjs';
import {slotFor} from './loadout.mjs';
import {motionFor} from './player-swing.mjs';
import {showcaseIds,showcasePairs,PAIR_BONUS,MAIN_VALUE,ANNEX_VALUE,bellCount,RING_EVERY,SETTLE} from './showcase.mjs';

export const SAVE_KEY='garu-mansion-run',SAVE_TTL=2*60*60*1000;
const VERSION=3,LIMIT=12288;
const stands=[frontStands,rearStands,bladeStands],fixed=props.filter(o=>o.kind!=='weapon');
const exhibits=new Map([...loot,...penthouseLoot].map(o=>[o.i,o]));
const furniture=new Map([...fixtureById,...outdoorFurniture.map(o=>[o.id,o])]);

// A whitelist shared by encoding and decoding. Never merge arbitrary keys from
// storage into a game object. Reject invalid numbers rather than clamping them
// into an unlocked gate, a free pickup, or an invulnerable actor.
function check(ok){if(!ok)throw Error('Invalid saved round');}
const number=(lo,hi)=>v=>{check(Number.isFinite(v)&&v>=lo&&v<=hi);return v;};
const count=(max,min=0)=>v=>{check(Number.isInteger(v)&&v>=min&&v<=max);return v;};
const one=(...xs)=>v=>{check(xs.includes(v));return v;};
const maybe=f=>v=>v==null?null:f(v);
const shape=spec=>{
 const fields=Object.entries(spec);
 return o=>{
  check(o&&typeof o==='object'&&!Array.isArray(o));
  const out={};
  for(const [key,f] of fields)out[key]=f(o[key]);
  return out;
 };
};
const bool=one(true,false),time=number(0,1e8),angle=number(-1e8,1e8),pct=number(0,1);
const point={x:number(westLimit*T,W*T),z:number(northLimit*T,H*T)};
const spot=shape({...point,ring:v=>v==null?false:bool(v),upper:v=>v===undefined?false:bool(v)});
const route=count(routes.length-1),cabinet=count(hides.length-1);
const hidden=shape({...point,index:cabinet,peekYaw:number(-.53,.53),peekPitch:number(-.27,.22),roomYaw:angle,seen:bool});
const crossing={index:count(galleryStairs.length-1),up:bool};
const from=shape({...point,y:one(0,galleryY),yaw:angle});
const stairs=shape({...crossing,from,time:number(0,2),total:number(1,2)});
const climb=shape({...crossing,from,time:number(0,3.4),total:one(2.1,2.4,3.4)});
const player=shape({...point,yaw:angle,pitch:number(-.87,.84),health:count(3,1),cool:number(0,2),
 upper:bool,hidden:maybe(hidden),transition:maybe(stairs)});
const actor=shape({...point,yaw:angle,state:one('away','patrol','inspect','chase','stun'),
 upper:bool,y:number(0,galleryY),transition:maybe(climb),trail:maybe(shape({...crossing,left:number(0,6)})),
 landing:v=>v===undefined?0:number(0,.65)(v),tour:maybe(count(galleryCircuit.length-1)),
 index:count(patrol.length-1),clock:number(-1,60),target:maybe(spot),rearm:time,hunt:number(-1,12),
 stun:number(-1,24),inspect:maybe(cabinet),hold:number(-1,4),look:angle,clue:bool,rage:bool,rageSearchAt:time,
 braced:bool,meleeFollow:number(0,1),slipped:v=>v==null?false:bool(v),gait:v=>v==null?.5:number(0,2)(v),
 melee:maybe(shape({...point,left:number(0,1),duration:number(.1,1),progress:pct}))});
const pattern=one(null,'heavy','fast','slow','return'),opening=one(null,'guard','reversal','evade');
const shove=shape({x:number(-1,1),z:number(-1,1),p:number(0,1.82),n:number(0,1.63),stops:count(3),
 wall:maybe(shape({...point,who:one('p','n'),at:pct}))});
const duel=shape({
 stage:one('idle','windup','bind','parry','opening','recover','special'),duration:time,left:time,progress:pct,
 cooldown:time,chain:time,round:time,exchanges:time,duelTime:time,ragePulse:time,engaged:bool,
 pattern,posture:count(2),postureMax:one(2),target:maybe(shape({...point,yaw:angle})),perfect:bool,perfectWindow:pct,
 volley:v=>v==null?0:count(3)(v),
 footwork:maybe(shape({...point,kind:one('flank','switch','spring','vault'),yaw:angle,
  turn:number(-.70,.70),back:number(0,.68)})),
 mistimed:bool,counterQueued:bool,hp:count(3,1),deflect:bool,bounce:pct,opening,cutSound:bool,
 equipped:maybe(one('club','rope','hunter','stun',...bladeIds)),
 beat:maybe(shape({kind:one('early','perfect','parry','bind','counter','guardBreak','hit','dodge','heavy','miss'),
  seq:time,age:time,pattern,from:pct,opening,push:maybe(shape({x:number(-1,1),z:number(-1,1)})),
  shove:maybe(shove)}))
});
const breach=shape({age:number(0,.67),cracked:bool,yaw0:angle,pitch0:angle,faceYaw:angle,route:one(0,1),
 inward:bool,strikeAt:one(.13,.19),duration:one(.62,.67),material:one('wood','glass'),heard:bool});
const swing=shape({id:one('fist','club','rope','stun','hunter',...bladeIds),age:pct,done:bool,upper:bool,lastRoute:maybe(route)});
const bellData=shape({left:count(4),until:number(0,RING_EVERY+.00001),still:number(0,SETTLE),
 muted:count(4),rang:count(4),echo:maybe(spot),echoUntil:time});
const basic=shape({phase:one('play'),time,money:count(30000000),key:bool,entered:bool,enteredAt:maybe(time),
 roomKey:bool,roomOpen:bool,unlocked:bool,
 exited:bool,step:number(0,2e9),notice:pct,warning:bool,lastRoute:maybe(route),hunterGap:count(3),
 alarm:bool,alarmTriggered:bool,fixtureCooldown:pct,scrap:count(1000000),flueRattleAt:maybe(time),
 nextRageBreak:maybe(time),seenRagePulse:maybe(time),activeSlot:one('near','far')});
const kit=o=>o?[o.i,o.uses]:null;

export function encodeRun(s,muted=false,now=Date.now()){
 try{
  if(s.phase!=='play'||s.ended!=null)return null;
  const {night:a}=s;
  const raw=JSON.stringify({
   version:VERSION,at:now,muted,...basic(s),p:player(s.p),combat:duel(s.combat),
   n:{...actor(s.n),lureTarget:activeLure(s.n.lureTarget,s.time)},
   lureCooldowns:lureCooldowns(s.lureCooldowns,s.time),
   demolition:[...(s.demolition??[])],demolitionSeen:[...(s.demolitionSeen??[])],
   houseStaff:packStaff(s),visitors:packVisitors(s),
   transitionHit:maybe(breach)(s.doorImpact),swing:maybe(swing)(s.playerSwing),
   keyIndex:s.keySpot.id,bag:[...s.bag],checked:[...s.n.checked],
   foundClues:[...s.foundClues],shatteredHides:[...s.shatteredHides],foundBreaks:[...s.foundBreaks],
   breached:[...s.breached],broken:[...s.broken],fixtureHits:[...s.fixtureHits],caches:[...s.recoveredCaches],
   night:{route:a.route,pair:a.pair.i,main:a.main.i,annex:a.annex.i,active:[...a.active]},
   bells:maybe(bellData)(s.bells),
   stands:s.props.filter(o=>o.kind==='weapon').map((o,i)=>[o.i,stands[i].findIndex(t=>t.x===o.x&&t.z===o.z)]),
   near:kit(s.slots.near),far:kit(s.slots.far),taken:[...s.taken],stowed:[...s.stowed.values()].map(kit)
  });
  return raw.length<=LIMIT?raw:null;
 }catch{return null;}
}
function list(v,max){check(Array.isArray(v)&&v.length<=max);return v;}
function unique(v,max,allowed){
 const ids=new Set(list(v,max));
 check(ids.size===v.length&&v.every(allowed));
 return ids;
}
function at(v,max){return Number.isInteger(v)&&v>=0&&v<max;}
function layout(d){
 check(list(d.stands,3).length===3||d.version<3&&d.stands.length===2);
 const gear=d.stands.map((row,i)=>{
  check(list(row,2).length===2&&at(row[0],props.length)&&at(row[1],stands[i].length));
  const o=props.find(o=>o.kind==='weapon'&&o.i===row[0]);check(o&&isBlade(o.weapon)===(i===2));
  return {...o,...stands[i][row[1]]};
 });
 check(gear.filter(o=>o.weapon==='club').length===1&&gear[0].weapon!=='hunter');
 // Old two-stand runs gain an unclaimed west piece without changing gear.
 if(gear.length===2)gear.push({...props.find(o=>o.weapon==='katana')});
 return [...gear,...fixed];
}
function loadout(s,d){
 const rack=new Map(s.props.filter(o=>o.kind==='weapon').concat(mountedGear).map(o=>[o.i,o]));
 const held=new Set();
 function item(row,slot){
  if(row===null)return null;
  const [i,uses]=list(row,2),o=rack.get(i);
  check(o&&!held.has(i)&&slotFor(o.weapon)===slot);
  check(o.uses===null?uses===null:Number.isInteger(uses)&&uses>0&&uses<=o.uses);
  held.add(i);return {i,id:o.weapon,name:o.name,uses};
 }
 s.slots={near:item(d.near,'near'),far:item(d.far,'far')};
 s.weapon=s.slots[s.activeSlot]; // strict alias: spent charges must update the slot
 check(s.activeSlot==='near'||s.weapon);
 s.taken=unique(d.taken,rack.size,i=>rack.has(i)&&(held.has(i)||rack.get(i).uses!=null));
 for(const i of held)check(s.taken.has(i));
 // Stowing a second wall piece must keep its own charge count, not
 // recreate it as a fresh random stand or an invalid near-slot item.
 for(const row of list(d.stowed,rack.size-1)){
  const source=rack.get(row?.[0]);check(source);
  const o=item(row,slotFor(source.weapon));check(o&&!s.taken.has(o.i));s.stowed.set(o.i,o);
 }
}
function damageAndLoot(s,d){
 s.broken=unique(d.broken,fixed.length,i=>fixed.some(o=>o.i===i));
 s.breached=unique(d.breached,2,i=>i===0||i===1);
 s.shatteredHides=unique(d.shatteredHides,hides.length,i=>at(i,hides.length));
 s.n.checked=unique(d.checked,hides.length,i=>at(i,hides.length));
 for(const row of list(d.fixtureHits,furniture.size)){
  const [id,hits]=list(row,2),o=furniture.get(id);
  check(o&&!s.fixtureHits.has(id));s.fixtureHits.set(id,count(o.hits,1)(hits));
 }
 s.recoveredCaches=unique(d.caches,furniture.size,id=>{
  const o=fixtureById.get(id);return o?.value&&s.fixtureHits.get(id)===o.hits;
 });
 const traces=new Set([...s.broken,...s.fixtureHits.keys(),...Array.from(s.shatteredHides,i=>'hide'+i)]);
 if(s.breached.has(0))traces.add('route0');
 s.foundBreaks=unique(d.foundBreaks,traces.size,k=>traces.has(k));
 const a=d.night,active=unique(a.active,11,i=>exhibits.has(i));
 check(active.size===11&&showcasePairs[route(a.route)].includes(a.pair)&&active.has(a.pair));
 check(showcaseIds.slice(0,3).includes(a.main)&&showcaseIds.slice(3).includes(a.annex));
 check([0,1,2,3,4,a.main,a.annex].every(i=>active.has(i)));
 for(const group of [[5,8],[9,10],[12,13,14],showcaseIds.slice(3).filter(i=>i!==a.annex)]){
  check(group.filter(i=>active.has(i)).length===1);
 }
 s.night={route:a.route,pair:exhibits.get(a.pair),main:exhibits.get(a.main),annex:exhibits.get(a.annex),active,taken:null};
 s.bag=[...unique(d.bag,10,i=>active.has(i))];
 s.foundClues=unique(d.foundClues,10,i=>s.bag.includes(i)&&!exhibits.get(i).upper);
 // Only player-broken props award scrap. A rage smash can leave an
 // identical broken stand without paying out, so check a subset sum.
 const scraps=new Set([0]);
 for(const o of fixed)if(o.bonus&&s.broken.has(o.i))for(const n of [...scraps])scraps.add(n+o.bonus);
 check(scraps.has(s.scrap));
 let amount=s.scrap,paired=false;
 for(const id of s.recoveredCaches)amount+=fixtureById.get(id).value;
 for(const id of s.bag){
  const prize=exhibits.get(id);
  if(id===a.main||id===a.annex){
   check(!s.night.taken&&s.n.state!=='away');
   const far=id===a.annex,bonus=paired?PAIR_BONUS:0,value=(far?ANNEX_VALUE:MAIN_VALUE)+bonus;
   s.night.taken={prize,far,bonus,value};amount+=value;
  }else amount+=prize.value;
  if(id===a.pair)paired=true;
 }
 check(amount===s.money);
 if(s.night.taken){
  const b=bellData(d.bells);
  check(b.left+b.rang+b.muted===bellCount(s,s.night.taken.prize)&&!!b.left===!!b.until);
  if(b.echo&&s.n.target?.ring&&b.echo.upper===s.n.target.upper&&b.echo.x===s.n.target.x&&b.echo.z===s.n.target.z)b.echo=s.n.target;
  s.bells={...b,feedback:'',showUntil:0};
 }else check(d.bells===null);
}
function checkActor(n,s){
 const q=n.transition;
 if(n.state==='away')check(!n.upper&&!q&&!n.trail&&!n.landing&&n.tour==null);
 if(!q){
  check(n.y===(n.upper?galleryY:0));
  check(n.upper?galleryWalkable(n.x,n.z,.259,s):!block(n.x,n.z,.20,s)&&inHouse(n.x,n.z,s));
  return;
 }
 // Unlike the player's destination + moving camera, Garu occupies the
 // curve itself. It can pass through non-walkable cells on either floor.
 const origin=galleryStairs[q.index][q.up?'ground':'top'];
 check(q.up!==n.upper&&q.time<q.total&&(q.total===3.4||q.total===(q.index===2?2.1:2.4)));
 check(q.from.y===(q.up?0:galleryY)&&Math.hypot(q.from.x-origin.x,q.from.z-origin.z)<=.140001);
 const {x,y,z}=stairPosition(q);
 check(Math.hypot(x-n.x,y-n.y,z-n.z)<1e-5);
}
function checkScene(s){
 const {p,n,time:t}=s;
 check(n.state!=='away'&&s.warning);
 check(!s.roomKey||s.entered&&s.enteredAt!=null&&(n.rage||n.state==='stun'&&n.stun>0));
 check(!s.roomOpen||s.roomKey);
 check(!s.unlocked||s.roomOpen);
 check(!doorBlocks(s,p.x,p.z,.18)&&!doorBlocks(s,n.x,n.z,.18));
 checkActor(n,s);
 check(p.upper?galleryWalkable(p.x,p.z,.18,s):!block(p.x,p.z,.2,s));
 check((p.upper||inHouse(p.x,p.z,s))===(s.enteredAt!=null));
 check((s.enteredAt==null||s.enteredAt<=t)&&s.entered===(s.lastRoute!==null));
 check(s.entered||(!s.exited&&s.enteredAt==null&&!s.money&&!s.bag.length&&!s.taken.size));
 check(!s.alarm||s.breached.has(1));
 check(!s.alarmTriggered||s.alarm&&n.state!=='away');
 if(p.hidden){
  const h=hides[p.hidden.index];
  check(!p.upper&&!p.transition&&!s.shatteredHides.has(h.i)&&p.x===h.x&&p.z===h.z);
  check(inHouse(p.hidden.x,p.hidden.z,s)&&!block(p.hidden.x,p.hidden.z,.2,s)&&!doorBlocks(s,p.hidden.x,p.hidden.z,.18));
 }
 if(p.transition){
  const q=p.transition,o=galleryStairs[q.index][p.upper?'top':'ground'];
  check(q.up===p.upper&&p.x===o.x&&p.z===o.z&&q.time<q.total&&q.total===(q.index===2?1.5:1.38));
 }
 if(s.doorImpact){
  const b=s.doorImpact,glass=b.route===0;
  check(!p.hidden&&!p.upper&&!p.transition&&b.age<b.duration&&b.cracked===(b.age>=b.strikeAt));
  check(b.material===(glass?'glass':'wood')&&b.strikeAt===(glass?.19:.13)&&b.duration===(glass?.67:.62));
 }
 if(n.inspect!=null&&n.target?.x===hides[n.inspect].x&&n.target.z===hides[n.inspect].z)n.target=hides[n.inspect];
}
export function decodeRun(raw,now=Date.now()){
 try{
  check(typeof raw==='string'&&raw.length<=LIMIT);
  const d=JSON.parse(raw);
  check([1,2,VERSION].includes(d.version)&&Number.isSafeInteger(d.at)&&d.at<=now&&now-d.at<=SAVE_TTL);
  if(d.version===1){
   // v0.22 used the same house, stands and exhibits. Its owner was always
   // downstairs, and it had no terminal: never grant the unlock on import.
   check(d.p.z>=0&&d.n.z>=0);
   d.unlocked=false;
   Object.assign(d.n,{upper:false,y:0,transition:null,trail:null,tour:null,landing:0});
  }
  if(d.version<3){
   // Validate the old timebase before retiring it. Do not turn the old
   // outdoor panel or front-door key into a free private-room unlock.
   check((d.n.state==='away')===(d.time<52)&&d.warning===(d.time>=37));
   check(d.p.x>=0&&d.n.x>=0&&d.p.z>=courtNorth*T&&d.n.z>=courtNorth*T);
   check(!d.unlocked||d.unlocked===true&&d.entered&&d.n.state!=='away'&&d.enteredAt!=null);
   d.roomKey=d.roomOpen=d.unlocked=false;
   d.lureCooldowns={};d.n.lureTarget=null;
  }
  const s=initProps(fresh({random:()=>0}),layout(d));
  Object.assign(s,basic(d),{p:player(d.p),n:actor(d.n),combat:duel(d.combat),
   keySpot:keySpots[count(keySpots.length-1)(d.keyIndex)],doorImpact:maybe(breach)(d.transitionHit)});
  loadout(s,d);damageAndLoot(s,d);
  if(d.version<3){
   if(s.n.state==='away'){
    checkActor(s.n,s);check(!s.alarmTriggered);
    beginPatrol(s.n);
   }
   s.warning=true;
  }
  s.lureCooldowns=lureCooldowns(d.lureCooldowns,s.time);
  s.n.lureTarget=activeLure(d.n.lureTarget,s.time);
  s.demolition=restoreDemolition(d.version<3?undefined:d.demolition);
  s.demolitionRevision=[...s.demolition].filter(([id])=>destroyed(s,demolitionById(id))).length;
  s.demolitionSeen=unique(d.version<3?[]:d.demolitionSeen??[],s.demolition.size,id=>destroyed(s,demolitionById(id)));
  checkScene(s);
  s.houseStaff=restoreStaff(d.houseStaff,s.time);
  restoreVisitors(s,d.visitors);
  if(d.swing){
   const q=swing(d.swing),m=motionFor(q.id);
   check(q.age<m.duration&&(q.done||q.age<m.impact&&q.id!=='hunter'));
   // Visual traces may reference the actor or a full fixture. They are not
   // needed to complete an in-flight gesture and cannot be replayed as hits.
   s.playerSwing={...m,...q,weapon:q.id};
  }
  return {s,muted:bool(d.muted),at:d.at};
 }catch{return null;}
}

// Browser storage may be partitioned, denied, full or unavailable in an
// embedded view. Fall back to this tab's store, never to network storage.
// The normal hot path returns before touching storage, Date or JSON.
export function checkpointStore(get=name=>globalThis[name],now=Date.now){
 const stores=[];
 let boot=null,active=null,savedAt=0,last=-Infinity,pending=false,blocked=false;
 function remove(slot){
  try{if(slot.raw!=null&&slot.store.getItem(SAVE_KEY)===slot.raw)slot.store.removeItem(SAVE_KEY);}catch{}
  slot.raw=null;
 }
 for(const name of ['localStorage','sessionStorage']){
  try{
   const store=get(name),raw=store.getItem(SAVE_KEY),slot={store,raw};
   stores.push(slot);
   if(raw==null)continue;
   const record=decodeRun(raw,now());
   if(!record){remove(slot);continue;}
   if(!boot||record.at>boot.at){boot=record;active=slot;}
  }catch{}
 }
 for(const slot of stores)if(slot!==active)remove(slot);
 if(boot){last=boot.s.time;savedAt=boot.at;}
 function take(){const first=boot;boot=null;return first;}
 function clear(){
  for(const slot of stores)remove(slot);
  active=null;boot=null;last=-Infinity;pending=false;savedAt=0;
 }
 function current(){
  if(!active||now()-savedAt>SAVE_TTL)return false;
  try{return active.store.getItem(SAVE_KEY)===active.raw;}catch{return false;}
 }
 function save(s,muted,reason='frame'){
  if(blocked||s.phase!=='play')return;
  if(reason==='action')pending=true;
  if(reason!=='pause'&&s.time-last<(pending?.4:2))return;
  if(s.time===last&&!pending)return;
  last=s.time;pending=false;
  const at=now(),raw=encodeRun(s,muted,at);
  if(!raw)return;
  for(const slot of stores){
   if(slot.failed)continue;
   try{
    // Don't let an old, resumed document eclipse a newer run in another tab.
    if(slot.store.getItem(SAVE_KEY)!==slot.raw){blocked=true;return;}
    slot.store.setItem(SAVE_KEY,raw);
    if(active&&slot!==active)remove(active);
    slot.raw=raw;active=slot;savedAt=at;return;
   }catch{slot.failed=true;}
  }
  blocked=true;
 }
 return {save,take,clear,current};
}
