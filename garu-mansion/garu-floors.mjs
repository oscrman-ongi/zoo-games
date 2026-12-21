import {galleryY,galleryStairs,stairRoute} from './balcony.mjs';

// x/z are always the owner's actual spot, never the destination of a transfer.
// Both actors are outside the encounter layer until they are on a landing.
export const sameFloor=({p,n})=>!p.transition&&!n.transition&&!!p.upper===!!n.upper;
export const garuHeight=n=>n.transition?n.y:n.upper?galleryY:0;

// A cross-floor sound is heard at the listener's end of a staircase.
// The source is a snapshot; it never becomes a live tracking pointer.
export function soundLanding(n,o){
 const end=n.upper?'top':'ground';
 if(o.transition)return galleryStairs[o.transition.index][end];
 if(!!n.upper===!!o.upper)return o;
 const from=o.upper?'top':'ground';
 let best=Infinity,landing;
 for(const stair of galleryStairs){
  const d=Math.hypot(stair[from].x-o.x,stair[from].z-o.z);
  if(d<best){best=d;landing=stair[end];}
 }
 return landing;
}

// The aperture beside the bed, lower skybridge and winter garden are real
// walkable surfaces. Keep this clockwise circuit clear of furniture.
export const galleryCircuit=[
 {x:43.42,z:14.22},{x:43.42,z:22.68},{x:41.86,z:27.93},
 {x:19.55,z:27.93},{x:19.55,z:14.16},galleryStairs[0].top
];
export function joinCircuit(n){
 let best=Infinity,index=0;
 for(const [i,o] of galleryCircuit.entries()){
  const d=(n.x-o.x)**2+(n.z-o.z)**2;
  if(d<best){index=i;best=d;}
 }
 return index;
}
export function stairPosition(q){
 const t=Math.min(1,q.time/q.total);
 const a=stairRoute(q.index,q.up?t:1-t);
 const start=galleryStairs[q.index][q.up?'ground':'top'];
 // The last step to the base can leave a few cm of residual error. Blend
 // them off on the approach apron, not with a warp at the landing.
 const w=Math.max(0,1-6*t);
 a.x+=(q.from.x-start.x)*w;
 a.z+=(q.from.z-start.z)*w;
 return a;
}
export function startClimb(n,index,following){
 const up=!n.upper,at=galleryStairs[index][up?'ground':'top'];
 if(n.transition||Math.hypot(n.x-at.x,n.z-at.z)>.14)return false;
 const from={x:n.x,z:n.z,y:garuHeight(n),yaw:n.yaw};
 Object.assign(n,{y:from.y,transition:{index,up,time:0,total:following?(index===2?2.1:2.4):3.4,from},
  melee:null,meleeFollow:0,braced:false,inspect:null,hold:0,target:null,trail:null});
 if(following)n.tour=null;
 return true;
}
export function advanceClimb(n,dt){
 const q=n.transition;
 q.time=Math.min(q.total,q.time+dt);
 const {x,y,z}=stairPosition(q);
 const dist=Math.hypot(x-n.x,y-n.y,z-n.z);
 if(dist>1e-6)n.yaw=Math.atan2(x-n.x,n.z-z);
 Object.assign(n,{x,y,z});
 if(q.time>=q.total){
  n.upper=q.up;n.y=q.up?galleryY:0;n.transition=null;
  n.landing=.65;n.braced=true;
  if(!n.upper)n.tour=null;
  // A witness knows the other landing, not the player's new position.
  if(n.state==='chase'){n.target=n.upper?{x,z,upper:true}:{x,z};n.hunt=3.5;}
 }
 return dist;
}
