import {broadside,canCut,haulProgress,liftProgress,towTime} from './pirate-raid.mjs?v=42';

const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const {sin,cos,PI}=Math;

// All the fittings are ordinary solid meshes so they survive the Canvas
// renderer too. Only the cloth, splinters and running line need to move.
export function createPirateRig(T,{boat,pirate,batch,mainSail}){
 const vec=()=>new T.Vector3();
 function group(parent,name,...at){
  const g=new T.Group();g.name=name;parent.add(g);if(at.length)g.position.set(...at);return g;
 }
 const brass=0xe4aa4d,iron=0x243744,steel=0xbad4db,white=0xffefc9,red=0xe94b2b;
 const rig=group(pirate,'Garu • tow winch and covered port');
 const frame=batch(),[x,y,z]=broadside.port;
 frame.box(iron,x,y,z-.14,2.46,1.76,.32);
 for(const side of [-1,1]){
  frame.box(brass,x+side*1.17,y,z+.04,.096,1.75,.16);
  frame.box(brass,x,y+side*.824,z+.04,2.43,.088,.16);
  frame.rod(iron,.075,[x+side*1.08,y-.8,z],[x+side*.84,.89,1.62]);
 }
 const [wx,wy,wz]=broadside.winch;
 frame.box(iron,wx,wy-.39,wz-.24,.9,.52,.78);
 frame.rod(brass,.229,[wx-.46,wy,wz],[wx+.46,wy,wz]);
 for(const side of [-1,1])frame.rod(iron,.341,[wx+side*.40,wy,wz],[wx+side*.48,wy,wz]);
 frame.done(rig);
 const port=group(rig,'Garu • open port',x,y,z+.045),lamp=batch();
 lamp.ball(0x50f7fe,0,0,.04,.69,.65,.16);
 lamp.ball(0xfffde0,0,0,.14,.36,.36,.12);
 lamp.done(port).material=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
 const boards=[];
 for(let j=0;j<4;j++){
  const board=group(rig,'Garu • oak plank '+j),b=batch();
  b.box([0x975627,0xc48746,0x9d6039,0xb77831][j],0,0,0,2.19,.38,.16);
  b.box(0xe3a55a,0,.163,.081,2.17,.026,.024);
  for(const side of [-1,1]){
   b.ball(steel,side*.96,.04,.095,.045,.044,.027);
   b.rod(white,.059,[side*(j-2)*.37,-.19,.10],[side*(j-1)*.37,.19,.10]);
  }
  b.done(board);boards.push(board);
 }
 const tatters=group(rig,'Garu • torn sail',0,7.79,-.98),cloth=batch();
 for(let i=0;i<19;i++){
  const l=(i-9.5)*.403,h=.37+.5*sin(3.21*i+.4)**2+.95*(Math.abs(l)/3.8)**4;
  const a=[l,0,0],b=[l+.41,0,0],c=[l+.31,-h,.38+.17*sin(2*i)],d=[l+.05,-h*.58,.22];
  cloth.quad(i%2?0x902537:0xb33735,a,b,c,d);
  if(i%3===0)cloth.tri(brass,c,d,[l+.04,-h*.71,.26]);
 }
 cloth.done(tatters);
 function damage(r,t){
  const fold=r?.sailAt==null?0:smooth((t-r.sailAt)/.41);
  mainSail.visible=fold<1;
  mainSail.scale.y=1-fold*.97;mainSail.position.y=7.8*(1-mainSail.scale.y);
  tatters.visible=fold>.15;tatters.scale.y=fold;tatters.rotation.x=.18*sin(t*6);
  port.visible=r?.plank===0;
  port.scale.setScalar(.96+.08*sin(t*9));
  boards.forEach((board,j)=>{
   const u=r?.plankAt==null?0:clamp((t-r.plankAt-j*.029)/.77);
   const worn=r&&r.plank<4-j;
   board.visible=u<1;
   board.position.set(x+(j-1.5)*1.21*u,y+(j-1.5)*.396+u*(3.4+j*.67-10*u),
    z+.24+(worn?.095:0)+u*(2.5+j*.51));
   board.rotation.set(u*(2+j),u*(j-1.5),u*(j-1.5)*2.9+(worn?.055*(j%2?1:-1):0));
  });
 }
 const tackle=group(boat,'Garu • foredeck'),box=group(tackle,'Garu • fish box');
 const bin=batch(),paint=0x1699a4,dark=0x0f4a5c;
 // Keep the handle in front of the catch so the hook clears the fish.
 const gripY=.881,gripZ=-.237;
 bin.box(dark,0,.053,0,.74,.10,.57);
 for(const side of [-1,1]){
  bin.box(paint,side*.339,.319,0,.052,.5,.54);
  bin.box(paint,0,.319,side*.265,.70,.50,.04);
  bin.box(white,side*.36,.595,0,.048,.089,.62);
  bin.box(white,0,.595,side*.29,.72,.089,.04);
  for(let j=-3;j<=3;j++)bin.box(dark,.084*j,.385,side*.286,.039,.146,.01);
  bin.box(0xffc04b,0,.227,side*.288,.69,.068,.009);
  bin.rod(steel,.024,[side*.32,.538,gripZ],[side*.112,gripY-.06,gripZ]);
  bin.rod(iron,.037,[side*.112,gripY-.06,gripZ],[side*.112,gripY,gripZ]);
 }
 bin.rod(brass,.032,[-.133,gripY,gripZ],[.133,gripY,gripZ]);
 // A high-sided fish tote remains in the lower part of the gunner's view.
 const tote=bin.done(box);
 tote.scale.y=1.5;
 const catchArt=batch();
 for(let i=-1;i<=1;i++){
  const side=i===0?-1:1,h=.985+(i+1)*.017,a=i*.142+.016;
  catchArt.ball(0xa7d9da,0,h,a,.277,.089,.078);
  catchArt.ball(0x406888,0,h+.056,a,.228,.044,.055);
  catchArt.ball(iron,-side*.18,h+.031,a+.047,.018,.018,.018);
  catchArt.tri(0x62939b,[side*.20,h,a],[side*.31,h+.11,a],[side*.31,h-.061,a]);
 }
 const fish=catchArt.done(box);
 const hook=group(tackle,'Garu • grapnel'),metal=batch();
 for(let i=0;i<10;i++){
  const p=j=>[0,.043+.083*cos(.28+j*.447),.083*sin(.28+j*.447)];
  metal.rod(i<4?steel:brass,.024,p(i),p(i+1));
 }
 metal.rod(steel,.033,[0,.108,.02],[0,.162,-.155]);
 metal.rod(red,.051,[0,.163,-.115],[0,.188,-.232]);metal.done(hook);
 const tow=group(tackle,'Garu • towline'),n=24,up=new T.Vector3(0,1,0),delta=vec();
 const lineGeometry=new T.CylinderGeometry(1,1,1,7);
 const braid=[0xffc446,0xff8334,0xffed99].map(color=>new T.MeshBasicMaterial({color,toneMapped:false}));
 const segments=Array.from({length:n},(_,j)=>{
  const o=new T.Mesh(lineGeometry,braid[j%4===2?2:j%2]);tow.add(o);return o;
 });
 const points=Array.from({length:n+1},vec),a=vec(),b=vec();
 const ferrule=group(tow,'Garu • tow marker'),bands=batch();
 for(let j=-2;j<=2;j++)bands.rod(j%2?iron:0xff7035,.115,[0,j*.087-.045,0],[0,j*.087+.045,0]);
 bands.done(ferrule);
 function setRope(r,t){
  const incoming=r.stage==='incoming',cut=r.stage==='cut'||r.stage==='saved',gone=r.stage==='lost'||r.stage==='empty';
  const age=Math.max(0,t-r.at),u=cut?clamp(age/.62):0;
  // Cut cargo settles back on the correct deck, even during the final hoist.
  const when=cut?r.at:t,d=haulProgress(when),lift=liftProgress(when)*(1-smooth(u));
  const drift=gone?clamp(age/.81):0;
  box.visible=!gone||drift<1;fish.visible=!!r.box;
  box.position.set(1.00-.46*d-.22*lift+boat.rotation.z*.28*d,1.22*lift-2.94*drift*drift,
   -6.93-.32*d-.12*lift-.89*smooth((lift-.62)/.38)-4.75*drift);
  box.rotation.set(.18*lift+.75*drift,-.103+.17*d+.017*d*sin(8*when),-.079*lift);
  hook.visible=tow.visible=incoming||canCut(r)||cut&&u<1||gone&&drift<1;
  if(!tow.visible)return;
  // Convert both ends to boat coordinates. Keep the short lead above the
  // bow rail; on the long span the two hulls pitch independently.
  box.updateMatrix();a.set(0,gripY*tote.scale.y,gripZ).applyMatrix4(box.matrix);
  pirate.updateWorldMatrix(true,false);boat.updateWorldMatrix(true,false);
  boat.worldToLocal(b.set(...broadside.winch).applyMatrix4(pirate.matrixWorld));
  const flight=incoming?clamp((t-towTime.cast)/(towTime.hook-towTime.cast)):1;
  hook.position.copy(b).lerp(a,flight);
  hook.position.y+=sin(PI*flight)*4.5-.19*u;
  hook.rotation.x=(1-flight)*PI*3+u;
  a.set(0,.183,-.221).applyQuaternion(hook.quaternion).add(hook.position);
  const cutAt=r.cutAt??4,loose=incoming?.3:r.stage==='hooked'?.39*(1-smooth(age)):0;
  for(let i=0;i<=n;i++){
   const f=(i/n)**1.5,p=points[i].lerpVectors(a,b,f),bend=4*f*(1-f);
   p.y-=bend*(.58+loose+sin(t*5.8)*.137);
   p.y=Math.max(p.y,1.04-1.8*smooth((-p.z-8.17)/5));
   if(cut){
    p.z+=(i<=cutAt?.75:-4)*u;p.y-=u*u*(i<=cutAt?1.2:2.5);
   }
   if(!i)continue;
   const m=segments[i-1],prev=points[i-1];
   m.visible=!(cut&&i-1===cutAt);
   delta.subVectors(p,prev);
   const radius=.032+f*.063;
   m.position.lerpVectors(p,prev,.5);
   m.scale.set(radius,delta.length()+.015,radius);
   m.quaternion.setFromUnitVectors(up,delta.normalize());
  }
  ferrule.visible=canCut(r);ferrule.position.copy(points[5]);
  ferrule.quaternion.copy(segments[5].quaternion);
 }
 function step(s){
  const r=s.pirateRaid;
  if(pirate.visible)damage(r,s.phase==='pirate'?s.phaseTime:(r?.endTime??0)+s.phaseTime);
  const releasing=s.phase==='pirateExit'&&r?.stage==='saved'&&s.phaseTime<1.25;
  tackle.visible=!!r&&(s.phase==='pirate'||s.phase==='pirateIntro'||releasing);
  if(tackle.visible){
   setRope(r,releasing?r.endTime+s.phaseTime:s.phase==='pirate'?s.phaseTime:0);
   if(releasing){
    const stow=smooth((s.phaseTime-.64)/.61);
    box.position.x+=.92*stow;box.position.z+=1.17*stow;
   }
  }
 }
 return {step,points,box,port,mainSail};
}
