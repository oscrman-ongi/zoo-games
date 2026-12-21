// Each slot owns its object. s.weapon points at that same object (or at
// nothing for bare hands); no copy can diverge from the HUD's charge count.
export function freshLoadout() {
  return {slots:{near:null,far:null},activeSlot:'near',weapon:null,taken:new Set(),stowed:new Map()};
}
export const slotFor=id=>id==='hunter'?'far':'near';

function ensureSlots(s) {
  s.slots ??= {near:null,far:null};
  s.taken ??= new Set();
  s.stowed ??= new Map();
  s.activeSlot ??= 'near';
  // Accept an old single-equipped state only if no actual loadout exists.
  if(s.weapon && !s.slots.near && !s.slots.far) {
    s.activeSlot=slotFor(s.weapon.id);
    s.slots[s.activeSlot]=s.weapon;
    if(Number.isInteger(s.weapon.i))s.taken.add(s.weapon.i);
  }
}
function activate(s,slot) {
  // Never apply a pending scenery strike after swapping away and back.
  // Keep the animation lock and all combat timers, including shot cooldown.
  if(s.playerSwing && !s.playerSwing.done)s.playerSwing.done=true;
  if(s.combat)s.combat.counterQueued=false;
  s.activeSlot=slot;
  s.weapon=s.slots[slot];
}
export function selectSlot(s,slot) {
  if(slot!=='far' && slot!=='near')return false;
  ensureSlots(s);
  if(slot===s.activeSlot || (slot==='far' && !s.slots.far))return false;
  activate(s,slot);
  return true;
}

export function storeEquipment(s,item) {
  ensureSlots(s);
  const id=item?.id??item?.weapon, i=item?.i;
  if(!id || !Number.isInteger(i) || s.taken.has(i))return false;
  const slot=slotFor(id), old=s.slots[slot];
  const next=s.stowed.get(i)??{i,id,name:item.name,uses:item.uses};
  if(next.uses!=null&&next.uses<=0)return false;
  if(old && Number.isInteger(old.i)){
    // A same-slot replacement returns to its own stand without a refill.
    s.stowed.set(old.i,old);
    s.taken.delete(old.i);
  }
  s.stowed.delete(i);
  s.taken.add(i);
  s.slots[slot]=next;
  activate(s,slot);
  return true;
}

export function spendActiveEquipment(s) {
  ensureSlots(s);
  const item=s.weapon;
  if(!item || item.uses==null || item.uses<=0)return false;
  if(--item.uses===0) {
    // Spent gear stays absent from the display. No second pickup this run.
    s.slots[s.activeSlot]=null;
    activate(s,'near');
  }
  return true;
}
