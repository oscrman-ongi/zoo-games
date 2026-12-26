import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {gear,order,total,clock,hits,mult,R,payout,wheelMotion} from '../dist/rules.mjs';
let state=774613;
const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
let games=0,spins=0;
for(let i=0;i<60;i++){
 let g=new Game(random),s=g.s;assert.equal(s.chips,1000);assert.equal(Object.values(s.stash).filter(x=>typeof x==='string').length,12);
 for(let type of ['bj','rl','sl']){
  assert.ok(g.move(type));const before=s.chips;
  if(type==='bj'){g.deal();if(s.phase==='insurance')g.insure(false);if(g.canSplit)g.split();while(g.playing){if(total(g.hand.cards)<15)g.hit();else g.stand()}}
  if(type==='rl'){g.place('black');g.place(i%37);g.spin();g.tick(R.spinDuration+.02);const a=s.rl,m=wheelMotion(a,s.age,true);{const off=(m.turn+order.indexOf(a.target)*360/37)%360;assert.ok(Math.min(Math.abs(off),360-Math.abs(off))<1e-8)};spins++}
  if(type==='sl'){g.pull();g.tick(.41);g.stop(2);g.tick(.27);g.stop(0);g.tick(.32);g.stop(1)}
  assert.equal(s.phase,'result');assert.equal(s.chips-before,s.result.net);
  g.ready();games++;while(s.notices.length)g.respond(false)
 }
 assert.equal(s.rounds,3)
}
console.log('rounds',games,'wheel stop tests',spins,'OK');
