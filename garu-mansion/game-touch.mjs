// Game buttons own their touch activation. iOS may not deliver a useful
// second tap if the first tap was already accepted as a native zoom gesture.
const directButtons=new WeakSet();
export const useDirectPress=button=>directButtons.add(button);
const NEAR=44,MAX_GAP=450,MAX_HOLD=420,MAX_MOVE=12;
export function bindGameTapZoom(shell){
 const buttons=new Map();
 let down=null,prior=null;
 const buttonFor=e=>e.target?.closest?.('button');
 const close=(a,b,limit)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)<=limit;
 const clear=()=>{down=prior=null;buttons.clear();};
 const point=(t,e)=>({id:t.identifier,clientX:t.clientX,clientY:t.clientY,time:e.timeStamp});
 function start(e){
  const button=buttonFor(e),changed=Array.from(e.changedTouches??[]),t=changed[0];
  if(button)for(const touch of changed)buttons.set(touch.identifier,{...point(touch,e),button,moved:false});
  if(e.touches?.length!==1||changed.length!==1||!t){down=prior=null;return;}
  down=point(t,e);
 }
 function move(e){
  for(const t of Array.from(e.changedTouches??[])){
   const b=buttons.get(t.identifier);if(b&&!close(t,b,MAX_MOVE))b.moved=true;
  }
  if(!down)return;
  const t=e.touches?.[0];
  if(e.touches.length!==1||!t||t.identifier!==down.id||!close(t,down,MAX_MOVE))down=prior=null;
 }
 function end(e){
  const changed=Array.from(e.changedTouches??[]);
  let onButton=false;
  for(const t of changed){
   const b=buttons.get(t.identifier);if(!b)continue;
   buttons.delete(t.identifier);onButton=true;
   if(!e.cancelable)continue;
   // Block the native action on *every* button release, even the first of
   // a pair and even while a different finger is holding the joystick.
   e.preventDefault();
   if(!directButtons.has(b.button)&&!b.button.disabled&&!b.moved&&close(t,b,MAX_MOVE)){
    // These controls normally use click. Pointer-driven attack and guard
    // buttons have already fired and must never receive an extra click.
    b.button.click();
   }
  }
  const t=changed[0];
  if(!t||e.touches?.length||!down||down.id!==t.identifier||!close(t,down,MAX_MOVE)||
     e.timeStamp-down.time>MAX_HOLD){down=prior=null;return;}
  const current=point(t,e);down=null;
  // A tap can hide or replace its own target (pause/resume for example).
  // The zoom recognizer cares about screen position, not DOM identity.
  if(!onButton&&prior&&current.time>=prior.time&&current.time-prior.time<=MAX_GAP&&
     close(current,prior,NEAR)&&e.cancelable)e.preventDefault();
  prior=current;
 }
 function cancel(e){
  for(const t of Array.from(e.changedTouches??[]))buttons.delete(t.identifier);
  down=prior=null;
 }
 const required={capture:true,passive:false},passive={capture:true,passive:true};
 const dbl=e=>{if(e.cancelable)e.preventDefault();};
 shell.addEventListener('touchstart',start,passive);
 shell.addEventListener('touchmove',move,passive);
 shell.addEventListener('touchend',end,required);
 shell.addEventListener('touchcancel',cancel,passive);
 shell.addEventListener('dblclick',dbl,required);
 return ()=>{
  shell.removeEventListener('touchstart',start,true);
  shell.removeEventListener('touchmove',move,true);
  shell.removeEventListener('touchend',end,true);
  shell.removeEventListener('touchcancel',cancel,true);
  shell.removeEventListener('dblclick',dbl,true);
  clear();
 };
}
