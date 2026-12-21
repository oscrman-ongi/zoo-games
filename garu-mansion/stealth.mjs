import {closetAxes} from './closet-view.mjs';
import {SNEAK_SPEED} from './showcase.mjs';
import {galleryY} from './balcony.mjs';

// The stop is in the room, not on top of the camera or inside the cabinet.
// His glove lands on the right-hand leaf. He checks the opposite side first.
const spots=new WeakMap();
export function inspectionSpot(h){
 if(spots.has(h))return spots.get(h);
 const {fx,fz,rx,rz}=closetAxes(h);
 const p={x:h.x+.43*fx-.11*rx,z:h.z+.43*fz-.11*rz};
 spots.set(h,p);return p;
}
export function slipSpot(h,time){
 const {fx,fz,rx,rz}=closetAxes(h);
 return {x:h.x+1.82*fx+1.05*rx,z:h.z+1.82*fz+1.05*rz,yaw:h.yaw-Math.PI+.16,pitch:0,
  slipFrom:{x:h.x+.26*fx+.89*rx,z:h.z+.26*fz+.89*rz,time}};
}
export function slipCamera(shot,s){
 const exit=s.p.slipFrom;
 if(!exit||s.reduceMotion||s.p.upper||s.p.transition)return shot;
 const k=1-ease((s.time-exit.time)/.28);
 return {...shot,x:shot.x+(exit.x-shot.x)*k,z:shot.z+(exit.z-shot.z)*k,y:shot.y-.39*k,yaw:shot.yaw-.42*k};
}
export const searchDuration=n=>n.rage?1.96:2.68;
const ease=t=>t<=0?0:t>=1?1:t*t*(3-2*t);
const ramp=(t,a,b)=>ease((t-a)/(b-a));
const pulse=(t,at)=>ramp(t,at-.072,at)*(1-ramp(t,at,at+.076));
const progress=n=>1-n.hold/searchDuration(n);
export const searching=n=>n.state==='inspect'&&n.inspect!=null&&n.hold>0;
export function canSlip(s){
 const n=s.n;
 if(!searching(n)||s.p.hidden?.index!==n.inspect||n.slipped)return false;
 const t=progress(n);
 return t>=.39&&t<.72;
}
// One simulation clock for the head, glove, handle, audio and input window.
// Pausing, slowing the render cadence or peeking doesn't alter the timing.
export function inspectionPose(n){
 if(!searching(n))return null;
 const t=progress(n),knock=pulse(t,.13)+pulse(t,.265);
 const look=ramp(t,.30,.43)-ramp(t,.69,.80);
 const reach=ramp(t,0,.099)-ramp(t,.275,.38)+ramp(t,.745,.846);
 const turn=ramp(t,.815,.885),pull=ramp(t,.895,1);
 return {look,reach,knock,turn,pull};
}
const beats=[[.13,'knock'],[.265,'knock'],[.815,'latch'],[.895,'creak']];
export function advanceInspection(s,h,dt,emit){
 const n=s.n,previous=progress(n);
 n.hold=Math.max(0,n.hold-dt);
 const t=progress(n);
 n.yaw=h.yaw+1.27*(ramp(t,.30,.43)-ramp(t,.69,.80));
 for(const [at,kind] of beats)if(previous<at&&t>=at)emit(s,kind,h);
}

// Travel, not wall time, advances feet. Aim changes, path stalls, impacts
// and the body-spacing solver are deliberately silent.
export function walkBeat(s,distance,emit){
 const n=s.n;
 if(distance<=0)return;
 const stride=n.state==='chase'?.99:.80;
 const start=n.gait??.5,next=start+distance/stride;
 n.gait=next%2;
 if(Math.floor(start)!==Math.floor(next))emit(s,next>=2?'heelL':'heelR',n);
}
// Match the major finish changes in the villa, screening room and terrace.
// The wet flag comes from the same pool test used to slow movement.
function soleAt({x,z,upper},wet){
 if(upper){
  if(x<22)return 'soleStone';
  if(x<35.75&&Math.abs(z-27.95)<.70||
     Math.abs(x-39.93)<2.88&&Math.abs(z-19.34)<2.74)return 'soleSoft';
  return 'soleWood';
 }
 if(wet)return 'soleWater';
 if(x>=63.25)return z>=22?'soleSoft':z>=11?'soleWood':'soleStone';
 if(x>=57.46&&x<60.5&&z>=11.16&&z<=34.06)return 'soleWood';
 if(x>=11&&x<46.75&&z>=8.25&&z<30.25){
  if(Math.abs(x-41.21)<3.26&&Math.abs(z-23.44)<1.78)return 'soleSoft';
  const centre=x>=22&&x<35.75;
  if(centre===(z<16.5))return 'soleWood';
 }
 return 'soleStone';
}

// Keep head bob, alternating contacts and AI hearing on one odometer. A
// held joystick at a wall, peeking or changing floors cannot generate steps.
// Hearing is in metres; this return value never depends on device mute.
export function playerFootstep(s,distance,speed,wet){
 if(!(distance>0&&speed>0))return 0;
 const stride=.64+.113*Math.min(speed,4.85);
 const start=s.step/Math.PI+.5,end=start+distance/stride;
 s.step=((end-.5)%2)*Math.PI;
 if(Math.floor(start)===Math.floor(end))return 0;
 const kind=soleAt(s.p,wet),right=Math.floor(end)%2===1;
 const quiet=speed<=SNEAK_SPEED,run=speed>4.85*.84;
 s.sound.push({kind,pan:right?.10:-.10,rate:(right?1.033:.973)*(quiet?.91:1),
  power:quiet?.22:run?.65:.47,cutoff:quiet?1250:kind==='soleSoft'?1900:6300});
 // After he wakes up, hard floors give a sprint away from farther out.
 // Quiet movement and floor separation still work as before.
 return run?(kind==='soleSoft'?(s.n?.rage?3.15:2.35):(s.n?.rage?5.6:3.8)):0;
}

const bearings=['↑','↗','→','↘','↓','↙','←','↖'];
const names=['前','右前','右','右後ろ','後ろ','左後ろ','左','左前'];
export function bearing(dx,dz,yaw){
 const side=dx*Math.cos(yaw)+dz*Math.sin(yaw),ahead=dx*Math.sin(yaw)-dz*Math.cos(yaw);
 return Math.hypot(dx,dz)<.24?-1:(8+Math.round(Math.atan2(side,ahead)*4/Math.PI))%8;
}
export function garuBearing(s,eye=s.p){
 if(s.n.state==='away')return null;
 const dir=bearing(s.n.x-eye.x,s.n.z-eye.z,eye.yaw);
 return dir<0?{icon:'◎',name:'同じ方向'}:{icon:bearings[dir],name:names[dir]};
}

export function localCue(s,kind,source,blocked,eye=s.p){
 const {p,n}=s;
 const dx=source.x-eye.x,dz=source.z-eye.z,dist=Math.hypot(dx,dz);
 const foot=kind==='heelL'||kind==='heelR';
 const ear=p.transition?eye.y??0:p.upper?galleryY:0;
 const height=foot?(n.transition?n.y??0:n.upper?galleryY:0):0;
 const gap=(height-ear)/galleryY,otherFloor=Math.abs(gap)>.5;
 const range=(foot?(n.rage?14:12):10)*(otherFloor?.67:1)*(blocked?.78:1);
 if(!foot&&dist>=range)return null;
 const yaw=p.hidden?(p.hidden.roomYaw??p.yaw)+(p.hidden.peekYaw||0):eye.yaw;
 const side=dx*Math.cos(yaw)+dz*Math.sin(yaw);
 const ahead=dx*Math.sin(yaw)-dz*Math.cos(yaw);
 const pan=side/Math.max(.85,dist)*.92;
 const direction=bearing(dx,dz,yaw),arrow=direction<0?'◎':bearings[direction];
 const near=dist<4&&!otherFloor&&!blocked;
 const power=Math.max(0,1-dist/range)**1.25*(otherFloor?.42:1)*(blocked?.47:1)*(foot&&p.hidden?.8:1);
 if(!foot&&power<.045)return null;
 // A very distant real footfall stays audible at a low, panned minimum. It
 // never invents clicks while stationary; the HUD keeps bearing meanwhile.
 return {kind,pan,power:foot?Math.max(otherFloor?.12:.15,power):power,cutoff:otherFloor?720:blocked?870:foot&&p.hidden?1350:ahead<0?1700:5100,
  rate:foot?(n.rage?.83:1)*(kind==='heelL'?.964:1.04):kind==='knock'&&progress(n)>.2?.91:1,
  caption:(otherFloor?(gap<0?'下階':'上階'):foot?n.transition?'階段':near?'足音！':'足音':kind==='knock'?'ノック':'扉')+' '+arrow,near};
}

// Each impact is one short, mono sample. A heel thud followed by the sole
// scuff, a double-resonance wood knock, a pair of brass clicks, and a hinge.
const cache=new WeakMap();
function sample(audio,kind){
 const rate=24000,heel=kind==='heelL'||kind==='heelR';
 const lure=kind.startsWith('lure-');
 const count=Math.round(rate*(lure?(kind==='lure-speaker'?1.08:kind==='lure-plate'?.38:.79):kind==='creak'?.28:kind==='soleWater'?.24:.20));
 const buffer=audio.createBuffer(1,count,rate),pcm=buffer.getChannelData(0);
 let seed=kind==='heelL'?99:731,soft=0;
 for(let i=0;i<count;i++){
  const t=i/rate,phase=t*2*Math.PI;
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const white=seed/2147483648-1;soft+=.22*(white-soft);
  const tone=(hz,d)=>Math.sin(phase*hz)*Math.exp(-t/d);
  let v;
  if(lure){
   const voice=(at,hz,decay)=>{const dt=t-at;return dt<0?0:Math.sin(dt*2*Math.PI*hz)*Math.min(1,dt/.009)*Math.exp(-dt/decay);};
   if(kind==='lure-bell'){
    v=.26*voice(0,1118,.25)+.13*voice(0,3205,.13)+.16*voice(.155,907,.22)+.07*voice(.155,2394,.16);
   }else if(kind==='lure-clock'){
    v=.27*voice(0,523,.105)+.20*voice(.205,392,.15)+.11*voice(.205,784,.12)+.07*voice(.205,1585,.18);
   }else if(kind==='lure-chime'){
    v=.21*voice(0,1760,.18)+.16*voice(.077,1319,.2)+.19*voice(.19,1975,.17)+.09*voice(.28,2637,.17);
   }else if(kind==='lure-speaker'){
    v=.15*(voice(0,392,.17)+voice(.22,523,.16)+voice(.43,493.88,.18)+voice(.65,329.63,.15));
    v*=.92+.08*Math.sin(phase*17);
    v+=.052*soft*Math.min(1,t/.047)*Math.exp(-t/.60);
   }else{
    v=.22*voice(0,149,.031)+.15*voice(.083,139,.085)+.14*soft*Math.min(1,t/.016)*Math.exp(-t/.072)+.078*voice(.13,264,.048);
   }
  }else if(heel){
   const toe=Math.max(0,t-.052);
   // Keep an audible midrange knock on phone speakers above his low thud.
   v=.14*tone(94+43*Math.exp(-t/.016),.039)+.118*tone(172,.029)+.095*tone(348,.026)+
    .17*soft*Math.exp(-t/.035)+.13*soft*Math.min(1,toe/.009)*Math.exp(-toe/.039);
  }else if(kind.startsWith('sole')){
   // Lighter close-miked double contact, with short sole friction. Use
   // one cached clip per material and vary playback rate per foot.
   const toe=Math.max(0,t-.046);
   const scuff=soft*Math.min(1,toe/.013)*Math.exp(-toe/.034);
   if(kind==='soleWater'){
    const splash=Math.min(1,t/.014)*Math.exp(-t/.072);
    v=.09*tone(132,.032)+(.25*soft+.044*white)*splash+
     .035*Math.sin(phase*(427+1330*t))*splash+.092*scuff;
   }else if(kind==='soleSoft'){
    v=.082*tone(197,.024)+.12*soft*Math.exp(-t/.035)+.17*scuff;
   }else{
    const wood=kind==='soleWood';
    v=.103*tone(wood?237:305,.022)+.071*tone(wood?394:940,wood?.032:.011)+
     .089*white*Math.exp(-t/.012)+.14*scuff+
     .07*Math.sin(toe*2*Math.PI*(wood?267:569))*Math.exp(-toe/.017);
   }
  }else if(kind==='knock'){
   v=.20*tone(216,.039)+.11*tone(389,.028)+.08*tone(955,.011)+.10*white*Math.exp(-t/.008);
  }else if(kind==='latch'){
   const echo=Math.max(t-.069,0);
   v=.105*tone(1260,.027)+.08*tone(2218,.016)+.10*tone(460,.018)+
     .11*Math.sin(echo*4900)*Math.exp(-echo/.026);
  }else{
   v=(.115*tone(214+70*t+2*Math.sin(t*92),.24)+.042*tone(428+140*t,.15)+.092*soft)*
     Math.min(1,t/.04)*(.67+.33*Math.sin(phase*32));
  }
  pcm[i]=v*Math.min(1,t/.0018,(count-i-1)/(rate*.023));
 }
 return buffer;
}
export function playLocalCue(audio,cue,playVoice){
 let bank=cache.get(audio);
 if(!bank){bank=Object.create(null);cache.set(audio,bank);}
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
 src.buffer=bank[cue.kind]??=sample(audio,cue.kind);
 if(src.playbackRate)src.playbackRate.value=cue.rate;
 filter.type='lowpass';filter.frequency.value=cue.cutoff;filter.Q.value=.45;
 gain.gain.value=cue.power;
 src.connect(filter);filter.connect(gain);
 if(audio.createStereoPanner){
  const pan=audio.createStereoPanner();pan.pan.value=cue.pan;gain.connect(pan);pan.connect(audio.destination);
  playVoice(src,audio.currentTime,null,filter,gain,pan);
 }else{
  gain.connect(audio.destination);playVoice(src,audio.currentTime,null,filter,gain);
 }
}
