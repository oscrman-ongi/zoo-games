// Footwork belongs to preparation, never to the defend or damage clock.
// A path is a short arc about a *snapshot* of the player. There is no
// camera lock and no continuation of a rush after the player sidesteps.
import {GARU_STOP,clearDuelStep,len} from './world.mjs';

const clamp=t=>Math.min(1,Math.max(0,t));
const ease=t=>{const x=clamp(t);return x*x*(3-2*x);};
const bell=t=>Math.sin(Math.PI*clamp(t))**2;
const begin=c=>c.stage==='bind'?.125:c.pattern==='slow'?.265:.185;
const phase=(c,t)=>clamp((t-begin(c))/Math.max(.15,c.duration-begin(c)-(c.stage==='bind'?.024:.09)));

// Sample the same route for collision, the animated body, and the short
// fading wake. The simulated floor is never raised by a jump.
function sample(a,t,short){
 const arc=a.kind==='flank'||a.kind==='switch';
 const vault=a.kind==='vault',feint=a.kind==='switch';
 const dash=short?.035:feint?.37:.30,span=short?.915:feint?.43:.38;
 const lunge=short?.44:vault?.39:.58,flight=short?.49:vault?.52:.31;
 const u=arc?(t-dash)/span:(t-lunge)/flight;
 const load=ease(t/(arc?dash:short?.42:.37))*(1-ease(u));
 const kick=bell(u),slip=feint?-.34*load:0;
 const yaw=a.yaw+a.turn*(ease(u)+slip);
 const bank=arc?Math.sign(a.turn)*(.44*kick-.21*load-.21*bell((t-dash-span+.1)/(1.1-dash-span))):
   Math.sign(a.turn)*(.32*kick-.12*load);
 const lift=(arc?.092:vault?.59:.12)*kick;
 const r=GARU_STOP+a.back*(arc?kick:load);
 return {x:a.x+Math.sin(yaw)*r,z:a.z-Math.cos(yaw)*r,yaw:yaw+Math.PI,
  lift,bank,arc,vault,load,kick,land:bell((t-(arc?.65:.79))/(arc?.35:.21))};
}
export function footPose(c,ago=0){
 const a=c?.footwork;
 if(!a||c.stage!=='windup'&&c.stage!=='bind')return null;
 return sample(a,phase(c,c.duration-c.left-ago),c.stage==='bind');
}

function plan(s){
 const {n,p,combat:c}=s,short=c.stage==='bind',second=c.volley===2,last=c.volley===3;
 // Ordinary pursuit owns approach and spacing. Never snap a distant or
 // cornered actor onto the ideal circle, even by a few centimetres.
 if(n.rageMotion||n.trail||s.doorImpact||Math.abs(len(p,n)-GARU_STOP)>.0001)return null;
 const yaw=Math.atan2(n.x-p.x,p.z-n.z);
 const off=Math.atan2(Math.sin(yaw-p.yaw),Math.cos(yaw-p.yaw));
 if(Math.abs(off)>.47||Math.abs(p.pitch)>.55)return null;
 const mirror=((c.round-1)>>1)&1;
 const side=Math.abs(off)>.13?-Math.sign(off):mirror?1:-1;
 const fast=short?second||!last&&c.round%2===0:c.pattern==='fast';
 const kind=fast?!short&&mirror&&Math.abs(off)<.13?'switch':'flank':
  last||!short&&(n.rage||mirror)?'vault':'spring';
 const target=short&&!fast?last?0:off:side*(n.rage?.39:fast?.36:.21);
 const turn=t=>Math.max(-.69,Math.min(.69,t-off));
 const distance=fast?short?.13:.22:short?.44:.65;
 const options=[
  [kind,turn(target),distance],
  [kind,turn(-target),distance],
  ['flank',turn(side*.265),.04],['flank',turn(-side*.265),.04],
  ['spring',0,.38]
 ];
 // Mirrored and compact variants fit a backed-up corner or a balcony.
 // If none fits, keep the original planted tell, not a truncated dash.
 for(const [kind,delta,back] of options){
  if(kind==='flank'&&Math.abs(delta)<.12)continue;
  const a={x:p.x,z:p.z,yaw,kind,turn:delta,back};
  let prior=n,free=true;
  for(let i=1;i<=10;i++){
   const q=sample(a,i/10,short);
   if(!clearDuelStep(s,prior,q)){free=false;break;}
   prior=q;
  }
  if(free)return a;
 }
 return null;
}

export function stepDuelFeet(s,dt){
 const {n,p,combat:c}=s;
 if(dt<=0)return;
 const age=c.duration-c.left,start=begin(c);
 if(!c.footwork&&age<start&&age+dt>=start)c.footwork=plan(s);
 const a=c.footwork;
 if(!a)return;
 const prev=footPose(c),next=footPose(c,-dt);
 // Sweep the actual step again, not just the planned waypoints. Player
 // movement, cover, a stale resume or any loss of clearance ends the step.
 if(len(n,prev)>.001||len(p,a)>.16||len(p,next)<GARU_STOP-.0001||
    len(n,next)>18*dt+.001||!clearDuelStep(s,n,next)){
  c.footwork=null;return;
 }
 if(prev.kick<=.01&&next.kick>.01)s.sound.push(next.arc?(a.turn<0?'stepLeft':'stepRight'):'stepIn');
 n.x=next.x;n.z=next.z;n.yaw=Math.atan2(p.x-n.x,n.z-p.z);n.braced=true;
}
