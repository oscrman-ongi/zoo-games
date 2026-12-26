import {T,PI,TAU,group,mesh,mat,box,cyl,gold,ivory,makeActor} from './sculpt.mjs';
import {print} from './decor.mjs';
import {makeWheel,chatter,moodOf} from './roulette-scene.mjs';
import {marquee,flare} from './glitz.mjs';
import {land,release,reaction} from './wheel-cast.mjs';
import {plan,extra,hits} from './brawls.mjs';
import {R,clamp,toColor,total,signed,fmt,wheelLabel} from './rules.mjs';
import {sound} from './audio.mjs';
import {crown,paintBubble} from './bubble.mjs';
import {shower} from './stage.mjs';
const {sin,cos,abs,min,max}=Math;
function ease(t){t=clamp(t);return t*t*(3-2*t)}
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const lerpTo=(a,b,k)=>a+(b-a)*k;
const labels={red:'赤',black:'黒',green:'緑'};
const emblems={red:'#b0092a',black:'#171529',green:'#067053'};
export function tableShot(s,demo=false){
 const kind=s.scene;
 if(kind==='rl'){
  const rl=demo?{start:0,target:17,bets:[{k:'17',amount:50}]}:s.rl;
  const live=!demo&&s.phase==='spin';
  const state=demo?{result:{gross:1800,net:1750}}:s;
  return {kind,demo,live,state,rl,vip:!!s.privateTable,from:live?s.age-rl.start:0,get until(){return R.spinDuration+2.64+(plan(this)?extra:0)},rate:1}
 }
 const hand=demo?{dealer:[9,5,2],hands:[{cards:[0,25],name:'ブラックジャック'}]}:s.bj;
 const result=demo?{gross:250,net:150,label:'ブラックジャック'}:s.result;
 const natural=hand.hands.some(h=>h.name==='ブラックジャック'),split=hand.hands.length===2;
 const bust=hand.hands.every(h=>total(h.cards)>21),houseBust=total(hand.dealer)>21;
 const title=natural?'BLACKJACK':bust?'BUST':split?'SPLIT':result.label==='引き分け'?'PUSH':result.label==='勝ち'?'YOU WIN':'DEALER WINS';
 const payoff=1.73+.46*max(0,hand.dealer.length-2);
 return {kind,demo,hand,result,natural,split,bust,houseBust,title,payoff,from:0,rate:natural?1:1.16,until:payoff+(natural?2.94:split?2.6:1.95)}
}
function rig(){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.012,60);
 const key=new T.DirectionalLight(0xfff8ee,1.95),rim=new T.DirectionalLight(0xffbb59,1.5);
 key.position.set(-4,6,4);rim.position.set(2,3,-4);
 scene.add(key,rim,new T.HemisphereLight(0xfffaff,0xb08a88,1.05));
 return {scene,cam}
}
function tile(parent){
 const g=group(parent),paper=box(g,ivory,0,0,0,1,1.4,.027,.012);
 const pack=print('pack',1,1,.45);
 function side(id,sign){
  const geo=new T.PlaneGeometry(.996,1.395);
  const obj=mesh(g,geo,pack,0,0,sign*.015);if(sign<0)obj.rotation.y=PI;
  let shown;
  function set(n){
   if(n===shown)return;shown=n;
   const uv=geo.attributes.uv,col=n<0?13:n%13,row=n<0?0:Math.floor(n%52/13);
   for(let i=0;i<4;i++)uv.setXY(i,(col+(i%2?.989:.011))/14,1-(row+(i<2?.01:.99))/4);uv.needsUpdate=true
  }
  set(id);return set
 }
 const face=side(0,1);side(-1,-1);
 const shade=box(parent,0x04302c,0,0,-.38,1,1.4,.024,.01);
 return {g,shade,face}
}
function makeCards(){
 const {scene,cam}=rig(),actor=makeActor('garu'),board=group(scene),cards=[],piles=[];
 scene.add(actor.root);
 const felt=print('felt',4,3,.89),edge=mat(0x451326,.35),chipMats=[mat(0x990b21),mat(0x1b202d),mat(0x026b5a)];
 mesh(board,new T.PlaneGeometry(36,20),felt,0,-10,-.55);
 box(board,edge,0,.06,-.57,36,.347,.268,.073);
 for(const y of [-.103,.224])box(board,gold,0,y,-.382,36,.031,.04);
 for(const s of [-1,1]){
  const chips=group(board,2.85*s,.16,-.62);piles.push(chips);
  for(let j=0;j<3;j++){
   const col=group(chips,s*(j-1)*.39,0,abs(j-1)*-.1);
   for(let i=0;i<4+j*3;i++){
    cyl(col,chipMats[j],0,i*.077,0,.197,.07,.197,18);
    cyl(col,ivory,0,i*.077+.032,0,.197,.014,.197,18);
   }
  }
 }
 cam.position.set(0,0,10);
 const rain=shower(scene);
 return {scene,cam,pose(t,d,w,h){
  const H=max(10.65,6.6*h/w),show=t-d.payoff,flip=ramp(t,.64,1.37),q=ramp(show,0,.43);
  cam.aspect=w/h;cam.fov=Math.atan(H/20)*360/PI;cam.updateProjectionMatrix();
  board.position.y=.221*H;
  const scale=.146*H;
  rain(d.result.net>0&&show>0?show*(d.natural?1:.86):-1,H*.92,d.natural?84:44);
  actor.root.scale.setScalar(scale);
  actor.root.position.set(0,.137*H,-2.32);
  actor.root.rotation.y=.27*(1-flip)-.11*q;
  actor.head.rotation.x=.22*(1-flip)-.1*q+.042*sin(t*4);
  actor.head.rotation.z=(d.result.net>0?-.142:.096)*q;
  actor.body.rotation.x=.084*sin(t*3);
  let count=0;
  function row(ids,cx,cy,maxWidth,isDealer,split){
   const n=ids.length,unit=min(H*(isDealer?.106:.119),split?1.08:1.88,maxWidth/1.36);
   const gap=min(unit*1.077,(maxWidth-unit)/max(1,n-1));
   for(let i=0;i<n;i++){
    const card=cards[count]??(cards[count]=tile(scene));count++;
    const extra=isDealer&&i>=2,enter=extra?1.42+(i-2)*.46:i*.061;
    const k=ramp(t,enter,enter+(extra?.39:.43)),hole=isDealer&&i===1;
    const {g,shade}=card;g.visible=shade.visible=k>0;
    if(!k)continue;
    const j=i-(n-1)/2,dx=cx+j*gap,dy=cy-.041*abs(j);
    const lifted=hole?sin(flip*PI):0;
    const size=unit*(1+.08*lifted);
    g.scale.setScalar(size);
    g.position.set(dx+(1-k)*(isDealer?4:-4),dy+(1-k)*2.17,.018+i*.048+lifted*1.87+1.22*(1-k));
    g.rotation.set(-.058+.14*lifted, hole?PI*(1-flip):.52*(1-k),-.043*j+.29*(1-k));
    shade.position.set(dx+.051,dy-.094,-.346+i*.003);shade.rotation.z=-.043*j;shade.scale.setScalar(unit);shade.visible=k>.95;
    card.face(ids[i])
   }
  }
  row(d.hand.dealer,0,.061*H,5.5,true,false);
  d.hand.hands.forEach((hand,i)=>row(hand.cards,d.split?3.13*(i-.5):0,-.189*H,d.split?2.72:5.7,false,d.split));
  for(let i=count;i<cards.length;i++)cards[i].g.visible=cards[i].shade.visible=false
 }}
}
export {makeCards,makeWheel};

export function tableTheatre(world,art){
 const {gradient,haze,star,wreath,fireworks,small,type}=art;
 let roulette,blackjack;const wheels=[];
 function background(c,t,w,h,u,d){
  const x=w/2,bj=d.kind==='bj';
  const payoff=bj?d.payoff:R.spinDuration,win=t>=payoff&&(bj?d.result:d.state.result)?.net>0;
  c.fillStyle=gradient(c,0,h,...(bj?['#0c0718','#580d24','#130512']:d.vip?['#050a24','#16306e','#0b1238','#060818']:['#031622','#08443e','#081a26','#090615']));c.fillRect(0,0,w,h);
  c.save();c.translate(x,h*(bj?.32:.48));
  c.fillStyle=bj?'#f22e501c':'#55e4bc10';
  for(let i=0;i<52;i++){
   c.rotate(TAU/52);c.beginPath();c.moveTo(0,0);c.lineTo(h*.048,h+w);c.lineTo(-h*.047,h+w);c.fill()
  }
  wreath(c,u*(bj?.478:.679),t*.085);wreath(c,u*(bj?.52:.731),-.144*t);c.restore();
  haze(c,x,bj?.24*h:.43*h,u*.73,win?'#ffb625a8':bj?'#e45b365c':'#04b3ab61');
  for(let i=0;i<48;i++){
   const px=w*(.5+.49*cos(i*127+.14*t)),py=h*((i*.617+t*.083)%1);
   const r=u*(.006+.004*cos(i*17));
   haze(c,px,py,r*2,'#ffe9a991');if(i%7===0)star(c,px,py,r*1.67)
  }
  if(win)for(let i=0;i<4;i++)fireworks(c,x+(i%2?1:-1)*.31*u,h*.184,u*.358,t-payoff-.39*i,i)
 }
 function label(c,x,y,size,text,tone='#ffe8a2',base='#130b19'){
  c.save();c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px sans-serif';
  const width=min(c.canvas.width*.94,c.measureText(text).width+size*1.85),hh=size*1.77;
  c.lineWidth=max(1,size*.064);c.strokeStyle=tone;c.fillStyle=base;
  c.beginPath();c.roundRect(x-width/2,y-hh/2,width,hh,hh/2);c.fill();c.stroke();
  c.fillStyle=tone;c.fillText(text,x,y+size*.04,width-size*1.8);c.restore()
 }
 function finish(c,t,w,h,u,d,result,title,detail){
  const a=ramp(t,0,.31),x=w*.5;
  c.save();c.globalAlpha=a;
  c.fillStyle=gradient(c,h*.779,h,'#10041400','#130914fa','#100410');c.fillRect(0,.771*h,w,h*.229);
  c.translate(x,h*.852+(1-a)*.038*h);
  type(c,title,0,0,u*.113,u*.826,result.net>=0);
  small(c,d.demo?'試写　・　チップの増減なし':detail,0,h*.073,u*.039,u*.93);
  if(result.net>0)for(let i=-1;i<=1;i+=2)star(c,i*.46*u,0,(.017+.012*sin(6*t+i))*u);
  c.restore()
 }
 function accents(c,t,d,w,h,u){
  if(d.reduced||d.cutIn)return;
  const {net,rival,paid}=reaction(d,t),quote=chatter(d,t);if(paid&&plan(d))return;
  // The marks are anchored just above each actual 3D head. They reinforce
  // the speaker in the wide shot, then the individual reactions after landing.
  const heights={nu:2.019,ondas:2.066,kumo:2.28,arrow:1.871};
  const cue=paid?land+.689:2.23;
  if(t<cue||t>(paid?land+2.39:4.54))return;
  const ids=['nu','ondas','arrow','kumo'];
  for(const [i,id] of ids.entries()){
   const actor=roulette.cast.guests[id];
   if(!actor)continue;
   const speaks=quote?.actor===id;
   const elapsed=t-cue-(paid?i*.115:speaks?0:.97+i*.188);
   const span=paid?1.134:speaks?1.07:.463;
   if(elapsed<=0||elapsed>=span)continue;
   const pop=sin(PI*elapsed/span)**.45;
   const happy=paid&&(id==='ondas'?rival:net>0);
   const sad=paid&&!happy&&(id==='ondas'||net<0);
   const a=actor.root.localToWorld(new T.Vector3(0,heights[id],0)).project(roulette.cam);
   const x=max(u*.053,min(w-u*.053,(1+a.x)*w*.5)),y=(1-a.y)*h*.5;
   if(y<h*.16||y>h*.49)continue;
   const size=u*(paid?.038:speaks?.032:.021);
   c.save();c.translate(x,y-pop*size*.66);
   c.globalAlpha=pop;c.scale(size*pop,size*pop);
   c.shadowColor='#170510';c.shadowBlur=2;
   if(sad){
    c.fillStyle='#9bdffa';c.strokeStyle='#2c3762';c.lineWidth=.108;
    c.translate(0,elapsed*.61-.4);c.rotate(i%2?.27:-.21);
    c.beginPath();c.moveTo(0,-1);c.bezierCurveTo(-.14,-.61,-.86,.02,-.34,.4);
    c.bezierCurveTo(.25,.83,.98,.27,0,-1);c.fill();c.stroke();
    c.fillStyle='white';c.beginPath();c.ellipse(-.18,.06,.071,.136,.17,0,TAU);c.fill()
   }else if(happy&&id!=='ondas'){
    star(c,-.29,-.18,.96);
    star(c,.74,-.64,.53);
   }else if(!paid||happy){
    c.rotate(.13*sin(17*elapsed));c.lineCap='round';
    for(let j=-1;j<=1;j++){
     c.save();c.rotate(j*.72);c.beginPath();c.moveTo(0,-.26);c.lineTo(0,j?-1.016:-1.306);
     c.lineWidth=.447;c.strokeStyle='#761e19';c.stroke();
     c.lineWidth=.265;c.strokeStyle='#ffed8e';c.stroke();c.restore()
    }
   }
   c.restore()
  }
 }
 function glint(c,t,w,h,u,bx,by){
  const {trail,cam,orb}=roulette;
  const depth=-orb.getWorldPosition(new T.Vector3()).applyMatrix4(cam.matrixWorldInverse).z;
  const radius=w*.5*cam.projectionMatrix.elements[0]*orb.scale.x/depth;
  if(t>release&&t<land){
   c.save();c.globalAlpha=.88*(1-ramp(t,4.55,5.58));c.lineCap='round';
   for(let i=1;i<trail.length;i++){
    const s=1-i/trail.length,a=trail[i-1],b=trail[i];
    c.beginPath();c.moveTo((a.x+1)*w*.5,(1-a.y)*h*.5);c.lineTo((b.x+1)*w*.5,(1-b.y)*h*.5);
    c.lineWidth=radius*1.53*s;c.strokeStyle='rgba(255,230,137,'+s*.81+')';c.stroke()
   }
   c.restore()
  }
  if(t<5.63){
   c.save();c.globalAlpha=.87*ramp(t,release,1.51)*(1-ramp(t,5.17,5.63));
   c.strokeStyle='#582309';c.lineWidth=max(1,u*.0026);
   c.beginPath();c.arc(bx,by,radius+.4,0,TAU);c.stroke();c.restore()
  }
  if(t<land+.1){
   c.save();c.globalCompositeOperation='lighter';
   haze(c,bx,by,u*(t<release?.072:.044),'#ffe4a26f');
   if(t<release)star(c,bx+u*.01,by-u*.009,u*(.013+.008*sin(t*9)));
   c.restore()
  }
 }
 // Dark edges close in on a heartbeat while the outcome is still open.
 function tension(c,w,h,k,beat){
  if(k<=0)return;const r=Math.hypot(w,h)/2,g=c.createRadialGradient(w/2,h*.48,r*(.62-.1*beat),w/2,h*.48,r);
  g.addColorStop(0,'#12000800');g.addColorStop(1,'rgba(60,0,14,'+k*(.62+.3*beat)+')');c.fillStyle=g;c.fillRect(0,0,w,h)
 }
 function burstRays(c,x,y,r,t,k,col){
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=k;c.translate(x,y);c.rotate(t*.35);
  const g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,col+'aa');g.addColorStop(1,col+'00');c.fillStyle=g;
  for(let i=0;i<14;i++){c.rotate(TAU/14);c.beginPath();c.moveTo(0,0);c.lineTo(-r*.085,-r);c.lineTo(r*.085,-r);c.fill()}c.restore()
 }
 function wheelOverlay(c,w,h,u,t,d,point){
  const x=w/2,p=t-land,landed=p>=0&&d.state.result,header=h*.144;
  const a=d.rl,n=a.target,color=toColor(n),stake=a.bets.reduce((v,b)=>v+b.amount,0);
  const bx=(point.x+1)*w*.5,by=(1-point.y)*h*.5;
  c.save();
  c.fillStyle=gradient(c,0,h*.295,'#160517fb','#1b071ecb','#14051a00');
  c.fillRect(0,0,w,h*.295);
  c.fillStyle=gradient(c,h*.675,h,'#0d041400','#0a0716ee','#0c0315');
  c.fillRect(0,h*.675,w,h*.325);
  if(!d.reduced&&point.z<1)glint(c,t,w,h,u,bx,by);
  accents(c,t,d,w,h,u);
  if(!d.reduced&&t<land)tension(c,w,h,ramp(t,4.2,5.7),.5+.5*sin((t-4.2)*(9+3*(t-4.2))));
  if(landed){
   const r0=min(u*.104,h*.057)*(.86+.14*ramp(p,0,.2));
   const y=h*.143;
   if(d.state.result.net>0)burstRays(c,x,y,u*.62,p,ramp(p,.1,.5)*.8,'#ffc14d');
   if(!d.reduced&&p<.22){c.fillStyle='rgba(255,240,200,'+.55*(1-p/.22)+')';c.fillRect(0,0,w,h)}
   haze(c,x,y,r0*1.78,'#ffcb6988');
   for(const sign of [-1,1]){
    c.fillStyle=gradient(c,y-2,y+2,'#bc712d','#ffefb3','#ac6830');
    c.fillRect(x+sign*1.11*r0,y,sign*.51*u*.43,max(h*.0023,1));
    star(c,x+sign*(r0*1.14+u*.153),y,u*.019)
   }
   c.fillStyle=emblems[color];c.strokeStyle='#ffe8a6';c.lineWidth=u*.008;
   c.beginPath();c.arc(x,y,r0,0,TAU);c.fill();c.stroke();
   c.beginPath();c.arc(x,y,r0*.896,0,TAU);c.lineWidth=u*.002;c.stroke();
   type(c,String(n),x,y-r0*.068,r0*1.06,r0*1.46,false);
   small(c,labels[color],x,y+r0*.565,r0*.38,r0*1.4);
   const size=p<.683&&!d.reduced?.096:.039;
   c.lineWidth=max(1,u*.004);c.strokeStyle='#fff4a4';
   c.save();c.beginPath();c.arc(bx,by,u*(size+.004*sin(p*8)),0,TAU);c.stroke();c.restore();
   const {straight}=reaction(d,t),r=d.state.result;
   if(r.net>0&&!d.reduced){
    for(let j=0;j<38;j++){
     const jx=(.04+.3*(.5+.5*sin(j*7)))*(j%2?1:-1);
     const off=clamp((p-.29-(j%8)*.098)/1.9);
     if(!off||off===1)continue;
     const dx=x+u*(jx+.17*sin(off*5+j));
     const dy=h*(off*.92-.03);
     c.save();c.translate(dx,dy);c.rotate(j+7*off);c.fillStyle=['#ffdb77','#fff9e1','#fd7e64'][j%3];
     c.fillRect(0,0,u*.008*sin(24*off+j),u*.025);c.restore()
    }
   }
   finish(c,p,w,h,u,d,r,straight?'STRAIGHT UP':r.net>0?'YOU WIN':r.net===0?'EVEN':'NO WIN',(straight?'一点的中 36倍　':'')+'払戻し '+fmt(r.gross)+'　収支 '+signed(r.net))
  }else{
   c.save();
   const show=d.reduced?1:1-ramp(t,.39,.96)+ramp(t,1.98,2.56);
   c.globalAlpha=show;
   type(c,'ROULETTE',x,header,u*.076,u*.79);
   c.restore();
   if(!d.cutIn){
    const info=a.field&&(!a.redirect||t/land>=a.redirect.at)?'誘導中':a.bets.slice(0,3).map(b=>wheelLabel(b.k)+' × '+fmt(b.amount)).join('　')+(a.bets.length>3?'  …':'');
    const message='賭け '+fmt(stake)+'　◆　オンダス '+wheelLabel(a.rival||'black');
    label(c,x,h*(d.hasRemote?.745:.763),u*.037,info);
    if(!d.hasRemote&&!chatter(d,t))small(c,message,x,.865*h,u*.039);
    if(!d.hasRemote){c.fillStyle='#664a3d';c.fillRect(x-u*.374,.946*h,u*.748,2);
     c.fillStyle='#e8ba62';c.fillRect(x-u*.374,.946*h,u*.748*clamp(-p/land),2)}
   }
  }
  // The number slams into the picture, then leaves for its badge.
  if(landed&&!d.reduced&&p<1.05){
   const k=1-(1-clamp(p/.2))**3,go=ramp(p,.68,1.02),s=(2.6-1.6*k)*(1-.62*go),y0=lerpTo(h*.44,h*.143,go),r1=min(u*.26,h*.15)*s;
   c.save();c.globalAlpha=clamp(p/.08)*(1-ramp(p,.9,1.05));c.translate(x,y0);c.rotate(-.22*(1-k));haze(c,0,0,r1*1.9,{red:'#ff3a4acc',black:'#8f9cffcc',green:'#4affa0cc'}[color]);
   c.fillStyle=emblems[color];c.strokeStyle='#ffe8a6';c.lineWidth=r1*.09;c.beginPath();c.arc(0,0,r1,0,TAU);c.fill();c.stroke();c.lineWidth=r1*.02;c.beginPath();c.arc(0,0,r1*.86,0,TAU);c.stroke();
   type(c,String(n),0,0,r1*1.25,r1*1.6,false);c.restore()
  }
  const quote=chatter(d,t);
  if(quote){
   const {name,text,actor}=quote,pal={nu:'#ffcf82',ondas:'#ffb98f',kumo:'#a9e0ff',arrow:'#8ce7c8',suzuki:'#ffe27a'};
   const who=roulette.cast.guests[actor]??(actor==='suzuki'?roulette.cast.waiter:null);
   const at=who&&who.root.localToWorld(new T.Vector3(0,crown[actor],0)).project(roulette.cam);
   paintBubble(c,w,h,u,at&&[(1+at.x)*w/2,(1-at.y)*h/2,at.z],{name,text,tone:pal[actor],k:ramp(quote.enter,0,.16)*(landed?1:1-ramp(t,4.34,4.66)),top:landed?h*.143+min(u*.104,h*.057)*1.2:header+u*.062,bottom:h*.72});
  }
  c.restore()
 }
 function cardOverlay(c,t,w,h,u,d){
  const x=w/2,dt=t-d.payoff,b=d.hand,shown=t<1?1:min(b.dealer.length,2+max(0,Math.floor((t-1.22)/.46)));
  const score=total(b.dealer.slice(0,shown));
  if(!d.reduced){
   if(dt<0)tension(c,w,h,.75*ramp(t,.15,.6),.5+.5*sin(t*8.5));
   else if(d.result.net>0)burstRays(c,x,h*.65,u*(d.natural?1.15:.85),dt,ramp(dt,0,.35)*(d.natural?.45:.26),'#ffc14d');
   else if(d.result.net<0)tension(c,w,h,ramp(dt,0,.4)*.8,.2);
   const open=clamp(1-Math.abs(t-1.06)/.2);if(open>0)haze(c,x,h*.44,u*.34,'#fff2c0'+Math.round(open*190).toString(16).padStart(2,'0'));
   if(dt>=0&&dt<.2&&d.result.net>0){c.fillStyle='rgba(255,236,180,'+.6*(1-dt/.2)+')';c.fillRect(0,0,w,h)}
  }
  type(c,d.natural?'ZOO CASINO':'BLACKJACK',x,h*.12,u*.068,u*.56);
  label(c,x,h*.316,u*.04,'ガルおじ　'+score+(shown===1?' + ?':score>21?'  BUST':''),score>21?'#ffb294':'#ffedb6');
  for(const [i,hand] of b.hands.entries()){
   const cnt=total(hand.cards),px=x+(d.split?(i-.5)*u*.474:0);
   const tag=d.split?(dt<0?'手札 '+(i+1):hand.name):'あなた';
   label(c,px,h*.562,u*.041,tag+'　'+cnt,cnt>21?'#ffa283':'#fff1b4',cnt===21?'#9a1930':'#071a21')
  }
  if(dt<0){
   if(d.cutIn)return;
   const words=t<.72?'◆　 SHOWDOWN　 ◆':shown===1?'伏せ札をオープン':shown<b.dealer.length?'ガルおじがもう一枚引く':'勝負';
   small(c,words,x,.878*h,u*.044)
  }else{
   const detail=(d.houseBust&&!d.bust?'親バースト　':'')+'払戻し '+fmt(d.result.gross)+'　収支 '+signed(d.result.net);
   if(d.natural||d.result.net>0){
    for(let j=0;j<28;j++){
     const a=j*2.399,dist=(.04+.75*ramp(dt,0,1.07))*(.7+.3*sin(j*8));
     star(c,x+u*cos(a)*dist,h*.704+u*sin(a)*dist,u*.026*clamp(1-dt/1.2))
    }
   }
   finish(c,dt,w,h,u,d,d.result,d.title,detail)
  }
 }
 function draw(bg,fg,w,h,u,t,d){
  const rl=d.kind==='rl',r=rl?(roulette=wheels[+!!d.vip]??=makeWheel(world.actors?.kumo,world.pack,!!d.vip)):(blackjack??=makeCards());
  if(d.reduced)t=rl&&d.live&&t<R.spinDuration?t:d.until-.45;
  background(bg,d.reduced?0:t,w,h,u,d);
  const point=r.pose(t,d,w,h);if(rl){const mood=moodOf(d,t);marquee(mood);if(d.lit!==mood){if(d.lit==='tense')flare(mood==='jack'?'rainbow':mood==='win'?'gold':'red');d.lit=mood}}else marquee(t<d.payoff?'tense':d.result.net>0?d.natural?'jack':'win':'lose');
  world.project(r.scene,r.cam);
  fg.clearRect(0,0,w,h);
  if(rl)wheelOverlay(fg,w,h,u,t,d,point);else cardOverlay(fg,t,w,h,u,d);
  if(!d.reduced){
   const fade=1-ramp(min(t,d.until-t),0,.16);
   if(fade){fg.fillStyle='rgba(10,2,13,'+fade+')';fg.fillRect(0,0,w,h)}
  }
 }
 return draw
}
export function tableSound(d,prev,now){
 const cross=n=>prev<=n&&now>n;
 if(d.kind==='rl'){
  const u=t=>clamp((t-release-.134)/(land-release-.134));
  const ticks=t=>Math.floor(49*u(t)*(2-u(t)));
  if(cross(.09))sound('sleeve');
  if(cross(.98))sound('sling');
  if(cross(release))sound('roll');
  if(cross(release+.134))sound('rail');
  if(now<land&&ticks(now)>ticks(prev))sound('fret');
  if(cross(2.36)||cross(4.11))sound('near');
  if(cross(4.3)&&!d.cutIn)sound('gl-rise');
  if(d.state.result&&reaction(d,now).net>0){if(cross(land+.02))sound('gl-boom');if(cross(land+.35)&&reaction(d,now).net>=300){sound('gl-fever');sound('coins-big')}}
  if(cross(2.18)){
   const voice=chatter(d,now)?.actor;
   if(voice)sound(voice==='ondas'?'ondas-up':voice)
  }
  if(cross(4.24)&&!d.cutIn)sound('hush');
  if(cross(4.82)||cross(5.15)||cross(5.63))sound('drop');
  if(cross(5.89))sound('beat');
  if(!d.state.result)return;
  const {net,rival}=reaction(d,now);
  if(cross(land))sound(net>0?'fanfare':net<0?'stop2':'push');
  if(cross(land+.69)&&net)sound(net>0?'roar':'sigh');
  const act=plan(d);
  if(act){
   if(cross(land+.72))sound('sling');
   if(act==='shake'){if(cross(land+1.1))sound('ondas-down');if(cross(land+1.5)||cross(land+2.65))sound('arrow');for(let i=0;i<8;i++)if(cross(land+1.2+i*.39))sound('toss-light')}
   if(act==='brawl'){for(const h of hits)if(cross(land+h))sound('punch');if(cross(land+.85))sound('ondas-down');if(cross(land+1.75))sound('glass');if(cross(land+2.8))sound('greet')}
   if(act==='rage'){if(cross(land+1.2)||cross(land+2.5))sound('kumo');if(cross(land+1.4)||cross(land+2.35))sound('steam')}
  }else if(cross(land+.96))sound(rival?'ondas-up':'ondas-down');
  if(cross(land+1.38)&&net>0)sound('resolve')
 }else{
  if(cross(0))sound('deal');
  if(cross(.43))sound('beat');
  if(cross(.79))sound('turn');
  for(let i=2;i<d.hand.dealer.length;i++)if(cross(1.42+(i-2)*.46))sound('card');
  if(cross(d.payoff))sound(d.natural?'natural':d.result.net>0?'win':d.result.net===0?'push':'lose');
  if(d.natural&&cross(d.payoff+.73))sound('resolve')
 }
}
