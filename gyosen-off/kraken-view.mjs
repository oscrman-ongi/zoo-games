import {krakenLaneX,KRAKEN_LANE_SCALE,krakenWaveAt,krakenWater} from './kraken-helm.mjs?v=21';
// Safe intervals for the *centre* of the boat, in the same helm units as
// krakenTick. The middle strike has two exits; don't hint at only one.
export function krakenOpenings({hazard,hazardSecond,hazardWidth},out=[]){
 out.length=0;
 if(!Number.isFinite(hazard))return out;
 const w=hazardWidth||.37,twin=Number.isFinite(hazardSecond);
 const a=twin?Math.min(hazard,hazardSecond):hazard,b=twin?Math.max(hazard,hazardSecond):hazard;
 if(a-w> -1)out.push(-1,a-w);
 if(a+w<b-w)out.push(a+w,b-w);
 if(b+w<1)out.push(b+w,1);
 return out;
}

// A rippling wake for each opening, not a HUD meter. The paired wisps are
// inset from the edges of an exit. Solid chevrons remain legible in
// the Canvas fallback (which does not support transparency or shaders).
function makePassages(T,scene){
 const segments=10,marks=4,capacity=3*(segments*2*3+marks*12+12);
 const geo=new T.BufferGeometry(),openings=[];
 const dynamic=()=>new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
 const P=dynamic(),C=dynamic();
 geo.setAttribute('position',P);geo.setAttribute('color',C);
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,0,-21),24);
 const wakes=new T.Mesh(geo,new T.MeshBasicMaterial({
  vertexColors:true,transparent:true,opacity:.96,side:T.DoubleSide,
  fog:false,toneMapped:false,depthWrite:false
 }));
 wakes.name='Kraken • open water';wakes.frustumCulled=false;wakes.visible=false;
 scene.add(wakes);
 const surf=new T.Color(0x059abb),foam=new T.Color(0x33e7ff);
 const gleam=new T.Color(0xb0faff),clear=new T.Color(0x69ffdb);
 function update(state,t,wave,alpha){
  krakenOpenings(state,openings);
  let n=0;
  function point(x,y,z,c){
   P.setXYZ(n,x,y,z);C.setXYZ(n++,c.r,c.g,c.b);
  }
  function sea(x,z,c,lift=.28){point(x,krakenWater(x,z,t,wave)+lift,z,c);}
  for(let i=0;i<openings.length;i+=2){
   const lo=openings[i],hi=openings[i+1],x=krakenLaneX((lo+hi)*.5);
   const half=Math.min(1.9,(hi-lo)*KRAKEN_LANE_SCALE*.48);
   const aligned=state.steer>=lo&&state.steer<=hi;
   const edge=aligned?clear:foam,tip=aligned?gleam:foam;
   // Short, tapered highlights follow the actual surface, even on a breaker.
   for(let j=0;j<segments;j++){
    const z=-34+2.48*j+(t*6.3)%2.48;
    const w=half*(.90+.075*Math.sin(1.63*j-.93*t));
    for(let s=-1;s<=1;s+=2){
     sea(x+s*w,z,surf);
     sea(x+s*half,z+2.1,edge);
     sea(x+s*w*.66,z+1.5,edge);
    }
   }
   for(let j=0;j<marks;j++){
    const z=-11.8-5.2*j-.60*Math.sin(4.3*t),w=half*.80;
    for(let s=-1;s<=1;s+=2){
     const wing=x+s*w;
     sea(x,z-1.55,gleam);sea(wing,z,edge);sea(wing,z+.77,surf);
     sea(x,z-1.55,gleam);sea(wing,z+.77,surf);sea(x,z-.37,tip);
    }
   }
   // A crest points down at the gap and remains above the bow
   // when a high wave hides the water ahead. Leave the arch itself open.
   const z=-19.7,y=3.10+Math.max(-.15,krakenWater(x,z,t,wave))+.16*Math.sin(5*t);
   for(let s=-1;s<=1;s+=2){
    const wing=x+s*half;
    point(x,y,z,gleam);point(wing,y+1.05,z,edge);point(wing,y+1.71,z,edge);
    point(x,y,z,gleam);point(x,y+.74,z,tip);point(wing,y+1.71,z,edge);
   }
  }
  P.array.fill(0,n*3);geo.setDrawRange(0,n);P.needsUpdate=C.needsUpdate=true;
  wakes.visible=n>0;wakes.material.opacity=.96*alpha;
 }
 return {update,hide(){wakes.visible=false;}};
}

// Third-person Kraken framing. The eye travels with the boat but uses a
// world-up horizon so the vessel's own roll reads as motion on screen.
export function createKrakenView(T,{camera,boat,scene}){
 const origin=new T.Vector3(),eye=new T.Vector3(),aim=new T.Vector3();
 const astern=new T.Vector3(),starboard=new T.Vector3(),up=new T.Vector3(0,1,0);
 const matrix=new T.Matrix4(),localQ=new T.Quaternion(),carrierQ=new T.Quaternion();
 // One persistent batch for both incoming lanes; no new object or texture
 // allocations while a leg is bearing down on the bow.
 const segmentCount=11,laneVertices=segmentCount*2*6+6;
 const tracks=scene?new T.Mesh(new T.BufferGeometry(),new T.MeshBasicMaterial({
  color:0xff7745,transparent:true,opacity:.76,depthWrite:false,side:T.DoubleSide,fog:false,toneMapped:false
 })):null;
 const positions=tracks?new T.BufferAttribute(new Float32Array(laneVertices*2*3),3).setUsage(T.DynamicDrawUsage):null;
 if(tracks){
  tracks.visible=false;tracks.name='Kraken • predicted strike lanes';tracks.frustumCulled=false;
  tracks.geometry.setAttribute('position',positions);
  tracks.geometry.boundingSphere=new T.Sphere(new T.Vector3(0,-.4,-19),26);scene.add(tracks);
 }
 const passages=scene?makePassages(T,scene):null;
 let mix=0, helm=0, previousPhase='';
 const cap=(x,a,b)=>Math.min(b,Math.max(a,x));
 function clear(){if(tracks)tracks.visible=false;passages?.hide();}
 function reset(){mix=helm=0;previousPhase='';clear();}
 const sin=Math.sin;
 function telegraph(state,t,alpha){
  if(!tracks)return;
  if(state.krakenFinishLeft||!Number.isFinite(state.hazard)||!Number.isFinite(state.hazardETA)){clear();return;}
  tracks.visible=true;
  const near=1-cap(state.hazardETA/Math.max(.01,state.hazardPeriod||2.8),0,1);
  tracks.material.opacity=(.34+.46*near)*(1+.14*near*sin(16*t))*alpha;
  const halfWidth=(state.hazardWidth||.37)*KRAKEN_LANE_SCALE;
  const wave=krakenWaveAt(state.phaseTime);
  passages.update(state,t,wave,alpha);
  let n=0;
  function vertex(x,z,raise=.17){positions.setXYZ(n++,x,krakenWater(x,z,t,wave)+raise,z);}
  function dash(x,z,a,b,raise){
   vertex(x-a,z-b,raise);vertex(x+a,z-b,raise);vertex(x+a,z+b,raise);
   vertex(x-a,z-b,raise);vertex(x+a,z+b,raise);vertex(x-a,z+b,raise);
  }
  function path(center){
   const x=krakenLaneX(center),tick=(t*5.7)%1.85;
   for(let i=0;i<segmentCount;i++)for(const sign of [-1,1]){
    const z=-32.3+i*2.34+tick;
    dash(x+sign*halfWidth,z,.123+.065*near,.58,.21);
   }
   // A crossed slash instead of an arrow: this is the unsafe water.
   const z=-10.2, width=Math.min(halfWidth*.55,1.18);
   for(let sign=-1;sign<=1;sign+=2){
    vertex(x-sign*width,z-1.43,.26);vertex(x+sign*width,z+1.42,.26);vertex(x+sign*width,z+.42,.26);
   }
  }
  path(state.hazard);if(Number.isFinite(state.hazardSecond))path(state.hazardSecond);
  // The software fallback walks the whole mesh rather than consulting
  // drawRange. Erase the inactive tail so stale lanes cannot appear.
  positions.array.fill(0,n*3);tracks.geometry.setDrawRange(0,n);positions.needsUpdate=true;
 }
 function step(state,time,dt,{shake=0}={}){
  const active=state.phase==='kraken';
  if(state.end&&!active){reset();return 0;}
  if(!active&&!mix){previousPhase=state.phase;clear();return 0;}
  if(camera.parent!==boat){reset();return 0;}
  dt=cap(Number(dt)||0,0,.25);
  // Exit more quickly than the establishing pull-back, so deck controls
  // regain their usual framing immediately if play continues.
  mix=cap(mix+dt*(active?1.68:-2.7),0,1);
  if(!mix){previousPhase=state.phase;clear();return 0;}
  if(previousPhase!=='kraken'&&active&&mix<.36)helm=0;
  previousPhase=state.phase;
  helm+=(cap(Number(state.steer)||0,-1,1)-helm)*(1-Math.exp(-4.8*dt));
  const blend=mix*mix*(3-2*mix);
  const aspect=cap(Number(camera.aspect)||1.55,.8,4);
  const scale=1+cap(1.26-aspect,0,.5)*.34;
  const t=Number(time)||0,j=cap(Number(shake)||0,0,1);
  boat.getWorldPosition(origin);
  boat.getWorldQuaternion(carrierQ);
  astern.set(0,0,1).applyQuaternion(carrierQ);
 astern.y=0;
 // Follow some heading, not all of it, so a hard weave never pans past
 // incoming world-space lanes. The physical bank is visible against horizon.
 astern.x*=.46;astern.normalize();
  if(astern.lengthSq()<.25)astern.set(0,0,1);
  starboard.crossVectors(up,astern).normalize();
  eye.copy(origin).addScaledVector(starboard,(1.60+helm*.67)*scale+.27*j*Math.sin(39*t));
  eye.addScaledVector(astern,(18.2+Math.abs(helm)*.25)*scale);
  eye.y+=(13.9+.14*Math.sin(t*1.73))*scale+.19*j*Math.sin(45*t);
  aim.copy(origin).addScaledVector(astern,-4.30).addScaledVector(starboard,helm*.47);
  aim.x-=origin.x*.22;
  aim.y+=.83;
  matrix.lookAt(eye,aim,up);
  localQ.setFromRotationMatrix(matrix).premultiply(carrierQ.invert());
  boat.worldToLocal(eye);
  camera.position.lerp(eye,blend);
  camera.quaternion.slerp(localQ,blend);
  camera.updateWorldMatrix(true,false);
  if(active&&blend>.05)telegraph(state,t,blend);else clear();
  return blend;
 }
 return {step,reset};
}
