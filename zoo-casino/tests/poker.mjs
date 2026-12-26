// Five-card draw: ranks, sensible discards, side pots, legal play, and chips that never appear from nowhere.
import assert from 'node:assert/strict';
import {seeded} from '../dist/race-rules.mjs';
import {score,category,best,handNames,openHand,act,trade,choose,discards,finish,think,live,pot,owed,canRaise,raiseTo,draw3,dealerFor,folk,hopes,chance,POKER} from '../dist/poker-rules.mjs';
const S={s:0,h:1,d:2,c:3},c=t=>t.split(' ').map(x=>{const r=x.slice(0,-1),n='A23456789TJQK'.indexOf(r);return S[x.at(-1)]*13+n}),cat=t=>category(score(c(t)));
[['As Kd 9h 7c 2s 4d Jh',0],['As Ad 9h 7c 2s 4d Jh',1],['As Ad 9h 9c 2s 4d 4h',2],['As Ad Ah 9c 2s 4d 7h',3],['As 2d 3h 4c 5s Kd Kh',4],['Ts Jd Qh Kc As 2d 2h',4],['2h 9h Jh Kh 3h Ks Kd',5],['As Ad Ah 9c 9s 9d 2h',6],['9s 9d 9h 9c As Ad Ah',7],['5h 6h 7h 8h 9h As Ad',8],['Th Jh Qh Kh Ah 9h 8h',9],['Ah 2h 3h 4h 5h Kd Kc',8]].forEach(([t,n])=>{assert.equal(cat(t),n,t);const b=best(c(t));assert.equal(b.cards.length,5);assert.equal(b.cat,n);assert.equal(b.name,handNames[n]);assert.equal(b.score,score(c(t)))});
assert(score(c('As Ad Kh 7c 2s'))>score(c('Ah Ac Qh Jc 9s')));assert(score(c('2d 3h 4c 5s 6d'))>score(c('As 2d 3h 4c 5s')));assert.equal(score(c('As Kd Qh Jc 9s 3d 2d')),score(c('Ah Kc Qs Jd 9h 4c 3c')));
assert.deepEqual(best(c('As 2d 3h 4c 5s Kd Kh')).cards.map(x=>x%13),[0,1,2,3,4]);assert.match(hopes(c('2h 9h Jh Kh 3s')),/フラッシュ/);assert.match(hopes(c('5h 6s 7h 8c Ks')),/ストレート/);assert.equal(hopes(c('As Ad Kh 7c 2s')),'');
for(const [t,n] of [['As Ad Kh 7c 2s',3],['As Ad Ah 7c 2s',2],['As Ad 7h 7c 2s',1],['As Ad Ah Ac 2s',1],['As Ad Ah 2c 2s',0],['2h 9h Jh Kh 3s',1],['5h 6s 7h 8c Ks',1],['5h 6s 7h 8c 9s',0],['2h 9h Jh Kh 3h',0],['As Kd 9h 7c 2s',3]])assert.equal(discards(c(t)).length,n,t);
const e=chance(c('As Ad Kh 7c 2s'),[null],false,seeded(1),4000),strong=chance(c('9s 9d 9h 7c 2s'),[0],true,seeded(2),2000),weak=chance(c('9s 9d 9h 7c 2s'),[3],true,seeded(2),2000);assert(e>.7&&e<.9,'aces '+e);assert(weak>strong+.2,'a rival who takes none is stronger '+[weak,strong]);
// Side pots: the short stack wins only what it could match.
{const h=openHand([{id:'you',stack:1000},{id:'ina',stack:100},{id:'garu',stack:500}],{sb:10,bb:20,cap:1000},0,seeded(3));Object.assign(h.seats[0],{paid:500,stack:500,cards:c('2s 7d 3h 8c Js')});Object.assign(h.seats[1],{paid:100,stack:0,cards:c('As Ad 4h 8d Jh')});Object.assign(h.seats[2],{paid:400,stack:0,cards:c('Ks Kd 5h 9c Jc')});h.street=1;h.phase='show';const f=finish(h);assert.deepEqual(f.back,[100,0,0]);assert.deepEqual(f.winners,[1]);assert.equal(f.pays[1],285);assert.equal(f.pays[2],570);assert.equal(f.pays[0],100);assert.equal(f.rake,45)}
const rand=seeded(77);let shows=0;for(let n=0;n<1500;n++){
 const ids=draw3({},100,rand),count=2+n%3,h=openHand(['you',...ids].slice(0,count).map(id=>({id,stack:30+Math.floor(rand()*1800)})),n%2?POKER.floor:POKER.vip,n%count,rand),start=h.seats.map(s=>s.stack+s.paid);let steps=0;
 assert.equal(new Set(ids).size,3);assert(!ids.includes(dealerFor(ids)));
 while(h.phase!=='won'&&h.phase!=='show'){assert(steps++<80);if(h.phase==='draw'){const s=h.seats[h.turn],before=[...s.cards],at=h.turn?choose(h):[0,1,2,3,4].filter(()=>rand()<.4);assert.deepEqual(trade(h,at),at);assert.equal(s.took,at.length);assert(before.every((x,i)=>at.includes(i)?x!==s.cards[i]:x===s.cards[i]));continue}const s=h.seats[h.turn];assert(!s.out&&s.stack>0);
  if(!h.turn){const r=rand();if(r<.15)assert(act(h,'fold'));else if(r<.4&&canRaise(h,s)){const to=raiseTo(h,s,[.5,1,Infinity][n%3]);assert(to>h.cur,'raise');assert(act(h,'raise',to))}else assert(act(h,'call'))}
  else{const d=think(h);assert(act(h,d.type,d.to),JSON.stringify(d))}
  assert(h.seats.every(s=>s.stack>=0&&s.paid<=(n%2?1000:5000)))}
 assert.equal(new Set(h.seats.flatMap(s=>s.cards).concat(h.deck)).size,h.seats.length*5+h.deck.length);const f=finish(h);shows+=f.shown;assert.equal(f.pays.reduce((a,b)=>a+b,0)+f.rake,h.seats.reduce((t,s)=>t+s.paid,0));assert(h.seats.every((s,i)=>s.stack+s.paid===start[i]))}
assert(shows>300);assert(folk.length===9);console.log('poker rules OK, showdowns '+shows);
