// Each item has one action; only the engine decides exposure and rewards.
export const swipes={thread:'up',key:'right',screw:'left',drink:'right'};
export function stroke(dir,dx,dy,span){
 const upright=dir==='up',along=upright?-dy:dir==='left'?-dx:dx;
 const across=Math.abs(upright?dx:dy);
 const threshold=Math.min(42,Math.max(23,span*.16));
 return {along,ready:along>=threshold&&along>=across*.67}
}
export function tapChoice(g,id,arg){
 if(swipes[id]||id==='smoke'||g.requirement(id))return null;
 if(id==='swap'){
  const index=Number(arg);
  return Number.isInteger(index)&&g.hand?.cards[index]!=null?{index}:null
 }
 if(id==='magnet')return ['red','black'].includes(arg)&&g.on(arg)?{key:arg}:null;
 return {}
}
// Fingertip is purely visual. Keep touch regions large even with multiple cards.
export const finger='<svg class="demoFinger" aria-hidden="true" viewBox="0 0 48 56"><circle cx="12" cy="11" r="8" stroke="#ffe08b" stroke-width="2.5" fill="#ffc14944"/><path fill="#fff6df" stroke="#52241a" stroke-width="2.2" stroke-linejoin="round" d="M14 33 9 13Q8 6 14 7Q17 7 18 11L22 22Q23 16 29 19Q34 16 38 21Q45 20 45 28L44 38Q43 43 40 46L40 51H21L20 47L7 35Q2 28 9 27Z"/><path d="M22 22 23 26M29 19 30 25M38 21 38 26M21 46H40" stroke="#a37143" stroke-linecap="round" stroke-width="2.1"/></svg>';
