import assert from 'node:assert/strict';
import '../dist/three.js';
import {Game} from '../dist/engine.mjs';
import {gear,R} from '../dist/rules.mjs';
import {swipes,stroke,tapChoice} from '../dist/easy-tools.mjs';
import {useTrick,incident} from '../dist/tricks.mjs';
import {panel} from '../dist/panels.mjs';
const taps=['pen','swap','mirror','magnet','prism','fake','remote'];
assert.deepEqual(Object.keys(gear).sort(),[...taps,...Object.keys(swipes),'smoke'].sort());
for(const [dir,x,y] of [['right',60,7],['left',-50,15],['up',12,-53]]){
 for(const width of [150,236,310,390,490]){
  assert(stroke(dir,x,y,width).ready);
  assert(!stroke(dir,-x,-y,width).ready);
  assert(!stroke(dir,x*.1,y*.1,width).ready);
  assert(!stroke(dir,-y,x,width).ready);
 }
}
let count=0;
for(const id of [...taps,...Object.keys(swipes)]){
 for(const outcome of ['clear','caught',...(gear[id][2]===3?['smoke']:[])]){
  const g=new Game(()=>.51),s=g.s;
  const game=gear[id][1]==='all'?'sl':gear[id][1];
  g.move(game);s.bag[id]=1;
  if(outcome==='smoke')s.bag.smoke=1;
  if(game==='bj'){s.shoe.push(...[10,9,9,4,8,7].reverse());g.deal()}
  if(game==='rl'){
   g.place('red');g.place('black');g.place('17');
   if(id==='remote'){assert.equal(tapChoice(g,id),null);g.spin();g.tick(1.25)}
  }
  if(outcome==='clear')s.distract=200;else s.alarmUntil=200;
  assert(!g.requirement(id),id);
  const before=JSON.stringify(s);
  assert.equal(tapChoice(g,'smoke'),null);
  if(id!=='remote'){
   const html=panel(g,'tool',id,[],0,true);
   assert(html.includes(gear[id][4]));
   assert(html.includes('demoFinger'));
   assert(!html.includes('data-a="pick:'));
   if(swipes[id])assert(html.includes('data-task="'+id+'"'));
   else assert(html.includes('data-a="apply:'));
  }
  const arg=id==='swap'?'1':id==='magnet'?'black':'go';
  const choice=tapChoice(g,id,arg);
  if(id==='swap'){assert.deepEqual(choice,{index:1});assert.equal(tapChoice(g,id,'3'),null)}
  else if(id==='magnet'){assert.deepEqual(choice,{key:'black'});assert.deepEqual(tapChoice(g,id,'red'),{key:'red'});assert.equal(tapChoice(g,id,'17'),null)}
  else if(swipes[id])assert.equal(choice,null);
  else assert.deepEqual(choice,{});
  assert.equal(JSON.stringify(s),before,'guide / invalid input cannot spend a tool');
  const cue=useTrick(g,id,.88,choice||{});
  if(outcome==='clear'){
   assert.equal(cue.mode,'ok');
   if(id==='thread')assert.equal(s.bag.thread,1);
   if(id==='magnet')assert.equal(s.buff.magnet,'black');
   if(id==='pen')assert.deepEqual(s.marks,['J']);
   if(id==='key')assert.equal(s.hot,7);
   if(id==='remote'){g.tick(R.spinDuration);assert.equal(s.rounds,1)}
  }else{
   assert.equal(cue,null);
   const n=incident(s.notices[0]);
   assert.equal(n.id,id);
   assert.equal(n.mode,'caught');
   assert.equal(n.smoke,outcome==='smoke');
   if(n.smoke){assert.equal(s.anger,3);assert.equal(s.bag.smoke,undefined)}
  }
  count++;
 }
}
console.log('Tools: 7 taps, 4 swipes, automatic smoke, '+count+' clear/caught scenarios OK');
