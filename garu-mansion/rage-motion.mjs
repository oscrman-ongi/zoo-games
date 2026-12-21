// Chase-only motion. The dash and flip are movement; only the marked dive
// has one contact. Floor ownership, body radius and camera stay unchanged.
import {garuHeight,sameFloor} from './garu-floors.mjs';

const clamp=t=>Math.max(0,Math.min(1,t)),tau=2*Math.PI;
const rest=.28,pivot=.96,cutAt=.80,lane=.87;
const advance=(a,k)=>a.kind==='slash'?1-(1-clamp(k/.78))**2:k;
function freeToMove(s){
 const {n,p,combat:c}=s;
 return s.phase==='play'&&n.rage&&n.state==='chase'&&sameFloor(s)&&!p.hidden&&
  !n.trail&&!n.landing&&!n.melee&&!n.meleeFollow&&!c?.engaged&&(!c?.stage||c.stage==='idle');
}

function plan(s,clear,gap,tell){
 const {p,n}=s,dx=p.x-n.x,dz=p.z-n.z,d=Math.hypot(dx,dz);
 // Don't spring an unseen rush from behind. The player must have a
 // chance to see the tell, but turning away won't cancel a committed arc.
 const facing=(dz*Math.cos(p.yaw)-dx*Math.sin(p.yaw))/Math.max(.01,d);
 if(d<gap+1.55||facing<.30||!clear(s,n,p,0))return;
 // The red lane must be in view, with a walkable sidestep out of it.
 // In a corridor without room to dodge, fall back to a harmless move.
 if(d<=(n.nextRush==='slash'?9:7.3)&&(!n.nextRush||n.nextRush==='slash')&&
    facing>.76&&Math.abs(p.pitch)<.53&&clear(s,n,p,.46)&&
    [-1.22,1.22].some(k=>clear(s,p,{x:p.x-dz*k/d,z:p.z+dx*k/d},.28))){
  const fraction=1-gap/d;
  n.rageMotion={kind:'slash',x:n.x,z:n.z,dx:dx*fraction,dz:dz*fraction,
   side:n.rushSide||1,yaw:Math.atan2(dx,-dz),age:0,stop:1,distance:d,
   wind:.62,flight:.76};
  n.nextRush='dash';n.rushSide=-n.rageMotion.side;n.rushAt=s.time+6;
  s.sound.push('dangerCue');
  tell(s,'空中斬り！ 赤い帯から横に逃げろ！',1.25);
  return;
 }
 if(d<gap+2.15)return;
 const dash=n.nextRush==='dash'||n.nextRush!=='flip'&&d>9.6;
 const run=Math.min(d-gap,dash?8.7:6.1),sign=n.rushSide||1;
 for(const offset of dash?[0]:[2*sign,-2*sign,sign,-sign,0]){
  const x=(dx*run-dz*offset)/d,z=(dz*run+dx*offset)/d;
  if(!clear(s,n,{x:n.x+x,z:n.z+z},dash?.36:.56))continue;
  n.rageMotion={kind:dash?'dash':'flip',x:n.x,z:n.z,dx:x,dz:z,
   side:Math.sign(offset)||sign,yaw:Math.atan2(dx,-dz),age:0,stop:1,
   wind:dash?.42:.26,flight:dash?Math.max(.21,run/18):.67};
  n.nextRush=dash?'flip':'slash';
  if(!dash)n.rushSide=-n.rageMotion.side;
  n.rushAt=s.time+(dash?5.35:4.60);
  s.sound.push(dash?'dangerCue':'rageSearch');
  return;
 }
 // Don't retry several whole-lane sweeps every frame in a narrow doorway.
 n.rushAt=s.time+.26;
}

// Test the entire step against the camera's personal space, even on a
// slow frame. Never home in after the wind-up or resume a blocked rush.
function passesPlayer(p,a,b,gap){
 const x=b.x-a.x,z=b.z-a.z;
 const k=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1));
 return Math.hypot(a.x+k*x-p.x,a.z+k*z-p.z)<gap-1e-6;
}
export function stepRageMotion(s,dt,seen,clear,duelRange,damage,tell){
 const n=s.n;
 if(!freeToMove(s)){
  n.rageMotion=null;
  return false;
 }
 const gap=duelRange+.15;
 if(!n.rageMotion&&seen&&dt>0&&s.time>=(n.rushAt||0))plan(s,clear,gap,tell);
 const a=n.rageMotion;
 if(!a)return false;
 const previous=a.age-a.wind;
 const t=(a.age+=dt)-a.wind;
 const slash=a.kind==='slash';
 n.braced=true;n.yaw=a.yaw;
 if(t>=0&&previous<0)s.sound.push('swing');
 if(t>0&&previous<a.flight&&a.stop===1){
  const k=advance(a,clamp(t/a.flight)),b={x:a.x+a.dx*k,z:a.z+a.dz*k};
  if(passesPlayer(s.p,n,b,gap)||!clear(s,n,b,.30))a.stop=advance(a,clamp(previous/a.flight));
  else{n.x=b.x;n.z=b.z;}
 }
 if(slash){
  const contact=cutAt*a.flight;
  if(previous<contact-.08&&t>=contact-.08)s.sound.push('katanaSwing');
  // Sample the committed line only once. No tracking the dodge, no hit
  // from a previous floor, unbroken divider or a lingering visual trail.
  if(previous<contact&&t>=contact){
   const dx=s.p.x-n.x,dz=s.p.z-n.z,rx=Math.cos(a.yaw),rz=Math.sin(a.yaw);
   const hit=dx*rz-dz*rx>0&&Math.abs(rx*dx+rz*dz)<=lane&&
    Math.hypot(dx,dz)<=gap+.31&&clear(s,n,s.p,0);
   if(hit&&s.p.cool<=0){
    damage(s);
    if(s.phase==='play')tell(s,'空中斬りを受けた！',1.3);
   }else if(!hit)tell(s,'空中斬りをかわした！',.95);
  }
 }
 if(t>=a.flight&&previous<a.flight)s.sound.push('flueLand');
 if(t>=a.flight+(slash?.50:rest)){n.rageMotion=null;return false;}
 return true;
}

// Sample the very same clock and path at an earlier instant. Only three
// echoes are drawn, regardless of display refresh rate or time in pursuit.
export function ragePose(a,age=a.age,reduced=false){
 const t=age-a.wind,k=clamp(t/a.flight),d=Math.min(advance(a,k),a.stop);
 const slash=a.kind==='slash',air=a.kind!=='dash',rise=4*k*(1-k);
 const coil=t<0?Math.min(clamp(age/a.wind)*1.35,-t/.06):t<a.flight?0:Math.sin(Math.PI*clamp((t-a.flight)/rest));
 // Spring a little higher on takeoff so the outstretched hand clears
 // the floor before the first half-turn. Ease down below the ceiling.
 const spring=slash&&!reduced?.30*Math.sin(Math.PI*clamp(k/.57))**2:0;
 return {x:a.x+a.dx*d,z:a.z+a.dz*d,
  roll:air&&!reduced?-a.side*tau*(slash?clamp(k/.93):k):0, lift:air?rise*(reduced?.20:.84)+spring:0,
  tilt:slash&&!reduced?.67*a.side:0,
  scale:1-coil*(reduced?.04:.16),lean:air||reduced?0:.22*rise};
}

// Borrow only the shoulder and hand animation. This is not a duel state
// and can trigger neither a player-hand model nor a second contact.
export function rageSwing(s){
 const a=s.n.rageMotion;
 if(a?.kind!=='slash'||!freeToMove(s))return null;
 const k=(a.age-a.wind)/a.flight,cut=k>=.60,land=k>=.96;
 const stage=land?'recover':cut?'parry':'windup';
 const progress=clamp(land?(k-.96)*1.68:cut?(k-.60)/.36:a.age/a.wind);
 return {p:s.p,n:s.n,combat:{engaged:true,pattern:'heavy',stage,progress,
  beat:land?{age:(k-.96)*a.flight}:null}};
}

// Transform exactly the owner's opaque vertices and his attached rig.
// Work in place in the renderer's existing interleaved staging store. No
// clone of the 3D character, no per-vertex allocations or extra draw call.
function turnBody(v,start,n,pose,guard){
 const rx=Math.cos(n.yaw),rz=Math.sin(n.yaw),c=Math.cos(pose.roll),u=Math.sin(pose.roll);
 const co=Math.cos(pose.tilt),si=Math.sin(pose.tilt);
 const floor=garuHeight(n),base=floor+pivot,top=floor+pivot*pose.scale+pose.lift;
 const data=v.data;let lowest=floor;
 function transform(a,i,normal){
  const x=a[i]-(normal?0:n.x),y=a[i+1]-(normal?0:base),z=a[i+2]-(normal?0:n.z);
  const side=rx*x+rz*z,depth=rz*x-rx*z;
  const h=normal?(y-pose.lean*depth)/pose.scale:y*pose.scale;
  // Rotate about an oblique axis for the dive, not the old flat cartwheel.
  const q=co*side-si*depth,b=si*side+co*depth,roll=c*q-u*h;
  const r=co*roll+si*b,f=co*b-si*roll+(normal?0:pose.lean*(y+pivot));
  a[i]=(normal?0:n.x)+rx*r+rz*f;
  a[i+1]=(normal?0:top)+u*q+c*h;
  a[i+2]=(normal?0:n.z)+rz*r-rx*f;
 }
 for(let i=start;i<v.length;i+=11){
  transform(data,i,false);transform(data,i+3,true);
  if(data[i+1]<lowest)lowest=data[i+1];
 }
 // The feet are planted on the deck before the roll is applied. Re-seat
 // the entire pose together during the last few centimetres of recovery.
 if(lowest<floor)for(let i=start+1;i<v.length;i+=11)data[i]+=floor-lowest;
 if(guard){
  const hand=[guard.x,guard.y,guard.z];transform(hand,0,false);
  hand[1]+=floor-lowest;
  [guard.x,guard.y,guard.z]=hand;
 }
}

// Convex cut-outs of the long ears, round head, glove and split stance.
// The orange/gold outline remains legible against pale plaster and dark oak.
const outline=[
 [-.43,1.18,-.34,1.51,-.15,1.61,.17,1.61,.37,1.44,.43,1.17,.28,.93,0,.84,-.30,.95],
 [-.32,1.46,-.68,1.85,-.64,1.96,-.52,1.94,-.16,1.56],
 [.15,1.55,.47,1.94,.61,1.96,.65,1.86,.31,1.44],
 [-.32,.29,-.33,.65,-.22,.91,.23,.91,.35,.63,.32,.29,0,.19],
 [-.26,.77,-.59,.71,-.72,.81,-.73,1.01,-.56,1.12,-.24,.93],
 [.25,.72,.64,.77,.69,.95,.25,.94],
 [-.16,.43,-.46,.32,-.55,.04,-.14,.03,0,.25],
 [.12,.44,.39,.35,.52,.04,.13,.03,0,.28]
];
const eyes=[[-.28,1.36,-.10,1.31,-.13,1.22,-.24,1.24],[.10,1.31,.28,1.36,.24,1.24,.13,1.22]];
export function drawGaruEcho(m,a,floor,p,i,fade){
 const rx=Math.cos(a.yaw),rz=Math.sin(a.yaw),c=Math.cos(p.roll),u=Math.sin(p.roll);
 const normal=[rz,0,-rx],alpha=(.61-i*.105)*fade;
 const ink=[1,.51-i*.15,.065,alpha],shine=[1,.95,.60,alpha*1.6];
 // Refract the older echoes slightly to either side. Looking straight
 // down his path would otherwise hide every copy behind his silhouette.
 const drift=a.kind==='dash'?(i===2?-1:1)*(.35+.34*i):0;
 const co=Math.cos(p.tilt),si=Math.sin(p.tilt);
 const point=(x,y)=>{
  const spin=c*co*x-u*(y-pivot),r=co*spin+si*si*x+drift,t=si*(co*x-spin)+p.lean*y;
  return [p.x+rx*r+rz*t,floor+p.lift+pivot+u*co*x+c*(y-pivot),p.z+rz*r-rx*t];
 };
 function fill(shape,col){
  const v=point(shape[0],shape[1]);let w=point(shape[2],shape[3]);
  for(let j=4;j<shape.length;j+=2){
   const q=point(shape[j],shape[j+1]);
   m.tri(v,w,q,normal,col,1);w=q;
  }
 }
 for(const poly of outline)fill(poly,ink);
 for(const poly of eyes)fill(poly,shine);
 if(drift){
  const k=Math.sign(drift);
  m.tri(point(-.43*k,1.33),point(.34*k,1.26),point(.89*k,1.4),normal,shine,1);
 }
}

function markers(m,a,y,reduced){
 const length=Math.hypot(a.dx,a.dz),x=a.dx/length,z=a.dz/length;
 const at=(f,r)=>[a.x+x*f-z*r,y+.057,a.z+z*f+x*r];
 const k=reduced?1:clamp(a.age/a.wind);
 const color=a.kind==='dash'?[1,.23,.04,.74]:[1,.67,.13,.77];
 for(let j=0;j<3;j++){
  const d=.55+j*Math.min(.75,length*.21)+.24*k;
  for(const s of [-1,1])m.quad(at(d,.37*s),at(d+.28,0),at(d+.42,0),at(d+.14,.37*s),[0,1,0],color,1);
 }
}

function warningLane(m,a,floor,reduced){
 const x=Math.sin(a.yaw),z=-Math.cos(a.yaw),y=floor+.056;
 const point=(f,r)=>[a.x+x*f-z*r,y,a.z+z*f+x*r];
 const up=[0,1,0],red=[1,.035,.04,.80],gold=[1,.76,.32,.88];
 const strip=(l,r,col)=>m.quad(point(.32,l),point(.32,r),point(a.distance,r),point(a.distance,l),up,col,1);
 strip(-lane,lane,[.93,.02,.02,.25]);
 for(const k of [-1,1])strip(k*(lane-.069),k*lane,red);
 for(let j=0;j<3;j++){
  const d=.67+j*(a.distance-.82)/3+(reduced?0:.35*clamp(a.age/a.wind));
  for(const k of [-1,1])m.quad(point(d,.65*k),point(d+.34,0),point(d+.46,0),point(d+.12,.65*k),up,gold,1);
 }
}

// A tapered gold edge and orange wake cross the lane at the same instant
// as the contact. The effect is world geometry, never a full-screen flash.
function diagonalCut(m,n,a,floor,k,reduced){
 if(k<.60||k>1.17)return;
 const end=reduced?1:clamp((k-.60)/.35),start=reduced?0:clamp((k-.84)/.33);
 const glow=clamp((1.17-k)/.23)*(reduced?.55:1);
 const x=Math.cos(a.yaw),z=Math.sin(a.yaw),normal=[z,0,-x];
 const point=(t,w)=>{
  const f=1.06+.96*Math.sin(Math.PI*t);
  const r=a.side*((t-.5)*2.36+w*.62),h=2.56-1.94*t+w;
  return [n.x+x*r+z*f,floor+h,n.z+z*r-x*f];
 };
 const hot=[1,.95,.69,.96*glow],fire=[1,.19,.025,.71*glow];
 let last;
 for(let i=0;i<=8;i++){
  const t=start+(end-start)*i/8,w=Math.sin(Math.PI*i/8);
  const row=[point(t,-.14*w),point(t,0),point(t,.041*w)];
  if(last)for(let j=0;j<2;j++)m.quad(last[j],last[j+1],row[j+1],row[j],normal,j?hot:fire,1);
  last=row;
 }
}

export function drawRageMotion(m,s,start,guard){
 const n=s.n,a=n.rageMotion;
 if(!a||!freeToMove(s))return;
 const floor=garuHeight(n),elapsed=a.age-a.wind;
 turnBody(m.a,start,n,ragePose(a,a.age,s.reduceMotion),guard);
 const slash=a.kind==='slash';
 if(slash){
  const k=elapsed/a.flight;
  if(k<cutAt)warningLane(m,a,floor,s.reduceMotion);
  diagonalCut(m,n,a,floor,k,s.reduceMotion);
 }else if(elapsed<0){markers(m,a,floor,s.reduceMotion);return;}
 if(s.reduceMotion)return;
 const fade=clamp(1-(elapsed-a.flight)/.23);
 for(let i=slash?2:3;i>=1;i--){
  const age=a.age-i*(a.kind==='dash'?.054:.075);
  if(age<a.wind||age>=a.wind+a.flight||fade<.04)continue;
  drawGaruEcho(m,a,floor,ragePose(a,age),i,fade);
 }
}
