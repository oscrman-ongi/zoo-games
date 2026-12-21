// The contract lives in showcase.mjs. This object is only a lighted plinth,
// never a second prize/trigger. World space leaves the same aim point free.
import {displayState} from './showcase.mjs';
import {drawLuxuryLoot} from './luxury-loot.mjs';
import {galleryY} from './balcony.mjs';

const floor=[0,1,0],brass=0xe9bc70,ink=0x1c333b;
const mint=0x7fffe8,coral=0xff5148,champagne=0xffd357;
const glass=[.43,.76,.83,.128],lid=[.98,.51,.35,.243];
function lightBand(m,x,y,z,w,d,h,c,mat=1){
 const a=x-w,b=x+w,u=z-d,v=z+d;
 for(const sign of [-1,1]){
  const k=z+sign*d,l=x+sign*w;
  m.quad([a,y,k],[b,y,k],[b,y+h,k],[a,y+h,k],[0,0,sign],c,mat);
  m.quad([l,y,u],[l,y,v],[l,y+h,v],[l,y+h,u],[sign,0,0],c,mat);
 }
}
function crystalCase(m,x,y,z){
 const h=y+1.171,t=y+1.905,w=.426,d=.355;
 lightBand(m,x,h,z,w,d,t-h,glass,4);
 m.quad([x-w,t,z-d],[x+w,t,z-d],[x+w,t,z+d],[x-w,t,z+d],floor,lid,4);
 lightBand(m,x,t-.012,z,w+.005,d+.005,.038,ink,6);
 lightBand(m,x,t+.026,z,w+.006,d+.006,.029,coral);
 // Champagne-coloured brass edges flank the lock. The button is on all four
 // sides so a player arriving from the gallery can read it too.
 for(const i of [-1,1]){
  for(const j of [-1,1])m.box(x+i*w,h+.363,z+j*d,.017,.763,.017,brass,6);
  for(const side of [0,1]){
   const u=side?x+i*(w+.009):x,k=side?z:z+i*(d+.009);
   const normal=side?[i,0,0]:[0,0,i];
   const p=(a,b,v)=>[u+(side?v*i:a),h+b,k+(side?a:v*i)];
   const badge=(r,v,c)=>m.quad(p(0,.115-r,v),p(-r,.115,v),p(0,.115+r,v),p(r,.115,v),normal,c,1);
   badge(.138,0,ink);badge(.109,.005,coral);
   m.quad(p(-.062,.098,.009),p(.062,.098,.009),p(.062,.133,.009),p(-.062,.133,.009),normal,0xffead4,1);
  }
 }
}
function star(m,x,y,z,yaw,r,c){
 const dx=Math.cos(yaw),dz=Math.sin(yaw),normal=[-dz,0,dx];
 const p=(s,t)=>[x+dx*s*r,y+t*r,z+dz*s*r];
 for(const a of [-1,1])for(const b of [-1,1]){
  m.quad(p(0,0),p(a,0),p(a*.222,b*.271),p(0,b*1.34),normal,c,1);
 }
}
export function drawExhibit(m,s,item,t,eye){
 const state=displayState(s,item),{x}=item,y=item.upper?galleryY:0,z=item.z+.228;
 if(state==='empty'){
  if(s.bag.includes(item.i)){
   m.box(x-.158,y+1.166,z+.032,.301,.048,.206,0x724352,7);
   m.box(x+.105,y+1.154,z-.055,.191,.033,.157,0x452c3a,7);
  }
  return;
 }
 const distance=Math.hypot(eye.x-x,eye.z-z);
 const clock=s.reduceMotion?0:t;
 const dial=item.kind==='watch'||item.i===13;
 drawLuxuryLoot(m,item,clock,distance,dial?Math.atan2(eye.x-x,eye.z-z):null);
 if(state==='normal')return;
 const accent=state==='pair'?mint:state==='open'?champagne:coral;
 lightBand(m,x,y+1.071,z+.062,.458,.363,.055,accent);
 lightBand(m,x,y+.748,z+.062,.436,.347,.04,accent);
 if(state==='sealed')return crystalCase(m,x,y,z);
 // Face the lens, not the world's +Z axis. No extra geometry for copied,
 // stale or distant glints; fixed radii when motion reduction is on.
 const k=s.reduceMotion?.8:.75+.25*Math.sin(3.21*clock+item.i);
 // Taper within reach. A fixed world-space star otherwise fills the
 // viewport and gets clipped as the player leans over the jewellery.
 const scale=Math.min(1,distance*.436),top=y+1.795+.246*scale;
 star(m,x,top,z,eye.yaw,.159*k*scale,accent);
 if(distance<12){
  const dx=.137*Math.cos(eye.yaw)*scale,dz=.137*Math.sin(eye.yaw)*scale;
  star(m,x+dx,top+.098*scale,z+dz,eye.yaw,.037*(1.36-k)*scale,0xfffaec);
  star(m,x-dx,top-.067*scale,z-dz,eye.yaw,.028*k*scale,0xfffaec);
 }
}
