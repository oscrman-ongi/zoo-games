// Two crossed swell trains, with much smaller chop travelling in the same
// wind direction. Angles/periods are shared between rendering and CPU
// samples (fish markers, vessel pose, and the Canvas fallback).
const cap=n=>Math.max(0,Math.min(1,n)), sin=Math.sin,exp=Math.exp;
export function seaSmooth(a,b,x){const q=cap((x-a)/(b-a));return q*q*(3-2*q)}
export function seaHeight(x,z,time,storm=.81){
 const t=((time%2048)+2048)%2048,d=Math.hypot(x,z),q=z-6.7*t;
 const long=.308*sin(.080*x+.145*z-1.19*t)+.166*sin(-.136*x+.093*z-1.47*t+.5);
 const cross=.114*sin(.261*x+.198*z-2.06*t);
 const chop=.063*sin(.54*x+.591*q-1.06*t)+.031*sin(1.105*x+.83*q+.39*t);
 const lift=(long+cross)*(1+.32*storm+seaSmooth(6,39,d)*(.66+.55*storm))+chop*(.79+.51*storm);
 const wash=.23*exp(-Math.abs(Math.abs(x)-(3+Math.max(z+3,0)*.22))*2.1)*seaSmooth(-8,-2,z);
 return lift+wash-.94;
}
export const seaHeightGLSL=`
 float seaHeightAt(vec2 w,float tm,float rough){
  float d=length(w),q=w.y-6.7*tm;
  float dominant=.308*sin(.080*w.x+.145*w.y-1.19*tm)+.166*sin(-.136*w.x+.093*w.y-1.47*tm+.5);
  float crossTrain=.114*sin(.261*w.x+.198*w.y-2.06*tm);
  float chop=.063*sin(.54*w.x+.591*q-1.06*tm)+.031*sin(1.105*w.x+.83*q+.39*tm);
  float lift=(dominant+crossTrain)*(1.+.32*rough+smoothstep(6.,39.,d)*(.66+.55*rough))+chop*(.79+.51*rough);
  float wash=.23*exp(-abs(abs(w.x)-(3.+max(w.y+3.,0.)*.22))*2.1)*smoothstep(-8.,-2.,w.y);
  return lift+wash-.94;
 }`;
export function breakerCenter(x,wave){
 return wave.z+wave.skew*x+.73*Math.sin(x*.173+wave.z*.104)+.22*Math.sin(.49*x-wave.z*.211);
}
export function breakerHeight(x,z,wave){
 const r=z-breakerCenter(x,wave),a=wave.amplitude*(1-seaSmooth(8.5,18,Math.abs(x)));
 const width=r<0?14.5:5.45, crest=exp(-r*r/width);
 const shoulder=.23*exp(-((r+4.4)**2)/25),back=.16*exp(-((r-5.0)**2)/18);
 return a*(crest+shoulder-back);
}
export const breakerGLSL=`
 float breakerCenter(vec2 w,vec4 eventWave){
  return eventWave.x+eventWave.y*w.x+.73*sin(w.x*.173+eventWave.x*.104)+.22*sin(.49*w.x-eventWave.x*.211);
 }
 float breakerAt(vec2 w,vec4 eventWave){
  float r=w.y-breakerCenter(w,eventWave);
  return eventWave.z*(1.-smoothstep(8.5,18.,abs(w.x)))*
   (exp(-r*r/(r<0.?14.5:5.45))+.23*exp(-(r+4.4)*(r+4.4)/25.)-.16*exp(-(r-5.)*(r-5.)/18.));
 }`;
