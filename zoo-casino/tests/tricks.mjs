import assert from 'node:assert/strict';
import '../dist/three.js';
import {Game} from '../dist/engine.mjs';
import {gear,total,R} from '../dist/rules.mjs';
import {useTrick,incident} from '../dist/tricks.mjs';
import {tableShot} from '../dist/table-shots.mjs';
const scenarios=['ok','caught','miss'];
let checks=0;
function setup(id,outcome){
 const g=new Game(()=>.51),s=g.s;
 const scene=gear[id][1]==='all'?'sl':gear[id][1];
 g.move(scene);
 s.bag[id]=id==='pen'?3:1;
 if(outcome==='smoke')s.bag.smoke=1;
 if(scene==='bj'){s.shoe.push(...[10,9,9,9,4,8,9,7].reverse());g.deal()}
 if(scene==='rl'){g.place('red');g.place('17');if(id==='remote'){g.spin();g.tick(1.2)}}
 if(outcome==='caught'||outcome==='smoke')s.alarmUntil=200;else s.distract=200;
 g.flush();return g
}
for(const id in gear){
 if(id==='smoke')continue;
 for(const mode of [...scenarios,...(gear[id][2]===3?['smoke']:[])]){
  const g=setup(id,mode),s=g.s;
  const control=new Game(()=>.51,structuredClone(s));
  const skill=mode==='miss'?0:.98, data={index:1,key:'red'};
  const expected=control.use(id,skill,data),fx=useTrick(g,id,skill,data);
  assert.deepEqual(s,control.s);assert.deepEqual(g.flush(),control.flush());
  if(mode==='caught'||mode==='smoke'){
   assert.equal(fx,null);
   const reaction=incident(s.notices[0]);
   assert.equal(reaction.id,id);assert.equal(reaction.mode,'caught');
   assert.equal(reaction.smoke,mode==='smoke');assert.equal(s.bag.smoke,undefined);
   if(id==='mirror')assert.equal(reaction.card,null);
  }else{
   assert.equal(fx.mode,mode);assert.equal(fx.id,id);
   assert.equal(expected,mode==='ok');
   if(mode==='miss'){assert.equal(fx.card,undefined);assert.equal(s.bag[id],id==='pen'?2:undefined)}
   else if(id==='swap'){
    assert.equal(fx.old,4);assert.equal(fx.card,s.bj.hands[0].cards[1]);assert.equal(total(s.bj.hands[0].cards),21);
    assert.equal(tableShot(s).result.net,100)
   }else if(id==='mirror')assert.equal(fx.card,s.bj.dealer[1]);
   else if(id==='remote'){
    assert.equal(tableShot(s).live,true);g.tick(R.spinDuration);
    assert.equal(s.rounds,1);assert.equal(tableShot(s).rl.target,s.rl.target)
   }else if(id==='pen')assert.equal(fx.card,10)
  }
  checks++
 }
}
const retry=setup('key','ok');useTrick(retry,'key',1);assert.equal(useTrick(retry,'key',1),null);assert.equal(retry.s.hot,7);
assert.equal(incident({type:'caught',key:'coat',smoke:true}).mode,'smoke');
assert.equal(incident({type:'loan'}),null);
console.log(checks+' tool results matched unchanged V6 state and events; automatic smoke, blocked reuse, card reveals and movie continuity passed');
