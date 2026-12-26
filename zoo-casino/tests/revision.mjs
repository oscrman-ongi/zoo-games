import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {slotLines,order,wheelMotion,R} from '../dist/rules.mjs';
for(const privateTable of [true,false])for(const chips of [1000,5001,25000]){
 const g=new Game(()=>.22);g.s.vip=true;g.s.chips=chips;g.move('bj',privateTable);
 assert.equal(g.limit,chips);assert(!g.choose(chips+1));assert(g.choose(chips));
 g.s.shoe.push(4,2,3,4,7,5);g.deal();assert.equal(g.s.chips,0);assert.equal(g.s.round.paid,chips);
 assert.equal(g.owner,'bj');g.tick(7);assert(g.asleep);assert.equal(g.gaze,0);assert.equal(g.chance(3,.5),0);
 g.tick(g.s.patrol.next-g.s.age-.9);assert(g.warning);g.tick(1);assert(!g.asleep);assert.equal(g.gaze,3)
}
const m=new Game(()=>.8);m.move('bj');m.tick(7);assert.equal(m.gaze,1);
for(const loc of ['sl','rl']){m.move(loc);m.tick(7);assert(!m.asleep);assert.equal(m.owner,loc)}
let combos=0;
for(let i=0;i<12;i++)for(let j=0;j<12;j++)for(let k=0;k<12;k++){
 const {grid,wins,gross}=slotLines([i,j,k],30);
 assert(grid.length===3&&grid.every(r=>r.length===3));
 for(const t of [0,2])assert.equal(wins[t]>0,new Set(grid[t]).size===1);
 assert.equal(gross,wins[0]+wins[1]+wins[2]);combos++;
}
assert.deepEqual(slotLines([0,0,0],10).wins,[100,1000,100]);
for(let n=0;n<=36;n++){
 const end=wheelMotion({start:0,target:n},R.spinDuration);
 const target=end.turn+360*order.indexOf(n)/37;
 assert(Math.abs(Math.sin(target*Math.PI/360))<1e-7)
}
console.log('Dealer, sleep/wake, bankroll, 37 pockets, 3x3 outcomes verified:',combos)
