// Five short work rounds. Their position *and facing* come from one phase;
// no hidden tracking, wandering across doors, or new paths to cache per tick.
import {staffSight,tell} from './world.mjs';
import {soundLanding} from './garu-floors.mjs';
import {insideStrike,motionFor} from './player-swing.mjs';

export const staffPosts=Object.freeze([
 // Both ends of each lane are clear even with all furniture still intact.
 {name:'給仕係',room:'東のサロン',x:38.08,z:19.32,dx:3.56,dz:0,upper:false,period:15,phase:.22,
  call:'給仕係「旦那さま！ サロンに泥棒です！」'},
 {name:'図書係',room:'西館・大書庫',x:-8.35,z:4.15,dx:-4.52,dz:0,upper:false,period:17,phase:.09,
  call:'図書係「大書庫に知らない人がいます！」'},
 {name:'庭師',room:'2階・冬庭',x:14.95,z:17.18,dx:0,dz:4.85,upper:true,period:18,phase:.33,
  call:'庭師「旦那さま、２階の冬庭に侵入者です！」'},
 {name:'茶室係',room:'西館・茶室',x:-15.90,z:-6.84,dx:4.53,dz:0,upper:false,period:16,phase:.12,
  call:'茶室係「旦那さま！ 茶室に泥棒が！」'},
 {name:'清掃係',room:'別棟・映写室',x:80.33,z:25.92,dx:0,dz:4.40,upper:false,period:19,phase:.16,
  call:'清掃係「大変です！ 映写室に誰かいます！」'}
].map(Object.freeze));
const turn=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
function place(q){
 const a=staffPosts[q.i],back=q.phase>=.5,t=q.phase*2-(back?1:0);
 // Walk for a few seconds, stop to work, visibly turn, then walk back.
 const u=Math.min(1,t/.65),k=back?1-u:u;
 q.x=a.x+k*a.dx;q.z=a.z+k*a.dz;
 q.yaw=Math.atan2(a.dx,-a.dz)+Math.PI*((back?1:0)+turn((t-.84)/.16));
 q.walk=u<1?Math.sin(10*Math.PI*u):0;
 return q;
}
function freshStaff(){
 return staffPosts.map((a,i)=>place({i,upper:a.upper,phase:a.phase,notice:0,cry:null,downAt:null}));
}
export const staffFor=s=>s.houseStaff??=freshStaff();

// Saving the phase instead of coordinates prevents loading helpers through
// walls. No animation, cue, projection, or reference to a previous run is kept.
export function packStaff(s){
 return staffFor(s).map(q=>[q.phase,q.notice,q.cry,q.downAt]);
}
export function restoreStaff(data,time){
 const rows=freshStaff();
 if(data===undefined)return rows;
 const check=ok=>{if(!ok)throw Error('Invalid staff checkpoint');};
 const date=t=>t===null||Number.isFinite(t)&&t>=0&&t<=time;
 // v0.25 kept three workers. New arrivals begin a fresh round on that save.
 check(Array.isArray(data)&&(data.length===3||data.length===rows.length));
 return rows.map((q,i)=>{
  if(i>=data.length)return q;
  const row=data[i];check(Array.isArray(row)&&row.length===4);
  const [phase,notice,cry,downAt]=row;
  check(Number.isFinite(phase)&&phase>=0&&phase<1);
  check(Number.isFinite(notice)&&notice>=0&&notice<=1);
  check(date(cry)&&date(downAt)&&(downAt===null||cry===null&&notice===0));
  return place(Object.assign(q,{phase,notice,cry,downAt}));
 });
}

const inPlay=s=>s.phase==='play'&&s.entered&&!s.p.hidden&&!s.p.transition&&!s.doorImpact;
function canQuiet(s,q,tap){
 if(!inPlay(s)||s.playerSwing&&!s.playerSwing.done||!q||!!s.p.upper!==q.upper||q.downAt!==null||q.cry!==null||q.notice>.001)return false;
 const p=s.p,dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);
 return d<=(tap?2.62:2.24)&&d>.08&&
  dx*Math.sin(q.yaw)-dz*Math.cos(q.yaw)<-.36*d&&
  dz*Math.cos(p.yaw)-dx*Math.sin(p.yaw)>(tap?.04:.41)*d&&staffSight(s,q,p);
}
export function staffActions(s,forTap=false){
 const items=[];
 if(inPlay(s))for(const q of staffFor(s))if(canQuiet(s,q,forTap))
  items.push({id:'staff',i:q.i,o:q,name:staffPosts[q.i].name+'に不意打ち'});
 return items;
}
function cue(s,q,id){
 s.staffVoice=q;
 s.sound.push(id);
}
export function quietStaff(s,c,forTap=false){
 if(c?.id!=='staff'||!Number.isInteger(c.i))return false;
 const q=staffFor(s)[c.i];
 if(q!==c.o||!canQuiet(s,q,forTap))return false;
 q.downAt=s.time;q.notice=0;
 cue(s,q,'staffQuiet');
 tell(s,staffPosts[q.i].name+'を静かに気絶させた。',1.75);
 return true;
}

export function staffInReach(s,q){
 return inPlay(s)&&q.downAt===null&&q.upper===!!s.p.upper&&staffSight(s,q,s.p);
}
export function staffSwing(s){
 if(!inPlay(s))return null;
 const p=s.p,{reach,arc}=motionFor(s.weapon?.id);
 let best=null,distance=Infinity;
 for(const q of staffFor(s)){
  if(!insideStrike(p,q,reach,arc,.14)||!staffInReach(s,q))continue;
  const d=Math.hypot(q.x-p.x,q.z-p.z);
  if(d<distance){distance=d;best={id:'staffHit',o:q,i:q.i,gear:s.weapon?.id};}
 }
 return best;
}
function investigateCall(s,q){
 // A cry is a single noise, never an instant chase or a live player target.
 // Preserve in-progress encounters, witnessed hides, and climbs.
 const n=s.n;
 if(s.visitors?.current||n.transition||n.state!=='patrol'&&n.state!=='inspect'||n.inspect!=null&&n.hold>0)return false;
 const at=soundLanding(n,q);
 const target={x:at.x,z:at.z,upper:!!n.upper,ring:true};
 Object.assign(n,{state:'inspect',clock:36,hold:0,inspect:null,clue:true,trail:null,lureTarget:null,target});
 return true;
}
function callsOut(s,q){
 q.cry=s.time;
 cue(s,q,'staffCry');
 if(!s.visitors?.current)tell(s,staffPosts[q.i].call,2.45);
 investigateCall(s,q);
}
// Direct attacks are deliberately distinct from a rear interaction: even
// before the worker spots the player, an impact makes noise at the worker.
export function hitStaff(s,q){
 if(!q||staffFor(s)[q.i]!==q||!staffInReach(s,q))return false;
 const heard=investigateCall(s,q);
 cue(s,q,'staffImpact');
 if(q.cry===null)cue(s,q,'staffCry');
 q.downAt=s.time;q.notice=0;q.cry=null;
 s.staffImpact={i:q.i,time:s.time};
 if(!s.visitors?.current)tell(s,staffPosts[q.i].name+'を倒した。'+(heard?' 物音でガルおじが来る！':''),2.15);
 return true;
}

export function tickStaff(s,dt){
 if(s.phase!=='play'||!(dt>0))return;
 const p=s.p,visible=inPlay(s);
 for(const q of staffFor(s)){
  if(q.downAt!==null)continue;
  const dx=p.x-q.x,dz=p.z-q.z,d2=dx*dx+dz*dz;
  const seen=visible&&!!p.upper===q.upper&&d2<6.65**2&&
   dx*Math.sin(q.yaw)-dz*Math.cos(q.yaw)>.63*Math.sqrt(d2)&&staffSight(s,q,p);
  const prior=q.notice;
  // A glimpse is recoverable. Stay in view and there is one sustained
  // alarm; another needs both a break in sight and a full cooldown.
  q.notice=seen?Math.min(1,prior+dt*(d2<6?1.56:1.13)):Math.max(0,prior-dt*2.08);
  if(q.cry===null){
   if(q.notice>=1)callsOut(s,q);
   else if(prior<.20&&q.notice>=.20&&s.time>=(q.nextHint??0)){
    q.nextHint=s.time+3;
    cue(s,q,'staffNotice');
   }
  }else if(q.notice===0&&s.time-q.cry>=9)q.cry=null;
  if(q.notice===0&&(q.cry===null||s.time-q.cry>1.70)){
   q.phase=(q.phase+dt/staffPosts[q.i].period)%1;
   place(q);
  }
 }
}
