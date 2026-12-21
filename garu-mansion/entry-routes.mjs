import {galleryY} from './balcony.mjs';

// A drop onto the hearth vs. rising out of a floor hatch. Only the camera
// moves: inputs work immediately and tap projection follows the same pose.
export function landingCamera(shot,s){
 if(s.reduceMotion||s.p.transition||s.p.hidden||s.enteredAt==null)return shot;
 const age=s.time-s.enteredAt;
 if(age<0||age>.95)return shot;
 if(s.lastRoute===2&&s.p.upper){
  const u=Math.min(1,age/.62),v=Math.max(0,(age-.62)/.33);
  const fall=.72*(1-u*u),bounce=Math.sin(v*Math.PI)*(1-v);
  return {...shot,y:shot.y+fall-.25*bounce,pitch:shot.pitch-.19*(1-u)-.075*bounce};
 }
 if(s.lastRoute===3&&!s.p.upper){
  const u=age/.95,low=1-u*u*(3-2*u);
  return {...shot,y:shot.y-1.06*low,pitch:shot.pitch+.12*low};
 }
 return shot;
}

const iron=0x283039,edge=0xbba574,metal=0x58616a;
function latch(m,x,z,d){
 // A cast-brass padlock silhouetted against the blue pane.
 m.box(x,1.47,z,.244,.211,.066,0xaa7034,6);
 m.box(x,1.49,z+d*.036,.213,.161,.01,0xffd784,6);
 m.box(x,1.48,z+d*.045,.037,.083,.012,iron,6);
 for(const k of [-1,1])m.box(x+k*.068,1.617,z,.035,.141,.035,edge,6);
 m.box(x,1.683,z,.16,.036,.035,edge,6);
}
export function drawEntryDetails(m,s,routes,T,t){
 const [win,,flue,vent]=routes,x=win.b.x,z=11*T-.065,broken=s.breached?.has(0);
 if(!s.p.upper&&Math.hypot(s.p.x-x,s.p.z-win.b.z)<17){
  if(!broken)latch(m,x,12*T+.202,1);
  m.box(x,1.62,z,2.23,2.43,.046,iron,6);
  m.box(x,.398,z-.026,2.34,.12,.24,0xe9dcc5,5);
  if(!broken){
   m.box(x,1.62,z-.034,2.09,2.30,.038,0x7197ab,4);
   m.box(x,1.62,z-.057,.055,2.30,.032,0xc3dad4,6);
   m.box(x,1.31,z-.057,2.09,.058,.028,0xc3dad4,6);
   latch(m,x,z-.098,-1);
  }else{
   // Corner remnants and glints on the sill persist after the burst.
   for(const k of [-1,1]){
    m.tri([x+1.05*k,.48,z-.04],[x+.54*k,.48,z-.04],[x+1.05*k,1.32,z-.04],[0,0,-1],0x90b8cb,4);
    m.tri([x+1.05*k,2.76,z-.04],[x+.29*k,2.76,z-.04],[x+1.05*k,2.38,z-.04],[0,0,-1],0xa5cddd,4);
   }
   for(let i=0;i<10;i++)m.diamond(x+Math.sin(i*14)*.95,.052,z-.3-.11*i,
    .046+.03*Math.cos(i*3),.015,0xb5dbea,i,4);
  }
 }
 if(!s.p.upper&&Math.hypot(s.p.x-vent.b.x,s.p.z-vent.b.z)<16){
  const x=vent.b.x-.45,z=vent.b.z;
  m.box(x,.016,z,1.52,.023,1.24,edge,6);
  m.box(x,.031,z,1.43,.016,1.15,iron,6);
  for(let i=-5;i<=5;i++)m.box(x+i*.122,.049,z,.059,.033,1.09,metal,6);
  for(const k of [-1,1])m.box(x+k*.72,.053,z,.033,.027,.47,0x85e0df,1);
 }
 if(s.p.upper&&Math.hypot(s.p.x-flue.b.x,s.p.z-flue.b.z)<13){
  const x=flue.b.x,z=24.45,y=galleryY+.29;
  m.box(x,y+.64,z,1.72,1.28,.032,0x23242a,5);
  for(let i=-7;i<=7;i++){
   const h=.06+.06*Math.sin(i*3.92+t*2.7);
   m.diamond(x+i*.097,y+.025,z-.048,.079,.089+h,0xe67c39,i,1);
  }
  for(let i=-4;i<=4;i++)m.box(x+i*.181,y+.62,z-.104,.038,1.24,.047,metal,6);
  for(const a of [.17,1.06])m.box(x,y+a,z-.132,1.69,.04,.051,edge,6);
 }
}
