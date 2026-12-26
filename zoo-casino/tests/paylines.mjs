import assert from 'node:assert/strict';
import {Game} from '../dist/engine.mjs';
import {drawTable} from '../dist/tables.mjs';
import {slotLines} from '../dist/rules.mjs';
const table={classList:{toggle(){}},style:{}};
globalThis.document={getElementById:()=>table};
const g=new Game(()=>.3);
g.move('sl');g.pull();g.tick(16);
for(const [stops,expected,partial] of [
 [[10,4,10],[true,false,false],1],
 [[4,8,11],[false,true,false],0],
 [[2,8,2],[true,false,true],1],
 [[3,7,10],[false,false,true],0],
 [[0,0,0],[true,true,true],0],
 [[4,8,0],[false,false,false],2],
 [[5,0,2],[false,false,false],0]
]){
 g.s.sl.stops=stops;
 Object.assign(g.s.result,slotLines(stops,30));drawTable(g);
 const lines=[...table.innerHTML.matchAll(/class="payline( paid)?"/g)];
 assert.deepEqual(lines.map(m=>!!m[1]),expected);
 assert.equal((table.innerHTML.match(/cherryPaid/g)||[]).length,partial);
}
console.log('7 slot display cases passed');
