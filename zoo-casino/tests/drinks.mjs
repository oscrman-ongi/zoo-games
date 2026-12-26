import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
const at=(scene,chips=1000)=>{const g=new Game(()=>.5);g.s.vip=true;g.s.chips=chips;g.move(scene);return g};
{const g=at('bar');g.s.anger=2;assert.ok(g.sip('sake'));assert.equal(g.s.anger,1);assert.equal(g.s.chips,880);assert.equal(g.drinkPrice('sake'),180);g.s.anger=0;assert.equal(g.sip('sake'),false)}
{const g=at('bar');g.sip('coffee');const t=g.s.time;g.advance(5);g.advance(5);assert.equal(g.s.time-t,5);g.s.awake=0;g.advance(5);assert.equal(g.s.time-t,10);assert.ok(g.s.chips===940)}
const deal=(g,cards)=>{g.move('bj');g.s.shoe.push(...cards.reverse());g.choose(100);g.deal();g.stand()};
{const g=at('bar');g.sip('sour');const c=g.s.chips;deal(g,[9,9,9,9,9,9,9,6]);assert.equal(g.s.result.net,110);assert.equal(g.s.chips,c+110)}
{const g=at('bar');g.sip('milk');const c=g.s.chips;deal(g,[9,9,9,9,6,9,9,8]);assert.equal(g.s.result.net,-50);assert.equal(g.s.chips,c-50);assert.equal(g.s.milk,false)}
assert.equal(at('hall').sip('milk'),false);
console.log('drinks: calmer owner, slower clock, tenth on top, half back OK');
