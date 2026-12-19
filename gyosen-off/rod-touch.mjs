// The playfield recognizes a directional stroke, never a tap or a hold.
export function createRodTouch(){
 let hand=null,flick=0,flickUntil=0,windUntil=0;
 const cap=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
 const reset=()=>{hand=null;flick=0;flickUntil=0;windUntil=0;};
 function start(id,x,y,now,width){
  if(hand)return false;
  hand={id,x,y,originX:x,originY:y,t:now,range:cap(width*.115,49,112),axis:'',dx:0,wound:0};
  flick=0;flickUntil=0;return true;
 }
 function move(id,x,y,now=hand?.t??0){
  if(hand?.id!==id)return false;
  const rx=x-hand.originX,ry=y-hand.originY,inc=x-hand.x;
  hand.x=x;hand.y=y;
  if(!hand.axis){
   if(Math.abs(rx)>13&&Math.abs(rx)>Math.abs(ry)*1.13){
    hand.axis='side';windUntil=0;hand.dx=cap(rx,-hand.range,hand.range);return true;
   }
   if(ry>17&&ry>Math.abs(rx)*1.16)hand.axis='down';
   else if(ry < -17&&-ry>Math.abs(rx)*1.16)hand.axis='up';
  }
  if(hand.axis==='side')hand.dx=cap(hand.dx+inc,-hand.range,hand.range);
  if(hand.axis==='down'){
   const scaled=cap(ry,0,150);
   if(scaled>=20&&scaled>hand.wound){
    const extra=hand.wound===0?205:0, add=extra+(scaled-hand.wound)*4.9;
    windUntil=Math.min(now+890,Math.max(now,windUntil)+add);
    hand.wound=scaled;
   }
  }
  return true;
 }
 function end(id,now,commit=true){
  if(hand?.id!==id)return null;
  const a=state(now,false);
  if(commit&&Math.abs(a.tilt)>.34){flick=a.tilt;flickUntil=now+205;}
  else{flick=0;flickUntil=0;}
  if(!commit)windUntil=0;
  hand=null;return true;
 }
 function state(now,mayWind=true){
  const dx=hand?.axis==='side'?hand.dx:0,limit=hand?.range??65;
  const tilt=hand?Math.sign(dx)*cap((Math.abs(dx)-5)/(limit-5),0,1):now<flickUntil?flick:0;
  return {tilt,wind:mayWind&&now<windUntil,touch:!!hand};
 }
 return {start,move,end,state,reset,has:id=>hand?.id===id};
}
