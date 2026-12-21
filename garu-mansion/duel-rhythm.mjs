// One accepted action, one point of contact. Pitch and direction come
// from the action, never from an automatic sequence on a timer.
const engage={index:0,x:.23,y:-.045,release:.118,end:.228};
const deflect={index:1,x:-.19,y:.115,release:.102,end:.208};
const overhead={...deflect,x:.155,y:.215};
const reply={index:2,x:.035,y:-.065,release:.155,end:.238};
export function contactFor(b){
 if(b?.kind==='bind')return engage;
 if(b?.kind==='perfect'||b?.kind==='parry')return b.pattern==='slow'?overhead:deflect;
 if((b?.kind==='counter'||b?.kind==='guardBreak')&&
    (b.opening==='guard'||b.opening==='reversal'))return reply;
 return null;
}
export const contactDelay=kind=>kind==='counter'||kind==='guardBreak'?.126:
 kind==='bind'||kind==='perfect'||kind==='parry'?.062:0;
const step=t=>t<=0?0:t>=1?1:t*t*(3-2*t);

// Preserve the original contact and impulse times on an in-progress save.
export const strikeTime=b=>b.from==null?0:b.kind==='counter'&&b.opening==='guard'?.073:contactDelay(b.kind);
export function strikeStamp(b){
 if(!b||b.age>=1||b.age<strikeTime(b))return null;
 // A real collision may add one thud, never another blade note.
 return b.seq*2+(b.shove?.wall?1:0);
}
export function crossingPose(b){
 const q=contactFor(b);
 if(!q)return null;
 const at=strikeTime(b);
 const lock=(at?step(b.age/at):1)*(1-step((b.age-q.release)/(q.end-q.release)));
 return {x:q.x,y:q.y,lock};
}
export const shoveAt=b=>b.kind==='hit'?.061:b.kind==='counter'?.265:contactDelay(b.kind)+.043;
export function shoveTrack(b,t){
 const k=Math.min(1,Math.max(0,(t-shoveAt(b))/(b.kind==='counter'?.177:.272)));
 return 1-(1-k)**2;
}
