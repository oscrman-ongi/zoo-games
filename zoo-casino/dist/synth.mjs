// The stand-in voice: every effect drawn from oscillators and noise, heard only
// until the recorded packs in audio.mjs are ready, or if they can't be fetched.
let ctx,out,noise;
export function wire(context,bus){
 ctx=context;out=bus;noise=ctx.createBuffer(1,ctx.sampleRate*.5,ctx.sampleRate);
 const wave=noise.getChannelData(0);for(let i=0;i<wave.length;i++)wave[i]=Math.random()*2-1
}
function tone(freq,length=.11,gain=.19,at=0,type='sine',end=freq){
 const t=ctx.currentTime+at,s=ctx.createOscillator(),env=ctx.createGain();
 s.type=type;s.frequency.setValueAtTime(freq,t);s.frequency.exponentialRampToValueAtTime(end,t+length);
 env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(gain,t+.004);env.gain.exponentialRampToValueAtTime(.0001,t+length);
 s.connect(env).connect(out);s.start(t);s.stop(t+length+.01)
}
function rustle(len=.14,at=0,filter=1750,v=.17){
 const t=ctx.currentTime+at,s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),env=ctx.createGain();
 s.buffer=noise;f.type='bandpass';f.frequency.value=filter;f.Q.value=.9;
 env.gain.setValueAtTime(.001,t);env.gain.exponentialRampToValueAtTime(v,t+.009);env.gain.exponentialRampToValueAtTime(.0001,t+len);
 s.connect(f).connect(env).connect(out);s.start(t);s.stop(t+len+.02)
}
// Coins: a handful of struck discs, each a cluster of high, uneven partials,
// thrown by the hundred so that they rattle and pour instead of ringing a tune.
let clinks,pouring;
function mint(){
 const rate=ctx.sampleRate;clinks=Array.from({length:12},()=>{
  const buffer=ctx.createBuffer(1,Math.ceil(rate*.26),rate),d=buffer.getChannelData(0),base=2500+1500*Math.random();
  // Most coins bounce once more before they lie still.
  for(const [at,power] of [[0,1],[.045+.05*Math.random(),.5],[.12+.04*Math.random(),.22]])for(const [ratio,amp,ring] of [[1,.5,.05],[1.62,.8,.038],[2.31,.7,.028],[3.04,.45,.02],[3.9,.3,.013]]){
   const f=base*ratio*(1+.05*(Math.random()-.5)),from=Math.floor(at*rate),fade=ring*(.7+.7*Math.random()),phase=Math.random()*6;if(f>rate*.45)continue;
   for(let i=from;i<d.length;i++){const t=(i-from)/rate;d[i]+=power*amp*Math.exp(-t/fade)*Math.sin(6.2832*f*t+phase)*(1-i/d.length)}
  }
  for(let i=0;i<rate*.004;i++)d[i]+=(Math.random()*2-1)*(1-i/(rate*.004));
  let top=0;for(const v of d)top=Math.max(top,Math.abs(v));for(let i=0;i<d.length;i++)d[i]/=top;return buffer})
}
function pour(length,density,gain){
 if(!clinks)mint();hush(.1);const bus=ctx.createGain(),squeeze=ctx.createDynamicsCompressor(),now=ctx.currentTime;bus.gain.value=gain;squeeze.threshold.value=-20;squeeze.ratio.value=5;squeeze.attack.value=.002;squeeze.release.value=.09;bus.connect(squeeze).connect(out);pouring=bus;
 for(let t=0;t<length;){
  // It gushes, slackens and gushes again, then the last few drop one by one.
  const u=t/length,flow=density*(.6+.4*Math.sin(t*7.3)*Math.sin(t*2.9+1))*(u<.72?1:Math.max(.06,(1-u)/.28)**1.6);
  const s=ctx.createBufferSource(),v=ctx.createGain();s.buffer=clinks[Math.floor(Math.random()*clinks.length)];s.playbackRate.value=.78+.6*Math.random();v.gain.value=.25+.75*Math.random()**2;s.connect(v);
  if(ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=1.6*(Math.random()-.5);v.connect(p).connect(bus)}else v.connect(bus);
  s.start(now+t);t+=Math.max(.004,-Math.log(1-.98*Math.random())/flow)
 }
}
export function hush(fade=.5){if(!pouring||!ctx)return;const g=pouring.gain,t=ctx.currentTime;g.cancelScheduledValues(t);g.setTargetAtTime(0,t,fade/3);pouring=null}
// Brief vowel-like cheers. Each onset is local to a frame, so skipping a
// film never leaves a pre-scheduled wheel or audience playing in the room.
function murmur(pitch,bend,len,gain,delay=0){
 const t=ctx.currentTime+delay,s=ctx.createOscillator(),env=ctx.createGain();
 s.type='sawtooth';
 s.frequency.setValueAtTime(pitch,t);
 s.frequency.exponentialRampToValueAtTime(pitch*bend,t+len*.62);
 s.frequency.exponentialRampToValueAtTime(pitch*bend*.93,t+len);
 env.gain.setValueAtTime(.0001,t);
 env.gain.linearRampToValueAtTime(gain,t+len*.28);
 env.gain.linearRampToValueAtTime(gain*.79,t+len*.64);
 env.gain.exponentialRampToValueAtTime(.0001,t+len);
 for(const [from,to,Q] of [[392,bend>1?704:361,3.7],[938,bend>1?1270:806,5.8]]){
  const formant=ctx.createBiquadFilter();formant.type='bandpass';
  formant.frequency.setValueAtTime(from,t);formant.frequency.linearRampToValueAtTime(to,t+len*.55);
  formant.Q.value=Q;s.connect(formant).connect(env)
 }
 env.connect(out);s.start(t);s.stop(t+len+.01)
}
// While the reels turn a small tune runs under them and climbs with every stop.
const riff=[0,7,12,16,19,16,12,7,2,9,14,17,21,17,14,9];
function reelTune(step,held){
 const f=196*2**((riff[step]+[0,2,5,7][held])/12);
 tone(f*2,.13,.1,0,'triangle');if(step%2===0)rustle(.028,0,6200,.1);if(step%4===0){tone(f/2,.17,.28,0,'triangle',f/2.4);rustle(.04,0,300,.2)}
}
export function synth(k){
 const arp=(notes,rate=.11,decay=.52,vol=.26)=>notes.forEach((n,i)=>{tone(n,decay,vol,i*rate);tone(n*2,decay*.48,vol*.25,i*rate)});
 if(k.startsWith('sl-run')){const v=k.slice(6);reelTune(+v.slice(0,-1),+v.slice(-1));return}
 if(k.startsWith('sl-coin')){const f=1320*2**([0,2,4,7,9,12,14,16,19][+k[7]]/12);tone(f,.12,.17);tone(f*1.52,.09,.07,.012);return}
 if(k.startsWith('stop')){rustle(.092,0,590,.31);tone(280+Number(k[4])*105,.176,.28,0,'triangle',125);return}
 switch(k){
  case 'prop-thread':tone(380,.26,.18,.14,'sine',1380);rustle(.16,.29,3100);break;
  case 'prop-prism':arp([740,932,1109,1480],.065,.27,.12);break;
  case 'prop-key':rustle(.12,.25,800,.35);tone(880,.25,.19,.31,'triangle',440);break;
  case 'prop-pen':rustle(.37,.04,4300,.21);tone(690,.19,.09,.27,'sine',1550);break;
  case 'prop-mirror':arp([1568,2093,2637],.078,.51,.1);break;
  case 'prop-swap':rustle(.18,.04,2550,.22);rustle(.16,.29,1860,.33);break;
  case 'prop-magnet':tone(114,.36,.19,0,'triangle',456);tone(660,.15,.26,.34,'triangle',210);break;
  case 'prop-remote':for(let i=0;i<3;i++)tone(560+80*i,.14,.12,.13*i,'sine',800+i*200);break;
  case 'prop-screw':for(let i=0;i<5;i++)rustle(.06,.08*i,810+210*i,.25);break;
  case 'prop-fake':tone(560,.12,.26,.18,'triangle',65);rustle(.14,.25,900);break;
  case 'prop-drink':for(let i=0;i<5;i++)tone(290+i*92,.112,.16,.079*i,'sine',700+i*170);break;
  case 'prop-smoke':rustle(.44,0,450,.45);rustle(.36,.11,2350,.29);tone(230,.36,.23,0,'sine',55);break;
  case 'sleeve':rustle(.21,0,770,.14);tone(720,.106,.109,.062,'triangle',360);break;
  case 'sling':rustle(.25,0,1300,.22);tone(132,.234,.15,0,'sine',355);break;
  case 'rail':rustle(.083,0,2380,.26);tone(1467,.088,.175,0,'triangle',808);tone(938,.08,.11,.107);break;
  case 'near':rustle(.24,0,570,.16);tone(149,.32,.19,0,'sine',89);break;
  case 'hush':murmur(141,1.34,.43,.09);murmur(211,1.36,.39,.071,.053);murmur(261,1.29,.34,.061,.08);break;
  case 'roar':murmur(178,1.55,.51,.115);murmur(299,1.58,.437,.115,.063);murmur(230,1.83,.532,.085,.116);
   for(let i=0;i<5;i++){rustle(.097,i*.102,940+i*61,.19);rustle(.088,i*.102+.024,1580,.138)}break;
  case 'sigh':murmur(183,.66,.52,.096);murmur(218,.63,.41,.088,.06);murmur(310,.61,.53,.069,.09);break;
  case 'ondas-up':murmur(116,1.69,.21,.13);murmur(146,1.46,.218,.109,.155);break;
  case 'ondas-down':murmur(155,.66,.35,.107);break;
  case 'nu':murmur(278,1.29,.119,.078);murmur(303,1.27,.163,.07,.118);break;
  case 'arrow':murmur(319,1.47,.131,.082);murmur(371,1.12,.176,.067,.16);break;
  case 'kumo':murmur(226,1.24,.254,.066);tone(718,.38,.07,.141,'sine',884);break;
  case 'roll':rustle(.28,0,1360,.3);tone(109,.49,.28,0,'triangle',363);break;
  case 'fret':rustle(.05,0,1560,.17);tone(1100,.063,.13,0,'triangle',620);break;
  case 'drop':rustle(.095,0,830,.23);tone(1290,.13,.18,0,'triangle',530);tone(820,.14,.15,.09);break;
  case 'turn':rustle(.18,0,1600,.36);rustle(.12,.15,550,.28);tone(254,.21,.21,.18,'triangle',60);break;
  case 'lift':tone(420,.3,.16,0,'sine',1260);rustle(.2,.28,2400,.22);break;
  case 'slam':tone(118,.26,.55,0,'triangle',41);rustle(.12,0,700,.5);break;
  case 'slam-high':tone(132,.26,.55,0,'triangle',46);rustle(.12,0,900,.5);tone(659,.3,.2,.03,'triangle');tone(988,.34,.16,.05);break;
  case 'slam21':tone(132,.3,.55,0,'triangle',46);rustle(.14,0,1200,.5);arp([784,988,1319,1568],.05,.5,.2);break;
  case 'bust':tone(92,.6,.62,0,'triangle',30);rustle(.42,0,480,.6);rustle(.3,.03,2600,.3);tone(392,.75,.2,.05,'sawtooth',70);break;
  case 'punch':tone(152,.2,.5,0,'triangle',46);rustle(.13,0,900,.55);tone(880,.09,.12,.02,'square',330);break;
  case 'toss-light':rustle(.17,0,620,.24);tone(205,.16,.11,0,'triangle',120);break;
  case 'steam':rustle(.75,0,3900,.42);rustle(.6,.12,1900,.25);tone(320,.7,.1,.05,'sine',1250);break;
  case 'beat':tone(87,.24,.41,0,'sine',44);tone(136,.17,.23,.114,'sine',49);break;
  case 'natural':arp([440,554,659,880,1109,1319,1760],.08,.68,.2);tone(220,1,.24,0,'triangle');break;
  // ---- the races: an own fanfare for brass, a gate, hooves and a grandstand
  case 'derby':{const horn=(f,at,len,v=.13)=>{for(const [m,g] of [[1,1],[1.5,.55],[2,.5]])tone(f*m,len,v*g,at,'sawtooth',f*m*1.004)};
   for(const [f,at,len] of [[392,0,.16],[392,.17,.14],[392,.32,.14],[523,.47,.34],[659,.82,.16],[587,.99,.16],[659,1.16,.16],[784,1.33,.5],[698,1.84,.16],[784,2.0,.16],[1047,2.17,.9]])horn(f,at,len);
   for(const at of [0,.47,.82,1.33,1.84,2.17]){tone(98,.24,.34,at,'triangle',52);rustle(.07,at,1900,.2)}rustle(.6,2.17,5400,.24);break}
  case 'derby-turn':for(const [f,at] of [[523,0],[659,.11],[784,.22],[1047,.33]])for(const m of [1,1.5])tone(f*m,at>.3?.7:.13,.12/m,at,'sawtooth');tone(82,.6,.55,.33,'triangle',36);rustle(.5,.33,5200,.25);for(let i=0;i<4;i++)murmur(190+i*52,1.6,1.1,.1,.1+i*.06);break;
  // ---- stage lights at the tables
  case 'coins':pour(1.4,38,1);break;
  case 'coins-big':pour(3.8,52,1.3);break;
  case 'coins-jack':pour(7.6,64,1.55);break;
  case 'gl-boom':tone(62,.7,.75,0,'triangle',28);rustle(.45,0,420,.55);rustle(.5,.02,6400,.3);tone(1760,.5,.1,.02,'sine',3520);break;
  case 'gl-rise':tone(220,.95,.09,0,'sawtooth',1760);tone(331,.95,.07,0,'sawtooth',2640);rustle(.5,.05,2400,.14);rustle(.5,.45,5200,.2);break;
  case 'gl-fever':for(const [i,c] of [[392,494,587],[440,554,659],[523,659,784,1047]].entries())for(const f of c){tone(f,i<2?.13:.8,.075,i*.15,'sawtooth');tone(f*2,i<2?.11:.6,.04,i*.15,'triangle')}tone(98,.6,.45,.3,'triangle',49);
   for(let i=0;i<4;i++)murmur(188+i*51,1.62,1.2,.085,.2+i*.05);for(const at of [.55,.95,1.4,1.75]){rustle(.07,at,1300,.3);for(let i=0;i<4;i++)rustle(.03,at+.09+i*.05,4300+600*i,.13)}break;
  case 'gate':tone(180,.13,.5,0,'square',60);rustle(.1,0,1500,.6);rustle(.09,.06,3400,.4);tone(1900,.3,.12,.01,'triangle',1500);tone(70,.35,.5,.02,'triangle',36);break;
  case 'hoof':for(const [at,f] of [[0,118],[.045,96],[.085,132]]){tone(f,.06,.23,at,'triangle',48);rustle(.032,at,540,.17)}break;
  case 'crowd':for(let i=0;i<5;i++)murmur(168+i*43,1.38+.07*i,1.25,.062,i*.05);rustle(.5,0,900,.17);rustle(.5,.35,1300,.17);rustle(.5,.75,1000,.14);break;
  case 'race-in':tone(110,.3,.6,0,'triangle',42);rustle(.16,0,900,.5);for(const f of [392,494,587])tone(f,.34,.09,.03,'sawtooth');rustle(.4,.04,5600,.2);break;
  case 'race-fire':rustle(.5,0,520,.6);rustle(.5,.05,1500,.3);tone(70,.5,.5,0,'triangle',34);break;
  case 'race-pass':rustle(.22,0,2600,.4);tone(330,.24,.16,0,'sawtooth',990);tone(659,.3,.12,.16,'sawtooth');tone(988,.34,.1,.16,'sawtooth');tone(98,.24,.45,.16,'triangle',46);break;
  case 'race-goal':tone(56,1,.85,0,'triangle',26);rustle(.5,0,480,.7);rustle(.5,.02,6200,.45);for(const [i,c] of [[392,494,587],[523,659,784],[659,784,1047,1319]].entries())for(const f of c)tone(f,i<2?.2:1.1,.1,.08+i*.17,'sawtooth');for(let i=0;i<6;i++)murmur(176+i*44,1.62,1.7,.085,.1+i*.05);for(const a of [.6,.95,1.3]){tone(64,.4,.45,a,'triangle',30);rustle(.3,a+.03,5200,.24)}break;
  case 'shutter':rustle(.03,0,5200,.6);rustle(.05,.07,2600,.5);tone(2200,.03,.2,0,'square',900);tone(90,.5,.5,.09,'triangle',40);break;
  // ---- slots
  case 'sl-pull':for(let i=0;i<5;i++)rustle(.03,i*.032,2600-i*260,.34);tone(96,.3,.6,.17,'triangle',38);rustle(.16,.17,520,.6);tone(210,.55,.2,.2,'sawtooth',860);rustle(.6,.2,2400,.2);arp([523,659,784,1047],.045,.2,.13);break;
  case 'sl-stop1':case 'sl-stop2':case 'sl-stop3':{
   const n=+k[7];tone(150-8*n,.2,.62,0,'triangle',40);rustle(.09,0,640,.66);rustle(.05,.012,4200,.32);
   arp([[523,784],[659,988],[784,1175,1568]][n-1],.028,.42,.21);break
  }
  case 'sl-reach':tone(330,.62,.17,0,'sawtooth',1320);tone(660,.62,.12,.02,'sine',2640);rustle(.6,0,3200,.24);tone(82,.5,.5,.5,'triangle',41);arp([1047,1319,1568],.06,.4,.17);break;
  case 'sl-reach7':for(const [i,f] of [330,440,587].entries()){tone(f,.34,.2,i*.17,'sawtooth',f*2.6);tone(f*2,.3,.11,i*.17,'sine',f*4)}rustle(.75,0,3600,.32);tone(70,.8,.62,.52,'triangle',32);arp([1175,1568,1976,2349],.07,.62,.2);break;
  case 'sl-near':tone(520,.5,.17,0,'triangle',196);tone(260,.5,.14,.05,'triangle',98);break;
  case 'sl-small':arp([784,988,1319],.06,.4,.2);rustle(.1,0,3000,.2);break;
  case 'sl-win':tone(120,.32,.6,0,'triangle',42);rustle(.3,0,5200,.34);tone(880,.2,.2,0,'sawtooth',2640);arp([523,659,784,1047,1319,1568],.062,.5,.23);for(const f of [262,330,392])tone(f,.8,.13,.36,'triangle');break;
  case 'sl-big':tone(104,.5,.7,0,'triangle',34);rustle(.48,0,5600,.42);tone(660,.3,.24,0,'sawtooth',2640);arp([523,659,784,1047,784,1047,1319,1568,2093],.082,.6,.24);for(const [i,c] of [[262,330,392],[349,440,523],[392,494,587,784]].entries())for(const f of c)tone(f,.62,.14,.2+i*.36,'triangle');murmur(230,1.7,.9,.09,.25);murmur(300,1.6,.9,.08,.31);break;
  case 'sl-jackpot':
   tone(82,.9,.8,0,'triangle',28);rustle(.5,0,6000,.5);for(let i=0;i<6;i++){tone(784,.17,.17,.1+i*.3,'square',1175);tone(1175,.17,.15,.25+i*.3,'square',784)}
   arp([523,659,784,1047,1319,1568,2093,1568,2093,2637,2093,2637,3136],.1,.74,.25);
   for(const [i,c] of [[262,330,392],[349,440,523],[392,494,587],[523,659,784,1047]].entries()){tone(c[0]/2,.55,.4,.3+i*.5,'triangle');for(const f of c)tone(f,.72,.15,.3+i*.5,'triangle')}
   for(let i=0;i<4;i++)murmur(180+i*46,1.75,1.4,.1,.3+i*.07);break;
  case 'toss':rustle(.4,0,340,.32);tone(98,.64,.33,0,'triangle',392);tone(1150,.44,.11,.11,'sine',2290);break;
  case 'ting':arp([1568,2349,3136],.035,.47,.11);break;
  case 'sweep':rustle(.41,0,680,.36);tone(84,.56,.35,0,'triangle',263);for(let i=0;i<7;i++)tone(450+i*53,.058,.105,i*.072,'triangle',222);break;
  case 'lock1':case 'lock2':case 'lock3':{
   const n=+k[4];rustle(.17,0,390,.4);tone(153,.22,.37,0,'triangle',55);
   arp([[392,587],[494,740],[587,880,1175]][n-1],.046,.49,.2);break
  }
  case 'react':tone(220,.19,.28,0,'triangle',510);tone(415,.23,.23,.2,'triangle',760);rustle(.23,.025,390);break;
  case 'fanfare':
   tone(147,.57,.42,0,'triangle',50);rustle(.44,0,890,.34);arp([392,494,587,784,988,1175,1568],.084,.65,.18);
   for(const f of [196,247,294])tone(f,1.12,.17,0,'triangle');break;
  case 'cymbal':rustle(.49,0,5760,.13);arp([784,1175,1568],.12,.47,.18);break;
  case 'count':tone(1568,.123,.105);tone(2349,.097,.08,.031);break;
  case 'resolve':arp([587,784,988,1175,1568,1976],.043,.71,.18);break;
  case 'open':arp([330,494,659,831,988],.1,.74);break;
  case 'win':arp([659,831,988,1319]);break;
  case 'jackpot':arp([392,494,587,784,988,1175,1568,1175,1568,1976,2349],.084,.73);break;
  case 'lose':tone(260,.34,.19,0,'triangle',105);break;
  case 'push':arp([440,440],.095,.2,.12);break;
  case 'chip':
   for(const [i,delay] of [0,.036,.085].entries()){
    rustle(.046,delay,3120-i*260,.24-i*.056);
    tone(1440+i*185,.094,.194-i*.042,delay,'triangle',1020+i*302);
    tone(2632-i*155,.084,.09,delay+.002)
   }break;
  case 'pickup':rustle(.15,0,832,.26);tone(491,.15,.15,.008,'triangle',925);
   arp([880,1109,1319,1760],.062,.38,.118);break;
  case 'shuffle':rustle(.18,0,1790,.23);rustle(.12,.037,720,.18);break;
  case 'seat':rustle(.17,.19,530,.25);tone(184,.19,.13,.26,'triangle',72);break;
  case 'tap':rustle(.06,0,1250,.116);tone(688,.075,.092,0,'triangle',455);break;
  case 'miss':rustle(.09,.05,451,.19);tone(184,.145,.146,.064,'triangle',88);break;
  case 'greet':tone(414,.096,.079,0,'sine',578);tone(518,.114,.075,.058,'sine',711);break;
  case 'deal':for(let j=0;j<5;j++)rustle(.18,j*.074,2120,.27);break;
  case 'card':rustle(.21,0,2510,.29);rustle(.06,.088,700,.21);break;
  case 'wheel':for(let i=0,t=0;t<6.13;i++,t+=.047+.0051*i){tone(1480-i*19,.055,.17,t,'triangle',655);rustle(.046,t,1270,.12)}break;
  case 'pull':rustle(.092,0,490,.33);tone(130,.16,.24,.089,'triangle',63);tone(99,.29,.31,0,'triangle',392);rustle(.31,0,770,.32);break;
  case 'tick':rustle(.048,0,1860,.102);tone(384,.064,.066,0,'triangle',149);rustle(.056,.074,890,.074);break;
  case 'drink':case 'glass':arp([1349,1736],.08,.48,.2);break;
  case 'travel':rustle(.43,0,450,.17);tone(190,.42,.09,0,'sine',280);break;
  case 'caught':arp([220,156,110,78],.15,.64,.38);break;
  case 'error':for(let i=0;i<3;i++)tone(887,.17,.13,.2*i,'square',575);break;
  case 'clock':case 'warn':arp([587,392],.16,.52,.2);break;
  case 'find':arp([784,1175,1568],.083,.44,.23);break;
  case 'throw':rustle(.42,0,780,.41);rustle(.22,.59,2120,.33);break;
  default:tone(530,.066,.095,0,'triangle',280)
 }
}
