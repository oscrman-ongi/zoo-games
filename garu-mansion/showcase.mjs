import {soundLanding} from './garu-floors.mjs';
// 今夜の目玉.  These are the IDs of real, authored plinths.  Rendering,
// interaction, maps and appraisal use the same draw; there is no parallel bag.
export const PAIR_BONUS=900000;
export const MAIN_VALUE=1550000, ANNEX_VALUE=2900000;
export const MAIN_BELLS=2, ANNEX_BELLS=4;
const pairs=[[0,1],[2,3],[12,13],[10]];
export {pairs as showcasePairs};
const main=[6,7,11],annex=[15,16,17];
const routeNames=['西窓','玄関','煙突','通気口'];
export const showcaseIds=[...main,...annex];
export const shortRoute=night=>routeNames[night.route];
export const shortZone=o=>o.zone.replace('別棟・','').replace('2階・','2F ');
export const man=n=>n/10000+'万';

// The five front exhibits are always accessible (¥3.08M, short of the escape goal). Four satellites
// give a reason to explore each wing. The other two plinths are alternatives,
// not two prizes. No stale run is retained, just references to authored loot.
export function rollShowcase(ground,upper,previous,random=Math.random){
 const pick=xs=>xs[Math.min(xs.length-1,Math.max(0,Math.floor(random()*xs.length)))];
 const different=(xs,last)=>pick(xs.filter(i=>i!==last));
 const prize=i=>(i>=12&&i<=14?upper:ground).find(o=>o.i===i);
 const route=different([0,1,2,3],previous?.route);
 const pair=pick(pairs[route]);
 const home=different(main,previous?.main.i);
 const east=different(annex,previous?.annex.i);
 const active=new Set([0,1,2,3,4,
  route===3?pair:pick([9,10]),
  route===2?pair:pick([12,13,14]),
  pick([5,8]),different(annex,east),
  home,east
 ]);
 return {route,pair:prize(pair),main:prize(home),annex:prize(east),active,taken:null};
}

export function displayState(s,o){
 if(s.bag.includes(o.i))return 'empty';
 const a=s.night;
 if(!a)return 'normal'; // authored, unrolled exhibit layout
 if(!a.active.has(o.i))return 'empty';
 if(o.i===a.main.i||o.i===a.annex.i){
  if(a.taken)return 'empty';
  return s.n.state==='away'?'sealed':'open';
 }
 return !a.taken&&o.i===a.pair.i?'pair':'normal';
}
export const paired=s=>!!s.night&&s.bag.includes(s.night.pair.i);
export const quote=(s,o)=>(o.i===s.night.main.i?MAIN_VALUE:ANNEX_VALUE)+(paired(s)?PAIR_BONUS:0);
export const bellCount=(s,o)=>o.i===s.night.main.i?MAIN_BELLS:ANNEX_BELLS;

// One paired chime on opening, then two (short route) or four (long
// route) opportunities to stop, sneak or duck into a cabinet. Everything
// runs on simulation dt, not browser timers or the animation clock.
export const RING_EVERY=3.2, SETTLE=.45, SNEAK_SPEED=1.75;
export const hushed=s=>!!s.p.hidden||s.bells?.still>=SETTLE-1e-7;
export function signalAt(s,o){
 const {n}=s;
 // Never cancel a knockout, an active fight or the cabinet slip beat.
 if(n.transition||!['patrol','inspect'].includes(n.state)||n.inspect!=null&&n.hold>0)return false;
 const landing=soundLanding(n,o);
 const point={x:landing.x,z:landing.z,ring:true};
 if(n.upper)point.upper=true;
 // The sound fixes a location, NOT a reference to the walking player.
 Object.assign(n,{state:'inspect',target:point,clock:36,clue:true,inspect:null,hold:0});
 s.bells.echo=point;
 s.bells.echoUntil=s.time+RING_EVERY;
 return true;
}
export function claimShowcase(s,o){
 if(displayState(s,o)!=='open')return null;
 const far=o.i===s.night.annex.i;
 const taken={prize:o,value:quote(s,o),bonus:paired(s)?PAIR_BONUS:0,far};
 s.night.taken=taken;
 s.bells={left:bellCount(s,o),until:RING_EVERY,still:0,muted:0,rang:0,
  echo:null,echoUntil:0,feedback:'',showUntil:0};
 signalAt(s,o);
 s.sound.push('caseOpen');
 return taken;
}

// Measure actual movement, not the joystick. A blocked thumbstick doesn't
// jingle. A stair transition is moving even if the camera is interpolated.
// signalSource returns null in the garden, and a stair landing when above.
export function tickBells(s,dt,speed,signalSource){
 const b=s.bells;
 if(!b?.left||s.phase!=='play'||dt<=0)return;
 b.still=s.p.hidden?SETTLE:speed>SNEAK_SPEED||s.p.transition?0:Math.min(SETTLE,b.still+dt);
 const t=b.until;
 b.until-=dt;
 if(t>1.20&&b.until<=1.20)s.sound.push('caseTick');
 if(b.until>1e-7)return;
 b.left--;
 b.until=b.left?b.until+RING_EVERY:0;
 b.showUntil=s.time+.86;
 if(hushed(s)){
  b.muted++;b.feedback='鈴を止めた';
  s.sound.push('caseMute');
 }else{
  b.rang++;
  const point=signalSource(s);
  b.feedback=point&&signalAt(s,point)?'音の方へ来る！':'鈴が鳴った！';
  s.sound.push('caseRing');
 }
}
