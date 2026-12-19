import {seaHeight,seaSmooth} from './sea-state.mjs';
const {sin,cos,PI}=Math;
const near=-34.8, x0=8*.18*sin(.3);
const far={x:-75,z:-256};
const berth={x:3.68,z:-19};
const openingPeriod=3.05,openingMiddle=1.32+.61;
const cap=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;

export function flareCorsairPose(age,duration=4.8){
 const t=cap(age/Math.max(1,duration)),distance=1-(1-t)**2.85,turn=seaSmooth(.25,1,t);
 if(t===1)return {x:x0,z:near,yaw:0};
 // A long diagonal from the fog, still easing down to the battle position
 // and never teleporting out of the second camera shot.
 return {x:mix(far.x,x0,distance)-8.1*sin(PI*t)**2,z:mix(far.z,near,distance),
  yaw:mix(-.89,0,turn)};
}
export function battleCorsairPose(state){
 const t=Math.max(0,state.phaseTime||0),market=Boolean(state.marketRaid);
 const berthX=market?berth.x:x0,berthZ=market?berth.z:near;
 // Turn more briskly between exposures, but ease the angular speed when
 // the bright broadside opens. This is a continuous time warp, not a lock
 // or a pose reset at each vulnerable interval.
 const w=2*PI/openingPeriod;
 const run=t-.24*(sin(w*(t-openingMiddle))-sin(-w*openingMiddle));
 const a=run*.635-.14;
 const drift=Number.isFinite(state.pirateX)?state.pirateX:x0/8;
 // Losing the main sail slows only the cross-current run. Keep the
 // existing swell, approach and broadside clock independent of it.
 const torn=state.pirateRaid?.sailAt;
 let cross=a,lateral=drift;
 if(torn!=null){
  const elapsed=Math.max(0,t-torn);
  const x=t-.57*(elapsed-.40*(1-Math.exp(-elapsed/.40)));
  cross=(x-.24*(sin(w*(x-openingMiddle))-sin(-w*openingMiddle)))*.635-.14;
  lateral=.61*sin(1.02*x)+.18*sin(2.17*x+.3);
 }
 const weave=15.0*sin(cross)+2.7*sin(2*cross+.32)+1.45*lateral;
 const surge=-32.6-10.9*cos(a+.43)+2.8*sin(2*a-1.1);
 const take=seaSmooth(.07,market?2.95:2.30,t);
 return {x:mix(berthX,weave,take),z:mix(berthZ,surge,take),
  yaw:take*(.43*cos(cross+.18)+.092*sin(2*cross))};
}
export function corsairAttitude(pose,time,storm){
 const {x,z,yaw}=pose,cs=cos(yaw),sn=sin(yaw),H=(X,Z)=>seaHeight(x+X,z+Z,time,storm);
 const y=(H(0,0)+.94)*.97;
 const along=(H(cs*3.9,-sn*3.9)-H(-cs*3.9,sn*3.9))/7.8;
 const across=(H(sn*2.34,cs*2.34)-H(-sn*2.34,-cs*2.34))/4.68;
 return {x,y,z,yaw,roll:cap(along+.019*sin(time*2.23),-.20,.20),pitch:cap(-across+.013*cos(time*1.79),-.16,.16)};
}
