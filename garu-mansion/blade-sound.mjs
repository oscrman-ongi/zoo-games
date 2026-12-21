// Short, original cues, played through the existing bounded voice pool.
// No continuous oscillator or timer survives a swing, pause or loadout swap.
import {bladeIds} from './blades.mjs';
const cues=new Map(),cache=new WeakMap(),tau=2*Math.PI;
for(const id of bladeIds)for(const type of ['Swing','Bind','Finish'])cues.set(id+type,{id,type});
function sample(audio,{id,type}){
 const light=id==='saber',heavy=id==='longsword',cut=type==='Swing',finish=type==='Finish';
 const size=24000,duration=cut?(heavy?.40:light?.35:.26):(finish?.44:.36);
 const n=Math.ceil(size*duration),b=audio.createBuffer(1,n,size),pcm=b.getChannelData(0);
 let seed=13686,lo=0,mid=0,phase=0;
 const center=heavy?.143:light?.102:.081;
 for(let i=0;i<n;i++){
  const t=i/size,w=t*tau;
  const sweep=Math.exp(-(((t-center)/(center*.54))**2));
  seed=(Math.imul(1664525,seed)+1013904223)>>>0;
  const noise=seed/2147483648-1;
  lo+=.070*(noise-lo);mid+=(heavy?.23:.49)*(noise-mid);
  let v;
  if(cut){
   const f=light?104+159*sweep:heavy?141+75*sweep:624+623*sweep;
   phase+=tau*f/size;
   v=sweep*(heavy?.61*lo+.43*mid:.44*(mid-lo)+.17*noise);
   if(light){
    const envelope=.18*Math.sin(Math.PI*t/duration)+.23*sweep;
    v=v*.45+envelope*(Math.sin(phase)+.53*Math.sin(2.018*phase)+.17*Math.sin(phase*4.04));
   }else{
    v+=sweep*(heavy?.22:.091)*Math.sin(phase);
    const tail=Math.max(0,t-center);
    if(tail>0)v+=.071*Math.sin(tau*tail*(heavy?683:2050))*Math.exp(-tail/.058);
   }
  }else{
   const strike=finish?.58:.26;
   v=(.75*noise+.16*mid)*Math.exp(-t/.018)+strike*Math.sin(w*(finish?154:242)+3.8*(1-Math.exp(-t/.025)))*Math.exp(-t/.071);
   if(light){
    phase+=tau*(107+705*Math.exp(-t/.058))/size;
    v+=(.37*Math.sin(phase+.85*Math.sin(phase*2.32))+.22*Math.sin(phase*1.88)+.21*mid)*Math.exp(-t/.106);
    v+=.11*Math.sin(w*3021)*Math.exp(-t/.056);
   }else{
    const pitch=(heavy?625:1170)*(finish?.83:1);
    v+=(.24*Math.sin(w*pitch)+.205*Math.sin(w*pitch*1.54)+.16*Math.sin(w*pitch*2.65))*Math.exp(-t/(heavy?.118:.089));
   }
  }
  pcm[i]=.62*Math.tanh(v*1.36)*Math.min(1,i/28,(n-1-i)/430);
 }
 return b;
}
export function playBlade(audio,name,playVoice){
 const def=cues.get(name);
 if(!def)return false;
 let bank=cache.get(audio);
 if(!bank){bank=new Map();cache.set(audio,bank);}
 if(!bank.has(name))bank.set(name,sample(audio,def));
 const src=audio.createBufferSource(),g=audio.createGain();
 src.buffer=bank.get(name);
 g.gain.value=def.type==='Swing'?(def.id==='saber'?.66:.54):.86;
 src.connect(g);g.connect(audio.destination);playVoice(src,audio.currentTime,null,g);
 return true;
}
