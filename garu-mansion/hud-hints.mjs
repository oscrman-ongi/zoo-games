import {canEscape,hasReturned,T} from './world.mjs';
import {targetBounds} from './touch-controls.mjs';
import {garuHeight} from './garu-floors.mjs';

// Suppress immediate U-turn prompts. The physical shutter stays closed
// until the private-room console is used, even on a pre-broken entry.
export function quietActionHints(s,world,pickup,attack){
 const arriving=world?.id==='route'&&!world.inward;
 const suppress=arriving&&(!hasReturned(s)||s.unlocked&&!canEscape(s)||(s.enteredAt!=null&&s.time-s.enteredAt<3));
 return {c:suppress?null:world, p:pickup||(attack?.id==='bonk'?attack:null)};
}

// Prompts are deliberately stricter than the touch hit zones. A target can
// still be collected by tapping its model before the automatic hint appears.
const HALF_FOV=Math.tan(.51);
const reach={loot:1.95,cache:2.05,pickup:2.08,key:1.8,roomKey:2.94,roomDoor:2.45,hide:1.85,route:2.85,unlock:2.25,stairs:2.38,stun:2.15,staff:2.24,visitor:2.38,bonk:2.72,lure:2.15};

function projection(cam,width,height){
 const cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 const lens=.5/HALF_FOV, stretch=lens*height/width;
 return (x,y,z)=>{
  const dx=x-cam.x,dy=y-cam.y,dz=z-cam.z,forward=sy*dx-cy*dz;
  const depth=cp*forward+sp*dy;
  if(depth<.14)return null;
  return [.5+stretch*(cy*dx+sy*dz)/depth,.5-lens*(cp*dy-sp*forward)/depth];
 };
}
export function garuOnScreen(n,cam,width,height){
 if(!(width>0&&height>0)||!n)return false;
 const project=projection(cam,width,height);
 return [1.22,1.68,2.09].some(y=>{
  const uv=project(n.x,y+garuHeight(n),n.z);
  return !!uv&&uv[0]>=.025&&uv[0]<=.975&&uv[1]>=.035&&uv[1]<=.965;
 });
}
export function focusedActionHint(s,candidates,cam,width,height){
 if(!(width>0&&height>0))return null;
 const project=projection(cam,width,height);
 let result=null,score=Infinity;
 for(const a of candidates){
  if(!a?.o||!reach[a.id])continue;
  if(a.id==='route'&&!quietActionHints(s,a,null,null).c)continue;
  const boxes=a.id==='bonk'?[[[a.o.x,garuHeight(a.o)+1.24,a.o.z],[a.o.x,garuHeight(a.o)+1.78,a.o.z]]]:targetBounds(a,s.p.upper,T);
  for(const [lo,hi] of boxes){
   const [x,y,z]=lo.map((v,i)=>(v+hi[i])/2);
   const d=Math.hypot(x-cam.x,z-cam.z);
   if(d>reach[a.id])continue;
   const uv=project(x,y,z);
   if(!uv||uv[0]<.12||uv[0]>.88||uv[1]<.10||uv[1]>.91)continue;
   const priority=Math.hypot((uv[0]-.5)*1.7,(uv[1]-.5)*1.9)+d*.085;
   if(priority<score){result=a;score=priority;}
  }
 }
 return result;
}
