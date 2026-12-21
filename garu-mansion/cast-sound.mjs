// One short mono source per character cue, routed through the game's bounded
// voice pool. Syllables are original arcade pitch/formant gestures, not speech
// or external audio, so a mute, pause, or reload also silences the tail.
const rate=22050,tau=2*Math.PI,cache=new WeakMap();
const length={visitorChime:1.18,visitorAnswer:.16,visitorJingle:.56,visitorSlash:.45,visitorScream:1.02,
 staffNotice:.18,staffCry:.83,staffQuiet:.35,staffImpact:.24};

function bake(audio,name){
 const clip=audio.createBuffer(1,Math.ceil(rate*length[name]),rate),v=clip.getChannelData(0);
 let seed=25413;
 // A doorbell is two separate bell strikes, not a sliding UI beep. The
 // bright overtones die first; the lower second note resonates longer.
 function bell(at,hz,duration,level,decay){
  const begin=Math.round(at*rate),count=Math.floor(duration*rate);
  for(let i=0;i<count&&begin+i<v.length;i++){
   const t=i/rate,x=tau*t*hz;
   const body=(Math.sin(x)+.12*Math.sin(x*1.004))*Math.exp(-t/decay);
   const bronze=(.31*Math.sin(x*2.075)+.18*Math.sin(x*2.765))*Math.exp(-t/.066);
   const tick=.12*Math.sin(x*4.18)*Math.exp(-t/.016);
   const edge=Math.min(1,t/.0028,(count-i-1)/(rate*.034));
   v[begin+i]+=level*(body+bronze+tick)*edge;
  }
 }
 function note(at,from,to,duration,gain,voice=0){
  const begin=Math.floor(at*rate),count=Math.floor(duration*rate);
  let phase=0,lp=0;
  for(let i=0;i<count&&begin+i<v.length;i++){
   const t=i/rate,u=i/count;
   const f=from+(to-from)*Math.min(1,u*(voice===1?1.5:1));
   const wobble=voice===1?1+.034*Math.sin(tau*t*11):1;
   phase+=tau*f*wobble/rate;
   let sample=Math.sin(phase),env=Math.min(1,i/105)*Math.exp(-5*u);
   if(voice===1){
    // Rounded vowel to bright vowel; audible on a phone at modest volume.
    sample+=.48*Math.sin(2*phase)+(.28+.18*u)*Math.sin(3*phase)+.22*Math.sin(5*phase);
    env=Math.min(1,i/225)*Math.min(1,(count-i)/550)*(.90-.48*u);
   }else if(voice===2){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    lp+=(seed/2147483648-1-lp)*(.12+.7*Math.sin(Math.PI*u));
    sample=lp+.11*sample;env=Math.sin(Math.PI*u)**1.8;
   }else if(voice===3)sample+=.29*Math.sin(phase*2.72)+.13*Math.sin(phase*4.19);
   v[begin+i]+=sample*env*gain*Math.min(1,(count-i-1)/123);
  }
 }
 switch(name){
  case 'staffNotice':note(0,640,1120,.17,.27);break;
  case 'staffImpact':
   note(0,246,68,.162,.46);note(0,380,125,.09,.41,2);note(.051,957,411,.18,.22,3);break;
  case 'staffQuiet':
   note(0,237,80,.20,.33,2);note(.035,275,82,.22,.40);note(.145,417,220,.20,.15);break;
  case 'staffCry':
   note(0,334,615,.18,.34,1);note(.209,488,693,.145,.35,1);note(.404,605,381,.40,.32,1);break;
  case 'visitorChime':
   bell(0,932.33,.59,.40,.143);bell(.302,698.46,.86,.42,.220);break;
  case 'visitorAnswer':
   // Quiet relay click and a short rising intercom chirp. The reply
   // itself is a subtitle, not a synthesized reading of the text.
   note(0,380,136,.044,.21,2);note(.025,1060,1396,.13,.29);break;
  case 'visitorJingle':
   note(0,1353,1360,.25,.24,3);note(.078,1720,1720,.31,.25,3);
   note(.18,2120,2114,.36,.26,3);break;
  case 'visitorSlash':
   note(0,855,124,.204,.50,2);note(.086,2044,745,.33,.245,3);
   note(.088,148,61,.24,.285);break;
  case 'visitorScream':
   note(0,145,462,.16,.35,1);note(.14,497,660,.18,.30,1);
   note(.314,654,168,.69,.36,1);break;
 }
 return clip;
}

export function playCast(audio,name,s,playVoice){
 if(!Object.hasOwn(length,name))return false;
 let bank=cache.get(audio);
 if(!bank){bank=new Map();cache.set(audio,bank);}
 if(!bank.has(name))bank.set(name,bake(audio,name));
 const guests=s.visitors;
 const at=name.startsWith('staff')?s.staffVoice:
  name==='visitorJingle'?guests?.arrow:
  name==='visitorSlash'?guests?.[guests.current]:guests?.ondas;
 const p=s.p,yaw=p.hidden?(p.hidden.roomYaw??p.yaw)+(p.hidden.peekYaw||0):p.yaw;
 const dx=at?at.x-p.x:0,dz=at?at.z-p.z:0,d=Math.hypot(dx,dz);
 const src=audio.createBufferSource(),gain=audio.createGain();
 src.buffer=bank.get(name);
 // The whole mansion can hear the wired doorbell. It still comes from the
 // entrance, but never disappears under footsteps on the upper floor.
 gain.gain.value=(name==='visitorChime'||name==='visitorAnswer')?.43+.34/(1+.075*d):.70/(1+.043*Math.min(d,29));
 src.connect(gain);
 if(audio.createStereoPanner){
  const pan=audio.createStereoPanner();
  pan.pan.value=.78*(dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(d,1);
  gain.connect(pan);pan.connect(audio.destination);
  playVoice(src,audio.currentTime,null,gain,pan);
 }else{
  gain.connect(audio.destination);playVoice(src,audio.currentTime,null,gain);
 }
 return true;
}
