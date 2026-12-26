// Web Audio is unlocked by the first player gesture. The two buses share
// one context so music can't take exclusive playback away from the effects.
// The effects are recordings and a small band, mixed by tools/sound/build.py
// into two packs; sound-map.mjs says where each one lies.
import {map} from './sound-map.mjs';
import {wire,synth,hush} from './synth.mjs';
function read(key,fallback){
 try{return localStorage.getItem('zoo-midnight:'+key)??fallback}catch{return fallback}
}
function save(key,value){try{localStorage.setItem('zoo-midnight:'+key,value)}catch{}}
const clamp=n=>Math.max(0,Math.min(100,n));
function channel(id,initial){
 const saved=Number(read(id+'-volume',initial));
 return {level:Number.isFinite(saved)&&saved>0?clamp(saved):initial,
  enabled:read(id,read('sound','on'))!=='off'}
}
const tracks={sound:channel('sound',75),music:channel('music',52)};
let ctx,out,fx,bed,source,fetching=false,failedAt=-Infinity,started=false,ducked=false,dip=0;
export const audioOn=()=>tracks.sound.enabled||tracks.music.enabled;
export function level(id){const c=tracks[id];return c.enabled?c.level:0}
function mix(){
 if(!ctx)return;
 const now=ctx.currentTime,low=ducked||now<dip;
 out.gain.setTargetAtTime(.38*level('sound')/100,now,.012);
 fx.gain.setTargetAtTime(1.15*level('sound')/100,now,.012);
 bed.gain.setTargetAtTime(.37*level('music')/100*(ducked?.34:now<dip?.5:1),now,low||!level('music')?.04:.4)
}
const packs={f:{url:'./sound-foley.mp3'},s:{url:'./sound-show.mp3'}};
// Fetched and decoded while the title is up. 32 kHz is plenty for a phone and
// a third lighter in memory; decoders pad an mp3 differently, so a pip near
// the front of each pack says where its clock really starts.
async function stock(p){
 if(p.buffer||p.busy||performance.now()-(p.failedAt??-1e9)<6000)return;
 p.busy=true;
 try{
  const res=await fetch(new URL(p.url,import.meta.url));if(!res.ok)throw Error('Effects unavailable');
  const bytes=await res.arrayBuffer();
  // An offline room needs no gesture, so the packs are ready before the first touch.
  const Off=window.OfflineAudioContext||window.webkitOfflineAudioContext;let room=ctx;if(!p.plain)try{room=new Off(1,1,32000)}catch{}
  if(!room)return;
  const buffer=await new Promise((ok,no)=>{const job=room.decodeAudioData(bytes,ok,no);job?.catch?.(()=>{})});
  const d=buffer.getChannelData(0),end=Math.min(d.length,buffer.sampleRate*.35);let pip=0;while(pip<end&&Math.abs(d[pip])<.3)pip++;
  p.at=pip<end?pip/buffer.sampleRate:.1;p.buffer=buffer
 }catch(error){p.failedAt=performance.now();p.plain=true;console.warn('SFX',error)}
 finally{p.busy=false}
}
export function stockEffects(){if(level('sound'))for(const k in packs)stock(packs[k])}
async function score(){
 if(!started||!ctx||!level('music')||source||fetching||performance.now()-failedAt<6000)return;
 fetching=true;
 try{
  const res=await fetch(new URL('./midnight.mp3',import.meta.url));
  if(!res.ok)throw Error('Music unavailable');
  const buffer=await ctx.decodeAudioData(await res.arrayBuffer());
  const music=ctx.createBufferSource();
  music.buffer=buffer;music.loop=true;
  // MP3 decoders that retain encoder delay still get an exact 32-bar loop.
  music.loopStart=buffer.duration>80.04?1105/32000:0;
  music.loopEnd=Math.min(buffer.duration,music.loopStart+80);
  music.connect(bed);music.start(0,music.loopStart);source=music
 }catch(error){failedAt=performance.now();console.warn('BGM',error)}
 finally{fetching=false}
}
export function unlock(){
 if(!audioOn()||document.hidden)return;
 try{
  if(!ctx){
   ctx=new (window.AudioContext||window.webkitAudioContext)();
   out=ctx.createGain();fx=ctx.createGain();bed=ctx.createGain();out.gain.value=fx.gain.value=bed.gain.value=0;
   // A fanfare, a crowd and a heap of coins at once must lean on each other, not crackle.
   const press=ctx.createDynamicsCompressor(),trim=ctx.createGain();
   press.threshold.value=-9;press.knee.value=6;press.ratio.value=12;press.attack.value=.002;press.release.value=.14;trim.gain.value=.82;
   fx.connect(press).connect(trim).connect(ctx.destination);
   out.connect(ctx.destination);bed.connect(ctx.destination);wire(ctx,out);mix()
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  score();stockEffects()
 }catch{}
}
export function startMusic(){started=true;unlock()}
export function duck(on){ducked=on;mix()}
export function setLevel(id,value){
 const c=tracks[id];if(!c)return;
 if(value===undefined)c.enabled=!c.enabled;
 else{
  c.enabled=value>0;
  if(c.enabled)c.level=clamp(value)
 }
 for(const key in tracks)save(key,tracks[key].enabled?'on':'off');save(id+'-volume',c.level);
 unlock();mix()
}
export function focusAudio(visible){
 if(!ctx)return;
 if(!visible)ctx.suspend().catch(()=>{});
 else unlock()
}
// ---- playing from the packs
const voices=[],last={},soft={crowd:.8,hoof:.6,lose:.75,tick:.8};
const brass=new Set('win lose jackpot natural slam21 bust caught fanfare gl-fever sl-reach sl-reach7 sl-win sl-big sl-jackpot derby derby-turn race-goal resolve open find'.split(' '));
const live=/^(card|chip|deal|shuffle|turn|slam|punch|hoof|toss-light|throw|glass|tap|drop|rail|sleeve|seat|travel|tick|fret|prop-|crowd|roar|sigh|hush|ondas|nu|arrow|kumo)/;
function play(k,{at=0,rate=1,gain=1,to=fx}={}){
 const takes=map[k],pack=takes&&packs[takes[0][0]];if(!pack?.buffer)return null;
 // Never the same take twice running.
 let n=Math.floor(Math.random()*takes.length);if(takes.length>1&&n===last[k]?.n)n=(n+1)%takes.length;
 const [,from,length]=takes[n],start=ctx.currentTime+at,s=ctx.createBufferSource(),v=ctx.createGain();
 s.buffer=pack.buffer;s.playbackRate.value=rate;v.gain.value=gain;s.connect(v).connect(to);
 s.start(start,pack.at+from,length);last[k]={n,t:start};
 const voice={k,s,v,start,end:start+length/rate};s.onended=()=>{v.disconnect();const i=voices.indexOf(voice);if(i>=0)voices.splice(i,1)};
 return voice
}
function fade(voice,time){const t=ctx.currentTime;voice.gone=true;voice.v.gain.setTargetAtTime(0,t,time/3);try{voice.s.stop(t+time*1.6)}catch{}}
export function hushCoins(time=.5){hush(time);for(const v of voices)if(!v.gone&&v.k.startsWith('coins'))fade(v,time)}
const semis=n=>2**(n/12),riff=[0,7,12,16,19,16,12,7,2,9,14,17,21,17,14,9];
// While the reels turn a small tune runs under them and climbs with every stop.
function reelTune(step,held){
 const n=riff[step]+5+[0,2,5,7][held],o=Math.min(2,Math.floor(n/12+.5));
 play('n-pluck'+o,{rate:semis(n-12*o),gain:.62});if(step%2===0)play('n-hat',{gain:.6});
 if(step%4===0){play('n-bass',{rate:semis(5+[0,2,5,7][held]),gain:.24});play('n-kick',{gain:.13})}
}
export function sound(k){
 if(!level('sound')||!ctx||document.hidden)return;
 if(!packs.f.buffer||!packs.s.buffer){stockEffects();synth(k);return}
 if(k.startsWith('sl-run')){const v=k.slice(6);reelTune(+v.slice(0,-1),+v.slice(-1));return}
 if(k.startsWith('sl-coin')){play('n-bell',{rate:semis([0,2,4,7,9,12,14,16,19][+k[7]]-4)});return}
 if(!map[k]){if(k)play('tap',{rate:1.12});return}
 const now=ctx.currentTime;if(now-(last[k]?.t??-1)<.028)return;
 const length=map[k][0][2],mine=voices.filter(v=>!v.gone);
 if(k.startsWith('coins'))hushCoins(.15);
 if(brass.has(k)){
  // One band, one tune: a grander piece takes over, a smaller one waits its turn.
  const playing=mine.find(v=>brass.has(v.k)&&v.end-now>.3);
  if(playing){if(playing.end-playing.start>length&&now-playing.start<.6*(playing.end-playing.start)){if(k==='gl-fever')sound('roar');return}fade(playing,.25)}
  dip=Math.max(dip,now+length*.8);mix();setTimeout(mix,length*800+60)
 }
 const same=mine.filter(v=>v.k===k);if(same.length>3)fade(same[0],.08);
 const voice=play(k,live.test(k)?{rate:.95+.1*Math.random(),gain:(soft[k]??1)*(.88+.2*Math.random())}:{gain:soft[k]??1});if(voice)voices.push(voice)
}
// Drums, bass and brass under the race, scheduled half a bar ahead on the audio
// clock. stage: 0 the count, 1 the run, 2 the last straight, below 0 silence.
let drive=null,stand=null,driveAt=0,driveN=0;
export function raceBeat(stage){
 if(stage<0||!level('sound')||!ctx||document.hidden){
  if(drive){drive.gain.setTargetAtTime(0,ctx.currentTime,.06);drive=null}
  if(stand){stand.v.gain.setTargetAtTime(0,ctx.currentTime,.5);stand.s.stop(ctx.currentTime+3);stand=null}return
 }
 if(!packs.f.buffer||!packs.s.buffer){stockEffects();return}
 const now=ctx.currentTime;if(!drive){drive=ctx.createGain();drive.connect(fx);driveAt=now+.04;driveN=0}
 if(!stand){
  // The grandstand never falls silent; it only gets louder.
  const [,at,length]=map['n-stand'][0],s=ctx.createBufferSource(),v=ctx.createGain(),from=packs.s.at+at;s.buffer=packs.s.buffer;s.loop=true;s.loopStart=from;s.loopEnd=from+length;
  v.gain.value=0;s.connect(v).connect(fx);s.start(now,from);stand={s,v}
 }
 // Band and stand give way while a fanfare plays.
 drive.gain.setTargetAtTime(now<dip?.13:[.26,.27,.31][stage],now,.08);stand.v.gain.setTargetAtTime([.2,.26,.5][stage]*(now<dip?.6:1),now,.3);
 if(driveAt<now)driveAt=now+.02;if(driveAt-now>.16)return;
 const from=driveAt-now,beat=60/[132,150,174][stage],up=stage===2?2:0,bar=(driveN>>1)%4,to=drive;
 const hit=(k,at,gain,n=0)=>play('n-'+k,{at:from+at*beat,gain,rate:semis(n),to});
 if(stage===0)for(let i=0;i<8;i++)hit(i%2?'tom':'kick',i/4,.45+.07*i,i%2*2);
 else{
  // Am, Am, F, G, and a tone higher in the straight.
  const root=[2,2,-2,0][bar]+up;
  for(let b=0;b<2;b++)hit('kick',b,.8);hit('snare',1,.75);
  for(let i=0;i<(stage===2?8:4);i++)hit('hat',stage===2?i/4:i/2,i%2?1.3:.8);
  for(let i=0;i<4;i++)hit('bass',i/2,.7,root+(i===3?7:0));
  if(driveN%2===0){const [k,n]=[['minor',0],['minor',0],['major',5],['major',7]][bar];hit(k,0,.6,n+up);if(stage===2)hit(k,.75,.42,n+up)}
  if(stage===2){const run=[[0,3,7,12],[0,3,7,12],[0,4,7,12],[0,4,7,12]][bar],o=root;for(let i=0;i<8;i++)hit('pluck1',i/4,.6,run[[0,1,2,3,2,1,2,3][i]]+o-12+ (i>3?12:0))}
  else if(driveN%4===3)for(let i=0;i<4;i++)hit(i%2?'snare':'tom',1+i/4,.35+.1*i)
 }
 driveAt+=beat*2;driveN++
}
