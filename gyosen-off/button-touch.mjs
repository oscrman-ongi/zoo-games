// Cancel native button touch gestures at the first contact, not after Safari
// has already recognized the second tap. Keep ordinary click for mouse/AT.
export function bindButtonTouch(root,{press=()=>null,hit=(x,y)=>root.ownerDocument.elementFromPoint(x,y),now=()=>performance.now()}={}){
 const fingers=new Map(),recent=new WeakMap();
 const cancel={capture:true,passive:false};
 const buttonAt=target=>target?.closest?.('button')??null;
 const visible=b=>root.contains(b)&&!b.disabled&&!b.closest('[hidden],[inert]');
 const prevent=e=>{if(e.cancelable)e.preventDefault();};
 const changed=e=>Array.from(e.changedTouches||[]);
 root.addEventListener('touchstart',e=>{
  for(const t of changed(e)){
   const b=buttonAt(t.target||e.target);
   if(!b||!root.contains(b))continue;
   prevent(e); // Applies to every touch, including disabled buttons and sheets.
   if(!visible(b)||fingers.has(t.identifier))continue;
   fingers.set(t.identifier,{b,x:t.clientX,y:t.clientY,release:press(b,t.identifier),moved:false});
  }
 },cancel);
 root.addEventListener('touchmove',e=>{
  for(const t of changed(e)){
   const f=fingers.get(t.identifier);if(!f)continue;
   prevent(e);
   if(Math.hypot(t.clientX-f.x,t.clientY-f.y)>18)f.moved=true;
  }
 },cancel);
 function finish(e,cancelled){
  const touches=changed(e);
  for(const t of touches){
   const f=fingers.get(t.identifier);
   if(f||buttonAt(t.target||e.target))prevent(e);
   if(!f)continue;
   fingers.delete(t.identifier);
   recent.set(f.b,now());
   if(f.release){f.release();continue;}
   if(cancelled||f.moved||Math.hypot(t.clientX-f.x,t.clientY-f.y)>18||!visible(f.b))continue;
   if(buttonAt(hit(t.clientX,t.clientY))===f.b)f.b.click();
  }
  if(cancelled&&!touches.length)reset();
 }
 function reset(){for(const f of fingers.values())f.release?.();fingers.clear();}
 root.addEventListener('touchend',e=>finish(e,false),cancel);
 root.addEventListener('touchcancel',e=>finish(e,true),cancel);
 root.addEventListener('dblclick',e=>{if(buttonAt(e.target))prevent(e);},cancel);
 root.addEventListener('click',e=>{
  const b=buttonAt(e.target);
  const fromTouch=e.pointerType==='touch'||e.sourceCapabilities?.firesTouchEvents||!e.pointerType;
  if(b&&e.isTrusted&&e.detail>0&&fromTouch&&now()-(recent.get(b)??-Infinity)<480){
   prevent(e);e.stopImmediatePropagation();
  }
 },cancel);
 return {reset};
}
