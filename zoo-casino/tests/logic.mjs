import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {gear,spots,order,R,times} from '../dist/rules.mjs';
const setup=name=>{const g=new Game(()=>.61);if(name!=='hall')g.move(name);g.flush();return g};
let n=0;
for(const id of Object.keys(gear)){
 if(id==='smoke')continue;
 const d=gear[id],g=setup(d[1]==='all'?'sl':d[1]),s=g.s;s.bag[id]=1;s.distract=100;
 if(d[1]==='bj'){s.shoe.push(7,3,10,4,5,9);g.deal()}
 if(d[1]==='rl'){g.place('red');g.place('5');if(id==='remote')g.spin()}
 assert.equal(g.requirement(id),'',id);
 assert.ok(g.use(id,.96,{key:'red',index:1}),id);assert.equal(!!s.bag[id],id==='thread');n++
}
for(const [id,lvl] of [['thread',0],['mirror',1],['remote',2],['screw',3],['key',3]]){
 const g=setup('bj'),s=g.s;s.bag[id]=1;
 if(id==='key')s.bag.smoke=1;
 s.patrol.idx=1;s.patrol.mode=3;g.rand=()=>.01;
 assert.equal(g.gaze,3);assert.ok(g.caughtNow(id,lvl,.6));
 assert.equal(s.notices[0].type,'caught');assert.equal(!!s.bag[id],false);
 if(lvl===0)assert.equal(g.ban('bj'),30);
 if(lvl===1)assert.equal(s.chips,700);
 if(lvl===2){assert.equal(s.chips,700);assert.equal(s.watchUntil,30)}
 if(id==='screw')assert.equal(s.end,5);
 if(id==='key'){assert.equal(s.anger,3);assert.equal(s.end,null);assert.equal(s.bag.smoke,undefined)}
 g.respond(true);n++
}
for(const [chips,end] of [[999,3],[1000,2],[4999,2],[5000,1],[10000,1],[10001,0],[0,4]]){
 const g=setup('hall');g.s.chips=chips;g.close();assert.equal(g.s.end,end);n++
}
const g=setup('sl');g.s.chips=0;g.check();g.respond(true);assert.equal(g.s.chips,500);g.close();assert.equal(g.s.end,7);n++;
const p=setup('hall');for(let j=0;j<3;j++)p.prank('ondas','chip',1);assert.equal(p.s.end,6);n++;
const f=setup('bj');f.s.patrol.idx=1;f.s.patrol.mode=1;
assert.equal(f.chance(0,.7),0);assert.equal(f.chance(1,.7),.05*.92);f.s.patrol.mode=2;assert.equal(f.chance(1,.7),.10*.92);
f.s.patrol.mode=3;assert.ok(f.chance(1,.7)>.95);f.distract();assert.equal(f.gaze,0);n++;
console.log('Verified gestures and consequences, closings, gaze:',n,'cases');
