// The private roulette table takes bigger bets, and every table can be reached from it.
import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {seeded} from '../dist/race-rules.mjs';
const g=new Game(seeded(2));g.s.chips=9000;g.s.vip=true;g.s.notices=[];
g.move('rl');for(const v of [500])assert(g.choose(v)&&g.place('red'));assert(!g.place('red',10));assert(!g.choose(1000));
assert(g.move('rl',true));assert.equal(g.stake,500);assert(g.choose(1000)&&!g.choose(10));assert(g.place('red')&&g.place('red')&&!g.place('red',50)&&g.place('17')&&g.place('17')&&!g.place('1',50));assert.equal(g.sum,4000);assert(g.spin());
while(g.s.round)g.tick(.2);g.s.notices=[];g.s.chips=9000;assert(g.move('bj',true)&&g.move('rl',true)&&g.move('sl')&&g.move('rl'));assert.equal(g.stake,500);
g.s.chosen.rl=10;assert(g.move('rl',true));assert.equal(g.stake,50);console.log('VIP limits and moves OK');
