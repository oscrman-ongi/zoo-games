import {$,coin} from './ui.mjs';
import {clamp,gear} from './rules.mjs';
import {swipes,stroke} from './easy-tools.mjs';
import {unlock} from './audio.mjs';
export function gestures(api){
 let d=null,block=null;
 const clear=()=>{
  if(d?.el?.hasPointerCapture?.(d.id))d.el.releasePointerCapture(d.id);
  if(d?.task&&d.el.isConnected){
   d.el.classList.remove('moving','ready');
   d.el.style.removeProperty('--advance');
   if($('taskHint'))$('taskHint').textContent=gear[d.task][4]
  }
  d=null;$('dragchip').hidden=true;
  if($('knob'))$('knob').style.top='3%';
  if($('power'))$('power').style.transform='scaleX(0)'
 };
 function start(e){
  unlock();
  if(d||!e.isPrimary||e.button!==0)return;
  block=null;
  const el=e.target.closest('[data-task],[data-chip],[data-lever],[data-double],[data-swipe],[data-throw],#view');
  if(!el||el.disabled)return;
  const time=performance.now(),task=el.dataset.task;
  const kind=task?'tool':el.dataset.chip?'chip':el.dataset.lever?'lever':el.dataset.double?'double':el.dataset.swipe?'swipe':el.dataset.throw?'throw':'pan';
  d={id:e.pointerId,el,x0:e.clientX,y0:e.clientY,time,kind,task};
  el.setPointerCapture?.(e.pointerId);
  if(task){el.classList.remove('again');el.classList.add('moving')}
  move(e)
 }
 function move(e){
  if(!d||d.id!==e.pointerId)return;
  const {el,kind,task}=d;if(!el.isConnected){clear();return}
  d.dx=e.clientX-d.x0;d.dy=e.clientY-d.y0;
  if(Math.hypot(d.dx,d.dy)>7)d.drag=true;
  if(kind==='pan'){
   const r=el.getBoundingClientRect();d.x=clamp((e.clientX-r.left)/r.width);d.y=clamp((e.clientY-r.top)/r.height)
  }
  if(kind==='pan'&&d.drag){api.pan(d.dx,d.dy,!d.panning);d.panning=true}
  if(kind==='chip'&&d.drag){
   const c=$('dragchip');if(c.hidden){c.innerHTML=coin(el.dataset.chip);c.hidden=false}
   c.style.left=e.clientX+'px';c.style.top=e.clientY+'px'
  }
  if(kind==='lever'&&$('knob'))$('knob').style.top=3+clamp(d.dy/Math.max(45,el.clientHeight*.48))*80+'%';
  if(kind==='double')el.style.transform='translateY('+clamp(d.dy,-67,0)+'px)';
  if(kind==='swipe')el.style.transform='translateX('+clamp(d.dx,-76,76)+'px)';
  if(!task)return;
  const dir=swipes[task],span=dir==='up'?el.clientHeight:el.clientWidth;
  const {along,ready}=stroke(dir,d.dx,d.dy,span);
  d.ready=ready;
  el.classList.toggle('ready',ready);
  el.style.setProperty('--advance',100*clamp(along/(span*.33))+'%');
  $('taskHint').textContent=ready?'離してOK':gear[task][4]
 }
 function finish(e){
  if(!d||d.id!==e.pointerId)return;
  move(e);if(!d)return;
  const v=d,{el,kind,task,dx,dy,x,y,drag}=v,ms=performance.now()-v.time;
  const to=document.elementFromPoint(e.clientX,e.clientY);
  clear();
  el.style.transform='';
  if(drag||kind==='throw'||task){block=el;e.preventDefault()}
  if(kind==='pan'){if(!drag)api.touch(x,y);else api.flick?.(dx,dy);return}
  if(kind==='throw'){if(ms>=180)api.throwIt(clamp(ms/1050));else api.hint('長押しで力をためてから離そう');return}
  if(!drag&&kind!=='tool')return;
  if(kind==='chip'){
   const spot=to?.closest('[data-bet]'),bet=to?.closest('.bjWait,.livebj #view'),value=Number(el.dataset.chip);
   if(bet||spot)api.drop(value,bet?'deal':spot.dataset.bet);
   else api.perform('chip:'+value)
  }
  if(kind==='lever'&&dy>28)api.perform('pull');
  if(kind==='double'&&dy< -24)api.perform('double');
  if(kind==='swipe'&&Math.abs(dx)>34&&Math.abs(dx)>Math.abs(dy))api.perform('stand');
  if(kind!=='tool')return;
  if(!v.ready){
   el.classList.add('again');
   $('taskHint').textContent='もう一度、'+gear[task][4];
   return
  }
  if(!api.game().requirement(task))api.use(task,.88,{});
  else api.perform('dismiss')
 }
 function click(e){
  if(block&&block.contains(e.target)){block=null;e.preventDefault();return}
  const el=e.target.closest('[data-a]');
  if(el&&!el.disabled){e.preventDefault();api.perform(el.dataset.a)}
  else if(e.target===$('overlay')||e.target.closest('#words'))api.perform(e.target===$('overlay')?'backdrop':'silence')
 }
 function update(now){
  if(d?.kind==='throw'&&$('power'))$('power').style.transform='scaleX('+clamp((now-d.time)/1050)+')'
 }
 document.addEventListener('pointerdown',start);
 document.addEventListener('pointermove',move,{passive:false});
 document.addEventListener('pointerup',finish,{passive:false});
 document.addEventListener('pointercancel',clear);
 document.addEventListener('click',click);
 for(const name of ['dblclick','gesturestart','gesturechange','contextmenu','dragstart','selectstart'])document.addEventListener(name,e=>e.preventDefault(),{passive:false});
 return {update,restart(){clear();}}
}
