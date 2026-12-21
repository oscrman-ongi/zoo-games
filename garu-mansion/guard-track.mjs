// One simulation clock for the glove, the streak and the metallic catch.
// Reaction and charge consumption still resolve immediately on input.
export const REFLECT_RATE=1.8,GUARD_CONTACT=.052;
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
// Seconds, shoulder yaw/lift, spine twist/roll/lean, dip, step.
const held=[0,-1.17,.45,.105,.013,-.02,.017,0];
const track=[
 held,
 [.014,-.87,.70,.29,-.16,-.205,.054,-.058],
 [GUARD_CONTACT,-1.64,.51,-.04,.03,-.024,.025,.10],
 [.083,-1.72,.53,-.06,.055,-.02,.012,.13],
 [.178,-2.29,.17,-.38,.25,.021,.046,.08],
 [.270,-2.17,.03,-.29,.17,-.057,.075,-.022],
 [.390,-1.52,.02,-.085,.035,-.091,.047,-.053],
 [.520,...held.slice(1)]
];
export function guardPose(n,c,reduced=false){
 if(n?.state!=='chase'||n.transition||!c||!c.deflect&&!c.bounce)return null;
 // A normal punch owns the glove unless we're actually batting a pulse.
 const ready=c.deflect&&(!n.melee&&!n.meleeFollow||n.rage)?1:0;
 let weight=ready,a=held,b=held,f=0;
 if(c.bounce>0){
  const t=(1-c.bounce)/REFLECT_RATE;
  let j=1;
  while(j<track.length-1&&t>track[j][0])j++;
  a=track[j-1];b=track[j];f=smooth((t-a[0])/(b[0]-a[0]));
  weight=1-(1-ready)*smooth((t-.216)/.283);
 }else if(c.duration){
  weight*=smooth((c.duration-c.left)/.088)*smooth(c.left/.062);
 }
 if(!weight)return null;
 const value=i=>a[i]+(b[i]-a[i])*f,body=weight*(reduced?.12:1);
 // Reduced motion keeps a readable catch without the full-body whip.
 return {weight,ay:held[1]+(value(1)-held[1])*(reduced?.35:1),
  az:held[2]+(value(2)-held[2])*(reduced?.35:1),
  turn:value(3)*body,roll:value(4)*body,lean:value(5)*body,
  dip:value(6)*body,step:value(7)*body};
}
