import {canDuel} from './blades.mjs';
import {syncEquipment} from './combat.mjs';
import {selectSlot} from './loadout.mjs';
import {canSwing} from './player-swing.mjs';
import {pressStrike} from './props.mjs';

// Attack is the only input. The held model is a consequence of an accepted
// action, never a mode the player needs to set up with a separate tap.
export function pressSlot(s,slot) {
  if(!canSwing(s)||slot!=='near'&&slot!=='far'||slot==='far'&&!s.slots.far)return false;
  const c=s.combat,prior=s.activeSlot;
  // Keep the existing one-press parry/counter buffer. In particular the last
  // ranged charge returns to 'near' before its recovery has actually ended.
  const counter=slot===prior&&slot==='near'&&canDuel(s.weapon?.id)&&c.stage==='opening';
  if(c.cooldown>1e-6&&!counter)return false;
  if(slot===prior)return pressStrike(s);
  // selectSlot cancels pending contacts, so never call it during a swing.
  if(s.playerSwing||c.counterQueued)return false;
  const previous={...c};
  if(!selectSlot(s,slot))return false;
  syncEquipment(s);
  if(pressStrike(s))return true;
  // A committed special, for example, can still deny a close-range input.
  selectSlot(s,prior);
  Object.assign(c,previous);
  return false;
}
