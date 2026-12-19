// Midnight on the trawler: a soaked visitor returns from the sea.
// Model positions are deck-local. No Date, RNG, scene objects, or calls into the
// payout system in the simulation; a camera cut must never advance a catch.
import {cabinWallAt,clearWheelhouseLine} from './cabin-supply.mjs';

const PI=Math.PI, sin=Math.sin, cos=Math.cos;
const clamp=(a,b=0,c=1)=>Math.max(b,Math.min(c,a));
const ease=(a,b,t)=>{const f=clamp((t-a)/(b-a));return f*f*(3-2*f);};
const lerp=(a,b,f)=>a+(b-a)*f;
const turn=(a,b,f)=>a+Math.atan2(sin(b-a),cos(b-a))*f;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const person=({x,z}={})=>({x:clamp(Number.isFinite(x)?x:0,-2,2),z:clamp(Number.isFinite(z)?z:1.4,-6.45,6)});
const EPS=1e-8;
export const COLDSTORE_TIME=Object.freeze({breach:4.8,chase:18,caught:3.2,escaped:2.8});
const CHARGE_AT=[2.3,6.4,10.4,14.0], WIND=.83, RUSH=.82;
const TOOLS=[
 {x:0,z:2.15,width:1.16,height:.87}, // first bench is knocked aside on entry
 {x:-.58,z:-.73,width:1.32,height:.63},
 {x:.77,z:-3.05,width:1.23,height:.96},
 {x:-.31,z:-5.1,width:1.10,height:.65}
];

// Visibility graph around the actual wheelhouse, including the narrow door.
// It matters that the red charge cannot hit a player through its walls.
const doors=[[-1.47,2.66],[1.47,2.66],[-1.47,5.64],[1.47,5.64],[0,2.62],[0,3.40]].map(([x,z])=>({x,z}));
function open(a,b,r=.085){
 const n=Math.max(1,Math.ceil(dist(a,b)/.067));
 for(let i=1;i<=n;i++)if(cabinWallAt(lerp(a.x,b.x,i/n),lerp(a.z,b.z,i/n),r))return false;
 return true;
}
const arcs=doors.map((a,i)=>doors.map((b,j)=>i!==j&&open(a,b)?dist(a,b):Infinity));
const shortest=arcs.map((row,i)=>row.map((d,j)=>i===j?0:d));
for(let k=0;k<doors.length;k++)for(let i=0;i<doors.length;i++)for(let j=0;j<doors.length;j++){
 shortest[i][j]=Math.min(shortest[i][j],shortest[i][k]+shortest[k][j]);
}
function nextPoint(a,b){
 if(open(a,b))return b;
 let best=Infinity,point=null;
 const last=doors.map(p=>open(p,b)?dist(p,b):Infinity);
 for(let i=0;i<doors.length;i++){
  const p=doors[i],start=dist(a,p);
  if(start<.035||!open(a,p))continue;
  for(let j=0;j<doors.length;j++){
   const d=start+shortest[i][j]+last[j];
   if(d<best-.005){best=d;point=p;}
  }
 }
 return point||b;
}
function bearing(a,b){
 const d=dist(a,b);
 return d>.0001?{x:(b.x-a.x)/d,z:(b.z-a.z)/d}:{x:0,z:-1};
}
function chargeLine(e,p){
 const d=bearing(e,p);
 let r=0;
 for(let i=1;i<=115;i++){
  const step=i*.055,x=e.x+step*d.x,z=e.z+step*d.z;
  if(Math.abs(x)>2.14||z< -6.52||z>6.13||cabinWallAt(x,z,.09))break;
  r=step;
 }
 return {x:e.x,z:e.z,dx:d.x,dz:d.z,length:r};
}
export function createColdstore({charm=false}={}){
 return {
  stage:'breach',age:0,t:0,left:COLDSTORE_TIME.chase,
  x:0,z:3.63,yaw:PI,walk:0,mode:'hidden',dash:null,dashes:0,
  charm:!!charm,charmUsed:false,protectedUntil:-1,wardAt:-99,stunUntil:-1,
  broken:TOOLS.map(()=>-1),lastCrash:-99,caughtAt:null,outcome:null
 };
}
function phase(e,stage){e.stage=stage;e.age=0;e.mode=stage;e.dash=null;}
function chase(e,dt,p){
 const t=e.age;
 e.left=Math.max(0,COLDSTORE_TIME.chase-t);
 const beforeX=e.x,beforeZ=e.z;
 if(t>=e.stunUntil&&e.dashes<CHARGE_AT.length&&t+EPS>=CHARGE_AT[e.dashes]){
  e.dashes++;
  // If a wall is between them, close on the next actual corner instead
  // of warning about a charge that cannot ever reach the other side.
  const target=nextPoint(e,p);
  e.dash={...chargeLine(e,target),at:t};
 }
 const d=e.dash,q=d?t-d.at:Infinity;
 if(t<e.stunUntil||t<.69){e.mode='recover';e.dash=null;}
 else if(d&&q<WIND){
  e.mode='wind';e.yaw=turn(e.yaw,Math.atan2(d.dx,d.dz),1-Math.exp(-dt*12));
 }else if(d&&q<WIND+RUSH){
  const r=d.length*ease(0,RUSH,q-WIND);
  e.mode='rush';e.x=d.x+r*d.dx;e.z=d.z+r*d.dz;
 }else if(d&&q<WIND+RUSH+.51){
  e.x=d.x+d.length*d.dx;e.z=d.z+d.length*d.dz;e.mode='recover';
 }else{
  e.dash=null;e.mode='walk';
  const target=nextPoint(e,p),v=bearing(e,target);
  const speed=(1.75+.74*(t/18)+.18*sin(3.1*t))*dt;
  const step=Math.min(dist(e,target),speed);
  const x=e.x+v.x*step,z=e.z+v.z*step;
  if(!cabinWallAt(x,z,.08)){e.x=x;e.z=z;}
  if(step>EPS)e.yaw=turn(e.yaw,Math.atan2(v.x,v.z),1-Math.exp(-dt*8));
 }
 e.walk+=Math.hypot(e.x-beforeX,e.z-beforeZ);
 for(let i=1;i<TOOLS.length;i++){
  if(e.broken[i]>=0)continue;
  const o=TOOLS[i];
  if(Math.abs(e.z-o.z)<.44&&Math.abs(e.x-o.x)<o.width*.5+.21){
   e.broken[i]=e.lastCrash=e.t;
   if(!e.dash)e.stunUntil=t+.26;
  }
 }
 if(t>=1.10-EPS&&t>=e.protectedUntil&&dist(e,p)<.68&&clearWheelhouseLine(e.x,e.z,p.x,p.z)){
  if(e.charm&&!e.charmUsed){
   e.charmUsed=true;e.wardAt=e.t;e.protectedUntil=t+2;e.stunUntil=t+1.43;e.dash=null;e.mode='recover';
  }else{
   e.caughtAt={...p};phase(e,'caught');return;
  }
 }
 if(t>=COLDSTORE_TIME.chase-EPS){e.left=0;e.exitX=e.x;e.exitZ=e.z;phase(e,'escaped');}
}
function tick(e,dt,p){
 e.t+=dt;e.age+=dt;
 const a=e.age;
 if(e.stage==='breach'){
  const r=ease(1.82,3.60,a);
  e.mode=a<1.84?'hidden':'emerge';e.z=lerp(3.63,1.60,r);e.walk=2.03*r;
  if(a>=2.83&&e.broken[0]<0)e.broken[0]=e.lastCrash=e.t;
  if(a>=COLDSTORE_TIME.breach-EPS)phase(e,'chase');
 }else if(e.stage==='chase')chase(e,dt,p);
 else{
  if(e.stage==='escaped'){
   const f=ease(.4,1.35,a);
   e.x=lerp(e.exitX,(e.exitX<0?-1:1)*3.9,f);
   e.z=e.exitZ+f*.72;
  }
  if(a>=COLDSTORE_TIME[e.stage]-EPS)e.outcome=e.stage;
 }
}
export function stepColdstore(e,dt,player={}){
 if(!e||!Number.isFinite(dt)||dt<=0)return e?.outcome||null;
 const p=person(player);
 for(let left=dt;left>EPS&&!e.outcome;){
  const n=Math.min(left,1/120,COLDSTORE_TIME[e.stage]-e.age);
  tick(e,n,p);left-=n;
 }
 return e.outcome;
}

// All chase-only objects are built once, lazily, and shared between voyages.
// The returned visitor uses the game's original mesh, never the actor carrying
// the fishing rod, so TV retirement and the ship's roster remain untouched.
// The cast was baked from the same mesh as the earlier confrontation scene.
// Reuse its narrowed eyelids and clenched expression on the visitor only;
// never touch the source's geometry, which is shared with ordinary trips.
function midnightFace(T,ghost){
 const g=ghost.geometry,attr=g?.attributes;
 if(!attr?.color||g.index||attr.position.count!==9066)return;
 const p=attr.position;
 // Signature of the small, separate W-shaped smile in Ondas's baked muzzle.
 if(Math.abs(p.getX(8022)+.074)>.002||Math.abs(p.getY(8022)-1.245)>.002||Math.abs(p.getZ(8022)-.551)>.002)return;
 const local=ghost.geometry=g.clone(),{position,color}=local.attributes;
 const mask=new T.Color(0x452b20);
 for(let i=0;i<position.count;i++){
  const y=p.getY(i),x=Math.abs(p.getX(i)),z=p.getZ(i);
  if(y>1.30&&y<1.50&&x>.11&&x<.43&&z>.21&&color.getY(i)>.7)color.setXYZ(i,mask.r,mask.g,mask.b);
  if(i>=8022&&i<8106)position.setZ(i,z-.073);
 }
 // Project each vertex directly onto the original muzzle/face, following
 // the curvature even in profile. Build one mesh once, no per-frame rays.
 ghost.updateMatrixWorld(true);
 const ray=new T.Raycaster(new T.Vector3(),new T.Vector3(0,0,-1),0,2);
 const data=[],colors=[],indices=[];
 function patch(hex,edge,lift){
  const n=edge.length,base=data.length/3,col=new T.Color(hex);
  const u=edge.reduce((s,p)=>s+p[0],0)/n,v=edge.reduce((s,p)=>s+p[1],0)/n;
  function sample(x,y){
   ray.ray.origin.set(x,y,1);
   const hit=ray.intersectObject(ghost,false)[0];
   if(!hit)return false;
   data.push(x,y,hit.point.z+lift);colors.push(col.r,col.g,col.b);return true;
  }
  if(!sample(u,v))return;
  for(let j=1;j<=3;j++)for(const [x,y] of edge)if(!sample(lerp(u,x,j/3),lerp(v,y,j/3)))return;
  for(let i=0;i<n;i++){
   const a=base+1+i,b=base+1+(i+1)%n;
   indices.push(base,a,b);
   for(let j=0;j<2;j++){
    const x=a+j*n,y=b+j*n;indices.push(x,x+n,y,y,x+n,y+n);
   }
  }
 }
 for(const s of [-1,1]){
  const mirror=pts=>pts.map(([x,y])=>[x*s,y]);
  patch(0xeadcc2,mirror([[.125,1.373],[.198,1.391],[.282,1.424],[.405,1.456],[.366,1.389],[.314,1.347],[.229,1.346],[.164,1.355]]),.012);
  patch(0x160f0e,mirror(Array.from({length:14},(_,j)=>[.251+.043*cos(PI*j/7),1.380+.034*sin(PI*j/7)])),.019);
  patch(0x221412,mirror([[.105,1.412],[.203,1.465],[.296,1.504],[.422,1.505],[.397,1.471],[.284,1.445],[.173,1.399],[.105,1.36]]),.025);
 }
 patch(0x251612,[[-.106,1.179],[-.052,1.227],[.049,1.227],[.106,1.179],[.051,1.151],[-.051,1.151]],.009);
 patch(0xe4d7bb,[[-.077,1.182],[-.036,1.21],[.036,1.21],[.077,1.182],[.04,1.166],[-.04,1.166]],.015);
 patch(0x281710,[[-.068,1.184],[0,1.196],[.069,1.184],[.058,1.179],[0,1.187],[-.058,1.179]],.019);
 const face=new T.BufferGeometry();
 face.setAttribute('position',new T.Float32BufferAttribute(data,3));face.setAttribute('color',new T.Float32BufferAttribute(colors,3));face.setIndex(indices);face.computeVertexNormals();
 const m=new T.Mesh(face,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));m.name='海から戻ったオンダス・険しい表情';ghost.add(m);
}

function buildSet(T,boat,poses){
 const root=new T.Group();root.name='深夜の帰還';boat.add(root);
 const cube=new T.BoxGeometry(1,1,1);
 const sphere=new T.SphereGeometry(1,12,8);
 const small=new T.OctahedronGeometry(1);
 const palette=new Map();
 function paint(color,lit=false){
  const key=color+(lit?0x1000000:0);
  if(!palette.has(key))palette.set(key,lit?new T.MeshBasicMaterial({color,fog:false}):new T.MeshLambertMaterial({color}));
  return palette.get(key);
 }
 function add(g,geometry,color,x,y,z,w,h,d,glow){
  const m=new T.Mesh(geometry,paint(color,glow));
  m.scale.set(w,h,d);m.position.set(x,y,z);g.add(m);return m;
 }
 const box=(g,...args)=>add(g,cube,...args),egg=(g,...args)=>add(g,sphere,...args);
 const group=(parent,x=0,y=0,z=0)=>{const m=new T.Group();m.position.set(x,y,z);parent.add(m);return m;};
 const ice=0xaff8fd,steel=0x415968,lead=0x0c1e30,red=0xff402c,white=0xeefbf7;
 const railX=2.60, railZ=.42;
 const hands=[-.31,.31].map((off,i)=>{
  const wrist=group(root), arm=egg(root,0x172e47,0,0,0,.087,1,.09);
  egg(wrist,0xc88754,0,0,0,.095,.074,.111);
  for(let j=0;j<4;j++)egg(wrist,0xd09a65,-.053-j*.014,.009,(j-1.45)*.045,.054,.04,.024);
  return {wrist,arm,off,i};
 });
 const wake=Array.from({length:3},(_,i)=>{
  const m=add(root,new T.TorusGeometry(1,.023,3,22),i%2?0x719faf:0xaddae3,0,0,0,1,1,1,true);
  m.name='舷側の水しぶき';m.rotation.x=-PI/2;return m;
 });
 const lights=group(root);
 for(const side of [-1,1]){
  for(const z of [-4.84,-2,.84,3.75,5.75]){
   box(lights,red,side*2.66,.56,z,.07,.2,.075,true);
   box(lights,0xff9979,side*2.66,.56,z,.083,.065,.085,true);
  }
 }
 const traveler=group(root);traveler.name='オンダス・帰還';
 const ond=poses?.ondas;
 if(ond){
  const ghost=ond.clone(!ond.isMesh);ghost.rotation.set(0,0,0);
  ghost.position.set(0,0,0);ghost.visible=true;midnightFace(T,ghost);traveler.add(ghost);
 }
 // Cold torn mist and drops of brine below the returning character.
 const shards=Array.from({length:21},(_,i)=>add(root,small,i%3?ice:white,0,0,0,1,1,1,true));
 const drops=Array.from({length:9},()=>add(root,small,ice,0,0,0,1,1,1,true));
 const benches=TOOLS.map(({x,z,width:w,height:h},i)=>{
  const o=group(root,x,0,z);o.name=i%2?'魚箱':'仕切り台';
  const color=i%2?0x876040:0x457478;
  for(let n=0;n<4;n++)box(o,color,0,h*(1-(n+.5)*.215),0,w,h*.196,.12);
  for(const side of [-1,1]){
   box(o,i%2?0xb58c5c:steel,side*w*.42,h*.5,0,.063,h,.2);
   box(o,lead,side*w*.42,.072,0,.105,.14,.46);
  }
  box(o,i%2?0xc39d6e:0x819591,0,h,0,w*1.06,.077,.48);
  box(o,0xe4ad55,0,h-.068,-.076,w*.72,.054,.03);
  const pieces=o.children.map((part,j)=>({part,p:part.position.clone(),sign:j%2?1:-1}));
  return {o,pieces};
 });
 // An oilskin, reflective hood and short boots distinguish the player in
 // the chase's fixed-axis crane shot. The ship's crew have no yellow gear.
 const runner=group(root);runner.name='あなた';
 const amber=0xf6b517, rubber=0x142635;
 egg(runner,amber,0,1,0,.31,.448,.226,true);
 box(runner,0xe8f9cb,0,1.16,0,.562,.075,.41,true);
 egg(runner,amber,0,1.53,0,.256,.291,.285,true);
 egg(runner,rubber,0,1.50,.134,.207,.20,.194);
 box(runner,white,0,1.57,.287,.29,.045,.051,true);
 const limbs=[];
 for(const side of [-1,1]){
  const arm=group(runner,.316*side,1.298,0),leg=group(runner,side*.145,.738,0);
  egg(arm,amber,0,-.22,0,.107,.335,.111,true);egg(arm,rubber,0,-.54,.021,.097,.105,.10);
  box(leg,0x283d45,0,-.285,0,.202,.59,.213);box(leg,rubber,0,-.617,.064,.221,.217,.355);
  limbs.push({side,arm,leg});
 }
 function halo(g,color,r){
  const m=add(g,new T.TorusGeometry(r,.033,4,28),color,0,.099,0,1,1,1,true);
  m.rotation.x=-PI/2;return m;
 }
 const life=halo(root,0x79ffec,.49),danger=halo(root,red,.603);
 const cones=group(root);
 for(let j=0;j<7;j++)for(const side of [-1,1]){
  const v=box(cones,0xff693c,side*.128,.115,j/7+.072,.036,.016,.087,true);v.rotation.y=-side*.15;
 }
 const ward=group(root);halo(ward,0x98ffff,.62);halo(ward,white,.55);
 const sail=group(root);
 for(let n=0;n<16;n++){
  const orb=egg(sail,n%2?0x7ebcce:0xadf8fc,0,.5,(n-7.5)*.43,.4,.58+sin(n)*.16,.52,true);
  orb.rotation.x=n*.25;
 }
 return {root,traveler,hands,wake,railX,railZ,shards,drops,benches,runner,limbs,life,danger,cones,ward,sail};
}

function createOverlay(field){
 if(!field?.ownerDocument)return null;
 const doc=field.ownerDocument,section=doc.createElement('section');
 section.className='cold-reel';section.hidden=true;section.setAttribute('aria-label','深夜の帰還');
 const add=(tag,cls,copy='',parent=section)=>{
  const el=doc.createElement(tag);el.className='cold-'+cls;el.textContent=copy;parent.append(el);return el;
 };
 add('div','grade');
 const placard=add('div','placard'),strap=add('span','strap','',placard),title=add('b','headline','',placard);
 const countdown=add('strong','countdown'),sub=add('span','aside');
 sub.setAttribute('role','status');
 const self=add('i','self','自分'),hunter=add('i','hunter','オンダス');
 const dark=add('div','black'),message=add('div','record','',dark);
 add('span','record-time','翌朝　／　漁獲帳',message);add('strong','record-count','乗船中：１人',message);
 add('span','record-name','オンダス',message);
 field.append(section);
 return {section,strap,title,countdown,sub,self,hunter,dark,message};
}

function text(el,s){if(el.textContent!==s)el.textContent=s;}
const cueTable=[[.48,'splash',.08],[1.14,'boardRail',.13],[1.47,'grab'],[1.84,'splash',.28],[2.30,'boardRail',.1],[2.61,'boardBoot'],[3.24,'boardBoot',.23],[4.06,'coldPulse']];
export function createColdstoreView(T,{boat,actors={},poses={},camera,field,onCue=()=>{},onShake=()=>{}}){
 const overlay=createOverlay(field);
 const V=()=>new T.Vector3(),a=V(),b=V(),up=new T.Vector3(0,1,0),local=new T.Matrix4(),mark=V();
 const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches??false;
 const initial={},extras=['suzuki','nu','arrow'];
 let set=null,event=null,last=-1,prevMode='',stepCount=0,playerYaw=PI,run=0,motion=0,prevPlayer=null;
 let focusX=0,focusZ=0,height=6,hit=0;
 function reset(){
  if(set)set.root.visible=false;
  if(overlay)overlay.section.hidden=true;
  if(field)delete field.dataset.coldstore;
  for(const id of extras){
   if(!initial[id])continue;
   actors[id].position.copy(initial[id].p);actors[id].rotation.copy(initial[id].r);actors[id].visible=initial[id].visible;delete initial[id];
  }
  last=-1;event=null;prevMode='';stepCount=run=motion=hit=0;playerYaw=PI;prevPlayer=null;
 }
 function cue(name,force=0,pattern=18){
  onCue(name);if(force&&!calm){hit=Math.max(hit,force);onShake(force,pattern);}
 }
 function begin(e,p,s){
  reset();event=e;
  if(!set)set=buildSet(T,boat,poses);
  set.root.visible=true;prevPlayer=p;
  for(const id of extras){
   if(!actors[id]||!s.crew?.[id]?.active)continue;
   initial[id]={p:actors[id].position.clone(),r:actors[id].rotation.clone(),visible:actors[id].visible};
  }
  focusX=p.x*.6;focusZ=p.z*.65+1.60*.35;height=5.8;
  if(overlay)overlay.section.hidden=false;
 }
 function place(el,x,y,z){
  mark.set(x,y,z);boat.localToWorld(mark);mark.project(camera);
  const left=clamp(50+50*mark.x,8,92),top=clamp(50-50*mark.y,13,87);
  el.style.left=left.toFixed(2)+'%';el.style.top=top.toFixed(2)+'%';
  return {left,top};
 }
 function paint(e,p){
  if(!overlay)return;
  const {section,strap,title,countdown,sub,self,hunter,dark,message}=overlay;
  const stage=e.stage,t=e.age,live=stage==='chase',breach=stage==='breach',escaped=stage==='escaped';
  if(field.dataset.coldstore!==stage)field.dataset.coldstore=stage;
  if(section.dataset.stage!==stage)section.dataset.stage=stage;
  const loading=e.t-e.wardAt<1.8;
  const warning=e.mode==='wind'||e.mode==='rush';
  section.classList.toggle('frost',loading);
  section.classList.toggle('alarm',warning);
  text(strap,breach?'午前２時１４分　／　右舷':live?'深夜の帰還':escaped?'午前５時４２分　／　夜明け':'午前２時　／　通信途絶');
  text(title,breach?(t<1.84?'波の向こうに、誰かいる。':'オンダスが戻った。'):live?'夜明けまで逃げろ':escaped?'逃げ切った！':'');
  countdown.hidden=!live;if(live)text(countdown,String(Math.ceil(e.left)).padStart(2,'0')+'秒');
  self.hidden=hunter.hidden=!live;
  if(live){
   const me=place(self,p.x,1.9,p.z),foe=place(hunter,e.x,2.13,e.z);
   // These two can overlap at the cut to play, when the hunter is very
   // close. Split the captions horizontally without hiding the runner.
   section.classList.toggle('together',Math.abs(me.left-foe.left)<9&&Math.abs(me.top-foe.top)<7);
   section.classList.toggle('hunter-left',me.left>foe.left);
  }
  text(sub,breach?(t<2?'手が、手すりに掛かった。':t<3.57?'「俺を落として、終わりだと思ったか？」':'左スティックで逃げろ。反撃は効かない。'):
   live?(loading?'厄除け札が身代わりになった！':warning?'突進だ！　横に逃げろ':e.age<3.8?'黄色が自分。左スティックで逃げろ！':e.charm&&!e.charmUsed?'厄除け札　有効':''):
   escaped?'波が、あいつだけを連れ去った。':'');
  sub.hidden=!sub.textContent;
  const darkness=breach?1-ease(.02,.55,t):stage==='caught'?ease(.64,1.02,t):escaped?ease(2.24,2.8,t):0;
  dark.style.opacity=String(darkness);
  message.style.opacity=String(stage==='caught'?ease(1.29,1.72,t):0);
 }
 function setDressing(e){
  const t=e.t, intro=e.stage==='breach', {railX,railZ}=set;
  for(let i=0;i<set.wake.length;i++){
   const m=set.wake[i],q=(t-.42-i*.16)/1.68;
   m.visible=intro&&q>0&&q<1;
   if(m.visible){m.position.set(railX+.67+q*.50,-.69+i*.028+sin(t*6)*.085,railZ-.10);m.scale.set(.23+q*1.06,.24+q*.92,Math.max(.04,1-q));}
  }
  for(let i=0;i<set.shards.length;i++){
   const m=set.shards[i],u=(t-(i<8?.41:1.73)-i*.011)/1.40;
   m.visible=intro&&u>0&&u<1;
   if(!m.visible)continue;
   const s=(1-u)*(.028+(i%5)*.009);
   m.scale.set(.5*s,2.5*s,s);
   m.position.set(railX+.53+sin(i*2.4)*(.31+u*1.37)-.62*u,-.68+u*(2.6+i%4)-u*u*4.53,railZ+(2.06+cos(i*3.1))*u*sin(i*2.2));
   m.rotation.set(u*5+i,2*u,4*u+i*2.65);
  }
  for(let i=0;i<set.benches.length;i++){
   const {o,pieces}=set.benches[i],broke=e.broken[i],d=broke===-1?-1:t-broke;
   o.visible=d<1.2;
   if(!o.visible)continue;
   for(let j=0;j<pieces.length;j++){
    const {part,p,sign}=pieces[j];
    part.position.copy(p);part.rotation.set(0,0,0);
    if(d<0)continue;
    part.position.x+=sign*d*(1.4+(j%4)*.54);
    part.position.y+=d*(1.15+(j%3)*.93)-4.60*d*d;
    part.position.z+=d*(cos(j*1.72)*1.27-.78);
    part.rotation.set(d*(j-4),d*sign*4,d*(j%5-2)*1.43);
   }
  }
 }
 function characters(e,p,dt){
  const {traveler,runner,life,danger,limbs,cones,ward,sail}=set;
  const t=e.t,live=e.stage==='chase',over=e.stage==='escaped',dug=e.stage==='caught';
  const burst=e.mode==='rush',load=e.mode==='wind',step=e.walk*7.54;
  const leap=over?ease(.36,1.53,e.age):0,side=over?Math.sign(e.exitX||1):1;
  const hop=over?leap*(1-leap)*4.74-5*ease(.91,1.56,e.age):0;
  traveler.visible=t>=1.84&&leap<1;
  traveler.position.set(e.x,.023+.064*Math.abs(sin(step))+hop,e.z);
  traveler.rotation.set((burst?.37:load?.221:.049)+sin(t*3.1)*.042+leap*3.87,e.yaw+leap*1.37,cos(step)*.058+side*leap*1.91,'YXZ');
  const climbing=e.stage==='breach', rail=set.railX;
  if(climbing){
   const a=e.age, lift=ease(.93,2.55,a), overRail=ease(2.35,3.00,a), land=ease(2.84,3.46,a), settle=ease(3.44,4.65,a);
   traveler.visible=a>.58;
   traveler.position.set(lerp(rail+.43,rail-1.01,overRail)*(1-settle),-1.78+2.62*lift-.82*land+sin(t*7)*.076*(1-land),lerp(set.railZ,e.z,settle));
   traveler.rotation.set(.07*(1-land),turn(-PI*.50,PI,settle),-sin(overRail*PI)*1.02+.095*sin(t*8)*(1-land),'YXZ');
  }
  for(const h of set.hands){
   const a=e.age,start=1.05+h.i*.32,reach=ease(start-.39,start,a),release=ease(2.68+h.i*.13,3.04+h.i*.13,a);
   h.arm.visible=h.wrist.visible=climbing&&reach>.02&&release<.96;
   if(!h.arm.visible)continue;
   const x=rail+.38*(1-reach)-release*.43,y=lerp(-.36,.84,reach)+release*.15,z=set.railZ+h.off;
   h.wrist.position.set(x,y,z);h.wrist.rotation.y=h.i?-.2:.22;
   const ax=traveler.position.x+.02,ay=traveler.position.y+.86,az=traveler.position.z+h.off*.86;
   h.arm.position.set((x+ax)*.50,(y+ay)*.50,(z+az)*.50);
   b.set(x-ax,y-ay,z-az);h.arm.scale.y=Math.max(.02,b.length()*.50);h.arm.quaternion.setFromUnitVectors(up,b.normalize());
  }
  for(let i=0;i<set.drops.length;i++){
   const m=set.drops[i],u=(t*1.41+i*.473)%1;
   m.visible=traveler.visible&&u<.91;
   if(!m.visible)continue;
   const w=.018+(i%3)*.004;
   m.position.set(traveler.position.x+sin(i*2.29)*.457,traveler.position.y+1.54*(1-u*u),traveler.position.z+.397*cos(i*2.29));
   m.scale.set(w,w*3,w);
  }
  for(let i=0;i<extras.length;i++){
   const id=extras[i],c=initial[id];if(!c)continue;
   const g=actors[id],s=i===0?-1:1,f=ease(1.52+i*.28,3.5+i*.34,t);
   g.visible=!climbing&&c.visible;
   g.position.set(lerp(c.p.x,s*2.17,f),c.p.y+sin(f*5*PI)**2*.082,lerp(c.p.z,[1.86,.1,-4.27][i],f));
   const face=Math.atan2(e.x-g.position.x,e.z-g.position.z)-(poses[id]?.rotation.y||0);
   g.rotation.set(c.r.x-f*(.115+sin(t*5)*.029),turn(c.r.y,face,f),c.r.z-.081*s*f,'YXZ');
  }
  const travel=dist(prevPlayer,p),rate=1-Math.exp(-dt*17);
  if(travel>.0001)playerYaw=turn(playerYaw,Math.atan2(p.x-prevPlayer.x,p.z-prevPlayer.z),rate);
  motion=lerp(motion,dt>0?clamp(travel/dt/3.7):0,rate);
  run+=travel*4.85;prevPlayer=p;
  runner.visible=(live||over||t>=3.88)&&!dug;
  runner.position.set(p.x,.017+motion*.102*Math.abs(sin(run)),p.z);
  runner.rotation.set(.21*motion,playerYaw,0,'YXZ');
  for(const {arm,leg,side} of limbs){
   arm.rotation.x=.64*sin(run)*side*motion-.16;
   leg.rotation.x=-.68*sin(run)*side*motion;
   arm.rotation.z=side*(.24+.18*motion);
  }
  life.visible=danger.visible=live;life.position.set(p.x,.105,p.z);danger.position.set(e.x,.102,e.z);
  danger.scale.setScalar(load?1+.21*(1+sin(t*13)):.98);
  const d=e.dash;cones.visible=live&&(load||burst)&&d?.length>.09;
  if(cones.visible){cones.position.set(d.x,0,d.z);cones.rotation.y=Math.atan2(d.dx,d.dz);cones.scale.set(3.23,1,d.length);}
  const u=(t-e.wardAt)/1.24;ward.visible=u>=0&&u<1;
  if(ward.visible){ward.position.set(p.x,u*1.83,p.z);ward.scale.setScalar(1+.56*sin(u*PI));}
  sail.visible=over&&e.age<1.67;
  if(sail.visible){
   const v=ease(0,1.66,e.age);
   sail.position.set(lerp(e.exitX-side*3.4,side*5.17,v),-.44+sin(v*PI)*.73,e.exitZ);
   sail.scale.set(1.7,2.9*sin(v*PI),1);
  }
 }
 function frame(e,p,dt){
  const t=e.t,breach=e.stage==='breach',caught=e.stage==='caught';
  const aim=e.caughtAt||p;
  if(breach&&t<3.88){
   // Look down over starboard, then track the climb onto the deck.
   const pan=ease(2.72,3.88,t),rise=ease(.81,2.91,t);
   a.set(.67-pan*.34,1.62+pan*.03,-1.85-pan*.18);
   b.set(lerp(3.14,set.traveler.position.x,pan),-.56+1.98*rise,lerp(set.railZ,set.traveler.position.z,pan));
  }else if(caught){
   const u=ease(0,.75,e.age);
   a.set(e.x+sin(e.yaw)*(1.41-u*.63),1.53-u*.19,e.z+cos(e.yaw)*(1.41-u*.63));
   b.set(e.x,1.42,e.z);
  }else{
   // Fixed north-up crane, never orbit during play. Thumb direction and
   // screen direction agree even when the boat rolls or the pursuer dashes.
   const r=1-Math.exp(-dt*7.5),z=e.stage==='escaped'?e.exitZ:e.z;
   const desiredH=5.7+Math.max(0,Math.abs(z-aim.z)-2)*.97;
   focusX=lerp(focusX,(aim.x+e.x)*.39,r);
   focusZ=lerp(focusZ,(aim.z+z)*.50,r);
   height=lerp(height,desiredH,r);
   const h=Math.max(height,Math.max(Math.abs(z-focusZ),Math.abs(aim.z-focusZ))*2.17+1.57);
   b.set(focusX,.74,focusZ);
   a.set(focusX,h,focusZ+h*.21);
  }
  hit*=Math.exp(-dt*8);
  if(hit>.001){a.x+=sin(t*81)*hit*.38;a.y+=cos(t*69)*hit*.246;}
  local.lookAt(a,b,up);camera.position.copy(a);camera.quaternion.setFromRotationMatrix(local);
  camera.updateWorldMatrix(true,false);set.root.updateWorldMatrix(true,true);
 }
 function step(s,dt,player){
  const e=s?.phase==='coldstore'?s.coldstore:null;
  if(!e){if(event)reset();return;}
  const p=person(player);
  if(event!==e)begin(e,p,s);
  dt=clamp(Number(dt)||0,0,.10);
  const cross=time=>time>last&&time<=e.t;
  for(const [time,id,force] of cueTable)if(cross(time))cue(id,force);
  if(cross(e.lastCrash))cue('boardImpact',.16,[24,26,43]);
  if(cross(e.wardAt))cue('coldCharm',.18,[30,40,20]);
  if(prevMode!==e.mode){
   if(e.mode==='wind')cue('boardSaber',.09);
   if(e.mode==='rush')cue('boardSwing',.18);
   if(e.mode==='caught')cue('coldCaught',.37,[62,45,113]);
   if(e.mode==='escaped')cue('gust',.16);
  }
  if(e.stage==='escaped'){
   if(cross(COLDSTORE_TIME.breach+COLDSTORE_TIME.chase+.88))cue('splash',.27,[44,51,28]);
   if(cross(COLDSTORE_TIME.breach+COLDSTORE_TIME.chase+1.56))cue('coldEscape');
  }
  if(e.stage==='chase'){
   const beat=Math.floor(e.age*(1.02+e.age*.022));
   if(beat!==stepCount){cue('coldPulse');stepCount=beat;}
   if(e.mode==='walk'&&Math.floor(e.walk/.77)!==Math.floor((e.walk-dt*2.1)/.77))cue('boardBoot');
  }
  setDressing(e);characters(e,p,dt);frame(e,p,dt);paint(e,p);
  last=e.t;prevMode=e.mode;
 }
 return {step,reset};
}
