import assert from 'node:assert/strict';
import * as Q from '../dist/race-rules.mjs';
import {Game} from '../dist/engine.mjs';
import {R as rules} from '../dist/rules.mjs';
const rand=Q.seeded(11);
const plan=(pick,act,n=4000)=>{let paid=0;for(let i=0;i<n;i++){const C=Q.makeCard(rand),R=Q.makeRace(rand,C.course,C.form);R.picks=pick(C);while(!R.over){Q.stepRace(R);act?.(R);assert(R.t<90,'a race must end')}
 assert.deepEqual([...R.order].sort(),[...Q.runners].sort());if(Q.won(R,R.picks))paid+=Q.oddsOf(C,R.picks);paid-=R.fine}return paid/n};
const any=()=>[Q.runners[Math.floor(rand()*5)]],best=C=>[[...Q.runners].sort((a,b)=>C.form[b]-C.form[a])[0]],mine=R=>R.runners.find(r=>r.id===R.picks[0]).p;
const blind=plan(any),late=plan(any,R=>mine(R)>.74&&Q.cheer(R)),early=plan(any,R=>Q.cheer(R)),read=plan(best,R=>mine(R)>.74&&Q.cheer(R));
console.log({blind,late,early,read});
assert(blind>.65&&blind<.95);assert(early<blind);assert(late>blind+.05);assert(read>late+.1);assert(read<1.9);
for(const c in Q.courses){const {win}=Q.chances(c);for(const id of Q.runners)assert(win[id]>.03&&win[id]<.6,c+' '+id)}
{const g=new Game(Q.seeded(3)),s=g.s;assert(!g.raceBet(5000));assert(g.raceBet(100));assert.equal(s.chips,900);assert(!g.raceBet(50),'one race at a time');const r=g.raceSettle(320,0);assert.equal(r.net,220);assert.equal(s.chips,1220);assert.equal(s.phase,'ready');assert.equal(s.time,rules.minutes.race);assert(!g.playing)}
{const g=new Game(Q.seeded(4)),s=g.s;s.chips=100;g.raceBet(100);const r=g.raceSettle(0,30);assert.equal(s.chips,0);assert.equal(r.fine,0);assert.equal(s.notices[0].type,'loan')}
{const g=new Game(Q.seeded(5)),s=g.s;g.raceBet(300);g.raceVoid();assert.equal(s.chips,1000);assert(!g.playing)}
{const g=new Game(Q.seeded(6)),s=g.s;s.time=rules.night-4;g.raceBet(50);g.raceSettle(0,0);assert(s.end!==null)}
console.log('race ok');
