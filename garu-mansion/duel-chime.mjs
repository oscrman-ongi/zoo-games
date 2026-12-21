// One clip per accepted blade input, plus a thump on actual wall contact.
// All the partials, the transient and the tail live in one short mono
// buffer per note. No timer schedules a second note after an action.
const banks=new WeakMap(),rate=24000,tau=2*Math.PI;
const notes=[1139,1457,1723];
function synth(audio,id){
 const wall=id===3,finish=id===2,hz=notes[id];
 const n=Math.ceil(rate*(wall?.46:finish?.62:.37));
 const buffer=audio.createBuffer(1,n,rate),pcm=buffer.getChannelData(0);
 let seed=5871,low=0,mid=0;
 for(let i=0;i<n;i++){
  const t=i/rate,w=tau*t;
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  const v=seed/2147483648-1;
  low+=.046*(v-low);mid+=.44*(v-mid);
  let a;
  if(wall){
   const thump=Math.sin(74*w+18*(1-Math.exp(-t/.019)));
   a=(.81*thump+.48*Math.sin(164*w)+low*3.2)*Math.exp(-t/.096)+
     (mid*.74+v*.27)*Math.exp(-t/.054);
   // A few intermittent loose chips after the deep initial thump.
   a+=(v-mid)*.27*(Math.sin(w*17)**8)*Math.exp(-t/.17);
  }else{
   const x=w*hz,tail=finish?.170:.105;
   // Two nearly coincident modes beat slowly during the high ringing
   // decay. The short bright tick cuts through even a phone speaker.
   const ring=.23*Math.sin(x)+.131*Math.sin(x*1.0044)+.115*Math.sin(x*1.627);
   const upper=.184*Math.sin(x*2.431)+.11*Math.sin(x*3.81);
   const body=Math.sin(w*(finish?166:223)+4*(1-Math.exp(-t/.019)));
   a=(v-mid)*.95*Math.exp(-t/.012)+ring*Math.exp(-t/tail)+
    upper*Math.exp(-t/.059)+(finish?.52:.31)*body*Math.exp(-t/.051);
  }
  pcm[i]=.68*Math.tanh(a*1.37)*Math.min(1,i/19,(n-i-1)/335);
 }
 return buffer;
}

export function playDuelChime(audio,e,weapon,playVoice){
 const id=e.kind==='wall'?3:e.ring;
 if(!Number.isInteger(id)||id<0||id>3)return false;
 let bank=banks.get(audio);
 if(!bank){bank=[];banks.set(audio,bank);}
 const src=audio.createBufferSource(),g=audio.createGain();
 src.buffer=bank[id]??=synth(audio,id);
 if(src.playbackRate&&id!==3){
  const pitch=weapon==='longsword'?.81:weapon==='club'?.91:weapon==='saber'?1.08:1;
  src.playbackRate.value=pitch*(id===1&&e.pattern==='slow'?1.09:1);
 }
 g.gain.value=id===3?.88:id===2?.80:.68;
 src.connect(g);
 if(audio.createStereoPanner&&id<2){
  const pan=audio.createStereoPanner();pan.pan.value=id===0?-.21:e.pattern==='slow'?-.15:.18;
  g.connect(pan);pan.connect(audio.destination);
  playVoice(src,audio.currentTime,null,g,pan);
 }else{
  g.connect(audio.destination);
  playVoice(src,audio.currentTime,null,g);
 }
 return true;
}
