import {pirateMaxHP,startRaid,tickRaid,hitRaid,saveCargo} from './pirate-raid.mjs?v=42';
import {computeHome,mayReturn} from './homeward.mjs?v=39';
import {createColdstore,stepColdstore} from './coldstore.mjs?v=32';
import {SHOP_GOODS,SHOP_STOCK,firstShop,nextShop,SHOP_APPROACH,SHOP_BERTH} from './side-shop.mjs?v=32';
import {beginMerchantEvent,merchantChoice,merchantKind,tickMerchantEvent} from './merchant-events.mjs?v=33';
// 漁船オフ • deck simulation. All money in yen, distances in metres, time in seconds.
const minmax = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const people = ['suzuki', 'ondas', 'nu', 'arrow'];
const names = {suzuki:'鈴木さん', ondas:'オンダス', nu:'ヌートリア', arrow:'矢印', player:'あなた'};
const lines = {
  suzuki:['おは陰嚢〜！　俺が操船するから、釣りは頼んだぞ。','俺の船でケンカだけはするなよ。頼むから。','信号弾？　あの海賊が来ちまうぞ。'],
  ondas:['ひとり一億だ。無理かどうかは、竿を出し切ってから言え！','俺が台帳を見る。お前は数字を作れ。持ち場に戻れ！','その竿を飾りにするな。口より手を動かせ！'],
  nu:['ワイが小魚さばいとくで。腹減ったら言いや。','大物が釣れたらワイが写真撮ったる。ええ顔してな。','走ったら手を離してな。船底に潜る時だけ、竿を振るんやで。'],
  arrow:['なんや、ワシを釣る気かいな。','こないな風やとワシ、飛んでまうで。','一人減ったら取り分増えるって？　なんでこっち見とんねん！']
};
const tuna = [
  ['キハダマグロ', 5300, 27, 1.25],
  ['メバチマグロ', 7200, 34, 1.53],
  ['クロマグロ', 10100, 39, 1.78],
  ['巨大クロマグロ', 15300, 48, 1.98]
];
const little = [['アジ',18],['サバ',24],['カツオ',320],['ブリ',580]];
const yenMan = n => Math.floor(n/10000).toLocaleString('ja-JP') + '万円';
const landDistance = 3;
const ramRange = 9.45;
const ramLength = .86;
const ramImpact = .70;
const eps = 1e-8;
const kiteCastSeconds = .62;
const flareDelaySeconds = 9.5;
const pirateIntroSeconds = 4.8;
const pirateWaitSeconds = 4.8;
const pirateExitSeconds = 4.4;
const pirateBattleSeconds = 22;
const pirateOpenDelay = 1.32;
const pirateOpenPeriod = 3.05;
const pirateOpenLength = 1.22;
const suzukiCarrySeconds = 3.20;
const suzukiWaveSeconds = 2.55;
const oarfish={name:'リュウグウノツカイ',value:92000000};
const deckProps = {
  tv:{actor:'ondas',duration:4.35,beat:1.32,side:1,beatText:'ぎょえええええええ！',endText:'オンダスが沖へ流されていった。'},
  camera:{actor:'nu',duration:4.25,beat:.88,side:-1,beatText:'ワイのカメラ！　今行くで！',endText:'ヌートリアはカメラを抱えて流されていった。'},
};
// [danger centre, second centre, half-width, recommended safe side, warning seconds].
// Start with one clear strike, then mix crossing blows and a middle passage.
const krakenCourse = [
  [0,null,.59,1,2.40], [-.55,null,.83,1,1.94], [.55,null,.83,-1,1.84],
  [-.76,.76,.53,0,1.72], [0,null,.67,-1,1.62], [-.55,null,.87,1,1.60],
  [.55,null,.87,-1,1.48], [-.76,.76,.55,0,1.58], [0,null,.71,1,1.50],
  [.55,null,.87,-1,1.48], [-.55,null,.89,1,1.46], [-.76,.76,.56,0,1.44],
  [0,null,.72,-1,1.50], [-.76,.76,.57,0,1.39],
];

export function createGame(opts = {}) {
  const random = opts.random ?? opts.rng ?? Math.random;
  const s = {};
  let wait, line, landed, dry, payday, banter, swing, shoot, salvo;
  const marketRng=opts.marketRandom??Math.random;
  function say(speaker,text,propCue=false) {
    if(!propCue&&people.some(id=>speaker===names[id]&&!present(id)))speaker='船内';
    s.event = {speaker, text, seq:(s.event?.seq ?? 0) + 1};
  }
  function phase(name) {
    s.phase = name; s.phaseTime = 0;
    if(name==='deck') s.castSchool=false;
    if (name!=='reel') {
      s.fightStage=s.fishCue='';
      s.depth=s.surge=s.fishEnergy=s.fishMatch=s.rodNeed=s.rodGuide=s.fishLeap=0;
      s.reeling=s.smallFish=false;
      clearFishEvent();
    }
  }
  function aboard(id) {return people.includes(id) && s.crew[id]?.active}
  function present(id) {
    return aboard(id) && (id!=='suzuki'||!s.suzukiKnocked) && id!==deckProps[s.deckPropEvent?.kind]?.actor;
  }
  function count() {
    s.count = 1 + people.filter(aboard).length;
    s.funds=Math.max(0,s.pool-s.shopSpent);
    s.share = Math.floor(s.funds / s.count);
    s.debt = Math.max(0,s.goal - s.share);
  }
  function reset() {
    const seq = s.event?.seq ?? 0;
    Object.assign(s, {
      phase:'deck', time:0, phaseTime:0, tension:0, distance:0, fishDir:0,
      fightStage:'', fishCue:'', depth:0, surge:0, fishEnergy:0, fishMatch:0, fishImpact:0, reeling:false,
      fishName:'', landable:false, biteLeft:0, playerHP:100, shipHP:100,
      goal:100000000, pool:0, playerEarnings:0, ledger:[], end:null,
      event:{seq}, hasFuel:false, ondasHits:0, mood:0,
      suzukiHits:0,suzukiKnocked:false,suzukiExile:0,suzukiExileMode:'',suzukiExiled:false,
      voyageEvents:[],deckPropEvent:null,coldstore:null,coldstoreAt:null,coldstoreDone:false,
      landingSeq:0,lastLanding:null,
      shop:null,merchantEvent:null,mirrorSide:null,merchantUsed:{},shopSpent:0,funds:0,shopVisit:0,nextShopAt:firstShop(marketRng()),
      shopKit:Object.fromEntries(Object.keys(SHOP_GOODS).map(id=>[id,false])),shopBait:false,shopCharm:false,
      castWet:true, castSchool:false, rodNeed:0, rodGuide:0, fishLeap:0, smallFish:false,
      fishEvent:'',fishEventProgress:0,fishEventDirection:0,fishEventImpact:0,
      fishEventAvoided:false,fishEventOutcome:'',
      crew:Object.fromEntries(people.map(id=>[id,{
        name:names[id], active:true, hp:100, earnings:0
      }])),
      pirateRaid:null, pirateHP:pirateMaxHP, pirateX:0, pirateLeft:pirateBattleSeconds, pirateDefeat:0,
      pirateWeak:false, pirateHeat:0, pirateOverheat:false, pirateShot:0,
      flarePending:false,flareLeft:0,pirateIntroDuration:pirateIntroSeconds,pirateWaitDuration:pirateWaitSeconds,
      piratesRepelled:0, aim:false, progress:0,
      steer:0, hazard:0, hazardSecond:null, hazardSafe:0, hazardETA:0, hazardPeriod:0, hazardWidth:0, hazardIndex:0, krakenStrike:null,krakenFinishLeft:0,
      kiteOutcome:null
    });
    count();
    wait=landed=dry=swing=shoot=salvo=0;
    line=null; payday=0;
    banter={suzuki:1, ondas:0, nu:0, arrow:0};
    say(names.suzuki,lines.suzuki[0]);
    return true;
  }
  function finish(id,title,text,win=false) {
    s.end={id,title,text,win};
    s.deckPropEvent=null;
    s.shop=null;
    s.flarePending=false;s.flareLeft=0;
    phase('ending');
    return true;
  }
  function record(kind) {
    if(!s.voyageEvents.includes(kind))s.voyageEvents.push(kind);
  }
  function goHome(){
    if(!mayReturn(s))return false;
    const home=computeHome(s);
    finish('home-'+home.route,home.title,home.text,home.paid&&home.route!=='mirror');
    s.end.home=home;
    return true;
  }
  function book(who,fish,price,special=null) {
    s.pool+=price;
    if(who==='player') {
      s.playerEarnings+=price;
    }
    else s.crew[who].earnings+=price;
    s.ledger.push({who,fish,price,time:s.time,...(special?{special}:{})});
    count();
    say(names[who],fish+'！　水揚げ ＋'+yenMan(price));
  }
  function dryClock(dt) {
    dry+=dt;
    const old=s.mood;
    s.mood=dry>=42-eps ? 1 : dry/42;
    if (old<1 && s.mood===1 && s.phase==='deck') say('船内','全然釣れないな……。潮目まで待とう。');
    else if(old<.75 && s.mood>=.75 && s.phase==='deck') say(names.ondas,'水揚げゼロだぞ。いつまで海を眺めてるつもりだ。');
    // Nobody earns passively during a dry spell. Teammates follow the player's school.
    if (payday>0 && dry<32) {
      payday-=dt;
      if(payday<=0 && (s.phase==='bite' || s.landable)) payday=.25;
      if(payday<=0) {
        const ids=people.filter(present), who=ids[Math.floor(random()*ids.length)];
        const [fish,value] = who==='nu' ? little[Math.floor(random()*2)] :
             random()<.15 ? ['ビンナガマグロ',1400] : little[Math.floor(random()*4)];
        if(who) book(who,fish,value*10000);
        payday=8+random()*5;
      }
    }
  }
  function drop(id) {
    s.crew[id].hp=0; s.crew[id].active=false; count();
  }
  function releaseArrow(mode) {
    drop('arrow');record('kite');
    s.kiteOutcome=mode;
    phase('deck');
    say(names.arrow,mode==='sky'?'ぎょええええええ':'ぶはっ！　どこまで流されんねん！');
    return true;
  }
  function cast(target, options={}) {
    s.castWet=options.wet!==false;
    s.castSchool=false;
    s.tension=s.distance=s.fishDir=0;
    s.landable=false; s.fishName='';
    if(target==='arrow' && present(target) && !s.hasFuel&&!s.shopBait) {
      phase('kiteCast');
      say('矢印','なんや、その竿こっち向いとるで。');
      return true;
    }
    phase('cast');
    // Lock the school at the cast, not the later bite. It can move on before
    // the angler sets the hook; cancelling or missing forfeits this cast.
    s.castSchool=s.castWet&&!s.hasFuel&&!s.shopBait&&Number(options.school)>=.4;
    wait=s.castSchool?1.48+random()*.68:1.65+random()*2.1;
    say('釣り',s.castSchool?'群れの真ん中だ！　ウキが沈んだら合わせろ。':'ウキが沈んだら合わせろ。待っている間は竿を回収できる。');
    return true;
  }
  function hook() {
    s.biteLeft=0;
    if(s.hasFuel||s.shopBait) {
      s.hasFuel=s.shopBait=false;
      phase('kraken');
      s.steer=0;s.progress=0;s.shipHP=100;salvo=0;s.krakenStrike=null;s.krakenFinishLeft=0;setKrakenHazard(salvo);
      s.fishName='クラーケン';
      say(names.suzuki,'足だと！？　操船を頼む！　足の届かない方へ船を出せ！');
      return true;
    }
    const roll=random();
    const rare=landed===1;
    s.smallFish=!rare&&!s.castSchool && landed>0 && roll<.20;
    const index=s.castSchool?(roll<.5?2:3):!landed?0:Math.min(3,Math.floor(roll*4));
    const [name,man,len=9,rate=1]=s.smallFish?little[Math.min(3,Math.floor(roll*20))]:tuna[index];
    line={price:(man+(s.smallFish?0:Math.floor(random()*850)))*10000,rare,
      rate,index,len,sign:random()<.5?-1:1,clock:0,beat:0,slip:0,fray:0,
      steer:0,cleared:false,assisted:false,dive:false,lastDiveSign:0,leapFrom:0,
      swimFirst:landed>0&&roll>.65,eventResolve:false,rammed:false,ram:null};
    s.distance=len; s.tension=.30; s.fishDir=.12*line.sign; s.fishName=name;
    phase('reel');
    s.fightStage=s.smallFish?'recover':'run'; s.fishEnergy=1; s.fishImpact++;
    s.surge=s.smallFish?0:.56;s.rodGuide=s.smallFish?0:line.sign;
    s.fishCue=s.smallFish?'そのまま巻け！':'走る！　竿でいなせ';
    say(names.nu,s.smallFish?'小物やな、さっと巻こか！':s.castSchool?'でっかいで！　走りが止まったら一気に巻くんや！':'走っとる！　竿でいなして、止まったら一気に巻くんや！');
    return true;
  }
  function loose(text) {
    phase('deck');
    s.landable=false; s.biteLeft=s.distance=s.tension=s.fishDir=0; s.fishName='';
    say(names.suzuki,text);
  }
  function ready() {
    line.netDelay=.22;
    s.landable=true; s.reeling=false; s.surge=s.depth=s.fishLeap=s.rodNeed=s.rodGuide=s.fishEnergy=0;
    s.distance=landDistance; s.fightStage='land'; s.fishCue='取り込み中'; s.fishImpact++;
    if(present('nu')) say(names.nu,s.smallFish?'よっしゃ、上げよか。':'今や！　ワイが受けるで！');
    else say('釣り','船べりまで来た。自動で取り込む。');
  }
  function clearFishEvent() {
    s.fishEvent=''; s.fishEventProgress=s.fishEventDirection=0;
  }
  // The event rides on the existing run/burst clock; it never eats a recovery
  // window or blocks the normal setting of the hook or the final net lift.
  function fishEventStep(windup,burst,stage) {
    const {beat,clock,sign,dive}=line;
    const event=!s.smallFish&&!dive&&stage==='surge'?
      (beat===0?(line.swimFirst?'circle':'jump'):(beat%4===2?'circle':'jump')):'';
    if(!event) {clearFishEvent();return}
    if(s.fishEvent!==event) {
      line.eventResolve=false;
      s.fishEventAvoided=false; s.fishEventOutcome='';
    }
    const p=minmax((clock-windup)/burst,0,1);
    s.fishEvent=event; s.fishEventProgress=p; s.fishEventDirection=sign;
    if(event==='jump') {
      const air=minmax((p-.075)/.79,0,1);
      s.depth=.36-4.7*Math.sin(Math.PI*air);
      s.fishDir=sign*(-.56+1.43*p);
      s.fishCue=p<.865?'跳ねた！　竿で追え':'着水！　竿でいなせ';
    } else {
      s.fishDir=sign*.89*Math.cos(p*Math.PI*2);
      s.depth=.27+1.04*(1-Math.cos(p*Math.PI*2));
      s.fishCue='回り込む！　竿でいなせ';
    }
    const impact=event==='jump'?.865:.89;
    if(!line.eventResolve&&p>=impact-eps) {
      line.eventResolve=true;
      s.fishEventImpact++;
      s.fishEventOutcome=event==='jump'?'splash':'breakaway';
    }
  }
  function startRam() {
    line.rammed=true;
    line.ram={time:0,start:s.distance,sign:Math.sign(s.fishDir)||line.sign,
      release:0,swipe:0,kick:0,impact:false};
    s.fishEvent='ram';s.fishEventProgress=0;s.fishEventDirection=line.ram.sign;
    s.fishEventAvoided=false;s.fishEventOutcome='';
    s.fightStage='surge';s.fishCue='体当たりが来る！　指を離すか、横へ';
    s.rodNeed=0;s.rodGuide=-line.ram.sign;s.surge=.56;
    say(names.suzuki,'船べりだ、突っ込んでくるぞ！　糸を緩めろ！');
  }
  function ramTick(dt,input,held) {
    const r=line.ram;
    const ease=x=>{const a=minmax(x,0,1);return a*a*(3-2*a)};
    const p=s.fishEventProgress=minmax((r.time+=dt)/ramLength,0,1);
    const approach=ease(p/ramImpact), rebound=ease((p-ramImpact)/(1-ramImpact));
    s.surge=.56+.29*Math.sin(Math.PI*p);
    s.fishDir+=(r.sign*(.24+.39*approach)-s.fishDir)*(1-Math.exp(-dt*6));
    s.depth+=(.13+.55*rebound-s.depth)*(1-Math.exp(-dt*8));
    line.slip=minmax(line.slip+dt*(held?.42:-3.4),0,1);
    const strain=.18+.35*s.surge+.16*line.slip;
    s.tension+=(strain-s.tension)*(1-Math.exp(-dt*7.8));
    if(!r.impact) {
      r.release=held?0:r.release+dt;
      r.swipe=Math.abs(input)>.4?r.swipe+dt:0;
      if(p>=ramImpact-eps) {
        r.impact=true;s.fishEventImpact++;
        const evade=r.swipe>=.09-eps,spill=r.release>=.12-eps;
        s.fishEventAvoided=evade||spill;
        s.fishEventOutcome=evade?'deflect':spill?'graze':'hit';
        r.kick=evade?-.45:spill?0:2.05;
        s.tension=Math.min(.94,s.tension+(evade?-.06:spill?.06:.24));
        if(!s.fishEventAvoided)line.slip=Math.min(1,line.slip+.12);
        s.fishCue=evade?'いなした！':spill?'船をかすめた！':'船が揺れた！';
        say(names.suzuki,evade?'いなした！':spill?'船べりをかすめたぞ！':'うわっ、船に当たった！　体勢を立て直せ！');
      }
    }
    // Close under the fish's own momentum, then give back line smoothly;
    // the collision never resets the fish to a far-away distance.
    s.distance=r.start-2.62*approach+r.kick*rebound;
    s.fishEnergy=Math.min(s.fishEnergy,(s.distance-landDistance)/(line.len-landDistance));
    if(p>=1-eps) {
      line.ram=null; clearFishEvent();
      s.fightStage='recover';s.fishCue='今だ！　巻き直せ';s.surge=s.rodGuide=0;
    }
  }
  // The last leap is a single continuous arc, not another input check.
  function leap(dt) {
    line.clock+=dt;
    const u=Math.min(1,line.clock/.86);
    s.fishLeap=4*u*(1-u);
    s.fishDir=line.leapFrom*(1-u)-line.sign*.35*Math.sin(Math.PI*u);
    s.depth=-4.8*s.fishLeap;
    s.tension=.32+.38*s.fishLeap;
    if(u>=1-eps) ready();
  }
  function startBeat() {
    line.clock=0; line.beat++; line.sign*=-1;
    // Give the steering mechanic an unambiguous first demonstration. Once
    // familiar, big tuna can dive twice or feint between changes of direction.
    line.dive=line.fray>0 || line.beat===1 ||
      (line.beat>2 && (line.beat%2===1 || random()<.10*line.index));
    if(line.dive) {
      // A long fight must not be solved by parking the stick on one side.
      if(line.lastDiveSign) line.sign=-line.lastDiveSign;
      line.lastDiveSign=line.sign;
    }
    line.steer=0; line.cleared=false;
    s.fightStage='run'; s.fishImpact++; s.surge=.56;s.rodGuide=line.sign; s.fishCue='走る！　竿でいなせ';
  }
  function reel(dt,input,held) {
    s.reeling=!!held && !s.landable;
    if(s.landable) {
      s.fishDir*=Math.exp(-5*dt);
      s.tension=Math.max(.12,s.tension-dt*.28);
      if((line.netDelay-=dt)<=eps) land();
      return;
    }
    if(s.fightStage==='leap') {leap(dt);return}
    if(line.ram) {ramTick(dt,input,held);return}
    const {index,rate,sign,len,dive,beat}=line;
    line.clock+=dt;
    const windup=.59+.07*Math.sin(beat*2.4);
    const burst=dive?1.39+.036*index:.89+.045*index;
    const rest=1.49+.09*Math.sin(beat*1.5)+.12*(1-s.fishEnergy);
    const u=line.clock;
    const stage=s.smallFish?'recover':u<windup?'run':u<windup+burst?(dive?'dive':'surge'):'recover';
    if(stage!==s.fightStage) {
      s.fightStage=stage;
      if(stage==='dive'||stage==='surge') s.fishImpact++;
      if(stage==='recover'&&dive&&!line.cleared) {
        if(++line.fray>=2) {loose('糸が切れた！　船底に潜ったら左右に竿を振れ。');return}
        line.assisted=false;
        s.distance=Math.min(len+8,s.distance+4.2);
        say(names.suzuki,'船底に擦れてるぞ！　次は竿を横に振れ！');
      }
    }
    const resting=stage==='recover';
    const stroke=minmax((u-windup)/burst,0,1);
    const power=Math.sin(Math.PI*stroke);
    // The fish visibly commits to one side before it tries to cross the hull.
    // Steering is a single directional sweep, never an analog matching task.
    const side=resting?sign*.32:sign*(.77+.18*power);
    const drift=Math.sin(u*rate*4.5)*.085;
    s.fishDir+=(side+drift-s.fishDir)*(1-Math.exp(-dt*(resting?3.2:6.3)));
    if(stage==='dive'&&!line.cleared) {
      line.steer=Math.max(0,line.steer+dt*(input*sign>.31?1:-1.5));
      if(line.steer>=.13-eps) {
        line.cleared=line.assisted=true; line.fray=0;
        s.fishImpact++;
      }
    }
    s.rodNeed=stage==='dive'&&!line.cleared?sign:0;
    s.fishMatch=s.rodNeed?minmax(line.steer/.13,0,1):1;
    const diving=stage==='dive', quickWind=diving&&line.cleared;
    s.rodGuide=resting||quickWind?0:sign;
    const bracing=s.rodGuide && input*s.rodGuide>.31;
    s.surge=resting?0:stage==='run'?.56+.15*u/windup:
      diving&&line.cleared?.54+.20*power:.68+.32*power;
    const depth=diving?1.1+power*5.8:stage==='surge'?.12-1.1*power:.25;
    s.depth+=(depth-s.depth)*(1-Math.exp(-dt*7));
    // A slipping clutch bleeds line when held under load. Letting go saves
    // line and primes a fast pull in the next short slack-water window.
    line.slip=minmax(line.slip+dt*(held?(resting||quickWind?-.38:1.15):-3.4),0,1);
    const strain=.16+.38*s.surge+.27*line.slip+.10*line.fray
      +(s.rodNeed?.39*stroke:0)+(resting&&held?.17:0);
    s.tension=minmax(s.tension+(strain-s.tension)*(1-Math.exp(-dt*7.8)),0,1);
    if(s.tension>=1-eps) {loose('糸が切れた！　走る間は指を離せ！');return}
    if(resting) {
      // A missing deckhand costs leverage on large catches. A deliberate
      // rod pull can still retrieve slowly for players using just one thumb.
      const leverage=index>=2&&s.count<5?.84:1;
      const gain=held?8.08-2.75*line.slip:line.assisted&&Math.abs(input)>.17?4.65:0;
      s.distance=Math.max(landDistance,s.distance-dt*leverage*gain);
      s.fishCue=s.smallFish?'そのまま巻け！':'今だ！　巻き取れ';
    } else {
      // The fish is never a passive wait: guided bracing gains line slowly,
      // and a successful dive input opens the reel immediately.
      const gain=quickWind&&held?4.25:bracing&&!diving?2.45:0;
      const payout=gain?0:(held?1.72:.77)*s.surge*(line.cleared?.5:1);
      s.distance=minmax(s.distance+dt*(payout-gain),landDistance,len+8);
      s.fishCue=quickWind?'船底を抜けた！　今すぐ巻け':diving?'船底だ！　竿を振れ':'竿でいなせ！';
    }
    fishEventStep(windup,burst,stage);
    s.fishEnergy=Math.min(s.fishEnergy,(s.distance-landDistance)/(len-landDistance));
    if(!s.smallFish&&!line.rammed&&s.distance<=ramRange) {
      startRam();
    } else if(s.distance<=landDistance+eps) {
      if(s.smallFish) {ready();return}
      clearFishEvent();
      s.fightStage='leap'; line.clock=0; line.leapFrom=s.fishDir;
      s.fishCue='跳ねるぞ！'; s.surge=s.rodNeed=s.rodGuide=s.depth=s.fishEnergy=0; s.fishImpact++;
      if(present('nu'))say(names.nu,'跳ねるで！　こっちは任しとき！');
      else say('釣り','跳ねた！　着水まで待とう。');
    } else if(s.smallFish) {
      if(u>7) loose('小魚が逃げた。竿を投げ直そう。');
    } else if(u>=windup+burst+rest-eps) startBeat();
  }
  function land() {
    phase('deck');
    s.landable=false; s.tension=s.fishDir=s.distance=s.mood=dry=0;
    landed++;s.landingSeq++;
    if(line.rare)s.fishName=oarfish.name;
    const price=line.rare?oarfish.value:line.price;
    book('player',s.fishName,price,line.rare?'oarfish':null);
    s.lastLanding={name:s.fishName,price,pendingSale:false};
    if (payday<=0 || payday>7) payday=5+random()*2;
    return true;
  }
  function departShop() {
    s.shop=null;s.nextShopAt=s.time+nextShop(marketRng());
  }
  function merchantAvailable(id){
    return (id!=='mirrorCamera'||aboard('nu'))&&(id!=='iceTicket'||aboard('arrow'));
  }
  function shopAction(action,id) {
    if(s.phase!=='deck'||s.shop?.stage!=='moored'||s.deckPropEvent||s.suzukiExile>0||s.flarePending)return false;
    if(action==='shopDismiss'){departShop();return true;}
    const item=Object.hasOwn(SHOP_GOODS,id)?SHOP_GOODS[id]:null;
    if(!item||(!opts.legacyStock&&!SHOP_STOCK.includes(id))||s.merchantUsed[id]||!merchantAvailable(id)||s.shop.sold[id]||s.shopKit[id]||id==='freezerCharm'&&(s.shopCharm||s.coldstoreDone)||s.funds<item.price)return false;
    s.shopSpent+=item.price;s.shop.sold[id]=true;s.shopKit[id]=true;
    s.ledger.push({who:'shop',fish:item.name,price:-item.price,time:s.time,special:'shop-purchase'});
    count();say('商船',item.name+'だ。使うなら甲板でな。');
    return true;
  }
  function shopStep(dt,showingCatch) {
    const normal=['deck','cast','bite','reel'].includes(s.phase);
    if(!normal||s.flarePending||s.deckPropEvent||s.suzukiExile>0){
      if(s.shop)departShop();return;
    }
    const shop=s.shop;
    if(shop?.stage==='approach'){
      shop.t=Math.min(shop.duration,shop.t+dt);
      if(shop.t+eps>=shop.duration){
        shop.stage='moored';shop.left=SHOP_BERTH;
        if(!showingCatch&&s.phase==='deck')say('商船',shop.side>0?'右舷につけた。道具を見ていくか？':'左舷につけた。道具を見ていくか？');
      }
    }else if(shop){
      shop.left=Math.max(0,shop.left-dt);
      if(shop.left<=eps)departShop();
    }else if(s.time>=s.nextShopAt&&s.phase==='deck'&&!showingCatch){
      const side=++s.shopVisit%2?1:-1;
      s.shop={stage:'approach',side,t:0,duration:SHOP_APPROACH,left:0,sold:{}};
      say('無線',side>0?'右舷から商船だ。少しだけ寄せる。':'左舷から商船だ。少しだけ寄せる。');
    }
  }
  function startPirate() {
    phase('pirateIntro');
    s.flarePending=false;s.flareLeft=0;
    s.pirateRaid=startRaid(s);
    s.pirateHP=pirateMaxHP;s.pirateX=0;s.pirateLeft=pirateBattleSeconds;s.pirateDefeat=0;
    s.pirateHeat=0;s.pirateOverheat=s.pirateWeak=false;s.pirateShot=0;
    shoot=0;
    say(names.suzuki,'霧の向こうに帆影だ。全員、甲板につかまれ！');
  }
  function flareStep(dt,showingCatch) {
    if(!s.flarePending)return;
    s.flareLeft=Math.max(0,s.flareLeft-dt);
    // Don't interrupt a live cast, a catch animation or an open decision.
    if(s.flareLeft<=eps && !showingCatch && s.phase==='deck' && s.phaseTime>=1.65 &&
      !s.deckPropEvent&&s.suzukiExile<=0)startPirate();
  }
  function startDeckProp(kind,target,options) {
    const prop=deckProps[kind];
    if(s.phase!=='deck'||s.deckPropEvent||!present(prop.actor))return false;
    if(kind==='tv'&&(target!==null&&target!=='ondas'||s.suzukiExile>0&&s.suzukiExileMode==='ondas'))return false;
    if(kind==='camera'&&options.wet===false)return false;
    const side=options.side===1?1:options.side===-1?-1:prop.side;
    if(kind==='tv')say(names.ondas,'おっ、テレビか！　いい心がけだ、よく気がついたな！');
    else say('船内','カメラが海へ飛んでいった！');
    s.deckPropEvent={kind,t:0,duration:prop.duration,side};
    return true;
  }
  function deckPropStep(dt) {
    const event=s.deckPropEvent;
    if(!event)return;
    const {actor,beat,beatText,endText}=deckProps[event.kind],old=event.t;
    event.t=Math.min(event.duration,old+dt);
    if(old+eps<beat&&event.t+eps>=beat) say(names[actor],beatText,true);
    if(event.t+eps<event.duration)return;
    s.deckPropEvent=null;
    drop(actor);record(event.kind);
    if(event.kind==='tv')s.coldstoreAt=s.time+21;
    say('船内',endText);
  }
  function suzukiStrike() {
    if(++s.suzukiHits<3) {
      say(names.suzuki,s.suzukiHits===1?'イテッ！　な、なにするんだ！':'イテッ！　おい、操船の邪魔をするな！');
      return true;
    }
    say(names.suzuki,'ぎょええええええ！');
    s.suzukiKnocked=true;s.crew.suzuki.hp=0;
    const carried=present('ondas');
    s.suzukiExileMode=carried?'ondas':'wave';
    s.suzukiExile=carried?suzukiCarrySeconds:suzukiWaveSeconds;
    return true;
  }
  function suzukiExileStep(dt) {
    if(!s.suzukiKnocked||s.suzukiExiled||s.suzukiExile<=0)return;
    if(s.suzukiExileMode==='ondas'&&!present('ondas')) {
      s.suzukiExileMode='wave';s.suzukiExile=suzukiWaveSeconds;
    }
    s.suzukiExile=Math.max(0,s.suzukiExile-dt);
    if(s.suzukiExile>eps)return;
    s.suzukiExile=0;s.suzukiExiled=true;
    drop('suzuki');record('captain');
    if(s.suzukiExileMode==='wave') say('船内','大波に鈴木さんがさらわれた！');
    else say(names.ondas,'まったく、船長が真っ先に仕事を放り出すとはな。');
  }
  function punch(target) {
    if(!present(target)||swing>0) return false;
    swing=.39;
    if(target==='suzuki')return suzukiStrike();
    if(target==='ondas') {
      s.ondasHits++;
      if(s.ondasHits===3) {
        say(names.ondas,'三度目はないと言ったはずだ。こっちへ来い！');
        s.playerHP=0;
        return finish('exile','島流し','オンダスに胸ぐらをつかまれ、船外へ。海の底まで沈んでいく…');
      }
      say(names.ondas,s.ondasHits===1?'おい、今のは何だ。俺の目を見て答えろ。':'二度目だ。三度目はない。覚えとけよ。');
    } else say(names[target],{nu:'ワイ何かした？　落ち着きや。',arrow:'なんでやねん！'}[target]);
    return true;
  }
  function pirateTick() {
    const t=s.phaseTime;
    s.pirateLeft=Math.max(0,pirateBattleSeconds-t);
    if(tickRaid(s)){
      count();
      say('漁獲帳',s.pirateRaid.box.fish+'を１箱奪われた　−'+yenMan(s.pirateRaid.loss));
    }
    // The enemy traces a readable weave; the exposed side always recurs at
    // an even beat, independently of the player's input or frame rate.
    s.pirateX=.61*Math.sin(1.02*t)+.18*Math.sin(2.17*t+.3);
    s.pirateWeak=t>=pirateOpenDelay && (t-pirateOpenDelay)%pirateOpenPeriod<pirateOpenLength;
    if(s.pirateLeft<eps) {
      s.pirateLeft=0;s.pirateWeak=false;s.pirateRaid.endTime=t;
      say('鈴木さん','まずい、横付けされるぞ！');
      finish('boarded','海賊の逆襲','ガルおじに甲板を制圧された。水揚げは持ち帰れなかった。');
    }
  }
  function completeBoarding() {
    if(s.end?.id!=='boarded'||s.playerHP===0)return false;
    people.filter(aboard).forEach(drop);
    s.playerHP=0;
    return true;
  }
  function krakenTick(dt,input) {
    if(s.krakenFinishLeft>0) {
      s.krakenFinishLeft=Math.max(0,s.krakenFinishLeft-dt);
      if(s.krakenFinishLeft>eps)return;
      if(s.krakenStrike?.fatal)finish('sunk','深海の藻屑','巨大な足に船ごと海中へ引きずり込まれた。');
      else {
        phase('deck');record('kraken');
        s.steer=0;s.hazardETA=0;s.krakenStrike=null;s.fishName='';s.landable=false;
        say(names.suzuki,'抜けたぞ！　足はもう見えない。さあ、釣りを続けよう。');
      }
      return;
    }
    // Leave steering time after the warning, even on a full port-to-starboard move.
    s.steer=minmax(s.steer+minmax(input-s.steer,-3.05*dt,3.05*dt),-1,1);
    s.hazardETA-=dt;
    s.progress=minmax((salvo+1-s.hazardETA/s.hazardPeriod)/krakenCourse.length,0,1);
    if(s.hazardETA>1e-8) return;
    const lanes=[s.hazard,...(s.hazardSecond===null?[]:[s.hazardSecond])];
    let struck=-1,gap=s.hazardWidth;
    for(let j=0;j<lanes.length;j++){
      const d=Math.abs(s.steer-lanes[j]);
      if(d<gap){struck=j;gap=d;}
    }
    if(struck!==-1)s.shipHP=Math.max(0,s.shipHP-34);
    s.krakenStrike={id:salvo,at:s.time,phaseAt:s.phaseTime,steer:s.steer,width:s.hazardWidth,
      lanes:lanes.map((lane,j)=>({lane,side:Math.abs(lane-s.steer)>.060?Math.sign(lane-s.steer):(lane!==0?Math.sign(lane):salvo%2?1:-1),hit:j===struck})),
      hit:struck!==-1,fatal:!s.shipHP};
    if(s.krakenStrike.hit)say(names.suzuki,'直撃だ！　船がもたないぞ！');
    if(s.krakenStrike.fatal){s.hazardETA=0;s.krakenFinishLeft=.48;return;}
    if(++salvo>=krakenCourse.length) {
      s.progress=1;s.hazardETA=0;s.krakenFinishLeft=.42;
      return;
    }
    setKrakenHazard(salvo);
  }
  function setKrakenHazard(index) {
    const [centre,other,width,safe,seconds]=krakenCourse[index];
    s.hazardIndex=index;s.hazard=centre;s.hazardSecond=other;s.hazardWidth=width;s.hazardSafe=safe;
    s.hazardPeriod=s.hazardETA=seconds;
  }
  function act(action,target=null,options={}) {
    if(action==='restart') return reset();
    if(s.phase==='ending') return false;
    if(action==='returnHome')return goHome();
    if(s.phase==='merchantEvent')return action==='merchantChoice'&&merchantChoice(s.merchantEvent,target);
    if(action==='shopBuy'||action==='shopDismiss')return shopAction(action,target);
    if(action==='giftTV')return startDeckProp('tv',target,options);
    if(action==='throwCamera')return startDeckProp('camera',target,options);
    if(action==='fish') {
      if(s.phase==='deck') {
        if(s.flarePending&&s.flareLeft<=eps)return false;
        return cast(target, options);
      }
      if(s.phase==='cast'||s.phase==='kiteCast') {
        wait=0;
        s.landable=false; s.biteLeft=s.distance=s.tension=s.fishDir=0; s.fishName='';
        phase('deck');
        say('釣り','竿を回収した。投げ直せる。');
        return true;
      }
      if(s.phase==='bite') return hook();
      if(s.phase==='kite') return releaseArrow('sea');
    }
    if(action==='punch' && s.phase==='deck') return punch(target);
    if(s.phase==='deck') {
      if(action==='talk' && present(target)) {
        const list=lines[target]; say(names[target],list[banter[target]++%list.length]); return true;
      }
      if(action==='useShop'){
        if(!Object.hasOwn(SHOP_GOODS,target)||!s.shopKit[target]||s.deckPropEvent||s.suzukiExile>0)return false;
        if(merchantKind[target]){
          if(s.flarePending||!merchantAvailable(target))return false;
          if(s.shop)departShop();
          s.shopKit[target]=false;s.merchantUsed[target]=true;
          s.merchantEvent=beginMerchantEvent(merchantKind[target],{ondas:present('ondas'),aboard:Object.fromEntries(people.map(id=>[id,present(id)])),random});
          phase('merchantEvent');
          const line={salvage:['オンダス','海底に金庫があるんだろ。よし、巻き上げろ！'],mirror:['ヌートリア','ワイの横で画面見てみ。……なんで真下に船がおるんや？'],crab:['矢印','これが冷凍マグロかー？　ちょっと見せてみぃ。']}[s.merchantEvent.kind];
          say(...line);return true;
        }
        if(target==='blackFlare'&&s.flarePending||target==='abyssBait'&&(s.hasFuel||s.shopBait)||target==='freezerCharm'&&(s.shopCharm||s.coldstoreDone))return false;
        s.shopKit[target]=false;
        if(target==='blackFlare'){
          if(s.shop)departShop();
          s.flarePending=true;s.flareLeft=3.7;
          say('船内','黒い閃光が上がった。沖からすぐに返事が来た。');
        }else if(target==='abyssBait'){
          s.shopBait=true;say('船内','撒き餌が沈んだ。次に何が掛かるか、竿を出してみよう。');
        }else{
          s.shopCharm=true;say('船内','厄除け札を身につけた。右舷の波が妙に騒がしい。');
        }
        return true;
      }
      if(action==='flare') {
        if(s.flarePending)return false;
        if(s.shop)departShop();
        s.flarePending=true;s.flareLeft=flareDelaySeconds;
        say(names.suzuki,'誰だ、閃光弾を上げたのは！？　まだ船影はない、周りを見張っておけ。');
        return true;
      }
      if(action==='fuel' && !s.hasFuel) {
        s.hasFuel=true;
        say(names.nu,'海の色がおかしいで…ここで釣るんか？');return true;
      }
    }
    if(action==='fire' && s.phase==='pirate') {
      if(shoot>eps) return false;
      shoot=.115;s.pirateShot++;
      const aim=options.aim??s.aim;
      if(!aim||!hitRaid(s,aim===true?'hull':aim.part,aim===true?null:aim))return false;
      if(!s.pirateHP) {
        saveCargo(s);
        phase('pirateExit');
        s.pirateWeak=false;
        s.pirateDefeat=pirateExitSeconds;
        s.piratesRepelled++;record('pirate');
        say('ガルおじ','ワシの船がぁぁぁぁ💢');
      }
      return true;
    }
    return false;
  }
  function tick(dt,tilt,reeling,showingCatch,player) {
    s.time+=dt; s.phaseTime+=dt;
    swing=Math.max(0,swing-dt); shoot=Math.max(0,shoot-dt);
    if(s.phase==='merchantEvent'){
      const event=s.merchantEvent;
      if(tickMerchantEvent(event,dt,tilt)){
        const saved=event.stage==='win';
        phase('deck');s.merchantEvent=null;s.fishName='';s.landable=false;
        if(event.kind==='salvage')record(saved?'salvage':'wreckLost');
        if(event.kind==='mirror'){s.mirrorSide=event.realSide;record(saved?'mirrorSaved':'mirrorLost');}
        if(event.kind==='crab')record(!saved?'crabLost':event.choice==='fish'?'crabFish':'crabArrow');
        if(event.kind==='salvage'){
          if(saved){book('player','廃船の金庫',65000000,'merchant-salvage');
            say('船内','金庫だけ回収した。ロープを外して、釣りに戻ろう。');
          }else if(event.ondas){drop('ondas');say('船内','オンダスは金庫を抱えたまま、廃船と一緒に霧へ消えた。');}
          else say('船内','廃船は金庫ごと霧へ消えた。船は無事だ。');
        }else if(event.kind==='mirror'){
          if(saved)say(names.nu,'助かったわ。……ワイ、もう海にカメラ向けへん。');
          else{drop('nu');say('船内','甲板に残ったヌーさんは、いつの間にかいなくなった。濡れた足跡だけが残っている。');}
        }else {
          if(!saved||event.choice==='fish')drop('arrow');
          if(saved&&event.choice==='fish'){book('player','氷塊の幻マグロ',54000000,'merchant-crab');say('船内','魚箱は取り返した。でも矢印はカニと一緒に流されていった。');}
          else say('船内',saved?'矢印をカゴごと引き戻した。魚箱は波の向こうだ。':'カニはカゴも魚箱も抱えたまま海に消えた。');
        }
      }
      return;
    }
    if(s.phase==='coldstore'){
      const result=stepColdstore(s.coldstore,dt,player);
      if(result==='caught'){
        for(const id of people.filter(aboard))drop(id);
        s.playerHP=0;
        finish('coldstore','深夜の帰還','翌朝、漁獲帳の最後の行には「乗船中：１人」とだけ書かれていた。');
      }else if(result==='escaped'){
        phase('deck');s.coldstore=null;record('coldstore');
        if(aboard('suzuki'))say(names.suzuki,'朝だ……音が止んだ。みんないるか？ 海を見ろ、もう何もいない。');
        else say('船内','朝だ。右舷の水音は止んだ。');
      }
      return;
    }
    if(['deck','cast','bite','reel'].includes(s.phase)) dryClock(dt);
    if(s.end)return;
    deckPropStep(dt);
    if(s.end)return;
    suzukiExileStep(dt);
    if(s.end)return;
    switch(s.phase) {
      case 'cast':
        if(s.castWet && s.phaseTime>=wait-eps) {
          phase('bite');s.biteLeft=3.5;
          say('釣り',(s.hasFuel||s.shopBait)?'得体の知れない引き！　合わせろ！':'ヒット！　今すぐ合わせろ！');
        }
        break;
      case 'bite':
        s.biteLeft=Math.max(0,3.5-s.phaseTime);
        if(s.biteLeft<eps)loose('逃げられた。竿を投げ直そう。');
        break;
      case 'reel':reel(dt,tilt,reeling);break;
      case 'kiteCast':
        if(s.phaseTime>=kiteCastSeconds-eps) {
          phase('kite');
          say('矢印','軽いからって凧にすな！　巻け、早よ巻けぇ！');
        }
        break;
      case 'kite':if(s.phaseTime>=7-eps)releaseArrow('sky');break;
      case 'pirateWait':
      case 'pirateIntro':
        if(s.phaseTime>=(s.phase==='pirateWait'?pirateWaitSeconds:pirateIntroSeconds)-eps) {
          phase('pirate');
          say('ガルおじ','ぽやんとしたゆとりども😡金目の物全部置いてゆけ💢');
        }
        break;
      case 'pirate':pirateTick();break;
      case 'pirateExit':
        s.pirateDefeat=Math.max(0,pirateExitSeconds-s.phaseTime);
        if(s.pirateDefeat<eps) {
          s.pirateDefeat=0;s.pirateRaid=null;
          phase('deck');
          say(names.suzuki,'海賊は引き上げたぞ！　釣りを続けよう。');
        }
        break;
      case 'kraken':krakenTick(dt,tilt);break;
    }
    if(!s.end&&s.coldstoreAt!==null&&s.time>=s.coldstoreAt&&s.phase==='deck'&&!s.deckPropEvent&&!s.flarePending&&!showingCatch){
      if(s.shop)departShop();
      s.coldstoreAt=null;s.coldstoreDone=true;s.coldstore=createColdstore({charm:s.shopCharm});s.shopCharm=false;
      phase('coldstore');
      say('船内','右舷から変な水音がする。……誰か、手すりを掴んだ。');
    }
    if(!s.end){shopStep(dt,showingCatch);flareStep(dt,showingCatch);}
  }
  function step(dt,{tilt=0,aim=false,reeling=true,showingCatch=false,x=0,z=1.4}={}) {
    if(s.end || !Number.isFinite(dt) || dt<0) return;
    s.aim=!!aim;
    tilt=Number.isFinite(tilt)?minmax(tilt,-1,1):0;
    for(let left=dt;left>1e-9 && !s.end;left-=1/60) tick(Math.min(1/60,left),tilt,reeling,showingCatch,{x,z});
  }
  reset();
  return {s,step,act,completeBoarding};
}
