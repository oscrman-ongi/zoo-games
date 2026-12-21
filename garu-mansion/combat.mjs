// Cartoon encounters. Timers run only on the world's simulation clock, never wall time.
import {insideStrike,motionFor} from './player-swing.mjs';
import {garuHeight,sameFloor} from './garu-floors.mjs';
import {PULSE_REACH} from './arcade-pulse.mjs';
import {REFLECT_RATE} from './guard-track.mjs';
import {storeEquipment,spendActiveEquipment} from './loadout.mjs';
import { DUEL_ENTER, canStun, clearEncounter, damage, face, inHouse, len, stun, tell, recoilStep, sweepDuel } from './world.mjs';
import {shoveTrack} from './duel-rhythm.mjs';
import {stepDuelFeet} from './duel-footwork.mjs';

import {canDuel,bladeSpec} from './blades.mjs';

export const gear = {
  ...bladeSpec,
  club:   { name:'ゴルフクラブ', uses:null, reach:motionFor('club').reach+.16, surprise:13, tip:'構えに先制、振りに弾き。横にかわしても反撃できる' },
  hunter: { name:'猟銃', uses:5, reach:PULSE_REACH, tip:'不意打ちか有効打３発で気絶。弾き返しに注意！' },
  rope:   { name:'ロープ', uses:1, reach:2.55, surprise:22, tip:'不意打ちなら長く気絶' },
  stun:   { name:'スタンガン', uses:2, reach:2.75, surprise:7, tip:'正面でも不意打ちでも気絶は７秒' }
};
// The attacker advances during preparation, then commits to a fixed arc.
// A little hysteresis stops small thumb movements from cancelling the duel.
const parryTime = rage=>rage?.54:.62;
const reachOnRelease = 2.90;
export function newCombat() {
  return {
    stage:'idle', duration:0, left:0, progress:0, cooldown:0, chain:0,
    round:0, exchanges:0, duelTime:0, ragePulse:0, volley:0, footwork:null,
    engaged:false, pattern:null, posture:0, postureMax:2, target:null,
    perfect:false, perfectWindow:.20, mistimed:false, counterQueued:false, beat:null,
    hp:3, deflect:false, bounce:0, opening:null, cutSound:false
  };
}
function beat(c,kind) {
  c.beat={kind,seq:(c.beat?.seq??0)+1,age:0,pattern:c.pattern,from:c.progress,opening:c.opening};
}
// Resolve the exchange first. No shove during the return/parry window
// and no extra damage, stun or automated attack from a wall strike.
function pushOff(s,player,garu){
  const {p,n,combat:c}=s,d=len(p,n);
  if(d<.1)return;
  // The mandatory key stays in tap range after the first knockdown.
  const k=n.state==='stun'&&!s.roomKey?Math.min(1,(3.16-d)/(player+garu)):1;
  if(k<=0)return;
  c.beat.shove={x:(n.x-p.x)/d,z:(n.z-p.z)/d,p:player*k,n:garu*k,stops:0,wall:null};
}
function advanceShove(s,b,dt){
  const {p,n,combat:c}=s,q=b.shove;
  if(q.stops===3||dt<=0)return;
  const down=b.kind==='guardBreak'&&n.state==='stun';
  if(!canDuel(s.weapon?.id)||p.hidden||!sameFloor(s)||s.doorImpact||
    !down&&!(n.state==='chase'&&c.stage==='recover'&&c.engaged)||
    (n.x-p.x)*q.x+(n.z-p.z)*q.z<=0||!clearEncounter(s)){
    q.stops=3;return;
  }
  const f=shoveTrack(b,b.age),step=f-shoveTrack(b,b.age-dt);
  if(step>0)for(const key of ['p','n']){
    const bit=key==='p'?1:2;
    if(!q[key]||(q.stops&bit))continue;
    const gain=(key==='p'?-1:1)*q[key]*step;
    const wall=sweepDuel(s,s[key],q.x*gain,q.z*gain);
    if(wall!==null)q.stops|=bit;
    if(wall&&!q.wall)q.wall={...wall,who:key,at:b.age};
  }
  if(f>=1)q.stops=3;
}
function stage(c,name,seconds=0) {
  c.stage=name;
  c.footwork=null;
  c.counterQueued=false;
  c.left=c.duration=seconds;
  c.progress=0;
}
function resetDuel(c) {
  // Cancel pending contact on cover, equipment or floor changes.
  const b=c.beat;
  if(b&&(b.kind==='bind'||b.kind==='parry'||b.kind==='perfect'||b.kind==='counter'&&b.opening==='guard')){
    b.age=Math.max(1,b.age);
    if(b.shove)b.shove.stops=3;
  }
  stage(c,'idle');
  c.exchanges=c.duelTime=c.chain=c.posture=c.volley=0;
  c.engaged=c.perfect=c.mistimed=c.deflect=false;
  c.pattern=c.target=c.opening=null;
}
function advance(c,dt) {
  c.left=Math.max(0,c.left-dt);
  c.progress=c.duration?1-c.left/c.duration:0;
  return c.left<=1e-6;
}
export function effect(s,o,kind) {
  s.swing=1;
  s.propFx={x:o.x,z:o.z,y:o===s.n?garuHeight(o):o.height||0,kind,t:1};
}

// Swapping returns the previous equipment to its pedestal without refilling it.
export function equip(s,o) {
  const def=gear[o.weapon];
  const item=s.stowed.get(o.i)??{i:o.i,id:o.weapon,name:o.name,uses:def.uses};
  if(!storeEquipment(s,item))return false;
  if(s.combat.stage!=='special')resetDuel(s.combat);
  s.combat.equipped=s.weapon.id;
  s.sound.push('loot');
  tell(s,o.name+'を装備！ '+def.tip,2.8);
}
function spend(s) {
  return spendActiveEquipment(s);
}
function aggro(s) {
  const {p,n}=s;
  if(n.state!=='chase') s.sound.push('alert');
  Object.assign(n,{state:'chase',target:{x:p.x,z:p.z},hunt:9,inspect:null,hold:0,clock:0});
  s.notice=1;
}
function knockout(s,duration,surprise) {
  if(surprise) {
    // Also handles the bare-hand context action, preserving its rearm protection.
    if(!stun(s))return false;
  } else {
    s.sound.push('stun');
    s.flash=.15;
  }
  Object.assign(s.n,{state:'stun',stun:duration,rearm:duration+(surprise?26:10),
    target:null,lureTarget:null,inspect:null,hold:0,melee:null,meleeFollow:0,braced:false});
  s.notice=0;
  resetDuel(s.combat);
  if(!s.roomKey)tell(s,'気絶！ '+duration+'秒以内にガルおじをタップして私室の鍵を奪おう',3);
  else tell(s,(surprise?'不意打ち成功！ ':'気絶させた！ ')+duration+'秒の隙に逃げよう。',2);
  return true;
}
function windup(s) {
  const {n,combat:c}=s;
  c.engaged=true;
  c.perfect=c.mistimed=false;
  c.perfectWindow=(n.rage?.17:.20)+(s.weapon?.id==='katana'?.14:0);
  c.target=null;
  c.opening=null;
  c.cutSound=false;
  c.volley=0;
  if(c.posture===c.postureMax)c.posture=0;
  if(n.rage && (c.exchanges>=2 || c.duelTime>=4.2)) {
    c.pattern='heavy';
    stage(c,'special',.90);
    tell(s,'大技は弾けない！ 離れろ！',.90);
  } else {
    c.volley=n.rage?1:0;
    c.pattern=c.round++%2?'slow':'fast';
    stage(c,'windup',(c.pattern==='slow'?1.12:.73)*(n.rage?.91:1));
  }
  s.sound.push('charge');
}

// Attack is not a second defence button during the backswing. A proactive
// challenge contests the initiative: no free damage, and the returning cut
// is much quicker. In rage, the whole return must be defended.
export function canChallenge(c) {
  return c.engaged && c.stage==='windup' && !c.mistimed && c.left>.17 && c.cooldown<=1e-6;
}
export function challenge(s) {
  const {combat:c,n}=s;
  if(!canDuel(s.weapon?.id)||!canChallenge(c)||n.state!=='chase'||
    !combatContext(s,true)||len(s.p,n)>gear[s.weapon.id].reach)return false;
  beat(c,'bind');
  stage(c,'bind',.39);
  c.pattern='return';
  c.cooldown=.29;
  c.cutSound=false;
  s.playerSwing=null;
  return true;
}

// A generous screen-space envelope around the cartoon character. Looking
// elsewhere should animate a miss, not hit a character at the screen edge.
function withinReticle(p,n){
  const dx=n.x-p.x,dz=n.z-p.z;
  const depth=face(p.yaw,dx,dz),side=Math.abs(Math.cos(p.yaw)*dx+Math.sin(p.yaw)*dz);
  if(depth<=0||side>Math.min(depth*.306+.40,1.48+depth*.07))return false;
  const pitch=p.pitch||0;
  return pitch<=Math.atan2(.52,depth)+.14&&pitch>=Math.atan2(-1.38,depth)-.14;
}
export function combatContext(s,wide=false) {
  const {n,p,weapon,combat:c}=s;
  if(s.phase!=='play'||p.hidden||!sameFloor(s)||n.state==='away'||n.state==='stun'||!p.upper&&!inHouse(p.x,p.z,s))return null;
  const id=weapon?.id,d=len(p,n);
  const surprise=canStun(s);
  if(!clearEncounter(s))return null;
  if(id==='hunter'&&!surprise&&!withinReticle(p,n))return null;
  if(wide&&id!=='hunter'){
    const {reach,arc}=motionFor(id);
    if(!surprise&&!insideStrike(p,n,reach,arc,.16))return null;
  }else if((id==='hunter'?d>gear.hunter.reach:d>=(gear[id]?.reach??2.55))||!surprise&&d>.48&&face(p.yaw,n.x-p.x,n.z-p.z)<d*.22)return null;
  let name;
  if(surprise) name=id==='hunter'?'不意打ちで気絶！':'不意打ち！';
  else if(canDuel(id)) name=c.mistimed?'早い！ かわす':({
    windup:'構えた！',bind:'切り返しが来る！',parry:'今だ！ 弾く',opening:c.perfect?'必殺の反撃！':'反撃！',recover:'体勢を整える',
    special:'大技！ 離れろ！',idle:'剣戟を挑む'
  })[c.stage];
  else if(id==='hunter') name=c.deflect?'ガード中！':(weapon.name||gear.hunter.name)+'で挑む';
  else if(id==='stun') name=n.rearm>0?'気絶耐性中':'スタンガン';
  else name='抵抗する';
  return {id:'bonk',i:-1,o:n,name,gear:id,surprise};
}

const reversal=c=>c.pattern==='return'||c.volley>1&&c.beat?.opening==='reversal';
function duelAction(s) {
  const {n,combat:c}=s;
  if(c.stage==='special') {
    tell(s,'弾けない！ 離れろ！',c.left);
    return false;
  }
  if(c.stage==='recover'||c.stage==='bind'||c.mistimed)return false;
  aggro(s);
  if(c.stage==='parry') {
    // An input may be the very first event after restoring a v0.27 save.
    c.volley=n.rage?(c.volley||1):0;
    const incoming=reversal(c),more=c.volley>0&&c.volley<3;
    c.perfect=c.pattern==='return'||(!more&&incoming)||c.left<=c.perfectWindow+1e-6;
    c.opening=incoming?'reversal':'guard';
    c.cooldown=.15; // A single press cannot also take the next beat.
    beat(c,c.perfect?'perfect':'parry');
    effect(s,n,'clash');
    s.sound.push('clash');
    if(more){
      // This is Garu's backswing, not a buffered attack or a new
      // initiative window. Only another press on the next cue can parry.
      c.volley++;
      c.target=c.opening=null;
      c.perfect=c.cutSound=false;
      c.pattern=c.pattern==='slow'?'fast':'slow';
      stage(c,'bind',c.volley===2?.32:.38);
      return true;
    }
    c.chain++;
    c.exchanges++;
    stage(c,'opening',1.08);
    tell(s,c.perfect?'ジャスト！ 一撃で体勢を崩せる！':'弾いた！ 攻撃で打ち返せ！',c.left);
    return true;
  }
  if(c.stage==='opening') {
    c.volley=0;
    effect(s,n,s.weapon.id);
    c.cooldown=motionFor(s.weapon.id).duration;
    c.posture=c.perfect||s.weapon.id==='saber'?c.postureMax:Math.min(c.postureMax,c.posture+1);
    const broken=c.posture===c.postureMax;
    beat(c,broken?'guardBreak':'counter');
    c.perfect=false;
    if(broken&&n.rearm<=0){
      const down=knockout(s,gear[s.weapon.id].stagger??6,false);
      if(down&&c.beat.opening!=='evade')pushOff(s,.80,1.63);
      return down;
    }
    // Recovery protection prevents a repeat knockout, not a stagger.
    // A glancing first counter keeps the second exchange in reach. A
    // reversal during recovery immunity buys a much larger escape lane.
    if(c.opening==='evade'){
      const scale=(broken?.92:.54)/Math.max(.1,len(s.p,n));
      c.beat.push={x:(n.x-s.p.x)*scale,z:(n.z-s.p.z)*scale};
    }else if(broken)pushOff(s,.97,1.48);
    else pushOff(s,s.weapon.id==='club'?0:.26,.54);
    stage(c,'recover',broken?1.35:.53);
    s.sound.push('clash');
    tell(s,broken?'体勢を崩した！ 今のうちに離れろ。':'打ち返した！ あと１回！',c.left);
    return true;
  }
  effect(s,n,s.weapon.id);
  if(c.stage==='idle') {
    windup(s);
    tell(s,'振りかぶった！ 合図を待て。',c.left);
    return true;
  }
  // One defence attempt per attack. A failed read still leaves enough time
  // to sidestep instead of pressing repeatedly until the timing is right.
  c.mistimed=true;
  c.cooldown=c.left+parryTime(n.rage)+.05;
  beat(c,'early');
  s.sound.push('clash');
  tell(s,'早い！ 横か後ろへかわそう。',c.cooldown);
  return true;
}

// A two-colour guard rhythm. Clean hits restart the guard, so mindless taps
// drain the finite charges. The guard timer itself is exposed to the HUD.
function guard(c,active,seconds) {
  stage(c,'idle',seconds);
  c.deflect=active;
}
function hunterAction(s,surprise) {
  const {n,combat:c}=s;
  const reflect=c.deflect&&!surprise;
  c.cooldown=.80;
  spend(s);
  effect(s,n,reflect?'bounce':'hunter');
  s.sound.push('hunter');
  if(reflect) {
    aggro(s);
    c.bounce=1;
    s.sound.push('bounce');
    tell(s,'弾き返された！ ガードが消えるまで待とう。',1.2);
    return true;
  }
  // hp is the remaining hit count, not health. Keep its legacy save
  // field (1–3); a successful knockout starts a fresh count.
  if((surprise||c.hp===1)&&n.rearm<=0&&knockout(s,surprise?11:8,surprise)){
    c.hp=3;
    return true;
  }
  c.hp=Math.max(1,c.hp-1);
  aggro(s);
  if(c.stage!=='special')guard(c,true,1.03);
  tell(s,n.rearm>0?'まだ気絶しない！ 距離を取ろう。':'気絶まであと '+c.hp+' 発',1.2);
  return true;
}
// Every accepted arcade pulse costs a charge, including a miss in empty space.
export function fireHunter(s,target) {
  if(s.phase!=='play'||s.p.hidden||s.p.transition||s.doorImpact||s.weapon?.id!=='hunter'||
     !s.weapon.uses||s.combat.cooldown>1e-6)return false;
  if(target?.id==='bonk'&&target.gear==='hunter'&&target.o===s.n&&combatContext(s,true)) {
    return combatAct(s,target);
  }
  if(!spend(s))return false;
  s.combat.cooldown=.80;
  s.sound.push('hunter');
  return true;
}
export function combatAct(s,context) {
  const {n,weapon,combat:c}=s;
  const id=weapon?.id;
  if(c.cooldown>1e-6 || context.gear!==id||!sameFloor(s))return false;
  const surprise=canStun(s);
  if(id==='hunter')return hunterAction(s,surprise);
  if(surprise) {
    if(!knockout(s,gear[id]?.surprise??11,true))return false;
    effect(s,n,id??'fist');
    spend(s);
    return true;
  }
  if(canDuel(id))return duelAction(s);
  if(id==='stun') {
    if(n.rearm>0) {
      tell(s,'まだ気絶しない！ 距離を取ろう。',1);
      return false;
    }
    knockout(s,gear.stun.surprise,false);
    effect(s,n,'stun');
    spend(s);
    return true;
  }
  // A visible rope attempt has exactly the same outcome as an unarmed one.
  aggro(s);
  c.cooldown=.58;
  effect(s,n,'fist');
  s.sound.push('clash');
  tell(s,'びくともしない！ 逃げろ！',1.05);
  return true;
}

// A direct attack may change equipment between ticks. Settle the old
// encounter before the new action, not one frame after it has landed.
export function syncEquipment(s) {
  const {weapon,combat:c}=s;
  if(c.equipped!==weapon?.id) {
    if(c.stage!=='special')resetDuel(c);
    c.equipped=weapon?.id;
  }
}
export function tickCombat(s,dt) {
  const {n,p,weapon,combat:c}=s;
  if(c.beat)c.beat.age+=dt;
  c.cooldown=Math.max(0,c.cooldown-dt);
  c.bounce=Math.max(0,c.bounce-dt*REFLECT_RATE);
  syncEquipment(s);
  if(c.beat?.shove)advanceShove(s,c.beat,dt);
  const engaged=n.state==='chase'&&!p.hidden&&sameFloor(s)&&!(n.landing>0)&&(p.upper||inHouse(p.x,p.z,s));
  // A committed special lands at Garu's position even if the player dodged.
  // Damage and breaking nearby scenery are separate outcomes of the same pulse.
  if(c.stage==='special') {
    if(advance(c,dt)) {
      c.ragePulse++;
      c.exchanges=c.duelTime=c.chain=0;
      s.propFx={x:n.x,z:n.z,y:garuHeight(n),kind:'special',t:1};
      s.sound.push('special');
      const hit=engaged&&len(p,n)<3.05&&clearEncounter(s)&&p.cool<=0;
      beat(c,hit?'heavy':'dodge');
      if(hit)damage(s,2);
      else if(engaged)tell(s,'大技をかわした！',1);
      stage(c,'recover',1.20);
      if(!canDuel(weapon?.id))resetDuel(c);
    }
    return;
  }
  if(!engaged) {
    if(n.state==='stun')c.hp=3;
    resetDuel(c);
    return;
  }
  if(weapon?.id==='hunter') {
    if(!c.duration)guard(c,true,.74);
    else if(advance(c,dt))guard(c,!c.deflect,c.deflect?1.18:.74);
    return;
  }
  if(!canDuel(weapon?.id)) {
    resetDuel(c);
    return;
  }
  if(c.stage==='windup'||c.stage==='bind')stepDuelFeet(s,dt);
  const d=len(p,n);
  const clear=clearEncounter(s);
  // A pre-volley save may already be on the incoming strike. Do not
  // revoke a counter earned before the update, or replay a prior contact.
  if(n.rage&&!c.volley&&['windup','bind','parry'].includes(c.stage))c.volley=1;
  // A retreat breaks the lock, but the committed return can still whiff.
  if(c.stage==='bind'&&d>gear[weapon.id].reach+.12&&c.beat)c.beat.age=Math.max(1,c.beat.age);
  if(c.stage!=='parry'&&(!clear||c.stage==='idle'&&d>DUEL_ENTER||
     c.stage==='windup'&&d>gear[s.weapon.id].reach)) {
    resetDuel(c);
    return;
  }
  c.duelTime+=dt;
  if(c.stage==='idle') {
    windup(s);
    return;
  }
  if(c.stage==='recover'&&c.beat?.push){
    const {age,push}=c.beat;
    const track=t=>1-(1-Math.min(1,Math.max(0,(t-.126)/.26)))**2;
    const delta=track(age)-track(age-dt);
    if(delta>0)recoilStep(s,push.x*delta,push.z*delta);
  }
  if(c.stage==='parry'&&!c.cutSound&&c.left<=.21) {
    c.cutSound=true;
    s.sound.push('swing');
  }
  if(!advance(c,dt))return;
  if(c.stage==='windup'||c.stage==='bind') {
    c.target={x:p.x,z:p.z,yaw:n.yaw};
    const response=c.volley===3?.48:c.volley===2||c.pattern==='return'?.43:parryTime(n.rage);
    stage(c,'parry',response);
  } else if(c.stage==='parry') {
    const missedVolley=c.volley>0,returnBlow=reversal(c);
    c.volley=0;
    c.exchanges++;
    c.chain=0;
    c.mistimed=false;
    // Overhead attacks have a much narrower committed lane. A short side
    // step stays in counter range where a full retreat would give it up.
    const lateral=c.target?Math.abs(Math.cos(c.target.yaw)*(p.x-c.target.x)+Math.sin(c.target.yaw)*(p.z-c.target.z)):0;
    const slipped=c.pattern==='slow'&&lateral>.72;
    const avoided=d>reachOnRelease||slipped||!!c.target&&len(c.target,p)>=1.4;
    const hit=clear&&!avoided&&p.cool<=0;
    beat(c,hit?'hit':'dodge');
    if(hit){
      damage(s);
      if(returnBlow&&s.phase==='play')pushOff(s,1.82,.42);
      c.posture=0;
    }
    if(!missedVolley&&avoided&&clear&&d<=gear[s.weapon.id].reach){
      c.opening='evade';
      c.perfect=slipped||weapon.id==='longsword'&&d>reachOnRelease;
      c.cooldown=0;
      stage(c,'opening',c.perfect?.96:.77);
      tell(s,slipped?'振り下ろしをかわした！ 大きな隙だ！':'空振りだ！ 反撃できる！',c.left);
    }else stage(c,'recover',.68);
  } else if(c.stage==='opening') {
    // Passing up the counter gives time to make distance, not a free hit.
    beat(c,'miss');
    c.perfect=false;c.volley=0;
    stage(c,'recover',.58);
  } else if(d<=gear[s.weapon.id].reach)windup(s);
  else resetDuel(c);
}
