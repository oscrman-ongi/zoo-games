import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../dist/three.js';
globalThis.window=globalThis;globalThis.self=globalThis;await import('../dist/cast-data.js');
import {Game} from '../dist/engine.mjs';
import {T,makeActor,group,cloud} from '../dist/sculpt.mjs';
import {buildRoom} from '../dist/decor.mjs';
import {panel} from '../dist/panels.mjs';
import {drawTable} from '../dist/tables.mjs';
import {gear} from '../dist/rules.mjs';
import {makeLive} from '../dist/live.mjs';
import {hallRaster} from '../dist/cpu.mjs';
import {createWorld} from '../dist/world.mjs';
const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.046,43);
const stage=buildRoom(scene),dynamic=group(scene),live=makeLive(dynamic,stage);
for(const id of ['garu','ondas','arrow','suzuki','nu']){const a=makeActor(id);assert.equal(a.root.name,id);dynamic.add(a.root)}
const src=fs.readFileSync('dist/Kumo-Oji-Puff.glb');const cloudActor=await cloud(src.buffer.slice(src.byteOffset,src.byteOffset+src.byteLength));dynamic.add(cloudActor.root);
console.log('Loaded 6 models and 3 tables.');assert.ok(T.RoomEnvironment);
const g=new Game(()=>.3);let count=0;
const table={classList:{toggle(){}},style:{},set innerHTML(v){assert.ok(!/(NaN|undefined)/.test(v));count++}};
globalThis.document={getElementById:id=>id==='counter'&&!g.s.sl?null:table};
for(const name of ['menu','list','owner','leave','prank','vip','bar','ondas','help','tools']){
 const view=panel(g,name,0,[],0,true);assert.ok(view.length>100)
}
for(const n of [0,1,2,3,4,5,6,7]){g.s.end=n;assert.ok(panel(g,'end',0,[],0,true).includes('タイトルへ'))}
g.s.end=null;
for(const id in gear)g.s.bag[id]=1;
for(const loc of ['bj','rl','sl']){
 g.move(loc);drawTable(g);live(g);
 if(loc==='bj'){g.s.shoe.push(5,6,10,9,7,12);g.deal();drawTable(g);live(g);assert.ok(panel(g,'tool','swap',[],0,true));g.stand()}
 if(loc==='rl'){g.place('red');g.spin();live(g);g.tick(7)}
 if(loc==='sl'){g.pull();live(g);g.tick(16)}
 assert.ok(g.s.result);drawTable(g);g.ready()
}
console.log(count+' table phases and 8 endings render cleanly');
for(const f of fs.readdirSync('dist').filter(x=>/\.(html|mjs|css)$/.test(x))){
 const src=fs.readFileSync('dist/'+f,'utf8');
 for(const path of src.match(/art\/[\w-]+\.(jpg|svg|png)/g)||[])assert.ok(fs.existsSync('dist/'+path),path);
 for(const v of src.matchAll(/from ['"]\.(\/.*?.mjs)['"]/g))assert.ok(fs.existsSync('dist'+v[1]))
}
console.log('Local references OK')
