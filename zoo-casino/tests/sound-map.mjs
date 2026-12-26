// Every effect the game asks for has a recording, and every recording lies inside its pack.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {map} from '../dist/sound-map.mjs';
const dir=new URL('../dist/',import.meta.url),wanted=new Set();
for(const f of readdirSync(dir)){
 if(!f.endsWith('.mjs')||/^(audio|synth|sound-map)/.test(f))continue;
 const text=readFileSync(new URL(f,dir),'utf8');
 for(const [,args] of text.matchAll(/\bsound\(([^()]*(?:\([^()]*\)[^()]*)*)\)/g)){
  // Only what a call can choose, not what it compares.
  const picks=args.replace(/[=!]==?'[^']*'|\[[^\]]*\]\.includes\([^)]*\)/g,'');
  for(const [,k,plus] of picks.matchAll(/'([a-z][a-z0-9-]*)'(\+)?/g))if(!plus)wanted.add(k)
 }
 for(const [,list] of text.matchAll(/cue:(\[\[.*?\]\])/g))for(const [,k] of list.matchAll(/,'([a-z0-9-]+)'\]/g))wanted.add(k)
}
for(const k of ['stop0','stop1','stop2','n-pluck0','n-pluck1','n-pluck2','n-bell','n-bass','n-kick','n-snare','n-hat','n-tom','n-major','n-minor','n-stand','coins','coins-big','coins-jack'])wanted.add(k);
assert(wanted.size>70,'found '+wanted.size);
assert.deepEqual([...wanted].filter(k=>!map[k]),[]);
const ends={f:0,s:0};
for(const [k,takes] of Object.entries(map))for(const [pack,at,length] of takes){assert(pack in ends&&at>=.1&&length>.05,k);ends[pack]=Math.max(ends[pack],at+length)}
for(const [pack,file,rate] of [['f','sound-foley.mp3',96e3],['s','sound-show.mp3',128e3]])assert(readFileSync(new URL(file,dir)).length*8/rate>=ends[pack],file);
console.log(wanted.size,'effects all have recordings');
