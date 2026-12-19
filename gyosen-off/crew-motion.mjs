// Deck blocking, expressive timing and small props. Kept separate from game rules.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const smooth01=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};

export function crewHitRoll(now,hitAt){
 if(!Number.isFinite(hitAt))return 0;
 const age=now-hitAt;
 if(age<=0||age>=.32)return 0;
 return -.24*smooth01(age/.060)*(1-smooth01((age-.060)/.260));
}

export function blendCrewFacing(actor,{yaw,pitch,roll},dt){
 const f=1-Math.exp(-Math.max(0,dt)*7);
 const tiltStep=Math.max(0,dt)*1.65; // cap one-frame changes even when a pose switches
 actor.rotation.y+=wrap(yaw-actor.rotation.y)*f;
 actor.rotation.x+=clamp((pitch-actor.rotation.x)*f,-tiltStep,tiltStep);
 actor.rotation.z+=clamp((roll-actor.rotation.z)*f,-tiltStep,tiltStep);
}

// The taut line lets Arrow swing in the wind, not wind up through full turns.
export function arrowKiteFacing(age){
 const envelope=smooth01(age/.38), gust=Math.sin(age*5.9)+.32*Math.sin(age*11.7+.3);
 return {pitch:envelope*(.22+.26*gust),yaw:envelope*(.26+.41*Math.sin(age*2.6)),roll:envelope*(.18+.44*Math.sin(age*5.8))};
}

export function createCrewMotion(T,{boat,actors,poses,trans}){
 const R=Math.PI, V=(...v)=>new T.Vector3(...v), items={},state={phase:'deck',age:0,pool:0,catchTime:-99,speaker:'',speaksTill:-99,step:0};
 const metal=new T.MeshStandardMaterial({color:0xabb8be,roughness:.39,metalness:.3});
 const green=new T.MeshStandardMaterial({color:0x3c9b8d,roughness:.56});
 const bark=new T.MeshStandardMaterial({color:0x755535,roughness:.83});
 const nylon=new T.LineBasicMaterial({color:0xb5e6e8,opacity:.61,transparent:true});
 const fmat=new T.MeshStandardMaterial({color:0x8baeb9,metalness:.30,roughness:.38});
 const lerp=(a,b,t)=>a+(b-a)*t;
 const up=V(0,1,0);
 function segment(a,b,r0,r1,mat){
  let m=new T.Mesh(new T.CylinderGeometry(r1,r0,a.distanceTo(b),8),mat);
  m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());return m;
 }
 function fishingProp(id){
  const rod=new T.Group(), a=V(0,0,0),b=V(.09,.43,.50),c=V(.14,.71,1.14);
  rod.add(segment(a,b,.025,.013,bark),segment(b,c,.013,.004,green));
  const reel=new T.Mesh(new T.CylinderGeometry(.046,.046,.045,10),metal);reel.rotation.z=R/2;reel.position.set(.07,.14,.20);rod.add(reel);
  const d=new T.BufferGeometry();d.setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));
  const line=new T.Line(d,nylon);line.frustumCulled=false;boat.add(line);
  poses[id].add(rod);
  items[id]={rod,line};return rod;
 }
 fishingProp('ondas');fishingProp('arrow');
 poses.ondas.userData.naturalLean=.07;
 // A visible prep gesture at Nu's fish: blade is a small cartoon kitchen prop.
 const prep=new T.Group(), handle=segment(V(0,0,0),V(.13,0,0),.017,.016,bark);
 const spat=new T.Mesh(new T.BoxGeometry(.22,.013,.070),metal);spat.position.x=.22;prep.add(handle,spat);boat.add(prep);prep.position.set(1.70,.55,.53);
 const eyeFlash=new T.Mesh(new T.SphereGeometry(.074,8,6),new T.MeshBasicMaterial({color:0xf6fffc}));eyeFlash.position.set(.035,.59,.44);poses.nu.add(eyeFlash);eyeFlash.visible=false;
 const showFish=new T.Mesh(new T.SphereGeometry(.10,10,8),fmat);showFish.scale.set(1.75,.46,.53);showFish.position.set(1.66,.55,.51);boat.add(showFish);
 function begin(){Object.assign(state,{phase:'deck',age:0,pool:0,catchTime:-99,speaker:'',speaksTill:-99});for(const id of ['suzuki','ondas','nu','arrow'])delete poses[id].userData.hitAt;}
 function speech(id,t,ttl=2.0){state.speaker=id;state.speaksTill=t+ttl;}
 function time(s,t){
  if(s.phase!==state.phase){state.phase=s.phase;state.age=t;}
  if(s.pool>state.pool)state.catchTime=t;
  state.pool=s.pool;
  const prepTime=t-state.age;
  const prepOn=['deck','cast','bite','reel','kite','kiteCast'].includes(s.phase)&&s.crew.nu.active&&s.deckPropEvent?.kind!=='camera'&&s.mood<.76;
  prep.visible=prepOn;showFish.visible=prepOn;
  if(prepOn){prep.rotation.set(Math.sin(t*6.2)*.12,2.2,.43+Math.max(0,Math.sin(t*5))*1.02);prep.position.y=.53+Math.max(0,Math.sin(t*5))*.13;}
  eyeFlash.visible=s.crew.nu.active&&s.deckPropEvent?.kind!=='camera'&&(t-state.catchTime>.30&&t-state.catchTime<.46||s.phase==='pirateWait'&&prepTime>1.4&&prepTime<1.53);
 }
 function pose(id,s,t,dt,player){
  const actor=actors[id],model=poses[id], o=trans[id], p=s.phase,age=t-state.age,catchAge=t-state.catchTime, speak=state.speaker===id&&t<state.speaksTill;
  const idx=['suzuki','ondas','nu','arrow'].indexOf(id); let x=o[0],z=o[2],face=o[3],jump=0,lean=0,bank=0;
  const amused=(1-Math.max(0,Math.min(1,catchAge/2.55)));
  const pirate=['pirateWait','pirate','pirateExit'].includes(p);
  if(pirate){
   const surge=Math.sin(age*1.8+idx*.82);
   const lane=[[-1.46,.73],[-1.61,-2.02],[1.81,.69],[1.55,-3.58]][idx];
   x=lane[0]+.14*surge;z=lane[1]+.11*surge;
   face=R+(idx%2?.13:-.18);
   lean=(id==='nu'?.21:id==='arrow'?.28:.099)*Math.sin(t*3.1+idx);
   bank=(id==='arrow'?.21:.085)*surge;
   jump=p==='pirateExit'?Math.max(0,Math.sin(age*5.2+idx))*amused*.20:Math.max(0,surge)*.049;
   if(p==='pirate'&&s.pirateHP<50){bank*=1.7;x+=Math.sign(x)*.15*Math.sin(t*3.8)}
  } else if(p==='kraken'){
   const side=s.hazard<0?1:-1;
   x=o[0]+side*.33;z=o[2]+.18*Math.sin(t*2.5+idx);face=R+.41*side+(idx===0?.26:0);
   lean=-.24+(s.surge||0)*.095;bank=-s.steer*.34-side*.16+.10*Math.sin(t*4.7+idx);
   if(s.hazardETA<.4)jump=Math.max(0,(1-s.hazardETA/.4)*.14);
  } else {
   const wave=Math.sin(t*.74+idx*1.92), slow=.5+.5*Math.sin(t*.49+idx);
   if(id==='suzuki'){
    x+=.18*wave;z+=.20*slow;face=o[3]+.51*wave;lean=.041*Math.sin(t*3.4);
   }else if(id==='ondas'){
    x+=.19*wave;z+=.34*slow;face=o[3]+.35*wave;lean=.047+Math.sin(t*3)*.056;
    if(s.mood>.68){x+=.15*slow;face=lerp(face,Math.atan2(player.x-x,player.z-z),.37);lean+=.10;}
   }else if(id==='nu'){
    x+=.20*slow;z+=.34*slow;face=-1.8+.50*wave;
    lean=.08+Math.max(0,Math.sin(t*5))*.12;
    if(catchAge<1.7){face=Math.atan2(player.x-x,player.z-z);lean-=.14*amused;jump+=.088*amused;}
   }else {
    x+=.23*wave;z+=.34*Math.sin(t*.47);
    face=o[3]+.83*wave;bank=.065*Math.sin(t*3.62);
    if(s.mood>.75){jump=Math.max(0,Math.sin(t*5.4))*.044;bank+=.13*Math.sin(t*4.2);}
   }
   if(p==='reel'||p==='bite'){face=lerp(face,R+(id==='nu'?.72:.17),id==='ondas'?.44:.52);lean+=.12*(s.tension||0);bank+=(s.fishDir||0)*.11;}
   if(amused>0){
    jump+=Math.max(0,Math.sin(catchAge*(id==='arrow'?10:6)+idx*.79))*(id==='arrow'?.22:.105)*amused;
    bank+=Math.sin(t*7.6+idx)*.17*amused;lean-=.10*amused;
   }
  }
  const f=1-Math.exp(-dt*4.2);
  if(speak){face=Math.atan2(player.x-x,player.z-z);bank+=.047*Math.sin(t*12+idx);lean+=.055*Math.sin(t*9);}
  actor.position.x=lerp(actor.position.x,x,f);actor.position.z=lerp(actor.position.z,z,f);
  actor.position.y=lerp(actor.position.y,o[1]+jump+Math.sin(t*2.2+idx)*.016,f);
  blendCrewFacing(actor,{yaw:face-o[3],pitch:lean,roll:bank+crewHitRoll(s.time,model.userData.hitAt)},dt);
 }
 function prop(id,s,t,enabled,idVisible){
  const q=items[id];if(!q)return;
  const on=!!idVisible&&enabled&&['deck','cast','bite','reel'].includes(s.phase);
  q.rod.visible=q.line.visible=on;
  if(!on)return;
  const wave=Math.sin(t*1.72+(id==='arrow'?3.1:.1));
  q.rod.position.set(id==='arrow'?-.33:.41,.72,.14);q.rod.rotation.set(.19+.14*wave, id==='arrow'?.32: -.38, .23*wave+(id==='arrow'?.34:-.29));
  q.rod.updateWorldMatrix(true,false);
  const tip=q.rod.localToWorld(V(.14,.71,1.14)),w=boat.worldToLocal(tip),sign=id==='arrow'?1:-1;
  q.line.geometry.attributes.position.array.set([w.x,w.y,w.z,sign*(3.3+.5*wave),-.63,w.z+3.4]);
  q.line.geometry.attributes.position.needsUpdate=true;
 }
 return {begin,speech,time,pose,prop};
}
