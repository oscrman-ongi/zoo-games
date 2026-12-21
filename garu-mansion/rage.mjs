import {castDemolition,strikeDemolition} from './demolition.mjs';
import {fixtures,smashed} from './hidden-fortune.mjs';
import {breakCue} from './impact-sound.mjs';
import {hides,inHouse,len,routes,visible,tell} from './world.mjs';

const breakable=o=>o.kind==='vase'||o.kind==='crate'||o.kind==='cabinet';
export function tickRageProps(s,dt,props=[]){
 const n=s.n;if(s.rageFx){s.rageFx.t-=dt*1.7;if(s.rageFx.t<=0)s.rageFx=null;}
 if(!n.rage||s.phase!=='play'||n.state==='stun'||n.state==='away'||!s.broken||!s.breached)return;
 const pulse=s.combat?.ragePulse||0, special=pulse>(s.seenRagePulse||0);
 s.seenRagePulse=pulse;
 if(!special&&(s.time<(s.nextRageBreak||0)||n.hold>0||!['inspect','chase'].includes(n.state)))return;
 if(n.transition||n.upper||!inHouse(n.x,n.z,s))return;
 const items=[];
 if(special){
  const target=castDemolition(s,n,3.15,visible);
  if(target&&strikeDemolition(s,target.o,target.o.hits)){
   (s.demolitionSeen??=new Set()).add(target.o.id);
   s.sound.push(breakCue(target.o.kind==='wall'?'wall':'cabinet'));
   s.rageFx={x:target.q.x,z:target.q.z,kind:'rage-slice',t:1};
  }
 }
 for(const o of props)if(breakable(o)&&!s.broken.has(o.i)&&!s.taken?.has(o.i)&&len(n,o)<(special?4.1:2.15)&&visible(n,o,s))items.push({o,id:o.i,door:false});
 for(const h of hides)if((special||n.inspect===h.i)&&!s.shatteredHides?.has(h.i)&&s.p.hidden?.index!==h.i&&len(n,h)<(special?3.5:1.45)&&visible(n,h,s))items.push({o:h,id:h.i,storage:true});
 if(special&&s.fixtureHits)for(const o of fixtures)if(!o.upper&&!smashed(s,o)&&len(n,o)<3.9&&visible(n,o,s))items.push({o,id:o.id,fixture:true});
 const front=routes[1].b;
 if(!s.breached.has(1)&&len(n,front)<(special?4.1:2.15)&&visible(n,front,s))items.push({o:front,id:1,door:true});
 items.sort((a,b)=>len(n,a.o)-len(n,b.o));
 if(!items.length){if(!special)s.nextRageBreak=s.time+.36;return;}
 const hits=items.slice(0,special?5:1);
 for(const hit of hits){if(hit.door){s.breached.add(hit.id);}else if(hit.fixture){s.fixtureHits.set(hit.id,hit.o.hits);s.foundBreaks?.add(hit.id);}else if(hit.storage){s.shatteredHides?.add(hit.id);n.checked.add(hit.id);}else{s.broken.add(hit.id);s.foundBreaks?.add(hit.id);}}
 const p=hits[0];s.nextRageBreak=s.time+(special?3.6:8.4);
 s.rageFx={x:p.o.x,z:p.o.z,kind:'rage-slice',t:1,cue:breakCue(p.door||p.storage?'door':p.o.kind)};
 s.sound.push('rageBreak');
 if(!special)tell(s,p.door?'ガルおじが玄関を破壊した！':p.storage?'ガルおじが収納の扉を破壊した！':'ガルおじが刀で家具を破壊した！',2.3);
}
