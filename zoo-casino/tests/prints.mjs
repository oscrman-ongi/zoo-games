import fs from 'node:fs';
import assert from 'node:assert/strict';
import '../dist/three.js';
globalThis.window=globalThis;globalThis.self=globalThis;await import('../dist/cast-data.js');
// Every print a film asks for must already exist when the room loads its
// pictures. One that does not is drawn as a blank white card.
const T=globalThis.THREE,load=T.TextureLoader.prototype.loadAsync;
T.TextureLoader.prototype.loadAsync=async url=>{assert.ok(fs.existsSync('dist/'+url),url);return new T.Texture()};
const {buildRoom,loadPrints}=await import('../dist/decor.mjs');
const {makeLive}=await import('../dist/live.mjs');
const {makeCards}=await import('../dist/table-shots.mjs');
const {makeWheel}=await import('../dist/roulette-scene.mjs');
const {buildSlots}=await import('../dist/live-sl.mjs');
const {stage}=await import('../dist/stage.mjs');
const {rotor}=await import('../dist/rotor.mjs');
const scene=new T.Scene(),room=buildRoom(scene);makeLive(new T.Group(),room);
await loadPrints(false);
let seen=0;
const check=(name,root)=>root.traverse(o=>{const m=o.material;if(m?.userData?.name){assert.ok(m.map,name+': '+m.userData.name+' has no picture');seen++}});
check('room',scene);
const cards=makeCards(),hand={dealer:[9,5,2],hands:[{cards:[0,25],name:'勝ち'}]};
cards.pose(2,{hand,result:{net:100},payoff:1.7},390,760);
check('blackjack film',cards.scene);check('slot film',buildSlots().scene);check('roulette film',makeWheel().scene);
stage({project(s){check('slot film',s)}})(2,{stops:[0,0,0],line:1},390,760);
T.TextureLoader.prototype.loadAsync=load;
console.log('Pictures present on',seen,'printed surfaces')
