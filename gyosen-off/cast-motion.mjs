// Pose the rod in camera space; the line leaves the tip once, then travels in 3D.
export const castRelease=.27, castSplash=.88;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
export function castMotion(t) {
  if(t<.22){const u=ease(t/.22);return {pitch:1.42*u,lift:.39*u,reach:.15*u,roll:.24*u};}
  if(t<.43){const u=ease((t-.22)/.21);return {pitch:mix(1.42,-.37,u),lift:mix(.39,.12,u),reach:mix(.15,-.29,u),roll:mix(.24,-.22,u)};}
  const u=1-ease((t-.43)/.39);
  return {pitch:-.37*u,lift:.12*u,reach:-.29*u,roll:-.22*u};
}
export const castArcHeight=reach=>mix(2.05,3.25,clamp((reach-12.2)/13.8));
export const castArrival=reach=>mix(castSplash,1.12,clamp((reach-12.2)/13.8));
export function floatFlight(t,reach=12.2) {
  const u=clamp((t-castRelease)/(castArrival(reach)-castRelease));
  return {u,arc:castArcHeight(reach)*4*u*(1-u)};
}
export function biteTug(t) {
  // The second pull holds the orange float under the surface.
  t=Math.max(0,t);
  const double=Math.exp(-((t-.11)**2)/.008)+.88*Math.exp(-((t-.38)**2)/.023);
  return clamp(double*.65 + .46*(1-Math.exp(-t*13)) + .14*Math.sin(t*13)*(1-Math.exp(-t*9)));
}
