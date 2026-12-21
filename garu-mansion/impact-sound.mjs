import {pulseDelay} from './pulse-fx.mjs';

// Use the material of the actual contact, never the currently selected item.
// 'break' is the splintering of light wood (a crate, a screen or a desk).
export function breakCue(kind,done=true){
 switch(kind){
  case 'glass':return 'glassBreak';
  case 'vase':case 'planter':return 'ceramicBreak';
  case 'clock':return 'clockBreak';
  case 'wall':case 'table':return done?'wallCollapse':'wallCrack';
  case 'bench':case 'sofa':case 'seat':case 'stool':case 'chair':return 'fabricBreak';
  case 'cabinet':case 'door':return 'doorCrack';
  default:return 'break';
 }
}

// One bounded mono buffer per cue, including the tails and individual shards.
// The cache goes away with the AudioContext; there are no fragment timers.
const clips=new WeakMap(),rate=24000;
const duration={glassBreak:.51,ceramicBreak:.36,clockBreak:.48,wallCollapse:.43,
 wallCrack:.19,fabricBreak:.31,doorCrack:.41,break:.31,bounce:.46};
function bake(audio,kind){
 const buf=audio.createBuffer(1,Math.round(duration[kind]*rate),rate);
 const v=buf.getChannelData(0),N=v.length;
 let seed=11737;
 function random(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/4294967296;
 }
 function ring(at,hz,decay,gain,endHz=hz,sweep=5*decay){
  const i0=Math.round(at*rate),limit=Math.min(N,i0+Math.ceil(5*decay*rate));
  const damping=Math.exp(-1/(rate*decay)),slope=(endHz-hz)/(sweep*rate);
  let phase=0;
  for(let i=i0;i<limit;i++){
   const j=i-i0;
   v[i]+=gain*Math.min(1,j/14)*Math.sin(phase);
   phase+=2*Math.PI*(hz+Math.min(j,sweep*rate)*slope)/rate;
   gain*=damping;
  }
 }
 function burst(at,decay,gain,high,low){
  const i0=Math.round(at*rate),limit=Math.min(N,i0+Math.ceil(5*decay*rate));
  const damping=Math.exp(-1/(rate*decay));
  let a=0,b=0;
  for(let i=i0;i<limit;i++){
   const noise=2*random()-1;
   a+=high*(noise-a);b+=low*(noise-b);
   v[i]+=gain*(a-b)*Math.min(1,(i-i0)/9);
   gain*=damping;
  }
 }
 if(kind==='bounce'){
  // A sharp metallic catch, a sliding, bright "chiiin", then a small echo.
  burst(0,.012,.61,.95,.15);
  ring(0,682,.032,.23);ring(.002,1742,.084,.195);ring(.004,2925,.041,.132);
  ring(.013,3230,.095,.202,690,.16);ring(.023,3210,.074,.09,987,.14);
  ring(.108,2420,.087,.066,640,.145);burst(.057,.066,.20,.74,.39);
 }else if(kind==='glassBreak'||kind==='ceramicBreak'){
  // Glass: thin, high, scattered. Porcelain: hollow body and heavy chips.
  const glass=kind==='glassBreak';
  burst(0,.022,.69,glass?.98:.71,.1);
  ring(0,glass?1290:402,.039,.24);ring(.006,glass?3180:783,.028,.14);
  if(!glass)ring(.009,223,.037,.18,138);
  for(let i=0;i<(glass?21:8);i++){
   const at=.012+(glass?.40:.245)*random()**1.5;
   const f=glass?1510+random()*3670:486+random()*960;
   const amp=(glass?.108:.127)*(1-.55*at/duration[kind]);
   ring(at,f,.018+random()*.027,amp);
   ring(at,f*1.69,.013,.64*amp);
   burst(at,.008,.21,glass?.98:.64,.21);
  }
 }else if(kind==='clockBreak'){
  // A broken wooden case, ringing brass and the loose pendulum.
  burst(0,.027,.86,.69,.04);ring(0,162,.044,.247);
  ring(.016,851,.115,.20);ring(.018,1818,.094,.13);ring(.017,2794,.045,.113);
  for(const t of [.054,.12,.217,.288]){burst(t,.013,.39,.84,.12);ring(t,467+450*random(),.046,.094);}
 }else if(kind==='wallCrack'||kind==='wallCollapse'){
  const fallen=kind==='wallCollapse';
  ring(0,fallen?126:243,.061,.325,76);
  burst(.002,.025,.82,fallen?.42:.59,.025);
  for(let i=0;i<(fallen?17:4);i++){
   const t=.019+random()*(fallen?.30:.077);
   burst(t,.017,.61,.35,.04);
   ring(t,155+random()*307,.022,.099);
  }
  if(fallen){burst(.04,.112,1.47,.145,.02);ring(.107,88,.071,.129);}
 }else{
  // Splinters, a heavier door with a brass latch, or a muffled upholstered seat.
  const soft=kind==='fabricBreak',heavy=kind==='doorCrack';
  ring(0,soft?131:heavy?153:284,.052,.29,76);
  burst(.001,.034,.91,soft?.20:.41,.024);
  if(soft){
   burst(.022,.074,.51,.36,.093);burst(.092,.024,.39,.58,.08);
   ring(.096,178,.037,.154);
  }else{
   for(const t of [.012,.026,.064,.078,.124]){
    burst(t,.009,.40,.62,.07);ring(t,233+random()*209,.021,.123);
   }
   ring(.113,heavy?119:189,.049,.184);
   if(heavy){
    burst(.122,.071,1.15,.214,.015);ring(.13,1053,.032,.083);
    ring(.22,82,.049,.146);burst(.228,.027,.56,.41,.054);
   }
  }
 }
 for(let i=0;i<N;i++)v[i]=.62*Math.tanh(v[i]*1.42)*Math.min(1,i/18,(N-1-i)/390);
 return buf;
}

// A multibreak by Garu gets just the nearest object's cue. Use the same
// managed voice pool as the rest of the game for pause, replay and teardown.
export function playImpact(audio,name,s,playVoice){
 const npc=name==='rageBreak',kind=npc?s.rageFx?.cue:name;
 if(typeof duration[kind]!=='number')return false;
 const swing=s.playerSwing,trace=!npc&&swing?.trace;
 const point=npc?s.rageFx:trace||(!s.doorImpact&&s.propFx)||s.p;
 const dx=point.x-s.p.x,dz=point.z-s.p.z,dist=Math.hypot(dx,dz);
 if(npc&&dist>=15)return true;
 const yaw=s.p.hidden?(s.p.hidden.roomYaw??s.p.yaw)+(s.p.hidden.peekYaw||0):s.p.yaw;
 const side=(dx*Math.cos(yaw)+dz*Math.sin(yaw))/Math.max(1,dist);
 let bank=clips.get(audio);
 if(!bank){bank=Object.create(null);clips.set(audio,bank);}
 const src=audio.createBufferSource(),volume=audio.createGain();
 src.buffer=bank[kind]??=bake(audio,kind);
 // A small pitch difference per prop, without keeping per-prop buffers.
 if(src.playbackRate&&kind!=='bounce')src.playbackRate.value=1+.042*Math.sin(point.x*3.1+point.z*4.7);
 volume.gain.value=npc?(1-dist/15)*(!!s.p.upper!==!!s.n.upper?.32:.82):
  Math.max(kind==='bounce'?.66:.48,1-.018*dist);
 src.connect(volume);
 const when=audio.currentTime+(trace?Math.max(0,pulseDelay(trace)-swing.age):0);
 if(audio.createStereoPanner){
  const pan=audio.createStereoPanner();
  pan.pan.value=side*.83;
  if(kind==='bounce'&&pan.pan.setValueAtTime&&pan.pan.linearRampToValueAtTime){
   pan.pan.setValueAtTime(side*.83,when+.026);
   pan.pan.linearRampToValueAtTime(.82,when+.206);
  }
  volume.connect(pan);pan.connect(audio.destination);
  playVoice(src,when,null,volume,pan);
 }else{
  volume.connect(audio.destination);playVoice(src,when,null,volume);
 }
 return true;
}
