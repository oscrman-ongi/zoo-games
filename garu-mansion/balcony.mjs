import {upperRemoved} from './demolition.mjs';
import {stairPath} from './villa-plan.mjs';
import {decks,wingStops,suiteWalls} from './penthouse.mjs';
export const galleryY=3.52;
export const galleryBounds={left:22.45,right:35.30,north:8.65,south:16.47};
export const galleryStairs=[
 {name:'西の曲線階段',ground:{x:24.3,z:25.45},top:{x:24.3,z:15.35}},
 {name:'東の曲線階段',ground:{x:33.45,z:25.45},top:{x:33.45,z:15.35}},
 {name:'書斎のらせん階段',ground:{x:27.60,z:10.98},top:{x:24.58,z:10.11}},
];
export const libraryCore={x:26.18,z:9.44,axis:'z',collisionWidth:1.82,collisionDepth:1.82};
export const spiral={x:libraryCore.x,z:libraryCore.z,well:.99,radius:.938,steps:20,run:.67};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const lerp=(a,b,t)=>a+(b-a)*t;
export function stairActions(p,max=1.40){
 return galleryStairs.flatMap((stair,i)=>{
  const o=p.upper?stair.top:stair.ground;
  const d=Math.hypot(p.x-o.x,p.z-o.z);
  return d<max?[{id:'stairs',i,o,d,name:p.upper?(i===2?'らせん階段で書斎へ':'階段を下りる'):stair.name+'を上る'}]:[];
 }).sort((a,b)=>a.d-b.d);
}
export function nearestStair(p,max=1.40){return stairActions(p,max)[0]||null;}
export function transitStair(p,i){
 const stair=galleryStairs[i];if(!stair||p.transition)return false;
 const goUp=!p.upper;
 const dest=goUp?stair.top:stair.ground;
 const from={x:p.x,z:p.z,y:p.upper?galleryY:0,yaw:p.yaw};
 const yaw=i===2?(goUp?Math.PI/2:-1.16):(goUp?Math.PI:0);
 Object.assign(p,dest,{upper:goUp,yaw,pitch:i===2&&goUp?-.32:0});
 p.transition={from,index:i,up:goUp,time:0,total:i===2?1.50:1.38};
 return true;
}

// Flat deck, curved overlook and a guarded stairwell. The two potted trees are
// solid here; the desk and chair remain removable through the game decor path.
export const galleryPots=[{x:23.11,z:11.98},{x:32.605,z:10.90}];
const stops=[
 {x:spiral.x,z:spiral.z,w:spiral.well,h:spiral.well},
 ...wingStops.map(([x,z,w,h])=>({x,z,w:w*.5,h:h*.5})),
 ...galleryPots.map(p=>({...p,w:.35,h:.35}))
];
function railZ(x){
 const f=(x-28.875)/3.538;
 return galleryBounds.south+.87*Math.max(0,1-f*f);
}
function onDeck(x,z){
 const b=galleryBounds;
 if(x>=b.left&&x<=b.right&&z>=b.north&&z<=railZ(x))return true;
 for(const [l,r,n,s] of decks)if(x>=l&&x<=r&&z>=n&&z<=s)return true;
 return false;
}
export function galleryWalkable(x,z,r=.22,s){
 if(!onDeck(x-r,z-r)||!onDeck(x+r,z-r)||!onDeck(x-r,z+r)||!onDeck(x+r,z+r))return false;
 for(const o of stops)if(!upperRemoved(s,o.x,o.z)&&Math.abs(x-o.x)<o.w+r-1e-6&&Math.abs(z-o.z)<o.h+r-1e-6)return false;
 return true;
}
export function gallerySight(a,b){
 const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.12);
 for(let i=1;i<n;i++){
  const x=lerp(a.x,b.x,i/n),z=lerp(a.z,b.z,i/n);
  if(!onDeck(x,z))return false;
  for(const [u,v,w,h] of suiteWalls)if(Math.abs(x-u)<w/2&&Math.abs(z-v)<h/2)return false;
 }
 return true;
}
export function galleryMove(p,dx,dz,r=.22,s){
 // Sweep in short increments even on slow frames. The glazed bridge has
 // no first-floor support cells, so only the floor plan above applies.
 const steps=Math.max(1,Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.10));
 for(let j=0;j<steps;j++){
  if(dx&&galleryWalkable(p.x+dx/steps,p.z,r,s))p.x+=dx/steps;
  if(dz&&galleryWalkable(p.x,p.z+dz/steps,r,s))p.z+=dz/steps;
 }
}

// The same 3-D curves drive visible treads, touch volumes and camera travel.
export function spiralPoint(t,r=spiral.run){
 const a=Math.PI*(.5+2*t);
 return {x:spiral.x+r*Math.cos(a),z:spiral.z+r*Math.sin(a),y:galleryY*t};
}
export function stairRoute(i,progress){
 const u=clamp(progress,0,1);
 if(i<2)return stairPath(i===0?-1:1,u);
 const {ground,top}=galleryStairs[2],a=spiralPoint(0);
 if(u<.18)return {x:lerp(ground.x,a.x,u/.18),z:lerp(ground.z,a.z,u/.18),y:0};
 if(u>.82)return {x:lerp(a.x,top.x,(u-.82)/.18),z:a.z,y:galleryY};
 return spiralPoint((u-.18)/.64);
}
const bbox=(x,z,y0,y1,hx,hz)=>[[x-hx,y0,z-hz],[x+hx,y1,z+hz]];
export function stairBounds(i,upper){
 const stair=galleryStairs[i];if(!stair)return [];
 const o=upper?stair.top:stair.ground,y=upper?galleryY:0;
 if(i===2){
  const boxes=[];
  for(let j=upper?spiral.steps-9:0;j<spiral.steps;j++){
   const a=spiralPoint(j/spiral.steps),b=spiralPoint((j+1)/spiral.steps);
   boxes.push(bbox((a.x+b.x)/2,(a.z+b.z)/2,a.y-.065,b.y+1.04,.49,.49));
  }
  // The lit newel and gate are visible even when looking horizontally.
  boxes.push(bbox(spiral.x,spiral.z,upper?galleryY-.55:0,galleryY+1.08,.14,.14));
  if(upper)boxes.push(bbox(spiral.x-spiral.well,spiral.z-.39,y-.07,y+1.04,.13,.50));
  else boxes.push(bbox(spiral.x-.32,spiral.z+spiral.well,.84,1.34,.39,.065));
  boxes.push(bbox(o.x,o.z,y-.07,y+.32,.63,.55));
  return boxes;
 }
 const at=t=>stairRoute(i,(.7+t*8.25)/10.10);
 const boxes=[];
 for(let j=upper?12:0;j<22;j++){
  const a=at(j/22),b=at((j+1)/22);
  boxes.push(bbox((a.x+b.x)/2,(a.z+b.z)/2,a.y-.08,b.y+1.08,1.02,.22));
 }
 boxes.push(bbox(o.x,o.z,y-.07,y+.38,1.04,.71));
 return boxes;
}
export function stairCamera(p){
 const q=p.transition;if(!q)return null;
 const t=Math.min(1,q.time/q.total),s=t*t*(3-2*t);
 const exact=stairRoute(q.index,q.up?s:1-s),entry=stairRoute(q.index,q.up?0:1),a=q.from;
 const blend=Math.max(0,1-s*(q.index===2?5.56:4.6));
 // Keep a stable horizon on the spiral rather than whipping the camera 360°.
 const turn=Math.atan2(Math.sin(p.yaw-a.yaw),Math.cos(p.yaw-a.yaw));
 return {x:exact.x+(a.x-entry.x)*blend,z:exact.z+(a.z-entry.z)*blend,y:exact.y,yaw:a.yaw+turn*s};
}
