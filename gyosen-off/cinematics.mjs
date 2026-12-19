import {boardedTake,createBoarding} from './boarding.mjs';
// In-engine first-person endings. Each take is a function of elapsed seconds;
// all actors, grip geometry and sea particles are reused across restarts.
const clamp=x=>Math.max(0,Math.min(1,x)), lerp=(x,y,t)=>x+(y-x)*t;
const {sin,cos,PI}=Math, smooth=(a,b,t)=>{const k=clamp((t-a)/(b-a));return k*k*(3-2*k)};
const turn=(a,b,x)=>a+x*Math.atan2(sin(b-a),cos(b-a));
const takes={
 boarded:boardedTake,
 exile:{end:8.20,water:4.45,cues:[
  [.65,'grab','言われたことを覚えられんなら、体で覚えろ！'],[1.43,'step'],[1.75,'step'],[2.07,'step'],[2.39,'step'],[2.71,'step'],[3.03,'step'],
  [3.48,'throw','海で頭を冷やしてこい！'],[4.45,'splash'],[4.60,'underwater']]},
 sunk:{end:6.60,water:2.55,cues:[
  [.68,'crack','船がもたない！　全員、つかまれ！'],[1.16,'sink'],[1.73,'crack'],[2.55,'splash'],[2.70,'underwater']]}
};
export function createCinematics(T,{scene,boat,pirate,camera,actors={},poses={},onCue=()=>{}}){
 let id='',t=0,cueIndex=0,immersed=false,initial=null;
 const v=(...x)=>new T.Vector3(...x),up=v(0,1,0),delta=v(),origin=v(),temp=v(),rot=new T.Quaternion();
 const ond=actors.ondas,body=poses.ondas;
 const group=(parent,name)=>{const g=new T.Group();g.name=name;parent.add(g);return g};
 const grip=group(scene,'Ondas • grip'),collar=group(camera,'Raincoat • lapels'),sea=group(scene,'Underwater • shoal'),wreck=group(scene,'Wreckage'),limb=group(boat,'Kraken • fatal strike');
 const brow=group(ond||boat,'Ondas • fury'),keel=group(boat,'Hull • keel');
 const props=[grip,collar,sea,wreck,limb,brow,keel];for(const o of props)o.visible=false;
 const solid=color=>new T.MeshStandardMaterial({color,roughness:.78});
 const basic=color=>new T.MeshBasicMaterial({color,side:T.DoubleSide});
 const ball=new T.SphereGeometry(1,12,8),cylinder=new T.CylinderGeometry(1,1,1,10);
 function mesh(parent,geo,mat,x=0,y=0,z=0,w=1,h=1,d=1){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);parent.add(m);return m;
 }
 function span(obj,p,q,r){
  obj.position.copy(p).lerp(q,.5);delta.subVectors(q,p);
  obj.scale.set(r,Math.max(.002,delta.length()),r);obj.quaternion.setFromUnitVectors(up,delta.normalize());
 }
 // The suit, hands, business card and bag share a baked mesh. Keep the
 // original data intact and hide the hanging arms only during the grab.
 let grabGeo;
 function raiseArms(on){
  if(!body?.isMesh||!initial?.geometry)return;
  const g=initial.geometry,p=g.attributes.position;
  if(on&&!grabGeo&&p?.count>900&&!g.index){
   const keep=[];
   for(let i=0;i+2<p.count;i+=3){
    const x=(p.getX(i)+p.getX(i+1)+p.getX(i+2))/3,y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3;
    const z=(p.getZ(i)+p.getZ(i+1)+p.getZ(i+2))/3,c=g.attributes.color;
    const oldEyes=c&&y>1.32&&z>.22&&c.getY(i)>.72;
    const oldMouth=c&&y<1.231&&y>1.105&&z>.48&&c.getX(i)<.081;
    if(!oldEyes&&!oldMouth&&(y>.91||Math.abs(x)<.415))keep.push(i,i+1,i+2);
   }
   grabGeo=g.clone();grabGeo.setIndex(keep);
  }
  brow.visible=on&&!!grabGeo;body.geometry=on&&grabGeo?grabGeo:g;
 }
 const suit=solid(0x394d70),shirt=solid(0xfffaf0),fur=solid(0xe4ae6e),wrist=solid(0xba824e);
 const coat=solid(0x124d62),seam=solid(0xf9b840);
 const eye=solid(0x271d17),redEye=solid(0xffe8bd);
 for(const k of [-1,1]){
  const lid=mesh(brow,ball,redEye,k*.287,1.407,.463,.112,.057,.03);
  lid.rotation.set(0,k*.42,k*.25,'YXZ');
  mesh(brow,ball,eye,k*.255,1.421,.505,.033,.04,.019);
  mesh(brow,ball,shirt,k*.286,1.482,.478,.19,.036,.025).rotation.set(0,k*.43,k*.49,'YXZ');
  mesh(brow,ball,eye,k*.048,1.186,.575,.061,.009,.011).rotation.z=-k*.31;
 }
 // Close off the hull from below. The normal deck was built to be seen from above.
 const ribs=[[-7.95,.1],[-7.35,1.87],[-6.5,2.54],[-4.9,2.86],[-3.4,2.9],[-1.7,2.9],[0,2.9],[1.7,2.9],[3.4,2.9],[5.1,2.9],[6.85,2.84],[7.16,2.57]];
 for(const k of [-1,1]){
  const hull=[],a=([z,w])=>[w*k*.83,-1.46,z],b=([z,w])=>[0,-1.46-.21*w,z];
  for(let i=1;i<ribs.length;i++){
   const l=ribs[i-1],r=ribs[i];hull.push(...a(l),...b(l),...a(r),...a(r),...b(l),...b(r));
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(hull,3));
  mesh(keel,g,basic(k<0?0x142f3c:0x092432));
 }
 mesh(keel,new T.BoxGeometry(.17,.18,11),basic(0x071c2a),0,-2.08,.61);
 const arms=[-1,1].map(sign=>{
  const hand=group(grip,'Knuckles'),upper=mesh(grip,cylinder,suit),lower=mesh(grip,cylinder,suit),cuff=mesh(grip,cylinder,shirt),elbow=mesh(grip,ball,suit);
  elbow.scale.setScalar(.119);
  mesh(hand,ball,wrist,0,0,0,.091,.074,.062);
  for(let i=0;i<4;i++)mesh(hand,ball,fur,(i-1.5)*.036,.012-.005*Math.abs(i-1.5),.029,.024,.053-i*.002,.049).rotation.x=.14;
  mesh(hand,ball,fur,-sign*.062,.04,.068,.042,.029,.049).rotation.z=.5*sign;
  const lapel=group(collar,'Fold');
  const folded=mesh(lapel,new T.BoxGeometry(.138,.19,.038),coat);folded.rotation.z=sign*.48;
  mesh(lapel,cylinder,seam,-sign*.054,.026,.024,.006,.174,.006).rotation.z=sign*.48;
  return {sign,hand,upper,lower,cuff,elbow,lapel,shoulder:v(),out:v()};
 });
 function hold(){
  const reach=smooth(.36,.66,t)*(1-smooth(3.48,3.83,t));
  grip.visible=reach>0;collar.visible=reach>.1;raiseArms(t>.42&&!immersed);
  if(!grip.visible)return;
  camera.updateWorldMatrix(true,false);ond.updateWorldMatrix(true,false);
  for(const {sign:k,hand,upper,lower,cuff,elbow,lapel,shoulder,out} of arms){
   const x=k*(.136+.006*sin(10*t)),y=-.169+.008*cos(t*11+k);
   lapel.position.set(x,y-.073-(1-reach)*.20,-.313);
   shoulder.set(k*.404,.827,.09).applyMatrix4(ond.matrixWorld);
   out.set(k*.54,.94+.15*reach,.42).applyMatrix4(ond.matrixWorld);
   hand.position.set(k*.46,.89,.58).applyMatrix4(ond.matrixWorld).lerp(temp.set(x,y,-.36).applyMatrix4(camera.matrixWorld),reach);
   hand.quaternion.copy(camera.quaternion);hand.rotateZ(k*.27);
   elbow.position.copy(shoulder).lerp(hand.position,.45).lerp(out,.52);elbow.position.y-=.075;
   span(upper,shoulder,elbow.position,.123);span(lower,elbow.position,hand.position,.097);
   span(cuff,temp.copy(elbow.position).lerp(hand.position,.69),hand.position,.098);
  }
 }
 // Rolling arm with a double line of suckers, swinging down across the bow.
 const red=solid(0x8b204a),coral=solid(0xefa180),ring=solid(0xa7324c);
 for(let j=0;j<11;j++){
  const r=.93-j*.055,z=.45+j*.79,x=.32*sin(j*.69),y=.08*j+.36*cos(j*.56);
  mesh(limb,ball,red,x,y,z,r,r,.94);
  for(const s of [-1,1]){
   mesh(limb,ball,coral,x+s*r*.36,y-r*.79,z,r*.264,.149,r*.33);
   mesh(limb,ball,ring,x+s*r*.36,y-r*.79-.087,z,r*.166,.085,r*.211);
  }
 }
 const wood=[solid(0xc68a54),solid(0x6f4935),solid(0x224761),solid(0xc7d9d5)];
 const flotsam=Array.from({length:22},(_,j)=>mesh(wreck,new T.BoxGeometry(),wood[j%4],0,0,0,.12+.08*(j%3),.047+.025*(j%2),.49+.31*(j%5)));
 // Below the surface the atmosphere is replaced by a view of the rippled
 // underside, with a moving bright patch and shafts of cold refracted light.
 const dome=mesh(sea,new T.SphereGeometry(26,32,18),new T.ShaderMaterial({
  uniforms:{clock:{value:0},depth:{value:0}},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 dir;
   void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec3 dir;uniform float clock,depth;
   float wave(vec2 p){return sin(p.x*1.36+clock*1.3+cos(p.y*1.45-clock))+cos(1.7*p.y+.56*clock+sin(p.x*.94));}
   void main(){
    vec3 d=normalize(dir);
    float h=max(.0,d.y),cone=smoothstep(.12,.93,h);
    vec2 uv=d.xz/(.28+h);float rip=wave(uv*4.0)+.38*wave(uv*12.0)+.22*wave(uv*23.0);
    float caustic=pow(max(0.,1.-abs(rip)*1.36),3.);
    float rim=smoothstep(.62,.77,h+.033*rip);
    float beams=pow(.5+.5*sin(30.*uv.y+10.*uv.x+1.2*sin(uv.y*14.+clock*.7)+clock*.25),4.);
    vec3 c=mix(vec3(.001,.011,.027),vec3(.005,.13,.174),cone);
    c+=vec3(.024,.16,.19)*(.41+.42*beams)*smoothstep(-.25,.85,d.y);
    c+=vec3(.23,.50,.48)*(rim*(.44+.125*rip+.44*caustic)+cone*.14*caustic);
    gl_FragColor=vec4(c*(1.-depth*.43),1.);
    #include <colorspace_fragment>
   }`
 }));
 dome.renderOrder=-40;dome.frustumCulled=false;
 const bubbles=new T.BufferGeometry(),coords=new T.BufferAttribute(new Float32Array(280*3),3);
 bubbles.setAttribute('position',coords);
 const motes=new T.Points(bubbles,new T.PointsMaterial({size:.026,color:0xcffbff,transparent:true,opacity:.73,depthWrite:false}));
 motes.frustumCulled=false;sea.add(motes);
 const rimGeo=new T.RingGeometry(.82,1,10),rimMat=basic(0x97d5df);
 rimMat.opacity=.55;rimMat.transparent=true;rimMat.depthWrite=false;
 const rims=Array.from({length:29},()=>mesh(sea,rimGeo,rimMat));
 const shoal=new T.BufferGeometry(),fin=basic(0x062532);
 shoal.setAttribute('position',new T.Float32BufferAttribute([
  .62,0,0,.06,.15,0,-.39,0,0,.62,0,0,-.39,0,0,.06,-.14,0,
  -.23,0,0,-.55,.17,0,-.50,0,0,-.23,0,0,-.50,0,0,-.55,-.15,0,
  .21,.095,0,-.11,.21,0,-.06,.08,0,.03,-.07,0,-.22,-.18,0,-.16,-.05,0],3));
 const fish=Array.from({length:9},()=>mesh(sea,shoal,fin));
 const hidden=[];
 function immerse(active){
  if(immersed===active)return;
  immersed=active;sea.visible=active;keel.visible=active;
  if(active){
   // Use only the submerged diorama; leave the actual boat and loose
   // timbers visible so they can be seen receding from below.
   for(const o of scene.children){
    if(o===boat||o===camera||o===sea||o===wreck||o===grip||o.isLight||!o.visible)continue;
    hidden.push(o);o.visible=false;
   }
  }else{
   for(const obj of hidden)obj.visible=true;
   hidden.length=0;
   if(scene.fog&&initial?.fog){scene.fog.color.copy(initial.fog.color);scene.fog.density=initial.fog.density}
  }
 }
 function ocean(age,sunk){
  const deep=clamp(age/3.6),side=sunk?1:-1;
  if(scene.fog){scene.fog.color.setHex(0x073044);scene.fog.density=.09+.023*deep}
  for(const obj of hidden)obj.visible=false;
  dome.position.copy(camera.position);dome.material.uniforms.clock.value=age;dome.material.uniforms.depth.value=deep;
  const waterX=camera.position.x,waterY=camera.position.y,waterZ=camera.position.z;
  for(let j=0;j<coords.count;j++){
   const q=j*2.39996,rad=.21+(j%26)*.16+age*.15;
   const x=waterX-side*(.48+.64*rad)+.33*cos(q+age),y=waterY+((j*.443+age*(.68+j%9*.17))%8)-2.9,z=waterZ+rad*sin(q)+.12*cos(3*age+q);
   coords.setXYZ(j,x,y,z);
   if(j<rims.length){
    const b=rims[j],r=(.012+j%7*.0055)*(1+.09*sin(8*age+q));
    b.position.set(x,Math.min(-.97,y),z);b.scale.set(r*1.08,r,1);b.quaternion.copy(camera.quaternion);
    b.visible=y<-.97;
   }
  }
  coords.needsUpdate=true;
  for(let i=0;i<fish.length;i++){
   const f=fish[i],q=i*1.24,scale=.63+.15*(i%4);
   f.position.set(waterX-side*(3.8+sin(q)), -4.35+.66*cos(q)+.10*sin(age*7+q),waterZ+side*(2.38*age-5+.88*sin(q*2)+.45*(i%4)));
   f.rotation.set(.06*cos(age*7+q),-side*PI*.5+.25*sin(age*8+q),-.12);
   f.scale.setScalar(scale);
  }
 }
 function deckCam(x,y,z,yaw,pitch,roll){
  camera.position.set(x,y,z);boat.localToWorld(camera.position);
  camera.rotation.set(pitch,yaw,roll,'YXZ');camera.quaternion.premultiply(boat.getWorldQuaternion(rot));
 }
 const boarding=createBoarding(T,{boat,pirate,camera,actors,poses,deckCam});
 function plunge(age,sunk){
  const side=sunk?1:-1,travel=1-Math.exp(-age*1.93),drift=age*.45;
  camera.position.set(side*((sunk?5.5:6.32)+travel*1.18+drift),-.94-travel*1.9-age*1.36,(sunk?4.45:-1.52)+age*(sunk?-.88:1.1));
  camera.rotation.set((sunk?.12:.29)+travel*(sunk?.25:.30)+.045*age,side*PI*.5-side*.07*age-(sunk?.45*(1-travel):0),
   (sunk?-.68:.42)*Math.exp(-age*1.24)+.055*sin(age*2.4),'YXZ');
  ocean(age,sunk);
 }
 function exile(){
  const a=initial,p=a.player,face=a.bearing;
  const walk=smooth(1.15,3.14,t),stride=sin(PI*walk),lift=smooth(.69,1.19,t),reach=smooth(.15,.63,t),pivot=smooth(.91,2.60,t);
  const wind=smooth(3.04,3.32,t)-smooth(3.32,3.51,t);
  const theta=turn(face,-PI*.5,pivot)+.048*stride*sin(t*10);
  const dist=1.32+.085*lift-.15*wind-.066*sin(PI*reach);
  // Carry the eye and the actor together, with a pivot around the held collar.
  const x=lerp(p.x,-2.89,walk)+.073*stride*sin(t*9.82),z=lerp(p.z,-1.52,walk)-.21*stride;
  const ox=lerp(a.actorPos.x,x-sin(theta)*dist,reach),oz=lerp(a.actorPos.z,z-cos(theta)*dist,reach);
  const bob=.082*stride*Math.abs(sin(PI*(t-1.43)/.32))+.053*sin(PI*reach);
  ond.position.set(ox-.21*smooth(3.42,3.61,t),bob,oz);
  ond.rotation.set(0,turn(a.actorRot.y,theta,smooth(0,.42,t)),.065*stride*sin(t*9.82)-.14*wind+.18*(smooth(3.31,3.57,t)-smooth(3.57,3.98,t)),'YXZ');
  if(body)body.rotation.set(0,turn(a.poseRot.y,0,smooth(0,.42,t)),0);
  if(t<3.48){
   const yank=sin(PI*clamp((t-.61)/.18)),eye=1.6+.60*lift-.105*yank+bob-.21*wind;
   deckCam(x,eye,z,turn(p.yaw,theta,smooth(0,.4,t))+.038*yank,lerp(p.pitch,Math.atan2(1.405-eye,dist)-.038,smooth(.08,.49,t))-.12*yank-.045*stride*sin(t*9.82),.045*yank+.072*stride*cos(t*9.82)+.09*wind);
  }else if(!immersed){
   const k=clamp((t-3.48)/.97);
   deckCam(-2.89-3.43*k,lerp(2.2,-.94,k)+6.17*k*(1-k),-1.52,-PI*.5+.085*sin(PI*k),lerp(-.552,.29,k)-.22*sin(PI*k),.42*k+.27*sin(PI*k));
  }else plunge(t-takes.exile.water,false);
  hold();
 }
 function sink(){
  const p=initial.player,jolt=smooth(.47,.76,t),fall=smooth(.87,2.55,t),motion=Math.exp(-Math.max(0,t-.68)*3)*jolt;
  const arc=sin(PI*fall);
  limb.position.set(-1.42,.24-.9*fall,-8.25);
  limb.rotation.set(lerp(-1.38,-.06,jolt)-.29*sin(PI*fall),.20-.14*fall,0);
  limb.visible=t<3.6;
  if(!immersed){
   const pan=smooth(0,.48,t);
   origin.set(lerp(p.x,0,pan),1.6+.75*pan,lerp(p.z,1.66,pan));boat.localToWorld(origin);
   camera.position.copy(origin).lerp(temp.set(5.5,-.94,4.45),fall);
   camera.position.z+=1.27*arc;camera.position.y+=2.15*arc+.145*motion*sin(38*t);
   camera.rotation.set(lerp(lerp(p.pitch,.48,smooth(0,.4,t))-.69*jolt-.34*arc,.12,fall)+.08*motion*sin(41*t),turn(turn(p.yaw,.014,smooth(0,.40,t)),PI*.5-.45,fall)-.19*arc,-.68*fall-.17*arc+.091*motion*cos(35*t),'YXZ');
  }else plunge(t-takes.sunk.water,true);
  wreck.visible=t>=.68;
  if(wreck.visible)flotsam.forEach((m,i)=>{
   const f=t-.68,angle=i*2.39996,r=1.28+(i%5)*.68;
   m.position.set(.54+cos(angle)*r*(1+f*.21),Math.max(-1.27-.34*f*(1+i%3),.37+f*(2+i%5)-f*f*4.2),-3.8+sin(angle)*r+f*1.13);
   m.rotation.set(f*(.75+i%4),angle+f*.32,i+f*.87);
  });
 }
 function step(dt){
  if(!id)return;
  const plan=takes[id];
  t=Math.min(plan.end,t+Math.max(0,dt));
  if(plan.end-t<1e-8)t=plan.end;
  while(cueIndex<plan.cues.length&&plan.cues[cueIndex][0]<=t+1e-8){
   const [,name,line,speaker]=plan.cues[cueIndex++];onCue(name,line,speaker);
  }
  immerse(t>=plan.water-1e-8);
  if(id==='exile')exile();else if(id==='boarded')boarding.render(t,initial.player);else sink();
  camera.updateMatrixWorld(true);
 }
 function start(key,player){
  if(!Object.hasOwn(takes,key)||id||key==='exile'&&!ond||key==='boarded'&&!boarding.prepare())return false;
  id=key;t=0;cueIndex=0;
  initial={player:{...player},parent:camera.parent,eye:camera.position.clone(),view:camera.quaternion.clone(),
   fog:scene.fog?.clone(),actorPos:ond?.position.clone(),actorRot:ond?.rotation.clone(),
   poseRot:body?.rotation.clone(),geometry:body?.geometry,
   bearing:ond?Math.atan2(player.x-ond.position.x,player.z-ond.position.z):0};
  camera.userData.deckParent=boat;scene.attach(camera);step(0);return true;
 }
 function reset(){
  if(!id)return;
  immerse(false);for(const o of props)o.visible=false;
  const a=initial;
  if(id==='boarded')boarding.reset();
  if(id==='exile'){
   raiseArms(false);ond.position.copy(a.actorPos);ond.rotation.copy(a.actorRot);
   if(body)body.rotation.copy(a.poseRot);
  }
  delete camera.userData.deckParent;(a.parent||boat).add(camera);camera.position.copy(a.eye);camera.quaternion.copy(a.view);camera.updateMatrixWorld(true);
  id='';initial=null;t=cueIndex=0;
 }
 return {start,step,reset,get active(){return !!id&&!this.done},get done(){return !!id&&t>=takes[id].end},
  get underwater(){return immersed},get time(){return t},get id(){return id}};
}
