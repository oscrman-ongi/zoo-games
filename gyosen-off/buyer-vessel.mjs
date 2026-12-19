// A supply vessel paces the boat alongside and slips astern when leaving.
const cap=(n,a=0,b=1)=>Math.min(b,Math.max(a,n));
const smooth=(u)=>{const p=cap(u);return p*p*(3-2*p)};
const mix=(a,b,t)=>a+(b-a)*t;
export function buyerApproach(visit){
 const f=visit.stage==='approach'?cap((visit.t||0)/Math.max(.25,visit.duration||5.2)):1;
 const side=visit.side<0?-1:1,a=smooth(f);
 return {x:side*mix(33,5.8,a),z:mix(12,-1.2,a),yaw:Math.PI/2+side*mix(-.50,-.035,a),approach:f,side};
}
export function createBuyerTravel(){
 let current=null,leave=null,lastT=-Infinity;
 function step(s,time,dt){
  if(time<lastT-.001||s.end)current=leave=null;
  lastT=time;
  if(s.end)return {visible:false};
  if(s.shop){
   current=buyerApproach(s.shop);leave=null;return {...current,visible:true,mode:'visit',moored:s.shop.stage==='moored'};
  }
  if(current&&!leave){leave={...current,elapsed:0};current=null;}
  if(!leave)return {visible:false};
  leave.elapsed+=cap(Number(dt)||0,0,.27);
  if(leave.elapsed>=6){leave=null;return {visible:false};}
  const away=smooth(leave.elapsed/6);
  return {x:leave.x+leave.side*16*away,z:leave.z-56*away,
   yaw:leave.yaw-leave.side*.64*away,visible:true,mode:'leave'};
 }
 return {step};
}
export function applyBuyerVessel(buyer,p,t){
 buyer.visible=p.visible;
 if(!p.visible)return;
 buyer.position.set(p.x,.20*Math.sin(t*2.5)+.08*Math.sin(t*3.7),p.z);
 buyer.rotation.set(.028*Math.sin(t*1.7),p.yaw,.064*Math.sin(t*2.21),'YXZ');
}
