import {seaHeight,seaSmooth,breakerHeight,breakerCenter} from './sea-state.mjs';
const {sin,cos,atan,atan2,exp,PI}=Math;
const impacts=[1.20,4.00,7.18,10.38,13.75,16.60,20.13,23.35,26.32], cycle=28.93;
const banks=[-1,1,1,-1,1,-1,-1,1,-1],surge=[1,.86,1.12,.92,1.07,.98,1.10,.90,1.02];
const cap=(n,a,b)=>Math.min(b,Math.max(a,n));
export const KRAKEN_LANE_SCALE=7;
export const krakenLaneX=n=>KRAKEN_LANE_SCALE*cap(Number(n)||0,-1,1);
export function krakenWaveAt(time=0){
 const full=Math.max(0,Number(time)||0);
 let set=Math.floor(full/cycle),t=full-set*cycle,i=0;
 while(i<impacts.length-1&&t>(impacts[i]+impacts[i+1])*.5)i++;
 if(i===impacts.length-1&&t>(impacts[i]+cycle+impacts[0])*.5){set++;t-=cycle;i=0;}
 const age=t-impacts[i],side=banks[i]*(set%2?-1:1),strength=surge[i];
 const previous=i>0?impacts[i-1]:impacts.at(-1)-cycle;
 const next=i+1<impacts.length?impacts[i+1]:cycle+impacts[0];
 const inEdge=(previous-impacts[i])*.5,outEdge=(next-impacts[i])*.5;
 const gain=seaSmooth(inEdge,-.81,age)*(1-seaSmooth(.66,outEdge,age))*seaSmooth(0,.53,full);
 return {id:set*impacts.length+i,age,side,strength,
  z:-1.25+age*9.4,skew:side*(.50+(i%3)*.072),amplitude:(2.24+.24*(i%3)/2)*strength*gain};
}
export function krakenWater(x,z,t,wave){
 return seaHeight(x,z,t,1)+breakerHeight(x,z,wave);
}
export function createKrakenHelm(){
 let lastAge=null,xPrior=0,vSide=0,yaw=0,roll=0,heave=0,pitch=0,cueId=-1,stored=null;
 function clear(){lastAge=null;xPrior=vSide=yaw=roll=heave=pitch=0;cueId=-1;stored=null;}
 function step(state,time,dt){
  if(state.phase!=='kraken'){
   if(state.end?.id==='sunk'&&stored)return {...stored,slam:false,active:false};
   clear();return null;
  }
  const age=Math.max(0,Number(state.phaseTime)||0),q=cap(Number(dt)||0,0,.23);
  if(lastAge!=null&&age<lastAge-.001)clear();
  if(lastAge!=null&&Math.abs(age-lastAge)<1e-8)return stored?{...stored,slam:false}:null;
  const x=krakenLaneX(state.steer),wave=krakenWaveAt(age);
  const rebase=lastAge==null;
  const diff=Math.max(1/240,rebase?q:age-lastAge);
  const raw=rebase?0:cap((x-xPrior)/diff,-15.4,15.4);
  vSide+=(raw-vSide)*(1-exp(-7.7*q));
  const desiredYaw=-cap(atan2(vSide,20.8),-.51,.51);
  yaw+=(desiredYaw-yaw)*(1-exp(-8.1*q));
  const s=sin(yaw),c=cos(yaw);
  const h=(dx,dz)=>krakenWater(x+c*dx+s*dz,-s*dx+c*dz,time,wave);
  const bow=h(0,-5.1),fore=h(0,-2.3),mid=h(0,0),aft=h(0,3.4);
  const left=(h(-2.4,-2.6)+h(-2.4,1.4))*.5,right=(h(2.4,-2.6)+h(2.4,1.4))*.5;
  const energy=wave.amplitude*(1-seaSmooth(1.8,10.5,Math.abs(breakerCenter(x,wave))));
  const crossing=breakerCenter(x+2.2*wave.side,wave);
  const slam=cueId!==wave.id&&wave.amplitude>.94&&crossing>=-4.2&&crossing<.28&&age>.23;
  if(slam)cueId=wave.id;
  const strike=state.krakenStrike,impactAge=age-(strike?.phaseAt??-3);
  const struck=strike?.lanes?.find(q=>q.hit), impactSide=struck?.side||0;
  const shock=impactSide&&impactAge>=-.021?
   seaSmooth(-.025,.075,impactAge)*exp(-2.7*Math.max(0,impactAge))*cos(impactAge*12.0):0;
  const bounce=impactSide&&impactAge>=0?exp(-4.0*impactAge)*sin(impactAge*9.8):0;
  // The same surface that appears under the hull tilts both ends and the
  // port and starboard waterlines. The short inward bank comes from the helm.
  const bowTilt=cap(atan((bow-aft)/7.9)*1.12-shock*.159,-.27,.30);
  const waveBank=cap(atan((right-left)/4.8)*1.23,-.30,.30);
  const settleRoll=wave.side*.056*energy*sin(wave.age*5.4+.62);
  const rudderBank=-vSide*.0125;
  const rollTarget=cap(waveBank+rudderBank+settleRoll-impactSide*shock*.32,-.46,.46);
  const yTarget=cap((.22*bow+.32*fore+.31*mid+.15*aft+.94)*.91-.45*bounce,-.78,1.83);
  heave+=(yTarget-heave)*(1-exp(-5.7*q));pitch+=(bowTilt-pitch)*(1-exp(-6.9*q));roll+=(rollTarget-roll)*(1-exp(-6.8*q));
  xPrior=x;lastAge=age;
  stored={active:true, x,z:-.30*heave,y:heave,yaw,pitch,roll,vSide,wave,slam,
   splash:cap(.44*energy*(1-seaSmooth(1.3,7.1,Math.abs(crossing)))+.46*Math.abs(bounce),0,1),
   slamSide:wave.side,slamStrength:cap(wave.strength*.84,.65,1)};
  return stored;
 }
 return {step,reset:clear};
}
