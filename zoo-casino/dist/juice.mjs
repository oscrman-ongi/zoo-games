// Feel of play at the three tables. Reads the state after each redraw, compares
// it with the previous one and animates only what changed. It never changes the
// rules, the reel speed or the odds.
import {$,coin} from './ui.mjs';
import {symbols,total,toColor,clamp} from './rules.mjs';
import {sound} from './audio.mjs';
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const {random,sin,cos,PI}=Math;
export function reachRows(stops){
 const held=stops.map((v,i)=>[v,i]).filter(([v])=>v!==null);
 if(held.length!==2)return null;
 const rows=[-1,0,1].filter(d=>{const [a,b]=held.map(([v])=>symbols[(v+d+12)%12]);return a===b})
  .map(d=>({row:d+1,name:symbols[(held[0][0]+d+12)%12]}));
 return rows.length?{reel:stops.indexOf(null),rows,tier:rows.some(r=>r.name==='seven')?2:rows.some(r=>['bar','gem','bell'].includes(r.name))?1:0}:null
}
export function juice(world){
 const host=$('game'),cv=document.createElement('canvas');cv.id='sparks';host.append(cv);
 new Image().src='./art/band-blur.png';
 const c=cv.getContext('2d');let parts=[],W=0,H=0,last=0,drawn=false;
 let old={},reach=null,nextBeat=0,rounds=-1;
 const box=el=>{const r=el.getBoundingClientRect(),o=host.getBoundingClientRect();return {x:r.left-o.left,y:r.top-o.top,w:r.width,h:r.height,cx:r.left-o.left+r.width/2,cy:r.top-o.top+r.height/2}};
 const add=p=>{if(parts.length<240)parts.push({t:0,...p})};
 function sparks(x,y,n,power=1,hue=0){
  if(calm())return;
  for(let i=0;i<n;i++){const a=random()*2*PI,v=(70+random()*230)*power;add({k:0,x,y,vx:cos(a)*v,vy:sin(a)*v-60*power,life:.3+random()*.4,g:520,s:1+random()*1.9,col:hue?['#fff','#9ff','#6cf'][i%3]:['#fff8d0','#ffd35a','#ff8f2c'][i%3]})}
 }
 function fountain(x,y,n,w=40){
  if(calm())return;
  for(let i=0;i<n;i++)add({k:1,x:x+(random()-.5)*w,y,vx:(random()-.5)*330,vy:-(330+random()*430),life:1.7,g:1150,s:7+random()*6,r:random()*6,vr:6+random()*9,delay:i*.022})
 }
 const ring=(x,y,s,col='#ffdc7a')=>{if(!calm())add({k:2,x,y,life:.5,s,col})};
 function paint(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;
  if(!parts.length){if(drawn){c.clearRect(0,0,cv.width,cv.height);drawn=false}return}
  const d=Math.min(2,devicePixelRatio||1),w=host.clientWidth,h=host.clientHeight;
  if(W!==w||H!==h||cv.width!==Math.round(w*d)){W=w;H=h;cv.width=Math.round(w*d);cv.height=Math.round(h*d)}
  c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,w,h);drawn=true;c.lineCap='round';
  parts=parts.filter(p=>{
   if(p.delay>0){p.delay-=dt;return true}
   p.t+=dt;if(p.t>=p.life||p.y>h+30)return false;
   const k=p.t/p.life;
   if(p.k===2){c.globalAlpha=(1-k)**1.6;c.strokeStyle=p.col;c.lineWidth=1+5*(1-k);c.beginPath();c.arc(p.x,p.y,p.s*(.35+.9*(1-(1-k)**3)),0,2*PI);c.stroke();return true}
   p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
   if(p.k===0){c.globalCompositeOperation='lighter';c.globalAlpha=1-k*k;c.strokeStyle=p.col;c.lineWidth=p.s;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.03,p.y-p.vy*.03);c.stroke();c.globalCompositeOperation='source-over';return true}
   const f=cos(p.r+p.vr*p.t),a=Math.max(.13,Math.abs(f));
   c.globalAlpha=clamp((1-k)*5);c.save();c.translate(p.x,p.y);c.rotate(.35*sin(p.r));c.scale(a,1);
   c.fillStyle='#8a4a08';c.beginPath();c.arc(1.6/a,0,p.s,0,2*PI);c.fill();
   c.fillStyle=f>0?'#ffd34e':'#eda326';c.beginPath();c.arc(0,0,p.s,0,2*PI);c.fill();
   c.strokeStyle='#fff3b4';c.lineWidth=1.3;c.beginPath();c.arc(0,0,p.s*.68,0,2*PI);c.stroke();c.restore();return true
  });c.globalAlpha=1
 }
 function callout(text,cls=''){
  for(const e of host.querySelectorAll('.callout'))e.remove();
  const el=document.createElement('div');el.className='callout '+cls;el.setAttribute('role','status');el.innerHTML='<b>'+text+'</b>';
  const t=$('table'),b=box(t);el.style.top=b.y+b.h*(cls.includes('low')?.62:.02)+'px';host.append(el);
  setTimeout(()=>el.remove(),1350)
 }
 const move=(el,frames,o)=>el&&!calm()?el.animate(frames,{easing:'cubic-bezier(.2,.8,.3,1)',...o}):null;
 const jolt=(el,n=3)=>move(el,[{translate:'0 0'},{translate:`${n}px ${n}px`},{translate:`${-n}px ${-n*.5}px`},{translate:`${n*.4}px 0`},{translate:'0 0'}],{duration:210,easing:'linear'});

 // ---- slots
 function slots(g,fresh){
  const s=g.s,a=s.sl,spin=s.phase==='spin',done=s.phase==='result',body=document.querySelector('.slotBody'),glass=document.querySelector('.slotGlass');
  if(!body)return;
  body.classList.toggle('running',spin);
  const reels=[...glass.querySelectorAll('.reel')];
  reels.forEach((el,i)=>el.classList.toggle('moving',spin&&a.stops[i]===null));
  if(spin&&old.phase!=='spin'){jolt(body,4);const l=document.querySelector('.lever');if(l){const b=box(l);sparks(b.cx,b.y+b.h*.7,10,.6)}move($('knob'),[{top:'76%'},{top:'76%',offset:.35},{top:'-4%',offset:.75},{top:'3%'}],{duration:520})}
  const n=a?a.seq.length:0;
  if(!fresh&&a&&n>(old.seq||0)){
   for(const i of a.seq.slice(old.seq||0)){
    const el=reels[i],b=box(el);
    move($('strip'+i),[{translate:'0 1.5%'},{translate:'0 -.75%',offset:.38},{translate:'0 .3%',offset:.7},{translate:'0 0'}],{duration:300,easing:'ease-out'});
    el.classList.add('struck');sparks(b.cx,b.y+2,9,.7);sparks(b.cx,b.y+b.h-2,9,.7);
   }
   jolt(glass,2);world()?.punch(.012)
  }
  const r=spin?reachRows(a.stops):null;
  if(r){
   reels[r.reel].classList.add('reach','tier'+r.tier);
   reels.forEach((el,i)=>{if(i!==r.reel)for(const {row} of r.rows){const m=document.createElement('u');m.className='pairMark';m.style.top=row*100/3+'%';el.append(m)}});
   if(!reach){nextBeat=0;if(r.tier===2)callout('７ チャンス！','hot');else if(r.tier===1)callout('リーチ！')}
  }
  reach=r;world()?.lean(r?[.05,.1,.17][r.tier]:0);
  if(done&&s.result.grid&&s.rounds!==rounds){
   const wins=s.result.wins.map((v,i)=>v?i:-1).filter(i=>i>=0),grid=s.result.grid;
   for(const i of wins){
    const triple=grid[i].every(v=>v===grid[i][0]);
    reels.forEach((el,j)=>{if(!triple&&grid[i][j]!=='cherry')return;const m=document.createElement('u');m.className='hitCell'+(triple?'':' small');m.style.top=i*100/3+'%';m.style.animationDelay=j*90+'ms';el.append(m)})
   }
   const b=box(glass),near=a.stops.length&&!wins.length&&[0,1,2].some(i=>grid[i].filter(v=>v==='seven').length===2);
   if(s.result.net>0){fountain(b.cx,b.y+b.h,Math.min(60,14+s.result.net/60),b.w*.6);ring(b.cx,b.cy,b.w*.5);jolt(body,5)}
   else if(near)callout('おしい！','low cool')
  }
 }
 // ---- blackjack
 function blackjack(g,fresh){
  const s=g.s,a=s.bj,table=$('table');
  if(!a){
   const el=document.querySelector('.betRing'),bet=g.stake,share=bet/Math.max(1,s.chips);
   if(!el)return;
   el.classList.toggle('bold',share>=.5);el.classList.toggle('allin',share>=1&&!s.buff.fake);
   if(!fresh&&old.bet!==bet){
    const from=table.querySelector('.chip.selected')||table.querySelector('.chip');
    toss(from,el,()=>{const b=box(el);ring(b.cx,b.cy,b.w*.62);move(el,[{scale:1},{scale:1.09},{scale:1}],{duration:190})},g.stake);
    if(share>=1&&!s.buff.fake)callout('全額勝負！','hot')
   }
   return
  }
  const groups={dealer:table.querySelectorAll('.hand.dealer .poker'),rival:table.querySelectorAll('.hand.rival .poker')};
  [...table.querySelectorAll('.sweep .hand')].forEach((h,i)=>groups['p'+i]=h.querySelectorAll('.poker'));
  const shoe=table.querySelector('.shoe .poker'),counts={},opening=!old.cards,split=!!old.cards&&'p1' in groups&&!('p1' in old.cards);
  for(const [k,els] of Object.entries(groups)){
   counts[k]=els.length;if(fresh||s.phase==='result'||!shoe)continue;
   const had=opening?0:split&&k[0]==='p'?1:old.cards[k]??0;
   [...els].forEach((el,i)=>{if(i<had)return;const order=opening?i*3+['p0','rival','dealer'].indexOf(k):i-had;fly(el,shoe,order*115)})
  }
  if(a.bribe&&!old.bribe&&!fresh)[...groups['p'+a.active]].forEach((el,i)=>fly(el,shoe,i*120));
  if(!fresh&&a.peek&&!old.peek){const el=groups.dealer[1];move(el,[{scale:'0 1.1'},{scale:'1.12 1.12',offset:.6},{scale:1}],{duration:420});if(el){const b=box(el);sparks(b.cx,b.cy,14,.7,1)}}
  const hand=a.hands[a.active],el=table.querySelectorAll('.sweep .hand')[a.active];
  if(g.playing&&hand&&el){
   const t=total(hand.cards),badge=el.querySelector('.handScore b');badge?.classList.add(t===21?'best':t>=17?'good':t>=12?'risky':'low');
   if(!fresh&&!opening&&old.score!==t)move(badge,[{scale:1},{scale:1.5},{scale:1}],{duration:330,delay:260});
   old.nextScore=t
  }
  if(s.phase==='result'&&s.rounds!==rounds)table.querySelectorAll('.sweep .hand').forEach((h,i)=>{
   const name=a.hands[i].name,won=['勝ち','ブラックジャック'].includes(name);h.classList.add(won?'won':name==='引き分け'?'even':'lost');
   const b=box(h);if(won&&s.result.net>0){ring(b.cx,b.cy,b.w*.7);fountain(b.cx,b.y+b.h*.7,name==='ブラックジャック'?30:16,b.w)}
  });
  return counts
 }
 // A card leaves the shoe face down, turns over in flight and settles.
 function fly(el,shoe,delay){
  if(calm())return;
  const a=box(el),b=box(shoe),dx=b.cx-a.cx,dy=b.cy-a.cy,back=!el.getAttribute('aria-label').includes('伏せ'),z=b.w/a.w;
  const o={duration:430,delay,fill:'backwards'};
  el.animate([{transform:`translate(${dx}px,${dy}px) rotate(9deg) scale(${z})`,opacity:0},{opacity:1,offset:.06},{transform:`translate(${dx*.36}px,${dy*.36-16}px) rotate(-7deg) scale(${back?.04:1.13},1.13)`,offset:.55},{transform:'translate(0,0) rotate(0) scale(1)'}],{...o,easing:'cubic-bezier(.3,.7,.4,1)'});
  if(back){const m=document.createElement('u');m.className='cardBack';el.append(m);const run=m.animate([{opacity:1},{opacity:1,offset:.549},{opacity:0,offset:.55},{opacity:0}],o);run.onfinish=run.oncancel=()=>m.remove()}
  if(delay)setTimeout(()=>{if(el.isConnected)sound('card')},delay+150)
 }
 // ---- roulette
 function toss(from,to,land,value){
  if(calm()||!from||!to){land?.();return}
  const a=box(from),b=box(to),el=document.createElement('div'),v=[1000,500,100,50,10].find(n=>n<=value)||10;
  el.className='tossed';el.innerHTML=coin(v);host.append(el);
  const at=(x,y,s,r)=>`translate(${x}px,${y}px) translate(-50%,-50%) scale(${s}) rotate(${r}deg)`;
  const run=el.animate([{transform:at(a.cx,a.cy,1,0)},{transform:at((a.cx+b.cx)/2,Math.min(a.cy,b.cy)-34,1.18,170),offset:.5},{transform:at(b.cx,b.cy,.5,360)}],{duration:260,easing:'ease-in-out',fill:'forwards'});setTimeout(()=>el.remove(),900);
  run.onfinish=()=>{el.remove();land?.()};run.oncancel=()=>el.remove()
 }
 function roulette(g,fresh){
  const s=g.s,table=$('table'),bets={};
  for(const b of s.bets)bets[b.k]=(bets[b.k]||0)+b.amount;
  if(!s.rl){
   if(!fresh)for(const [k,v] of Object.entries(bets))if(v>(old.bets?.[k]||0)){
    const el=table.querySelector('[data-bet="'+k+'"]');
    toss(table.querySelector('.chip.selected'),el,()=>{if(!el?.isConnected)return;const b=box(el);ring(b.cx,b.cy,Math.min(34,b.w*.7));sparks(b.cx,b.cy,7,.42);move(el.querySelector('b'),[{scale:.3},{scale:1.35},{scale:1}],{duration:230})},v-(old.bets?.[k]||0))
   }
   const go=table.querySelector('[data-a="spin"]');go?.classList.toggle('armed',!!s.bets.length);
  }else if(s.phase==='result'){
   const n=s.rl.target,area=table.querySelector('.wheelArea');
   if(area&&!area.querySelector('.plaque')){
    const p=document.createElement('div');p.className='plaque '+toColor(n);p.innerHTML='<b>'+n+'</b>';area.append(p);
    if(s.rounds!==rounds){move(p,[{scale:0,rotate:'-40deg'},{scale:1.25,rotate:'8deg',offset:.6},{scale:1,rotate:'0deg'}],{duration:460});const b=box(p);sparks(b.cx,b.cy,s.result.net>0?24:8,.8);if(s.result.net>0){const w=box(area);ring(w.cx,w.cy,w.w*.42);fountain(w.cx,w.y+w.h*.86,Math.min(56,16+s.result.net/50),w.w*.5)}}
   }
  }
  old.nextBets=bets
 }
 return {
  after(g){
   const s=g.s,fresh=old.scene!==s.scene;if(fresh){old={};reach=null;world()?.lean(0);if(rounds<0)rounds=s.rounds}
   let cards;
   if(s.scene==='sl')slots(g,fresh);else if(s.scene==='bj')cards=blackjack(g,fresh);else if(s.scene==='rl')roulette(g,fresh);
   if(s.phase==='result')rounds=s.rounds;
   old={scene:s.scene,phase:s.phase,seq:s.sl?s.sl.seq.length:0,cards,bet:g.stake,bribe:s.bj?.bribe,peek:s.bj?.peek,score:old.nextScore,bets:old.nextBets}
  },
  tick(now){
   if(reach&&now>nextBeat){nextBeat=now+[900,640,430][reach.tier];if(reach.tier)sound('beat')}
   paint(now)
  },
  // Leftover sparks must not resume after a film has covered the table.
  clear(){parts=[];for(const e of host.querySelectorAll('.callout,.tossed'))e.remove()},
  reset(){old={};reach=null;rounds=-1;parts=[];world()?.lean(0)}
 }
}
