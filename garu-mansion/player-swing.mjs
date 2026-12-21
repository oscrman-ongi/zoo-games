// First-person animation and hit arcs share the same attack clock.
import {bladeSpec} from './blades.mjs';
const motion = {
 fist:{ duration:.37, impact:.105, arc:52, reach:2.42 },
 katana:{ duration:.34, impact:.112, arc:73, reach:bladeSpec.katana.reach-.16 },
 longsword:{ duration:.53, impact:.179, arc:65, reach:bladeSpec.longsword.reach-.16 },
 saber:{ duration:.40, impact:.130, arc:78, reach:bladeSpec.saber.reach-.16 },
 club:{ duration:.42, impact:.143, arc:69, reach:3.15 },
 rope:{ duration:.39, impact:.129, arc:54, reach:2.63 },
 stun:{ duration:.39, impact:.117, arc:52, reach:3.08 },
 hunter:{ duration:.39, impact:.073, arc:0, reach:0 }
};
export const motionFor = id => motion[id] || motion.fist;
export const canSwing = s => s.phase==='play'&&!s.p.hidden&&!s.p.transition&&!s.doorImpact;
export function insideStrike(p,o,reach,arc,pad=0) {
 const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz);
 if(d>reach+pad)return false;
 if(d<.45)return true;
 const front=Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz;
 return front>=Math.max(0,d*Math.cos(arc*Math.PI/180)-pad);
}
// Horizontal positions are viewport-width percentages. Vertical positions use
// the shorter viewport dimension, so the arm travels towards the reticle in
// either orientation without gaining an exaggerated vertical arc in portrait.
const rest=[0,0,0,1];
const poses={
 fist:[rest,[5,2,20,.95],[-21,-30,-24,1.43],[-27,-24,-36,1.2],rest],
 katana:[rest,[7,-4,57,1.08],[-15,-23,-55,1.27],[-33,-17,-123,1.16],rest],
 longsword:[rest,[2,-15,17,1.14],[-18,-26,-24,1.28],[-25,-8,-71,1.20],rest],
 saber:[rest,[8,1,71,1.04],[-14,-25,-63,1.25],[-35,-27,-132,1.16],rest],
 club:[rest,[6,-6,45,1.10],[-16,-26,-56,1.45],[-31,-19,-107,1.22],rest],
 rope:[rest,[7,-5,32,1.06],[-23,-27,-47,1.43],[-30,-18,-70,1.19],rest],
 stun:[rest,[4,3,12,1],[-19,-31,-13,1.49],[-21,-25,-17,1.2],rest]
};
const ease=t=>t*t*(3-2*t);
// Brace, snap up, hang for two frames, dip past rest, settle. This animates
// the view only: the action already resolved once on the player's press.
const kick=[[0,...rest],[.026,-4.4,-3,-2,1.09],[.073,1.5,-2.4,28,1.34],
 [.117,2.1,-1.2,26,1.30],[.238,3.1,6.2,-9,1.07],[.32,-.7,-1,2,1.025],[.39,...rest]];
function kickPose(t,reduced){
 let j=1;while(j<kick.length-1&&t>kick[j][0])j++;
 const a=kick[j-1],b=kick[j],v=ease(Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))));
 const k=reduced?.12:1;
 return [k*(a[1]+(b[1]-a[1])*v),k*(a[2]+(b[2]-a[2])*v),k*(a[3]+(b[3]-a[3])*v),0,
  1+k*(a[4]-1+(b[4]-a[4])*v)];
}
export function swingPose(swing,reduced=false){
 if(!swing)return [0,0,0,0,1];
 if(swing.id==='hunter')return kickPose(swing.age,reduced);
 const {id,age,duration,impact}=swing,k=poses[id]||poses.fist;
 const frame=[0,impact*.49,impact,impact+(duration-impact)*.36,duration];
 const j=age<frame[1]?0:age<frame[2]?1:age<frame[3]?2:3;
 const t=ease(Math.max(0,Math.min(1,(age-frame[j])/(frame[j+1]-frame[j]))));
 const [x,y,rotation,scale]=k[j].map((a,i)=>a+(k[j+1][i]-a)*t);
 const trail=j===1?t*.72:j===2?.72*(1-t):0;
 return [x,y,rotation,trail,scale];
}
