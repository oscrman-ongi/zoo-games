// The view origin sits behind the same doors that mask the room. Rotation
// is local to the cabinet, never a stationary 360° view through the wall.
const clamp=(value,lo,hi)=>Math.max(lo,Math.min(hi,value));
const LIMIT=.53, BACK=.18;
const GAP=.28, PANEL_DEPTH=.06, FRONT=.358;
export function closetAxes(h){
 const fx=-Math.round(Math.sin(h.yaw)),fz=Math.round(Math.cos(h.yaw));
 return {x:h.x-fx*h.offset,z:h.z-fz*h.offset,sideways:fx!==0,fx,fz,rx:-fz,rz:fx};
}
export function lookInCloset(hidden,dyaw,dpitch){
 hidden.peekYaw=clamp((hidden.peekYaw||0)+dyaw,-LIMIT,LIMIT);
 hidden.peekPitch=clamp((hidden.peekPitch||0)+dpitch,-.27,.22);
}
export function closetCamera(h,hidden){
 const {x,z,fx,fz,rx,rz}=closetAxes(h);
 const turn=hidden.peekYaw||0;
 // Shift the eye behind the opening as the player looks toward either jamb.
 const lean=-BACK*Math.tan(turn)*.69;
 return {
  x:x+fx*(FRONT-BACK)+rx*lean,z:z+fz*(FRONT-BACK)+rz*lean,y:1.43,
  yaw:h.yaw-Math.PI+turn,pitch:(hidden.peekPitch||0)-.055,title:false
 };
}
export function addOccupiedCloset(mesh,h,search=null){
 const {x,z,fx,fz,rx,rz,sideways}=closetAxes(h);
 const box=(u,y,d,w,height,depth,c,m=3)=>mesh.box(x+rx*u+fx*d,y,z+rz*u+fz*d,
  sideways?depth:w,height,sideways?w:depth,c,m);
 const dark=0x513328, trim=0x9c7554, cedar=0x704e38, brass=0xbb9565;
 // Distinct walls instead of the usual single opaque cabinet mesh.
 box(0,1.10,-.306,1.295,2.2,.064,dark);
 box(0,2.20,.022,1.39,.085,.76,trim);
 box(0,.082,.022,1.33,.125,.75,dark);
 for(const sign of [-1,1]){
  box(sign*.625,1.11,.021,.066,2.17,.72,cedar);
  // The right panel shudders at each contact, the bolt drops, then
  // daylight floods in. Leave the centre open, even when peeking.
  const check=sign>0&&search;
  const gap=GAP/2+(check?.215*check.pull:0),depth=FRONT+(check?.068*check.pull-.013*check.knock:0);
  const width=.645-gap,mid=sign*(gap+width/2);
  box(mid,1.14,depth,width,2.04,PANEL_DEPTH,cedar);
  box(mid,1.17,depth-.036,width-.074,1.75,.016,dark);
  box(sign*(gap+.013),1.14,depth-.026,.026,2.03,.041,trim);
  const x=sign*(gap+.035),bolt=check?.060*check.turn+.012*check.knock:0;
  box(x,1.34,depth-.042,.041,.278,.022,brass,6);
  box(x,1.409-bolt,depth-.057,.045,.035,.012,0xffdc88,6);
  box(x-sign*.026,1.409-bolt,depth-.057,.052,.017,.012,0xcb9957,6);
 }
}
