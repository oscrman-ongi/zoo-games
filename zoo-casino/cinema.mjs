import {tableShot,tableTheatre,tableSound} from './table-shots.mjs';
import {stage} from './stage.mjs';
import {marquee} from './glitz.mjs';
import {clamp,fmt,signed,slotLines,R,times} from './rules.mjs';
import {sound} from './audio.mjs';
import {$} from './ui.mjs';
const {PI,sin,cos,pow}=Math,TAU=PI*2;
const smooth=x=>clamp(x)**2*(3-2*clamp(x));
const frac=n=>n-Math.floor(n);
const seeds=Array.from({length:144},(_,i)=>[frac(sin(35.32*i+17)*7531),frac(sin(1.33*i)*9987),frac(cos(29*i)*11491)]);
function gradient(c,y0,y1,...colors){
 const g=c.createLinearGradient(0,y0,0,y1);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g
}
function haze(c,x,y,r,col){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
function star(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r,r);c.fillStyle='#fffae1';c.beginPath();c.moveTo(0,-1);
 for(let j=0;j<4;j++){c.quadraticCurveTo(.035,-.045,1,0);c.rotate(PI/2)}c.fill();c.restore()
}
function wreath(c,r,t){
 c.save();c.rotate(t);
 const metal=gradient(c,-r,r,'#a25321','#fff2c0','#db8b3c','#fffad4','#ac561c');
 c.strokeStyle=metal;c.fillStyle=metal;
 for(const [k,width] of [[.84,.02],[.872,.005],[.962,.006],[.99,.013]]){
  c.lineWidth=width*r;c.beginPath();c.arc(0,0,r*k,0,TAU);c.stroke()
 }
 for(let i=0;i<96;i++){
  c.rotate(TAU/96);c.save();c.translate(0,-r*.916);c.scale(i%4?.011*r:.034*r,i%4?.011*r:.038*r);c.rotate(.785);c.fillRect(-.72,-.72,1.44,1.44);c.restore()
 }
 c.restore()
}
function fireworks(c,x,y,width,t,idx){
 if(t<0||t>1.5)return;
 c.save();c.translate(x,y);c.globalCompositeOperation='lighter';
 const color=['#ffce59','#ff597f','#54f1ff'][idx%3];
 const r=width*(1-pow(1-clamp(t/1.7),3));
 haze(c,0,0,width*.48,color+'49');
 for(let i=0;i<55;i++){
  const a=i*2.399+idx,v=r*(.44+.56*seeds[i][0]),cx=cos(a)*v,cy=sin(a)*v+.18*width*t*t;
  c.globalAlpha=clamp(1.4-t)*(seeds[i][1]+.25)*.78;
  c.strokeStyle=color;c.lineWidth=1+seeds[i][2]*1.3;
  c.beginPath();c.moveTo(cx*.76,cy*.76);c.quadraticCurveTo(cx*.9,cy*.89-t*t*width*.028,cx,cy);c.stroke();
  c.fillStyle='#fff4bd';c.fillRect(cx,cy,2,2)
 }
 c.restore()
}
function backdrop(c,t,w,h,u,d){
 const end=t-5.16,win=end>=0||(!d.triple&&d.gross>0),y=h*(end>=0?.381:.46);
 const spin=t>=1.34&&t<3.86,react=t>=3.86&&t<5.16;
 c.fillStyle=spin?gradient(c,0,h,'#050820','#092e43','#00373c','#050720'):gradient(c,0,h,'#100418','#38102d','#17081b','#080414');c.fillRect(0,0,w,h);
 // Pleated theatre curtains, interrupted by moving cones of light.
 for(let i=0;i<44;i++){
  const x=w*i/44,k=.5+.5*sin(i*5.07);
  c.fillStyle=(spin?'rgba(0,132,158,':'rgba(218,18,66,')+(.06+k*.25)+')';
  c.beginPath();c.moveTo(x,0);c.lineTo(x+w*.021,0);c.lineTo(w*.5+(x-w*.47)*1.9,h);c.lineTo(w*.5+(x-w*.5)*1.9,h);c.fill()
 }
 if(react){
  c.fillStyle=gradient(c,0,h,'#170d28','#175573','#110e32');
  c.beginPath();c.moveTo(w*.5+h*.051,0);c.lineTo(w,0);c.lineTo(w,h);c.lineTo(w*.5-h*.051,h);c.fill();
  c.strokeStyle='#ffd782';c.lineWidth=u*.009;c.stroke()
 }
 haze(c,w/2,y,u*.85,spin?'#04d1baaf':react?'#fda8526b':win?'#ff7402ff':'#fa233899');
 c.save();c.translate(w/2,y);
 c.save();c.rotate(t*.11);c.fillStyle=win?'#ffbb3e39':'#ff5c6d26';
 for(let j=0;j<48;j++){c.rotate(TAU/48);c.beginPath();c.moveTo(0,0);c.lineTo(-u*.06,h+w);c.lineTo(u*.07,h+w);c.fill()}c.restore();
 if(!react){
  wreath(c,u*(.596+.045*cos(t*1.73)),.21*t);wreath(c,u*.797,-t*.092);
 }else{
  c.fillStyle='#ffebbe4a';
  for(const [a,b,k] of seeds){
   c.rotate(a*TAU);
   const r=u*(.47+.45*frac(k-t*1.6));c.beginPath();c.moveTo(0,r);c.lineTo(-u*.012,h);c.lineTo(u*.013,h);c.fill()
  }
 }
 c.restore();
 c.save();c.globalCompositeOperation='lighter';
 for(const s of [-1,1]){
  const x=w*.5+u*.48*s;
  c.fillStyle=gradient(c,0,h*.89,'#fff7c655','#ffb85b14','#842d6000');
  const dir=w*.5+sin(t*1.83+s)*u*.42;
  c.beginPath();c.moveTo(x,0);c.lineTo(dir-u*.16,h*.98);c.lineTo(dir+u*.16,h*.98);c.closePath();c.fill();
  haze(c,x,0,u*.23,'#ffbd57ba')
 }
 for(let i=0;i<83;i++){
  const [a,b,k]=seeds[i],x=w*frac(a+t*.019),y=h*frac(b-t*(.055+k*.14)),size=u*(.002+.01*k*k);
  c.globalAlpha=.2+.6*sin(i+t*4)**2;
  c.fillStyle='#ffcc7099';c.beginPath();c.arc(x,y,size,0,TAU);c.fill();
  if(i%7===0)star(c,x,y,size*3)
 }
 c.restore();
 if(end>=0)for(let j=0;j<7;j++){
  const s=j%2?1:-1;
  fireworks(c,w/2+s*u*(.32+.16*sin(j)),h*(.21+.33*seeds[j][0]),u*.36,end-j*.46,j)
 }
}
function type(c,text,x,y,size,width,shine=true){
 c.save();c.translate(x,y);c.textAlign='center';c.textBaseline='middle';
 c.font='900 '+size+'px Georgia,"Times New Roman",serif';
 c.scale(Math.min(1,width/c.measureText(text).width),1);
 c.lineJoin='round';c.lineWidth=size*.077;c.strokeStyle='#3a0a18';c.shadowColor='#200413';c.shadowBlur=size*.27;
 c.strokeText(text,0,size*.047);c.shadowBlur=0;
 c.fillStyle='#a34a0f';c.fillText(text,0,size*.044);
 c.fillStyle=shine?gradient(c,-size*.39,size*.34,'#fff8ce','#ffe190','#fff9d1','#ed9423','#ffdf80','#fffbdc'):'#fff3cc';
 c.fillText(text,0,0);c.restore()
}
function small(c,text,x,y,size,limit){
 c.save();c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff1bf';c.font='bold '+size+'px sans-serif';c.shadowColor='#190415';c.shadowBlur=6;
 c.fillText(text,x,y,limit??c.canvas.width);c.restore()
}
function crest(c,x,y,u){
 c.save();c.translate(x,y);c.scale(u,u);
 c.lineWidth=.003;c.strokeStyle='#ffd78b';
 for(const s of [-1,1]){
  c.save();c.scale(s,1);
  for(let i=0;i<3;i++){c.beginPath();c.moveTo(.085,.013*i);c.lineTo(.29-.041*i,.013*i);c.stroke()}
  star(c,.32,0,.021);c.restore()
 }
 c.fillStyle=gradient(c,-.05,.05,'#fffcd7','#feae39','#ffde7c');c.beginPath();
 c.moveTo(-.052,.027);c.lineTo(-.071,-.033);c.lineTo(-.032,-.005);c.lineTo(0,-.059);c.lineTo(.032,-.005);c.lineTo(.071,-.033);c.lineTo(.052,.027);c.closePath();c.fill();
 c.fillRect(-.052,.032,.104,.007);star(c,0,-.063,.017);c.restore()
}
function front(c,t,w,h,u,d){
 const end=t-5.16,x=w/2,scale=Math.min(w,h*.69),stamp=end>=0;
 c.clearRect(0,0,w,h);
 c.fillStyle=gradient(c,0,h,'#090010ab','#16001b00','#34021800','#19041700','#08020ed9');c.fillRect(0,0,w,h);
 if(stamp){
  for(let i=0;i<120;i++){
   const [a,b,k]=seeds[i],v=end-b*2.5;
   if(v<=0)continue;
   const px=w*(a+.052*sin(i+4*v)),py=h*(-.03+v*(.26+.32*k));
   c.save();c.translate(px,py);c.rotate(i+v*6);
   c.fillStyle=['#ffe699','#ff3867','#f5912e','#82efd8'][i%4];
   c.fillRect(-.006*u,-.012*u,.012*u,.024*u*cos(i+11*v));c.restore()
  }
  const q=smooth(end/.47),y=h*.226;
  c.save();c.globalAlpha=q;c.translate(x,y);c.scale(1.46-.46*q,1.46-.46*q);
  crest(c,0,-h*.074,scale*.86);type(c,d.jack?'JACKPOT':'BIG WIN',0,0,scale*.155,scale*.918);
  c.restore();
  c.save();c.globalCompositeOperation='lighter';
  const flare=frac(end*.56);
  star(c,x+scale*(flare-.5)*.85,y+sin(flare*TAU)*.027*scale,scale*.046);
  for(let i=-1;i<=1;i++){
   const b=sin(t*4+i*1.95)**6,px=x+u*(i*.292-.09),py=h*.384-u*.145;
   haze(c,px,py,u*.107,'#ffb02d48');star(c,px,py,u*.055*b)
  }c.restore();
  const a=smooth((end-.66)/.39);
  c.save();c.globalAlpha=a;
  c.fillStyle=gradient(c,h*.666,h*.965,'#17031200','#1c0315ed','#140414ef','#12041400');c.fillRect(0,h*.666,w,h*.31);
  const amount=Math.round(d.gross*(1-(1-clamp((end-.74)/1.86))**3));
  small(c,d.demo?'大当たり演出  ・  試写':'払 い 戻 し',x,h*.747,.039*scale);
  type(c,fmt(amount),x,h*.821,scale*.174,scale*.875);
  small(c,d.demo?'チップの増減なし':d.triple+' ライン揃い　／　収支 '+signed(d.net),x,.897*h,.036*scale);
  c.restore()
 }else if(t<1.34){
  c.save();c.globalAlpha=smooth(t/.37);
  type(c,'ZOO CASINO',x,h*.731,scale*.085,scale*.85);
  small(c,'◆    M I D N I G H T    ◆',x,h*.787,scale*.03);
  c.restore();
  star(c,x+u*.201,h*.46-u*.20,u*.086*sin(t*PI)**4)
 }else if(t<3.86){
  const y=h*.289,lit=[2.02,2.57,3.32].filter(v=>t>=v).length;
  small(c,'◆   Z O O   C A S I N O   ◆',x,y-h*.039,.034*scale);
  type(c,'ROYAL  SPIN',x,y+.013*h,.091*scale,.86*scale);
  for(let j=0;j<3;j++){
   const px=x+(j-1)*u*.112,py=h*.692;
   c.fillStyle=j<lit?'#ffffc1':'#38122e';c.strokeStyle='#ffd58c';c.lineWidth=1.6;
   c.beginPath();c.arc(px,py,.018*u,0,TAU);c.fill();c.stroke();
   if(j<lit){haze(c,px,py,u*.068,'#ffbc53e3');star(c,px,py,.043*u)}
  }
 }else{
  const title=d.triple?'!!':d.gross?'CHERRY':'MISS';
  if(!d.triple){
   type(c,title,x,h*.222,scale*.138,scale*.84);
   if(!d.gross&&d.rival)small(c,'オンダス　大当たり',x,h*.294,scale*.039);
   type(c,signed(d.net),x,h*.785,scale*.116,scale*.8,false)
  }else{
   for(let i=0;i<2;i++){
    const a=smooth((t-3.86-.17*i)/.24);
    c.save();c.translate(x+(i?1:-1)*u*.276,h*.238);c.rotate(i?.19:-.16);c.scale(a,a);
    type(c,title,0,0,scale*.165,scale*.34);c.restore()
   }
  }
 }
 if(!d.reduced){
  for(const at of d.triple?[1.36,3.86,5.16]:[]){
   const a=clamp(1-Math.abs(t-at)/.17);
   if(a>0){c.fillStyle='rgba(255,226,155,'+a*.78+')';c.fillRect(0,0,w,h)}
  }
 }
 const dim=1-smooth(Math.min((t-d.from)/.155,(d.until-t)/.25));
 if(dim>0){c.fillStyle='rgba(19,2,13,'+dim+')';c.fillRect(0,0,w,h)}
}
export function shot(s,demo=false){
 const stops=demo?[0,0,0]:s.sl.stops.slice(),stake=demo?30:s.result.stake;
 const {grid,wins,gross}=slotLines(stops,stake);
 const triples=grid.map((r,i)=>r.every(v=>v===r[0])?i:-1).filter(i=>i>=0);
 const jackpot=triples.find(i=>grid[i][0]==='seven'),jack=jackpot!==undefined;
 return {stops,grid,wins,line:jackpot??triples[0]??1,triple:triples.length,jack,demo,gross:demo?gross:s.result.gross,net:demo?gross-stake:s.result.net,rival:!demo&&s.result.rivalWin,
  from:jack?0:triples.length?1.37:3.86,until:jack?9.58:triples.length?8.67:5.155,rate:jack?1:triples.length?1.37:1}
}
const cues=[[.12,'toss'],[.74,'ting'],[1.37,'sweep'],[2.02,'lock1'],[2.57,'lock2'],[3.32,'lock3'],[3.87,'react'],[5.16,'fanfare'],[5.64,'cymbal'],[7.76,'resolve']];
export function film(world){
 const tables=tableTheatre(world,{gradient,haze,star,wreath,fireworks,small,type,crest});
 let render;
 const el=$('show'),bg=$('stageBack'),fg=$('stageFX'),view=$('view');
 let d,now,lastFrame,restoreFocus,anchor;
 function start(s,demo){
  d=s.scene==='sl'?shot(s,demo):tableShot(s,demo);
  el.dataset.game=s.scene;
  $('filmWatch').hidden=true;
  if(!d.kind)render??=stage(world);
  el.setAttribute('aria-label',({rl:'ルーレット',bj:'ブラックジャック',sl:'スロット'})[s.scene]+'ムービー');
  $('remoteFilm').hidden=true;
  d.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  now=d.from;lastFrame=-1;
  restoreFocus=document.activeElement;anchor=view.nextSibling;
  $('previewTag').hidden=!demo;el.hidden=false;el.insertBefore(view,fg);
  $('play').inert=true;$('overlay').inert=true;$('cut').focus({preventScroll:true});
  if(!d.kind&&!d.triple)sound(d.gross?'push':'lose');
  draw()
 }
 function draw(){
  const W=fg.clientWidth,H=fg.clientHeight;if(!W||!H)return;
  const r=Math.min(devicePixelRatio||1,2,Math.sqrt(1320000/(W*H)));
  const w=Math.round(W*r),h=Math.round(H*r),u=Math.min(w,h*6.72/8.9);
  for(const a of [bg,fg])if(a.width!==w||a.height!==h){a.width=w;a.height=h}
  if(d.kind)d.cutIn=el.classList.contains('withTrick');
  if(d.kind)return tables(bg.getContext('2d'),fg.getContext('2d'),w,h,u,now,d);
  const t=d.reduced?(d.triple?8.18:4.48):now;
  backdrop(bg.getContext('2d'),t,w,h,u,d);
  render(t,d,w,h);
  front(fg.getContext('2d'),t,w,h,u,d)
 }
 function stop(){
  if(!d)return;marquee();
  $('remoteFilm').hidden=true;$('room').insertBefore(view,anchor);el.hidden=true;
  $('play').inert=false;$('overlay').inert=false;d=null;
  restoreFocus?.focus?.({preventScroll:true})
 }
 return {start,stop,get active(){return !!d},get live(){return !!d?.live},tick(dt,g){
  const prev=now;now+=Math.min(dt,.11)*d.rate;
  if(d.live){
   if(!g.s.rl)return false;
   if(g.playing)now=Math.min(R.spinDuration,g.s.age-d.rl.start);
   else if(prev<R.spinDuration)now=R.spinDuration+.001;
   d.hasRemote=!g.requirement('remote');
   d.gaze=(g.lookingAway?'よそ見':times[g.gaze])+(g.warning?' ・ 振り向く…':'');
   const remote=$('remoteFilm');remote.hidden=!d.hasRemote;
   const watch=$('filmWatch');
   watch.hidden=!g.playing||!(d.hasRemote||el.classList.contains('withTrick'));
   if(!watch.hidden&&watch.dataset.gaze!==d.gaze){
    watch.dataset.gaze=d.gaze;
    watch.textContent='ガルおじ　'+d.gaze;
    watch.classList.toggle('danger',g.gaze===3||g.warning)
   }
   if(d.hasRemote)remote.classList.toggle('danger',g.gaze===3)
  }
  if(d.reduced&&!d.kind)return now-d.from<(d.triple?1.9:1.05);
  if(d.reduced&&!d.live&&d.kind)return now-d.from<1.93;
  if(d.kind)tableSound(d,prev,now);
  if(now>=d.until)return false;
  if(d.triple){
   for(const [at,key] of cues)if(at>=prev&&at<now)sound(key);
   if(Math.floor(now*9)!==Math.floor(prev*9)&&now>5.96&&now<7.73)sound('count')
  }
  if(now-lastFrame>=(world.cpu?.057:.023)){draw();lastFrame=now}
  return true
 }}
}
