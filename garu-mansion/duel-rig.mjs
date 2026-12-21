import {canDuel,isBlade} from './blades.mjs';
import {drawHeirloom} from './blade-art.mjs';
import {crossingPose,strikeTime} from './duel-rhythm.mjs';
import {footPose} from './duel-footwork.mjs';
// One local coordinate system for both fighters and the impact. The shoulders
// sample this track too; don't animate the club tip independently in screen CSS.
import {garuHeight,sameFloor} from './garu-floors.mjs';
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{const k=clamp(x);return k*k*(3-2*k);};
const mix=(x,y,t)=>x+(y-x)*t;
const blend=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t));
const delta=(a,b)=>a.map((x,i)=>x-b[i]);
const add=(a,v,k=1)=>a.map((x,i)=>x+k*v[i]);
const normal=a=>{const r=Math.hypot(...a)||1;return a.map(x=>x/r);};
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const at=(a,b,p,t0,t1)=>blend(a,b,ease((p-t0)/(t1-t0)));
const spin=yaw=>[[Math.cos(yaw),0,Math.sin(yaw)],[Math.sin(yaw),0,-Math.cos(yaw)]];
const point=(root,r,f,x,y,z)=>[root[0]+r[0]*x+f[0]*z,root[1]+y,root[2]+r[2]*x+f[2]*z];
// turn, lean, shoulder yaw/lift, foot advance, crouch, twist, club heading (side/up/forward).
const ready=[-.06,.06,.54,-.19,0,0,0,.32,.94,.24];
const brace=[.28,.13,1.18,-.45,.095,.045,-.05,-.62,.63,.62];
const lock=[.12,.16,.94,-.44,.15,.055,-.04,-.52,.39,.80];
const kicked=[-.49,-.13,.02,-1.24,-.16,.05,.17,.8,.77,-.3];
const recoil=[-.36,-.29,.17,-.56,-.18,.025,.15,.8,.49,.3];
const slash={
 fast:{wind:[-.54,-.09,.05,-.59,-.10,.055,.08,1,.14,-.28],
       pass:[.73,.27,1.71,-.20,.18,.09,-.12,-.95,-.35,.32]},
 slow:{wind:[-.23,-.18,.82,-1.33,-.075,0,.13,.09,.92,-.48],
       pass:[.19,.49,1.28,.31,.20,.12,-.04,-.28,-.66,.75]},
 return:{wind:[.64,-.03,1.93,-.50,-.04,.045,-.08,-1,.28,-.05],
       pass:[-.61,.26,.21,-.12,.14,.06,.11,.97,-.16,.28]},
 heavy:{wind:[-.80,-.12,.06,-1.1,-.13,.1,.21,.87,.73,-.27],
        pass:[.92,.44,1.73,.36,.22,.14,-.22,-.76,-.35,.67]}
};
function release(pattern,p){
 const arm=slash[pattern]||slash.fast;
 const peak=pattern==='slow'?.64:pattern==='return'?.44:.55;
 const through=pattern==='slow'?[.03,.19,1.17,-.71,.15,.03,.02,-.21,.44,1]:
     pattern==='return'?[.32,.19,1.5,-.43,.15,.05,-.06,-.55,.26,1]:
     [.06,.17,.94,-.42,.14,.04,.01,.37,.34,1];
 return p<=peak?at(arm.wind,through,p,.04,peak):at(through,lock,p,peak,1);
}
function sampled(c){
 const {stage,pattern,beat:b}=c,p=clamp(c.progress||0),arm=slash[pattern]||slash.fast;
 const t=b?.age??1;
 if(stage==='windup')return at(ready,arm.wind,p,0,.92);
 if(stage==='special')return p<.68?at(ready,arm.wind,p,0,.61):release('heavy',(p-.68)/.32);
 if(stage==='bind'){
  if(b?.kind==='parry'||b?.kind==='perfect'){
   if(t<.062)return at(release(b.pattern,b.from),lock,t,0,.062);
   return t<.21?at(lock,kicked,t,.10,.21):at(kicked,arm.wind,p,.52,1);
  }
  const from=at(ready,(slash[b?.pattern]||slash.fast).wind,b?.from||0,0,.92);
  return t<.118?at(from,brace,t,0,.062):at(brace,arm.wind,p,.30,.9);
 }
 if(stage==='parry')return release(pattern,p);
 if(stage==='opening'&&c.opening!=='evade'){
  if(t<.065)return at(release(pattern,b?.from??1),lock,t,0,.065);
  if(t<.27)return at(lock,kicked,t,.11,.27);
  return at(kicked,ready,t,.27,1.07);
 }
 if(b?.kind==='counter'||b?.kind==='guardBreak'){
  const origin=b.opening==='evade'?arm.pass:kicked;
  if(t<.155)return at(origin,brace,t,0,strikeTime(b)||.13);
  return t<.27?at(brace,recoil,t,.155,.27):at(recoil,ready,t,.27,.53);
 }
 if(stage==='opening'||stage==='recover'){
  if(b?.kind==='miss')return ready;
  return t<.18?at(lock,arm.pass,t,0,.18):at(arm.pass,ready,p,.31,1);
 }
 return ready;
}
export function duelPose(c,reduced=false){
 if(!c||(!c.engaged&&c.stage!=='special'&&!(c.beat?.kind==='guardBreak'&&c.beat.age<.45)))return null;
 const [turn,lean,ay,az,step,dip,roll,...direction]=sampled(c);
 const pose={turn,lean,ay,az,step,dip,roll,direction:normal(direction)};
 const f=footPose(c);
 if(f){
  // Keep the club in the bare hand as the silhouette coils, leans into
  // the lateral travel, or tucks a knee for a plunging return.
  const k=reduced?.21:1;
  pose.lift=k*f.lift;
  pose.stride=k*((f.arc?.67:.91)*f.kick-.38*f.load);
  pose.roll-=k*f.bank;
  pose.turn+=k*(f.bank*.46-(f.vault?.44:0)*f.kick);
  pose.lean+=k*((f.arc?.19:f.vault?.36:.53)*f.kick-.13*f.load);
  pose.step+=k*(.13*f.kick-.08*f.load);
  pose.dip+=k*(.096*f.load+.095*f.land+(f.arc?.065:0)*f.kick);
  pose.ay-=k*(.37*f.kick+.15*f.load);
  pose.az-=k*((f.vault?.71:.31)*f.kick-.16*f.load);
  pose.direction=normal(blend(pose.direction,f.vault?[.66,.13,-.78]:[.83,.28,-.56],k*.77*f.kick));
 }
 return pose;
}
export function usesDuelHand(s){
 const {p,n,combat:c}=s;
 return canDuel(s.weapon?.id)&&!s.playerSwing?.free&&!p.hidden&&sameFloor(s)&&
   ((n.state==='chase'&&c.engaged)||(n.state==='stun'&&c.beat?.kind==='guardBreak'&&c.beat.age<.43));
}
// The opposing handles are animated independently until their last few cm.
// During a clash they both solve to the same point, even if the view turns.
export function duelRig(s,grip){
 const {p,n,combat:c}=s,pose=duelPose(c,s.reduceMotion),b=c.beat,t=b?.age??10;
 const [side,fwd]=spin(n.yaw),[right,look]=spin(p.yaw);
 const d=Math.hypot(p.x-n.x,p.z-n.z);
 const y=garuHeight(n),hero=[p.x,y+1.66+Math.sin(s.step||0)*.024,p.z],center=[n.x,y,n.z];
 const stroke=crossingPose(b);
 const focus=point(center,side,fwd,stroke?.x??.035,1.43+(stroke?.y??0),Math.min(1.46,d*.54));
 const rebound=b?.kind==='parry'||b?.kind==='perfect',bind=b?.kind==='bind';
 const counter=b?.kind==='counter'||b?.kind==='guardBreak';
 const contact=stroke?.lock??0;
 const wrist=grip||point(center,side,fwd,.61,1.02,.32);
 const melee=n.melee?.progress||0,follow=clamp((n.meleeFollow||0)/.18);
 const base=pose?.direction||normal([.45,1-.64*follow,.06-.75*melee+.92*follow]);
 let edge=point(wrist,side,fwd,...base.map(x=>x*(n.rage?1.26:1.13)));
 edge=blend(edge,add(wrist,delta(focus,wrist),1.24),contact);
 const hand=[.264,-.235,.50],tip=[.24,.18,1.36];
 let a=hand,v=tip;
 const held=c.stage==='parry'&&!c.mistimed?ease(c.progress/.58):0;
 if(held){a=blend(a,[.21,-.19,.56],held);v=blend(v,[.11,.27,1.36],held);}
 // Give a right-hand flank room in the frame instead of letting the
 // player's foreground sleeve cover Garu's face. Never steer the camera.
 const clear=pose?ease((((n.x-p.x)*right[0]+(n.z-p.z)*right[2])/Math.max(.1,d)-.06)/.26):0;
 if(clear){a=blend(a,[.331,-.29,.50],clear);v=blend(v,[.83,.13,1.36],clear);}
 if(rebound||bind){
  const recoil=ease((t-.11)/.14)*(1-ease((t-.25)/(bind?.16:.31)));
  a=blend(a,bind?[.27,-.29,.69]:[.095,-.26,.68],contact);
  v=blend(v,bind?[-.27,.12,1.46]:[.38,.27,1.42],contact);
  a=blend(a,bind?[.35,-.18,.55]:[.32,-.18,.58],recoil);
  v=blend(v,bind?[.98,.32,1.08]:[.62,.34,1.12],recoil);
 }else if(counter){
  const arc=ease(t/(strikeTime(b)||.132)),pass=ease((t-.155)/.122),rest=ease((t-.277)/.168);
  a=blend(blend(blend([.32,-.18,.58],[.18,-.25,.77],arc),[-.14,-.24,.65],pass),hand,rest);
  v=blend(blend(blend([.62,.34,1.12],[.025,-.23,1.62],arc),[-.89,-.25,.96],pass),tip,rest);
 }else if(b?.kind==='early'||b?.kind==='hit'){
  const recoil=Math.sin(Math.PI*clamp(t/.38));
  a=blend(a,[.32,-.34,.51],recoil);v=blend(v,[.76,-.18,1.12],recoil);
 }
 const camPoint=v=>{
  const [x,y,z]=v,co=Math.cos(p.pitch||0),si=Math.sin(p.pitch||0);
  return point(hero,right,look,x,y*co+z*si,z*co-y*si);
 };
 const handle=camPoint(a);
 let head=camPoint(v);
 head=blend(head,add(handle,delta(focus,handle),1.39),contact);
 const body=point(center,side,fwd,-.09,1.03,.42);
 if(counter&&!stroke)head=blend(head,body,ease(t/.132)*(1-ease((t-.132)/.112)));
 const sleeve=camPoint([.31,-.41,.27]);
 return {wrist,edge,handle,head,sleeve,focus:counter&&!stroke?body:focus,contact,side,right,look};
}
function strip(m,a,b,axis,width,col,mat=6){
 const v=normal(delta(b,a)),w=normal(cross(v,axis));
 const u=normal(cross(w,v)),q=add(a,u,width),r=add(b,u,width);
 m.quad(q,r,add(r,w,width*.63),add(q,w,width*.63),u,col,mat);
}
// Faceted iron with a dark sole, heel, bright inset and ferrule. The head's
// profile follows the shaft through the swing rather than a world-aligned box.
function drawIron(m,a,b,side,player=false){
 const axis=normal(delta(b,a)),u=normal(cross(axis,side)),v=normal(cross(u,axis));
 const size=player?.90:1;
 const at=(x,y,z)=>add(add(add(b,v,x*size),axis,y*size),u,z*size);
 const radius=player?.020:.024;
 m.rod(a,b,radius,0x869fb0,6);
 strip(m,a,b,side,radius,0xf0faff,1);
 m.rod(at(0,-.103,0),at(0,-.047,0),radius*1.32,0x1d2631);
 m.rod(at(0,-.05,0),at(0,-.035,0),radius*1.50,0xf3ba50,6);
 const section=(z,k)=>[[-.028,-.014],[.12,-.025],[.18,-.006],[.195,.064],[.17,.086],[.025,.05],[-.029,.02]].map(([x,y])=>at(x*k,y*k,z));
 const rear=section(-.038,.90),rim=section(0,1),front=section(.036,.92);
 for(let i=0;i<rim.length;i++){
  const j=(i+1)%rim.length;
  m.quad(rear[i],rear[j],rim[j],rim[i],normal(delta(rim[i],b)),0x37475d,6);
  m.quad(front[i],front[j],rim[j],rim[i],normal(delta(rim[i],b)),i<3?0x8495ac:0xfff8de,6);
  if(i>0&&i<rim.length-1){
   m.tri(rear[0],rear[i],rear[j],u.map(x=>-x),0x50617a,6);
   m.tri(front[0],front[i],front[j],u,0xc3d8e4,6);
  }
 }
 for(let j=0;j<3;j++)m.rod(at(.042,.00+j*.015,.037),at(.146,.00+j*.015,.037),.0036,0x31415c);
}
function drawBlade(m,a,b,side,special){
 const axis=normal(delta(b,a)),u=normal(cross(axis,side)),v=normal(cross(u,axis));
 const pt=(f,w,h)=>add(add(blend(a,b,f),v,w+.086*f*(1-f)),u,h);
 m.rod(pt(-.15,0,0),pt(.15,0,0),.039,0x462844);
 m.rod(pt(.145,-.145,0),pt(.145,.145,0),.035,0xd7a05a,6);
 for(let i=0;i<5;i++){
  const p=.16+.168*i,q=p+.168;
  for(const sign of [-1,1]){
   const color=sign<0?0x7393b2:special?0xff966a:0xd1e5ef;
   m.quad(pt(p,-.043,0),pt(q,-.043,0),pt(q,.008,.025*sign),pt(p,.008,.025*sign),u.map(x=>x*sign),color,6);
   m.quad(pt(p,.008,.025*sign),pt(q,.008,.025*sign),pt(q,.054*(i===4?.03:1),0),pt(p,.054,0),u.map(x=>x*sign),0xfff8e2,1);
  }
 }
}
function drawGlove(m,r,blade=false){
 const {sleeve,handle:a,head:b,right,look}=r;
 const axis=normal(delta(b,a)),grip=f=>add(a,axis,f);
 m.rod(sleeve,a,.086,0x1c2e43,0);
 m.rod(blend(sleeve,a,.64),blend(sleeve,a,.72),.092,0xa6814e,6);
 m.rod(blend(sleeve,a,.72),blend(sleeve,a,.83),.09,0x142237,0);
 if(!blade){
  m.rod(grip(-.15),grip(.21),.032,0x1a2431,0);
  m.rod(grip(.19),grip(.21),.035,0xeebc69,6);
 }
 m.rod(grip(-.09),grip(.072),.071,0x33465f,0);
 for(let i=0;i<4;i++){
  const u=add(grip(-.065+i*.04),look,-.037);
  m.rod(add(u,right,-.053),add(u,right,.025),.025,i===3?0x536780:0x384c66,0);
 }
 m.rod(add(grip(-.03),right,.055),add(add(grip(.052),look,-.06),right,-.008),.032,0x223449);
}
export function drawDuelRig(m,s,grip,t){
 const {combat:c,n}=s,hero=usesDuelHand(s);
 const visible=n.state==='stun'?hero&&c.beat.age<.18:
     n.state!=='away'&&n.state!=='defeated'&&(n.rage||n.state==='chase'&&canDuel(s.weapon?.id));
 if(!visible&&!hero)return;
 const r=duelRig(s,grip);
 if(hero){
  const blade=isBlade(s.weapon.id);
  if(blade)drawHeirloom(m,s.weapon.id,r.handle,r.head,r.right);
  else drawIron(m,r.handle,r.head,r.right,true);
  drawGlove(m,r,blade);
 }
 if(visible){
  if(n.rage)drawBlade(m,r.wrist,r.edge,r.side,c.stage==='special');
  else drawIron(m,r.wrist,r.edge,r.side);
  if(c.stage==='special'){
   const radius=3.05,col=c.progress>.68?0xff5b4b:0xf1a960;
   for(let i=0;i<32;i++){
    const a=i*Math.PI/16+t*.14,b=a+Math.PI/25;
    const y=garuHeight(n)+.041;
    m.rod([n.x+Math.cos(a)*radius,y,n.z+Math.sin(a)*radius],[n.x+Math.cos(b)*radius,y,n.z+Math.sin(b)*radius],.032,col,1);
   }
  }
 }
 return r;
}
