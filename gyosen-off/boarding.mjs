// Garu-ojis' defeat sequence: an authored, non-graphic stage fight.
// Boat-local actor positions, absolute-time blocking, one pooled VFX bundle.
import {garuParts} from './garu-parts.mjs';
const sat=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,k)=>a+(b-a)*k;
const {PI,sin,cos,atan2}=Math;
const ease=(a,b,t)=>{const f=sat((t-a)/(b-a));return f*f*(3-2*f)};
const turn=(a,b,k)=>a+atan2(sin(b-a),cos(b-a))*k;
const cues=[
 [.18,'boardStorm'],[.66,'boardWarn','船を寄せてくる！　右舷から離れろ！','鈴木さん'],
 [.88,'boardRail'],[1.85,'boardBoot'],[2.14,'boardThreat','ぽやんとしたゆとりども😡 金目の物全部置いてゆけ💢','ガルおじ'],
 [2.65,'boardSaber'],[2.98,'boardBoot'],[3.32,'boardBoot'],[4.35,'boardSwing'],[4.47,'boardImpact'],
 [4.82,'boardWarn','下がれ、下がれ！','鈴木さん'],[5.14,'boardBoot'],
 [5.49,'boardSwing'],[5.63,'boardImpact'],[6.12,'boardFall'],
 [6.34,'boardTaunt','逃がさへん言うたやろ💢','ガルおじ'],
];
export const boardedTake={end:7.22,water:Infinity,cues};
export function createBoarding(T,{boat,pirate,camera,actors={},poses={},deckCam}){
 const captain=actors.boarder,original=actors.garu,saber=captain?.userData.saber;
 const body=captain?.children.find(o=>o.isMesh&&o!==saber),crew=['arrow','nu','ondas','suzuki'].map(name=>({name,actor:actors[name],pose:poses[name]}));
 const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),up=v(0,1),tmp=v(),p=v(),q=v(),r=v(),axisX=v(1,0,0);
 const armStart=v(),elbow=v(),handEnd=v(),liftAt=v(2.91,.81,-2.64),look=v(),cam=v(),lock=v(),claw=v();
 const geomBall=new T.SphereGeometry(1,14,9),geomPipe=new T.CylinderGeometry(1,1,1,10);
 const solid=(color,metalness=0)=>new T.MeshStandardMaterial({color,metalness,roughness:metalness?.35:.81});
 const lit=(color,opts)=>new T.MeshBasicMaterial({color,side:T.DoubleSide,...opts});
 const bronze=solid(0xa68152,.49),iron=solid(0x3b454a,.65),ropeMat=solid(0xb68b56),hilt=solid(0x462a22,.15),blade=solid(0xbcd5df,.71);
 const armMat=solid(0xd77a20),pawMat=solid(0xed8b22),cuffMat=solid(0x301a2f),gold=solid(0xe8bb56,.29);
 const group=(parent,name)=>{const g=new T.Group();g.name=name;parent.add(g);return g};
 const hooks=group(boat,'Boarding • iron hook and taut rope'),slash=group(boat,'Boarding • sabre trail'),guard=group(camera,'Boarding • player guard');
 const rig=captain?group(captain,'Garu • caftan cuffs and arms'):null;
 const cape=rig?group(rig,'Garu • windblown red coat tails'):null;
 const create=(g,geom,mat,x=0,y=0,z=0,w=1,h=1,d=1)=>{const a=new T.Mesh(geom,mat);a.position.set(x,y,z);a.scale.set(w,h,d);g.add(a);return a};
 function line(m,a,b,r){
  tmp.subVectors(b,a);m.position.copy(a).lerp(b,.5);m.scale.set(r,Math.max(.001,tmp.length()),r);
  m.quaternion.setFromUnitVectors(up,tmp.normalize());
 }
 const rope=Array.from({length:7},()=>create(hooks,geomPipe,ropeMat));
 const knot=create(hooks,geomBall,ropeMat,2.91,.80,-2.64,.096,.086,.104);
 const hookSegments=Array.from({length:10},()=>create(hooks,geomPipe,iron));
 const hookBuckle=create(hooks,geomPipe,bronze,2.94,.91,-2.64,.039,.17,.039);
 hookBuckle.rotation.z=1.19;
 const spar=create(hooks,new T.BoxGeometry(),solid(0x6f4b35),0,0,0,1,.11,.44);
 const sparBrace=Array.from({length:3},()=>create(hooks,new T.BoxGeometry(),iron,0,0,0,1,.15,.54));
 const arms=rig?[-1,1].map(side=>{
  const upper=create(rig,geomPipe,armMat),fore=create(rig,geomPipe,armMat),cuff=create(rig,geomPipe,cuffMat),braid=create(rig,geomPipe,gold);
  const joint=create(rig,geomBall,armMat,0,0,0,.13,.125,.118);
  const paw=group(rig,'Garu • fist');
  create(paw,geomBall,pawMat,0,0,0,.113,.106,.117);
  create(paw,geomBall,armMat,-side*.072,.028,.076,.056,.064,.053);
  return {side,upper,fore,joint,cuff,braid,paw};
 }):[];
 if(cape)for(const side of [-1,1]){
  const shape=new T.Shape();shape.moveTo(side*.08,.03);shape.lineTo(side*.33,.02);shape.lineTo(side*.62,-.57);shape.lineTo(side*.48,-.53);shape.lineTo(side*.37,-.64);shape.lineTo(side*.10,-.48);shape.closePath();
  const panel=create(cape,new T.ShapeGeometry(shape),new T.MeshStandardMaterial({color:0x722633,side:T.DoubleSide,roughness:.96}),0,.76,-.24);
  panel.rotation.order='YXZ';panel.userData.sign=side;
 }
 const boots=rig?[-1,1].map(s=>{
  const b=group(rig,'Garu • deck boot');
  create(b,geomBall,cuffMat,0,.057,.061,.168,.081,.192);
  create(b,geomBall,solid(0x1b1f29),0,.022,.062,.17,.032,.19);
  create(b,geomBall,gold,0,.095,.184,.092,.018,.044);
  const thigh=create(rig,geomBall,armMat);
  return {b,thigh,sign:s};
 }):[];
 const sabre=rig?group(rig,'Garu • curved sabre'):null;
 const tsuba=rig?create(sabre,new T.TorusGeometry(.091,.017,7,15,PI*1.72),bronze,0,.095,.028):null;
 if(tsuba){
  tsuba.rotation.y=PI*.5;
  create(sabre,geomPipe,hilt,0,.026,0,.037,.176,.037);
  create(sabre,geomBall,bronze,0,-.069,0,.054,.034,.049);
  create(sabre,geomBall,gold,0,.133,0,.103,.025,.051);
  const scimitar=new T.Shape();scimitar.moveTo(-.041,.138);scimitar.bezierCurveTo(-.063,.493,-.134,.784,-.30,.993);
  scimitar.bezierCurveTo(-.104,.937,.018,.633,.056,.138);scimitar.closePath();
  const edge=new T.ExtrudeGeometry(scimitar,{bevelEnabled:true,depth:.018,bevelSegments:1,steps:1,bevelSize:.005,bevelThickness:.004,curveSegments:10});
  create(sabre,edge,blade);
  const bright=new T.Shape();bright.moveTo(.035,.144);bright.bezierCurveTo(.016,.622,-.12,.934,-.30,.992);bright.bezierCurveTo(-.114,.919,-.017,.62,.015,.142);bright.closePath();
  create(sabre,new T.ShapeGeometry(bright),lit(0xaad0db),0,0,.026);
 }
 const players=[-1,1].map(side=>{
  const fist=group(guard,'Raised glove');
  create(fist,geomBall,solid(0xc8986d),0,0,0,.092,.106,.087);
  create(fist,geomPipe,solid(0x185664),.036*side,-.105,.041,.096,.231,.096).rotation.z=.25*side;
  create(fist,geomPipe,gold,0,-.064,.02,.097,.027,.097).rotation.z=.22*side;
  return {side,fist};
 });
 const strip=new T.BufferGeometry();
 const stripPos=new T.BufferAttribute(new Float32Array(13*6),3),stripColor=new T.BufferAttribute(new Float32Array(13*6),3),stripIndex=[];
 for(let j=0;j<12;j++){const a=2*j;stripIndex.push(a,a+1,a+2,a+1,a+3,a+2)}
 strip.setAttribute('position',stripPos);strip.setAttribute('color',stripColor);strip.setIndex(stripIndex);
 strip.boundingSphere=new T.Sphere(v(),14);
 const sweep=create(slash,strip,lit(0xffffff,{vertexColors:true,transparent:true,depthWrite:false,opacity:.9,toneMapped:false}));sweep.frustumCulled=false;
 const flash=new T.PointLight(0x99cfff,0,11,2),rim=new T.PointLight(0xffc17d,0,9,2);
 hooks.add(flash,rim);
 const rainlight=create(hooks,geomBall,lit(0xa4e2ff,{transparent:true,opacity:.0,depthWrite:false}),0,0,0,.041,.042,.065);
 let startStates=[],old=null,rigMesh=null,bodyOriginal=null;
 const bolt=v();
 const restore=(o,k)=>{if(!o||!k)return;o.position.copy(k.p);o.quaternion.copy(k.q);o.scale.copy(k.s);o.visible=k.visible};
 const capture=o=>o&&{p:o.position.clone(),q:o.quaternion.clone(),s:o.scale.clone(),visible:o.visible};
 function prepare(){
  if(!captain)return false;
  old={captain:capture(captain),original:capture(original),saber:capture(saber)};
  startStates=crew.map(c=>capture(c.actor));
  if(body){
   bodyOriginal=body.geometry;
   if(!rigMesh&&!bodyOriginal.index&&bodyOriginal.attributes.position.count===garuParts.count){
    // Replace only complete static limbs. Cutting by position also cut holes
    // into both cheeks and the belly where the original gloves overlap them.
    const keep=[],moving=['Arm','Boxing glove and arm','Leg -1','Leg 1'].map(k=>garuParts[k]);
    for(let j=0;j<garuParts.count;j+=3){
     if(!moving.some(([lo,hi])=>j>=lo&&j<hi))keep.push(j,j+1,j+2);
    }
    rigMesh=bodyOriginal.clone();rigMesh.setIndex(keep);
   }
   if(rigMesh)body.geometry=rigMesh;
  }
  hooks.visible=true;rig.visible=true;if(saber)saber.visible=false;if(original)original.visible=false;
  captain.visible=true;
  return true;
 }
 function reset(){
  if(old){
   restore(captain,old.captain);restore(original,old.original);restore(saber,old.saber);
   for(let i=0;i<crew.length;i++)restore(crew[i].actor,startStates[i]);
   if(body&&bodyOriginal)body.geometry=bodyOriginal;
  }
  hooks.visible=slash.visible=guard.visible=false;if(rig)rig.visible=false;
  old=null;startStates=[];
 }
 function projected(x,y,z){
  if(!pirate)return p.set(4.82,y,-3.01);
  p.set(x,y,z);pirate.localToWorld(p);return boat.worldToLocal(p);
 }
 function boardRig(t,bx,by,bz){
  const approach=ease(.72,1.30,t),join=ease(.62,1.12,t);
  const rail=projected(.25,1.78,2.08);
  bolt.copy(rail);
  if(Math.abs(rail.x-liftAt.x)>4.5)bolt.lerp(lock.set(4.39,1.70,-2.61),ease(.70,1.23,t));
  const toss=ease(.72,1.06,t);
  const knotAt=q.copy(bolt).lerp(liftAt,toss);knotAt.y+=.69*sin(PI*toss);
  knot.position.copy(knotAt);knot.visible=t>=.72;
  hookBuckle.visible=t>=.82;hookBuckle.position.copy(knotAt).add(r.set(.08,.1,-.03));
  for(let j=0;j<10;j++){
   const a=j/10*PI,b=(j+1)/10*PI;
   line(hookSegments[j],p.set(knotAt.x+.03-.16*sin(a),knotAt.y+.055+.15*cos(a),knotAt.z+.053*sin(a)),r.set(knotAt.x+.03-.16*sin(b),knotAt.y+.055+.15*cos(b),knotAt.z+.053*sin(b)),.028);
   hookSegments[j].visible=t>=.78;
  }
  for(let j=0;j<rope.length;j++){
   const a=j/rope.length,b=(j+1)/rope.length;
   function sag(a,out){
    out.copy(bolt).lerp(knotAt,a);
    out.y-=(.48-.27*join)*sin(PI*a);out.z+=.07*sin(PI*a)*(sin(t*9+5*a));
    return out;
   }
   line(rope[j],sag(a,p),sag(b,r),.027);rope[j].visible=t>=.72;
  }
  const plank=ease(1.06,1.48,t);
  spar.visible=plank>0&&bolt.distanceTo(liftAt)<5.7;
  p.copy(bolt).lerp(liftAt,plank);
  if(spar.visible){
   tmp.subVectors(p,bolt);
   spar.position.copy(bolt).lerp(p,.5).add(r.set(0,-.093,0));
   spar.scale.x=Math.max(.001,tmp.length());
   spar.quaternion.setFromUnitVectors(axisX,tmp.normalize());
   for(let j=0;j<3;j++){
    const b=sparBrace[j];b.position.copy(bolt).lerp(p,.14+.333*j).add(r.set(0,-.096,0));b.quaternion.copy(spar.quaternion);b.scale.x=.085;
   }
  }
  for(const b of sparBrace)b.visible=spar.visible;
  flash.position.set(Math.min(7,bx+2.2),by+2.6,bz-2.1);
  flash.intensity=(Math.exp(-Math.abs(t-.18)*13)+.9*Math.exp(-Math.abs(t-1.47)*14)+.51*Math.exp(-Math.abs(t-4.52)*17))*36;
  rim.position.set(bx-1.7,by+1.69,bz+1.15);rim.intensity=2+21*ease(1.2,2.10,t);
  rainlight.position.set(2.71,1.22,-2.58);
  rainlight.material.opacity=.61*Math.exp(-Math.abs(t-.88)*13)*approach;
 }
 function actorAt(t,box){
  const crossing=ease(1.25,1.83,t),run=ease(2.65,3.70,t),spin=ease(3.93,4.46,t),dash=ease(4.99,5.47,t),recover=ease(5.60,6.15,t);
  const ship=projected(.18,1.64,lerp(.91,2.08,ease(.52,1.17,t)));
  const launch=ease(.82,1.30,t);
  const crossX=lerp(ship.x,3.64,launch),crossY=lerp(ship.y,.67,launch),crossZ=lerp(ship.z,-2.70,launch);
  const pathX=lerp(1.79,.44,run)-.36*spin, pathZ=lerp(-2.46,-1.62,run)-.53*spin;
  box.x=lerp(lerp(crossX,pathX,crossing),-.17,dash)-.12*recover;
  box.y=lerp(crossY,0,crossing)+1.25*sin(PI*crossing)+.089*sin(run*PI)*Math.abs(sin((t-2.7)*10.9))+.17*sin(PI*dash);
  box.z=lerp(crossZ,lerp(pathZ,-3.63,dash),crossing)+.15*recover;
  box.facing=turn(-PI*.5,-2.19,ease(1.42,2.15,t));
  box.facing=turn(box.facing,-1.11,run);
  box.facing=turn(box.facing,.24,spin)-.47*sin(PI*spin);
  box.facing=turn(box.facing,PI,ease(4.57,4.97,t))+.26*sin(PI*dash);
  box.lean=lerp(-.09,.30,sin(PI*crossing))+.15*sin(PI*run)+.12*sin(PI*dash)-.29*(ease(5.49,5.66,t)-ease(5.66,6.05,t));
  box.bank=.16*sin(PI*crossing)-.11*sin(PI*spin)+.10*sin(dash*9)*sin(PI*dash);
 }
 const box={},slashAt=(t,a,b)=>ease(a,b,t),cut1=t=>slashAt(t,4.30,4.51),cut2=t=>slashAt(t,5.46,5.67);
 function swordPose(t,hand,tip){
  const draw=ease(2.24,2.72,t),first=cut1(t),second=cut2(t),charge=ease(5.21,5.45,t)-second;
  const theta=lerp(-1.10,1.53,first)+.72*charge-2.76*second+.32*ease(5.75,6.28,t);
  const layer=.88+.26*sin(first*PI)+.28*charge-.20*second;
  hand.set(.43*cos(theta)-.083,.72+.28*draw+.18*charge-.14*second,.22+.35*draw+.19*sin(PI*first)+.27*sin(PI*second));
  const dir=r.set(sin(theta),layer,.23+(.83-.17*layer)*cos(theta));
  dir.normalize();tip.copy(hand).addScaledVector(dir,1.03);
 }
 function motion(t){
  const headRaise=ease(1.27,1.69,t),land=ease(1.20,1.83,t),stride=ease(2.68,3.71,t),dash=ease(5.01,5.48,t);
  const brace=ease(1.17,1.40,t)-ease(1.55,1.77,t);
  if(cape)for(const c of cape.children){
   const s=c.userData.sign;c.rotation.set(-.82*sin(PI*land)-.37*sin(PI*dash)-.26*sin(t*7.7+s),s*(.37+.26*sin(t*5.2)),s*(.09+.10*sin(t*9.3+s)),'YXZ');
  }
  for(const {b,thigh,sign:s} of boots){
   const step=sin((t-2.52)*12.4+s*PI*.5)*sin(PI*stride),climb=sin(PI*land);
   b.position.set(.232*s,Math.max(0,step*.118)+climb*(s<0?.40:.15),.033+step*.17+climb*(s<0?.26:-.24));
   b.rotation.set(-.49*climb*s+.23*step, .11*s,-.13*step);
   // Rounded hips stay connected as each deck boot rises independently.
   p.set(.205*s,.415,-.035);q.copy(b.position);q.y+=.092;
   thigh.position.copy(p).lerp(q,.52);
   thigh.scale.set(.153,p.distanceTo(q)*.5+.075,.16);
   thigh.quaternion.setFromUnitVectors(up,tmp.subVectors(p,q).normalize());
  }
  swordPose(t,p,q);
  if(sabre){
   sabre.position.copy(p);
   sabre.quaternion.setFromUnitVectors(up,r.subVectors(q,p).normalize());
   sabre.rotateY(-.80);
   sabre.visible=t>=2.49;
  }
  for(const limb of arms){
   const sign=limb.side;
   armStart.set(sign*.274,.856+.032*headRaise,-.015);
   if(sign>0){handEnd.copy(p);if(!sabre?.visible)handEnd.set(.48,.58,.25);}
   else handEnd.set(-.46,.54+.12*sin(PI*stride),.22+.10*sin(PI*dash));
   if(brace>.0001){
    claw.set(liftAt.x,liftAt.y+.09,liftAt.z+.21*sign);
    boat.localToWorld(claw);captain.worldToLocal(claw);handEnd.lerp(claw,brace);
   }
   elbow.copy(armStart).lerp(handEnd,.47).add(r.set(.12*sign,-.074,-.055));
   limb.joint.position.copy(elbow);
   line(limb.upper,armStart,elbow,.117);line(limb.fore,elbow,handEnd,.093);
   line(limb.cuff,r.copy(elbow).lerp(handEnd,.67),handEnd,.099);
   line(limb.braid,r.copy(elbow).lerp(handEnd,.86),q.copy(elbow).lerp(handEnd,.92),.103);
   limb.paw.position.copy(handEnd);limb.paw.rotation.z=sign*.27;
  }
 }
 function trails(t){
  const beat=t>5.40?5.46:4.30,f=ease(beat-.02,beat+.12,t),out=ease(beat+.12,beat+.42,t);
  slash.visible=f>0&&out<1;
  if(!slash.visible)return;
  for(let i=0;i<=12;i++){
   const k=i/12,time=lerp(Math.max(beat,t-.22),Math.min(t,beat+.21),k);
   actorAt(time,arcBox);swordPose(time,p,q);q.sub(p);
   const twist=arcBox.facing,c=cos(twist),s=sin(twist);
   for(let k2=0;k2<2;k2++){
    const d=k2?.985:lerp(.80,.97,out);
    const x=p.x+q.x*d,y=p.y+q.y*d,z=p.z+q.z*d;
    stripPos.setXYZ(i*2+k2,arcBox.x+x*c+z*s,arcBox.y+y,arcBox.z+z*c-x*s);
    const g=(k2?.85:.46)*lerp(.33,1,k);
    stripColor.setXYZ(i*2+k2,.47*g,.79*g,g);
   }
  }
  sweep.material.opacity=.92*f*(1-out);
  stripPos.needsUpdate=stripColor.needsUpdate=true;
 }
 const arcBox={};
 function moveCrew(t){
  crew.forEach(({name,actor,pose},i)=>{
   const old=startStates[i];if(!actor||!old?.visible)return;
   const retreat=ease(1.90+i*.14,3.96+i*.071,t),hit=4.43+.065*i,stumble=ease(hit,hit+.48,t),land=ease(hit+.19,hit+.59,t);
   const a=old.p,scatter=ease(.55+i*.16,1.48+i*.23,t);
   const x=lerp(a.x,-1.0+.43*i,retreat)-.55*scatter*(1-retreat);
   const z=lerp(a.z,.13+.68*i,retreat)+(i===0?3.9:i===1?1.26:.49)*scatter*(1-retreat);
   let w=Math.abs(sin(13*(t-i*.4)))*.075*sin(PI*retreat);
   actor.visible=true;
   actor.position.set(x-.90*stumble,lerp(a.y,.042,retreat)+w+.42*sin(PI*stumble)+.37*land,z+(i%2===0?.88:.28)*stumble);
   actor.rotation.set(.05*sin(t*12)*sin(PI*retreat)-.38*land,atan2(box.x-x,box.z-z)-(pose?.rotation.y||0)+.54*land,(i%2===1?1:-1)*(.13*sin(PI*retreat)+1.37*land),'YXZ');
  });
 }
 function render(t,player){
  if(!old||!captain)return;
  actorAt(t,box);
  captain.visible=true;captain.position.set(box.x,box.y,box.z);
  captain.rotation.set(box.lean,box.facing,box.bank,'YXZ');
  boardRig(t,box.x,box.y,box.z);motion(t);trails(t);moveCrew(t);
  if(original)original.visible=false;
  const power=ease(5.59,5.80,t),fall=ease(5.73,6.16,t);
  let sway,roll;
  if(t<2.48){
   const pan=ease(.0,.88,t),target=ease(.65,1.34,t),lean=ease(1.53,1.91,t);
   cam.set(lerp(player.x,-.61,pan),lerp(1.57,1.50+.17*lean,pan),lerp(player.z,-4.39,pan));
   const sail=projected(.05,3.42,.89);
   look.copy(sail).lerp(lock.set(box.x,box.y+1.29,box.z),target);
   sway=turn(player.yaw,atan2(cam.x-look.x,cam.z-look.z),pan);
   roll=.082*pan-.123*lean+.10*(ease(1.78,1.91,t)-ease(1.91,2.14,t));
   const pitch=lerp(player.pitch,atan2(look.y-cam.y,Math.hypot(look.x-cam.x,look.z-cam.z)),pan);
   deckCam(cam.x,cam.y,cam.z,sway,pitch,roll);
  }else if(t<4.87){
   const lookAhead=ease(3.71,4.42,t),beat=ease(4.28,4.47,t)-ease(4.47,4.77,t);
   cam.set(lerp(-.73,-1.94,lookAhead),lerp(1.44,1.56,lookAhead)+.052*beat,lerp(-3.96,-1.97,lookAhead));
   look.set(lerp(box.x,-.50,lookAhead*.55),lerp(1.36,1.07,lookAhead),lerp(box.z,1.64,lookAhead*.54));
   sway=atan2(cam.x-look.x,cam.z-look.z);
   roll=.085+.12*sin(PI*lookAhead)-.15*beat;
   deckCam(cam.x,cam.y,cam.z,sway,atan2(look.y-cam.y,Math.hypot(look.x-cam.x,look.z-cam.z)),roll);
  }else{
   const pull=ease(4.90,5.52,t),settle=ease(6.12,6.37,t);
   cam.set(-.26-.091*pull-.44*power,1.60+.025*sin(t*9)-.37*power-1.01*fall+.066*sin(PI*settle),-4.93-.62*power-.24*fall);
   look.set(box.x,box.y+1.40+.15*power,box.z);
   sway=atan2(cam.x-look.x,cam.z-look.z)-.38*power+.20*fall;
   roll=.027*cos(t*8)+.54*power+.66*fall;
   const pitch=atan2(look.y-cam.y,Math.hypot(look.x-cam.x,look.z-cam.z))-.30*power+.18*fall;
   deckCam(cam.x,cam.y,cam.z,sway,pitch,roll);
  }
  const br=ease(5.12,5.52,t)*(1-ease(5.58,5.79,t)),flop=ease(5.63,5.85,t);
  guard.visible=br>.001;
  for(const {side,fist} of players){
   fist.position.set(side*(.231-.091*br+.13*flop),-.41+br*.29-.12*flop,-.49+.033*sin(t*12)+.14*flop);
   fist.rotation.set(-.58+.84*br,side*.241,-side*.31);
  }
 }
 reset();
 return {prepare,reset,render};
}
