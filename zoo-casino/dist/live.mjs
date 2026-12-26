import {T,PI,group,mesh} from './sculpt.mjs';
import {print} from './decor.mjs';
import {wheelMotion} from './rules.mjs';
export function makeLive(dynamic,{bj,rl,slots,doors}){
 for(const pair of Object.values(doors))for(const {joint} of pair)dynamic.attach(joint);
 const {spinner,bead}=rl.wheel;
 dynamic.attach(spinner);dynamic.attach(bead);
 const band=print('band',1,1,.32,.31),pack=print('pack',1,1,.62);pack.color.setScalar(.7);
 const bank=group(dynamic);bank.position.copy(slots.position);bank.rotation.copy(slots.rotation);
 const strips=[];
 for(let i=0;i<6;i++){
  const geo=new T.PlaneGeometry(.296,.39,1,14),{uv,position}=geo.attributes;
  const offsets=[];
  for(let k=0;k<uv.count;k++){
   const h=uv.getY(k)-.5;position.setZ(k,-h*h*.129);offsets.push(h*3)
  }
  geo.computeVertexNormals();
  const strip=mesh(bank,geo,band,(i%3-1)*.311+(i>2?1.478:0),1.588,.473);
  strips.push({strip,uv,offsets})
 }
 const tray=group(dynamic);tray.position.copy(bj.a.position);
 const cards=[];
 function card(j,id,x,y,z,ry=0){
  const c=cards[j]??(cards[j]=mesh(tray,new T.PlaneGeometry(.173,.242),pack));
  c.visible=true;c.position.set(x,y,z);c.rotation.set(-PI/2,0,ry);
  if(c.userData.id===id)return;
  c.userData.id=id;
  const uv=c.geometry.attributes.uv,col=id<0?13:id%13,row=id<0?0:Math.floor(id%52/13);
  for(let i=0;i<4;i++)uv.setXY(i,(col+(i%2?.99:.01))/14,1-(row+(i<2?.01:.99))/4);uv.needsUpdate=true
 }
 const home=tray.position.x;
 const update=g=>{
  const s=g.s;
  for(const [name,pair] of Object.entries(doors))for(const {joint,s:sign} of pair){
   const open=name===s.scene || name==='vip'&&s.vip;
   joint.rotation.y+=((open?-sign*1.32:0)-joint.rotation.y)*.24
  }
  if(s.rl){
   const m=wheelMotion(s.rl,s.age,s.phase==='result');
   spinner.rotation.y=-m.turn*PI/180;bead.rotation.y=PI-m.ball*PI/180;
   bead.children[0].position.set(0,.247-.077*m.drop+Math.abs(m.bounce)*.023,.833-.266*m.drop)
  }else{spinner.rotation.y=.01*s.age;bead.rotation.y=1.7}
  for(const [i,{uv,offsets}] of strips.entries()){
   const n=i%3,k=i<3?g.reel(n):(s.sl?.rival[n]??12-(s.age*5.16+i*3.75)%12);
   for(let j=0;j<uv.count;j++)uv.setY(j,1-(k+.5-offsets[j])/12);uv.needsUpdate=true
  }
  let idx=0;
  if(s.bj){
   const row=(hand,x,z,hide=false)=>hand.forEach((id,k)=>card(idx++,hide&&k===1?-1:id,x+(k-(hand.length-1)/2)*Math.min(.182,.87/hand.length),.982+.007*k,z,.018*k));
   row(s.bj.dealer,-.29,-.251,s.phase!=='result');row(s.bj.rival,-.95,.1);row(s.bj.guest??[],.95,.1);
   s.bj.hands.forEach((h,i)=>row(h.cards,s.bj.hands.length===1?-.04:-.605+i*.78,.345))
  }
  while(idx<cards.length)cards[idx++].visible=false
 };
 // The hand is dealt on whichever table is in use.
 update.seat=x=>{tray.position.x=home+x};
 return update
}
