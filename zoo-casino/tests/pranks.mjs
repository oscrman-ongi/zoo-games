// Pranks: each reaction, the chain into a riot, and what it costs afterwards.
import assert from 'node:assert/strict';
import {Game,PRANK} from '../dist/engine.mjs';
import {seeded,makeRace,stepRace,pelt,makeCard} from '../dist/race-rules.mjs';
import {clamp} from '../dist/rules.mjs';
const fresh=(seed=3,scene='hall')=>{const g=new Game(seeded(seed));g.s.glasses=50;if(scene!=='hall')g.move(scene);g.flush();return g};
const hit=(g,id,thing='glass')=>{assert.equal(g.prank(id,thing,.8),true);return g.flush().find(e=>e.type==='ruckus')};
{const g=fresh();hit(g,'ondas');assert(g.distracted&&g.gaze===0);hit(g,'ondas');assert.equal(g.s.end,null);hit(g,'ondas');assert.equal(g.s.end,6)}
{const g=fresh();let all=0;for(let i=0;i<12;i++){g.s.anger=0;g.s.stirred=-99;const e=hit(g,'arrow');if(e.play)all+=e.gain,g.prankPlay('pick',1,e.gain)}assert.equal(all,PRANK.purse);assert.equal(g.s.chips,1000+PRANK.purse)}
{const g=fresh(),e=hit(g,'garu'),c=g.s.chips;assert.equal(e.play,'dodge');assert.equal(g.s.anger,0);g.prankPlay('dodge',1,e.gain);assert.equal(g.s.chips,c+PRANK.dodge);assert.equal(g.s.anger,1);const f=hit(g,'garu');g.prankPlay('dodge',0,f.gain);assert.equal(g.s.chips,c+PRANK.dodge-PRANK.fine)}
{const g=fresh();hit(g,'kumo');assert(['rain','mud'].includes(g.s.storm));assert.equal(makeCard(seeded(1),g.s.storm).course,g.s.storm);hit(g,'ina');assert(g.lectured&&g.gaze<2&&!g.warning)}
{const g=fresh(),bag=Object.keys(g.s.bag).length;const e=hit(g,'nu');assert(e.item&&g.s.bag[e.item]);assert.equal(Object.keys(g.s.bag).length,bag+1);assert.equal(hit(g,'nu').item,null)}
{const g=fresh();hit(g,'suzuki');assert.equal(g.s.drinks,1);g.s.anger=2;hit(g,'pero');assert.equal(g.s.anger<=2,true);assert.equal(g.s.chaos,0)}
// Yoshio counts twice; the fourth step starts a riot that pays and then costs.
{const g=fresh(8);hit(g,'yoshio');hit(g,'suzuki');const e=hit(g,'kumo');assert(e.riot&&g.rioting&&g.gaze===0);g.move('bj');g.choose(100);const c=g.s.chips;g.prepare('bj',100);g.settle(200,'x');assert.equal(g.s.chips,c+100+50);
 g.prepare('bj',100);g.s.chips+=9000;g.settle(9000,'x');assert.equal(g.s.result.riot,PRANK.cap);const a=g.s.anger;g.s.notices=[];g.s.age=g.s.riot;g.patrol(.01);assert(!g.rioting);assert.equal(g.s.anger,Math.min(5,a+1))}
// In the middle of a round: once, always seen, and the table feels it.
{const g=fresh(4,'rl');g.place('red',50);g.spin();g.flush();const t=g.s.rl.target,e=hit(g,'nu');assert(g.s.rl.target!==t&&g.s.rl.originalTarget===t&&e.table);assert.equal(g.prank('nu','glass',.8),false);assert.equal(g.s.anger,0);while(g.s.round)g.tick(.2);assert.equal(g.s.anger,1)}
{const g=fresh(4,'sl');g.pull();hit(g,'nu');assert(g.s.sl.hot);for(let i=0;i<3;i++)g.stop(i);assert.equal(g.s.anger,1)}
{let n=0;for(let i=0;i<40;i++){const g=fresh(i,'bj');g.deal();if(g.s.phase!=='play')continue;const e=hit(g,'garu');assert(g.s.bj.peek&&e.table);g.prankPlay('dodge',1,100);g.stand();assert(!g.s.round);assert.equal(g.s.anger,1);n++}assert(n>20)}
{const g=fresh(4,'sl');g.s.anger=4;g.pull();hit(g,'yoshio');assert.equal(g.s.end,null);for(let i=0;i<3;i++)g.stop(i);assert.equal(g.s.end,5)}
for(let k=0;k<300;k++){const R=makeRace(seeded(k),['fine','rain','wind','mud'][k%4]);R.picks=['arrow'];let n=0;while(!R.over&&n++<900){stepRace(R);if(n===100)pelt(R,['ondas','arrow','garu','kumo','nu','ina'][k%6])}assert(R.over&&new Set(R.order).size===5);assert.equal(pelt(R,'nu'),false)}
console.log('Pranks: nine tempers, riot pay, throws in play and at the races OK');
