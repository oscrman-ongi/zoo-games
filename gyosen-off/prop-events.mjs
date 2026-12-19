import {DECK_SECTIONS,deckWidth} from './deck-targets.mjs';
import {cabinWallAt} from './cabin-supply.mjs';

const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x));
const step=(a,b,x)=>clamp((x-a)/(b-a));
const smooth=(a,b,x)=>{const q=step(a,b,x);return q*q*(3-2*q);};
const mix=(a,b,x)=>a+(b-a)*x;
const turn=(a,b,x)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*x;
const tau=Math.PI*2;
const sea=-.88;
const tvBurst=1.32,tvSplash=2.14,tvSize=.57;
const tvOutset=1.73,tvAft=.91;
const tvWaterPoint=(x,z,side)=>({x:side*(Math.max(Math.abs(x),deckWidth(clamp(z,-5.8,1.7)))+tvOutset),z:z+tvAft});
export const propCueTimes=Object.freeze({
 tv:Object.freeze([[.06,'tvAccept'],[tvBurst,'tvPop'],[tvSplash,'propSplash']].map(Object.freeze)),
 camera:Object.freeze([[.05,'cameraToss'],[.65,'propSplash'],[.89,'nuDive'],[1.46,'propSplash']].map(Object.freeze))
});

// Find the actual crossing of the deck outline rather than assuming every
// throw is broadside; a throw up the forward alley can lead to a bow dive.
export function cameraRailRoute(x,z,landX,landZ,side){
 const dx=landX-x,dz=landZ-z,d=Math.hypot(dx,dz),ux=d>.001?dx/d:side,uz=d>.001?dz/d:0;
 const front=DECK_SECTIONS[0][0],back=DECK_SECTIONS.at(-1)[0];
 const inDeck=(X,Z)=>Z>front&&Z<back&&Math.abs(X)<deckWidth(Z);
 let lo=0,hi=0,blocked=false;
 for(let i=1;i<=Math.max(1,Math.ceil(d/.06));i++){
  hi=Math.min(d,i*.06);
  const X=x+ux*hi,Z=z+uz*hi;
  if(cabinWallAt(X,Z,.08))blocked=true;
  if(!inDeck(X,Z))break;
  lo=hi;
 }
 if(blocked||Math.abs(hi-lo)<1e-6){
  const outZ=clamp(z,-5.8,1.7),sgn=landX<-.05?-1:landX>.05?1:side;
  return {inX:sgn*(deckWidth(outZ)-.32),inZ:outZ,outX:sgn*(deckWidth(outZ)+1.06),outZ,facing:sgn*Math.PI*.5};
 }
 for(let i=0;i<16;i++){
  const m=(lo+hi)*.5;
  if(inDeck(x+ux*m,z+uz*m))lo=m;else hi=m;
 }
 const edge=(lo+hi)*.5;
 const enter=Math.max(0,edge-.34),exit=edge+clamp(d-edge,.56,1.32);
 return {inX:x+ux*enter,inZ:z+uz*enter,outX:x+ux*exit,outZ:z+uz*exit,facing:Math.atan2(ux,uz)};
}
// Boat-local choreography. All times are replayable directly, independent of frame rate.
export function propMotion(kind,t,{x,z,side=1,landX,landZ,railRoute}){
 const sign=side<0?-1:1, launchZ=clamp(z,-5.8,1.7);
 const rail=sign*deckWidth(launchZ), lip=rail+sign*.24;
 if(kind==='tv'){
  const q=step(tvBurst,tvSplash,t),drift=Math.max(0,t-tvSplash);
  const excited=1-smooth(1.12,tvBurst,t),out=tvWaterPoint(x,z,sign);
  // Abrupt, high-speed take-off on the pop. Cross the ship rail airborne
  // and descend through the same water point that drives the splash cue.
  const travel=q*(1.62-.62*q),pitchKick=smooth(0,.22,q),roll=sign*2.84*q;
  return {
   x:mix(x,out.x,travel)+sign*drift*.96,
   y:t<tvBurst?Math.max(0,Math.sin((t-.25)*12))*.09*excited*smooth(.18,.42,t):
    t<tvSplash?9.75*q*(1-q)+(sea-.48)*q*q:
     sea-.48+.08*Math.sin(drift*6.2)+.05*Math.sin(drift*15),
   z:mix(z,out.z,travel)+drift*4.1,
   facing:t<tvBurst?null:sign*Math.PI*.5,
   lean:t<tvBurst?-.09*excited:
    t<tvSplash?pitchKick*mix(-.53,.51,q):.51+.12*Math.sin(drift*6.2),
   bank:t<tvBurst?Math.sin(t*12)*.055*excited:
    t<tvSplash?roll:mix(sign*2.84,sign*(.34+.3*Math.sin(drift*4.5)),smooth(0,.27,drift)),
  };
 }
 const leg=smooth(.24,.88,t),jump=step(.88,1.46,t),drift=Math.max(0,t-1.46);
 const targetX=Number.isFinite(landX)?landX:lip+sign*1.77;
 const targetZ=Number.isFinite(landZ)?landZ:launchZ-.46;
 const r=railRoute||cameraRailRoute(x,z,targetX,targetZ,sign);
 const gap=Math.hypot(targetX-r.outX,targetZ-r.outZ),grab=smooth(0,Math.max(.35,Math.min(1.27,gap*.17)),drift);
 const swim=Math.atan2(targetX-r.outX,targetZ-r.outZ);
 return {
  x:t<.88?mix(x,r.inX,leg):t<1.46?mix(r.inX,r.outX,jump):mix(r.outX,targetX,grab)+sign*drift*.51,
  y:t<.88?Math.abs(Math.sin(t*23))*.125*smooth(.22,.40,t):
   t<1.46?mix(0,sea-.57,jump*jump)+1.03*Math.sin(Math.PI*jump):sea-.57+.112*Math.sin(drift*6.2),
  z:t<.88?mix(z,r.inZ,leg):t<1.46?mix(r.inZ,r.outZ,jump):mix(r.outZ,targetZ+(.15*grab),grab)+drift*4.25,
  facing:t<1.46?r.facing:turn(r.facing,gap>.2?swim:r.facing,smooth(0,.40,drift)),
  lean:t<.88?.28-Math.sin(t*23)*.07:t<1.46?mix(.20,1.41,jump):.92+.11*Math.sin(drift*5.7),
  bank:t<.88?Math.sin(t*21)*.13:t<1.46?sign*jump*.20:sign*(.24+.10*Math.sin(drift*4)),
 };
}

export function createPropEvents(T,{boat,actors={},poses={},trans={},onCue=()=>{}}){
 const V=(...p)=>new T.Vector3(...p);
 const sceneUp=V(0,1,0);
 const mat=(c,r=.57,m=.06)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m});
 const lit=(c)=>new T.MeshBasicMaterial({color:c});
 const caseBlue=mat(0x286066,.54,.16),caseDark=mat(0x182b31,.75),face=mat(0xc2ac81,.62,.13),
 satin=mat(0x586668,.31,.38),knurl=mat(0x303d40,.76),glass=mat(0x284048,.31,.27),
 glint=lit(0x547079),black=mat(0x102229,.81),rust=mat(0x8f4731,.54), gold=mat(0xd3a15b,.35,.42),
 tint=mat(0x124c68,.28,.22),cameraBlue=mat(0x253c4c,.46,.12),ivory=lit(0xe9e1c7),
 split=lit(0x101a22),shard=lit(0x9ab6bb),strapMat=mat(0x9b532c,.90);
 const attach=(g,geo,m,x=0,y=0,z=0)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o;};
 const box=(g,m,x,y,z,w,h,d)=>attach(g,new T.BoxGeometry(w,h,d),m,x,y,z);
 const sphere=(g,m,x,y,z,a,b=a,c=a)=>{const o=attach(g,new T.SphereGeometry(1,12,8),m,x,y,z);o.scale.set(a,b,c);return o;};
 const cyl=(g,m,x,y,z,r,h,n=24)=>{const o=attach(g,new T.CylinderGeometry(r,r,h,n),m,x,y,z);o.rotation.x=Math.PI*.5;return o;};
 function segment(g,a,b,r,m,n=6){
  const p=V(...a),q=V(...b),d=q.clone().sub(p);
  const o=attach(g,new T.CylinderGeometry(r,r,d.length(),n),m);
  o.position.copy(p).lerp(q,.5);o.quaternion.setFromUnitVectors(sceneUp,d.normalize());return o;
 }
 function roundedBox(g,m,x,y,z,w,h,d,r){
  const shape=new T.Shape(); const a=-w*.5,b=-h*.5;
  shape.moveTo(a+r,b);shape.lineTo(a+w-r,b);shape.quadraticCurveTo(a+w,b,a+w,b+r);
  shape.lineTo(a+w,b+h-r);shape.quadraticCurveTo(a+w,b+h,a+w-r,b+h);
  shape.lineTo(a+r,b+h);shape.quadraticCurveTo(a,b+h,a,b+h-r);
  shape.lineTo(a,b+r);shape.quadraticCurveTo(a,b,a+r,b);
  return attach(g,new T.ExtrudeGeometry(shape,{depth:d,curveSegments:4,bevelEnabled:false}),m,x,y,z-d*.5);
 }
 function makeTV(){
  const g=new T.Group();g.name='ひび割れたブラウン管';
  roundedBox(g,caseBlue,0,.298,-.04,.70,.51,.362,.064);
  roundedBox(g,caseDark,0,.299,.128,.703,.517,.068,.061);
  roundedBox(g,face,0,.291,.174,.650,.457,.023,.035);
  roundedBox(g,knurl,-.078,.299,.192,.484,.374,.031,.043);
  roundedBox(g,glass,-.078,.300,.216,.421,.316,.014,.046);
  const shine=sphere(g,glass,-.078,.300,.217,.209,.150,.027);
  shine.name='bulged screen';
  for(let i=0;i<3;i++) box(g,i===0?glint:glass,-.182+i*.02,.410-i*.019,.235,.104-i*.015,.006,.002);
  const glassZ=(x,y)=>.218+.027*Math.sqrt(Math.max(0,1-((x+.078)/.21)**2-((y-.30)/.158)**2));
  const fractures=[
   [[-.238,.425],[-.185,.388],[-.143,.367],[-.127,.329],[-.048,.283],[.008,.216]],
   [[-.143,.367],[-.181,.348],[-.205,.312],[-.245,.295]],
   [[-.127,.329],[-.094,.372],[-.068,.392],[-.073,.441]],
   [[-.048,.283],[-.018,.295],[.008,.291],[.101,.330]],
   [[-.048,.283],[-.076,.257],[-.088,.213],[-.075,.181]],
   [[-.048,.283],[.016,.255],[.052,.259],[.090,.243]],
  ];
  for(const line of fractures){
   for(let n=1;n<line.length;n++){const [a,b]=line.slice(n-1,n+1);
    segment(g,[a[0],a[1],glassZ(...a)+.003],[b[0],b[1],glassZ(...b)+.003],n===1?.0065:.0036,split);
    segment(g,[a[0],a[1]+.005,glassZ(...a)+.006],[b[0],b[1]+.005,glassZ(...b)+.006],.00145,shard);
   }
  }
  for(const [y,r] of [[.400,.041],[.303,.030]]){
   cyl(g,caseDark,.220,y,.198,r+.007,.033,20);cyl(g,satin,.220,y,.219,r,.018,18);
   box(g,ivory,.220,y+.011,.230,.0045,r*.46,.003);
  }
  for(let j=0;j<5;j++) box(g,caseDark,.196+j*.014,.207,.189,.005,.049,.007);
  sphere(g,rust,.247,.135,.196,.009,.009,.006);
  for(const x of [-.213,.215])for(const z of [-.132,.120]) box(g,caseDark,x,.028,z,.131,.055,.082);
  for(let j=0;j<5;j++) box(g,knurl,-.23+j*.047,.559,-.070,.024,.008,.092);
  roundedBox(g,caseDark,.004,.582,-.034,.248,.031,.085,.009);
  return g;
 }
 function makeCamera(){
  const g=new T.Group();g.name='ヌーさんのカメラ';
  roundedBox(g,cameraBlue,0,.128,-.027,.402,.239,.140,.037);
  roundedBox(g,black,-.116,.125,-.079,.178,.216,.100,.033);
  roundedBox(g,satin,0,.207,-.028,.392,.074,.141,.019);
  roundedBox(g,black,.032,.248,-.036,.118,.071,.103,.013);
  roundedBox(g,tint,.031,.254,-.095,.079,.034,.014,.006);
  cyl(g,black,.025,.132,.060,.110,.073);cyl(g,knurl,.025,.132,.104,.101,.042);
  cyl(g,satin,.025,.132,.130,.084,.012);cyl(g,caseBlue,.025,.132,.139,.071,.014);
  sphere(g,tint,.025,.132,.145,.061,.061,.023);
  sphere(g,glint,.005,.151,.160,.024,.009,.005);
  const bezel=new T.Mesh(new T.TorusGeometry(.087,.0042,7,24),gold);bezel.position.set(.025,.132,.136);g.add(bezel);
  box(g,ivory,-.128,.210,.051,.041,.013,.006);
  const button=attach(g,new T.CylinderGeometry(.024,.025,.012,16),rust,-.125,.249,-.013);
  button.rotation.y=.08;
  for(const x of [-.195,.195]) {
   const lug=attach(g,new T.TorusGeometry(.024,.0049,6,12),satin,x,.164,-.009);
   lug.rotation.y=1.17;
  }
  const strap=new T.CatmullRomCurve3([V(-.200,.16,-.02),V(-.252,.051,-.115),V(-.179,.019,-.172),V(-.02,.017,-.238),V(.15,.026,-.222),V(.222,.051,-.121),V(.198,.163,-.021)]);
  attach(g,new T.TubeGeometry(strap,18,.012,6,false),strapMat).name='camera strap';
  return g;
 }
 const models={tv:makeTV(),camera:makeCamera()};
 models.tv.scale.setScalar(tvSize);
 const flights={tv:models.tv.clone(true),camera:models.camera.clone(true)};
 const fx=new T.Group();fx.name='Deck prop animation effects';boat.add(flights.tv,flights.camera,fx);
 const colors={
  spark:lit(0xffcf5c),oops:lit(0xff8ca2),cold:lit(0xa7eaff),foam:lit(0xdbfeff),white:lit(0xffe9bc),light:lit(0x8fdef8)
 };
 const flash=sphere(fx,colors.white,0,0,0,.15);
 const smokeM=mat(0x626d79,.98,0);
 const sparks=Array.from({length:11},(_,i)=>attach(fx,new T.OctahedronGeometry(1),i%3===0?colors.oops:colors.spark));
 const smoke=Array.from({length:7},()=>sphere(fx,smokeM,0,0,0,1));
 const gustFlash=lit(0xc7f2ee);
 const rush=Array.from({length:6},()=>{
  const o=attach(fx,new T.CylinderGeometry(.19,.98,1,5),gustFlash);
  o.rotation.z=-Math.PI*.5;
  return o;
 });
 const tears=Array.from({length:6},()=>sphere(fx,colors.cold,0,0,0,1));
 const splash=Array.from({length:12},(_,i)=>sphere(fx,i%3===0?colors.light:colors.foam,0,0,0,1));
 const bubbles=Array.from({length:6},()=>sphere(fx,colors.foam,0,0,0,1));
 const impactCoords=V(),propPos=V(),happy=V(),focus=V();
 const all=[flash,...sparks,...smoke,...rush,...tears,...splash,...bubbles];
 let run=null,queued=null,last=-1,hasFocus=false;
 function point(p,x,y,z){
  if(p?.isVector3)return p.clone();
  if(Array.isArray(p))return V(...p);
  if(p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Number.isFinite(p.z))return V(p.x,p.y,p.z);
  return V(x,y,z);
 }
 function begin(kind,{from,land}={}){
  if(!(kind in models))return false;
  queued={kind,from:from?point(from):null,land:land?point(land):null};
  return true;
 }
 function hide(){
  flights.tv.visible=flights.camera.visible=false;
  for(const o of all)o.visible=false;
  hasFocus=false;
 }
 function clearActive(){hide();run=null;last=-1;}
 function reset(){
  if(run){
   const {actor,seed,angle}=run;
   if(actor){actor.position.copy(seed);actor.rotation.copy(angle);}
  }
  clearActive();queued=null;
 }
 hide();
 function setup(e){
  const kind=e.kind,id=kind==='tv'?'ondas':'nu',actor=actors[id],home=trans[id]||[id==='nu'?1.45:-1.50,0,-.7,0];
  if(!actor)return null;
  const seed=actor.position.clone(),angle=actor.rotation.clone();
  const supplied=queued?.kind===kind?queued:null;queued=null;
  const sign=e.side<0?-1:1;
  const z=clamp(seed.z,-5.8,1.7),edge=deckWidth(z);
  const from=supplied?.from||point(null,seed.x-sign*.3,1.19,seed.z+.62);
  const land=supplied?.land||point(null,sign*(edge+1.77),sea,z-.46);
  land.y=sea;
  const railRoute=kind==='camera'?cameraRailRoute(seed.x,seed.z,land.x,land.z,sign):null;
  return {kind,id,actor,seed,angle,home,from,land,side:sign,z,edge,railRoute};
 }
 function pose(s,t,dt){
  const e=s?.deckPropEvent;
  if(!e||!(e.kind in models)){
   if(run)clearActive();
   return null;
  }
  const now=e.t??0;
  if(!run||run.kind!==e.kind||now+1e-4<last){
   clearActive();run=setup(e);
  }
  if(!run)return null;
  const {kind,id,actor,seed,angle,home,from,land,side,z,edge,railRoute}=run;
  for(const o of all)o.visible=false;
  const o=flights[kind];o.visible=true;
  const tv=kind==='tv', route=propMotion(kind,now,{x:seed.x,z:seed.z,side,landX:land.x,landZ:land.z,railRoute});
  const look=(tv?Math.atan2(from.x-seed.x,from.z-seed.z):route.facing)-home[3];
  const face=route.facing==null?look:route.facing-home[3];
  actor.visible=true;
  actor.position.set(route.x,route.y+(1-smooth(0,.22,now))*seed.y,route.z);
  actor.rotation.set(
   mix(angle.x,route.lean,smooth(0,.24,now)),
   turn(angle.y,tv&&now>1.32?turn(look,face,smooth(tvBurst,1.56,now)):face,smooth(0,.33,now)),
   mix(angle.z,route.bank,smooth(.05,.27,now))
  );
  if(tv){
   const out=tvWaterPoint(seed.x,seed.z,side);
   const received=smooth(0,.35,now),joy=smooth(.39,.59,now)*(1-smooth(1.04,tvBurst,now));
   const yaw=look+home[3],dx=Math.sin(yaw),dz=Math.cos(yaw);
   happy.set(seed.x+dx*.55,1.09+route.y+joy*.13,seed.z+dz*.55);
   propPos.copy(from).lerp(happy,received);propPos.y+=.16*Math.sin(Math.PI*received);
   impactCoords.set(seed.x+dx*.55,1.10,seed.z+dz*.55);
   const wobble=joy*.055*Math.sin(now*20);
   o.rotation.set(wobble*.5,yaw+Math.PI+wobble,wobble);
   if(now>=tvBurst){
    const u=step(tvBurst,1.98,now);
    propPos.set(impactCoords.x-side*u*1.56,impactCoords.y+1.35*Math.sin(Math.PI*u)-u*1.64,impactCoords.z+u*.38);
    o.rotation.set(u*9.6,yaw+u*4.9,side*u*6.7);
    o.visible=now<1.95;
    stagePuff(now-tvBurst,impactCoords);
    for(let i=0;i<rush.length;i++){
     const ago=.035+i*.022,age=now-tvBurst-ago;
     if(age<=0||age>.36)continue;
     const at=propMotion('tv',now-ago,{x:seed.x,z:seed.z,side});
     const streak=rush[i], envelope=smooth(0,.033,age)*(1-smooth(.10,.36,age));
     streak.visible=true;
     streak.position.set(at.x-side*(.65+i*.039),at.y+.64+(i%3)*.32,at.z+((i*7)%5-2)*.12);
     streak.rotation.z=side*(-Math.PI*.5+.25+.15*Math.sin(i*2.4));
     streak.scale.set(.026*envelope,(.67+i*.047)*envelope,.023*envelope);
    }
   }
   if(now>1.53){
    const drift=Math.max(0,now-tvSplash);
    const yawFace=actor.rotation.y+home[3];
    for(let i=0;i<tears.length;i++){
     const q=(now*2.6+i*.37)%1.0,k=i%2?1:-1;
     const b=tears[i];
     b.visible=now<3.64&&q<.75;
     b.position.set(route.x+.34*Math.sin(yawFace)+k*(.20+.24*q),
       route.y+(drift>0?1.08:1.54)-q*.67,route.z+.29*Math.cos(yawFace)+q*.25);
     b.scale.set(.022+.014*(1-q),.046*(1+q),.022);b.rotation.z=k*q*.35;
    }
   }
   water(now-tvSplash,out.x,out.z,true);
  }else {
   const flight=step(0,.65,now),drift=Math.max(0,now-1.46);
   propPos.copy(from).lerp(land,flight);
   propPos.y+=1.05*Math.sin(Math.PI*flight);
   if(now>=.65){
    propPos.y=sea+.15+.064*Math.sin((now-.65)*9);
    propPos.z+=smooth(.65,1.46,now)*.17+drift*4.22;
    propPos.x+=side*drift*.46;
   }
   o.rotation.set(flight*5.4+.22*Math.sin(now*9)*flight,side*flight*2.85,.21*Math.sin(now*8)*flight);
   if(now>=1.46){o.rotation.x=-.14+.30*Math.sin(now*6);o.rotation.z=.12*Math.sin(now*8);}
   const landed=now<1.46;
   water(landed?now-.65:now-1.46,landed?land.x:railRoute.outX,landed?land.z:railRoute.outZ,!landed);
  }
  o.position.copy(propPos);
  if(tv&&now<tvBurst)focus.set(happy.x,happy.y+.17,happy.z);
  else if(!tv&&now<.66)focus.copy(propPos);
  else focus.set(route.x,route.y+(now<(tv?tvSplash:1.46)?1.08:.81),route.z);
  hasFocus=true;
  for(const [at,cue] of propCueTimes[kind])if(last<at&&now>=at){
   let v=propPos.clone();
   if(cue==='tvPop')v.copy(impactCoords);
   if(cue==='propSplash'){
    if(tv){const where=tvWaterPoint(seed.x,seed.z,side);v.set(where.x,sea,where.z);}
    else v=at>1?V(railRoute.outX,sea,railRoute.outZ):V(land.x,sea,land.z);
   }
   if(cue==='nuDive')v.set(route.x,.66,route.z);
   onCue(cue,boat.localToWorld(v),id);
  }
  last=now;
  return id;
 }
 function stagePuff(age,p){
  const q=step(0,.68,age);
  if(q<=0||q>=1)return;
  if(age<.155){
   const u=age/.155;
   flash.visible=true;flash.position.copy(p);flash.scale.setScalar(.10+Math.sin(Math.PI*u)*.24);
  }
  for(let i=0;i<sparks.length;i++){
   const a=i*2.39987, v=.63+(i%4)*.25,o=sparks[i];
   o.visible=true;o.position.set(p.x+Math.cos(a)*q*v,p.y+(.48+(i%5)*.32)*q-q*q*1.1,p.z+Math.sin(a)*q*v);
   o.rotation.set(a+age*6,a*2,age*-7);o.scale.set(.034*(1-q),(.112+(i%3)*.041)*(1-q),.034*(1-q));
  }
  for(let i=0;i<smoke.length;i++){
   const a=i*tau/smoke.length,u=step(.04+i*.018,.72,age),o=smoke[i];
   if(u<=0||u>=1)continue;
   const r=(.045+u*.30)*(1-.28*u)*(1-smooth(.75,1,u));
   o.visible=true;o.position.set(p.x+Math.cos(a)*(u*.43+.02),p.y+.12+u*(.97+(i%3)*.11),p.z+Math.sin(a)*(u*.32+.02));
   o.scale.setScalar(r);
  }
 }
 function water(age,x,z,large){
  if(age<0||age>2.25)return;
  const q=step(0,.58,age),m=large?1.12:.48;
  for(let i=0;i<splash.length;i++){
   const a=i*2.39987, v=m*(.55+(i%4)*.22),o=splash[i];
   if(q>=1)continue;
   o.visible=true;o.position.set(x+Math.cos(a)*v*q,sea+Math.sin(Math.PI*q)*m*(.44+(i%4)*.15),z+Math.sin(a)*v*q+q*.43);
   const r=(1-q)*.049*m;o.scale.set(r,r*2.4,r);o.rotation.z=Math.sin(a)*q;
  }
  for(let i=0;i<bubbles.length;i++){
   const d=step(i*.074,1.8,age);
   if(d<=0||d>=1)continue;
   const a=i*2.39987,o=bubbles[i],r=(.25+d*.45)*(1-d)*m;
   o.visible=true;o.position.set(x+Math.sin(a)*r,sea+.10+Math.sin(age*12+i)*.014,
    z+Math.cos(a)*r+Math.max(0,age-.12)*1.2);
   o.scale.set(.13*r,.016*(1-d),.21*r);
  }
 }
 return {models,begin,pose,reset,get focus(){return hasFocus?focus:null;}};
}
