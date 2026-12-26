import {T,PI,TAU,vec,group,mat,light,box,plane,ball,ring,cyl,brass,gold,leather,darkwood,bulb} from './sculpt.mjs';
import {rouletteWheel,print,stack,drape,lamp} from './decor.mjs';
import {windowWall,royal} from './salon.mjs';
import {clamp,toColor} from './rules.mjs';
import {company,smooth,toss,spinAt,release,land,reaction} from './wheel-cast.mjs';
import {lines} from './lines.mjs';
import {plan,script} from './brawls.mjs';
import {shower} from './stage.mjs';
import {glitz} from './glitz.mjs';
const {sin,cos,abs,max}=Math,lerp=(a,b,t)=>a+(b-a)*t;
const speaker={矢印:'arrow',オンダス:'ondas',ヌートリア:'nu',雲おじ:'kumo'};
// Use the approved dialogue verbatim. Never read the winning pocket for a
// spectator reaction during the run, even when replaying a completed bet.
export function chatter(d,t){
 const a=d.rl,p=t-land;
 if(d.reduced||d.cutIn||d.hasRemote||t<1.77||t>4.66&&p<.67)return null;
 const act=p>.67&&plan(d);
 if(act){
  if(p<.76)return null;
  const q=script[act].find(([a,b])=>p>=a&&p<b);
  return q?{id:act,name:q[2],text:q[3],actor:q[4],enter:p-q[0]}:null
 }
 let id;
 if(t<land){
  const placed=a.bets.some(b=>b.k===(a.rival||'black'));
  id=a.field&&(!a.redirect||t/land>=a.redirect.at)?17:
     a.bets.some(b=>/^\d+$/.test(b.k))?97:placed?15:
     a.bets.some(b=>b.k==='red')?99:47
 }else{
  const {net,rival,straight}=reaction(d,t),n=a.target;
  if(net===0)return null;
  id=straight&&net>0?(rival?96:115):net>0?(a.field?116:rival?115:net>=500?147:80):
     n===0&&!d.state.result.gross?95:rival?(a.rival==='black'?94:81):32
 }
 const [name,text]=lines[id];
 return {id,name,text,actor:speaker[name],enter:t<land?t-1.77:p-.67}
}
function setDress(scene,vip){
 const back=group(scene),felt=vip?royal:print('felt',4,3,.89),walnut=print('walnut',1,1,.29);
 // A full recessed drum, a velvet armrest and two trays set in the rail.
 const desk=group(scene);desk.scale.set(1.337,1,1.103);
 cyl(desk,darkwood,0,-.235,0,.924,.257,1,78);
 cyl(desk,leather,0,-.119,0,1.012,.204,1.022,78);
 for(const y of [-.313,-.16,-.056,-.023])ring(desk,brass,0,y,0,y<-.2?.946:1.013,.013,72);
 ring(desk,leather,0,-.021,0,.962,.062,82);
 ring(desk,gold,0,.008,0,.908,.009,78);
 cyl(desk,felt,0,-.035,0,.964,.068,.964,84);
 for(const s of [-1,1]){
  const rail=group(scene,s*1.116,.002,.017,s*.083);
  for(let j=0;j<3;j++)stack(rail,0,.003,(j-1)*.18,[5,8,4][j],[50,100,500][j],.071);
  for(let j=-2;j<=2;j++)ball(scene,bulb,s*(.43+j*.143),-.125,.98-j*.058,.014,.014,.014,8);
 }
 // Upholstered steps around the wheel. The dealer and his guests stand at
 // different heights so the back row has a view over the front seats.
 const velvet=mat(vip?0x18338a:0x5c0d2a,.77),shadow=mat(vip?0x0b1740:0x390916,.89);
 for(const [x,z,top,rx,rz] of [[1.535,-2.412,-.012,.58,.519],[-1.49,-.881,-.589,.418,.445],[1.593,-.904,-.662,.448,.451],[0,-1.725,-.385,.757,.474],[0,0,-.335,.744,.662]]){
  const plinth=group(back,x,top,z);
  plinth.scale.set(rx,1,rz);
  const ht=.931+top;
  cyl(plinth,walnut,0,-ht/2,0,.814,ht,.862,30);
  cyl(plinth,velvet,0,-.065,0,.936,.128,1,38);
  ring(plinth,gold,0,-.036,0,.989,.013,36);
  ring(plinth,brass,0,.001,0,.912,.009,36);
  cyl(plinth,shadow,0,.001,0,.728,.003,.725,28)
 }
 // Theatre box in the casino. Only the near detail is lit at the pocket close-up.
 if(vip){windowWall(back,-2.6,-4.35,13,4.2,-.5,9);for(const x of [4.6,-9.6])drape(back,x,-4.1,2.2,5.5,royal)}else drape(back,-3,-4.14,20,5.5,mat(0x770d27,.79));
 box(back,walnut,-3,-.215,-3.92,20,1.95,.18);
 for(const k of [-1,1]){
  for(const x of k<0?[1.196,3.12,5.1,7.1]:[1.196,3.12]){
   const g=group(back,x*k,.32,-3.84);
   cyl(g,print('marble',2,3,.22),0,1.43,0,.174,4.14,.153,32);
   for(const h of [.483,.55,2.67,2.76])ring(g,gold,0,h,0,.178,.022,22);
   lamp(g,0,1.426,.194)
  }
  for(let j=0;j<(k<0?32:14);j++){
   const x=k*(.17+j*.228);
   ball(back,bulb,x,2.29+.21*(1-cos(x*3.1)),-3.887,.034,.034,.034,10);
   box(back,brass,x,.216,-3.803,.019,1.075,.026)
  }
 }
 for(let y of [.77,.884])box(back,brass,-3,y,-3.808,20,.03,.031);
 const halo=group(back,0,1.655,-3.834);halo.visible=!vip;
 for(let rr of [.727,.754,.823])ring(halo,brass,0,0,0,rr,.012,56,true);
 for(let i=0;i<16;i++){
  const g=group(halo);g.rotation.z=PI*i/8;
  box(g,gold,0,.782,0,.042,.042,.048).rotation.z=PI/4
 }
 // Narrow pool of carpet visible beyond the edge in the overhead shot.
 plane(back,vip?mat(0x101d55,.9):print('carpet',2,6,.93),-4,-.931,0,30,20,true);
 // The room turns a corner, so a wide screen never sees past the back wall.
 const flank=group(back,-11.6,0,2,PI/2);drape(flank,0,0,13,5.5,vip?royal:mat(0x770d27,.79));box(flank,walnut,0,-.215,.22,13,1.95,.18);for(const y of [.77,.884])box(flank,brass,0,y,.33,13,.03,.031);
 if(vip)for(const k of [1.9,2.02,3.1])ring(back,gold,0,-.922,0,k,.014,72);
 return back
}
const pose=(x,y,z,yaw,lift,dist,width)=>({x,y,z,yaw,lift,dist,width});
function interpolate(a,b,s){const v={};for(const k in a)v[k]=lerp(a[k],b[k],s);return v}
export function lens(cam,w,h,t,point,reduced){
 const p=t-land;
 const settle=smooth(t,.36,1.22);
 const portrait=interpolate(pose(.074,.882,-1.242,.186,.224,3.14,2.146),
  pose(.236,.58,-.887,.126,.494,2.91,1.532),settle);
 // Low and from the right corner: the bowl looms in front while the crowd
 // recedes behind it. Once the ball leaves his hand the camera pushes in on
 // the wheel, circles with the ball, then climbs.
 const q=t-2.38,run=interpolate(portrait,pose(.3,.25,.06,.78,.44,2.5,1.95),smooth(t,1.173,1.737));
 const stage=pose(0,.3,-.13,.7-.1*sin(q*1.3),.57+.05*cos(q*2.1),2.7,2.45-.14*q);
 const wide=interpolate(run,stage,smooth(t,1.68,2.38));
 const wheel=pose(0,.12,.02,.62,.88,2.7,1.78);
 const high=interpolate(wide,wheel,smooth(t,4.4,5.31));
 const tight=pose(point.x,.153,point.z-.03,.34,.92,1.337,.62);
 const landing=interpolate(high,tight,smooth(t,5.26,6.122));
 const ending=pose(.46,.6,-.55,.4+.03*sin(3*p),.5,3.03,3.95+.09*smooth(p,.67,2.45));
 let shot=reduced?pose(0,.568,-.376,0,.796,3.08,3.91):p<.683?landing:ending;
 const {x,y,z,yaw,lift,dist,width}=shot;
 cam.position.set(x+sin(yaw)*cos(lift)*dist,y+dist*sin(lift),z+cos(yaw)*cos(lift)*dist);
 cam.lookAt(x,y,z);cam.aspect=w/h;
 const height=width*max(1/cam.aspect,1.31);
 cam.fov=360/PI*Math.atan(height*.5/dist);
 cam.updateProjectionMatrix();cam.updateMatrixWorld();
 // Respect both the skip row and the tool controls, even at short aspects.
 const test=point.clone().project(cam);
 const widen=max(1,abs(test.x)/.849,-test.y/.409,test.y/.556);
 if(widen>1){cam.fov=360/PI*Math.atan(height*widen*.5/dist);cam.updateProjectionMatrix()}
}
// What the lights do is a matter of time until the ball rests.
export function moodOf(d,t){
 if(t<1.3)return 'idle';if(t<4.2)return 'hot';if(t<land||!d.state.result)return 'tense';if(t<land+.12)return 'tense';
 const {net,straight}=reaction(d,t);return net>0?straight||net>=1000?'jack':'win':net<0?'lose':'idle'
}
export function makeWheel(cloud,pack,vip=false){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(45,1,.018,42);
 const key=new T.DirectionalLight(0xffead6,1.75),rim=new T.DirectionalLight(0xffc277,2.1);
 key.position.set(-3,5,4);key.castShadow=true;key.shadow.mapSize.set(1536,1536);key.shadow.normalBias=.02;key.shadow.radius=3;Object.assign(key.shadow.camera,{left:-3,right:3,top:3,bottom:-3,near:.5,far:14});rim.position.set(2,3,-5);
 scene.add(key,rim,new T.HemisphereLight(0xfff2e4,0x9a4a48,.66));
 // On the return to the group shot, the ball stays beyond the spindle.
 // Shorter, lower handles leave it visible at every final rotor angle.
 const hall=group(scene);
 const {g,spinner,bead}=rouletteWheel(hall,0,0,0,1,.196,.302);
 const orb=bead.children[0];orb.scale.setScalar(.043);
 orb.material=mat(0xfffcef,.17,.13,{emissive:0xffe6b3,emissiveIntensity:.32});
 ball(orb,light(0xffffff),-.26,.73,.5,.192);
 const shadow=ball(bead,0x4a1411,0,.121,0,.041,.003,.041,14);
 for(let i=0;i<37;i++){
  const a=group(spinner,0,.016,0,-(i+.5)*TAU/37);
  box(a,brass,0,0,-.654,.004,.014,.246);
  const p=i*TAU/37;
  ball(g,i%2?bulb:gold,.91*sin(p),.268,.91*cos(p),.011,.011,.011,8)
 }
 const p=new T.PointLight(0xffe0a9,1.04,3.1);scene.add(p);
 setDress(hall,vip);
 hall.traverse(o=>{if(o.isMesh&&!o.material.isMeshBasicMaterial){o.receiveShadow=true;o.castShadow=o.position.z>-3}});
 if(pack){
  // WebGL batches only fixed meshes. Keep the pocket ring, ivory ball,
  // animated crowd and dealer as independently movable objects.
  const pockets=group();
  g.remove(spinner,bead);
  pockets.add(...spinner.children);
  pack(hall);pack(pockets);
  spinner.add(pockets);g.add(spinner,bead)
 }
 const cast=company(scene,cloud);
 scene.traverse(o=>{if(o.isMesh&&!hall.getObjectById(o.id)&&!o.material.isMeshBasicMaterial)o.castShadow=o.receiveShadow=true});
 const trail=Array.from({length:8},()=>vec());
 // The winning pocket answers with a ring of light; a win brings the coins.
 const wave=[0,1].map(()=>{const m=new T.MeshBasicMaterial({color:0xffc65a,transparent:true,depthWrite:false,blending:T.AdditiveBlending});m.color.multiplyScalar(3);const a=new T.Mesh(new T.TorusGeometry(1,.035,8,48),m);a.rotation.x=-PI/2;a.raycast=()=>{};scene.add(a);return a});
 const purse=group(scene,0,1.15,-.3);purse.scale.setScalar(.25);const rain=shower(purse);
 // A pillar of light stands on the winning pocket.
 const fx=pack?glitz(scene,{x:-3,y:1.72,z:-3.97,w:20,h:4.1,eye:[.58,-.02],head:3.75,reach:4.4,front:[0,-.1,-.7,3.4,2.6,2.2],unit:.62,vip}):null;
 const pillar=new T.Mesh(new T.CylinderGeometry(.05,.05,2.6,20,1,true),new T.MeshBasicMaterial({color:0xffd66a,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide}));pillar.raycast=()=>{};pillar.visible=false;scene.add(pillar);
 return {scene,cam,orb,cast,trail,fx,pose(t,d,w,h){
  const since=t-land,spark=toss(land);
  wave.forEach((a,i)=>{const k=clamp((since-i*.16)/.7);a.visible=!d.reduced&&k>0&&k<1;a.position.set(spark.x,spark.y+.02,spark.z);a.scale.setScalar(.05+.34*k);a.material.opacity=(1-k)**2});
  rain(!d.reduced&&d.state.result?.net>0&&since>.75?since-.75:-1,8.5,d.state.result?.net>=500?84:50);
  const hit=clamp(since/.16)*(1-clamp((since-1.6)/1));pillar.visible=!d.reduced&&hit>0;if(pillar.visible){pillar.position.set(spark.x,spark.y+1.3,spark.z);pillar.scale.set(1+.25*sin(since*24),1,1+.25*sin(since*24));pillar.material.opacity=.55*hit;pillar.material.color.setHex([0x54f08a,0xff4a4a,0x9fc4ff][d.rl.target===0?0:toColor(d.rl.target)==='red'?1:2]).multiplyScalar(1.6)}
  fx?.tick(t,moodOf(d,t),1);
  const point=toss(d.reduced?release+.21+(land-release-.21)*clamp(t/land):t),phase=Math.atan2(point.x,point.z);
  spinner.rotation.y=-spinAt(d.rl,t)*PI/180;
  bead.rotation.y=phase;
  orb.position.set(0,point.y,Math.hypot(point.x,point.z));
  shadow.position.z=orb.position.z;shadow.visible=t>5;
  p.position.set(1.17*sin(t),1.45,1.17*cos(t));
  const acting=d.reduced?land:t;
  cast.perform(acting,d.reduced?vec(0,.21,0):point,d,d.reduced?null:chatter(d,t)?.actor);
  lens(cam,w,h,t,point,d.reduced);
  scene.updateMatrixWorld();
  if(!d.reduced&&t>release&&t<land){
   // Reproject each past position with this frame's camera, so the glint
   // follows the curved rail instead of smearing across a moving shot.
   for(let j=0;j<trail.length;j++)trail[j].copy(toss(max(release,t-j*.009))).project(cam)
  }
  return point.project(cam)
 }}
}
