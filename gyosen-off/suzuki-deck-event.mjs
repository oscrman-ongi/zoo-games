// Slapstick deck blocking. Both branches leave movement and fishing controls alone.
export function createSuzukiDeckEvent(T,{boat,actors,trans,onCue}){
 const cap=x=>Math.max(0,Math.min(1,x));
 const smooth=x=>{x=cap(x);return x*x*(3-2*x);};
 const mix=(a,b,k)=>a+(b-a)*k;
 let shot=null,frameMix=0;
 const eye=new T.Vector3(),look=new T.Vector3(),saved=new T.Vector3();
 const poseQ=new T.Quaternion(),targetQ=new T.Quaternion();
 const p0=new T.Vector3(),splash=new T.Vector3();
 const crest=new T.Group();crest.visible=false;boat.add(crest);
 const water=new T.MeshBasicMaterial({color:0x73bfc6,transparent:true,opacity:.72,depthWrite:false,side:T.DoubleSide});
 const foam=new T.MeshBasicMaterial({color:0xe2fbf0,transparent:true,opacity:.88,depthWrite:false});
 const strip=new T.BufferGeometry(),vertices=new Float32Array(15*18);
 const dv=new T.BufferAttribute(vertices,3);strip.setAttribute('position',dv);
 const surf=new T.Mesh(strip,water);surf.frustumCulled=false;crest.add(surf);
 const beads=[];
 for(let i=0;i<22;i++){const b=new T.Mesh(new T.SphereGeometry(.09+(i%4)*.031,7,4),foam);crest.add(b);beads.push(b);}
 function reset(){shot=null;frameMix=0;crest.visible=false;}
 function renderWave(q,sign,z,t){
  crest.visible=q>0&&q<1;
  if(!crest.visible)return;
  const lead=sign*mix(4.1,-4.9,q),h=.25+1.14*Math.sin(Math.PI*cap(q*1.14));
  let n=0;
  function v(x,y,z){dv.setXYZ(n++,x,y,z);}
  for(let i=0;i<15;i++){
   const a=z-1.77+i*.236,b=a+.237;
   const y=.82+.17*Math.sin(i*.74+t*11),j=lead+.26*Math.cos(i*.63+t*9);
   const x=j+sign*.84;
   v(x,-.37,a);v(j,h*y,a);v(j,h*(y+.09),b);v(x,-.37,a);v(j,h*(y+.09),b);v(x,-.39,b);
  }
  dv.needsUpdate=true;
  for(let i=0;i<beads.length;i++){
   const b=beads[i],p=.5+.5*Math.sin(i*1.8+t*10);
   b.position.set(lead+sign*(.25-p*.44),h*(.80+p*.32),z-1.72+i*.16);b.scale.set(.77,1.30*p+.28,.8);
  }
  water.opacity=.71*Math.sin(Math.PI*cap(q*1.10))+.13;
  foam.opacity=.89*(1-smooth((q-.69)/.31));
 }
 function pose(s,t,dt){
  if(!s.suzukiKnocked||!s.crew.suzuki.active){crest.visible=false;return {captain:false,carrier:false};}
  const c=actors.suzuki,o=actors.ondas;
  if(!shot){
   shot={start:t,from:c.position.clone(),turn:c.rotation.y,ond:o.position.clone(),ondTurn:o.rotation.y,mode:s.suzukiExileMode,impact:false,drop:false};
   // Fall along the aisle rather than across the nearby wheelhouse wall.
   shot.landZ=Math.min(2.76,shot.from.z+.49);
   shot.sign=shot.from.x<0?-1:1;
  }
  const mode=s.suzukiExileMode??shot.mode;
  const age=Math.max(t-shot.start,0), total=(mode==='wave'?2.55:3.20);
  const q=cap(1-(s.suzukiExile||0)/total), fall=smooth(age/.47), sign=shot.sign;
  p0.copy(shot.from);
  c.position.set(p0.x,.045+Math.sin(fall*Math.PI)*.11,mix(p0.z,shot.landZ,fall));
  c.rotation.set(-1.52*fall,shot.turn+.14*fall,sign*.13*fall);
  if(!shot.impact&&fall>.84){shot.impact=true;onCue?.('fall');}
  let carrier=false;
  if(mode==='ondas'&&s.crew.ondas.active){
   carrier=true;
   const near=smooth((q-.14)/.26), lift=smooth((q-.40)/.13);
   const rail=smooth((q-.52)/.29),fling=smooth((q-.82)/.18);
   const meetX=shot.from.x-sign*.39,meetZ=shot.landZ-.37,edge=sign*2.23;
   o.position.set(mix(mix(shot.ond.x,meetX,near),edge,rail),.06+Math.abs(Math.sin(q*64))*.065*(1-fling),mix(shot.ond.z,meetZ,near)-rail*.21);
   o.rotation.set(.34*Math.sin(lift*Math.PI)-.26*fling,mix(shot.ondTurn,sign*Math.PI/2-trans.ondas[3],near),-.09*rail+fling*.22);
   if(lift>.01){
    c.position.set(mix(c.position.x,o.position.x+sign*.39,lift)+sign*fling*1.25,mix(.045,.71,lift)+.66*Math.sin(fling*Math.PI)-1.86*fling*fling,mix(c.position.z,o.position.z+.26,lift));
    c.rotation.set(mix(-1.52,-1.19,lift)-fling*2.4,shot.turn+rail*.35,sign*.13+fling*.55);
   }
   crest.visible=false;
  }else{
   const wave=(q-.42)/.53;renderWave(wave,-sign,shot.landZ,t);
   const carry=smooth((q-.67)/.29);
   c.position.x+=sign*carry*(Math.abs(shot.from.x-sign*3.94));
   c.position.y+=.57*Math.sin(carry*Math.PI)-1.77*carry*carry;
   c.rotation.z+=sign*carry*2.33;
   if(!shot.wave&&q>.48){shot.wave=true;onCue?.('wave');}
  }
  if(!shot.drop&&q>.91){
   shot.drop=true;splash.set(sign*3.38,-.75,shot.landZ);boat.localToWorld(splash);onCue?.('splash',splash);
  }
  return {captain:true,carrier};
 }
 function frame(camera,s,dt){
  if(!shot||camera.parent!==boat)return;
  const active=s.suzukiKnocked&&s.suzukiExile>0&&['deck','brawl'].includes(s.phase)&&!s.end;
  frameMix=cap(frameMix+dt*(active?3.0:-3.8));
  if(frameMix<=0)return;
  const blend=smooth(frameMix)*.89, sign=shot.sign;
  saved.copy(camera.position);poseQ.copy(camera.quaternion);
  camera.position.set(-sign*.48,2.02,Math.max(-4,shot.landZ-2.55));
  look.set(mix(shot.from.x,actors.suzuki.position.x,.50),.51,shot.landZ+.08);
  boat.localToWorld(look);
  camera.lookAt(look);targetQ.copy(camera.quaternion);
  eye.copy(camera.position);camera.position.copy(saved).lerp(eye,blend);
  camera.quaternion.copy(poseQ).slerp(targetQ,blend);camera.updateWorldMatrix(true,false);
 }
 return {pose,frame,reset};
}
