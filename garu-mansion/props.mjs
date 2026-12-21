import {gallerySight} from './balcony.mjs';
import {closetAxes} from './closet-view.mjs';
import {armoryPlan} from './armory-plan.mjs';
import {displayFixtures,castDemolition,demolitionById,destroyed,strikeDemolition} from './demolition.mjs';
import {canDuel,isBlade} from './blades.mjs';
import {exitsSealed} from './world.mjs';
import {freshLoadout,slotFor,spendActiveEquipment} from './loadout.mjs';
import {staffSwing,hitStaff} from './house-staff.mjs';
import {tracePulse} from './arcade-pulse.mjs';
import {breakCue} from './impact-sound.mjs';
import {fixtures,fixtureById,smashed,onFixtureFace} from './hidden-fortune.mjs';
// newRun draws a layout; initProps also accepts an explicit layout for simulations.
import { $, T, act, face, fmt, fresh, hides, inHouse, len, loot, routes, tell, visible } from './world.mjs';
import {penthouseLoot} from './penthouse.mjs';
import {rollShowcase} from './showcase.mjs';
import {rollRival} from './visitors.mjs';
import {outdoorFurniture} from './garden.mjs';
import {canSwing,insideStrike,motionFor} from './player-swing.mjs';
import { gear, newCombat, equip, effect, combatContext, combatAct, fireHunter, tickCombat, challenge } from './combat.mjs';

export const props = [
  [6,9,'weapon','club'], [15,9,'weapon','rope'],
  [14,4,'weapon','hunter'], [10,7,'weapon','stun'],
  [4,7,'vase',90000], [7,3,'vase',0], [9,6,'vase',70000],
  [13,9,'vase',0], [16,4,'vase',100000],
  [5,9,'crate',50000], [6,4,'crate',120000], [11,7,'crate',80000],
  [14,6,'crate',60000], [13,4,'crate',160000],
  // Append, never renumber: older sessions identify breakables by index.
  [-5,-4,'weapon','katana'],[-6,1,'weapon','longsword'],[-4,5,'weapon','saber']
].map(([c,r,kind,value],i) => {
  const item = { i, ...$(c,r), kind };
  if (kind === 'weapon') return {...item, weapon:value, name:gear[value].name, uses:gear[value].uses};
  return {...item, bonus:value, name:kind === 'vase' ? '飾り壺' : '木箱'};
});
// The wall edition uses the same arcade action and slot as the original
// ranged exhibit. Object identity, remaining uses and names are independent.
export const mountedGear=Object.freeze(armoryPlan.map((o,j)=>Object.freeze({...o,kind:'weapon',
 name:o.mount==='plaque'?'ショットガン':gear[o.weapon].name,uses:gear[o.weapon].uses,shell:displayFixtures[j]})));
const WINDOW = 0, DOOR = 1;
// Keep the authored item IDs: stowing, breaking, and restoring equipment must
// not depend on the compact order of the active stands.
const displays=props.filter(o=>o.kind==='weapon'&&!isBlade(o.weapon));
const blades=props.filter(o=>isBlade(o.weapon));
export const bladeStands=blades.map(({x,z})=>({x,z}));
const fixedProps=props.filter(o=>o.kind!=='weapon');
const front=[$(6,9),$(15,9),$(10,7)], rear=[$(14,4),$(9,1),$(24,4)];
export {front as frontStands,rear as rearStands};
export function newRun(previous=null,random=Math.random){
  const s=fresh({random,previousKeySpot:previous?.keySpot});
  const last=previous?.hunterGap==null?[]:previous.props.filter(o=>o.kind==='weapon');
  const pick=items=>items[Math.min(items.length-1,Math.floor(random()*items.length))];
  const site=sites=>pick(sites.filter(p=>!last.some(o=>o.x===p.x&&o.z===p.z)));
  const club=displays.find(o=>o.weapon==='club');
  // No immediate repeats, but no fixed three-run cycle either. A rare
  // ranged display is guaranteed after three consecutive runs without it.
  const gap=previous?.hunterGap??0;
  const extra=gap>=3?displays.find(o=>o.weapon==='hunter'):
    pick(displays.filter(o=>o!==club&&!last.some(q=>q.i===o.i)));
  s.hunterGap=extra.weapon==='hunter'?0:gap+1;
  const [a,b]=extra.weapon==='hunter'||random()<.6?[club,extra]:[extra,club];
  const first={...a,...site(front)},second={...b,...site(rear)};
  s.night=rollShowcase(loot,penthouseLoot,previous?.night,random);
  // One coveted piece in the west each night, not a wall of free choices.
  const blade=pick(blades.filter(o=>!last.some(q=>q.i===o.i)));
  initProps(s,[first,second,{...blade,...site(bladeStands)},...fixedProps]);
  s.rivalSpot=rollRival(previous?.visitors?.arrow.spot??previous?.rivalSpot,random);
  return s;
}
export function initProps(s,layout=props) {
  return Object.assign(s, {
    props:layout,...freshLoadout(), broken:new Set(), breached:new Set(), foundBreaks:new Set(),
    combat:newCombat(), alarm:false, alarmTriggered:false, swing:0, playerSwing:null, propFx:null, doorImpact:null, fixtureHits:new Map(), recoveredCaches:new Set(), fixtureCooldown:0, demolition:new Map(), demolitionSeen:new Set(), demolitionRevision:0, scrap:0
  });
}

function pickupAction(s,o){
  const dropped=destroyed(s,o.shell),swap=s.slots?.[slotFor(o.weapon)];
  const source=dropped||swap?'':o.mount==='armor'?'鎧から':o.mount==='plaque'?'壁から':'';
  const verb=swap?'に持ち替える':source?'を取る':'を拾う';
  return {id:'pickup',o,i:o.i,name:source+o.name+verb,...(dropped?{dropped:true}:{})};
}
export function nearbyPickups(s,forTap=false) {
  const {p}=s;
  if(s.phase!=='play'||p.upper||p.hidden||p.transition||s.doorImpact||!inHouse(p.x,p.z,s)) return [];
  return s.props.concat(mountedGear).filter(o=>o.kind==='weapon'&&!s.taken.has(o.i)&&!s.broken.has(o.i)&&len(p,o)<(forTap?2.95:2.25)&&visible(p,o,s))
    .map(o=>pickupAction(s,o));
}

export function propContext(s,pickupOnly=false,attack=false) {
  const {p,weapon} = s;
  if (s.phase !== 'play' || p.hidden || s.doorImpact || p.transition) return null;
  // A ranged action never falls through to a melee strike or a pickup.
  if(weapon?.id==='hunter'&&!pickupOnly){
    const {target}=pulseContext(s);
    return target;
  }
  const {reach,arc}=motionFor(weapon?.id);
  const facing = o => face(p.yaw,o.x-p.x,o.z-p.z) / Math.max(.001,len(p,o));
  const home=inHouse(p.x,p.z,s);
  if (!home&&!p.upper&&!exitsSealed(s)) {
    if (pickupOnly) return null;
    for (const i of [WINDOW,DOOR]) {
      const o = routes[i].a;
      // Aim at the pane, not at the point on the ground beneath the player.
      const surface=i===WINDOW?{x:o.x,z:12*T+.10}:o;
      if (!s.breached.has(i) && len(p,o)<2.2 && visible(p,o,s) && (!attack||insideStrike(p,surface,i===WINDOW?3.46:2.20,65,.14))) {
        return {id:'breach',i,o,inward:true,name:i===DOOR?'玄関を壊す・音に注意':'窓を割って入る'};
      }
    }
  }
  const helper=attack&&!pickupOnly&&(home||p.upper)?staffSwing(s):null;
  if (!pickupOnly&&(home||p.upper)) {
    const duel = combatContext(s,attack);
    if (duel&&(!helper||s.combat.engaged||len(p,duel.o)<=len(p,helper.o))) return duel;
  }
  if (!pickupOnly&&home&&!p.upper) {
    const o=routes[WINDOW].b;
    if(attack&&!exitsSealed(s)&&!s.breached.has(WINDOW)&&len(p,o)<2.2&&visible(p,o,s)&&
      insideStrike(p,{x:o.x,z:11*T-.11},3.46,65,.14)){
      return {id:'breach',i:WINDOW,o,inward:false,name:'窓を割って庭へ'};
    }
  }
  let best = null, score = Infinity;
  if(!pickupOnly){
    const onFloor=home||p.upper?fixtures:outdoorFurniture;
    for(const o of onFloor){
      if(!!o.upper!==!!p.upper||smashed(s,o))continue;
      const d=len(p,o),f=facing(o);
      if((attack?!insideStrike(p,o,reach,arc,.26):(d>=2.48||f<.57))||!onFixtureFace(p,o)||!p.upper&&!visible(p,o,s))continue;
      const rank=d-1.22*f-.27;
      if(rank>=score)continue;
      score=rank;
      const needClub=!canDuel(weapon?.id);
      best={id:'fixture',name:o.name+(needClub?'（クラブか刀剣が必要）':'を壊す'),o,i:o.id,needClub};
    }
  }
  if(!home||p.upper)return mergeDemolition();
  for (const o of attack?s.props:s.props.concat(mountedGear)) {
    if ((attack&&o.kind==='weapon') || (pickupOnly && o.kind!=='weapon') || s.taken.has(o.i) || s.broken.has(o.i)) continue;
    const d = len(p,o);
    if ((attack?!insideStrike(p,o,reach,arc,.20):d>=2.25) || !visible(p,o,s)) continue;
    const pick = o.kind==='weapon', f = facing(o);
    if (!attack && d>.8 && f<-.08) continue;
    const rank = d - .62*f;
    if (rank>=score) continue;
    score = rank;
    best = pick?pickupAction(s,o):{id:'break',o,i:o.i,name:o.name+'を壊す'};
  }
  return mergeDemolition();
  function mergeDemolition(){
  if(attack&&!pickupOnly&&(home||p.upper)){
    if(!p.upper&&canDuel(weapon?.id))for(const h of hides){
     const a=closetAxes(h);
     if(s.shatteredHides.has(h.i)||!insideStrike(p,a,reach,arc,.14)||!visible(p,a,s))continue;
     const d=len(p,a)-.40;
     if(!best?.o||d<len(p,best.o))best={id:'storageBreak',i:h.i,o:h,name:h.name};
    }
    const hit=castDemolition(s,p,canDuel(weapon?.id)?Math.min(3.12,reach):1.55,p.upper?gallerySight:visible);
    if(hit){
      const o=hit.o,prior=best?.o,closer=prior&&len(p,prior)<hit.dist+.30;
      if(!closer){
        const facePoint=hit.q;
        best={id:'demolish',i:o.id,o,facePoint,name:o.name,needClub:o.hits>1&&!canDuel(weapon?.id)};
      }
    }
  }
    if(helper){
      if(!best)return helper;
      // A crate, vase or door in the same line wins; a chair far to the
      // side of the selected actor shouldn't steal a centered contact.
      const q=helper.o,a=best.facePoint??(best.id==='storageBreak'?closetAxes(best.o):best.o);
      const dx=q.x-p.x,dz=q.z-p.z,d=Math.max(.01,len(p,q));
      const side=Math.abs(dx*(a.z-p.z)-dz*(a.x-p.x))/d;
      if(len(p,a)>d+.02||side>.48&&facing(q)>facing(a))return helper;
    }
    return best;
  }
}

// A disturbance is a place to search, not the player's current position.
// A chase or a knockout always takes precedence over a new sound.
function investigate(s,o) {
  const {n} = s;
  if(n.transition||!!o.upper!==!!n.upper)return false;
  if (n.state!=='patrol' && n.state!=='inspect') return false;
  Object.assign(n, {state:'inspect',target:{x:o.x,z:o.z},clock:10,hold:0,inspect:null,clue:true});
  s.sound.push('warn');
  return true;
}
function alertDoor(s) {
  if (!s.alarm || s.alarmTriggered || s.n.state==='away'||s.n.upper||s.n.transition) return;
  if (s.n.state==='chase' || investigate(s,routes[DOOR].b)) {
    s.alarmTriggered = true;
    tell(s,'「玄関が壊れとる！」 ガルおじが警戒している。',3.4);
  }
}
function crackEntry(s,i){
  s.breached.add(i);
  if(i===DOOR){
    s.alarm=true;s.sound.push('doorCrack');alertDoor(s);
    return s.alarmTriggered;
  }
  s.sound.push('glassBreak');
  const point=routes[i].b,heard=len(s.n,point)<17&&investigate(s,point);
  if(heard)s.foundBreaks.add('route'+i);
  return heard;
}
function smash(s,o,kind,clue) {
  effect(s,o,kind);
  s.sound.push(breakCue(kind));
  if (kind!=='door' && len(s.n,o)<17 && investigate(s,o)) {
    s.foundBreaks.add(clue);
    return ' 物音に気づかれた！';
  }
  return '';
}

export function propAct(s,c=propContext(s),attack=false,forTap=false) {
  // Reject stale prompts after a pickup, moving out of reach, or entering a closet.
  const now = c?.id==='pickup' ? nearbyPickups(s,forTap).find(a=>a.i===c.i) : propContext(s,false,attack);
  if (!c || !now || c.id!==now.id || c.i!==now.i) return false;
  const {id,i,o} = now;
  if(now.gear==='hunter'){
    if(c.gear!==now.gear||c.surprise!==now.surprise||c.o!==now.o)return false;
    return launchPulse(s);
  }
  if (id==='breach') {
    if(c.inward!==now.inward)return false;
    const p=s.p,x=routes[i].a.x,z=now.inward?12*T+.18:11*T-.11;
    const faceYaw=Math.atan2(x-p.x,p.z-z);
    s.doorImpact={age:0,cracked:false,yaw0:p.yaw,pitch0:p.pitch,faceYaw,route:i,inward:now.inward,
      strikeAt:i===DOOR?.13:.19,duration:i===DOOR?.62:.67,material:i===DOOR?'wood':'glass',heard:false};
    s.swing=1;
    return true;
  }
  if (id==='pickup') {
    if(c.o&&c.o!==o||!!c.dropped!==!!now.dropped)return false;
    return equip(s,o)!==false;
  }
  if(id==='bonk'){
    if(c.gear!==now.gear || c.surprise!==now.surprise) return false;
    return combatAct(s,now);
  }
  if(id==='staffHit'){
    if(!attack||c.o!==o||c.gear!==now.gear||s.weapon?.uses===0)return false;
    if(!hitStaff(s,o))return false;
    if(s.weapon?.uses!=null)spendActiveEquipment(s);
    return true;
  }
  return breakObject(s,now,false);
}
function breakObject(s,now,ranged){
  const {id,i,o}=now;
  if(id==='storageBreak'){
    if(s.shatteredHides.has(i)||s.fixtureCooldown>0)return false;
    s.shatteredHides.add(i);s.n.checked.add(i);s.fixtureCooldown=.28;
    smash(s,o,'cabinet','hide'+i);
    return true;
  }
  if(id==='demolish'){
    if(now.needClub||!ranged&&s.fixtureCooldown>0)return false;
    if(!strikeDemolition(s,o,ranged||s.weapon?.id==='saber'?2:1))return false;
    s.fixtureCooldown=.28;
    const complete=destroyed(s,o),material=o.kind==='wall'?'wall':o.kind==='fabric'?'seat':o.kind==='green'?'planter':'cabinet';
    // Investigate the room side of the impact, not the player or the still
    // impassable middle of a half-damaged tile.
    const q=now.facePoint??o,p=s.p,d=Math.hypot(q.x-p.x,q.z-p.z)||1;
    const soundPoint={x:q.x+(p.x-q.x)*Math.min(1,.42/d),z:q.z+(p.z-q.z)*Math.min(1,.42/d),upper:o.upper};
    effect(s,{x:q.x,z:q.z,height:o.upper?3.52:0},o.kind==='wall'?'plaster':material);
    s.sound.push(breakCue(material,complete));
    if(len(s.n,soundPoint)<(o.cells.length?23:15)&&investigate(s,soundPoint)){
      s.n.lureTarget=null;if(complete)(s.demolitionSeen??=new Set()).add(o.id);
    }
    return true;
  }
  if(id==='fixture'){
    if(now.needClub){tell(s,'クラブか刀剣があれば、この'+(o.kind==='wall'?'壁':'家具')+'を壊せそうだ。',1.8);return false;}
    if(!ranged&&s.fixtureCooldown>0)return false;
    s.fixtureCooldown=.31;
    const hits=ranged||s.weapon?.id==='saber'?o.hits:(s.fixtureHits.get(i)||0)+1;
    s.fixtureHits.set(i,hits);
    const done=smashed(s,o),kind=o.kind==='wall'?'plaster':o.decor?o.kind:'cabinet';
    effect(s,{x:o.modelX??o.x,z:o.modelZ??o.z,height:o.heightOffset??o.height??0},kind);
    s.sound.push(breakCue(o.kind,done));
    const heard=!o.upper&&!o.outdoor&&len(s.n,o)<(o.kind==='wall'?16:12)&&investigate(s,o);
    if(heard&&done)s.foundBreaks.add(i);
    tell(s,(done?(o.value?'隠し財産を見つけた！ 近づいて回収しよう。':o.name+'を壊した。'+(o.decor?'':'中は空だ。')):o.kind==='wall'?'壁に亀裂が広がった。もう一撃！':o.name+'がきしんだ。もう一撃！')+(heard?' 物音に気づかれた！':''),2.1);
    return true;
  }
  if (id==='break') {
    s.broken.add(i);
    const sound = smash(s,o,o.kind,i);
    if (o.bonus) {
      s.money += o.bonus;
      s.scrap += o.bonus;
      s.newLoot = 1;
      s.sound.push('treasure');
    }
    tell(s,o.name+'を壊した！'+(o.bonus?' ＋'+fmt(o.bonus):' 空っぽだ。')+sound);
    return true;
  }
  return false;
}
function pulseContext(s){
  const actor=combatContext(s,true);
  const trace=tracePulse(s,s.props,actor);
  const target=trace.kind==='actor'?actor:trace.kind==='air'||trace.kind==='solid'?null:
    {id:'pulse',i:trace.index,o:trace.object,gear:'hunter',kind:trace.kind};
  return {target,trace};
}
function launchPulse(s){
  if(s.playerSwing||s.combat.cooldown>1e-6)return false;
  const {target,trace}=pulseContext(s),priorFx=s.propFx;
  // The final charge may switch back to near immediately. Resolve only the
  // preselected target, with no second callback at the animation's peak.
  if(!fireHunter(s,target))return false;
  s.playerSwing={...motionFor('hunter'),id:'hunter',weapon:'hunter',age:0,done:true,
    upper:s.p.upper,lastRoute:s.lastRoute,trace};
  const i=trace.index,o=trace.object;
  if(trace.kind==='actor'){
    trace.reflected=s.propFx?.kind==='bounce';
  }else if(trace.kind==='staff'){
    hitStaff(s,o);
  }else if(trace.kind==='entry'){
    crackEntry(s,i);
    tell(s,i===WINDOW?'窓が割れた！':'玄関を破壊！ ガルおじに警戒される。',1.65);
  }else if(trace.kind==='storage'){
    s.shatteredHides.add(i);s.n.checked.add(i);
    smash(s,o,'cabinet','hide'+i);tell(s,o.name+'が壊れた。ここには隠れられない。',1.75);
  }else if(trace.kind==='prop'||trace.kind==='fixture'||trace.kind==='demolish'){
    breakObject(s,{id:trace.kind==='prop'?'break':trace.kind,i,o,facePoint:{x:trace.x,z:trace.z}},true);
  }
  // Keep the contact event for the HUD, but don't layer generic particles
  // over the pulse's own surface-specific fragments.
  if(s.propFx&&s.propFx!==priorFx)s.propFx.pulse=true;
  return true;
}
// A guard is not a scenery attack or a counter. Sample on pointer-down and
// interrupt the previous swing: its delayed impact must never land afterwards.
export function pressGuard(s) {
  const c=s.combat;
  if(!canSwing(s)||!canDuel(s.weapon?.id)||c.mistimed||c.cooldown>1e-6||
     c.stage!=='windup'&&c.stage!=='parry')return false;
  const target=combatContext(s,true);
  if(!target||target.surprise||!combatAct(s,target))return false;
  s.playerSwing=null;
  return true;
}
// Both on-screen buttons can parry. Only attack takes the counter, with a
// one-input buffer during the brief pause after a successful clash.
export function pressStrike(s) {
  if(!canSwing(s))return false;
  const id=s.weapon?.id||'fist';
  if(canDuel(id)&&s.combat.mistimed)return false;
  if(id==='hunter')return launchPulse(s);
  const target=propContext(s,false,true);
  const resolvingCombat=target?.id==='bonk';
  if(resolvingCombat&&canDuel(id)&&!target.surprise){
    const c=s.combat;
    if(c.stage==='bind')return false;
    if(c.stage==='windup'&&challenge(s))return true;
    if(c.stage==='windup'||c.stage==='parry')return pressGuard(s);
    if(c.stage==='opening'&&c.cooldown>1e-6){
      if(c.counterQueued)return false;
      c.counterQueued=true;
      return true;
    }
    if(c.stage==='recover'||c.stage==='special')return false;
  }
  if(s.playerSwing)return false;
  s.playerSwing={...motionFor(id),id,weapon:id,age:0,done:resolvingCombat,free:!resolvingCombat,upper:s.p.upper,lastRoute:s.lastRoute};
  const connected=resolvingCombat&&propAct(s,target,true);
  if(isBlade(id)){
    // The energy blade is audible even on a miss. Track a frozen point on
    // that floor, not the player after they move. Chases and KOs take priority.
    s.sound.push(id+'Swing');
    if(id==='saber'&&!connected&&(s.p.upper||inHouse(s.p.x,s.p.z,s))&&len(s.n,s.p)<24&&investigate(s,s.p)){
      s.n.lureTarget=null;
      s.n.target.ring=true;
      s.n.target.upper=!!s.p.upper;
      s.n.clock=14;
      tell(s,'光刃の音が響いた。ガルおじが調べに来る！',2);
    }
  }else if(!connected)s.sound.push('swing');
  return true;
}
export function tickProps(s,dt) {
  if (s.phase!=='play') {s.combat.counterQueued=false;return;}
  s.fixtureCooldown=Math.max(0,(s.fixtureCooldown||0)-dt);
  s.swing = Math.max(0,s.swing-3.5*dt);
  if (s.propFx && (s.propFx.t-=dt*1.55)<=0) s.propFx = null;
  // Never transport through a closed shutter, even on a resumed gesture.
  if(s.doorImpact&&exitsSealed(s))s.doorImpact=null;
  const door=s.doorImpact;
  if(door){
    const i=door.route??DOOR;
    door.age+=dt;
    if(door.age>=(door.strikeAt??.13)&&!door.cracked){
      door.cracked=true;door.heard=crackEntry(s,i);
    }
    if(door.age>=(door.duration??.62)){
      s.doorImpact=null;
      const inward=door.inward!==false;
      const crossed=act(s,{id:'route',i,inward});
      const note=i===DOOR?(s.alarmTriggered?'玄関を破壊！ ガルおじが警戒している。':'玄関を破壊！ 大きな音が響いた。'):
        (inward?'窓を割って侵入！':'窓を割って庭へ！')+(door.heard?' 物音に気づかれた！':'');
      if(crossed)tell(s,note,3);
    }
  }
  const swing=s.playerSwing;
  if(swing){
    swing.age+=dt;
    if(!swing.done&&swing.age>=swing.impact){
      swing.done=true;
      if(canSwing(s)&&swing.upper===s.p.upper&&swing.lastRoute===s.lastRoute&&swing.weapon===(s.weapon?.id||'fist')){
        const target=propContext(s,false,true);
        if(target&&target.id!=='bonk')propAct(s,target,true);
      }
    }
    if(swing.age>=swing.duration)s.playerSwing=null;
  }
  if(s.phase!=='play')return;
  tickCombat(s,dt);
  const c=s.combat;
  if(c.counterQueued){
    // Losing the target, leaving play or swapping equipment cancels, never
    // redirects the pending counter to another actor or piece of furniture.
    if(c.stage!=='opening'||!canDuel(s.weapon?.id)||!canSwing(s)||!combatContext(s,true)){
      c.counterQueued=false;
    }else if(c.cooldown<=1e-6){
      c.counterQueued=false;
      pressStrike(s);
    }
  }
  if (s.phase!=='play') return;
  alertDoor(s);
  const n = s.n;
  if(n.state==='patrol'&&!n.transition&&s.demolitionRevision){
    for(const [id] of s.demolition){
      const o=demolitionById(id);
      if(o.upper!==!!n.upper||!destroyed(s,o)||s.demolitionSeen?.has(id)||len(n,o)>4.2)continue;
      const canSee=n.upper?gallerySight(n,o):visible(n,o,s);
      if(!canSee||!investigate(s,o))continue;
      (s.demolitionSeen??=new Set()).add(id);
      tell(s,'「なんやこの穴！」 ガルおじが破壊跡に気づいた。',2.2);return;
    }
  }
  if (n.state!=='patrol'||n.upper||n.transition) return;
  // Silent while away, but the evidence remains when the owner walks by.
  const discover = (id,o) => {
    if (s.foundBreaks.has(id) || len(n,o)>=4.4 || !visible(n,o,s)) return false;
    s.foundBreaks.add(id);
    investigate(s,o);
    tell(s,'「なんやこれ！」 ガルおじが破片に気づいた。',2.6);
    return true;
  };
  if (s.breached.has(WINDOW) && discover('route'+WINDOW,routes[WINDOW].b)) return;
  for (const i of s.broken) {
    const o=s.props.find(item=>item.i===i);
    if(o&&discover(i,o))return;
  }
  for (const [id,hits] of s.fixtureHits) {const o=fixtureById.get(id);if(o&&!o.upper&&!o.outdoor&&hits>=o.hits&&discover(id,o))return;}
}
