import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../dist/three.js';
import {T,vec,cloud} from '../dist/sculpt.mjs';
import {batch} from '../dist/world.mjs';
import {makeWheel,tableShot} from '../dist/table-shots.mjs';
import {chatter} from '../dist/roulette-scene.mjs';
import {toss,spinAt,reaction,release,land} from '../dist/wheel-cast.mjs';
import {order,wheelMotion} from '../dist/rules.mjs';

globalThis.self=globalThis.window=globalThis;
await import('../dist/cast-data.js');
const bytes=readFileSync(new URL('../dist/Kumo-Oji-Puff.glb',import.meta.url));
const source=await cloud(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
const shot=tableShot({scene:'rl'},true);
const wheel=makeWheel(source),packed=makeWheel(source,batch);
const {cam,cast,scene,orb}=wheel;
assert.deepEqual(Object.keys(cast.guests).sort(),['arrow','kumo','nu','ondas']);
assert.equal(cast.host.a.id,'garu');
assert.notEqual(cast.guests.kumo.head,source.head);
const unchanged=JSON.stringify(shot);
const dt=.000001;
const into=toss(release).sub(toss(release-dt)).divideScalar(dt);
const out=toss(release+dt).sub(toss(release)).divideScalar(dt);
assert(into.distanceTo(out)<.001,'The hand and ball must match velocity at release');
const physical=vec();
for(let frame=0;frame<=116;frame++){
 const t=frame*.02,p=wheel.pose(t,shot,320,490);
 assert(p.z<1&&Math.abs(p.x)<.86&&p.y>-.42&&p.y<.57);
 orb.getWorldPosition(physical);
 assert(physical.distanceTo(toss(t))<1e-6,'must continue as one ball');
 const {throwing,resting}=cast.host;
 if(t<=release)assert(throwing.hand.root.position.distanceTo(physical)<1e-6);
 if(t>release+.09)assert(throwing.hand.root.position.distanceTo(physical)>.10);
 for(const arm of [throwing,resting]){
  assert(Math.abs(arm.shoulder.position.distanceTo(arm.elbow)-arm.L)<1e-5);
  assert(Math.abs(arm.wrist.distanceTo(arm.elbow)-arm.L)<1e-5);
  arm.hand.root.traverse(obj=>{
   if(!obj.isMesh)return;
   const v=vec(),attr=obj.geometry.attributes.position;
   for(let j=0;j<attr.count;j+=3){
    v.fromBufferAttribute(attr,j).applyMatrix4(obj.matrixWorld);
    assert(v.distanceTo(physical)>.0428,'finger intersects the ball');
    if(Math.hypot(v.x,v.z)<1.01)assert(v.y>.295,'glove intersects the rim');
   }
  });
 }
}
const spin=orb.parent.parent.children.find(obj=>obj.position.y===.118);
const ray=new T.Raycaster();
let rays=0;
for(let frame=0;frame<=176;frame++){
 const t=frame*.05,p=wheel.pose(t,shot,390,844);
 assert(Math.abs(p.x)<.86&&p.y>-.42&&p.y<.57);
 assert(packed.pose(t,shot,390,844).distanceTo(p)<1e-6,'GPU grouping must not move the ball');
 ray.setFromCamera(p,cam);
 ray.far=cam.position.distanceTo(orb.getWorldPosition(physical))-.043;
 for(const target of order){
  // Only the rotor angle varies with the result. Check the static set and
  // characters once per frame, then the rotor for each possible outcome.
  spin.rotation.y=-spinAt({...shot.rl,target},t)*Math.PI/180;
  spin.updateMatrixWorld(true);
  const hits=ray.intersectObject(target===0?scene:spin,true)
    .filter(hit=>hit.object!==orb&&hit.object.parent!==orb);
  assert.equal(hits.length,0,'blocked view of '+target+' at '+t);
  rays++;
 }
}
assert.equal(JSON.stringify(shot),unchanged);
for(const at of [.08,.44,.76]){
 const a={start:1,target:8},t=at*land;
 const redirect={...a,originalTarget:8,target:32,redirect:{turn:wheelMotion(a,a.start+t).turn,at}};
 assert.equal(spinAt(redirect,t-.001),spinAt(a,t-.001));
 assert(Math.abs(spinAt(redirect,t)-spinAt(a,t))<1e-6);
 const turns=(spinAt(redirect,land)+360/37)/360;
 assert(Math.abs(turns-Math.round(turns))<1e-8);
}
const bet={...shot,rl:{...shot.rl,rival:'red',bets:[{k:'black',amount:100}]}};
const loss={...bet,rl:{...bet.rl,target:19},state:{result:{gross:0,net:-100}}};
assert.deepEqual(chatter(bet,2.6),chatter(loss,2.6),'no early reveal');
assert.equal(chatter({...bet,hasRemote:true},2.6),null);
assert.equal(chatter({...bet,cutIn:true},2.6),null);
assert.equal(chatter({...bet,reduced:true},7.55),null);
assert(!reaction(bet,land-.001).paid);
assert(!reaction(bet,land+.2).rival);
assert(reaction(loss,land+.2).rival);
assert.equal(chatter(loss,7.6).actor,'ondas');
assert.equal(chatter({...loss,rl:{...loss.rl,target:0}},7.6).id,95);
console.log('Roulette: release, arm reach, ball clearance, '+rays+' sightlines, group responses and redirects OK');
