import {crown} from './bubble.mjs';
import {invite,makeGuest,guestIds} from './guests.mjs';
import {touches} from './touch.mjs';
import {rotor} from './rotor.mjs';
import {T,PI,TAU,group,vec,ball,cyl,makeActor,cloud,setActor,red,gold,ivory,mat,brass,leather,darkwood,ring,bulb,crystal,liftPaint} from './sculpt.mjs';
import {buildRoom,loadPrints,drink,neon} from './decor.mjs';
import {makeLive} from './live.mjs';
import {buildSalon,OFFSET} from './salon.mjs';
import {wheelMotion} from './rules.mjs';
import {hallRaster} from './cpu.mjs';
import {pipeline,atmosphere,governor,looks} from './gfx.mjs';
import {clamp,toColor} from './rules.mjs';
const views={hall:[[0,2.48,9.19],[0,1.25,-.58],61,55],bj:[[.04,1.713,3.497],[-.04,1.666,.102],61,46],rl:[[-2.35,2.05,1.5],[-4.02,1.5,-1.75],58,54],sl:[[2.421,1.746,1.039],[4.91,1.119,-1.06],66,49],bar:[[-4.36,1.714,-1.818],[-4.413,1.457,-5.437],66,54],vip:[[4.884,1.77,-2.236],[4.892,1.491,-6.521],63,51],wc:[[-8.23,1.701,-2.247],[-8.485,1.529,-6.452],60,49]};
const routePoints=[[-2.079,0,-3.745],[-1.7,0,-.95],[-5.338,0,-2.634],[2.594,0,-2.852],[1.874,0,4.676]];
const routeVia=[[[2.4,0,3.1],[2.319,0,-.635],[1.523,0,-2.605]],[[-1.81,0,-2.34]],[[-1.662,0,-2.852],[-3.698,0,-3.06]],[[-1.19,0,-3.464],[1.134,0,-3.175]],[[2.228,0,-1.279],[2.42,0,2.3]]];
const paths=routePoints.map((to,i)=>new T.CatmullRomCurve3([routePoints[(i+4)%5],...routeVia[i],to].map(v=>vec(...v))));
const baseCast={yoshio:[3.55,0,.4,-.45,1.02],ondas:[-1.228,.77,2.13,2.62,.8],nu:[-6.333,0,-4.285,.547,.93],suzuki:[-4.457,0,-6.708,.079,1.073],kumo:[-7.918,.855,-5.458,.198,.775],ina:[.5,0,-.45,-.05,1.06],arrow:[1.228,.77,2.13,-2.62,.8],pero:[-5.1,0,3.0,.7,1.0]};
const dealers={bj:[-.12,.244,-.16,.03,1.098],rl:[-3.998,.244,-2.489,.075,1.059],sl:[2.5,0,-1.35,-.2,.84]};
const alternate={bj:{ondas:[-1.228,.77,2.13,2.62,.8],ina:[1.2,0,-.5,-.12,1.06],arrow:[1.228,.77,2.13,-2.62,.8]},rl:{nu:[-5.527,.216,-2.316,.53,.829],kumo:[-4.978,1.263,-3.656,.32,.62],arrow:[-2.902,.815,-3.691,-.303,.902],ondas:[-2.331,.17,-2.354,-.489,.832]},sl:{yoshio:[4.3,0,3.6,-2.51,1.02],ondas:[4.96,.77,.81,-1.2,.72],arrow:[5.6,.203,-2.504,-.9,.74]},bar:{nu:[-5.161,0,-4.474,.497,.782],kumo:[-3.6,1.6,-5.0,-.381,.59],pero:[-3.55,0,-4.3,-.2,.84]},wc:{kumo:[-9.019,.143,-5.32,.267,.483],nu:[-7.519,.04,-5.201,-.313,.634]},vip:{suzuki:[3.582,0,-5.731,.316,.974],nu:[5.814,.022,-5.082,-.405,.706]}};
const castAim={ina:1.45,yoshio:1.25,pero:1.3,arrow:1.173,ondas:1.45,garu:1.241,suzuki:1.662,nu:1.26,kumo:1.206};
// In the VIP suite the same seats sit OFFSET metres to the side.
const aside=([x,...r])=>[x+OFFSET,...r],suite=(o)=>Object.fromEntries(Object.entries(o).map(([k,p])=>[k,aside(p)]));
for(const k of ['bj','rl']){const [p,c,v,h]=views[k];views['vip-'+k]=[aside(p),aside(c),v,h];dealers['vip-'+k]=aside(dealers[k]);alternate['vip-'+k]=suite({...alternate[k],suzuki:k==='bj'?[2.7,0,-1.3,-.4,.95]:[-6.3,0,-3.1,.6,.95]})}
const X=OFFSET-1.95;
views['vip-room']=[[X,2.45,7.3],[X,1.3,-.9],60,58];
alternate['vip-room']={ina:[OFFSET-.12,.243,-.2,-.3,1.06],suzuki:[X+.1,0,-.5,.05,1.05],nu:[X+4.55,.02,-2.0,-.75,.86],kumo:[X-4.6,.7,-2.5,.6,.6]};
const ease=t=>t*t*(3-2*t),lerp=(a,b,k)=>a+(b-a)*k;
export function batch(root){
 root.updateMatrixWorld(true);
 const families=new Map();
 root.traverse(o=>{
  if(!o.isMesh||o.material.transparent)return;
  const key=o.geometry.id+':'+o.material.id+':'+o.castShadow;
  if(!families.has(key))families.set(key,[]);
  families.get(key).push(o)
 });
 for(const shapes of families.values()){
  if(shapes.length<2)continue;
  const {geometry,material}=shapes[0],b=new T.InstancedMesh(geometry,material,shapes.length);b.castShadow=shapes[0].castShadow;b.receiveShadow=shapes[0].receiveShadow;
  shapes.forEach((o,i)=>{b.setMatrixAt(i,o.matrixWorld);o.removeFromParent()});b.computeBoundingSphere();root.add(b)
 }
 root.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false})
}
// Furniture and figures cast; the tiny bulbs, crystals and the ceiling do not.
export function shadows(root,cast=true){
 root.updateMatrixWorld(true);const s=new T.Sphere();
 root.traverse(o=>{
  if(!o.isMesh||o.material.transparent)return;
  o.geometry.boundingSphere??o.geometry.computeBoundingSphere();s.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
  const lit=!o.material.isMeshBasicMaterial;
  o.receiveShadow=lit;o.castShadow=cast&&lit&&s.radius>.045&&s.radius<3.2&&s.center.y<3.3
 })
}
function lights(scene){
 const hemi=new T.HemisphereLight(0xf6f3ff,0x9c5566,.88);scene.add(hemi);
 const key=new T.DirectionalLight(0xfff3e2,2.1);key.position.set(3.1,7.3,4.4);scene.add(key,key.target);
 key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.radius=3.2;key.shadow.bias=-.0004;key.shadow.normalBias=.028;key.shadow.intensity=.86;
 Object.assign(key.shadow.camera,{left:-5.2,right:5.2,top:5.2,bottom:-5.2,near:.5,far:20});
 const rim=new T.DirectionalLight(0xffdcb4,1.45);rim.position.set(-5,5,-6);scene.add(rim);
 for(const [x,z,f] of [[0,1,30],[-4,0,27],[4,-1,28],[0,5.25,22],[0,-5,34]]){
  const p=new T.PointLight(0xffe9cd,f*.8,8.5,2);p.position.set(x,4.1,z);scene.add(p)
 }
 return key
}
// Brass and lacquer reflect this actual room, with its lit chandeliers.
function reflections(scene,r){
 // Neutral lamps for the capture only: amber ones would stain every white surface.
 const pmrem=new T.PMREMGenerator(r),kept=[bulb,crystal].map(m=>m.color.clone());
 for(const m of [bulb,crystal]){const v=m.color.g;m.color.setRGB(v,v,v*1.08)}
 scene.environment=pmrem.fromScene(scene,.02,.1,40,{position:vec(0,2.1,1.4)}).texture;scene.environmentIntensity=.46;[bulb,crystal].forEach((m,i)=>m.color.copy(kept[i]));pmrem.dispose()
}
function faceView(canvas){
 const raster=hallRaster(T,canvas.getContext('2d',{alpha:false})),cam=new T.PerspectiveCamera(28,1,.02,8);
 canvas.width=128;canvas.height=128;
 const a=makeActor('garu',false,true),room=new T.Scene();room.add(a.root);cam.position.set(0,1.295,2.61);cam.lookAt(0,1.3,0);
 let last=-1;
 return g=>{
  const n=g.gaze,key=Number(g.asleep)*1000+n*100+g.s.anger*10+Number(g.warning);
  if(key===last)return;last=key;
  room.background=new T.Color([0x183232,0x183532,0x533014,0x681125][n]);
  a.root.rotation.y=g.asleep?0:[-1.81,-1.174,-.548,0][n];a.head.rotation.x=g.asleep?.56:n===3?.028+g.s.anger*.017:-.024;
  a.head.rotation.z=g.asleep?.18:g.warning?.132:n===2?-.082:0;a.head.rotation.y=g.warning?.23:0;
  raster.render(room,cam,128,128)
 }
}
function view(name){const [p,c,v,h]=views[name];return {p:vec(...p),c:vec(...c),v,h}}
export async function createWorld(canvas,portrait){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(60,1,.046,43);
 scene.background=new T.Color(0x2a1020);scene.fog=new T.FogExp2(0x35111a,.034);
 let renderer,cpu,post,key,air,pace=governor(),beat=0;
 const gl=canvas.getContext('webgl2',{antialias:true,alpha:true,powerPreference:'high-performance'});
 if(gl){
  renderer=new T.WebGLRenderer({canvas,context:gl,antialias:true,alpha:true});renderer.toneMapping=T.NoToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.setPixelRatio(1);key=lights(scene);post=pipeline(renderer)
 }else cpu=hallRaster(T,canvas.getContext('2d',{alpha:true}));
 if(!cpu)liftPaint(.74);else canvas.dataset.flat='1';
 const stage=buildRoom(scene),dynamic=group(scene),live=makeLive(dynamic,stage),actors={},face=faceView(portrait);
 stage.hall.fog=dynamic.fog=scene.fog;stage.hall.background=scene.background;

 for(const id of ['garu','arrow','ondas','nu','suzuki'])actors[id]=setActor(dynamic,makeActor(id),0,0,0);
 actors.kumo=setActor(dynamic,await cloud(),0,0,0);
 if(!cpu){await invite();for(const id of guestIds){const a=makeGuest(id);if(a){actors[id]=setActor(dynamic,a,0,0,0);a.pose(0)}}}
 const risers=group(dynamic);
 for(const [base,radius] of [[alternate.rl.arrow,.466],[alternate.rl.nu,.411],[alternate.rl.ondas,.406],[dealers.rl,.674]]){
  const [x,h,z]=base;
  cyl(risers,darkwood,x,h*.5,z,radius*.89,h-.015,radius*.88,32);
  cyl(risers,leather,x,h-.04,z,radius,.077,radius,32);
  ring(risers,brass,x,h-.064,z,radius,.012,30)
 }
 const touch=touches(canvas,camera,stage,actors);
 // Built on the first visit; the hall never pays for it.
 let salon,entry=null,spinners=null;
 function openSuite(){
  if(salon||cpu)return;salon=buildSalon(scene);const movers=group(scene);
  for(const o of [salon.rl.wheel.spinner,salon.rl.wheel.bead,...salon.leaves.map(l=>l.joint)])movers.attach(o);
  touch.dress(salon.bj.a,salon.rl.a);shadows(salon.g);shadows(movers);batch(salon.g);spinners=salon.rl.wheel;scene.updateMatrixWorld(true)
 }
 // Suzuki bows, opens the doors and leads the way to the tables.
 const TOUR=4.9,DOOR=10.2;
 const cam=[[0,[X,1.75,DOOR+6.4],[X,1.5,DOOR]],[1.55,[X,1.72,DOOR+5.7],[X,1.5,DOOR-1]],[3.1,[X-.05,1.9,DOOR+1.6],[X,1.55,DOOR-6]],[TOUR,views['vip-room'][0],views['vip-room'][1]]];
 function tour(now){
  const t=(now-entry)/1000;if(t>=TOUR){entry=null;look=view(loc);const p=alternate[loc].suzuki,a=actors.suzuki;a.root.position.fromArray(p);a.root.rotation.y=p[3];a.root.scale.setScalar(p[4]);salon.leaves.forEach(l=>l.joint.rotation.y=0);dirty=true;return}
  let i=0;while(i<cam.length-2&&t>cam[i+1][0])i++;
  const k=ease(clamp((t-cam[i][0])/(cam[i+1][0]-cam[i][0]))),at=n=>vec(...cam[i][n]).lerp(vec(...cam[i+1][n]),k),end=view(loc);
  look={p:at(1),c:at(2),v:lerp(50,end.v,ease(clamp(t/TOUR))),h:lerp(44,end.h,ease(clamp(t/TOUR)))};
  salon.leaves.forEach(l=>l.joint.rotation.y=l.s*1.5*ease(clamp((t-1.25)/1.15)));
 }
 function guide(now){
  const t=(now-entry)/1000,{sin,abs}=Math;
  const a=actors.suzuki,walk=ease(clamp((t-1.55)/2.9)),z=lerp(DOOR+2.3,-.5,walk),turn=ease(clamp((t-1.2)/.5))-ease(clamp((t-4.2)/.55)),step=walk>0&&walk<1;
  a.root.position.set(X+.62*sin(PI*Math.min(1,walk*1.15))+.05,step?.045*abs(sin(t*10)):0,z);a.root.rotation.y=.05+PI*turn;a.root.scale.setScalar(1.05);
  a.body.rotation.x=.42*sin(PI*clamp((t-.25)/1));a.feet.forEach((f,j)=>f.position.z=step?.15*sin(t*10+j*PI):0)
 }
 await loadPrints(!!cpu);const wheel=rotor(!cpu);
 if(!cpu){
  for(const m of [bulb,crystal,...neon])m.color.multiplyScalar(m.userData.glow*.55);
  shadows(stage.hall);shadows(dynamic);actors.ina?.shade();batch(stage.hall);
  reflections(scene,renderer);air=atmosphere(scene)
 }
 let loc,travel,look=view('hall'),focus='',last=0,W=0,H=0,dirty=true,throwing,panX=0,panY=0,panFrom=[0,0];const front=new T.Quaternion();
 let lastResult=null,reactAt=0;
 let kick=0,zoom=0,zoomTo=0,free=null;
 let lastCamera='',speaking='',speakUntil=0,brawl=false;
 const props={chip:group(dynamic),glass:group(dynamic),drink:group(dynamic)};
 cyl(props.chip,red,0,0,0,.086,.03);cyl(props.chip,gold,0,0,0,.052,.033);
 const glass=mat(0xd5f3ef,.1,.51,{transparent:true,opacity:.72,side:T.DoubleSide});
 cyl(props.glass,glass,0,.105,0,.062,.21,.092);drink(props.drink,0,0,0);
 for(const p of Object.values(props))p.visible=false;
 function size(){
  const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return false;
  const d=Math.min(cpu?1.33:2,window.devicePixelRatio||1,Math.sqrt((cpu?800000:[1550000,900000,560000][pace.level])/(w*h)));
  const nw=Math.round(w*d),nh=Math.round(h*d);if(W===nw&&H===nh)return true;
  W=nw;H=nh;camera.aspect=w/h;
  if(cpu){canvas.width=W;canvas.height=H}else renderer.setSize(W,H,false);
  dirty=true;return true
 }
 function aim(id){const a=actors[id];return a.root.position.clone().add(vec(0,castAim[id]*a.root.scale.y,0))}
 function move(name,snap=false,subject=''){
  // The machine without WebGL keeps the simple lounge.
  if(cpu)name={'vip-room':'vip','vip-bj':'bj','vip-rl':'rl'}[name]??name;else if(name.startsWith('vip-'))openSuite();
  const shift=loc!==name,from=loc;loc=name;focus=subject;risers.visible=name.endsWith('rl');risers.position.x=name==='vip-rl'?OFFSET:0;live.seat(name.startsWith('vip-')?OFFSET:0);
  if(shift||snap)for(const [id,p] of Object.entries({...baseCast,...alternate[loc]})){
   const a=actors[id];if(!a)continue;a.root.position.fromArray(p);a.root.rotation.y=p[3];a.root.scale.setScalar(p[4]);a.home=p
  }
  if(dealers[name]){
   const a=actors.garu.root,seat=dealers[name];a.position.fromArray(seat);a.scale.setScalar(seat[4]);a.rotation.y=seat[3]
  }
  let dest=view(name);
  if(subject){
   const a=actors[subject],c=aim(subject),yaw=subject==='garu'?Math.atan2(dest.p.x-c.x,dest.p.z-c.z):a.root.rotation.y;
   dest={c,p:c.clone().add(vec(Math.sin(yaw)*2.85,.14,Math.cos(yaw)*2.85)),v:50,h:48}
  }
  panX=panY=0;
  if(snap){travel=null;look=dest;throwing=null;for(const p of Object.values(props))p.visible=false}
  // Two rooms, no shared wall: cut between them instead of flying through.
  else if(shift&&(from??'').startsWith('vip-')!==name.startsWith('vip-')){travel=null;look=dest}
  else travel={from:look,to:dest,at:performance.now(),duration:shift?745:465};
  if(shift)entry=null;if(shift&&!snap&&name==='vip-room'&&!(from??'').startsWith('vip-')&&!matchMedia('(prefers-reduced-motion: reduce)').matches)entry=performance.now();
  dirty=true
 }
 // Garu's rounds: he faces the way he goes, and each step follows the ground
 // he has covered, so the planted foot stays put. Returns null once he stands.
 const STEP=1.5,REACH=.2;
 function stride(a,path,time){
  const len=path.getLength(),span=clamp(len/3.4,1.2,3.1),k=clamp(time/span),r=.16,v=1/(1-r);
  const done=k<r?v*k*k/(2*r):k>1-r?1-v*(1-k)*(1-k)/(2*r):v*(k-r/2),pace=Math.min(1,k/r,(1-k)/r);
  a.root.position.copy(path.getPointAt(clamp(done)));a.root.position.y=.028;a.root.scale.setScalar(1.097);if(k>=1)return null;
  const phase=done*len/STEP;
  a.feet.forEach((f,j)=>{
   const u=(phase+j/2)%1,plant=u<.5;
   f.position.z=REACH*pace*(plant?1-4*u:-Math.cos((u-.5)*TAU));f.position.y=plant?0:.12*pace*Math.sin((u-.5)*TAU)
  });
  a.root.position.y+=.045*pace*Math.abs(Math.sin(phase*TAU));a.lean=.11*pace;a.roll=.075*pace*Math.sin(phase*TAU);a.twist=.1*pace*Math.cos(phase*TAU);
  const d=path.getTangentAt(clamp(done));return Math.atan2(d.x,d.z)
 }
 function cast(g,now){
  const s=g.s,t=s.age,p=s.patrol,a=actors.garu;let heading=null;
  a.feet.forEach(f=>f.position.set(0,0,0));
  if(!g.seated)heading=stride(a,paths[p.idx],t-p.at);
  const beta=Math.atan2(look.p.x-a.root.position.x,look.p.z-a.root.position.z),yaw=heading!==null?heading:g.seated?dealers[loc][3]+(g.asleep?.06:[-1.72,-1.07,-.36,0][g.gaze]):beta+[2.919,1.878,.726,0][g.gaze];
  // Nobody walks through you while you look about.
  if(free){const dx=a.root.position.x-camera.position.x,dz=a.root.position.z-camera.position.z,d=Math.hypot(dx,dz)||1;if(d<1.9){a.root.position.x+=dx/d*(1.9-d);a.root.position.z+=dz/d*(1.9-d)}}
  a.root.rotation.y+=Math.atan2(Math.sin(yaw-a.root.rotation.y),Math.cos(yaw-a.root.rotation.y))*(cpu?.6:.31);
  a.head.rotation.y=g.warning?-.39:g.gaze===2?-.14:.035*Math.sin(t*1.39);a.head.rotation.x=g.gaze===3?.043+.014*s.anger:Math.sin(t*2)*.026;
  if(g.asleep){a.head.rotation.x=.54+.086*Math.sin(t*2.7);a.head.rotation.z=.164;a.head.rotation.y=.05}
  else a.head.rotation.z=0;
  if(s.result!==lastResult){lastResult=s.result;reactAt=now}
  let i=0;
  for(const [id,b] of Object.entries(actors)){
   const talk=speaking===id&&now<speakUntil;
   b.body.rotation.x=(talk?Math.sin(now/91)*.048:0)+.013*Math.sin(t*2+i++);
   if(id==='garu'&&heading!==null){b.body.rotation.x+=b.lean;b.body.rotation.y=b.twist}else if(id==='garu')b.body.rotation.y=0;
   if(id==='garu'&&g.asleep)b.body.rotation.x=.146+.035*Math.sin(t*2.7);
   b.body.rotation.z=id==='garu'&&heading!==null?b.roll:id==='ondas'&&s.drunk?.112*Math.sin(t*2.4):.012*Math.cos(t*1.56+i);
   if(id==='kumo')b.root.position.y=b.home[1]+Math.sin(t*2.8)*.074;
   if(id!=='garu')b.head.rotation.y=(focus===id?0:.053*Math.sin(t*1.4+i))+(id==='ondas'&&g.playing?-.15:0);
   if(id==='ondas'&&loc==='sl'&&g.playing)b.body.rotation.x+=.094*Math.sin(t*3);
   if(id!=='garu'){
    b.head.rotation.x=0;b.head.rotation.z=0;
    if(loc.endsWith('rl')&&alternate.rl[id]){
     const time=(now-reactAt)/1000,round=s.phase==='result'&&s.rl&&s.result;
     const pulse=round?Math.sin(Math.PI*clamp(time/2.05)):0;
     const win=round?(id==='ondas'?(s.rl.rival===toColor(s.rl.target)?1:-1):Math.sign(s.result.net)):0;
     const bob=pulse*Math.sin(time*9+i*.58),joy=Math.max(win,0)*pulse;
     b.root.position.y=b.home[1]+(id==='kumo'?.079*Math.sin(t*3):0)+joy*.108*Math.abs(bob);
     b.body.rotation.z+=.03*Math.sin(1.56*t+i)+.088*bob;
     b.body.rotation.x+=(id==='arrow'?.16:.064)+.117*pulse*Math.max(-win,0);
     b.head.rotation.x=(talk?0:.147)+.132*pulse*Math.max(-win,0)-joy*.145;
     b.head.rotation.z=bob*.111+.043*Math.cos(t*1.72+i);
     b.head.rotation.y+=talk?-.36*b.home[3]:-.103+.088*Math.cos(t*1.3+i)
    }
   }
  }
  // In a riot nobody keeps their feet on the floor.
  if(g.rioting||brawl){brawl=g.rioting;let i=0;for(const [id,b] of Object.entries(actors)){i++;if(id==='garu'||!b.home)continue;const q=now/1000*7+i*1.7;b.root.position.y=b.home[1]+(brawl?.26*Math.abs(Math.sin(q)):0);b.root.rotation.z=brawl?.16*Math.sin(q*1.3):0}}
  for(const id of guestIds)actors[id]?.pose(now,{talk:speaking===id&&now<speakUntil});
  if(throwing){
   const r=throwing,k=clamp((now-r.at)/625);
   if(k>=0){
    const hit=r.target!=='far',b=actors[r.target];
    const end=hit?aim(r.target):look.c.clone().add(vec(3,0,-1));
    r.prop.visible=k<1;r.prop.position.lerpVectors(r.start,end,k);r.prop.position.y+=k*(1-k)*(1.52+3*r.power);
    r.prop.rotation.set(k*9,k*12,k*5);
    if(k===1&&hit)b.body.rotation.x-=.3*Math.sin(clamp((now-r.at-625)/490)*PI);
    if(now-r.at>1130)throwing=null
   }
  }
 }

 function draw(g,now=performance.now(),force=false){
  if(!force&&now-last<(cpu?(travel?64:94):30))return;
  last=now;if(!cpu&&pace.frame(now)){W=0;if(pace.level>1)key.castShadow=false}
  if(!size())return;
  if(g.s.rl)wheel(g,now,renderer&&{renderer,post,W,H,env:scene.environment});
  if(!loc)move(g.s.scene,true);
  if(travel){
   const {from,to,at,duration}=travel,k=clamp((now-at)/duration),v=ease(k);
   look={p:from.p.clone().lerp(to.p,v),c:from.c.clone().lerp(to.c,v),v:lerp(from.v,to.v,v),h:lerp(from.h,to.h,v)};
   look.p.y+=Math.sin(k*PI)*.31;if(k===1)travel=null;dirty=true
  }
  if(entry!==null)tour(now);
  const target=look.c,pos=look.p;
  camera.position.copy(pos);camera.lookAt(target);front.copy(camera.quaternion);
  if(free&&!travel&&!focus){
   // Standing at the seat and turning on the spot: all the way round, and
   // up to the ceiling or down to the floor, with a little glide on release.
   if(!free.held){free.yaw+=free.vy;free.pitch+=free.vp;free.vy*=.93;free.vp*=.9}free.pitch=clamp(free.pitch,-1.05,1.05);
   const face=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ');camera.quaternion.setFromEuler(new T.Euler(clamp(face.x+free.pitch,-1.2,1.2),face.y+free.yaw,0,'YXZ'))
  }else{camera.rotateY(panX);camera.rotateX(panY)}
  zoom+=(zoomTo-zoom)*.13;kick*=.8;
  camera.fov=(1-zoom-kick)*clamp(Math.max(look.v,2*Math.atan(Math.tan(look.h*PI/360)/camera.aspect)*180/PI),34,106);camera.updateProjectionMatrix();
  cast(g,now);if(entry!==null)guide(now);live(g);face(g);
  if(spinners&&loc.startsWith('vip-')){
   const s=g.s,m=s.rl&&wheelMotion(s.rl,s.age,s.phase==='result'),ball=spinners.bead.children[0];
   spinners.spinner.rotation.y=m?-m.turn*PI/180:.01*s.age;spinners.bead.rotation.y=m?PI-m.ball*PI/180:1.7;if(m)ball.position.set(0,.247-.077*m.drop+Math.abs(m.bounce)*.023,.833-.266*m.drop)
  }
  if(cpu){
   const signature=pos.toArray().concat(target.toArray(),camera.fov,panX,panY).join();
   if(dirty||lastCamera!==signature){cpu.render(stage.hall,camera,W,H,1);lastCamera=signature;dirty=false}
   cpu.render(dynamic,camera,W,H,2)
  }else{
   key.position.copy(look.c).add(vec(3.1,7.3,4.4));key.target.position.copy(look.c);
   air.tick(now,look.c,post.wash,W/390);
   // Shadows refresh every other frame; the figures move slowly enough.
   post.render(scene,camera,W,H,looks.hall,force||!(beat++%2))
  }
  touch.update(g,!travel&&!focus&&entry===null)
 }
 // Which of the suite's two tables was tapped.
 function tableAt(x,y){
  if(loc==='hall'){
   const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera);
   return [['poker',-6.8,.55,3.2,1.35,.6,1.35],['race',9.4,1.9,.61,1.3,1.9,1.6]].map(([k,a,b,c,w,h,d])=>[k,ray.ray.intersectBox(new T.Box3(vec(a-w,b-h,c-d),vec(a+w,b+h,c+d)),vec())]).filter(o=>o[1]).sort((a,b)=>a[1].distanceTo(camera.position)-b[1].distanceTo(camera.position))[0]?.[0]??''
  }
  if(loc!=='vip-room')return '';
  const seen=(px,pz)=>{const v=vec(OFFSET+px,.95,pz).project(camera);return Math.hypot(((1+v.x)/2-x)*canvas.clientWidth,((1-v.y)/2-y)*canvas.clientHeight)},b=seen(0,1.187),r=seen(-3.906,-.849),k=seen(-6.2,2.3),near=canvas.clientWidth*.24,m=Math.min(b,r,k);
  return m>near?'':m===k?'poker':m===b?'bj':'rl'
 }
 return {move,draw,hit:touch.hit,tableAt,get touring(){return entry!==null},skip(){if(entry!==null)entry=-1e9},actors,cpu:!!cpu,pack:cpu?null:batch,
  portrait:g=>face(g),voice:()=>performance.now()<speakUntil?speaking:'',
  project(stage,lens,steady=false){
   if(steady&&!cpu&&pace.frame(performance.now())){W=0;if(pace.level>1)key.castShadow=false}
   if(!size())return;
   dirty=true;
   if(cpu)cpu.render(stage,lens,W,H);
   else{stage.environment=scene.environment;stage.environmentIntensity=.5;post.wash.set(0,0,0);post.render(stage,lens,W,H,looks.film)}
  },
  // Where a speaker's head is, in canvas pixels.
  feel(id,m,ms){actors[id]?.feel?.(m,ms)},
  anchor(id){
   const a=actors[id];if(!a)return null;
   const v=a.root.localToWorld(vec(0,crown[id],0)).project(camera);return [(1+v.x)*canvas.clientWidth/2,(1-v.y)*canvas.clientHeight/2,v.z]
  },
  // Table feedback: a short knock, and a slow lean while a reel is pending.
  punch(v){kick=v},lean(v){zoomTo=v},
  mood(kind){air?.start(kind,performance.now())},
  speak(id,ms){speaking=id;speakUntil=performance.now()+ms},
  // Look freely round the room from where you sit.
  roam(yes){free=yes?{yaw:0,pitch:0,vy:0,vp:0,x:0,y:0,held:false}:null;panX=panY=0;dirty=true},
  release(){if(free)free.held=false},
  pan(dx,dy,first){
   if(free){
    if(first)free.x=free.y=0;const turn=2*Math.atan(Math.tan(camera.fov*PI/360)*camera.aspect)/canvas.clientWidth*1.35,a=(dx-free.x)*turn,b=(dy-free.y)*turn;
    free.x=dx;free.y=dy;free.yaw+=a;free.pitch+=b;free.vy=a*.7;free.vp=b*.6;free.held=true;dirty=true;return
   }
   // The view stays where it was turned; the next drag carries on from there.
   if(first)panFrom=[panX,panY];panX=clamp(panFrom[0]+dx*.0036,-.88,.88);panY=clamp(panFrom[1]+dy*.0028,-.43,.58);dirty=true
  },
  get turned(){return !free&&Math.abs(panX)+Math.abs(panY)>.03},
  face(){panX=panY=0;dirty=true},
  // Walk up to the opening in the wall and through it.
  enter(ms=1050){
   const f=vec(0,0,-1).applyQuaternion(camera.quaternion);look={p:camera.position.clone(),c:camera.position.clone().addScaledVector(f,9),v:look.v,h:look.h};panX=panY=0;free=null;
   travel={from:look,to:{p:vec(9.3,1.75,.72),c:vec(14,1.45,.2),v:54,h:46},at:performance.now(),duration:ms};dirty=true
  },
  // The poker table and the way in to the races stand by the side walls: where
  // their signs belong now, held at the edge while they are out of the picture.
  beside(name){
   const [x,y,z]=name==='poker'?[-6.0,0,3.7]:[7.7,0,.9],s=x<0?0:1,v=vec(x,y,z).applyMatrix4(camera.matrixWorldInverse);
   if(v.z>-1.2)return [s,.6,s?1:-1];
   v.applyMatrix4(camera.projectionMatrix);const X=(1+v.x)/2;return [clamp(X),clamp((1-v.y)/2,.3,.68),X<.04?-1:X>.96?1:0]
  },
  // Where something seen at (x,y) from the front is now, in fractions of the
  // picture; null once it has been turned out of sight.
  drift(x,y){
   const v=vec(x*2-1,1-y*2,.5).applyMatrix4(camera.projectionMatrixInverse).applyQuaternion(front).applyQuaternion(camera.quaternion.clone().invert());
   if(v.z>-.05)return null;v.applyMatrix4(camera.projectionMatrix);return [(1+v.x)/2,(1-v.y)/2]
  },
  throwItem({target,thing,power}){
   const start=look.p.clone().add(vec(.24,-.35,-.29).applyQuaternion(camera.quaternion));
   throwing={target,prop:props[thing],at:performance.now(),start,power}
  }
 }
}
