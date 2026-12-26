import assert from 'node:assert/strict';
import './sanity.mjs';
import {stage} from '../dist/stage.mjs';
import {shot} from '../dist/cinema.mjs';
import {slotLines} from '../dist/rules.mjs';
import fs from 'node:fs';
const main=fs.readFileSync('dist/main.mjs','utf8');
assert(!main.split('function speak(id)')[1].split('function perform(')[0].includes('world.move'));
const scene={sl:{stops:[0,0,0]},result:{stake:30,gross:0,net:-30}};
const copy=JSON.stringify(scene);
const preview=shot(scene,true);assert.equal(preview.jack,true);assert.equal(preview.gross,3600);assert.equal(JSON.stringify(scene),copy);
let projected=0;
const render=stage({project(sc,lens){sc.updateMatrixWorld(true);sc.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));assert(lens.projectionMatrix.elements.every(Number.isFinite));projected++}});
for(const stops of [[0,0,0],[11,11,11],[1,1,1],[10,4,10],[4,8,0],[0,5,1]]){
 const sl={stops},result={...slotLines(stops,30),stake:30};result.net=result.gross-30;
 const s={sl,result},raw=JSON.stringify(s);const d=shot(s);
 assert.equal(d.jack,result.grid.some(row=>row.every(x=>x==='seven')));
 assert.equal(d.gross,result.gross);
 if(d.triple)assert(result.grid[d.line].every(n=>n===result.grid[d.line][0]));
 for(let t=d.from;t<d.until;t+=.18)render(t,d,390,844);
 assert.equal(JSON.stringify(s),raw)
}
console.log('Slot scenes, previews, unchanged payout and fixed camera passed:',projected,'frames');
