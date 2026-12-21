// One short mono clip per award, not a separate live voice per overtone.
// The bronze-like partial at the attack fades before the pitched tail.
const chimes=new WeakMap();
const notes=[
 // onset, frequency, decay, amplitude
 [0,987.767,.046,.112],
 [.071,1479.978,.051,.098],
 [.149,1975.534,.058,.085]
];
function synthesize(audio,rare){
 const sampleRate=24000;
 const clip=audio.createBuffer(1,Math.round(sampleRate*(rare?.404:.308)),sampleRate);
 const pcm=clip.getChannelData(0);
 for(const [at,hz,decay,level] of notes.slice(0,rare?3:2)){
  const start=Math.round(at*sampleRate);
  for(let i=start;i<pcm.length;i++){
   const t=(i-start)/sampleRate,phase=2*Math.PI*hz*t;
   const tone=Math.sin(phase)+.13*Math.sin(phase*2.003)+.29*Math.sin(phase*2.657)*Math.exp(-t/.023);
   const fade=Math.min(1,t/.0035,(pcm.length-1-i)/(sampleRate*.015));
   pcm[i]+=level*tone*fade*Math.exp(-t/decay);
  }
 }
 return clip;
}
export function playTreasureChime(audio,rare,playVoice){
 let pair=chimes.get(audio);
 if(!pair){pair=[];chimes.set(audio,pair);}
 const clip=pair[rare?1:0]??=synthesize(audio,rare);
 const src=audio.createBufferSource();
 src.buffer=clip;
 src.connect(audio.destination);
 // The game's shared bounded voice pool disconnects on end, mute and pause.
 playVoice(src,audio.currentTime,null);
}
