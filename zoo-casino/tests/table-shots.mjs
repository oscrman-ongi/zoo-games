import assert from 'node:assert/strict';
import '../dist/three.js';
globalThis.window=globalThis;globalThis.self=globalThis;await import('../dist/cast-data.js');
import {tableShot,makeCards,makeWheel} from '../dist/table-shots.mjs';
import {R,order,total} from '../dist/rules.mjs';
import {Game} from '../dist/engine.mjs';
const wheel=makeWheel(),cards=makeCards();
const size=[[320,568],[390,844],[1280,720]];
for(const target of order){
 const s={scene:'rl',phase:'result',rl:{start:7,target,bets:[{k:'red',amount:20}]},result:{net:20}};
 const raw=JSON.stringify(s),d=tableShot(s);
 for(const [w,h] of size){
  for(const t of [0,1.2,4.7,5,5.55,6.2,7.1]){
   const p=wheel.pose(t,d,w,h);
   assert(p.toArray().every(Number.isFinite));assert(Math.abs(p.x)<1&&Math.abs(p.y)<1,[target,w,h,t,p.x,p.y].join(' '));
   if(t>=R.spinDuration){
    const obj=wheel.orb.parent.parent.children.find(o=>o.position.y===.118);
    const theta=order.indexOf(target)*2*Math.PI/37;
    assert(Math.abs(Math.cos(theta-obj.rotation.y)-1)<1e-7)
   }
  }
 }
 assert.equal(JSON.stringify(s),raw);
}
const demo=tableShot({scene:'bj'},true);assert.equal(total(demo.hand.hands[0].cards),21);
for(const d of [demo,tableShot({scene:'bj',bj:{dealer:[3,2,4,7],hands:[{cards:[9,3,4],name:'勝ち'},{cards:[9,8,6],name:'バースト'}]},result:{net:0}})]){
 for(const [w,h] of size)for(let t=0;t<d.until;t+=.123){
  cards.pose(t,d,w,h);cards.scene.updateMatrixWorld(true);cards.scene.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite)))
 }
}
for(const id of ['bj','rl']){
 const g=new Game(()=>.5);g.move(id);
 if(id==='rl'){g.place('red');g.spin();g.tick(6.21)}else{g.deal();g.insure(false);g.stand()}
 assert.equal(g.s.phase,'result');
 const raw=JSON.stringify(g.s);
 for(const demo of [false,true,false])tableShot(g.s,demo);
 assert.equal(JSON.stringify(g.s),raw);
}
console.log('37 pockets, 3 aspect ratios, split hands, replay, previews OK')

// Resolve hands through the game engine. The film must never roll new cards,
// change the balance on replay, or infer a win from the score alone.
const cases=[
 {p:[8,9],dealer:[7,1,9],action:['stand'],title:'DEALER WINS',net:-100},
 {p:[8,9],dealer:[7,9],action:['stand'],title:'YOU WIN',net:100},
 {p:[6,9],dealer:[9,6],action:['stand'],title:'PUSH',net:0},
 {p:[0,12],dealer:[9,8],action:[],title:'BLACKJACK',net:150},
 {p:[0,12],dealer:[0,9],action:['insure'],title:'PUSH',net:0},
 {p:[9,7],dealer:[9,7],more:[7],action:['hit'],title:'BUST',net:-100},
 {p:[4,5],dealer:[9,8],more:[9],action:['double'],title:'YOU WIN',net:200},
 {p:[7,7],dealer:[9,7],more:[11,8],action:['split','stand','stand'],title:'SPLIT',net:-100},
 {p:[9,3],dealer:[9,5,12],action:['stand'],title:'YOU WIN',net:100}
];
for(const {p,dealer,more=[],action,title,net} of cases){
 const g=new Game(()=>.48);g.move('bj');
 const before=g.s.chips;
 g.s.shoe.push(...[p[0],10,9,dealer[0],p[1],8,9,dealer[1],...more,...dealer.slice(2)].reverse());
 g.deal();for(const key of action)g[key](false);
 assert.equal(g.s.phase,'result');
 assert.equal(g.s.chips,before+net,title);
 const raw=JSON.stringify(g.s);
 for(let i=0;i<2;i++){
  const shot=tableShot(g.s);
  assert.equal(shot.title,title);assert.deepEqual(shot.hand.dealer,dealer);
  assert.equal(shot.result.net,net);
  assert.equal(shot.result.gross-shot.result.paid,net);
  assert.equal(tableShot(g.s,true).demo,true);
 }
 assert.equal(JSON.stringify(g.s),raw);
}
for(const withRemote of [false,true]){
 const g=new Game(()=>.48);g.move('rl');g.place('17',50);
 const setup=JSON.stringify(g.s);
 assert.equal(tableShot(g.s,true).live,false);assert.equal(JSON.stringify(g.s),setup);
 g.spin();g.tick(1.25);
 if(withRemote){
  g.s.distract=99;g.s.bag.remote=1;
  const original=g.s.rl.target;
  assert(g.use('remote',1));assert.equal(g.s.rl.originalTarget,original);
  assert.equal(g.s.rl.target,17);
 }
 const shot=tableShot(g.s);
 assert(shot.live);
 g.tick(R.spinDuration-shot.from+.001);
 assert.equal(g.s.rounds,1);
 assert.equal(g.s.chips,withRemote?2750:950);
 assert.equal(g.finishWheel(),false);
 const settled=JSON.stringify(g.s);
 const replay=tableShot(g.s);
 assert(!replay.live);assert.equal(shot.rl.target,replay.rl.target);
 for(const t of [0,1,2,6.2,8])wheel.pose(t,replay,320,490);
 assert.equal(JSON.stringify(g.s),settled);
}
console.log('9 blackjack outcomes, normal and redirected spin skips verified');
