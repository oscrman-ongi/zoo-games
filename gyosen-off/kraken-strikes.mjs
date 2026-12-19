import {deckWidth} from './deck-targets.mjs';
import {seaSmooth} from './sea-state.mjs';
import {krakenLaneX,krakenWater,krakenWaveAt} from './kraken-helm.mjs';

const {PI,cos,sin}=Math;
const cap=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,u)=>a+(b-a)*u;
const contactZ=-4.68;
// Choreography only: no extra colliders, second timing windows or hidden
// damage. Each shape uncurls into the existing rail contact or missed swipe.
const patterns=['slam','hook','whip','gate','coil','whip','hook','gate','whip','coil','hook','gate','coil','gate'];
function sideFor(lane,steer,index){
 const d=lane-steer;
 return Math.abs(d)>.060?Math.sign(d):(lane!==0?Math.sign(lane):index%2?1:-1);
}
export function createKrakenStrikes(T,{scene,boat}){
 // Two next-salvo arms and two persistent resolved arms. Individual ring
 // positions are bent in place, so the tip can meet a moving, banked rail.
 const actionRoot=new T.Group();actionRoot.name='Kraken • telegraphed strikes';scene.add(actionRoot);
 const steps=20,around=12,suckers=14,puck=8,tube=(steps+1)*around;
 const v=(...a)=>new T.Vector3(...a),up=v(0,1,0),toward=v(0,0,1);
 const ink=[0x482041,0x6c2452,0xa94166,0xd97677,0xffbd9b,0x692741].map(x=>new T.Color(x));
 const posScratch=v(),head=v(),target=v(),root=v(),a=v(),b=v(),p=v(),u=v(),q=v(),n=v(),bi=v(),tangent=v(),suction=v(),flat=v();
 const port=v(),starboard=v(),world=v(),bent=v(),before=v(),after=v();
 const curve=new T.CubicBezierCurve3(root,a,b,head);
 function mesh(name){
  const geo=new T.BufferGeometry(),count=tube+suckers*2*puck;
  const P=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
  const C=new T.BufferAttribute(new Float32Array(count*3),3),index=[];
  for(let row=0;row<=steps;row++)for(let col=0;col<around;col++){
   const j=row*around+col,r=(col+1)%around,k=col<2||col>10?3:col<4||col>8?2:1;
   const c=ink[k],light=.78+.18*sin(row*.48+col*.62)**2;
   C.setXYZ(j,c.r*light,c.g*light,c.b*light);
   if(row<steps)index.push(j,row*around+r,(row+1)*around+r,j,(row+1)*around+r,(row+1)*around+col);
  }
  for(let i=0;i<suckers;i++){
   const o=tube+i*puck*2;
   for(let k=0;k<puck;k++){
    const j=(k+1)%puck,outer=ink[4],inner=ink[5];
    C.setXYZ(o+k,outer.r,outer.g,outer.b);C.setXYZ(o+k+puck,inner.r,inner.g,inner.b);
    index.push(o+k,o+j,o+j+puck,o+k,o+j+puck,o+k+puck);
   }
  }
  geo.setAttribute('position',P);geo.setAttribute('color',C);geo.setIndex(index);
  geo.boundingSphere=new T.Sphere(v(0,0,-17),49);
  const m=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
  m.name=name;m.frustumCulled=false;m.visible=false;m.userData.tip=v();actionRoot.add(m);return m;
 }
 const coming=[mesh('Kraken • inbound A'),mesh('Kraken • inbound B')];
 const past=[mesh('Kraken • follow-through A'),mesh('Kraken • follow-through B')];
 let index=-1,saved=null,impactId=-1;
 function reset(){
  index=impactId=-1;saved=null;
  [...coming,...past].forEach(m=>{m.visible=false;m.userData.hit=false;});
 }
 function hullRail(side,offset=0,z=contactZ,y=.31){
  const xx=side*(deckWidth(z)+offset);
  return boat.localToWorld(target.set(xx,y,z));
 }
 function makeCurve(m,lane,side,f,t,wave,{resolved=false,hit=false,age=0,fatal=false,start=null,shape='slam',hand=side}={}){
  const k=seaSmooth(.08,.97,f),near=seaSmooth(.70,1,f),x=krakenLaneX(lane);
  const beat=seaSmooth(.19,.72,f),dive=seaSmooth(.66,1,f);
  const rootX=x+side*(3.76-.72*k),rootZ=mix(-42,-14.65,k);
  root.set(rootX,krakenWater(rootX,rootZ,t,wave)-2.42,rootZ);
  head.set(x+side*(.34+.14*sin(f*8)),mix(-.46,5.65,beat)-4.65*dive,mix(-35,-6.62,f));
  head.y+=krakenWater(head.x,head.z,t,wave)*.72;
  if(!resolved){
   // A pending lane is only a prediction; don't declare contact a tick
   // early if the player brushes the edge and escapes at the last second.
   const gap=Math.abs(lane-(boat.position.x/7));
   const safeGap=1.64+1.85*seaSmooth(.42,1.37,gap);
   const rail=hullRail(side,hit?.18:safeGap,hit?contactZ:-5.6,hit?.56:.32);
   if(!hit)rail.x=side>0?Math.max(rail.x,x):Math.min(rail.x,x);
   head.lerp(rail,near);
   if(hit)head.z-=.97*(1-near);
  }else if(hit){
   const linger=fatal?1.09:.77,a0=cap(age/linger),retract=seaSmooth(fatal?.60:.18,linger,age);
   head.copy(hullRail(side,-.045*sin(PI*cap(age/.20)),contactZ+1.04*seaSmooth(0,.23,age),.31+.25*sin(PI*cap(age/.36))));
   head.x+=side*(3.5*retract);head.z-=2.16*retract;head.y-=2.38*retract;
   root.z-=2.7*retract;root.y-=1.2*retract;
   root.x+=side*.7*a0;
  }else{
   const slide=seaSmooth(.01,.53,age),sub=seaSmooth(.11,.72,age);
   head.copy(start||hullRail(side,1.64,-5.6,.32));
   head.x+=side*(2.65*slide);head.z+=2.25*slide;head.y-=3.42*sub;
   const rail=hullRail(side,1.03,-4,.32);
   // The departing miss must not clip the turned hull if the player
   // immediately changes lanes after the dodge.
   if((head.x-rail.x)*side<0)head.x=rail.x;
   root.x+=side*.84*slide;root.z-=1.8*sub;
  }
  a.set(root.x-side*.26,root.y+(5.24+3.8*beat),root.z+3.14);
  b.set(head.x+side*(1.62-.55*near),head.y+mix(1.35,3.45,dive),head.z-2.8+1.15*dive);
  if(resolved&&age>.14){const r=seaSmooth(.14,1.0,age);a.y-=4.0*r;b.y-=2.8*r;}
  const P=m.geometry.getAttribute('position');
  const lift=seaSmooth(.045,.31,f),release=seaSmooth(.69,.985,f);
  const pose=shape==='slam'?0:lift*(1-release);
  const z0=mix(-34,-9.25,seaSmooth(0,.91,f));
  const y0=pose?krakenWater(shape==='gate'?0:x,z0,t,wave):0;
  const surge=sin(f*PI),twist=sin((f-.29)*PI*2.65);
  function sample(u,dst){
   curve.getPoint(u,dst);
   if(!pose)return dst;
   if(shape==='gate'){
    // Two interlocking arcs, their tips weaving past each other above
    // the mast. Only the submerged roots straddle the safe passage.
    const th=-1.07+u*(2.98+.16*twist-.48*release);
    const width=Math.abs(x)+1.35+.63*twist-.83*release;
    bent.set(hand*width*cos(th),y0+3.54+(6.78+.43*twist)*sin(th),
      z0+1.15*sin(PI*u)+hand*(1.12*u-.72*twist));
   }else if(shape==='whip'){
    // Wind up in an S from the base, then snap the crest to the rail.
    bent.set(x+hand*(2.65*sin(2.38*PI*u-7.4*f)*(.54+.46*u)+.78*(1-u)),
      y0-2.13+u*(10.35+2.74*surge),z0-1.87+4.1*u+1.22*sin(PI*u));
   }else{
    // A hook reaches over the threatened lane. For the coiled strike the
    // tip curls a full turn back inside its own silhouette, then springs.
    const coil=shape==='coil',th=-1.22+u*((coil?7.73:4.53)+.58*twist-1.35*release);
    const r=1-(coil?.72:.21)*u*u;
    bent.set(x+hand*(lane===0?3.44:4.74)*r*cos(th),
      y0+3.39+6.03*r*sin(th),z0-1.15+2.35*u+1.03*cos(th+.79));
   }
   return dst.lerp(bent,pose);
  }
  function frame(t){
   sample(t,p);
   // A centred derivative follows the morphed tube, including its suckers.
   // Pass scratch vectors explicitly (Curve.getTangent allocates per call).
   sample(Math.min(1,t+.0001),after);sample(Math.max(0,t-.0001),before);
   tangent.subVectors(after,before).normalize();
   n.copy(toward).addScaledVector(tangent,-toward.dot(tangent));
   if(n.lengthSq()<.035)n.copy(up).addScaledVector(tangent,-up.dot(tangent));
   n.normalize();bi.crossVectors(tangent,n).normalize();
  }
  function thickness(u){return 1+.37*lift*(1-release)+pose*(.38+1.23*u*u);}
  function radius(u){return (.036+.79*(1-u)**.73+.09*sin(PI*u))*thickness(u);}
  for(let i=0;i<=steps;i++){
   const z=i/steps,r=radius(z);frame(z);
   for(let j=0;j<around;j++){
    const an=j*2*PI/around;
    posScratch.copy(p).addScaledVector(n,r*cos(an)).addScaledVector(bi,r*sin(an));P.setXYZ(i*around+j,posScratch.x,posScratch.y,posScratch.z);
   }
  }
  m.userData.tip.copy(p);
  for(let i=0;i<suckers;i++){
   const at=.22+(i>>1)*.104,sign=i%2?1:-1;
   frame(at);const r=radius(at);flat.copy(n).multiplyScalar(.84).addScaledVector(bi,.54*sign).normalize();
   suction.copy(p).addScaledVector(flat,r+.017);q.crossVectors(tangent,flat).normalize();
   const circ=(.16*(1-at)+.043)*thickness(at),d=i*puck*2+tube;
   for(let j=0;j<2*puck;j++){
    const an=j*2*PI/puck,scale=j<puck?1:.57;
    u.copy(suction).addScaledVector(tangent,cos(an)*circ*scale).addScaledVector(q,sin(an)*circ*scale).addScaledVector(flat,j<puck?.033:.017);
    P.setXYZ(d+j,u.x,u.y,u.z);
   }
  }
  P.needsUpdate=true;m.geometry.computeVertexNormals();m.visible=true;
  m.userData.lane=lane;m.userData.hit=resolved&&hit;m.userData.shape=shape;
 }
 function update(s,t,{sinking=0}={}){
  if(s.phase!=='kraken'&&s.end?.id!=='sunk'){if(actionRoot.visible)reset();actionRoot.visible=false;return null;}
  actionRoot.visible=true;boat.updateWorldMatrix(true,false);
  const prior=s.krakenStrike,age0=s.phase==='kraken'?s.phaseTime:((prior?.phaseAt||0)+Math.max(.48,t-(prior?.at||t)));
  const phase=Number(age0)||0,wave=krakenWaveAt(phase);
  if(s.phase==='kraken'&&prior?.id===0&&index>1)reset();
  if(prior&&prior.id!==index){
   index=prior.id;
   port.copy(hullRail(-1,1.64,-5.6,.32));starboard.copy(hullRail(1,1.64,-5.6,.32));
   const pts=prior.lanes.map((m,j)=>{
    // Continuing the geometry preserves the exact last forecast tip for a
    // miss that skims an outside rail rather than teleporting across.
    const m0=coming[j];
    return !m.hit&&m0.visible?m0.userData.tip.clone():(m.side<0?port:starboard).clone();
   });
   saved={id:prior.id,pts};
  }
  let impact=null;
  const now=prior?Math.max(0,phase-prior.phaseAt):0;
  for(let i=0;i<2;i++){
   const m=past[i],item=prior?.lanes?.[i];
   m.visible=!!item&&(prior.fatal?now<1.09&&sinking<.11:now<(item.hit?.77:.72));
   if(m.visible)makeCurve(m,item.lane,item.side,1,t,wave,{resolved:true,age:now,hit:item.hit,fatal:prior.fatal,start:saved?.pts[i]});
   if(item?.hit&&prior.id!==impactId&&s.phase==='kraken'){
    impactId=prior.id;
    world.copy(hullRail(item.side,0,contactZ,.31));
    impact={id:prior.id,side:item.side,point:world.clone(),fatal:prior.fatal};
   }
  }
  const f=1-cap((s.hazardETA||0)/Math.max(.01,s.hazardPeriod||2.8));
  const lanes=[s.hazard,s.hazardSecond];
  for(let i=0;i<2;i++){
   const m=coming[i],lane=lanes[i];
   m.visible=s.phase==='kraken'&&!s.krakenFinishLeft&&f>.045&&f<1&&Number.isFinite(lane);
   if(!m.visible)continue;
   const hand=Math.sign(lane)||(s.hazardIndex%8?1:-1);
   const shape=Number.isFinite(s.hazardSecond)?'gate':patterns[s.hazardIndex]||'slam';
   const side=sideFor(lane,s.steer,s.hazardIndex);
   makeCurve(m,lane,side,f,t,wave,{shape,hand,hit:Math.abs(lane-s.steer)<s.hazardWidth});
  }
  return impact;
 }
 return {update,reset,root:actionRoot};
}
