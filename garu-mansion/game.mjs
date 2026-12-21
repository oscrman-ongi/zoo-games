import {bindGameTapZoom} from './game-touch.mjs';
import {demolitionById,destroyed} from './demolition.mjs';
import {canDuel,isBlade} from './blades.mjs';
import {playBlade} from './blade-sound.mjs';
import {playCast} from './cast-sound.mjs';
import {lures,cooling} from './sound-lures.mjs';
import {garuBearing} from './stealth.mjs';
import {groundMapFrame,drawCourtMap} from './rear-court.mjs';
import {drawWestMap} from './west-house.mjs';
import {galleryStairs,galleryBounds} from './balcony.mjs';
import {garuVisible as garuInSight,sameFloor} from './world.mjs';
import {upperMap,upstairsZone} from './penthouse.mjs';
import {lookInCloset} from './closet-view.mjs';
import {canSlip,playLocalCue,searchDuration,searching} from './stealth.mjs';
import {playTreasureChime} from './treasure-chime.mjs';
import {cashRank,endingRank,ranks} from './rank.mjs';
import {checkpointStore} from './checkpoint.mjs';
import {displayState} from './showcase.mjs';
import {readAlbum,collected,albumLabel,intro,mapGuide,nightStatus,resultGuide,drawSpecials} from './night-guide.mjs';
import {tickRageProps} from './rage.mjs';
import {poolInterior} from './garden.mjs';
import {W,H,T,grid,$,inside,GOAL,tick,start,act,context,nearbyActions,canEscape,fmt,zone,escape,visible,inHouse,routes,loot,hides,len,stun,tell} from './world.mjs';
import {roomDoor,lockPanel,exitsSealed} from './world.mjs';
import {createRenderer,cameraAt} from './render.mjs';
import {newRun,propContext,propAct,pressGuard,tickProps,nearbyPickups} from './props.mjs';
import {visitorStatus} from './visitors.mjs';
import {focusedActionHint,garuOnScreen} from './hud-hints.mjs';
import {duelBeat,duelStatus,contactDelay} from './duel-effects.mjs';
import {strikeStamp} from './duel-rhythm.mjs';
import {playDuelChime} from './duel-chime.mjs';
import {canChallenge} from './combat.mjs';
import {playPulse,pulseDelay} from './pulse-fx.mjs';
import {playImpact} from './impact-sound.mjs';
import {usesDuelHand} from './duel-rig.mjs';
import {swingPose} from './player-swing.mjs';
import {pressSlot} from './weapon-actions.mjs';
import {stageLayout,stageAxes,stagePoint} from './device-layout.mjs';
import {lineForState} from './dialogue.mjs';
import {beginGesture,moveGesture,isTap,selectTap,bindActionPress} from './touch-controls.mjs';
const el=i=>document.getElementById(i), on=(i,fn)=>el(i).addEventListener('click',fn);
const touch=matchMedia('(any-pointer:coarse)').matches||navigator.maxTouchPoints>0||new URLSearchParams(location.search).get('controls')==='touch';
const view=el('view'),shell=el('shell');let render,stage={turned:false,width:0,height:0};
const unbindGameTapZoom=bindGameTapZoom(shell);
let frameId=null,pageAway=false,disposed=false,lastPaint=-Infinity;
// Exactly one animation chain. Pauses and result screens need a redraw on
// resize/context recovery but do not need a continuous 3D render loop.
function requestPaint(){
 if(frameId===null&&!disposed&&!pageAway&&!document.hidden)frameId=requestAnimationFrame(loop);
}
function invalidate(){lastPaint=-Infinity;requestPaint();}
function stopFrames(){
 if(frameId!==null)cancelAnimationFrame(frameId);
 frameId=null;
}
try{render=createRenderer(view,invalidate);}catch(e){el('fatal').hidden=false;el('fatal').textContent='3D表示を始められませんでした。このページをSafariまたはChromeで開き直してみてください。';throw e;}
const motionPreference=matchMedia('(prefers-reduced-motion:reduce)');
const gameState=previous=>{const s=newRun(previous);s.reduceMotion=motionPreference.matches;return s;};
const checkpoint=checkpointStore();
let saved=checkpoint.take(),recovering=!!saved;
let s=saved?.s??gameState(),paused=recovering,mapOpen=false,muted=saved?.muted??false,speechT=0,last=performance.now(),frame=0,beatSeq=strikeStamp(s.combat.beat),hitStop=0;
s.reduceMotion=motionPreference.matches;saved=null;
let high=0;try{high=+(localStorage.getItem('garu-mansion-best-v1')||0);}catch{}
const albumKey='garu-mansion-showcase-v1';
let album=0;try{album=readAlbum(localStorage.getItem(albumKey));}catch{}
const brief=intro(s);
setTxt('choice',brief.choice);setTxt('lead',brief.lead);setTxt('album',albumLabel(album));
setTxt('controlsTip',touch?'左下で移動・小さく倒すと忍び足・スワイプで視点\nタップで調べる・右下の武器をタップで即攻撃':
 'WASD 移動 ／ Shift 忍び足 ／ ドラッグで視点 ／ クリック・E 調べる\n1・F 近接攻撃 ／ 2 撃つ ／ G 弾く ／ M 地図 ／ 矢印はガルおじの方角');
let audio;const pitch=()=>s.p.pitch;
// WebKit can suspend the audio clock when backgrounded. Do not let a
// suspended clock retain a growing queue of scheduled sounds and filters.
const voices=new Set();
function playVoice(src,at,end,...chain){
 if(voices.size>=24)voices.values().next().value(true);
 const release=(stop=false)=>{
  if(!voices.delete(release))return;
  src.onended=null;
  if(stop)try{src.stop()}catch{}
  src.disconnect();
  for(const node of chain)node.disconnect();
 };
 src.onended=()=>release();
 voices.add(release);
 try{src.start(at);if(end!=null)src.stop(end)}catch{release(true)}
}
function silence(){for(const release of voices)release(true)}
function audible(){return !!audio&&audio.state==='running'&&!muted&&!document.hidden&&!pageAway}

const sounds={
 loot:[[523,.07,'triangle'],[784,.1,'triangle']],route:[[175,.09,'triangle']],hide:[[140,.06,'sine']],
 caseOpen:[[234,.10,'triangle'],[156,.20,'triangle']],
 caseTick:[[880,.06,'sine'],[880,.06,'sine']],
 caseMute:[[330,.14,'sine']],
 caseRing:[[1661,.11,'sine'],[1244,.10,'triangle'],[1661,.19,'sine']],
 warn:[[167,.20,'triangle'],[152,.26,'sine']],arrive:[[98,.23,'sawtooth'],[138,.25,'triangle']],
 alert:[[130,.22,'sawtooth'],[104,.33,'square']],hit:[[83,.29,'square']],stun:[[372,.09,'triangle'],[255,.15,'square']],
 locked:[[746,.055,'triangle'],[472,.09,'triangle']],
 unlock:[[520,.09,'sine'],[780,.09,'triangle'],[1040,.19,'sine']],
 flue:[[285,.19,'triangle'],[181,.25,'sine'],[101,.27,'sine']],
 flueLand:[[59,.18,'triangle'],[133,.11,'triangle'],[640,.1,'sine']],
 vent:[[169,.11,'sine'],[530,.063,'triangle'],[196,.12,'sine']],
 clash:[[840,.06,'triangle'],[1420,.095,'triangle']],charge:[[171,.092,'triangle']],parryCue:[[608,.055,'triangle'],[914,.07,'triangle']],dangerCue:[[180,.12,'square'],[144,.16,'triangle']],rage:[[82,.16,'sawtooth'],[164,.26,'triangle']],rageSearch:[[126,.10,'triangle']],special:[[181,.095,'sawtooth'],[76,.31,'triangle']],win:[[329,.13,'triangle'],[392,.13,'triangle'],[523,.28,'triangle']]
};
function sound(name){
 if(!audible())return;let t=audio.currentTime;
 if(typeof name==='object')return playLocalCue(audio,name,playVoice);
 if(playBlade(audio,name,playVoice)||playImpact(audio,name,s,playVoice)||playCast(audio,name,s,playVoice))return;
 if(name==='treasure'||name==='treasureRare')return playTreasureChime(audio,name==='treasureRare',playVoice);
 if(name==='hunter')return playPulse(audio,playVoice,s.playerSwing?.trace?!s.playerSwing.trace.inward:inHouse(s.p.x,s.p.z,s));
 const rushing=name==='stepLeft'||name==='stepRight'||name==='stepIn';
 if(name==='swing'||rushing){
  // A filtered swish, rather than the sharp impact cue used when it connects.
  const duration=.17,n=Math.round(audio.sampleRate*duration);
  if(!audio.swingNoise){
   const buffer=audio.createBuffer(1,n,audio.sampleRate),d=buffer.getChannelData(0);
   let v=0;for(let i=0;i<n;i++){v=.4*v+.6*(2*Math.random()-1);d[i]=v;}
   audio.swingNoise=buffer;
  }
  const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),gain=audio.createGain();
  src.buffer=audio.swingNoise;filter.type='bandpass';filter.Q.value=.69;
  if(rushing){
   // A low directional swish, separate from both the defence cue and
   // the high metallic note that only a player input can trigger.
   const side=name==='stepLeft'?-.56:name==='stepRight'?.56:0;
   const pan=side&&audio.createStereoPanner?.();
   filter.frequency.setValueAtTime(180,t);filter.frequency.exponentialRampToValueAtTime(790,t+.052);
   filter.frequency.exponentialRampToValueAtTime(212,t+.13);
   gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.132,t+.035);gain.gain.exponentialRampToValueAtTime(.001,t+.13);
   src.connect(filter);filter.connect(gain);
   if(pan){pan.pan.value=side;gain.connect(pan);pan.connect(audio.destination);playVoice(src,t,null,filter,gain,pan);}
   else{gain.connect(audio.destination);playVoice(src,t,null,filter,gain);}
   return;
  }
  filter.frequency.setValueAtTime(580,t);filter.frequency.exponentialRampToValueAtTime(1740,t+.072);filter.frequency.exponentialRampToValueAtTime(440,t+duration);
  gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.19,t+.063);gain.gain.exponentialRampToValueAtTime(.001,t+duration);
  src.connect(filter);filter.connect(gain);gain.connect(audio.destination);playVoice(src,t,null,filter,gain);return;
 }

 for(const [hz,d,type] of sounds[name]||[]){const o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.76,t+d);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.09,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);g.connect(audio.destination);playVoice(o,t,t+d+.01,g);t+=d*.72;}
}
function duelSound(e){
 if(!audible())return;
 const id=s.weapon?.id,kind=e.kind;
 if(playDuelChime(audio,e,id,playVoice))return;
 if(isBlade(id)){
  if(kind==='guardBreak'||kind==='counter')return playBlade(audio,id+'Finish',playVoice);
  if(kind==='bind'||kind==='parry'||kind==='perfect')return playBlade(audio,id+'Bind',playVoice);
 }
 const varieties={
  bind:{f:[452,903,1739,3551],n:1770,g:.18,t:.29},
  parry:{f:[777,1129,2177,3119],n:2350,g:.14,t:.24},
  perfect:{f:[849,1321,2293,3697],n:3030,g:.18,t:.36},
  counter:{f:[147,229,713,1513],n:1080,g:.17,t:.18},
  guardBreak:{f:[91,191,514,1847],n:1320,g:.21,t:.35},
  hit:{f:[79,124,397],n:560,g:.16,t:.18},
  heavy:{f:[54,83,167,403],n:670,g:.22,t:.43},
  dodge:{f:[280,437],n:780,g:.075,t:.19},
  early:{f:[226,601],n:940,g:.064,t:.12}
 };
 const v=varieties[kind];if(!v)return;
 const t=audio.currentTime;
 if(!audio.duelNoise){
  const b=audio.createBuffer(1,Math.round(audio.sampleRate*.45),audio.sampleRate),d=b.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,1.55);
  audio.duelNoise=b;
 }
 const src=audio.createBufferSource(),filter=audio.createBiquadFilter(),volume=audio.createGain();
 src.buffer=audio.duelNoise;filter.type='bandpass';filter.frequency.setValueAtTime(v.n,t);filter.Q.value=.74;
 volume.gain.setValueAtTime(.001,t);volume.gain.linearRampToValueAtTime(v.g,t+.003);
 volume.gain.exponentialRampToValueAtTime(.001,t+v.t*.71);
 src.connect(filter);filter.connect(volume);volume.connect(audio.destination);playVoice(src,t,t+Math.min(.44,v.t),filter,volume);
 for(const [i,hz] of v.f.entries()){
  const o=audio.createOscillator(),g=audio.createGain(),end=t+v.t*(1-i*.093);
  o.type=i===0&&hz<250?'triangle':'sine';o.frequency.setValueAtTime(hz,t);
  o.frequency.exponentialRampToValueAtTime(hz*(hz<250?.49:.94),end);
  g.gain.setValueAtTime(.001,t);g.gain.linearRampToValueAtTime(v.g*(.45-i*.088),t+.006);
  g.gain.exponentialRampToValueAtTime(.001,end);
  o.connect(g);g.connect(audio.destination);playVoice(o,t,end+.004,g);
 }
}
function noticeBeat(){
 const e=duelBeat(s);if(!e||e.stamp===beatSeq)return;
 beatSeq=e.stamp;
 if(!s.reduceMotion&&Math.hypot(s.p.x-s.n.x,s.p.z-s.n.z)<5.3)hitStop=Math.max(hitStop,e.stop);
 if(e.kind!=='miss'){
  const duplicates=new Set(e.kind==='heavy'?['special']:e.kind==='hit'?['hit']:['clash']);
  s.sound=s.sound.filter(v=>!duplicates.has(v));
  duelSound(e);
 }
}
function wakeAudio(){
 if(muted||document.hidden||pageAway||disposed)return;
 try{
  if(!audio||audio.state==='closed'){const A=window.AudioContext||window.webkitAudioContext;if(A)audio=new A();}
  if(audio&&audio.state!=='running')audio.resume().catch(()=>{});
 }catch{}
}
function say(word,seconds=4){el('speechText').textContent=word;speechT=seconds;el('speech').hidden=false;}
function setTxt(id,val){const n=el(id);if(n.textContent!==String(val))n.textContent=val;}
const pressed=new Set();let joy=null,look=null,mouse=null,jx=0,jy=0;
function safeCap(node,e){try{node.setPointerCapture(e.pointerId);}catch{}}
function cleanInputs(){pressed.clear();joy=look=mouse=null;jx=jy=0;el('nub').style.transform='';}
function fitStage(){
 const w=document.body.clientWidth,h=document.body.clientHeight;
 if(!w||!h)return;
 const next=stageLayout(touch,w,h);
 if(next.width===stage.width&&next.height===stage.height&&next.turned===stage.turned)return;
 stage=next;
 document.body.classList.toggle('stage-turned',stage.turned);
 document.body.classList.toggle('scene-tall',stage.height>stage.width);
 document.body.classList.toggle('scene-compact',stage.height<=365&&stage.width>=stage.height);
 shell.style.setProperty('--stage-width',stage.width+'px');
 shell.style.setProperty('--stage-height',stage.height+'px');
 shell.style.setProperty('--scene-w',stage.width/100+'px');
 shell.style.setProperty('--scene-h',stage.height/100+'px');
 shell.style.setProperty('--scene-min',Math.min(stage.width,stage.height)/100+'px');
 cleanInputs();
 last=performance.now();invalidate();
}
fitStage();
window.addEventListener('resize',fitStage);
const resizeObserver=typeof ResizeObserver==='function'?new ResizeObserver(fitStage):null;
resizeObserver?.observe(document.body);
function pauseCard(recovery=false){
 const room=s.p.upper?upstairsZone(s.p):zone(s.p.x,s.p.z,s);
 const guard=s.unlocked?'封鎖解除済み':s.roomOpen?'私室の扉を開錠済み':s.roomKey?'私室の鍵あり':'私室の鍵なし';
 setTxt('pauseKicker',recovery?'中断データを復元':'一時停止');
 setTxt('pauseTitle',recovery?'続きから遊べます':'息を整えよう。');
 setTxt('pauseText',recovery?room+'　'+fmt(s.money)+'\n体力 '+s.p.health+' / 3　・　'+guard:'ゲーム内の時間は止まっています。');
 setTxt('resume',recovery?'続きから':'再開する');
 el('resume').disabled=false;
}
function showTools(){
 el('hud').hidden=false;el('sceneUI').hidden=false;el('pad').hidden=false;
 el('pad').classList.toggle('force',touch);updateHUD();updateHand();
}
function togglePause(v){
 if(recovering&&!v){
  if(!checkpoint.current()){
   setTxt('pauseTitle','続きがありません');
   setTxt('pauseText','中断データが古いか、別の画面で更新されました。');
   el('resume').disabled=true;return;
  }
  recovering=false;showTools();
 }
 if(s.phase!=='play')return;paused=v;cleanInputs();
 if(v&&document.pointerLockElement)document.exitPointerLock?.();
 el('cover').hidden=!v;el('cover').classList.toggle('centred',v);el('startCard').hidden=true;el('endCard').hidden=true;el('pauseCard').hidden=!v;document.querySelector('.poster').hidden=true;el('pad').hidden=v;
 if(v){pauseCard();checkpoint.save(s,muted,'pause');silence();stopFrames();}
 else{last=performance.now();wakeAudio();invalidate();}
}
function restart(){
 silence();checkpoint.clear();recovering=false;
 if(s.phase!=='ready')s=gameState(s);
 start(s);paused=false;hitStop=0;beatSeq=null;speechT=0;setMap(false);el('speech').hidden=true;cleanInputs();
 checkpoint.save(s,muted);
 el('cover').hidden=true;showTools();wakeAudio();last=performance.now();invalidate();
}
function end(){
 checkpoint.clear();
 cleanInputs();if(document.pointerLockElement)document.exitPointerLock?.();
 if(s.phase==='win'&&s.money>high){high=s.money;try{localStorage.setItem('garu-mansion-best-v1',String(high));}catch{}}
 setTxt('resultLoot',resultGuide(s,album));
 const next=collected(s,album);
 if(next!==album){album=next;try{localStorage.setItem(albumKey,String(album));}catch{}}
 el('cover').hidden=false;document.querySelector('.poster').hidden=true;
 el('startCard').hidden=true;el('pauseCard').hidden=true;el('endCard').hidden=false;el('pad').hidden=true;el('hud').hidden=true;el('sceneUI').hidden=true;
 const grade=endingRank(s.phase,s.money);setTxt('endRank',grade.badge);el('endRank').dataset.rank=grade.badge;setTxt('endRankLabel',grade.name);
 setTxt('endKicker',s.phase==='win'?'脱出成功':'ガルおじに捕まった');
 setTxt('endTitle',s.phase==='win'?'逃げ切った！':'お説教コース💢');
 setTxt('endText',(s.phase==='win'?'持ち帰った宝 ':'持ち出せなかった宝 ')+fmt(s.money)+'\n回収 '+(s.bag.length+s.recoveredCaches.size)+'点・経過 '+Math.floor(s.time)+'秒'+(grade.next?'\n'+grade.next.rank+'まで '+fmt(grade.next.remaining):'')+(high?'\n脱出の自己ベスト '+fmt(high):''));
}
const playing=()=>s.phase==='play'&&!paused;
function finishAction(){
 if(!['win','lose'].includes(s.phase)){checkpoint.save(s,muted,'action');return;}
 checkpoint.clear();
 for(const cue of s.sound.splice(0))sound(cue);
 end();
}
function updateWeaponSlots(){
 const held=s.slots;
 const label=w=>w?.name ? w.name+(w.uses==null?'':' ×'+w.uses) : null;
 const far=el('slotFar');
 if(far.disabled!==!held.far)far.disabled=!held.far;
 setTxt('slotNearName',label(held.near)||'素手');
 setTxt('slotFarName',label(held.far)||'未装備');
 setTxt('slotFarAction',held.far?'撃つ':'遠距離');
}
function use(){
 if(!playing()||s.p.transition)return;
 wakeAudio();const w=context(s),p=s.p.upper?null:propContext(s,true);
 if(w?.id==='leave-hide'){act(s,w);updateHUD();}
 else if(p?.id==='pickup'&&(!w||!['loot','cache','roomKey'].includes(w.id)&&len(p.o,s.p)<len(w.o,s.p)))propAct(s,p);
 else if(w)act(s,w);
 else if(p?.id==='pickup')propAct(s,p);
 finishAction();
}
function strike(slot){
 if(!playing())return;
 wakeAudio();
 if(!pressSlot(s,slot))return;
 noticeBeat();updateHand();updateHUD();
 finishAction();
}
function guard(){
 if(!playing()||!canDuel(s.weapon?.id))return;
 wakeAudio();
 if(pressGuard(s)){noticeBeat();updateHand();updateHUD();}
 finishAction();
}
function setMap(open){
 mapOpen=open;el('fieldmap').hidden=!open;
 el('mapBtn').setAttribute('aria-expanded',String(open));
 setTxt('mapBtn',open?'閉じる':'地図');
 if(open)drawMap();
}
function toggleMap(){if(playing())setMap(!mapOpen);}
on('start',restart);on('again',restart);on('reset',restart);on('resume',()=>togglePause(false));on('pause',()=>togglePause(true));on('mapBtn',toggleMap);
bindActionPress(el('slotNear'),()=>strike('near'));
bindActionPress(el('slotFar'),()=>strike('far'));
bindActionPress(el('parry'),guard);
bindActionPress(el('leaveHide'),use);
on('mute',()=>{muted=!muted;if(muted)silence();else wakeAudio();el('mute').setAttribute('aria-pressed',String(muted));setTxt('mute',muted?'×':'♪');checkpoint.save(s,muted,'action');});
function orient(dx,dy,ratio=.0048){
 if(!playing()||s.p.transition||s.doorImpact)return;
 if(s.p.hidden){lookInCloset(s.p.hidden,dx*ratio,-dy*ratio);return;}
 s.p.yaw+=dx*ratio;s.p.pitch=Math.max(-.87,Math.min(.84,pitch()-dy*ratio));
}
const joyZone=el('joyZone'),lookZone=el('lookZone');
function tapScene(e){
 if(!playing()||s.p.transition||s.p.hidden)return;
 const r=view.getBoundingClientRect(),[x,y]=stagePoint(r,e.clientX,e.clientY,stage.turned);
 const candidates=[...nearbyActions(s,true),...nearbyPickups(s,true)];
 const action=selectTap(candidates,cameraAt(s,last/1000),view.clientWidth,view.clientHeight,x,y,s.p.upper,T);
 if(!action)return;
 wakeAudio();
 if(action.id==='pickup')propAct(s,action,false,true);else act(s,action,true);
 finishAction();
}
const axes=e=>stageAxes(e.clientX,e.clientY,stage.turned);
joyZone.addEventListener('pointerdown',e=>{
 if(!playing()||s.p.hidden||joy)return;
 const [x,y]=axes(e);joy={id:e.pointerId,x,y};safeCap(joyZone,e);e.preventDefault();
});
joyZone.addEventListener('pointermove',e=>{
 if(e.pointerId!==joy?.id)return;
 const [x,y]=axes(e),dx=x-joy.x,dy=y-joy.y,d=Math.hypot(dx,dy),v=Math.max(0,Math.min(1,(d-5)/34));
 jx=d?dx/d*v:0;jy=d?-dy/d*v:0;el('nub').style.transform='translate('+Math.round(jx*27)+'px,'+Math.round(-jy*27)+'px)';
});
lookZone.addEventListener('pointerdown',e=>{
 if(!playing()||look||e.button!==0)return;
 const [x,y]=axes(e);look=beginGesture(e.pointerId,x,y,e.timeStamp);safeCap(lookZone,e);e.preventDefault();
});
function dragLook(e,g){
 if(e.pointerId!==g?.id)return;
 const [x,y]=axes(e),d=moveGesture(g,x,y);if(d)orient(d.dx,d.dy);
}
lookZone.addEventListener('pointermove',e=>dragLook(e,look));
view.addEventListener('pointerdown',e=>{
 if(!playing()||e.pointerType!=='mouse'||e.button!==0)return;
 wakeAudio();const [x,y]=axes(e);mouse=beginGesture(e.pointerId,x,y,e.timeStamp);safeCap(view,e);
});
view.addEventListener('pointermove',e=>dragLook(e,mouse));
function release(e){
 if(e.pointerId===joy?.id){joy=null;jx=jy=0;el('nub').style.transform='';return;}
 const g=e.pointerId===look?.id?look:e.pointerId===mouse?.id?mouse:null;
 if(!g)return;
 if(g===look)look=null;else mouse=null;
 const [x,y]=axes(e);
 if(e.type==='pointerup'&&isTap(g,x,y,e.timeStamp))tapScene(e);
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(name,release);
window.addEventListener('blur',cleanInputs);
function suspendGame(){
 if(playing())togglePause(true);
 stopFrames();cleanInputs();silence();
 if(audio?.state==='running')audio.suspend().catch(()=>{});
}
function showGame(){
 if(disposed||document.hidden||pageAway)return;
 last=performance.now();fitStage();invalidate();
}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendGame();else showGame()});
window.addEventListener('pagehide',e=>{
 pageAway=true;suspendGame();
 if(e.persisted)return;
 disposed=true;unbindGameTapZoom();resizeObserver?.disconnect();render.dispose();
 if(audio&&audio.state!=='closed')audio.close().catch(()=>{});
 audio=null;
});
window.addEventListener('pageshow',()=>{pageAway=false;showGame()});
window.addEventListener('keydown',e=>{
 if(e.code==='Escape'){if(s.phase==='play')togglePause(!paused);return;}
 if(!playing())return;
 if((e.code==='Space'||e.code==='Enter')&&e.target instanceof HTMLButtonElement)return;
 if(/^Arrow|^Key[WASDEFGMQ]|^Space|^Digit[12]$/.test(e.code))e.preventDefault();
 pressed.add(e.code);if(e.repeat)return;
 if(e.code==='KeyE'||e.code==='Space')use();
 if(e.code==='KeyF'||e.code==='Digit1')strike('near');
 if(e.code==='Digit2')strike('far');
 if(e.code==='KeyG')guard();
 if(e.code==='KeyM')toggleMap();
});
window.addEventListener('keyup',e=>pressed.delete(e.code));
const btn=c=>pressed.has(c)?1:0;
function input(dt){
 const dy=btn('ArrowRight')-btn('ArrowLeft'),dx=btn('ArrowDown')-btn('ArrowUp');orient(dy*dt,dx*dt,2.1);
 // Touch players already walk softly by tilting the stick a little.
 const pace=(btn('ShiftLeft')||btn('ShiftRight')) ? .245 : 1;
 return {forward:Math.max(-1,Math.min(1,jy+pace*(btn('KeyW')-btn('KeyS')))),side:Math.max(-1,Math.min(1,jx+pace*(btn('KeyD')-btn('KeyA')))),inWater:poolInterior(s.p.x,s.p.z)};
}
function drawMap(){
 const guide=mapGuide(s,album);
 setTxt('mapTitle',s.p.upper?'2F 見取り図':'1F 見取り図');
 setTxt('mapAlbum',guide.progress);setTxt('mapPair',guide.pair);
 setTxt('mapHome',guide.home);setTxt('mapEast',guide.east);setTxt('mapNote',guide.note);
 const cv=el('map'),g=cv.getContext('2d');
 const {x0,y0,mul}=s.p.upper?{x0:cv.width*.5-28.875*5.9,y0:cv.height*.5-18.5*5.9,mul:T*5.9}:groundMapFrame(cv,W,H);
 g.clearRect(0,0,cv.width,cv.height);
 function p(o,c,r=2.7){g.beginPath();g.fillStyle=c;g.arc(x0+o.x/T*mul,y0+o.z/T*mul,r,0,Math.PI*2);g.fill();}
 if(s.p.upper)upperMap(g,x0,y0,mul/T,galleryBounds,galleryStairs,(o,c,r)=>{
  if(o.i==null||displayState(s,o)==='normal')p(o,c,r);
 },s.bag);
 else {
 for(let r=0;r<H;r++)for(let c=0;c<W;c++){
  const corridor=r<3&&c<23&&inside(c,r)&&!grid[r][c];
  g.fillStyle=grid[r][c]?'#9e7788':corridor?c>=17&&r>0?'#4e9068':'#376b72':inside(c,r)?c>=23?'#594779':'#4f3a56':poolInterior($(c,r).x,$(c,r).z)?'#3d95a9':'#27354b';
  const cell=corridor?mul:mul-1;
  g.fillRect(x0+c*mul,y0+r*mul,cell,cell);
 }
 drawCourtMap(g,x0,y0,mul);
 drawWestMap(g,x0,y0,mul);
 for(const [id] of s.demolition??[]){
  const o=demolitionById(id);if(!destroyed(s,o))continue;
  g.fillStyle='#95c0bb';
  for(const [c,r] of o.cells)g.fillRect(x0+c*mul+1,y0+r*mul+1,mul-2,mul-2);
 }
 g.font='bold 11px sans-serif';g.fillStyle='#b3f5ff';g.textAlign='center';
 g.fillText('連絡橋',x0+20*mul,y0-5);
 g.fillText('東別棟',x0+26.5*mul,y0-5);
 g.fillStyle='#b8ebbc';g.fillText('庭道',x0+20*mul,y0+4.3*mul);
 const sealed=exitsSealed(s);
 for(const [i,a] of routes.entries()){
  const marker=sealed&&!a.oneWay?'#ff8a78':a.oneWay?'#7fddeb':s.unlocked?'#abfac0':'#7fddeb';
  p(a.a,marker);
  if(!a.oneWay&&!a.upper)p(a.b,marker);
  if(!inHouse(s.p.x,s.p.z,s)){
   g.font='bold 11px sans-serif';g.fillStyle='#b3f5ff';g.textAlign='center';
   g.fillText(['西窓','玄関','煙突・2F','通気口'][i],x0+a.a.x/T*mul,i===3?y0+11.3*mul:cv.height-8);
  }
 }
 const panelX=x0+lockPanel.x/T*mul,panelY=y0+lockPanel.z/T*mul;
 g.fillStyle='#14232b';g.fillRect(panelX-5,panelY-5,10,10);
 g.fillStyle=s.unlocked?'#abfac0':'#ffe391';g.fillRect(panelX-4,panelY-4,8,8);
 g.textAlign='left';g.font='bold 10px sans-serif';
 g.fillText(s.unlocked?'■ 封鎖解除済み':s.roomOpen?'■ 奥の端末で解除':s.roomKey?'鍵あり・扉を開ける':'気絶させて鍵を奪う',140,29);
 if(!s.roomOpen){
  g.fillStyle=s.roomKey?'#abfac0':'#ff8a78';
  g.fillRect(panelX-4,y0+roomDoor.z/T*mul-1.75,8,3.5);
 }
 g.textAlign='center';
 for(const a of galleryStairs)p(s.p.upper?a.top:a.ground,'#9edbff',3);
 if(!s.entered&&!s.key&&s.keySpot){
  const x=x0+s.keySpot.x/T*mul,y=y0+s.keySpot.z/T*mul;
  g.beginPath();g.moveTo(x,y-4);g.lineTo(x+4,y);g.lineTo(x,y+4);g.lineTo(x-4,y);g.closePath();
  g.fillStyle='#ffac61';g.fill();g.strokeStyle='#573823';g.lineWidth=1;g.stroke();
 }
 for(const l of loot)if(displayState(s,l)==='normal')p(l,'#ffd089',2.2);
 // A slim, outlined blade rather than another loot/lock/lure dot.
 for(const o of s.props)if(isBlade(o.weapon)&&!s.taken.has(o.i)){
  const x=x0+o.x/T*mul,y=y0+o.z/T*mul;
  g.beginPath();g.moveTo(x-4,y+4);g.lineTo(x+4,y-4);
  g.moveTo(x-4,y);g.lineTo(x,y+4);
  g.strokeStyle='#0b1b34';g.lineWidth=4;g.stroke();
  g.strokeStyle='#b5f8ff';g.lineWidth=1.8;g.stroke();
 }
 }
 for(const o of lures)if(o.upper===!!s.p.upper){
  const x=x0+o.x/T*mul,y=y0+o.z/T*mul;
  g.lineWidth=1.3;g.strokeStyle=cooling(s,o)>0?'#b68e74':'#8fe5d5';
  g.strokeRect(x-2.5,y-2.5,5,5);
 }
 drawSpecials(g,s,x0,y0,mul/T);
 const yaw=s.p.hidden?cameraAt(s,last/1000).yaw:s.p.yaw;
 const x=x0+s.p.x/T*mul,y=y0+s.p.z/T*mul;g.strokeStyle='#fff1d4';g.lineWidth=2;g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.sin(yaw)*8,y-Math.cos(yaw)*8);g.stroke();p(s.p,'#fff6e9',3.5);
}
const hand=el('hand-tool'),sceneUI=el('sceneUI'),burst=el('duelBurst');
function updateHand(){
 const swing=s.playerSwing, id=swing?.id||s.weapon?.id;
 const pulse=swing?.trace,age=pulse?swing.age-pulseDelay(pulse):1;
 const contact=pulse&&age<0?0:Math.max(s.propFx?.t||0,s.doorImpact?.cracked?1-Math.max(0,s.doorImpact.age-s.doorImpact.strikeAt)*2:0);
 sceneUI.style.setProperty('--contact',Math.max(0,Math.min(1,(contact-.73)*3.7)));
 const fx=duelBeat(s);
 const stamp=pulse?.reflected?'弾き返し！':pulse?.kind==='actor'?'命中！':pulse&&pulse.kind!=='air'&&pulse.kind!=='solid'?'破壊！':'';
 const show=(pulse?stamp&&age>=0&&age<.34:fx?.label&&fx.life>.09)&&!s.p.hidden;
 burst.hidden=!show;
 if(show)setTxt('duelBurst',stamp||fx.label);
 sceneUI.style.setProperty('--duel-rgb',pulse?(pulse.reflected?'98 230 255':'255 184 89'):fx?.rgb||'255 229 176');
 sceneUI.style.setProperty('--duel-life',pulse?Math.max(0,Math.min(1,(.34-age)*7)):fx?Math.min(1,fx.life*1.64):0);
 sceneUI.style.setProperty('--duel-pop',pulse?1+.31*Math.exp(-age*13):fx?1+.19*Math.exp(-fx.age*14):1);
 sceneUI.style.setProperty('--duel-glow',pulse?(s.reduceMotion||age<0?0:Math.max(0,.84-age*5)):fx&&fx.age<.20?(1-fx.age/.20)*fx.force*.73:0);
 hand.hidden=!id||!!s.p.hidden||usesDuelHand(s);
 if(hand.hidden)return;
 hand.dataset.weapon=id;
 const [x,y,angle,trail,scale]=swing?swingPose(swing,s.reduceMotion):[0,-(s.swing||0)*4,-(s.swing||0)*22,0,1];
 hand.style.setProperty('--strike-x',x*stage.width/100+'px');
 hand.style.setProperty('--strike-y',y+'vmin');
 hand.style.setProperty('--strike-portrait-y',Math.min(0,y)*.38*stage.height/100+'px');
 hand.style.setProperty('--strike-angle',angle+'deg');
 hand.style.setProperty('--strike-scale',scale);
 hand.style.setProperty('--trail-alpha',canDuel(id)?trail:0);
 const shot=swing?.id==='hunter'?swing.age:1;
 hand.style.setProperty('--muzzle',Math.max(0,Math.min(1,(.119-shot)*15))*(s.reduceMotion?.20:1));
 hand.style.setProperty('--muzzle-puff',shot>.045&&!s.reduceMotion?Math.max(0,.49-(shot-.045)*1.45):0);
 if(pulse)hand.style.setProperty('--puff-rise',Math.max(0,shot-.045)*68+'px');
 hand.classList.toggle('swinging',!!swing);
 hand.style.setProperty('--bob',Math.sin(s.step));
 hand.classList.toggle('bracing',!swing&&canDuel(id)&&(s.combat.stage==='parry'||s.combat.stage==='opening'&&!!fx&&fx.age<.19));
 hand.classList.toggle('jolt',!swing&&canDuel(id)&&['perfect','parry'].includes(fx?.kind)&&fx.age<.115);
}
function updateHUD(){
 updateWeaponSlots();
 const n=s.n;
 setTxt('zone',s.p.upper?upstairsZone(s.p):!inHouse(s.p.x,s.p.z,s)&&s.p.x>=18*T&&s.p.x<22*T&&s.p.z>3*T&&s.p.z<13*T?'プールサイド':zone(s.p.x,s.p.z,s));setTxt('money',fmt(s.money));const rank=cashRank(s.money);setTxt('nextRank',rank.next?rank.next.rank+'まで '+fmt(rank.next.remaining):'S 到達');el('progress').style.width=Math.min(100,s.money/(rank.next?.threshold||ranks.at(-1)[1])*100)+'%';
 setTxt('timer',visitorStatus(s)||(n.state==='chase'?(n.rage?'怒りの追跡 💢':'追跡中！'):n.state==='stun'?'気絶中 '+Math.ceil(n.stun)+'秒':n.rage?'怒りモード 💢':n.state==='inspect'||n.state==='alert'?'警戒中':'巡回中'));
 el('guard').classList.toggle('live',n.state==='chase'||n.state==='inspect');el('guard').classList.toggle('rage',n.rage);setTxt('health','◆ '.repeat(s.p.health)+'◇ '.repeat(3-s.p.health));
 const camera=cameraAt(s,last/1000),direction=garuBearing(s,camera);
 const bearingTitle=direction?(n.state==='stun'?'ガルおじ':'足音')+'の方角：'+direction.name:'';
 setTxt('guardBearing',direction?.icon??'');setTxt('duelBearing',direction?'ガルおじ '+direction.icon:'');
 for(const id of ['guardBearing','duelBearing'])if(el(id).title!==bearingTitle)el(id).title=bearingTitle;
 el('guardLabel').classList.toggle('bearing-pulse',s.time<(s.heardUntil??0)&&n.state!=='stun');
 const checking=searching(n)&&s.p.hidden?.index===n.inspect,slip=canSlip(s);
 const closetText=!checking?(touch?'収納の中：スワイプで覗く':'収納の中：ドラッグや ← → で覗く ／ E で出る'):
  slip?(touch?'今だ、右から抜けよう':'今だ、E で抜けよう'):n.hold>searchDuration(n)*.5?'よそ見するまで待て…':'扉が開く！';
 setTxt('leaveHide',slip?'すり抜ける':'収納から出る');
 el('leaveHide').classList.toggle('slip',slip);
 setTxt('gear',s.roomKey?'私室の鍵':!s.entered&&s.key?'玄関の鍵':'');
 el('money').classList.toggle('fresh',s.newLoot>0);
 const leave=canEscape(s)&&(s.enteredAt==null||s.time-s.enteredAt>=3);
 const guidance=checking||s.p.hidden&&!s.bells?.left?null:nightStatus(s,leave,!s.p.upper&&!inHouse(s.p.x,s.p.z,s),rank.current?.rank);
 const strip=el('statusLine');
 strip.dataset.cue=guidance?.cue||'';
 strip.style.setProperty('--bell-time',(guidance?.fraction??0)*100+'%');
 setTxt('statusLine',guidance?.text??(s.p.hidden?closetText:leave?rank.current.rank+'到達：入口から脱出できる':s.money>=GOAL?rank.current.rank+'到達':'宝を集めて '+fmt(GOAL)+' を目指す'));
 const combat=s.combat,stage=combat?.stage??'idle';
 const w=view.clientWidth,h=view.clientHeight,garuVisible=garuOnScreen(n,camera,w,h)&&garuInSight(s);
 const near=sameFloor(s)&&n.state==='chase'&&(s.p.upper||inHouse(s.p.x,s.p.z,s))&&!s.p.hidden;
 const activeDuel=canDuel(s.weapon?.id)&&near&&len(n,s.p)<4.8&&(combat?.engaged||stage==='special');
 const cl=activeDuel&&(garuVisible||stage==='special');
 const attack=propContext(s,false,true);
 const hu=s.weapon?.id==='hunter'&&near&&attack?.id==='bonk'&&garuVisible;
 sceneUI.dataset.aim=s.weapon?.id!=='hunter'?'':attack?.id==='bonk'?(s.combat.deflect&&!attack.surprise?'guard':'target'):attack?.id==='pulse'?'object':'empty';
 const duel=el('duel');sceneUI.dataset.duel=cl?stage:'';duel.hidden=!cl&&!hu;
 shell.classList.toggle('in-duel',cl);
 const parry=el('parry');parry.hidden=!activeDuel||!['windup','parry','bind'].includes(stage);
 parry.classList.toggle('hot',stage==='parry'&&!combat?.mistimed);
 sceneUI.dataset.perfectZone=String(cl&&stage==='parry'&&!combat?.mistimed&&(combat.pattern==='return'||combat.left<=(combat.perfectWindow??.20)));
 el('duelPosture').hidden=!cl;el('duelPerfect').hidden=!cl||stage!=='parry'||!!combat?.mistimed;
 if(cl){
  const d=duelStatus(combat,n.rage,s.weapon?.id);duel.dataset.phase=combat?.mistimed?'mistimed':d.phase;
  setTxt('duelTitle',stage==='special'?'ガルおじの奥義':d.title);
  setTxt('duelCue',combat?.mistimed?'早い！ かわす':d.cue);
  setTxt('duelHelp',combat?.mistimed?'間合いを外して次の一撃に備えろ':d.help);
  el('duelFill').style.width=Math.round(d.time*100)+'%';
  el('duelPostureFill').style.width=Math.round(d.pressure*100)+'%';
  el('duelPerfect').style.width=combat.pattern==='return'?'100%':Math.round(Math.min(1,(combat?.perfectWindow??.2)/Math.max(.10,combat?.duration||.6))*100)+'%';
 }else if(hu){
  const hits=combat?.hp??3,def=!!combat?.deflect,immune=n.rearm>0;duel.dataset.phase=def?'wait':'open';setTxt('duelTitle',immune?'気絶耐性中':'気絶まであと '+hits+' 発');setTxt('duelCue',def?'弾き返しの構え':'構えに隙がある');setTxt('duelHelp',immune?'距離を取ろう':'残弾 '+(s.weapon.uses??0)+' 発');el('duelFill').style.width=Math.round((combat?.progress??0)*100)+'%';
 }
 el('notice').style.width=(n.state==='chase'?100:s.notice*100)+'%';el('damage').style.opacity=s.flash;el('leaveHide').hidden=!s.p.hidden;el('pad').classList.toggle('concealed',!!s.p.hidden);sceneUI.classList.toggle('concealed',!!s.p.hidden);
 const hint=focusedActionHint(s,[...nearbyActions(s,touch),...nearbyPickups(s),activeDuel?null:attack],camera,w,h);
 const f=el('floating'),battle=attack?.id==='bonk'&&garuVisible;
 f.hidden=!hint;if(hint){
  const attackKey=hint.gear==='hunter'?(touch?'撃つ':'2'):(touch?'攻撃':'F');
  const txt=hint.name,tag=hint.display==='sealed'?'施錠中':hint.id==='bonk'?attackKey:(touch?'タップ':'E');
  f.dataset.display=hint.display||'';
  if(f.dataset.txt!==tag+txt){const k=document.createElement('small');k.textContent=tag;f.replaceChildren(k,document.createTextNode(txt));f.dataset.txt=tag+txt;}
 }
 const counter=activeDuel&&stage==='opening',guardWindow=activeDuel&&stage==='parry'&&!combat?.mistimed;
 const initiate=cl&&battle&&canChallenge(combat);
 const melee=el('slotNear');
 melee.dataset.duelButton=counter?'counter':initiate?'initiate':'';
 melee.classList.toggle('hot',battle&&attack.gear!=='hunter'||counter||guardWindow);
 el('slotFar').classList.toggle('hot',battle&&attack.gear==='hunter');
 setTxt('slotNearAction',counter?'反撃':guardWindow?'弾く':initiate?'仕掛ける':activeDuel&&stage==='bind'?'待つ':'攻撃');
 el('toast').classList.toggle('over-duel',cl||hu);el('toast').hidden=s.hintT<=0||speechT>0;if(s.hintT>0&&speechT<=0)setTxt('toast',s.hint);
 if(mapOpen)drawMap();
}
function loop(ms){
 frameId=null;
 if(document.hidden||pageAway||disposed)return;
 const dt=Math.max(0,Math.min(.14,(ms-last)/1000));last=ms;
 if(playing()){
  const oldN=s.n.state,oldPhase=s.phase,oldBreaks=s.foundBreaks.size,oldStage=s.combat?.stage;
  const freeze=Math.min(hitStop,dt),simDt=dt-freeze;hitStop-=freeze;
  const controls=input(dt),parts=Math.max(1,Math.ceil(simDt/.029));
  if(simDt>0)for(let i=0;i<parts;i++){
   tick(s,simDt/parts,controls);tickProps(s,simDt/parts);tickRageProps(s,simDt/parts,s.props);
   const stamp=strikeStamp(s.combat.beat);
   if(stamp!==null&&stamp!==beatSeq){
    // Do not skip past the lock pose on low-frame-rate phones.
    noticeBeat();
    if(hitStop>0)break;
   }
  }
  noticeBeat();
  const damageFound=s.foundBreaks.size>oldBreaks;
  const line=lineForState({previous:oldN,current:s.n.state,doorAlarmTriggered:s.alarmTriggered,immediateDamage:damageFound,laterClue:damageFound});
  if(line)say(line,s.n.state==='chase'?3:4);
  if(mapOpen&&s.n.state==='chase'&&oldN!=='chase')setMap(false);
  if(s.combat?.stage!==oldStage){
   if(s.combat.stage==='parry')sound(s.combat.pattern==='return'||s.combat.volley?'charge':'parryCue');
   if(s.combat.stage==='special')sound('dangerCue');
  }
  speechT=Math.max(0,speechT-dt);if(speechT===0)el('speech').hidden=true;
  for(const a of s.sound.splice(0)){
   if(a==='clash'&&s.combat.beat&&contactDelay(s.combat.beat.kind)&&s.combat.beat.age<.15)continue;
   sound(a);
  }
  updateHand();
  if(++frame%3===0||oldStage!==s.combat.stage||s.combat.engaged||s.p.hidden||el('leaveHide').hidden===false)updateHUD();
  if(s.phase!==oldPhase)end();
  else checkpoint.save(s,muted);
 }
 // Keep input and simulation at display cadence; do not stream identical
 // scene data at 120 Hz. Title animation has no live gameplay or inputs.
 const playingNow=playing(),title=s.phase==='ready';
 if(ms-lastPaint>=(title?1000/24:1000/60)-.75||!playingNow&&!title){
  render.draw(s,s.props,ms/1000);lastPaint=ms;
 }
 if(playingNow||title)requestPaint();
}
if(recovering){
 // A reloaded document draws one paused frame. No simulation or sound
 // resumes until the player chooses. Normal BFCache restores use pageshow.
 el('startCard').hidden=true;el('pauseCard').hidden=false;document.querySelector('.poster').hidden=true;
 el('mute').setAttribute('aria-pressed',String(muted));setTxt('mute',muted?'×':'♪');
 pauseCard(true);
}
requestPaint();
