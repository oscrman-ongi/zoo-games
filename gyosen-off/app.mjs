import {createDockVignettes,dockLength,dockRender,dockShot,dockCues,dockCue} from './homeward-dock.mjs?v=39m2';
import {harborDuration,mayReturn,returnSwitch} from './homeward.mjs?v=39';
import {createHomewardView} from './homeward-view.mjs?v=35';
import {createColdstoreView} from './coldstore.mjs?v=32';
import {SHOP_GOODS,SHOP_STOCK} from './side-shop.mjs?v=32';
import {createMerchantEventUI} from './merchant-event-ui.mjs?v=33';
import {createMirrorView} from './merchant-mirror-view.mjs?v=36';
import {createSalvageView} from './merchant-salvage-view.mjs?v=33';
import {createCrabView} from './merchant-crab-view.mjs?v=33';
import {createCatchSequence,playCatchCue} from './catch-reveal.mjs?v=23';
import {bindButtonTouch} from './button-touch.mjs?v=20';
import {createGame} from './core.mjs?v=42';
import {broadside,pirateMaxHP,pirateMountSeconds,pirateFireInterval} from './pirate-raid.mjs?v=42';
import {createPirateSight,createRaidDisplay} from './pirate-sight.mjs?v=42';
import {createKrakenGesture} from './kraken-gesture.mjs?v=27';
import {createWorld} from './world.mjs?v=43';
import {makeSoftware} from './software.mjs?v=43';
import {createCinematics} from './cinematics.mjs?v=19';
import {createStormAudio} from './storm-audio.mjs?v=43';
import {createSignalFlare} from './signal-flare.mjs?v=43';
import {createEndingRecord,endingEntries,endingIndexRows} from './ending-record.mjs?v=40';
import {createStormFX} from './storm-fx.mjs?v=21';
import {arrowKiteFacing,createCrewMotion,blendCrewFacing} from './crew-motion.mjs?v=41';
import {createBanter} from './crew-banter.mjs?v=41';
import {createFishFX} from './fish-fx.mjs';
import {createTunaSchool} from './tuna-school.mjs';
import {createOarfish} from './oarfish.mjs';
import {createTunaArt} from './tuna-art.mjs';
import {createRodTouch} from './rod-touch.mjs';
import {ramPath,clearOfCatch,netHelperSeat} from './fight-view.mjs';
import {createPropEvents} from './prop-events.mjs?v=19';
import {createSuzukiDeckEvent} from './suzuki-deck-event.mjs';
import {createKrakenView} from './kraken-view.mjs?v=26';
import {krakenImpactMotion} from './kraken-impact-fx.mjs?v=21';
import {createPirateIntro} from './pirate-intro.mjs?v=19';
import {cabinWallAt,clearWheelhouseLine,approachableSupply,supplies} from './cabin-supply.mjs?v=19';
import {castLanding,cameraThrow,deckWidth,nearestPunch} from './deck-targets.mjs';
import {castMotion,floatFlight,biteTug,castRelease,castArrival} from './cast-motion.mjs';
const $=id=>document.getElementById(id), F=$('field'), T=globalThis.THREE;
const IDS=['suzuki','ondas','nu','arrow'], WHO={suzuki:'鈴木さん',ondas:'オンダス',nu:'ヌートリア',arrow:'矢印',player:'あなた'};
const trans={suzuki:[-1.28,.05,2.55,Math.PI-.45],ondas:[-1.5,0,-.7,Math.PI+.28],nu:[1.45,0,-.3,-1.08],arrow:[1.1,0,-4.2,.45]};
const defaults={deck:'船上',cast:'ウキ待ち',bite:'アタリ！',reel:'大物との綱引き',kiteCast:'矢印に糸が飛ぶ',kite:'矢印、空を飛ぶ',coldstore:'深夜の帰還',pirateIntro:'沖に帆影',pirateWait:'海賊接近',pirate:'海賊船襲来',pirateExit:'海賊船を撃退',kraken:'クラーケン'};
const yenNumbers=new Intl.NumberFormat('ja-JP',{maximumFractionDigits:0});
const fmtYen=n=>yenNumbers.format(n)+'円';
const fmt=n=>n==null?'―':n>=1e8?(n/1e8).toFixed(2)+'億':Math.floor(n/1e4).toLocaleString('ja-JP')+'万';
const sat=(x,a,b)=>Math.max(a,Math.min(b,x)), v=new T.Vector3(), vv=new T.Vector3();
const game=createGame(),s=game.s,endingRecord=createEndingRecord(()=>window.localStorage);
let world,scene,boat,pirate,renderer,camera, rod,line,bobber, fish, glove, weapon, sprites={}, labels={}, poses={};
let frameN=0, raf, started=false, busted=false, ended=false, loading=true, last=0, prevPhase='',prevSeq=-1,prevHP=100,prevPool=0;
let menu='', rotated=false, dx=0,dy=0,sy=0,sx=0, lp=null, sp=null, tip=0, hit=0, shot=0, shake=0,dip=0,deadcam=0, yell=0, kAt=0,activeTarget=null, endingT=0, pirateAim=false;
const CREW_ID=Object.fromEntries(Object.entries(WHO).map(([k,v])=>[v,k]));
const banter=createBanter(), springs=[];const rodTip=new T.Vector3(.028,.86,-1.19);
let homeView=null,dockView=null,lastDock=-1,homeNear=false,homeFocus=false;
const reportCodes={full:'01 / 完済・全員帰港',bonus:'02 / 完済・生還者',escape:'03 / 残債あり',empty:'04 / 水揚げなし',mirror:'05 / 水中カメラ'};

const homeMark=new T.Vector3();
const supplyIds=Object.keys(supplies),inventory=Object.fromEntries(supplyIds.map(id=>[id,false])),stock=Object.fromEntries(supplyIds.map(id=>[id,true])),supplyModels={};
let propVisual=null,propRetired=new Set(),propMix=0,propPlayer=null;
const propMember=e=>e?.kind==='tv'?'ondas':e?.kind==='camera'?'nu':null;
const propViewPoint=new T.Vector3(),propStart=new T.Vector3();
let supplyFocus=null,pirateGleam=null;
let coldView=null,krakenView=null,pirateIntro=null,suzukiEvent=null,crewMotion=null, fishFX=null, lastFishImpact=-1, reelPulse=0, soundReelTime=0, hapticTime=-5;
const rodTouch=createRodTouch();
let reelRig=null, lastWind=false, gripBlend=0, reelTurn=0, spoolTurn=0, stressKick=0, lastSteer=0;
let fishEventLast='',fishEventImpact=-1,ramPulse=0,ramSign=1,ramStarted=false;
const ramFrom=new T.Vector3(),ramRail=new T.Vector3(),ramContact=new T.Vector3();
let strokes=[],windPose=0,lastWindCue=0,landingLean=0,landingSide=1;
const gestureV=new T.Vector3();
let cine=null, stormAudio=null, stormFX=null, signalFlare=null, kiteArc=null, mounting=null, mounted=false, resultsShown=false, lastGust=-2;
const mountSpot={x:.18,z:-5.34,y:1.57}, mug=new T.Vector3(), mark=new T.Vector3(), launch=new T.Vector3(), kiteEnd=new T.Vector3();
const castMark=new T.Vector3(),flyFrom=new T.Vector3(),retrieveFrom=new T.Vector3();
let flying=false,floatLanded=false,retrieveT=0,castSurface='water',castBearing=0,castReach=12.2;
const punchPhases=['deck','cast','bite','reel','kiteCast','kite'];
let school=null, schoolState=null, schoolAnnounced=-1, tunaArt=null, lastFightStage='', liftT=0, deckSlap=false,tunaScale=1;
const fightPoint=new T.Vector3(),liftSource=new T.Vector3(),liftDeck=new T.Vector3(),netPoint=new T.Vector3();
const liftLength=1.57;
const catchSequence=createCatchSequence(), catchReveal=$('catchReveal');
for(let i=0;i<28;i++){
 const spark=document.createElement('i'),a=i*2.399963,spread=.58+(i%5)*.16;
 spark.style.cssText='--spark-x:'+Math.round(Math.cos(a)*33*spread)+'vmin;--spark-y:'+Math.round(Math.sin(a)*34*spread)+'vmin;--spark-size:'+(5+(i%4)*3)+'px;--delay:'+((i%6)*.018)+'s;--spark-color:'+['var(--soft)','var(--catch)','#a9f7ff','#ffe3a2','#e6adff'][i%5];
 catchReveal.querySelector('.catch-sparks').append(spark);
}
function beginCatch(record){
 if(!record)return;
 const prize=catchSequence.start(record.name);if(!prize)return;
 labeltext('catchPriceLabel',record.pendingSale?'売るなら':'水揚げ額');
 labeltext('catchAmount',yenNumbers.format(record.price));

 $('catchArt').src='./fish-cards/'+prize.art+'.svg';
 labeltext('catchNo',prize.no);labeltext('catchLabel',prize.label);
 labeltext('catchName',prize.name);catchReveal.dataset.phase='pending';
 labeltext('catchAnnounce','');hide('catchReveal',false);
}
function advanceCatch(dt){
 for(const e of catchSequence.step(dt)){
  if(e.beat==='end'){hide('catchReveal',true);continue;}
  catchReveal.dataset.phase=e.beat==='cue'?'charge':e.beat;
  if(e.beat==='reveal'){
   labeltext('catchAnnounce',e.name+'を釣り上げた。'+$('catchPriceLabel').textContent+' '+$('catchAmount').textContent+'円');
   if(!calmMotion.matches)shake=Math.max(shake,.18);
   rumble([28,26,42]);
  }
  if(!mute)try{playCatchCue(voice,e.beat);}catch{}
 }
}
let rareModel=null,rareLift=false;
const shopIds=SHOP_STOCK;
let merchantViews=null,merchantUI=null,merchantDrag=null;
const merchantFactory={salvage:createSalvageView,mirror:createMirrorView,crab:createCrabView};
const canUseKit=id=>(id!=='mirrorCamera'||s.crew.nu.active)&&(id!=='iceTicket'||s.crew.arrow.active);
function merchantPick(value){
 if(!canRun()||s.phase!=='merchantEvent')return false;
 aud();return game.act('merchantChoice',value);
}
let menuReturnEl=null,seenShopStage='';
const waterUI=()=>$('waterfilm');
const waveFrom=new T.Vector3(),waveAcross=new T.Vector3();
const approach=(u,v,k)=>u+(v-u)*Math.max(0,Math.min(1,k));
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
let px=0,pz=1.40,yaw=.13,pitch=-.045,voice=null, mute=false, idleT=0,biteSfx=0;
const keys=new Set(),krakenGesture=createKrakenGesture(),crewOut=new Map();
const clamp01=x=>sat(x,0,1), lookVec=new T.Vector3(), playerVec=new T.Vector3(), projected=new T.Vector3();
const srgb=x=>x<.04045?x/12.92:((x+.055)/1.055)**2.4;
const labeltext=(id,text)=>{if($(id).textContent!==String(text))$(id).textContent=text};
function hide(id,flag){if($(id).hidden!==flag)$(id).hidden=flag}
function aud(){
 if(voice||mute)return;
 try{const A=window.AudioContext??window.webkitAudioContext;if(!A)return;voice=new A();stormAudio=createStormAudio(voice);voice.resume().catch(()=>{});}catch{}
}
function snd(kind){
 if(!voice||mute)return;
 if(kind==='signalFlare'||kind==='blackFlare'){
  // Resume inside the accepted click/touch gesture on mobile Safari.
  if(voice.state==='suspended'||voice.state==='interrupted')voice.resume().catch(()=>{});
  stormAudio?.step(.72,true);
  return stormAudio?.play(kind);
 }
 if(kind.startsWith('cold'))return coldFoley(kind);
 if(['hookCast','hookSet','toteDrag','towSnap','tearSail','breakPlank','fire','pirateHit','pirateDefeat','kiteCast','kiteYank','fishBite','fishHook','fishDrag','fishNear','fishLand','deepPull','reelTick','lineSnap','reelEngage','reelFree','rodSteer','punchAir','punchContact','tvPop','schoolCall','tunaRun','fastWind','tunaBreach','tunaAir','tunaHull','tunaGlance','tunaCircle','netLift','deckFlop','castWater','retrieve','boardStorm','boardRail','boardBoot','boardSaber','boardSwing','boardImpact','boardFall','grab','step','throw','splash','underwater','crack','sink','gust','krakenSlam'].includes(kind)){stormAudio?.play(kind);return;}
 try{
  const presets={bite:[690,410,.19,.095,'sine'],cast:[450,100,.23,.055,'triangle'],hook:[243,490,.13,.077,'triangle'],land:[440,880,.34,.11,'sine'],punch:[115,39,.12,.15,'triangle'],fire:[140,26,.075,.10,'sawtooth'],hit:[160,45,.23,.11,'triangle'],storm:[64,36,.65,.11,'sine'],ricochet:[1430,620,.11,.09,'triangle'],ending:[515,200,.5,.11,'sine'],mirrorPing:[920,460,.64,.075,'sine'],mirrorDrone:[99,37,1.18,.13,'triangle']};
  if(kind==='raidHorn'||kind==='merchantHorn'){
   const t=voice.currentTime,g=voice.createGain(),lp=voice.createBiquadFilter();
   lp.type='lowpass';lp.frequency.value=475;lp.Q.value=.35;
   g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.29);
   g.gain.exponentialRampToValueAtTime(.1,t+.92);g.gain.exponentialRampToValueAtTime(.001,t+1.76);
   g.connect(lp).connect(voice.destination);
   for(const f of (kind==='merchantHorn'?[146,219,292,438]:[73,110,147,221])){
    const a=voice.createOscillator(),b=voice.createGain();a.type=f<=146?'triangle':'sine';
    a.frequency.setValueAtTime(f,t);a.frequency.exponentialRampToValueAtTime(f*.918,t+1.5);
    b.gain.value=f<=146?.62:f<=219?.26:.11;a.connect(b).connect(g);a.start(t);a.stop(t+1.80);
   }
   return;
  }
  const [p,q,d,amp,type]=presets[kind]??presets.hook;
  const t=voice.currentTime, o=voice.createOscillator(),g=voice.createGain();o.type=type;o.frequency.setValueAtTime(p,t);o.frequency.exponentialRampToValueAtTime(q,t+d);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.018);g.gain.exponentialRampToValueAtTime(.001,t+d);
  o.connect(g).connect(voice.destination);o.start(t);o.stop(t+d+.03);
  if(kind==='land')setTimeout(()=>{if(voice){try{const n=voice.createOscillator(),g=voice.createGain(),t=voice.currentTime;n.frequency.value=987;g.gain.value=.04;g.gain.exponentialRampToValueAtTime(.001,t+.27);n.connect(g).connect(voice.destination);n.start(t);n.stop(t+.28);}catch{}}},105);
 }catch{}
}
function coldFoley(kind){
 // Quiet spaces between the pulses make the rattles and the breached door count.
 const bank={
  coldKnock:[[.00,140,47,.20,.29,'triangle'],[.17,112,35,.28,.24,'triangle'],[.03,570,105,.09,.095,'square']],
  coldBreach:[[.00,160,28,.70,.34,'triangle'],[.025,865,161,.23,.19,'sawtooth'],[.08,370,64,.33,.16,'triangle'],[.23,125,32,.48,.14,'triangle']],
  coldPulse:[[.00,89,44,.19,.19,'sine'],[.16,69,34,.19,.13,'triangle']],
  coldCaught:[[.00,142,31,.42,.30,'triangle'],[.01,658,174,.20,.14,'sawtooth'],[.38,54,28,.73,.115,'sine']],
  coldEscape:[[.00,296,331,.33,.12,'sine'],[.19,412,438,.58,.093,'sine']],
  coldCharm:[[.00,856,717,.51,.15,'sine'],[.045,1370,521,.29,.09,'triangle'],[.09,119,41,.35,.22,'triangle']]
 };
 for(const [delay,from,to,seconds,amp,type] of bank[kind]??[]){
  const at=voice.currentTime+delay,o=voice.createOscillator(),g=voice.createGain();
  o.type=type;o.frequency.setValueAtTime(from,at);o.frequency.exponentialRampToValueAtTime(to,at+seconds);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(amp,at+.014);
  g.gain.exponentialRampToValueAtTime(.0001,at+seconds);
  o.connect(g).connect(voice.destination);o.start(at);o.stop(at+seconds+.015);
 }
}
function rumble(pattern){
 try{if(navigator.vibrate&&performance.now()-hapticTime>105){navigator.vibrate(pattern);hapticTime=performance.now();}}catch{}
}
function fightShake(strength=.2,pattern=18){
 shake=Math.max(shake,strength);rumble(pattern);
 const w=$('tensionFlash');if(w){w.style.opacity=String(Math.min(.8,strength*2.1));w.style.transform='scale(1.035)';}
}
const mat=(color,roughness=.68,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function sphere(r,m,scale=[1,1,1]){const a=new T.Mesh(new T.SphereGeometry(r,16,12),m);a.scale.set(...scale);return a}
function cyl(p,q,r1,r2,m,n=12){
 const a=new T.Vector3(...p),b=new T.Vector3(...q),arm=new T.Mesh(new T.CylinderGeometry(r2,r1,a.distanceTo(b),n),m);arm.position.copy(a).lerp(b,.5);arm.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize());return arm;
}
function meshBox(w,h,d,m,p){const a=new T.Mesh(new T.BoxGeometry(w,h,d),m);a.position.set(...p);return a}
function castModel(id){
 const raw=globalThis.CAST_DATA?.[id];
 if(raw?.length){
  const datam=new T.BufferGeometry(),n=raw.length/9,p=new Float32Array(n*3),nor=new Float32Array(n*3),c=new Float32Array(n*3);
  for(let j=0;j<n;j++){for(let k=0;k<3;k++){p[3*j+k]=raw[9*j+k];nor[3*j+k]=raw[9*j+3+k];c[3*j+k]=srgb(clamp01(raw[9*j+6+k]));}}
  datam.setAttribute('position',new T.BufferAttribute(p,3));datam.setAttribute('normal',new T.BufferAttribute(nor,3));datam.setAttribute('color',new T.BufferAttribute(c,3));datam.computeBoundingSphere();
  if(id==='nu'&&globalThis.CAST_NU_EYES?.length===n/3)datam.userData.eyeLayers=globalThis.CAST_NU_EYES;
  const out=new T.Mesh(datam,new T.MeshStandardMaterial({vertexColors:true,roughness:.78,side:T.DoubleSide}));return out;
 }
 const g=new T.Group(), body=mat(({ondas:0x425d82,nu:0xc8844c,arrow:0xc9ded7,suzuki:0x284e64,garu:0xec932b})[id]??0xc89051), skin=mat(0xe2ab68), blk=mat(0x222424), capm=mat(0x142736);
 const b=sphere(.5,body,[.92,1,.7]);b.position.y=.58;g.add(b);
 const h=sphere(.48,skin,[1.05,1,.8]);h.position.y=1.36;g.add(h);
 for(const sign of [-1,1]){let e=sphere(.063,blk,[.8,1,1.1]);e.position.set(sign*.174,1.39,.334);g.add(e);const p=sphere(.17,body,[1,.69,1.2]);p.position.set(sign*.26,.12,.07);g.add(p);}
 if(id==='suzuki'||id==='garu'){g.add(meshBox(.83,.17,.59,capm,[0,1.735,.07]));g.add(meshBox(.94,.048,.66,capm,[0,1.68,.20]));}
 return g;
}
function prepareCast(){
 for(const id of IDS){
  const who=new T.Group(), m=castModel(id), p=trans[id];
  who.position.set(p[0],p[1],p[2]);m.rotation.y=p[3];who.add(m);boat.add(who);
  sprites[id]=who;poses[id]=m;
  const label=document.createElement('span');label.className='name';label.textContent=WHO[id];$('names').append(label); labels[id]=label;
 }
 const g=castModel('garu');g.position.set(0,1.7,1);g.rotation.y=0;pirate?.add(g);sprites.garu=g;
 const raider=new T.Group(), copy=g.clone();copy.position.set(0,0,0);raider.add(copy);
 const silver=mat(0xaecbd6,.40,.28), bronze=mat(0xcb9544,.55,.18);
 const saber=new T.Group();saber.add(cyl([0,0,0],[0,.15,0],.036,.041,bronze),cyl([0,.15,0],[.15,.70,.022],.058,.007,silver,5));
 saber.position.set(.45,.80,.17);saber.rotation.z=.45;raider.add(saber);raider.userData.saber=saber;boat.add(raider);raider.visible=false;sprites.boarder=raider;
 const crate=new T.Group();boat.add(crate);crate.position.set(1.63,.0,.50);
 let wax=mat(0x9c633f), darkwood=mat(0x65412f), fishm=mat(0xb5cbd1,.34,.23);
 crate.add(meshBox(.71,.42,.58,wax,[0,.21,0]),meshBox(.75,.053,.63,darkwood,[0,.45,0]),meshBox(.61,.035,.36,mat(0xe0b88a),[0,.49,0]));
 for(let i=-1;i<=1;i++){let f=sphere(.14,fishm,[1.45,.25,.38]);f.position.set(.033,.53,i*.073);f.rotation.y=i*.35;crate.add(f);}
}
let raidSight,raidDisplay,raidCue='';
function paintPirateTarget(){
 const active=s.phase==='pirate'&&mounted;
 if(pirateGleam)pirateGleam.visible=s.phase==='pirate'&&s.pirateWeak;
 if(!active&&!F.classList.contains('raid-gun')&&s.phase!=='pirate')return;
 F.classList.toggle('raid-gun',active);
 if(!active)F.classList.remove('raid-ready');
 raidCue=raidDisplay.paint(s,mounted,F.clientWidth,F.clientHeight,yaw,pitch);
}
function buildSupplies(){
 const g=new T.Group();g.name='Wheelhouse · home switch';g.position.set(returnSwitch.x,returnSwitch.y,returnSwitch.z);boat.add(g);
 const frame=mat(0x1e342d),face=mat(0xd9ca9b),toggle=mat(0xfa603c);
 g.add(meshBox(.36,.31,.17,frame,[0,0,0]),meshBox(.30,.25,.023,face,[0,.01,-.091]),
  meshBox(.12,.14,.075,toggle,[0,-.015,-.13]),
  meshBox(.27,.042,.023,frame,[0,.095,-.111]));
 for(const side of [-1,1])g.add(meshBox(.031,.025,.012,mat(0x576259),[side*.126,-.078,-.114]));
 g.add(meshBox(.054,.027,.018,new T.MeshBasicMaterial({color:0x95f5ae}),[0,.096,-.127]));

 pirateGleam=new T.Group();pirateGleam.position.set(...broadside.hull);pirateGleam.position.z=2.24;pirate.add(pirateGleam);pirateGleam.visible=false;
 const warm=new T.MeshBasicMaterial({color:0xffb24d,toneMapped:false,side:T.DoubleSide});
 const light=new T.Mesh(new T.RingGeometry(.34,.44,24),warm);light.position.z=.03;
 pirateGleam.add(light,meshBox(.41,.31,.075,new T.MeshBasicMaterial({color:0xffd785,toneMapped:false}),[0,0,0]));
 const amber=mat(0xffab55),metal=mat(0x9aa7a1),black=mat(0x1e292b),fuelRed=mat(0xe75537),paper=mat(0xead18f);
 for(const [id,o] of Object.entries(supplies)){
  const g=propVisual?.models[id]??new T.Group();g.position.set(o.x,o.y,o.z);boat.add(g);supplyModels[id]=g;
  if(id==='tv'||id==='camera'){g.rotation.y=id==='tv'?Math.PI:.26;continue;}
  if(id==='flare'){
   g.add(cyl([-.12,-.15,-.13],[.12,-.15,.12],.065,.064,amber,12),cyl([.08,-.15,.08],[.15,-.15,.148],.067,.067,metal,12),cyl([-.143,-.15,-.15],[-.116,-.15,-.123],.064,.064,black,12));
   g.add(meshBox(.23,.039,.19,paper,[0,-.21,0]));
  }else{
   g.add(meshBox(.31,.35,.23,fuelRed,[0,-.023,0]),meshBox(.32,.035,.246,black,[0,-.19,0]),meshBox(.19,.12,.023,paper,[0,-.033,-.12]));
   g.add(cyl([-.095,.177,0],[.095,.177,0],.033,.033,black),cyl([-.095,.111,0],[-.095,.177,0],.026,.026,black),cyl([.095,.111,0],[.095,.177,0],.026,.026,black));
  }
 }
}
function takeSupply(id){
 if(!canRun()||s.phase!=='deck'||!stock[id]||inventory[id]||!approachableSupply(px,pz,id))return false;
 stock[id]=false;inventory[id]=true;supplyModels[id].visible=false;aud();snd('reelTick');
 showLine(id==='camera'?'甲板':'操舵室',supplies[id].name+'を手に取った。',1.9);return true;
}
function seeSupplies(){
 supplyFocus=null;homeFocus=false;
 homeNear=canRun()&&!catchSequence.active&&liftT<=0&&mayReturn(s)&&pz>=3.18&&pz<5.13&&Math.abs(px)<.97&&
  Math.hypot(px-returnSwitch.x,pz-returnSwitch.z)<1.4&&clearWheelhouseLine(px,pz,returnSwitch.x,returnSwitch.z);
 hide('homeStation',true);
 if(homeNear){
  homeMark.set(returnSwitch.x,returnSwitch.y+.15,returnSwitch.z);boat.localToWorld(homeMark);homeMark.project(camera);
  homeFocus=homeMark.z>-1&&homeMark.z<1&&Math.abs(homeMark.x)<.72&&Math.abs(homeMark.y)<.64;
  const [w,h]=wh(),b=$('homeStation');
  b.style.left=(homeFocus?w*(.5+.5*homeMark.x):w*.78)+'px';
  b.style.top=(homeFocus?h*(.5-.5*homeMark.y):h*.38)+'px';
  hide('homeStation',false);
 }
 let best=Infinity,visible=false;
 for(const [id,o] of Object.entries(supplies)){
  supplyModels[id].visible=stock[id];
  const ok=canRun()&&s.phase==='deck'&&stock[id]&&approachableSupply(px,pz,id);
  hide('supply-'+id,!ok);
  if(!ok)continue;
  visible=true;
  const dx=o.x-px,dz=o.z-pz,score=Math.hypot(dx,dz)+.35*(1-Math.cos(Math.atan2(-dx,-dz)-yaw));
  if(score<best){best=score;supplyFocus=id;}
 }
 hide('supplyTags',!visible);
}
function useStoryProp(id){
 const actorId=id==='tv'?'ondas':'nu', actor=sprites[actorId],o=actor?.position;
 if(!s.crew[actorId]?.active){showLine('甲板',WHO[actorId]+'はもう船にいない。',1.8);return false;}
 if(s.deckPropEvent){showLine('甲板','今は甲板が騒がしい。',1.6);return false;}
 let mark=null,side=Math.sign(o.x||1);
 if(id==='tv'){
  if(Math.hypot(px-o.x,pz-o.z)>2.52||!clearWheelhouseLine(px,pz,o.x,o.z)){
   showLine('甲板','オンダスの近くでテレビを渡そう。',2.0);return false;
  }
 }else{
  mark=cameraThrow(px,pz,yaw,pitch);
  if(!mark.wet){showLine('甲板','カメラは海に向けて投げよう。',2);return false;}
  side=Math.sign(mark.x-px)||Math.sign(o.x)||1;
 }
 const ok=game.act(id==='tv'?'giftTV':'throwCamera',id==='tv'?'ondas':null,{side,wet:mark?.wet??true});
 if(!ok){showLine('甲板','今は渡せない。少し待とう。',1.6);return false;}
 propStart.set(px-Math.sin(yaw)*.48,1.34,pz-Math.cos(yaw)*.48);
 propVisual?.begin(id,{from:propStart.clone(),land:mark?new T.Vector3(mark.x,mark.y,mark.z):undefined});
 inventory[id]=false;propMix=0;propPlayer={x:px,z:pz,yaw};
 return true;
}
function focusProp(dt){
 const focus=propVisual?.focus,active=s.phase==='deck'&&!!s.deckPropEvent&&focus&&propPlayer;
 const manual=propPlayer&&(Math.hypot(px-propPlayer.x,pz-propPlayer.z)>1.19||Math.abs(wrapAngle(yaw-propPlayer.yaw))>1.0);
 propMix=approach(propMix,active&&!manual?.64:0,Math.min(1,dt*4.1));
 if(!focus||propMix<.008||!active||manual)return;
 propViewPoint.copy(focus);
 const {x,y,z}=camera.position,dx=propViewPoint.x-x,dz=propViewPoint.z-z;
 const wantedYaw=Math.atan2(-dx,-dz),wantedPitch=Math.atan2(propViewPoint.y-y,Math.max(1.05,Math.hypot(dx,dz)));
 const r=camera.rotation;
 r.set(approach(r.x,sat(wantedPitch,-.76,.40),propMix),r.y+sat(wrapAngle(wantedYaw-r.y),-1.08,1.08)*propMix,r.z,'YXZ');
 camera.updateWorldMatrix(true,false);
}
function fpsProps(){
 const graphite=mat(0x243a3c,.44), green=mat(0x459b84,.38,.26), gold=mat(0xe8bc54,.53,.30), skin=mat(0xd4a278), cuff=mat(0x194554,.9), chrome=mat(0xa7c2c4,.42,.58);
 boat.add(camera);
 rod=new T.Group();camera.add(rod);
 rod.add(cyl([0,0,0],[.054,.15,-.23],.035,.024,graphite));
 for(let j=0;j<12;j++){
  const a=j/12,b=(j+1)/12,mm=new T.Mesh(new T.CylinderGeometry((.019-.0167*b),(.019-.0167*a),1,8),j>=10?gold:green);
  rod.add(mm);springs.push(mm);
 }
 const frame=new T.Group(),crank=new T.Group(),spool=new T.Group(),hand=new T.Group();
 frame.position.set(.027,.062,-.165);rod.add(frame);
 frame.add(cyl([-.035,0,0],[.097,0,0],.091,.086,graphite),cyl([.073,0,0],[.11,0,0],.085,.083,chrome));
 frame.add(spool,crank,hand);spool.position.set(-.069,0,.001);crank.position.set(.12,0,0);
 spool.add(cyl([-.045,0,0],[.019,0,0],.068,.068,chrome),cyl([-.047,0,0],[-.008,0,0],.049,.049,gold));
 for(let k=0;k<5;k++){
  const a=k*Math.PI*.4;spool.add(meshBox(.024,.046,.014,k%2?chrome:gold,[-.052,Math.cos(a)*.064,Math.sin(a)*.064]));
 }
 crank.add(cyl([0,0,0],[.023,.035,.086],.020,.015,chrome),cyl([.020,.035,.086],[.092,.035,.086],.022,.023,graphite));
 const hold=sphere(.066,skin,[1.02,.83,1.20]);hand.add(hold,cyl([.054,-.19,.085],[.009,-.025,.012],.071,.058,cuff));
 reelRig={crank,spool,hand};
 const palm=sphere(.068,skin,[1,.76,1.2]);palm.position.set(-.016,.033,-.015);rod.add(palm);
 rod.add(cyl([.037,-.112,.18],[-.025,.023,-.014],.084,.067,cuff));
 glove=new T.Group();camera.add(glove);
 const fist=sphere(.138,skin,[.84,.93,1.04]);glove.add(fist,cyl([.09,-.26,.23],[.014,-.027,.055],.090,.075,cuff));glove.visible=false;
 // An arcade defense prop physically attached to the deck at all times.
 const stand=new T.Group();stand.position.set(mountSpot.x,.02,mountSpot.z-.83);boat.add(stand);
 stand.add(cyl([0,0,0],[0,.075,0],.27,.235,graphite),cyl([0,.06,0],[0,.93,0],.128,.095,chrome));
 stand.add(meshBox(.52,.16,.32,mat(0x28474f),[0,.24,.04]));
 for(const sign of [-1,1]){
  stand.add(cyl([.21*sign,.07,.10],[.07*sign,.55,.035],.037,.034,graphite));
  const bolt=sphere(.028,gold,[1,.38,1]);bolt.position.set(.175*sign,.083,.09);stand.add(bolt);
 }
 weapon=new T.Group();stand.add(weapon);weapon.position.y=.94;
 const gray=mat(0x344950,.54,.44), wood=mat(0x7f562d,.74), grip=mat(0x233e40,.83);
 weapon.add(meshBox(.31,.205,.43,gray,[0,.01,.01]),meshBox(.25,.10,.34,wood,[0,.042,.25]),meshBox(.33,.09,.34,grip,[0,-.10,.078]));
 weapon.add(cyl([0,.016,-.15],[0,.016,-.655],.073,.047,gray,10),cyl([0,.016,-.60],[0,.016,-.69],.061,.061,graphite,10));
 weapon.add(meshBox(.055,.044,.072,gold,[0,.093,-.30]));
 const muzzle=sphere(.10,new T.MeshBasicMaterial({color:0xffc256}),[1,1,1.8]);muzzle.position.set(0,.016,-.705);weapon.add(muzzle);weapon.userData.flash=muzzle;muzzle.visible=false;
 const lg=new T.BufferGeometry();lg.setAttribute('position',new T.BufferAttribute(new Float32Array(33),3));line=new T.Line(lg,new T.LineBasicMaterial({color:0xa8e8e8,transparent:true,opacity:.85}));line.frustumCulled=false;scene.add(line);line.visible=false;
 for(let i=0;i<7;i++){
  const m=new T.Mesh(new T.BoxGeometry(.065,.066,1),new T.MeshBasicMaterial({color:0xc6ffe9,toneMapped:false}));
  m.visible=false;scene.add(m);strokes.push(m);
 }
 bobber=new T.Group();
 const floatOrange=new T.MeshBasicMaterial({color:0xff682d}),floatWhite=new T.MeshBasicMaterial({color:0xf4f1d6});
 const floatBody=sphere(.102,floatOrange,[.79,1.13,.79]);floatBody.position.y=.059;
 const floatBand=cyl([0,.029,0],[0,.063,0],.078,.079,floatWhite);
 const floatStem=cyl([0,.135,0],[0,.274,0],.012,.017,floatOrange);
 bobber.add(floatBody,floatBand,floatStem);scene.add(bobber);bobber.visible=false;
 tunaArt=createTunaArt(T,{scene,boat});fish=tunaArt.group;rareModel=createOarfish(T);boat.add(rareModel);
}
function wh(){return [F.clientWidth,F.clientHeight]}
let dockMode=false,dockDirty=false;
function resize(){
 if(!renderer||!camera)return;
 const [w,h]=wh();rotated=innerHeight>innerWidth;
 camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix();
 // Keep steering inexpensive. Spend the higher pixel budget only on the
 // short dock shots, cap both texture width and total framebuffer area.
 if(!renderer.isSoftware)renderer.setPixelRatio(dockMode?
  Math.min(devicePixelRatio||1,2.5,2240/Math.max(w,1),Math.sqrt(2400000/Math.max(1,w*h))):
  Math.min(devicePixelRatio||1,1.42));
 renderer.setSize(w,h,false);dockDirty=true;
}
function setDockMode(enabled){
 if(dockMode===enabled)return;
 dockMode=enabled;
 if(!enabled&&renderer.shadowMap)renderer.shadowMap.enabled=false;
 resize();
}
function toLocal(x,y){return rotated?{x:y,y:innerWidth-x}:{x,y}}
function init(){
 try{
  if(!T)throw Error('3Dライブラリを読み込めませんでした。');
  try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch{renderer=makeSoftware(T);F.dataset.renderer='software';}
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.42));
  if(T.ACESFilmicToneMapping!=null){renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;}
  renderer.outputColorSpace=T.SRGBColorSpace;
  $('view').append(renderer.domElement);
  world=createWorld(T);world.setSoftware?.(!!renderer.isSoftware);({scene,boat,pirate}=world);
  camera=new T.PerspectiveCamera(64,1,.06,620);
  camera.rotation.order='YXZ';
  raidSight=createPirateSight(T,world,camera);
  raidDisplay=createRaidDisplay($,raidSight,snd);
  prepareCast();fpsProps();
  signalFlare=createSignalFlare(T,{scene,camera,play:snd});
  propVisual=createPropEvents(T,{boat,actors:sprites,poses,trans,onCue:(kind,point)=>{
   if(kind==='tvAccept')snd('reelTick');
   if(kind==='tvPop'){snd('tvPop');shake=Math.max(shake,.29);if(point)stormFX?.burst(point,null,'propPop');}
   if(kind==='cameraToss'||kind==='nuDive')snd('throw');
   if(kind==='propSplash'){snd('splash');shake=Math.max(shake,.12);if(point)stormFX?.burst(point,null,'splash');}
  }});
  merchantViews={};
  merchantUI=createMerchantEventUI(F,{snd,fightShake,showLine,choice:merchantPick});
  buildSupplies();krakenView=createKrakenView(T,{camera,boat,scene});
  suzukiEvent=createSuzukiDeckEvent(T,{boat,actors:sprites,trans,onCue:(kind,point)=>{
   if(kind==='fall'){snd('punch');shake=Math.max(shake,.13);}
   if(kind==='wave'){snd('gust');shake=Math.max(shake,.24);}
   if(kind==='splash'){snd('splash');stormFX?.burst(point,null,'splash');}
  }});school=createTunaSchool(T,{scene});stormFX=createStormFX(T,{scene,boat});fishFX=createFishFX(T,{scene,boat,camera});
  homeView=createHomewardView(T,{scene,boat,camera,actors:sprites});

  crewMotion=createCrewMotion(T,{boat,actors:sprites,poses,trans});
  coldView=createColdstoreView(T,{boat,actors:sprites,poses,trans,camera,field:F,onCue:snd,onShake:fightShake});
  pirateIntro=createPirateIntro(T,{camera,boat,pirate});
  cine=createCinematics(T,{scene,boat,camera,actors:sprites,poses,pirate,onCue:(name,subtitle,speaker)=>{
   if(!['boardWarn','boardThreat','boardTaunt'].includes(name))snd(name);if(subtitle)showLine(speaker??(cine?.id==='boarded'?'ガルおじ':cine?.id==='exile'?'オンダス':'鈴木さん'),subtitle,2.7);
   if(name==='boardStorm')flash();
   if(name==='boardRail'){fightShake(.22,[25,20,32]);mark.set(2.94,.64,-2.65);boat.localToWorld(mark);stormFX?.burst(mark,null,'crack');}
   if(name==='boardImpact'||name==='boardFall')fightShake(name==='boardFall'?.35:.29,[35,18,45]);
   if(name==='splash'||name==='crack'||name==='sink')stormFX?.burst(camera.getWorldPosition(new T.Vector3()),null,name==='splash'?'splash':'crack');
   if(name==='underwater')waterUI()?.classList.add('active');
  }});
  resize();window.addEventListener('resize',resize);
  renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();signalFlare.clear();busted=true;F.classList.add('failed');hide('loadmsg',false);labeltext('loadmsg','3D描画が停止しました。ページを再読み込みしてください。');cancelAnimationFrame(raf)});
  readButtons(); loading=false; hide('loadmsg',true);last=performance.now();raf=requestAnimationFrame(loop);
 }catch(e){
  console.error(e);busted=true;F.classList.add('failed');labeltext('loadmsg','3Dを起動できませんでした。SafariまたはChromeで開いてください。');$('start').disabled=true;
 }
}
function canRun(){return started&&!menu&&!busted&&!ended}
function canOpenShop(){
 return canRun()&&!s.end&&s.phase==='deck'&&s.shop?.stage==='moored'&&!catchSequence.active&&!s.deckPropEvent&&liftT<=0;
}
function syncShopOffer(){
 const off=!canOpenShop();
 hide('buyOpen',off);hide('deckEvents',off);
}
function resetVoyage(toTitle=false){
 if(busted||loading)return;
 if(!toTitle){aud();if(voice?.state==='suspended')voice.resume().catch(()=>{});}
 homeView?.reset();dockView?.reset();setDockMode(false);lastDock=-1;F.removeAttribute('data-dock');hide('homeCut',true);hide('homeSheet',true);hide('homeEpilogue',true);homeNear=homeFocus=false;
 merchantUI?.reset();Object.values(merchantViews??{}).forEach(x=>x.reset());coldView?.reset();cine?.reset();pirateIntro?.reset();krakenView?.reset();suzukiEvent?.reset();propVisual?.reset();propRetired.clear();propMix=0;propPlayer=null;world?.setSinking?.(0);stormFX?.clear();fishFX?.reset();banter.reset();crewMotion?.begin();lastFishImpact=-1;reelPulse=0;soundReelTime=0;waterUI()?.classList.remove('active');
 mounting=null;mounted=false;resultsShown=false;kiteArc=null;schoolAnnounced=-1;schoolState=null;lastFightStage='';liftT=0;deckSlap=false;netPoint.set(0,0,0);tunaArt.net.visible=false;flying=floatLanded=false;retrieveT=0;signalFlare.clear();lastGust=-2;
 catchSequence.reset();hide('catchReveal',true);labeltext('catchAnnounce','');rareLift=false;menuReturnEl=null;seenShopStage='';if(rareModel)rareModel.visible=false;
 for(const id of Object.keys(supplies)){stock[id]=true;inventory[id]=false;}supplyFocus=null;
 ramStarted=false;windPose=0;landingLean=0;ramPulse=0;fishEventLast='';fishEventImpact=-1;game.act('restart');started=!toTitle;ended=false;menu='';px=0;pz=1.4;yaw=.13;pitch=-.045;prevSeq=-1;prevPhase='';prevHP=100;prevPool=0;krakenHitAge=Infinity;crewOut.clear();deadcam=0;endingT=0;shake=0;hit=0;shooting=false;keys.clear();releasePads();
 paintPirateTarget();syncShopOffer();
 hide('intro',!toTitle);hide('names',toTitle);hide('end',true);hide('help',true);hide('log',true);hide('buySheet',true);hide('endingIndex',true);
 hide('hud',toTitle);hide('controls',toTitle);hide('focus',toTitle);hide('actionHint',toTitle);hide('caption',true);saidUntil=-1;
 if(!toTitle){sync();return;}
 F.classList.remove('is-playing','is-sheet','pirate-intro','fishing-fight','kraken-run');
 stormAudio?.step(.62,false);$('start').focus({preventScroll:true});
}
function show(which){
 const prior=menu;
 if(!prior&&which)menuReturnEl=document.activeElement;
 if(which&&signalFlare.clear())renderer.render(scene,camera,s.time,s.phase);
 menu=which;F.classList.toggle('is-sheet',!!menu);releasePads();keys.clear();syncShopOffer();
 hide('help',which!=='help');hide('log',which!=='log');hide('endingIndex',which!=='endings');
 if(which==='endings')paintEndingIndex();
 hide('buySheet',which!=='buy');hide('homeSheet',which!=='home');
 if(which==='log')ledger();
 if(ended&&resultsShown)hide('end',!!which);
 if(which==='buy')paintReceipt();
 if(which==='home')paintHome();
 if(which&&prior!==which){
  const focus={home:'homeContinue',buy:'buyClose',log:'closelog',help:'closehelp',endings:'closeEndings'}[which];
  if(focus)$(focus).focus({preventScroll:true});
 }else if(!which&&menuReturnEl){
  if(menuReturnEl.isConnected&&!menuReturnEl.hidden)menuReturnEl.focus({preventScroll:true});menuReturnEl=null;
 }
}
function paintEndingIndex(){
 const list=$('endingList');
 labeltext('endingCount','発見 '+endingRecord.count+' / '+endingEntries.length);
 list.replaceChildren(...endingIndexRows(endingRecord).map(({known,title,detail:caption},i)=>{
  const row=document.createElement('li'),number=document.createElement('span'),name=document.createElement('b'),detail=document.createElement('small');
  row.className='record-entry'+(known?' is-known':'');number.textContent=String(i+1).padStart(2,'0');
  name.textContent=title;detail.textContent=caption;
  row.append(number,name,detail);return row;
 }));
}
function paintHome(){
 labeltext('homeShare',fmtYen(s.share));labeltext('homeDebt',fmtYen(s.debt));labeltext('homeCount',s.count+'人');
 labeltext('homeNotice',s.debt===0?'借金は完済できる。帰港するとこの航海が終わる。':'借金は残るけど、今の取り分は持ち帰れる。');
}
function openHome(){
 if(!homeNear||!mayReturn(s)||!canRun()||catchSequence.active||liftT>0)return false;
 aud();snd('reelTick');show('home');return true;
}
function confirmHome(){
 if(menu!=='home'||!mayReturn(s)||!homeNear)return;
 if(!game.act('returnHome'))return;
 show('');sync();
}
function paintHomeEnding(home){
 hide('homeEpilogue',!home);hide('reportStats',!home);hide('reportChart',!home);hide('replayDock',!home);hide('endMoney',!!home);
 labeltext('reportCode',home?reportCodes[home.route]:'操業打ち切り');
 if(!home)return;
 labeltext('reportShare',fmtYen(home.share));labeltext('reportDebt',fmtYen(home.debt));labeltext('reportCrew',home.crew+'人');
 labeltext('reportChartTime','航海 '+Math.floor(s.time/60)+'分'+String(Math.floor(s.time%60)).padStart(2,'0')+'秒');
 const roster=$('homeRoster'),log=$('homeLogs');
 roster.replaceChildren();log.replaceChildren();
 labeltext('homeScanText',home.route==='mirror'?'埠頭で確認　'+home.recorded+'人':'岸壁の点呼　帰港 '+home.crew+'人');
 for(const id of [...IDS,'player',...(home.route==='mirror'?['impostor']:[])]){
  const item=document.createElement('span');item.className='home-person';
  const active=home.crewIds.includes(id);
  item.classList.toggle('absent',!active&&id!=='impostor');item.classList.toggle('impostor',id==='impostor');
  const mark=document.createElement('i');mark.setAttribute('aria-hidden','true');item.append(mark,document.createTextNode(id==='impostor'?'ヌー？':WHO[id]));roster.append(item);
 }
 if(home.log.length){const stamp=document.createElement('small');stamp.textContent=home.log.join(' ／ ');log.append(stamp);}
 for(const tale of home.epilogue){const p=document.createElement('p');p.textContent=tale;log.append(p);}
}
function paintReceipt(){
 const shop=s.shop;if(!shop)return;
 labeltext('shopFunds',fmtYen(s.funds));
 labeltext('shopBerth',shop.side>0?'右舷で並走中':'左舷で並走中');
 for(const id of shopIds){
  const item=SHOP_GOODS[id],button=$('shop-buy-'+id);
  const note=shop.sold[id]||s.merchantUsed[id]?'売り切れ':s.shopKit[id]?'持っている':!canUseKit(id)?'対象の乗組員が不在':s.funds<item.price?'資金不足':'購入する';
  button.disabled=note!=='購入する';
  button.textContent=note;
 }
}
function buyAction(id=null){
 if(!started||ended||menu!=='buy')return;
 aud();
 if(!game.act(id?'shopBuy':'shopDismiss',id))return;
 if(id){snd('land');paintReceipt();ui();}
 else {show('');sync();}
}
function useShopItem(id){
 if(!canRun()||catchSequence.active||liftT>0||s.phase!=='deck')return;
 if(Math.abs(px)<1.06&&pz>3.02&&pz<5.17){
  showLine('操舵室','甲板に出てから使おう。',1.7);return;
 }
 aud();if(!game.act('useShop',id))return;
 if(id==='blackFlare')signalFlare.launch(id,performance.now());else snd('reelTick');
 sync();
}
function ledger(){
 const box=$('ledger');box.replaceChildren();
 function row(a,b){const r=document.createElement('div');r.className='ledger-row';for(const q of [a,b]){const z=document.createElement('span');z.textContent=q;r.append(z);}box.append(r);}
 row('水揚げ総額',fmtYen(s.pool));if(s.shopSpent)row('商船の仕入れ','−'+fmtYen(s.shopSpent));row('分配原資 '+fmtYen(s.funds)+' ÷ '+s.count+'人','取り分 '+fmtYen(s.share));
 for(const id of IDS){row(WHO[id]+(s.crew[id].active?'':'（離脱）'),fmtYen(s.crew[id].earnings));}
 row('あなたの釣果',fmtYen(s.playerEarnings));
 if(!s.ledger.length)row('まだ記録がありません','―');
 for(const a of s.ledger.slice(-12).reverse())row((a.who==='shop'?'商船':WHO[a.who]??a.who)+(a.special==='pirate-loss'?' / 海賊被害・':' / ')+a.fish,fmtYen(a.price));
}
function action(id){
 if(!canRun()||catchSequence.active||s.phase==='pirateIntro')return false;
 aud();
 if(id==='talk'&&homeFocus&&openHome())return true;
 if(id==='talk'&&supplyFocus)return takeSupply(supplyFocus);
 if(id in inventory){
  if(!inventory[id]||s.phase!=='deck')return false;
  if(Math.abs(px)<1.06&&pz>3.02&&pz<5.17){showLine('操舵室','甲板に出てから使おう。',1.7);return false;}
  if(id==='tv'||id==='camera')return useStoryProp(id);
 }
 if(id==='talk'&&!activeTarget){showLine('甲板','相手に視点を合わせて「話す」。',2);return false}
 if(id==='punch'){
  if(!punchPhases.includes(s.phase)||hit>.045)return false;
  hit=.31;snd('punchAir');
  if(s.phase!=='deck')return true;
  const target=nearestPunch(px,pz,yaw,IDS.filter(k=>s.crew[k].active&&k!==propMember(s.deckPropEvent)&&!(k==='suzuki'&&s.suzukiKnocked)).map(k=>({id:k,x:sprites[k].position.x,z:sprites[k].position.z})));
  if(!target)return true;
  const landed=game.act('punch',target);
  if(landed){snd('punchContact');shake=.11;poses[target].userData.hitAt=s.time;if(target==='ondas'&&s.phase==='deck'){activeTarget=target;yell=.54;}}
  if(s.end)sync();
  return true;
 }
 let phase=s.phase;
 if((id==='fire'||id==='fish')&&(phase==='pirate'||phase==='pirateWait')&&!mounted){
  if(!mounting){
   mounting={x:px,z:pz,yaw,pitch,t:0};
   showLine('鈴木さん','前甲板の砲座へ！',1.6);
  }
  return true;
 }
 if(id==='fire'&&phase==='pirateWait')return false;
 if(id==='fish'&&liftT>0)return false;
 const aim=(id==='fish'&&phase==='deck')?castLanding(px,pz,yaw,pitch):null;
 const firedBefore=s.pirateShot;
 let ok=game.act(id,id==='fish'||id==='talk'?activeTarget:null,aim?{wet:aim.wet,school:school?.quality(s.time,aim)??0}:id==='fire'?{aim:readPirateAim()?raidSight.pick:false}:undefined);
 if(ok&&id==='fish'){
  if(phase==='deck'){
   retrieveT=0;flying=false;floatLanded=false;liftT=0;deckSlap=false;
   if(aim){castMark.set(aim.x,aim.y,aim.z);castSurface=aim.surface;castReach=aim.reach;castBearing=yaw;}
  }
  const cancelled=(phase==='cast'||phase==='kiteCast')&&s.phase==='deck';
  if(cancelled){
   retrieveFrom.copy(bobber.position);retrieveT=bobber.visible?.31:0;tip=.32;snd('retrieve');
  }else if(s.phase!=='cast'&&s.phase!=='kiteCast'){
   tip=.32;
  }

  if(s.phase==='kiteCast'){rod.updateWorldMatrix(true,false);launch.copy(rodTip);rod.localToWorld(launch);kiteArc=launch.clone();}
  if(phase==='bite'&&s.phase==='reel'){fightShake(.28,[27,25,30]);reelPulse=.44;}
 }
 if(ok&&id==='flare'){inventory.flare=false;signalFlare.launch(id,performance.now());shake=.08}
 if(ok&&id==='fuel'){inventory.fuel=false;snd('cast');shake=.10}
 if(id==='fire'&&phase==='pirate'&&mounted&&s.pirateShot!==firedBefore){
  shot=.115;shake=Math.max(shake,.15);snd('fire');
  weapon.updateWorldMatrix(true,false);mug.set(0,.016,-.705);weapon.localToWorld(mug);
  if(pirateAim)mark.copy(raidSight.hit);
  else {mark.set(Math.sin(yaw)*-28,Math.sin(pitch)*18,Math.cos(yaw)*-28).add(camera.getWorldPosition(new T.Vector3()));}
  stormFX?.burst(mug,mark,'fire');
  if(ok){
   const part=raidSight.pick.part,r=s.pirateRaid;
   const broken=(part==='sail'||part==='plank'||part==='rope')&&r[part]===0;
   stormFX?.burst(mug,mark,broken&&part==='plank'?'crack':'pirateHit');
   if(broken){
    if(part!=='rope')snd(part==='sail'?'tearSail':'breakPlank');
    readPirateAim();
    rumble([22,28,40]);
   }else snd('pirateHit');
  }
  else if(pirateAim){stormFX?.burst(mug,mark,'pirateHit');snd('ricochet');}
 }
 if(s.end)sync();
 return !!ok;
}
function showLine(name,txt,ttl=3.4){labeltext('speaker',name??'');labeltext('said',txt??'');hide('caption',false);saidUntil=performance.now()/1000+ttl}
let saidUntil=-1,shooting=false,shootNext=0,buttonTouches=null;
let krakenHitAge=Infinity,krakenHitSide=1;
const calmMotion=matchMedia('(prefers-reduced-motion: reduce)');
function flash(){let a=$('flash');a.classList.add('on');setTimeout(()=>a.classList.remove('on'),70)}
function releasePads(){buttonTouches?.reset();lp=null;sp=null;sx=sy=0;rodTouch.reset();lastWind=false;lastSteer=0;stressKick=0;krakenGesture.cancel();merchantDrag=null;shooting=false;dx=dy=0;$('knob').style.setProperty('--dx','0px');$('knob').style.setProperty('--dy','0px')}
function readButtons(){
 buttonTouches=bindButtonTouch(F,{
  press(b,id){
   if(!canRun())return null;
   if(b.id==='fish'&&['pirate','pirateWait'].includes(s.phase)){
    beginFire();return ()=>{shooting=false;};
   }
   return null;
  }
 });
 const refreshCaptionClear=()=>{
  // Measure in field coordinates so a portrait device rotated to landscape
  // still reserves the correct left/right lanes.
  const width=F.clientWidth,height=F.clientHeight;
  const get=(id)=>{
   const el=$(id);if(!el.offsetWidth||!el.offsetHeight)return null;
   let x=0,y=0;
   for(let p=el;p&&p!==F;p=p.offsetParent){x+=p.offsetLeft;y+=p.offsetTop;}
   return {left:x,right:x+el.offsetWidth,top:y};
  };
  const leftControls=['stick'].map(get).filter(Boolean);
  const rightControls=['actions'].map(get).filter(Boolean);
  const left=leftControls.reduce((n,b)=>Math.max(n,b.right+10),12);
  const right=rightControls.reduce((n,b)=>Math.min(n,b.left-10),width-12);
  const room=right-left, fallback=room<155;
  const bottom=fallback?[...leftControls,...rightControls].reduce((n,b)=>Math.max(n,height-b.top+9),12):12;
  F.style.setProperty('--caption-bottom',bottom+'px');
  F.style.setProperty('--caption-center',(fallback?width/2:(left+right)/2)+'px');
  F.style.setProperty('--caption-room',(fallback?width-24:room)+'px');
 };
 const controlsObserver=new ResizeObserver(refreshCaptionClear);
 for(const id of ['field','actions','stick'])controlsObserver.observe($(id));
 refreshCaptionClear();
 $('replayDock').onclick=()=>{if(!s.end?.home)return;endingT=harborDuration;lastDock=-1;resultsShown=false;hide('end',true);hide('caption',true);hide('homeCut',true);};
 $('homeStation').onclick=openHome;$('homeCancel').onclick=$('homeContinue').onclick=()=>show('');$('homeConfirm').onclick=confirmHome;
 $('start').onclick=()=>resetVoyage();$('returnTitle').onclick=()=>resetVoyage(true);$('guide').onclick=()=>show('help');
 $('openEndings').onclick=()=>show('endings');$('closeEndings').onclick=()=>show('');
 $('buyOpen').onclick=()=>{if(canOpenShop())show('buy');};
 $('buyClose').onclick=()=>show('');
 $('buyDecline').onclick=()=>buyAction();
 for(const id of shopIds){
  const item=SHOP_GOODS[id],card=document.createElement('article');
  card.className='merchant-good';
  const h=document.createElement('b'),detail=document.createElement('p'),price=document.createElement('strong'),button=document.createElement('button');
  const icon=document.createElementNS('http://www.w3.org/2000/svg','svg'),glyph=document.createElementNS('http://www.w3.org/2000/svg','use');
  icon.setAttribute('class','ship-icon');icon.setAttribute('aria-hidden','true');glyph.setAttribute('href','#ic-'+item.icon);icon.append(glyph);
  h.append(icon,document.createTextNode(item.name));detail.textContent=item.detail;price.textContent=fmtYen(item.price);
  button.id='shop-buy-'+id;button.textContent='購入する';button.setAttribute('aria-label',item.name+'を購入');button.onclick=()=>buyAction(id);
  card.append(h,detail,price,button);$('shopGoods').append(card);
  const use=document.createElement('button'),label=document.createElement('b');
  use.id='shop-use-'+id;use.className='merchant-kit';use.hidden=true;label.textContent=item.name;use.append(label);use.onclick=()=>useShopItem(id);
  $('items').append(use);
 }
 $('closehelp').onclick=()=>show('');$('logbutton').onclick=()=>{if(!catchSequence.active)show('log');};$('endlog').onclick=()=>show('log');$('closelog').onclick=()=>show('');
 for(const id of Object.keys(supplies))$('supply-'+id).onclick=()=>takeSupply(id);
 for(const id of [...supplyIds,'talk','punch'])$(id).onclick=()=>action(id);
 function beginFire(){shooting=true;shootNext=performance.now()+142;action('fire');}
 $('fish').addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||e.button!==0||!canRun()||!['pirate','pirateWait'].includes(s.phase))return;
  e.preventDefault();$('fish').setPointerCapture(e.pointerId);beginFire();
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])$('fish').addEventListener(event,e=>{if(e.pointerType!=='touch')shooting=false;});
 $('fish').onclick=e=>{if(s.phase!=='reel'&&(!['pirate','pirateWait'].includes(s.phase)||e.detail===0))action('fish');};
 const pad=$('stick');function padmove(e){
  const rect=pad.getBoundingClientRect(),c=toLocal(rect.x+rect.width/2,rect.y+rect.height/2),p=toLocal(e.clientX,e.clientY),r=Math.max(22,pad.clientWidth*.31);
  sx=sat((p.x-c.x)/r,-1,1);sy=sat((p.y-c.y)/r,-1,1);
  if(s.phase==='reel')sy=0;const mag=Math.max(1,Math.hypot(sx,sy));sx/=mag;sy/=mag;
  $('knob').style.setProperty('--dx',sx*r+'px');$('knob').style.setProperty('--dy',sy*r+'px')
 }
 pad.addEventListener('pointerdown',e=>{if(!canRun()||['reel','pirateIntro','kraken'].includes(s.phase)||sp!==null)return;e.preventDefault();e.stopPropagation();sp=e.pointerId;pad.setPointerCapture(sp);padmove(e)});
 pad.addEventListener('pointermove',e=>{if(e.pointerId===sp)padmove(e)});
 for(const n of ['pointerup','pointercancel','lostpointercapture'])pad.addEventListener(n,e=>{if(e.pointerId===sp){sp=null;sx=sy=0;$('knob').style.setProperty('--dx','0px');$('knob').style.setProperty('--dy','0px')}});
 F.addEventListener('pointerdown',e=>{
  if(!canRun()||s.phase==='pirateIntro'||e.button!==0||e.target.closest('button,#stick,.sheet'))return;
  const p=toLocal(e.clientX,e.clientY);
  if(s.phase==='merchantEvent'){
   const kind=s.merchantEvent.kind;
   if(kind==='salvage'&&s.merchantEvent.stage==='play'){
    if(!merchantDrag){merchantDrag={id:e.pointerId,x:p.x,y:p.y};e.preventDefault();F.setPointerCapture(e.pointerId);}
   }else if(kind==='crab'&&s.merchantEvent.stage==='play'&&s.merchantEvent.choice&&!merchantDrag){
    merchantDrag={id:e.pointerId,x:p.x,y:p.y};e.preventDefault();F.setPointerCapture(e.pointerId);
   }
   return;
  }
  if(s.phase==='kraken'){
   if(!s.krakenFinishLeft&&krakenGesture.start(e.pointerId,p.x,p.y,F.clientWidth)){
    aud();e.preventDefault();F.setPointerCapture(e.pointerId);
   }
   return;
  }
  if(s.phase==='reel'){
   if(!s.landable&&rodTouch.start(e.pointerId,p.x,p.y,performance.now(),F.clientWidth)){
    aud();e.preventDefault();F.setPointerCapture(e.pointerId);
   }
   return;
  }
  if(lp!==null)return;
  lp=e.pointerId;F.setPointerCapture(lp);dx=p.x;dy=p.y;
 });
 F.addEventListener('pointermove',e=>{
  if(!canRun())return;
  const p=toLocal(e.clientX,e.clientY);
  if(s.phase==='merchantEvent'){
   if(s.merchantEvent.kind==='salvage'){
    if(e.pointerId===merchantDrag?.id){
     const h=p.x-merchantDrag.x,a=Math.abs(p.y-merchantDrag.y);
     if(Math.abs(h)>=35&&Math.abs(h)>a*1.18){
      merchantPick(h<0?'haulLeft':'haulRight');merchantDrag=null;
     }
    }
   }else if(e.pointerId===merchantDrag?.id){
    const v=p.y-merchantDrag.y,a=Math.abs(p.x-merchantDrag.x);
    if(v>34&&v>a*1.18){merchantPick('pull');merchantDrag=null;}
   }
   return;
  }
  if(s.phase==='kraken'){
   if(krakenGesture.move(e.pointerId,p.x,p.y))e.preventDefault();
   return;
  }
  if(rodTouch.move(e.pointerId,p.x,p.y,performance.now())){e.preventDefault();return;}
  if(lp!==e.pointerId||['reel','pirateIntro'].includes(s.phase))return;
  const xs=p.x-dx,ys=p.y-dy;dx=p.x;dy=p.y;yaw-=xs*.0065;pitch=sat(pitch-ys*.0049,-1.08,.87);
 });
 for(const n of ['pointerup','pointercancel','lostpointercapture'])F.addEventListener(n,e=>{
  if(merchantDrag?.id===e.pointerId)merchantDrag=null;
  if(s.phase==='kraken'&&n==='pointerup'){
   const p=toLocal(e.clientX,e.clientY);
   krakenGesture.move(e.pointerId,p.x,p.y);
  }
  if(krakenGesture.end(e.pointerId))return;
  if(rodTouch.has(e.pointerId)){
   rodTouch.end(e.pointerId,performance.now(),n==='pointerup');
  }
  if(lp===e.pointerId){lp=null;dx=dy=0;}
 });
 F.addEventListener('contextmenu',e=>e.preventDefault());
 F.addEventListener('selectstart',e=>{
  if(e.target.closest?.('button,#stick,#view'))e.preventDefault();
 });
 window.addEventListener('keydown',e=>{
  if(e.target.tagName==='SUMMARY'||e.target.tagName==='BUTTON'&&e.code==='Space'&&(menu||s.phase==='merchantEvent'))return;
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
  if(e.code==='Escape'){if(menu)show('');else if(started)show('help');return}
  keys.add(e.code);
  if(!canRun())return;
  if(s.phase==='merchantEvent'){
   if(!e.repeat&&e.code==='Space')merchantPick(s.merchantEvent?.kind==='salvage'?'cut':'pull');
   return;
  }
  const c={Space:['pirate','pirateWait'].includes(s.phase)?'fire':'fish',KeyE:'talk',KeyQ:'punch',KeyR:'flare',KeyF:'fuel',KeyT:'tv',KeyC:'camera'}[e.code];
  if(e.code==='Space'&&s.phase==='reel')return;
  if(c&&!e.repeat)action(c);
 });
 window.addEventListener('keyup',e=>keys.delete(e.code));
 window.addEventListener('blur',()=>{releasePads();keys.clear()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){releasePads();keys.clear();signalFlare.clear();stormAudio?.step(.62,false)}last=performance.now()});
}
function targetNPC(){
 if(s.phase==='coldstore'){activeTarget=null;return;}
 camera.updateMatrixWorld(true);lookVec.set(0,0,-1).applyQuaternion(camera.quaternion).normalize();
 playerVec.copy(camera.position);let best=.913,out=null;
 for(const id of IDS){
  if(!s.crew[id].active||id===propMember(s.deckPropEvent)||id==='suzuki'&&s.suzukiKnocked||s.phase==='kite'&&id==='arrow')continue;
  const a=sprites[id];v.copy(a.position).add(vv.set(0,.99,0)).sub(playerVec);let d=v.length();
  if(d>3.2||d<.15)continue;
  let n=lookVec.dot(v.normalize());
  if(d<1.2)n+=.023;
  if(n>best){best=n;out=id;}
 }
 activeTarget=out;
 readPirateAim();
}
function readPirateAim(){
 pirateAim=s.phase==='pirate'&&mounted&&raidSight.read(s,F.clientWidth,F.clientHeight,yaw,pitch);
 return pirateAim;
}
function updateCamera(t,dt){
 const forward=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-sy;
 const side=(keys.has('KeyD')?1:0)-(keys.has('KeyA')?1:0)+sx;
 if(canRun()&&(s.phase!=='coldstore'||s.coldstore?.stage==='chase')&&!mounted&&!mounting&&!['reel','kraken','bite','kiteCast','pirateExit','pirateIntro','merchantEvent'].includes(s.phase)){
  if(s.phase==='coldstore'){yaw=0;pitch=-.06;}else {if(keys.has('ArrowLeft'))yaw+=dt*1.65;if(keys.has('ArrowRight'))yaw-=dt*1.65;}
  const d=Math.max(1,Math.hypot(forward,side));const speed=s.phase==='coldstore'?4.16:3.42;
  const ax=sat(px+(-Math.sin(yaw)*forward+Math.cos(yaw)*side)*dt*speed/d,-2.0,2.0);
  const az=sat(pz+(-Math.cos(yaw)*forward-Math.sin(yaw)*side)*dt*speed/d,-6.45,6.0);
  if(!cabinWallAt(ax,pz,.13))px=ax;
  if(!cabinWallAt(px,az,.13))pz=az;
 }
 if(!started){camera.position.set(5.2+.24*Math.sin(t*.13),3.4,-9.9);camera.lookAt(.1,.96,.15);camera.updateMatrixWorld(true);return}
 if(s.phase==='kite'){
  const arrow=sprites.arrow.position,ax=arrow.x-px,az=arrow.z-pz;
  const aimUp=sat(Math.atan2(arrow.y+1.28-1.59,Math.max(1,Math.hypot(ax,az))),-.32,.90);
  pitch=approach(pitch,aimUp,dt*3.65);yaw+=wrapAngle(Math.atan2(-ax,-az)-yaw)*Math.min(dt*3.25,1);
 }
 if(mounting){
  const x=mounting; x.t+=dt;
  let u=clamp01(x.t/pirateMountSeconds),e=u*u*(3-2*u);
  const edge=x.z>2.9?(x.x<0?-1.41:1.41):x.x;
  const route1=clamp01(e*3.0),route2=clamp01((e-.17)/.62),route3=clamp01((e-.68)/.32);
  px=x.z>2.9?approach(approach(x.x,edge,route1),mountSpot.x,route3):approach(x.x,mountSpot.x,e);
  pz=approach(x.z,mountSpot.z,route2);
  const toward=(pirate?.visible?Math.atan2(px-pirate.position.x,pz-pirate.position.z):0);
  yaw=x.yaw+wrapAngle(toward-x.yaw)*e;pitch=approach(x.pitch,.012,e);
  if(u>=1){mounting=null;mounted=true;showLine('砲座','光る弱点を追え。帆を破れば減速、舷板を割れば中も狙える。',2.65)}
 }
 const walking=!mounted&&(!!mounting||canRun()&&Math.abs(forward)+Math.abs(side)>.1&&(!['reel','bite','kraken','kiteCast'].includes(s.phase)));
 let ey=1.60+(walking?Math.sin(t*12.3)*.039:Math.sin(t*2.2)*.012)+yell*.13;let cx=px,cz=pz;
 const settingNet=s.phase==='reel'&&(s.fightStage==='leap'||s.landable);
 if(settingNet&&landingLean<.11)landingSide=Math.sign(fightPoint.x||castMark.x||1);
 landingLean=approach(landingLean,settingNet?1:liftT>0?.65*clamp01(liftT/.86):0,dt*(settingNet?4.6:3.9));
 if(landingLean>.002){
  const z=sat(pz,-5.9,6.1),rail=Math.min(2.28,deckWidth(z)*.83);
  cx=approach(px,landingSide*rail,landingLean);
  ey+=.41*landingLean;
 }
 if(s.end?.id==='overboard'){
  deadcam=Math.min(2.8,deadcam+dt*1.88);cx=px+deadcam*.92;cz=pz+deadcam*.28;
 }
 const j=shake+jitter();camera.position.set(cx+(Math.random()-.5)*j,ey-deadcam+(Math.random()-.5)*j,cz);
 let viewPitch=pitch,viewYaw=yaw;
 if(s.phase==='cast'||s.phase==='bite'){
  const hooked=s.phase==='bite',u=hooked?1:clamp01((s.phaseTime-.43)/.58);
  const bearing=Math.atan2(cx-castMark.x,cz-castMark.z);
  const down=Math.atan2(castMark.y+.2-ey,Math.max(1,Math.hypot(cx-castMark.x,cz-castMark.z)));
  viewYaw+=sat(wrapAngle(bearing-yaw),-.67,.67)*u*.68;
  viewPitch=approach(pitch,down,u*.50)-(hooked?biteTug(s.phaseTime)*.085:0);
 }
 if(s.phase==='reel'&&lastFightStage){
  const dx=fightPoint.x-cx,dz=fightPoint.z-cz;
  const lead=s.fishEvent==='ram'?.84:(s.fightStage==='leap'||s.landable||s.fishEvent==='jump')?.86:.58;
  viewYaw+=sat(wrapAngle(Math.atan2(-dx,-dz)-yaw),-.88,.88)*lead;
  const targetY=(s.fightStage==='leap'||s.fishEvent==='jump')?s.depth*-.42-.57:-.66;
  viewPitch=approach(pitch,Math.atan2(targetY-ey,Math.max(1.6,Math.hypot(dx,dz))),lead);
 }else if(liftT>0){
  const f=Math.sin(Math.PI*clamp01((liftLength-liftT)/(liftLength+.20)));
  viewYaw+=sat(wrapAngle(Math.atan2(cx-liftDeck.x,cz-liftDeck.z)-yaw),-.95,.95)*f*.77;
  viewPitch=approach(pitch,-.43,f*.65);
 }
 const kick=s.phase==='reel'?stressKick:0;
 camera.rotation.set(viewPitch-deadcam*.28+(Math.random()-.5)*j*.46+kick*Math.sin(t*48)*.025,viewYaw+(Math.random()-.5)*j*.43,deadcam*.27+(s.phase==='kraken'?-s.steer*.09:s.phase==='reel'?-lastTilt*.038+kick*Math.sin(t*39)*.038:0),'YXZ');
 if(yell>0&&activeTarget==='ondas'&&poses.ondas){let a=sprites.ondas;a.position.x+=(px-a.position.x)*dt*2.8;a.position.z+=(pz-a.position.z)*dt*2.8;a.rotation.y=Math.atan2(px-a.position.x,pz-a.position.z)-poses.ondas.rotation.y;}
 camera.updateMatrixWorld(true);
}
function jitter(){return s.phase==='reel'?.011*s.tension:0}
function flexRod(t,tilt){
 const reel=s.phase==='reel',heavy=reel?(s.tension||0):0, surge=reel?(s.surge||0):0;
 const bend=heavy*.48+surge*.21+reelPulse*.12+(s.phase==='bite'?biteTug(s.phaseTime)*.51:0);
 const a=new T.Vector3(.054,.15,-.23),b=new T.Vector3(),d=new T.Vector3(),up=new T.Vector3(0,1,0);
 for(let i=0;i<springs.length;i++){
  const f=(i+1)/springs.length, f2=f*f;
  b.set(.054-.026*f+(tilt*.42+(s.fishDir||0)*heavy*.25)*f2+Math.sin(t*24-f*4.4)*surge*.022*f2,.15+.71*f-bend*f2,-.23-.96*f-.16*bend*f2);
  d.copy(b).sub(a);const q=springs[i];q.position.copy(a).lerp(b,.5);q.scale.y=d.length()+.003;q.quaternion.setFromUnitVectors(up,d.normalize());a.copy(b);
 }
 rodTip.copy(a);
}
function visuals(t,dt,tilt){
 if(ended)endingT+=dt;
 if(s.end?.id!=='boarded'&&sprites.boarder)sprites.boarder.visible=false;
 const [w,h]=wh();crewMotion?.time(s,t);reelPulse=Math.max(0,reelPulse-dt*1.7);tip=Math.max(0,tip-dt);hit=Math.max(0,hit-dt);shot=Math.max(0,shot-dt);shake=Math.max(0,shake-dt*.63);yell=Math.max(0,yell-dt);
 const beats=cine?.active?null:suzukiEvent?.pose(s,t,dt);
 const doingProp=propMember(s.deckPropEvent);
 for(const id of IDS){
  const actor=sprites[id],orig=trans[id], c=s.crew[id],m=poses[id];
  if(!c.active&&(id==='suzuki'&&s.suzukiExiled||propRetired.has(id))){actor.visible=false;labels[id].className='name';crewMotion?.prop(id,s,t,false,false);continue;}
  if(c.active){
   if(id===doingProp||id==='suzuki'&&beats?.captain||id==='ondas'&&beats?.carrier){}
   else if(id==='nu'&&(s.phase==='reel'&&(s.fightStage==='leap'||s.landable)||liftT>0)){
    const target=liftT>0?liftDeck:fightPoint,side=Math.sign(target.x||1);
    const seat=netHelperSeat(px,pz,target.x,target.z,side);
    actor.position.x=approach(actor.position.x,seat.x,dt*7);
    actor.position.z=approach(actor.position.z,seat.z,dt*7);
    blendCrewFacing(actor,{yaw:Math.atan2(target.x-seat.x,target.z-seat.z)-orig[3],pitch:.19,roll:side*.12},dt);

   }else if(s.phase==='kite'&&id==='arrow'){
    const p=s.phaseTime, w=clamp01(p/.64),gust=Math.sin(p*6.2)+.48*Math.sin(p*11.7+.3);
    actor.position.x=orig[0]+w*(p*.51+gust*(.22+.10*p));
    actor.position.y=orig[1]+Math.min(9.0,1.43*p+w*.82)+w*.50*Math.sin(p*5.1);
    actor.position.z=orig[2]-p*.99+gust*.14*w;
    blendCrewFacing(actor,arrowKiteFacing(p),dt);
    if(p>lastGust+.64&&Math.sin(p*5.8)>.6){lastGust=p;shake=Math.max(shake,.10);snd('kiteYank');}

   }else{
if(!(id==='ondas'&&yell>0)&&!cine?.active)crewMotion?.pose(id,s,t,dt,{x:px,z:pz});
   }
  }else{
   if(!crewOut.has(id)){
    crewOut.set(id,{t,p:actor.position.clone(),roll:actor.rotation.z,splashed:false});
    if(id==='arrow'&&s.kiteOutcome==='sea')snd('throw');
   }
   const d=crewOut.get(id),a=t-d.t,sky=id==='arrow'&&s.kiteOutcome==='sky';
   const slamming=id==='arrow'&&s.kiteOutcome==='sea';
   actor.position.set(d.p.x+Math.sign(d.p.x||1)*a*(slamming?3.5:1.9),d.p.y+(sky?a*a*1.4:slamming?-3.1*a-9.0*a*a:.68*a-2.35*a*a),d.p.z-a*(sky?3.2:1.1));actor.rotation.z=d.roll+Math.sign(d.p.x||1)*(slamming?1.22:sky?.46:.82)*(1-Math.exp(-a*3.5));
   if(slamming&&!d.splashed&&actor.position.y<=-.84){
    d.splashed=true;snd('splash');actor.getWorldPosition(mug);mug.y=-.81;stormFX?.burst(mug,null,'splash');
   }
   actor.visible=a<2.35;labels[id].className='name';crewMotion?.prop(id,s,t,false,false);continue;
  }
  const clearing=liftT>0||s.phase==='reel'&&(s.fightStage==='leap'||s.landable);
  const target=liftT>0?liftDeck:fightPoint;
  actor.visible=true;
  if(clearing){
   const distance=Math.hypot(actor.position.x-camera.position.x,actor.position.z-camera.position.z);
   projected.set(actor.position.x,actor.position.y+1.25,actor.position.z);
   boat.localToWorld(projected);projected.project(camera);
   const fillsForeground=projected.z<1&&projected.z>-1&&Math.abs(projected.x)<.77&&distance<3.7;
   actor.visible=!fillsForeground&&clearOfCatch(camera.position.x,camera.position.z,target.x,target.z,actor.position.x,actor.position.z);
  }
  crewMotion?.prop(id,s,t,actor.visible&&s.phase!=='merchantEvent'&&!cine?.active&&!ended&&!(id==='nu'&&clearing)&&!(id==='ondas'&&beats?.carrier)&&id!==doingProp,actor.visible);
  projected.copy(actor.position).add(v.set(0,id==='suzuki'?2.22:2.10,0));boat.localToWorld(projected);projected.project(camera);
  const allowed=s.phase!=='coldstore'&&id!==doingProp&&actor.visible&&started&&!ended&&s.phase!=='reel'&&liftT<=0&&!['pirate','pirateIntro','kraken'].includes(s.phase)&&!(id==='suzuki'&&s.suzukiKnocked)&&!cine?.active&&Math.abs(projected.x)<.92&&Math.abs(projected.y)<.95&&projected.z<1&&projected.z>-1&&Math.hypot(actor.position.x-px,actor.position.z-pz)<9.3;
  labels[id].className='name'+(allowed?' on':'')+(id===activeTarget?' focused':'');
  if(allowed){labels[id].style.left=((projected.x*.5+.5)*w).toFixed(1)+'px';labels[id].style.top=((.5-projected.y*.5)*h).toFixed(1)+'px';}
 }
 if(!cine?.active&&!ended)propVisual?.pose(s,t,dt);
 const p=t*3.6, reel=s.phase==='reel',k=s.phase==='kraken', using=started&&!ended&&!['kraken','coldstore','pirateExit','pirateIntro','merchantEvent'].includes(s.phase)&&!mounted&&!mounting&&!cine?.active;
 const pulse=tip>0?Math.sin(tip/.32*Math.PI):0;
 const winding=reel&&lastWind&&!s.landable&&s.fightStage!=='leap';
 const cranking=reel&&winding&&!s.rodGuide;
 const pull=reel&&!s.landable?(s.surge??0):0;
 const steerInput=s.rodGuide||0,allowedStroke=reel&&!s.landable&&s.fightStage!=='leap'&&!steerInput;
 const pulseNow=cranking?Math.pow(.5+.5*Math.sin(t*24),.55):0;
 windPose=approach(windPose,cranking?1:0,dt*13);

 gripBlend=approach(gripBlend,winding?1:0,dt*(winding?13:9));
 reelTurn+=dt*(cranking?19:winding?3:0);
 spoolTurn+=dt*(cranking?34:pull>.28&&!winding?-38*pull:winding?-10*pull:0);
 reelRig.crank.rotation.x=reelTurn;reelRig.spool.rotation.x=spoolTurn;
 reelRig.hand.visible=reel&&(gripBlend>.02||s.landable);
 gestureV.set(.16,.035,.086).applyAxisAngle(new T.Vector3(1,0,0),reelTurn);
 reelRig.hand.position.set(.122+(.071+gestureV.x*.3)*gripBlend,approach(-.24,gestureV.y,gripBlend),approach(.18,gestureV.z,gripBlend));
 reelRig.hand.rotation.z=approach(.45,-.21,gripBlend);
 const casting=s.phase==='cast'||s.phase==='kiteCast',castingPose=casting?castMotion(s.phaseTime):null;
 const tug=s.phase==='bite'?biteTug(s.phaseTime):0;
 const reelRaise=reel?clamp01(s.phaseTime/.24):0;
 rod.visible=using&&hit<=.06;rod.position.set(.32+tilt*(reel?.255:.083)+tug*.045,-.66+pulse*.19+Math.sin(p)*.013+(castingPose?.lift??0)-tug*.14+(reel?.205+.147*reelRaise+.131*gripBlend-.079*pull:0),-.50+pulse*.14+(castingPose?.reach??0)-tug*.10+(reel?.11*gripBlend-.13*pull-.062*reelRaise:0));
 rod.rotation.set(-.27+.38*pulse+(castingPose?.pitch??0)-tug*.55+(reel?.10*Math.sin(t*18)*s.tension+(s.surge||0)*.12:0)+windPose*(.24+.20*pulseNow),.087+(reel?-tilt*.49-steerInput*.13:0),-tilt*(reel?.76:.46)+(castingPose?.roll??0)+(reel?s.fishDir*.075-steerInput*.11:0)-tug*.22);flexRod(t,tilt);
 const hint=$('rodCue');
 let mode='',angle=90;
 if(reel&&rod.visible&&started&&!ended){
  if(steerInput){mode=tilt*steerInput>.31?'steer-ok':'steer';angle=steerInput>0?0:180;}
  else if(allowedStroke)mode=cranking?'wind-ok':'wind';
 }
 if(hint.dataset.mode!==mode)hint.dataset.mode=mode;
 if(mode){
  rod.updateWorldMatrix(true,false);
  projected.set(steerInput?rodTip.x:.027,steerInput?rodTip.y*.66:.13,steerInput?rodTip.z*.74:-.18);
  rod.localToWorld(projected);projected.project(camera);
  const hx=sat((projected.x*.5+.5)*100+(steerInput?7*steerInput:-12),24,78);
  hint.style.setProperty('--rod-x',hx+'%');
  hint.style.setProperty('--rod-y',sat((.5-projected.y*.5)*100-(steerInput?1:6),26,65)+'%');
  hint.style.setProperty('--rod-angle',angle+'deg');
 }
 const swing=clamp01(1-hit/.31),drive=swing<.48?Math.sin(swing/.48*Math.PI*.5):Math.pow((1-swing)/.52,1.6);
 glove.visible=started&&hit>0&&!ended&&s.phase!=='coldstore';glove.position.set(.46-drive*.34,-.43+drive*.32,-.45-drive*.47);glove.rotation.set(-.17*drive,-.34*drive,.38+drive*.36);
 weapon.visible=true;weapon.position.set(0,.94,shot*.41);
 const ay=(mounted||mounting)?sat(wrapAngle(yaw),-1.23,1.23):0;
 weapon.rotation.y=approach(weapon.rotation.y,ay,dt*9);
 weapon.rotation.x=approach(weapon.rotation.x,(mounted?sat(pitch,-.27,.45):-.015)-shot*.27,dt*11);weapon.userData.flash.visible=shot>.061;
 retrieveT=Math.max(0,retrieveT-dt);
 const returning=s.phase==='deck'&&retrieveT>0, hooked=(returning||['cast','bite','reel','kiteCast','kite'].includes(s.phase))&&started;
 line.visible=hooked;bobber.visible=hooked&&s.phase!=='kite';fish.visible=liftT>0;
 for(const m of strokes)m.visible=false;
 if(hooked){
  rod.updateWorldMatrix(true,false);v.copy(rodTip);rod.localToWorld(v);
  const travel=reel?sat(2.6+s.distance*(.39+.30*clamp01((castReach-12.2)/13.8)),3.65,27.7):11.8;
  if(returning){
   const f=1-retrieveT/.31;vv.lerpVectors(retrieveFrom,v,f*f*(3-2*f));vv.y+=Math.sin(f*Math.PI)*.51;
  }else if(s.phase==='cast'||s.phase==='bite'){
   vv.copy(castMark);
   if(s.castWet){vv.y+=.075*Math.sin(t*5.2)-tug*.53;vv.x+=tug*.17*Math.sin(t*11);}
   else boat.localToWorld(vv);
   if(s.phase==='cast'){
    if(!flying){flyFrom.copy(v);if(s.phaseTime>=castRelease){flying=true;snd('cast');}}
    const {u,arc}=floatFlight(s.phaseTime,castReach);
    if(!floatLanded&&s.phaseTime>=castArrival(castReach)){
     floatLanded=true;
     if(s.castWet){fishFX?.pulse('cast',vv);snd('castWater');}
     else {snd('step');showLine('釣り',castSurface==='cabin'?'ウキが船室に当たった。回収して海へ。':'ウキが甲板に落ちた。回収して海へ。',2.6);}
    }
    vv.lerpVectors(flyFrom,vv,u);vv.y+=arc;
   }
  }else if(s.phase==='kite'||s.phase==='kiteCast'){
   vv.copy(sprites.arrow.position).add(projected.set(0,.76,.15));boat.localToWorld(vv);
   if(s.phase==='kiteCast'){
    const f=clamp01((s.phaseTime-.22)/.40); if(!flying){kiteArc=v.clone();if(f>0){flying=true;snd('kiteCast');}}
    vv.lerpVectors(kiteArc??v,vv,f);vv.y+=Math.sin(Math.PI*f)*1.05;
   }
  }
  else{
   const theta=castBearing-(reel?s.fishDir*.66:0);
   vv.set(px-Math.sin(theta)*travel,-.82+.08*Math.sin(t*5.2)-(s.phase==='bite'?.19+.08*Math.sin(t*29):0),pz-Math.cos(theta)*travel);
   if(vv.z>-8.2&&vv.z<7.6&&Math.abs(vv.x)<3.3)vv.x=Math.sign(castMark.x||1)*(3.3+Math.abs(s.fishDir)*.49);
   if(reel){
    const ev=s.fishEvent,q=clamp01(s.fishEventProgress??0);
    if(ev==='ram'){
     if(!ramStarted){
      ramStarted=true;ramFrom.copy(fightPoint);
      const local=boat.worldToLocal(ramRail.copy(ramFrom));
      ramSign=Math.sign(local.x||castMark.x||1);
      const railZ=sat(local.z,-5.50,5.82);
      const nose=s.fishName.includes('巨大')?1.37:1.04;
      ramRail.set(ramSign*(deckWidth(railZ)+nose),-.69,railZ);
      boat.localToWorld(ramRail);
      ramContact.set(ramRail.x-ramSign*nose,-.73,ramRail.z);
     }
     const at=ramPath(ramFrom,ramRail,q);
     vv.set(at.x,at.y,at.z);
    }else ramStarted=false;
    if(ev==='circle'){
     const a=q*Math.PI*2, side=Math.sign(vv.x||castMark.x||1);
     vv.x=side*(Math.max(4.5,Math.abs(vv.x))+.95*Math.sin(a)*Math.sin(Math.PI*q));
     vv.z+=1.55*Math.sin(a)*Math.sin(Math.PI*q);
    }
    const pull=1-Math.exp(-dt*(ev==='ram'?22:ev==='jump'||s.fightStage==='leap'?10:cranking?11:5.8));
    if(!lastFightStage)fightPoint.copy(bobber.position);
    fightPoint.lerp(vv,pull);vv.copy(fightPoint);
   }
  }
  const a=line.geometry.attributes.position.array;
  for(let j=0;j<=10;j++){
   const q=j/10,w=Math.sin(q*Math.PI),off=(s.phase==='kite'?.035*Math.sin(t*25+q*14):0)*w,sag=s.phase==='kite'?.028:s.phase==='kiteCast'?.12:reel?(.20*(1-(s.tension||0))+.009):.28;
   a[j*3]=approach(v.x,vv.x,q)+off;
   a[j*3+1]=approach(v.y,vv.y,q)-w*sag;
   a[j*3+2]=approach(v.z,vv.z,q)+off*.53;
  }
  if(reel&&(cranking||steerInput)){
   const elapsed=t*(cranking?1.95:1.15);
   for(let i=0;i<strokes.length;i++){
    const m=strokes[i];if(!cranking&&i>2)continue;
    const f=1-(elapsed+i*.147)%1;
    if(f<.10||f>.91)continue;
    const end=f+(cranking?.075:.036),a0=f*10,a1=Math.min(9.99,end*10);
    const j=Math.floor(a0)*3,k=Math.floor(a1)*3,u=a0%1,b=a1%1;
    mark.set(approach(a[j],a[j+3],u),approach(a[j+1],a[j+4],u),approach(a[j+2],a[j+5],u));
    mug.set(approach(a[k],a[k+3],b),approach(a[k+1],a[k+4],b),approach(a[k+2],a[k+5],b));
    m.position.copy(mark).lerp(mug,.5);m.lookAt(mug);
    m.scale.set(cranking?1:.65,cranking?1:.65,Math.max(.08,mark.distanceTo(mug)));
    m.material.color.setHex(cranking?0x9effdf:0xffdc97);m.visible=true;
   }
  }
  line.material.color.setHex(reel?s.tension>.73?0xffc692:cranking?0xe2fcf7:0xa8e8e8:0xa8e8e8);
  line.material.opacity=s.phase==='kite'?Math.min(1,.85+.125*Math.sin(t*17)):.82;line.geometry.attributes.position.needsUpdate=true;bobber.position.copy(vv);bobber.rotation.set(.13*Math.sin(t*4)-tug*.46,0,.22*Math.sin(t*3.5+1)+tug*.37);
  if(reel){
   const stage=s.fightStage,ev=s.fishEvent??'',evQ=clamp01(s.fishEventProgress??0),leap=stage==='leap'||ev==='jump',near=s.landable||leap,run=stage==='run'||stage==='surge',was=lastFightStage;
   if(ev!==fishEventLast){
    fishEventLast=ev;fishEventImpact=s.fishEventImpact??0;
    if(ev==='jump'){snd('tunaAir');fishFX?.pulse('surge',vv);fightShake(.18,[21,16,15]);}
    if(ev==='ram'){
     snd('deepPull');reelPulse=.56;
     if(s.crew.suzuki.active&&!s.suzukiKnocked)showLine('鈴木さん',ramSign<0?'左舷へ突っ込んでくる！　巻くな！':'右舷へ突っ込んでくる！　巻くな！',1.8);
    }
    if(ev==='circle'){snd('tunaCircle');fishFX?.pulse('circle',vv);}
   }
   if(ev&&s.fishEventImpact!==fishEventImpact){
    fishEventImpact=s.fishEventImpact;
    if(ev==='ram'){
     ramPulse=s.fishEventAvoided?.51:1;stressKick=s.fishEventAvoided?.62:1;
     snd(s.fishEventAvoided?'tunaGlance':'tunaHull');
     mark.copy(ramContact);fishFX?.pulse(s.fishEventAvoided?'surge':'ram',mark);
     if(!s.fishEventAvoided)stormFX?.burst(mark,null,'splash');
     fightShake(s.fishEventAvoided?.22:.46,s.fishEventAvoided?[20,20,18]:[42,24,60,25,27]);
    }else if(ev==='jump'){
     snd('tunaBreach');fishFX?.pulse('splash',vv);fightShake(.28,[23,22,31]);
    }else if(ev==='circle')fishFX?.pulse('surge',vv);
   }

   fish.visible=near||ev==='ram'||s.distance<20&&(s.depth||0)<1.75;
   tunaScale=s.fishName.includes('巨大')?1.34:s.fishName.includes('クロマグロ')?1.14:s.fishName.includes('マグロ')?.95:.48;
   fish.position.copy(vv);fish.position.y-=(s.depth??.29)*.48+.09*Math.sin(t*10);
   const ramYaw=-Math.atan2(ramRail.z-ramFrom.z,ramRail.x-ramFrom.x);
   fish.rotation.set(.20*Math.sin(t*(run?13:6)), ev==='ram'?ramYaw-ramSign*.85*clamp01((evQ-.70)/.30):ev==='circle'?-castBearing+evQ*Math.PI*2:-castBearing-Math.PI*.47+s.fishDir*.88,
    ev==='jump'?1.13*Math.cos(evQ*Math.PI):leap?.8*Math.cos((s.fishLeap??0)*Math.PI*.75):.15*Math.sin(t*9.8)-s.surge*.22);
   fish.scale.setScalar(tunaScale);
   tunaArt.tail.rotation.y=Math.sin(t*(run?22:13))*(run?.62:.38);
   if(was!==stage){
    lastFightStage=stage;
    if(!was){snd('fishHook');fightShake(.24,[22,16,32]);fishFX?.pulse('hook',vv);}
    if(run&&ev!=='ram'&&ev!=='jump'){snd('tunaRun');reelPulse=.52;soundReelTime=t+.72;fishFX?.pulse('surge',vv);fightShake(.17,[19,25,24]);}
    if(stage==='recover'){soundReelTime=t;rumble(16);}
    if(stage==='dive'){snd('deepPull');reelPulse=.46;stressKick=.66;fightShake(.16,[15,22,32]);}
    if(stage==='leap'){
     snd('tunaBreach');reelPulse=.55;fishFX?.pulse('splash',vv);fightShake(.26,[28,22,38]);
     if(s.crew.nu.active)showLine('ヌートリア','上がった！　ワイが網を出すで！',2.1);
    }
    if(stage==='land'){fishFX?.pulse('surge',vv);snd('fishNear');rumble([22,45,22]);}
   }
   if(s.fishImpact!==lastFishImpact){lastFishImpact=s.fishImpact;reelPulse=Math.max(reelPulse,.33);}
   if(run&&ev!=='ram'&&ev!=='jump'&&t>=soundReelTime){snd('tunaRun');stressKick=.62;rumble([16,28,19]);soundReelTime=t+.73;}
   if(cranking&&t>=soundReelTime){snd('fastWind');rumble(10);soundReelTime=t+.33;}
   if(cranking&&t>=lastWindCue){fishFX?.pulse('bite',vv);lastWindCue=t+.44;}
   if(!cranking)lastWindCue=t;
   fishFX?.step(dt,{time:t,phase:s.phase,position:vv,tension:s.tension,surge:s.surge,depth:s.depth,fishDir:s.fishDir,stage:ev==='circle'?'circle':s.fightStage});
  }
 }
 if(!reel){fishFX?.step(dt,{time:t,phase:s.castWet&&floatLanded?s.phase:'',position:bobber.position,tension:0,surge:0,depth:0});lastFishImpact=-1;lastFightStage='';fishEventLast='';fishEventImpact=-1;}
 const hz=$('tensionFlash');if(hz&&reelPulse<.15){hz.style.opacity=String(Math.min(.28,(s.tension||0)>.78?.15+Math.sin(t*13)*.10:0));hz.style.transform='scale(1)';}
 const net=tunaArt.net;net.visible=s.crew.nu.active&&(reel&&(s.fightStage==='leap'||s.landable)||liftT>.46);
 if(liftT>0){
  liftT=Math.max(0,liftT-dt);const f=clamp01(1-liftT/liftLength),k=clamp01(f/.68),m=k*k*(3-2*k);
  netPoint.copy(liftSource).lerp(liftDeck,m);netPoint.y+=1.99*Math.sin(Math.PI*k);
  fish.visible=true;fish.position.copy(netPoint);boat.localToWorld(fish.position);fish.scale.setScalar(tunaScale);
  fish.rotation.set(.14+Math.sin(f*17)*.13,-castBearing-(1-m)*.62,.11+Math.sin(f*21)*.34*(1-f));
  tunaArt.tail.rotation.y=Math.sin(f*44)*.66*(1-f);
  if(k>=1&&!deckSlap){deckSlap=true;snd('deckFlop');fightShake(.21,[24,18,17]);}
  if(net.visible){net.position.copy(netPoint);net.position.y+=.08;net.rotation.set(.08+Math.sin(f*6)*.18,Math.sign(liftSource.x)>0?0:Math.PI,.09);}
 }else if(net.visible){
  boat.worldToLocal(netPoint.copy(bobber.position));
  net.position.set(Math.sign(netPoint.x||1)*3.27,Math.max(.28,netPoint.y+.85),sat(netPoint.z,-5.5,2.85));
  net.rotation.set(-.15,Math.sign(netPoint.x||1)>0?0:Math.PI,.14);
 }
 if(rareModel){
  rareModel.visible=rareLift&&liftT>0;
  if(rareModel.visible){
   fish.visible=false;rareModel.position.copy(netPoint);rareModel.rotation.set(.17,-castBearing,.12*Math.sin(t*16));rareModel.scale.setScalar(.77);
  }
 }
 $('impact').style.opacity=String(clamp01(shake*1.7-(s.phase==='pirate'&&shot>0?.17:0)));
}
function ui(){
 const ph=s.phase,file=ph==='merchantEvent',intro=ph==='pirateIntro',basic=ph==='deck',reel=ph==='reel',bite=ph==='bite',pir=ph==='pirate', waiting=ph==='pirateWait', exit=ph==='pirateExit',kr=ph==='kraken',cold=ph==='coldstore';
 F.classList.toggle('is-playing',started&&!ended);
 F.classList.toggle('is-sheet',!!menu);
 F.classList.toggle('pirate-intro',intro);
 hide('raidIntro',!intro);hide('controls',intro||file);hide('hud',intro||cold||file);hide('names',file);
 labeltext('clock',Math.floor(s.time/60)+':'+String(Math.floor(s.time%60)).padStart(2,'0')+' / 操業中');
 labeltext('pool',fmtYen(s.funds));labeltext('poolLabel',s.shopSpent?'分配原資':'船の売上');labeltext('crewCount',s.count+'人');labeltext('share',fmtYen(s.share));labeltext('debt',fmtYen(s.debt));
 const repayment=100*clamp01(1-s.debt/s.goal);if($('repay').value!==repayment)$('repay').value=repayment;
 syncShopOffer();
 labeltext('phaseTag',defaults[ph]??'航海中');
 let msg={
  deck:s.shop?.stage==='approach'?(s.shop.side>0?'右舷':'左舷')+'に商船が近づいている。':s.shop?.stage==='moored'?'商船が並走中。道具を買える。':s.flarePending?(s.flareLeft>0?'信号弾を上げた。':'沖に何かいる。前方に注意。'):(s.hasFuel||s.shopBait)?'海に竿を投げろ。…なにかがおかしい。':schoolState?.window?'海鳥の下、泡の筋が大物の目印。':'',
  cast:s.castWet?'ウキ待ち':'甲板・ウキを回収',bite:'今だ！ タップで合わせる',reel:s.landable?'取り込み中':s.fishCue||'左右スワイプで竿を動かし、落ち着いたら下スワイプで巻く',kiteCast:'竿の先から矢印めがけて糸が飛ぶ！',kite:'糸が張った！ 放って飛ばす / ボタンで引き落とす',
  pirateWait:mounted?'霧の向こうから海賊船が接近中。':'霧の向こうに帆影。前甲板の砲座へ！',pirate:mounted?'':'前甲板の砲座を使え！',pirateExit:'海賊船が離れていく。釣りはここからだ。',
  kraken:s.krakenFinishLeft?'':s.phaseTime<2.4?'左右にスワイプして操船。水色の波筋へ！':s.hazardSecond!=null?'中央に輪が開く！ スワイプで中央へ':Math.abs(s.hazard)<.1?'真ん中に来る！ 左右の水色の波筋へ':s.hazardSafe>0?'左から来る！ 右の水色の波筋へ':s.hazardSafe<0?'右から来る！ 左の水色の波筋へ':'水色の波筋へ！'
 }[ph]??'';
 const showReturn=basic&&mayReturn(s)&&!catchSequence.active&&liftT<=0;
 hide('returnHint',!showReturn||homeNear);
 if(showReturn&&!homeNear){
  const inside=pz>3.12&&Math.abs(px)<1.04;
  const x=inside?returnSwitch.x:0,z=inside?returnSwitch.z:3.12;
  const angle=wrapAngle(yaw-Math.atan2(px-x,pz-z));
  $('returnArrow').style.transform='rotate('+angle+'rad)';
  labeltext('returnText',inside?'奥の帰港スイッチで街に戻る':'操舵室の帰港スイッチで街に戻る');
 }
 $('actionHint').classList.toggle('deck-hint',basic);
 hide('phaseTag',basic);hide('prompt',!msg);
 labeltext('prompt',msg);hide('actionHint',pir&&mounted||file||intro||cold||['cast','bite','reel'].includes(ph)||basic&&!msg&&(!showReturn||homeNear));hide('focus',file||ended||intro||cold||kr||['cast','bite','reel'].includes(ph));F.classList.toggle('fishing-fight',reel);F.classList.toggle('kraken-run',kr);$('focus').classList.toggle('lock',!!activeTarget||pirateAim);
 labeltext('targetname',pirateAim?'海賊船':activeTarget?WHO[activeTarget]:'');
 hide('punch',!punchPhases.includes(ph)||reel);hide('talk',!basic||!activeTarget||!!supplyFocus);hide('items',!basic||!(supplyIds.some(id=>inventory[id])||shopIds.some(id=>s.shopKit[id])));for(const id of supplyIds)hide(id,!inventory[id]);
 for(const id of shopIds){
  hide('shop-use-'+id,!s.shopKit[id]);
  $('shop-use-'+id).disabled=!canUseKit(id)||s.flarePending;
 }
 hide('fish',kr||exit||reel||cold);$('fish').disabled=catchSequence.active||liftT>0||!!mounting||waiting&&mounted;
 $('fish').querySelector('b').textContent={deck:'竿を投げる',cast:'竿を回収',bite:'合わせる！',reel:s.landable?'取り込み中':s.fightStage==='leap'?'浮いてきた！':s.rodNeed?'竿をいなす':s.fightStage==='recover'?(s.reeling?'巻いている':'今だ、巻け！'):'指を離す',kiteCast:'竿を回収',kite:'海へ引く',pirateWait:mounted?'接近中':'砲座へ',pirate:mounted?'撃つ':'砲座へ'}[ph]??'竿を投げる';
 $('fish').querySelector('small').textContent=pir||reel&&!s.landable?'長押し / SPACE':'SPACE';
 $('fish').classList.toggle('hot',bite||reel&&(s.landable||s.fightStage==='recover')||pir&&F.classList.contains('raid-ready'));
 $('fish').classList.remove('danger');
 $('fuel').disabled=s.hasFuel;
 hide('stick',reel||kr||mounted||!!mounting||exit||cold&&!(s.coldstore?.stage==='chase'||s.coldstore?.stage==='breach'&&s.coldstore.age>=4.1));
 hide('meter',!pir);hide('tug',true);hide('danger',true);hide('pirateHeat',true);
 hide('logbutton',reel||catchSequence.active);
 const showGuide=reel&&!s.landable&&s.fightStage!=='leap';
 hide('rodHelp',!showGuide);hide('rodStatus',!reel);
 if(reel)labeltext('rodStatus',!showGuide?'自動で取り込み中':s.rodGuide<0?'竿を左へ':s.rodGuide>0?'竿を右へ':lastWind?'巻き取り中':'巻き時');
 if(showGuide)$('rodHelp').classList.toggle('wind-now',!s.rodGuide);
 let amount=0,title='',cue='',val='';
 if(pir){
  amount=s.pirateHP/pirateMaxHP;title=mounted?'海賊船':'海賊船の耐久';cue=raidCue||(s.pirateWeak?'弱点露出':'船体防御中');val=Math.ceil(s.pirateLeft)+' 秒';
 }
 labeltext('meterTitle',title);labeltext('meterCue',cue);labeltext('meterValue',val);
 $('fill').style.width=(clamp01(amount)*100)+'%';$('fill').classList.toggle('danger',reel&&s.tension>.78||kr&&s.shipHP<35);

}
function sync(){
 if(s.event?.seq!==prevSeq){
  prevSeq=s.event.seq;if(s.event.text&&s.event.speaker!=='釣り'){showLine(s.event.speaker,s.event.text);
  if(CREW_ID[s.event.speaker])crewMotion?.speech(CREW_ID[s.event.speaker],s.time,1.8);}
 }
 if(s.phase!==prevPhase){
  const from=prevPhase;prevPhase=s.phase;
  if(s.phase==='reel'){
   releasePads();

  }else if(from==='reel'){releasePads();hide('rodHelp',true);}

  if(s.phase==='bite'){hide('caption',true);saidUntil=-1;snd('fishBite');biteSfx=performance.now()+410;fightShake(.17,[21,38,29]);fishFX?.pulse('bite',bobber.position);}
  if(from==='reel'&&s.phase==='deck'&&liftT<=0&&/糸が切/.test(s.event?.text??'')){snd('lineSnap');fightShake(.29,[24]);}
  if(s.phase==='kraken'){releasePads();keys.clear();krakenGesture.reset();flash();snd('storm');shake=.33}
  if(from==='kraken'||s.phase==='merchantEvent'||from==='merchantEvent'){releasePads();keys.clear();krakenGesture.reset();}
  if(s.phase==='pirateIntro'){releasePads();keys.clear();snd('raidHorn');showLine('鈴木さん','霧の向こう、帆が見える……こっちへ来るぞ。',3.8);}
  if(s.phase==='pirate'){if(from!=='pirateIntro'){snd('boardStorm');shake=.19;flash()}else{showLine('鈴木さん','前甲板の砲座へ！　波間に光るところを狙え。',3.1);}}

  if(s.phase==='kite'){lastGust=s.phaseTime;snd('kiteYank');shake=.25}
  if(s.phase==='pirateExit'){
   if(s.pirateRaid?.stage==='saved')snd('towSnap');
   snd('pirateDefeat');shake=.30;shooting=false;
   if(pirate){mark.set(0,1.20,1.73);pirate.localToWorld(mark);stormFX?.burst(mark,mark,'pirateDefeat');}
  }
  if(s.phase==='deck'&&from==='pirateExit'){mounted=false;mounting=null;stock.flare=true;showLine('鈴木さん','まだ借金は残ってるぞ。さあ、釣りに戻れ！',3.4);}
  if(s.phase==='coldstore'){releasePads();keys.clear();yaw=0;pitch=-.06;}
  if(s.phase==='ending'&&!ended){
   ended=true;syncShopOffer();signalFlare.clear();F.classList.remove('is-playing','pirate-intro'); shooting=false; releasePads();hide('controls',true);hide('focus',true);hide('actionHint',true);hide('meter',true);
   hide('hud',true);
   if(mounted){mounted=false;mounting=null;}
   const a=s.end??{},comingHome=!!a.home;endingRecord.record(a.id);
   const cut=comingHome||cine?.start(a.id,{x:px,z:pz,yaw,pitch});
   if(!cut&&liftT<=0&&!catchSequence.active)snd('ending');
   $('end').dataset.home=a.home?.route??'';paintHomeEnding(a.home);
   $('end').dataset.outcome=a.win?'win':'failed';labeltext('endKind',a.win?'航海終了 / CLEAR':'航海終了 / FAILED');labeltext('endTitle',a.title??'航海終了');labeltext('endText',a.text??'');labeltext('endMoney','船の売上 '+fmt(s.pool)+'円 ・ 取り分 '+fmt(s.share)+'円 ・ 借金残高 '+fmt(s.debt)+'円');
   if(comingHome){dockView??=createDockVignettes(T,{boat,camera,actors:sprites});dockView.prepare(a.home.route);hide('caption',true);saidUntil=-1;lastDock=-1;labeltext('homeChapter','01 / 帰港');labeltext('homeCutTitle','北海沖 · 孤島の港');hide('homeCut',false);snd('reelEngage');labeltext('endKind',a.home.paid?'帰港記録 / 借金完済':'帰港記録 / 操業終了');labeltext('endMoney','取り分 '+fmtYen(a.home.share)+' ・ 借金残り '+fmtYen(a.home.debt));}
   if(!cut&&a.id==='boarded')game.completeBoarding();
   if(a.id==='coldstore')labeltext('endMoney','翌朝の乗船記録：１人　/　持ち帰り 0円');
   if(a.id==='boarded')labeltext('endMoney','船の売上 '+fmt(s.pool)+'円 ・ 持ち帰り 0円 ・ 借金残高 '+fmt(s.goal)+'円');
   const delay=liftT>0?Math.ceil(liftLength*1000):a.id==='boarded'?1100:['exile','overboard','sunk'].includes(a.id)?1050:480;
   if(!cut&&!catchSequence.active)setTimeout(()=>{if(ended){resultsShown=true;hide('end',false);hide('caption',true);if(liftT<=0&&a.id==='rich')snd('ending');}},delay);
  }
 }
 if(s.playerHP<prevHP){shake=.29;if(!s.end)snd('hit')}
 prevHP=s.playerHP;prevPool=s.pool;
 if(!ended)ui();
}
// Skip the game world, weather particles and first-person props during a
// dock shot. End/replay are driven by the same route clock as the camera.
function renderReturn(dt){
 const home=s.end.home,route=home.route,duration=dockLength(route);
 if(resultsShown&&!dockDirty)return;
 if(lastDock<0){
  setDockMode(true);F.dataset.dock=route;
  hide('homeCut',true);hide('names',true);hide('caption',true);
  $('impact').style.opacity='0';saidUntil=-1;
  stormAudio?.step(route==='mirror'?.26:.17,true);
  if(route!=='mirror')snd('boardBoot');
 }
 const after=Math.min(duration,Math.max(0,endingT-harborDuration));
 dockView.step(s.end,after);
 if(!resultsShown){
  const shot=dockShot(route,after);
  // Keep the full frame clear for the pier and the two lines of dialogue.
  const title=route!=='mirror'&&after<1.95;
  hide('homeCut',!title);
  if(title){labeltext('homeChapter','02 / 着岸後');labeltext('homeCutTitle',shot.title);}
  let caption=false;
  for(const cue of dockCues[route]){
   const [at,fx,who,line]=dockCue(home,cue);
   if(lastDock<at&&after>=at&&fx){
    if(fx==='mirrorShutter'){if(voice&&!mute)dockView.active.shutter(voice);}
    else snd(fx);
   }
   if(line&&after>=at&&after<at+2.5){
    caption=true;labeltext('speaker',who);labeltext('said',line);
   }
  }
  hide('caption',!caption);
  stormAudio?.underwater(shot.underwater);
  stormAudio?.step(route==='mirror'?.26:.17,true);
  if(after>=duration){
   resultsShown=true;F.removeAttribute('data-dock');hide('homeCut',true);hide('end',false);hide('caption',true);
   stormAudio?.underwater(false);stormAudio?.step(.17,false);snd(route==='mirror'?'mirrorDrone':'land');
  }
  lastDock=after;endingT+=dt;
 }
 dockRender(renderer,dockView,camera,after);dockDirty=false;frameN++;
}
let lastTilt=0;
function loop(now){
 if(busted)return;
 const dt=sat((now-last)/1000,0,renderer?.isSoftware ? .22 : .085);last=now;
 if(!document.hidden&&(!menu||!started)){
  if(s.end?.home&&endingT>=harborDuration){
   renderReturn(dt);raf=requestAnimationFrame(loop);return;
  }
  idleT+=dt;
  const wasReveal=catchSequence.active;
  advanceCatch(dt);
  if(wasReveal&&!catchSequence.active&&ended&&!cine?.active&&!cine?.done&&!resultsShown){
   resultsShown=true;hide('end',false);hide('caption',true);snd('ending');
  }
  let tilt=0;
  if(keys.has('ArrowLeft')||keys.has('KeyA'))tilt--;if(keys.has('ArrowRight')||keys.has('KeyD'))tilt++;
  const rodMode=s.phase==='reel';
  const grip=rodTouch.state(now,!s.rodNeed&&s.fightStage!=='leap');
  lastTilt=s.phase==='kraken'?(tilt||krakenGesture.lane):sat(tilt+(rodMode?grip.tilt:sx),-1,1);
  const winding=rodMode&&!s.landable&&s.fightStage!=='leap'&&(grip.wind||keys.has('Space'));
  if(rodMode&&canRun()){
   if(winding!==lastWind){snd(winding?'reelEngage':'reelFree');rumble(winding?12:6);}
   if(Math.abs(lastTilt)>.32&&Math.sign(lastSteer)!==Math.sign(lastTilt)){
    snd('rodSteer');stressKick=.48;rumble(15);lastSteer=lastTilt;
   }else if(Math.abs(lastTilt)<.18)lastSteer=0;
  }
  lastWind=winding;stressKick=Math.max(0,stressKick-dt*3.8);

  const t=started?s.time+(ended?endingT:0):idleT;
  if(!cine?.active && !cine?.done)updateCamera(t,dt);
  if(canRun()){
   targetNPC();
   const catchesBefore=s.landingSeq, departingProp=propMember(s.deckPropEvent);
   const merchantBefore=s.merchantEvent;
   game.step(dt,{tilt:lastTilt,aim:pirateAim,reeling:winding,showingCatch:catchSequence.active,x:px,z:pz});
   if(merchantBefore&&!s.merchantEvent){
    merchantViews?.[merchantBefore.kind]?.reset();
    for(const id of IDS)if(!s.crew[id].active)propRetired.add(id);
   }
   if(departingProp&&!s.crew[departingProp].active)propRetired.add(departingProp);
   if(rodMode&&s.landingSeq>catchesBefore){
    rareLift=s.lastLanding?.name==='リュウグウノツカイ';liftT=liftLength;deckSlap=false;beginCatch(s.lastLanding);
    boat.updateWorldMatrix(true,false);
    boat.worldToLocal(liftSource.copy(fish.position));const side=Math.sign(liftSource.x||1);
    liftDeck.set(sat(px+side*.68,-1.8,1.8),.29,sat(pz-1.87,-5.5,2.05));
    snd('netLift');fightShake(.18,[22,14,19]);
   }
   if(s.phase==='bite'&&now>biteSfx){snd('fishDrag');rumble(17);if(s.phaseTime<1.2)fishFX?.pulse('bite',bobber.position);biteSfx=now+760}
  }
  if(world.setSinking)world.setSinking(cine?.id==='sunk'?clamp01((cine.time-.85)/3.3):0);
  const swell=world.update?.(t,s,dt,s.end?.id==='boarded'?endingT:0,ramPulse,ramSign,started&&!ended);ramPulse=Math.max(0,ramPulse-dt*.98);
  if(swell?.swellImpact){snd('gust');snd('splash');shake=Math.max(shake,.23);if(s.phase==='deck'&&s.crew.suzuki.active&&!s.suzukiKnocked&&!s.deckPropEvent)showLine('鈴木さん','踏ん張れ！　でかい波だ！',2.1);}
  krakenHitAge+=dt;
 if(swell?.krakenImpact){
   krakenHitAge=0;krakenHitSide=swell.krakenImpact.side<0?-1:1;
   const p=swell.krakenImpact.point;
   waveAcross.set(-krakenHitSide*1.66,.58,-1.25);boat.localToWorld(waveAcross);
   if(p)waveFrom.set(p.x,p.y,p.z);
   else {waveFrom.set(krakenHitSide*2.5,.17,-3.4);boat.localToWorld(waveFrom);}
   snd('krakenStrike');stormFX?.burst(waveFrom,waveAcross,'krakenStrike');
   hapticTime=-5;rumble([85,34,55,29,32]);
 }
 if(s.phase==='kraken'&&swell?.krakenSlam&&!swell.krakenImpact){
   const side=swell.krakenSlamSide<0?-1:1,strength=Math.min(1.35,Math.max(.5,swell.krakenSlamStrength??1));
   boat.updateWorldMatrix(true,false);
   waveFrom.set(side*3.02,-.11,-3.75);waveAcross.set(-side*1.6,.59,-.86);
   boat.localToWorld(waveFrom);boat.localToWorld(waveAcross);
   stormFX?.burst(waveFrom,waveAcross,'krakenSlam');snd('krakenSlam');
   shake=Math.max(shake,.15+.095*strength);rumble(Math.round(18+12*strength));
  }
  if(started&&!cine?.active&&!cine?.done){krakenView?.step(s,t,dt,{shake});suzukiEvent?.frame(camera,s,dt);focusProp(dt);pirateIntro?.step(s,dt);}
  else if(cine?.active||cine?.done){krakenView?.reset();pirateIntro?.reset();}
  schoolState=school?.step(s.time,started&&!ended?s.phase:'off');
  if(s.phase==='deck'&&started&&schoolState?.window&&schoolAnnounced!==schoolState.cycle){
   schoolAnnounced=schoolState.cycle;snd('schoolCall');
   if(s.crew.suzuki.active&&!s.suzukiKnocked)showLine('鈴木さん',schoolState.turn==='right'?'右舷前方、鳥が突っ込んでる。下に群れがいるぞ！':'左舷前方、鳥が突っ込んでる。下に群れがいるぞ！',3.2);
  }
   if(started&&s.shop?.stage!==seenShopStage){
   seenShopStage=s.shop?.stage;
   if(seenShopStage==='approach')snd('merchantHorn');
  }
  scene.updateMatrixWorld(true);
  if(started){
   readPirateAim();
   if(canRun()&&(shooting||keys.has('Space'))&&mounted&&s.phase==='pirate'&&now>=shootNext){shootNext=now+pirateFireInterval*1000;action('fire')}
   visuals(t,dt,lastTilt);seeSupplies();paintPirateTarget();sync();
   coldView?.step(s,dt,{x:px,z:pz});
   const merchant=s.merchantEvent;
   merchantUI?.step(merchant);
   if(merchant&&merchantViews&&!merchantViews[merchant.kind]){
    merchantViews[merchant.kind]=merchantFactory[merchant.kind](T,{scene,boat,camera,actors:sprites});
   }
   if(merchantViews)for(const kind of Object.keys(merchantViews))merchantViews[kind].step(merchant?.kind===kind?merchant:null,dt);
   if(canRun()&&s.phase!=='coldstore'&&s.phase!=='merchantEvent'){
    const extra=banter.step(s,dt);
    if(extra&&!['bite','pirateIntro'].includes(s.phase)&&!s.deckPropEvent&&s.shop?.stage!=='approach'){showLine(extra.speaker,extra.text,extra.ttl);crewMotion?.speech(extra.id,s.time,extra.ttl);}
   }
  }
  if(s.end?.home)homeView.step(s.end,Math.min(harborDuration,endingT),dt);
  if(cine?.active||cine?.done){cine.step(cine.active?dt:0,s);scene.updateMatrixWorld(true);}
  if(krakenHitAge<.94){
   const jolt=krakenImpactMotion(krakenHitAge,krakenHitSide,calmMotion.matches);
   camera.translateX(jolt.x);camera.translateY(jolt.y);camera.rotateZ(jolt.roll);
   camera.updateWorldMatrix(true,false);
   $('impact').style.opacity=String(Math.max(Number($('impact').style.opacity)||0,jolt.opacity));
  }
  if(cine?.done&&ended&&!resultsShown){game.completeBoarding();resultsShown=true;hide('end',false);hide('caption',true);snd('ending');}
  const submerged=!!cine?.underwater||!!merchantViews?.mirror?.underwater;
  stormAudio?.underwater(submerged);
  stormAudio?.step(s.phase==='kraken'||s.end?.id==='sunk'?1:s.phase==='kite'?.95:s.phase==='coldstore'?.34:.72,started&&!resultsShown&&!menu);
  if(s.phase==='pirateIntro'||s.phase==='merchantEvent'||s.phase==='coldstore')signalFlare.clear();
  else signalFlare.step(now);
  stormFX?.step(dt);
  if(saidUntil>=0&&now/1000>saidUntil&&(!ended||cine?.active||s.end?.home)){hide('caption',true);saidUntil=-1}
  renderer.render(scene,camera,t,submerged?'underwater':s.phase);frameN++;
 }else stormAudio?.step(.62,false);
 raf=requestAnimationFrame(loop);
}
Object.defineProperty(window,'__GYOSEN__',{value:Object.freeze({snapshot:()=>({phase:s.phase,shop:s.shop?.stage??null,coldstage:s.coldstore?.stage??null,krakenHeading:s.phase==='kraken'?boat?.rotation.y:0,krakenBank:s.phase==='kraken'?boat?.rotation.z:0,frames:frameN,started,px,pz,mounted,cinematic:cine?.id,underwater:!!cine?.underwater,render:!busted,backend:renderer?.isSoftware?'software':'webgl',cast:Object.keys(sprites).length,crew:s.count,goal:s.goal,fish:s.fishName,dist:s.distance,tilt:s.fishDir,fight:s.fightStage,rodNeed:s.rodNeed,rodGuide:s.rodGuide,fishEvent:s.fishEvent,rodTilt:lastTilt,wind:lastWind,castReach,wet:s.castWet,school:s.castSchool,swing:hit,pirateShot:s.pirateShot,pirateLeft:s.pirateLeft,flarePending:!!s.flarePending,raidMovie:!!pirateIntro?.active,stage:defaults[s.phase]})})});
init();
