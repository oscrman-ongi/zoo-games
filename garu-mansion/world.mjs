import {staffActions,quietStaff,tickStaff} from './house-staff.mjs';
import {armoryPlan} from './armory-plan.mjs';
import {demolishedCell,demolitionAt,removedFurniture,lureDemolition,destroyed} from './demolition.mjs';
import {startVisitors,tickVisitors,visitPatrol,visitorActions,signalVisitor} from './visitors.mjs';
import {canDuel} from './blades.mjs';
import {stepRageMotion} from './rage-motion.mjs';
import {activeLure,cooling,lureById,lures} from './sound-lures.mjs';
import {courtPass,courtZone,westPass,westZone} from './villa-plan.mjs';
import {roomDoor,lockPanel,roomDoorOpen,doorBlocks,roomFittings,roomInstruction} from './owner-room.mjs';
export {roomDoor,lockPanel};
import {fixtures,fixtureById,smashed,onFixtureFace} from './hidden-fortune.mjs';
import {outdoorFurniture} from './garden.mjs';
import {villaCell,clubCells,clubPaths,clubTables,clubBenches,eastEdge,westLimit} from './villa-plan.mjs';
import {detour} from './garu-navigation.mjs';
import {advanceClimb,galleryCircuit,joinCircuit,sameFloor,startClimb} from './garu-floors.mjs';
import {galleryWalkable} from './balcony.mjs';
export {sameFloor};
import {advanceInspection,canSlip,inspectionSpot,localCue,playerFootstep,searchDuration,searching,slipSpot,walkBeat} from './stealth.mjs';
import {galleryMove,gallerySight,galleryStairs,nearestStair,stairActions,stairCamera,transitStair,libraryCore} from './balcony.mjs';
import {penthouseLoot,suiteWalls} from './penthouse.mjs';
import {displayState,claimShowcase,PAIR_BONUS,bellCount,quote,man,shortRoute,tickBells} from './showcase.mjs';
export const W=eastEdge+1,H=15,T=2.75;
export const GOAL=4500000, RETURN=0, RETURN_WARNING=0;
export const $=(c,r)=>({x:(c+.5)*T,z:(r+.5)*T});
export const inside=(c,r)=>westPass(c,r)||(r<0?courtPass(c,r):c>3&&c<17&&r>=0&&r<11||clubCells(c,r)||clubPaths(c,r));
export const grid=Array.from({length:H},(_,r)=>Array.from({length:W},(_,c)=>{
 if(c===0||c===W-1||r===H-1||r===0&&!inside(c,r))return 1;
 return villaCell(c,r)??0;
}));
// Signed rows are resolved through the plan, not negative array keys.
export const cellSolid=(c,r,s)=>!demolishedCell(s,c,r)&&(r<0||c<0?!courtPass(c,r)&&!westPass(c,r):!grid[r]||grid[r][c]!==0);
const at=cellSolid;
export const solid=(x,z,s)=>at(Math.floor(x/T),Math.floor(z/T),s);
export const inHouse=(x,z,s)=>inside(Math.floor(x/T),Math.floor(z/T))||demolishedCell(s,Math.floor(x/T),Math.floor(z/T));
export const len=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const zone=(x,z,s)=>!inHouse(x,z,s)?'庭園':x<16.5&&(z<0||x<0)?westZone(x,z):z<0?courtZone(x,z):
 x>=23*T?(z<4*T?'別棟・展示ホール':z>=8*T?'別棟・映写室':x<26*T?'別棟・プールラウンジ':'別棟・ビリヤード室'):
 x>=17*T?(z<T?'別棟への渡り廊下':'プールの庭道'):
 z/T<3?(z/T<1?'北のガラス廊下':x/T<8?'西の休憩廊':x/T<12?'北の展示廊':'東の渡り廊下'):
 (z/T<5?(x/T<8?'西の画廊':x/T<12?'書斎':'宝物庫'):(x/T<8?'客間':x/T<12?'大広間':'東のサロン'));
export const block=(x,z,r=.25,s)=>solid(x-r,z-r,s)||solid(x+r,z-r,s)||solid(x-r,z+r,s)||solid(x+r,z+r,s);
// One footprint table for the camera, Garu and the ground-floor path grid.
// The spiral stair core is permanent architecture, not a target or a prize.
// The garden imports the world's grid constants. Delay baking its furniture
// footprints until the first movement so module evaluation order is immaterial.
let obstacles;
function footprints(){
 return obstacles??=[...fixtures,...outdoorFurniture,libraryCore,...clubTables,...clubBenches,...armoryPlan,...roomFittings,
  ...loot.filter(o=>o.x>=23*T).map(o=>({x:o.x,z:o.z+.29,collisionWidth:1,collisionDepth:.82})),
  {x:63.835,z:17.875,collisionWidth:.66,collisionDepth:1.295}
 ].filter(o=>o.collisionWidth&&o.collisionDepth)
 .map(o=>({o,x:o.collisionX??o.modelX??o.x,z:o.collisionZ??o.modelZ??o.z,
  w:(o.axis==='x'?o.collisionDepth:o.collisionWidth)/2,
  h:(o.axis==='x'?o.collisionWidth:o.collisionDepth)/2}));
}
function decorDepth(s,x,z,r,upper=s.p.upper) {
 let depth=0;
 for(const b of footprints()){
  if(!!b.o.upper!==!!upper||b.o.hits&&smashed(s,b.o)||removedFurniture(s,b.o))continue;
  depth+=Math.max(0,Math.min(b.w+r-Math.abs(x-b.x),b.h+r-Math.abs(z-b.z)));
 }
 return depth;
}
function moveThroughDecor(s,dx,dz,r=.28){
 const p=s.p;
 if(p.upper){
  const end={x:p.x,z:p.z};
  galleryMove(end,dx,dz,r,s);
  dx=end.x-p.x;dz=end.z-p.z;
 }
 // Slide around intact furniture and allow recovery from an overlapping spawn.
 let a=decorDepth(s,p.x,p.z,r);
 if((p.upper||!block(p.x+dx,p.z,r,s)&&!doorBlocks(s,p.x+dx,p.z,r))&&decorDepth(s,p.x+dx,p.z,r)<=a+1e-5)p.x+=dx;
 a=decorDepth(s,p.x,p.z,r);
 if((p.upper||!block(p.x,p.z+dz,r,s)&&!doorBlocks(s,p.x,p.z+dz,r))&&decorDepth(s,p.x,p.z+dz,r)<=a+1e-5)p.z+=dz;
}
export function move(pos,dx,dz,r=.28){ if(!block(pos.x+dx,pos.z,r))pos.x+=dx;if(!block(pos.x,pos.z+dz,r))pos.z+=dz; }
export function visible(a,b,s){const n=Math.ceil(len(a,b)/.38);for(let i=1;i<n;i++){const t=i/n;if(solid(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,s))return false;}return true;}
export const garuVisible=s=>sameFloor(s)&&(s.n.upper?gallerySight(s.n,s.p):visible(s.n,s.p,s));
export const routes=[
 {name:'西の窓',kind:'窓',a:$(6,12),b:$(6,10),tip:'西の窓・施錠中',yaw:0},
 {name:'正面玄関',kind:'鍵',a:$(10,12),b:$(10,10),tip:'玄関・鍵で静かに入る',yaw:0},
 {name:'煙突の入口',kind:'煙突',a:$(14,12),b:{x:44.9,z:23.6},tip:'煙突から2階へ・一方通行',upper:true,oneWay:true,yaw:0},
 {name:'西庭の通気口',kind:'通気口',a:$(2,9),b:{x:13.8,z:11.6},tip:'通気口から静かに西の画廊へ',yaw:1.27,exitYaw:-Math.PI/2}
];
export const escape=$(10,13);
export const hasReturned=s=>s.n.state!=='away';
// Shutters seal behind the player, never across the original ingress.
// Older saves in the garden can still choose any of the four entrances.
export const gateUnlocked=s=>!!(s.entered&&roomDoorOpen(s)&&s.unlocked);
export const exitsSealed=s=>s.enteredAt!=null&&!gateUnlocked(s);
export const canEscape=s=>gateUnlocked(s)&&s.money>=GOAL;
export const entrySpawn=Object.freeze({x:escape.x,z:escape.z+.60});
export const keySpots=Object.freeze([[8,13],[12,13],[5,12],[15,12],[2,8],[17,13]].map(([c,r],i)=>Object.freeze({id:i,...$(c,r)})));
export function chooseKeySpot(random=Math.random,previous=null){
 const choices=previous?keySpots.filter(o=>o.id!==previous.id):keySpots;
 const i=Math.max(0,Math.min(choices.length-1,Math.floor(random()*choices.length)));
 return choices[i];
}
export const loot=[
 ['金の懐中時計',460000,5,10,'watch'],['ダイヤの指輪',570000,7,9,'gem'],
 ['純金の置物',680000,9,10,'statue'],['サファイア',520000,11,9,'gem'],
 ['限定の高級腕時計',850000,14,10,'watch'],['エメラルドの首飾り',720000,16,7,'gem'],
 ['赤い宝石',990000,15,3,'gem'],['王冠',1250000,13,3,'statue'],
 ['金貨の小箱',580000,9.72,3,'statue'],['銀の懐中時計',310000,9,4,'watch'],
 ['真珠の耳飾り',520000,5,3,'gem'],['幻のダイヤ',1410000,7,4,'gem'],
 // IDs 12–14 belong to the original upstairs displays.
 ['翠玉のオベリスク',660000,26,1,'gem',15],['純金の優勝杯',920000,29,6,'statue',16],['黄金のフィルムリール',1210000,23,11,'statue',17]
].map(([name,value,c,r,kind,id],i)=>({name,value,...$(c,r),kind,i:id??i,zone:zone($(c,r).x,$(c,r).z)}));
export const hides=[ [4,10,Math.PI],[7,7,Math.PI/2],[11,10,Math.PI],[16,10,Math.PI],[15,4,Math.PI/2],[11,3,0],[4,3,0],[16,6,0],[16,1,Math.PI/2],[23,6,-Math.PI/2] ]
.map(([c,r,yaw],i)=>({name:i%2?'収納棚':'クローゼット',...$(c,r),yaw,i,offset:.79}));
export const patrol=[[10,10],[10,6],[15,6],[16,9],[14,4],[16,3],
 [16,2],[23,2],[23,7],[23,10],[26,10],[29,9],[29,4],[29,0],[16,0],
 [14,1],[14,0],[10,0],[6,0],[6,3],[11,3],[10,6],[6,6],[5,3],[5,9],[10,9],
 // The western loop branches after 17 and returns to 18. Appending
 // these points preserves all existing waypoint and checkpoint IDs.
 [4,0],[-2,-1],[-2,3],[-5,5],[-7,1],[-7,-3],[-1,-5],[4,-4],[6,-4]
].map(([c,r])=>$(c,r));
export function nextCell(a,b,s){
 const sx=Math.floor(a.x/T),sz=Math.floor(a.z/T),tx=Math.floor(b.x/T),tz=Math.floor(b.z/T);
 if(at(tx,tz,s)||at(sx,sz,s))return null;if(sx===tx&&sz===tz)return b;
 // Signed columns need the full row stride: west cells must not alias
 // the neighbouring row's east club.
 const stride=W-westLimit,todo=[[sx,sz]],first=new Map([[sx+sz*stride,null]]);
 for(let i=0;i<todo.length;i++){const[c,r]=todo[i];for(const [dc,dr]of [[1,0],[-1,0],[0,1],[0,-1]]){
  const x=c+dc,z=r+dr,k=x+z*stride;if(at(x,z,s)||first.has(k))continue;const f=i?first.get(c+r*stride):$(x,z);if(x===tx&&z===tz)return f;first.set(k,f);todo.push([x,z]);
 }}return null;
}
export function fresh({random=Math.random,previousKeySpot=null}={}){
 return {p:{...entrySpawn,yaw:0,pitch:0,health:3,cool:0,hidden:null,upper:false,transition:null},n:{...$(10,10),upper:false,y:0,transition:null,yaw:Math.PI,state:'away',index:0,clock:0,target:null,rearm:0,hunt:0,stun:0,inspect:null,hold:0,look:0,clue:false,rage:false,rageSearchAt:0,braced:false,melee:null,meleeFollow:0,checked:new Set()},time:0,money:0,bag:[],key:false,keySpot:chooseKeySpot(random,previousKeySpot),entered:false,unlocked:false,enteredAt:null,exited:false,phase:'ready',hint:'',hintT:0,flash:0,newLoot:0,step:0,sound:[],notice:0,warning:false,ended:null,foundClues:new Set(),shatteredHides:new Set(),best:0,lastRoute:null};
}
export function tell(s,txt,d=2.5){s.hint=txt;s.hintT=d;}
export function beginPatrol(n){
 Object.assign(n,$(10,6),{state:'patrol',index:22,yaw:-Math.PI/2});
}
export function start(s){
 s.phase='play';s.warning=true;s.roomKey=false;s.roomOpen=false;s.unlocked=false;
 beginPatrol(s.n);
 startVisitors(s);
 tell(s,s.night?'◇ '+shortRoute(s.night)+'から「'+s.night.pair.name+'」を狙おう':
  'ガルおじは在宅中。静かに侵入しよう。',4);
}
export const face=(yaw,dx,dz)=>Math.sin(yaw)*dx-Math.cos(yaw)*dz;
export const fmt=n=>'¥'+Math.floor(n).toLocaleString('ja-JP');
function target(x,z) {return {x,z};}
function hearFootstep(s,range){
 const {p,n}=s;
 if(n.state!=='patrol'||!sameFloor(s)||(!p.upper&&!inHouse(p.x,p.z,s)))return;
 const d=len(n,p);
 if(d>range||d>range*.6&&!garuVisible(s))return;
 // A single footfall tells him where the sound came from, not where the
 // player goes next. No sight, no hunt and no proof of a break-in.
 Object.assign(n,{state:'inspect',target:target(p.x,p.z),clock:4,inspect:null,hold:0});
}
function hunt(s){const n=s.n;n.state='chase';n.hunt=10;n.clock=0;n.target=target(s.p.x,s.p.z);n.inspect=null;n.hold=0;}
function routeActions(s){
 const p=s.p,inward=!p.upper&&!inHouse(p.x,p.z,s),arr=[];
 if(p.hidden||p.transition||s.doorImpact)return arr;
 for(const [i,t] of routes.entries()){
  if(!inward&&(t.oneWay||!!p.upper!==!!t.upper))continue;
  const o=inward?t.a:t.b;
  if(len(o,p)>=2.20||!p.upper&&!visible(o,p,s))continue;
  const broken=s.breached?.has(i),sealed=!inward&&exitsSealed(s);
  const locked=sealed||i===0&&!broken;
  const name=sealed?'封鎖中・私室で解除':
   locked?t.tip:inward?(broken?(i===0?'割れた窓から客間へ':'壊れた玄関から大広間へ'):t.tip):
   canEscape(s)?t.name+'から脱出':t.name;
  arr.push({id:'route',name,o,i,inward,sign:t.kind,locked,sealed});
 }
 return arr;
}
function lootAction(s,o){
 const display=displayState(s,o);
 if(display==='empty')return null;
 const name=display==='sealed'?'★ '+o.name+'・施錠中':
  display==='open'?'★ '+o.name+' '+man(quote(s,o))+'・鈴'+bellCount(s,o)+'回':
  (display==='pair'?'◇ ':'')+o.name+'・'+fmt(o.value);
 return {id:'loot',name,o,i:o.i,display,draw:s.night};
}
function penthouseLootActions(s,forTap){
 return penthouseLoot.filter(o=>len(s.p,o)<(forTap?3.25:2.12)&&gallerySight(s.p,o))
  .map(o=>lootAction(s,o)).filter(Boolean);
}
function lureReach(s,o,tap){
 const {p}=s;
 return !p.hidden&&!p.transition&&!destroyed(s,lureDemolition[o.id])&&!!p.upper===o.upper&&len(p,o)<(tap?2.80:2.05)
  &&(o.upper?gallerySight(p,o):visible(p,o,s));
}
function lureActions(s,tap){
 const items=[];
 for(const o of lures)if(lureReach(s,o,tap)){
  const wait=cooling(s,o);
  items.push({id:'lure',i:o.id,o,display:wait?'lure-wait':'lure-ready',
   name:wait?o.name+'・あと'+Math.ceil(wait)+'秒':o.name+'を'+o.verb});
 }
 return items;
}
function triggerLure(s,o){
 if(cooling(s,o)>0)return false;
 const {n,p}=s;
 (s.lureCooldowns??={})[o.id]=s.time+o.cool;
 const dx=o.x-p.x,dz=o.z-p.z;
 s.sound.push({kind:'lure-'+o.kind,pan:(dx*Math.cos(p.yaw)+dz*Math.sin(p.yaw))*.25,power:.87,cutoff:5300,rate:1});
 const across=!!n.upper!==o.upper;
 const heard=(n.state==='patrol'||n.state==='inspect')&&len(o,n)<o.range*(across?.82:1);
 if(heard){
  n.lureTarget={id:o.id,until:s.time+29};
  const target={x:o.x,z:o.z,upper:o.upper,ring:true};
  Object.assign(n,{state:'inspect',target,clock:24,inspect:null,hold:0,clue:false,trail:null});
 }
 if(!o.plate)tell(s,heard?o.name+'の音が響いた。離れるなら今。':o.name+'を鳴らした。',2.15);
 return true;
}
function keyInReach(s,forTap){
 const {p,n}=s;
 return s.entered&&!s.roomKey&&n.state==='stun'&&n.stun>0&&!p.hidden&&!p.transition&&!s.doorImpact&&
  sameFloor(s)&&(p.upper||inHouse(p.x,p.z,s))&&len(p,n)<(forTap?3.25:2.84)&&clearEncounter(s);
}
export function nearbyActions(s,forTap=false){
 const p=s.p,n=s.n;if(s.phase!=='play'||p.transition||s.doorImpact)return [];
 if(p.hidden)return [{id:'leave-hide',name:'収納から出る'}];
 const stairs=forTap?stairActions(p,p.upper?2.7:3.25).filter(a=>p.upper?gallerySight(p,a.o):visible(a.o,p,s)):[nearestStair(p)].filter(Boolean);
 stairs.push(...staffActions(s,forTap));
 if(keyInReach(s,forTap))stairs.unshift({id:'roomKey',name:'私室の鍵を奪う',o:n,until:s.time+n.stun});
 if(p.upper){
  const available=[...stairs,...penthouseLootActions(s,forTap),...routeActions(s),...lureActions(s,forTap)];
  if(!s.weapon&&canStun(s))available.push({id:'stun',name:'不意打ち！',o:n});
  return available;
 }
 const arr=[];
 arr.push(...stairs);const test=(o,dist=.0,los=true)=>len(o,p)<dist&&(!los||visible(o,p,s));
 arr.push(...routeActions(s),...lureActions(s,forTap));
 arr.push(...visitorActions(s,forTap,staffSight));
 if(!s.key&&s.keySpot&&test(s.keySpot,forTap?2.85:2.0))arr.push({id:'key',name:'玄関の鍵を拾う',o:s.keySpot});
 if(inHouse(p.x,p.z,s)){
  if(s.entered&&!s.roomOpen&&p.z>=roomDoor.z&&test(roomDoor,forTap?3.15:2.45))
   arr.push({id:'roomDoor',name:s.roomKey?'私室の鍵で開ける':'ガルおじの私室・専用の鍵が必要',o:roomDoor});
  if(s.entered&&roomDoorOpen(s)&&!s.unlocked&&p.z>lockPanel.z&&test(lockPanel,forTap?2.95:2.25))
   arr.push({id:'unlock',name:'出口のロックを解除',o:lockPanel});
  for(const o of loot)if(test(o,forTap?3.25:2.12)){
   const action=lootAction(s,o);
   if(action)arr.push(action);
  }
  for(const o of fixtures)if(o.value&&smashed(s,o)&&!s.recoveredCaches?.has(o.id)&&onFixtureFace(p,o)&&test(o,forTap?3.05:2.20))arr.push({id:'cache',name:o.prize+'・'+fmt(o.value),o,i:o.id});
  for(const o of hides)if(!s.shatteredHides?.has(o.i)&&test(o,1.90))arr.push({id:'hide',name:o.name+'に隠れる',o,i:o.i});
  if(!s.weapon&&canStun(s))arr.push({id:'stun',name:'不意打ち！',o:n});
 }
 return arr;
}
export function context(s){
 const p=s.p,arr=nearbyActions(s);if(arr.length<2)return arr[0]||null;
 if(arr[0].id==='roomKey')return arr[0];
 function score(a){const d=len(a.o,p), f=face(p.yaw,a.o.x-p.x,a.o.z-p.z)/Math.max(.01,d);return d+(f<-.08&&d>.64?2.25:0)-(a.id==='stun'?1.1:0);}
 return arr.sort((a,b)=>score(a)-score(b))[0]||null;
}
export function canStun(s){
 const p=s.p,n=s.n,d=len(p,n);
 return sameFloor(s)&&!p.hidden&&n.rearm<=0&&n.state!=='away'&&n.state!=='stun'&&n.state!=='chase'&&d<2.2&&clearEncounter(s)&&face(n.yaw,p.x-n.x,p.z-n.z)<-.23&&face(p.yaw,n.x-p.x,n.z-p.z)>-.16;
}
export function stun(s){
 if(!canStun(s)){tell(s,'不意打ちは気づかれていないときだけ。',1.8);return false;}
 let n=s.n;n.state='stun';n.melee=null;n.meleeFollow=0;n.braced=false;n.stun=11;n.rearm=37;n.target=null;n.lureTarget=null;n.inspect=null;s.notice=0;s.flash=.25;s.sound.push('stun');tell(s,s.roomKey?'ガルおじは気絶中。今のうちに！':'気絶！ 11秒以内にガルおじをタップして私室の鍵を奪おう',3);return true;
}
export function act(s,c=context(s),forTap=false){
 if(!c||s.phase!=='play')return false;
 const p=s.p,n=s.n;
 if(c.id==='staff')return quietStaff(s,c,forTap);
 if(c.id==='visitor')return signalVisitor(s,c,forTap,tell,staffSight);
 if(c.id==='lure'){
  const o=Object.hasOwn(lureById,c.i)?lureById[c.i]:null;
  return !!o&&c.o===o&&!s.doorImpact&&lureReach(s,o,forTap)&&triggerLure(s,o);
 }
 if(c.id==='stairs'){
  // Remember the witnessed stair, not the runner's destination upstairs.
  const seen=n.state==='chase'&&len(n,p)<(n.rage?14:13)&&garuVisible(s);
  if(!transitStair(p,c.i))return false;
  if(seen)n.trail={index:c.i,up:p.upper,left:6};
  n.melee=null;n.meleeFollow=0;
  s.sound.push('route');tell(s,seen?'ガルおじが階段まで追ってきた！':p.upper?'2階ギャラリー。ここから大広間が見渡せる。':c.i===2?'書斎に下りた。':'大広間に戻った。',2);return true;
 }
 if(c.id==='roomKey'){
  if(c.o!==n||!keyInReach(s,forTap)||!(Math.abs(c.until-s.time-n.stun)<1e-5))return false;
  s.roomKey=true;s.sound.push('treasureRare');tell(s,'私室の鍵を奪った！ 北の奥庭の先へ。',2.5);return true;
 }
 if(c.id==='roomDoor'){
  if(c.o!==roomDoor||!nearbyActions(s,forTap).some(a=>a.id==='roomDoor'))return false;
  if(!s.roomKey){s.sound.push('locked');tell(s,roomInstruction(s));return false;}
  s.roomOpen=true;s.sound.push('unlock');tell(s,'私室の扉を開けた。奥の端末で封鎖を解除しよう。');return true;
 }
 if(c.id==='unlock'){
  if(c.o!==lockPanel||!nearbyActions(s,forTap).some(a=>a.id==='unlock'))return false;
  s.unlocked=true;s.sound.push('unlock');
  tell(s,'ロック解除！ '+(s.money>=GOAL?'玄関・西窓・通気口から脱出しよう。':'脱出まであと '+fmt(GOAL-s.money)+'。'),2.6);return true;
 }
 if(c.id==='route'){
  // Re-check the side, floor and reach even for a cached tap or breach animation.
  const current=routeActions(s).find(a=>a.i===c.i&&a.inward===c.inward);
  if(!current)return false;
  if(current.sealed){
   tell(s,roomInstruction(s),2.3);
   s.sound.push('locked');return false;
  }
  if(!current.inward&&!canEscape(s)){
   if(gateUnlocked(s))tell(s,'脱出まであと '+fmt(GOAL-s.money),2);
   return false;
  }
  if(current.locked){
   tell(s,s.weapon?.id==='hunter'?'窓は施錠中。窓に照準を合わせて遠距離ボタンで割る。':'窓は施錠中。窓に向かって近接ボタンで割る。',2.3);
   s.sound.push('locked');return false;
  }
  const t=routes[c.i];if(c.inward&&t.kind==='鍵'&&!s.key&&!s.breached?.has(c.i)){tell(s,'玄関には鍵が要る。庭の光か、見取り図の◆を探そう。');return false;}
  const dest=c.inward?t.b:t.a;Object.assign(p,dest,{yaw:c.inward?t.yaw:(t.exitYaw??t.yaw+Math.PI),upper:!!(c.inward&&t.upper),pitch:0});s.lastRoute=c.i;n.melee=null;makeRoom(s);
  if(c.inward){
   s.entered=true;s.enteredAt=s.time;s.hint='';s.hintT=0;
   if(c.i===2){
    tell(s,'2階に着地。煙突は戻れない。階段で1階へ。',2.8);
    s.flueRattleAt=s.time+.62;
   }else if(c.i===3)tell(s,'西の画廊。背後で通気口にロックがかかった。',2.4);
  }
  else {
   s.exited=true;s.enteredAt=null;s.hintT=0;
   if(canEscape(s)){s.phase='win';s.ended=s.time;s.sound.push('win');return true;}
  }
  s.sound.push(c.i===2?'flue':c.i===3?'vent':'route');return true;
 }
 if(c.id==='key'){
  if(s.key||c.o!==s.keySpot||!nearbyActions(s,forTap).some(a=>a.id==='key'))return false;
  s.key=true;s.sound.push('loot');tell(s,'玄関の鍵を手に入れた');return true;
 }
 if(c.id==='loot'){
  // A delayed tap cannot spend a new run's choice, an out-of-reach case,
  // or the opposite display after a simultaneous pick.
  const current=nearbyActions(s,forTap).find(a=>a.id==='loot'&&a.i===c.i);
  if(!current||c.draw&&c.draw!==s.night||c.display&&c.display!==current.display)return false;
  const {o,display}=current;
  if(display==='sealed'){
   tell(s,'★は本館か別棟の1点だけ。',2);
   s.sound.push('locked');return false;
  }
  const special=display==='open'?claimShowcase(s,o):null;
  const value=special?.value??o.value;
  s.bag.push(o.i);s.money+=value;s.newLoot=1;
  s.sound.push(value>=950000?'treasureRare':'treasure');
  const reward=special?.bonus?'（◇込み）':display==='pair'?' ／ ★の査定＋'+man(PAIR_BONUS):'';
  tell(s,(special?'★ ':'')+o.name+' ＋'+fmt(value)+reward,2.15);
  // Appraisal chimes are private feedback, not a sound in the world.
  // Only the marked showcase's latch and timed bells signal its location.
  return true;
 }
 if(c.id==='cache'){
  const o=fixtureById.get(c.i);
  if(!o?.value||!smashed(s,o)||s.recoveredCaches?.has(c.i)||!nearbyActions(s,forTap).some(a=>a.id==='cache'&&a.i===c.i))return false;
  s.recoveredCaches.add(c.i);s.money+=o.value;s.newLoot=1;s.sound.push('treasureRare');
  tell(s,o.prize+'  ＋'+fmt(o.value),2.35);
  return true;
 }
 if(c.id==='hide'){
  const h=hides[c.i];
  if(!h||!nearbyActions(s,forTap).some(a=>a.id==='hide'&&a.i===h.i))return false;
  p.hidden={index:c.i,x:p.x,z:p.z,peekYaw:0,peekPitch:0,roomYaw:h.yaw-Math.PI,seen:s.notice>.52&&len(n,p)<6&&garuVisible(s)};
  p.x=h.x;p.z=h.z;p.pitch=0;n.melee=null;
  if(p.hidden.seen&&n.state==='chase'){
   Object.assign(n,{inspect:h.i,target:h,clock:4,state:'inspect',hold:0});
  }
  s.hintT=0;s.sound.push('hide');return true;
 }
 if(c.id==='leave-hide'){
  const prev=p.hidden;if(!prev)return false;
  const h=hides[prev.index],exit=canSlip(s)&&slipSpot(h,s.time);
  if(exit&&clearSegment(s,h,exit,.28)){
   // Leave by the unattended leaf, facing into the room. He finishes
   // looking inside; his normal cone of vision remains active throughout.
   Object.assign(p,exit);n.slipped=true;s.hintT=0;
  }else{
   p.x=prev.x;p.z=prev.z;s.sound.push('hide');
  }
  p.hidden=null;makeRoom(s);return true;
 }
 if(c.id==='stun')return stun(s);
 return false;
}
export function damage(s,amount=1){
 const p=s.p,n=s.n;if(p.cool>0||!sameFloor(s)||n.landing>0)return;
 if(p.hidden){const h=p.hidden;p.x=h.x;p.z=h.z;p.hidden=null;}
 p.cool=1.8;p.health=Math.max(0,p.health-amount);s.flash=1;s.sound.push('hit');n.state='chase';n.hunt=9;n.melee=null;makeRoom(s);
 if(p.health<=0){s.phase='lose';s.ended=s.time;return;}tell(s,amount>1?'奥義を受けた！ 距離を取れ！':'つかまった！ 今のうちに距離を取れ！',2);
}
// Garu stands off from the camera, not on top of the player. Use the same
// floor obstacles as player movement and never push the camera through a wall.
export const GARU_STOP=2.35;
// Start the exchange inside the visible club arc, not only in the last
// 15 cm of pursuit. The body still comes to rest at GARU_STOP.
export const DUEL_ENTER=3.10;
const GARU_REACH=2.55, GARU_BODY=.26, PASSIVE_GAP=1.74;
function present(s){
 const {p,n}=s;
 return sameFloor(s)&&!p.hidden&&(p.upper||inHouse(p.x,p.z,s))&&
   n.state!=='away'&&n.state!=='stun'&&n.state!=='defeated';
}
function free(s,x,z){
 const upper=!!s.n.upper;
 return (upper?galleryWalkable(x,z,GARU_BODY,s):!block(x,z,GARU_BODY,s)&&!doorBlocks(s,x,z,GARU_BODY))&&decorDepth(s,x,z,GARU_BODY,upper)<1e-6;
}
// A swept body is continuous, unlike evenly spaced samples that can miss a
// corner and tell the pathfinder it is safe to cut into a door jamb.
function clearSegment(s,a,b,r=GARU_BODY,upper=!!s.n.upper){
 const dx=b.x-a.x,dz=b.z-a.z;
 function hits(left,right,front,back){
  let lo=0,hi=1;
  if(dx===0){if(a.x<left||a.x>right)return false;}
  else {
   const l=(left-a.x)/dx,h=(right-a.x)/dx;
   lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h));
   if(hi<lo)return false;
  }
  if(dz===0)return a.z>=front&&a.z<=back;
  const l=(front-a.z)/dz,h=(back-a.z)/dz;
  return Math.max(lo,Math.min(l,h))<=Math.min(hi,Math.max(l,h));
 }
 if(upper){
  // The bridge is above a ground-level wall; the atrium is a hole, not a
  // shortcut. Sweep the deck including the bed, well, pots and glass rail.
  const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10));
  for(let i=1;i<=steps;i++)if(!galleryWalkable(a.x+dx*i/steps,a.z+dz*i/steps,r,s))return false;
 }else{
  if(!s.roomOpen&&hits(roomDoor.x-T/2-r,roomDoor.x+T/2+r,roomDoor.z-.05-r,roomDoor.z+r))return false;
  const lowX=Math.floor((Math.min(a.x,b.x)-r)/T),highX=Math.floor((Math.max(a.x,b.x)+r)/T);
  const lowZ=Math.floor((Math.min(a.z,b.z)-r)/T),highZ=Math.floor((Math.max(a.z,b.z)+r)/T);
  for(let z=lowZ;z<=highZ;z++)for(let x=lowX;x<=highX;x++){
   if(at(x,z,s)&&hits(x*T-r,(x+1)*T+r,z*T-r,(z+1)*T+r))return false;
  }
 }
 for(const {o,x,z,w,h} of footprints()){
  if(!!o.upper!==upper||o.outdoor||o.hits&&smashed(s,o)||removedFurniture(s,o))continue;
  if(hits(x-w-r,x+w+r,z-h-r,z+h+r))return false;
 }
 return true;
}
// Combat cannot cross a column, screen or intact piece of furniture.
export const staffSight=(s,a,b)=>clearSegment(s,a,b,0,!!a.upper);
export const clearEncounter=s=>sameFloor(s)&&clearSegment(s,s.n,s.p,0);
// Preview a duel step without moving either body. Garu must still be
// visible at the other end: a column is cover, not a flanking shortcut.
export const clearDuelStep=(s,a,b)=>(s.n.upper||inHouse(b.x,b.z,s)&&!doorBlocks(s,b.x,b.z,GARU_BODY))&&
 clearSegment(s,a,b)&&clearSegment(s,b,s.p,0)&&(s.n.upper?gallerySight(b,s.p):visible(b,s.p,s));
// Follow the same swept path as the pursuit. A stagger never pushes the
// actor across a screen, closed jamb or the outside boundary of the house.
export function recoilStep(s,dx,dz){
 const n=s.n;
 if(n.state!=='chase')return;
 const end={x:n.x+dx,z:n.z+dz};
 if(free(s,end.x,end.z)&&(n.upper||inHouse(end.x,end.z,s))&&clearSegment(s,n,end)){
  n.x=end.x;n.z=end.z;
 }
}
// A duel can throw either actor. Use the same continuous sweep as pursuit,
// but keep the struck actor on the near side of the very first obstruction.
// A rail, furnishing, closed lock or map edge can stop a slide; none of
// those should create an imaginary wall impact in front of the camera.
export function sweepDuel(s,actor,dx,dz){
 const upper=!!actor.upper,r=actor===s.n?GARU_BODY:upper?.22:.28;
 const end={x:actor.x+dx,z:actor.z+dz};
 const fits=()=> (upper||inHouse(end.x,end.z,s)&&!doorBlocks(s,end.x,end.z,r))&&
  clearSegment(s,actor,end,r,upper);
 if(fits()){actor.x=end.x;actor.z=end.z;return null;}
 let lo=0,hi=1;
 for(let i=0;i<9;i++){
  const t=(lo+hi)*.5;
  end.x=actor.x+dx*t;end.z=actor.z+dz*t;
  if(fits())lo=t;else hi=t;
 }
 actor.x+=dx*lo;actor.z+=dz*lo;
 const x=actor.x+dx*(hi-lo),z=actor.z+dz*(hi-lo);
 if(upper){
  for(const [u,v,w,h] of suiteWalls)if(Math.abs(x-u)<=w/2+r&&Math.abs(z-v)<=h/2+r)
   return {x:Math.max(u-w/2,Math.min(x,u+w/2)),z:Math.max(v-h/2,Math.min(z,v+h/2))};
 }else for(const sx of [-r,r])for(const sz of [-r,r]){
  const c=Math.floor((x+sx)/T),row=Math.floor((z+sz)/T);
  if(!at(c,row,s))continue;
  const piece=demolitionAt(c,row);
  // No plaster burst on a bookcase, piano, stair stringer or garden bed.
  if(piece?piece.kind!=='wall':villaCell(c,row)!==1||
   (c===8||c===12)&&(row===7||row===8))continue;
  return {x:Math.max(c*T,Math.min(x,(c+1)*T)),z:Math.max(row*T,Math.min(z,(row+1)*T))};
 }
 return false;
}
function movePlayer(s,dx,dz){
 const {p,n}=s, d=len(p,n), radius=n.state==='chase'?GARU_STOP:PASSIVE_GAP;
 if(!present(s)||d>radius+Math.hypot(dx,dz)||d<.001||!clearEncounter(s)){
  moveThroughDecor(s,dx,dz,p.upper?.22:.28);
  return;
 }
 // Remove only the inward component. A diagonal input can still slide along
 // the encounter arc; holding straight forward never shoves Garu backwards.
 const x=p.x,z=p.z,ux=(x-n.x)/d,uz=(z-n.z)/d,minimum=Math.min(radius,d);
 const correction=Math.max(0,minimum-d-dx*ux-dz*uz);
 moveThroughDecor(s,dx+correction*ux,dz+correction*uz);
 // A blocked axis can turn a tangential request into an inward movement.
 if(len(p,n)<minimum-1e-6){
  const ax=p.x-x,az=p.z-z,frac=(d-minimum)/Math.max(.00001,-ax*ux-az*uz);
  p.x=x;p.z=z;
  if(frac>0)moveThroughDecor(s,ax*frac,az*frac);
 }
}
// Entries, coming out of a closet, and waking up are allowed to begin at the
// same coordinates. Sweep Garu out along free ground, biased away from the
// camera, with sideways alternatives when his back is against a wall.
function makeRoom(s,maxStep=Infinity){
 const {n,p}=s;
 if(!present(s))return;
 const distance=len(n,p),radius=n.state==='chase'?GARU_STOP:PASSIVE_GAP;
 if(distance>=radius-.0001||!clearEncounter(s))return;
 const yaw=distance<.001?p.yaw:Math.atan2(n.x-p.x,p.z-n.z);
 let best=distance,x=n.x,z=n.z;
 for(const turn of [0,1,-1,2,-2,3,-3,4,-4]){
  const angle=turn*Math.PI/8;
  const chord=Math.sqrt(Math.max(0,radius*radius-(distance*Math.sin(angle))**2))-distance*Math.cos(angle);
  const length=Math.min(chord,maxStep),steps=Math.ceil(length/.1);
  for(let i=1;i<=steps;i++){
   const t=length*i/steps,tx=n.x+Math.sin(yaw+angle)*t,tz=n.z-Math.cos(yaw+angle)*t;
   if(!free(s,tx,tz))break;
   const d=Math.hypot(tx-p.x,tz-p.z);
   if(d>best+.00001){best=d;x=tx;z=tz;}
  }
  if(best>=radius-.0001||best>=distance+maxStep-.0001)break;
 }
 n.x=x;n.z=z;
}
function cueAt(s,kind,source){
 const eye=stairCamera(s.p)||s.p;
 if(kind!=='heelL'&&kind!=='heelR'&&len(eye,source)>14)return;
 const blocked=sameFloor(s)&&(len(eye,source)>14||!(s.p.upper?gallerySight(eye,source):visible(eye,source,s)));
 const cue=localCue(s,kind,source,blocked,eye);
 if(!cue)return;
 s.sound.push(cue);s.heard=cue;s.heardUntil=s.time+.54;
}
function travel(s,to,dt,speed,stop=0,epsilon=.29){
 const {n}=s;
 if(!to)return true;
 const d=len(n,to);
 if(d<Math.max(epsilon,stop+.001))return true;
 const direct=clearSegment(s,n,to);
 let wp=to;
 if(!direct){
  let revision=Number(!!s.roomOpen);
  for(const o of fixtures)if(!!o.upper===!!n.upper&&o.collisionWidth)revision=revision*2+Number(smashed(s,o));
  if(n.upper)revision=-1-revision;
  wp=detour(n,to,revision+':'+(s.demolitionRevision||0),(x,z)=>free(s,x,z),(a,b)=>clearSegment(s,a,b));
  if(!wp||len(n,wp)<.015)return true;
 }
 const dx=wp.x-n.x,dz=wp.z-n.z,l=Math.hypot(dx,dz);
 n.yaw=Math.atan2(dx,-dz);
 const step=Math.min(l,dt*speed,d-stop)/l;
 const end={x:n.x+dx*step,z:n.z+dz*step};
 if(!clearSegment(s,n,end))return true;
 n.x=end.x;n.z=end.z;
 walkBeat(s,l*step,cueAt);
 return false;
}
// The private suite has a single narrow way out; keep this chase on foot.
const clearRush=(s,a,b,r)=>(s.n.upper||Math.min(a.z,b.z)>roomDoor.z+T&&inHouse(b.x,b.z,s))&&clearSegment(s,a,b,r);
function chase(s,dt,seen,within){
 const {p,n}=s,armedDuel=canDuel(s.weapon?.id);
 const exposed=within&&!p.hidden;
 if(seen){n.target=target(p.x,p.z);n.hunt=n.rage?11.5:9;}
 n.hunt-=dt;
 if(n.hunt<=0||!within){
  Object.assign(n,{state:'inspect',clock:4,target:target(n.x,n.z),hold:0,melee:null,meleeFollow:0,braced:false,rageMotion:null});
  return;
 }
 const x=n.x,z=n.z;
 // Allow a short smooth step back on first detection; resolve exact overlap
 // immediately. Once in position, no oscillation around the stop distance.
 if(exposed)makeRoom(s,len(p,n)<1?Infinity:dt*7);
 if(n.rage&&stepRageMotion(s,dt,seen,clearRush,DUEL_ENTER,damage,tell))return;
 let distance=len(n,p),near=exposed&&distance<=GARU_REACH&&clearEncounter(s);
 if(armedDuel||!exposed)n.melee=null;
 // Track during the wind-up; plant for the actual swing. The player can
 // sidestep the committed arc even after mistiming a block.
 const swinging=s.combat?.stage==='parry'&&armedDuel;
 const stepping=armedDuel&&s.combat?.footwork&&['windup','bind'].includes(s.combat.stage);
 const committed=!!n.melee||n.meleeFollow>0||swinging||stepping||['opening','recover','special'].includes(s.combat?.stage);
 if(!committed){
  const locked=near||seen&&clearEncounter(s);
  if(!locked||distance>GARU_STOP+.001)travel(s,locked?p:n.target,dt,n.rage?4.63:4.25,locked?GARU_STOP:0);
  if(!locked&&exposed)makeRoom(s);
  distance=len(n,p);
  near=exposed&&distance<=GARU_REACH&&clearEncounter(s);
 }
 if((seen||near)&&!swinging)n.yaw=Math.atan2(p.x-n.x,n.z-p.z);
 n.braced=Math.hypot(x-n.x,z-n.z)<.0001;
 if(armedDuel||!exposed||n.meleeFollow>0||s.combat?.stage==='special')return;
 if(n.melee){
  const m=n.melee;
  m.left=Math.max(0,m.left-dt);
  m.progress=1-m.left/m.duration;
  if(m.left<=1e-6){
   n.melee=null;n.meleeFollow=.18;
   if(near&&len(m,p)<1.35)damage(s);
  }
 }else{
  const duration=n.rage?.34:.42;
  if(near&&distance<=GARU_STOP+.001&&p.cool<=duration){
   n.melee={x:p.x,z:p.z,left:duration,duration,progress:0};
   s.sound.push('charge');
  }
 }
}
function bellSource(s){
 const p=s.p;
 return p.upper||p.transition||inHouse(p.x,p.z,s)?p:null;
}

function stairTick(s,dt){
 const n=s.n;
 if(n.transition){
  const distance=advanceClimb(n,dt);
  walkBeat(s,distance,cueAt);
  s.notice=0;
  return true;
 }
 if(n.landing>0){
  n.landing=Math.max(0,n.landing-dt);
  makeRoom(s,dt*5);
  return true;
 }
 const trail=n.trail;
 if(!trail)return false;
 if(n.state!=='chase'||trail.up!==s.p.upper||(trail.left-=dt)<=0){
  n.trail=null;return false;
 }
 const stair=galleryStairs[trail.index][trail.up?'ground':'top'];
 if(travel(s,stair,dt,n.rage?4.63:4.25,0,.11)&&!startClimb(n,trail.index,true)){
  // A failed route is never permission to jump to a stair.
  n.trail=null;return false;
 }
 return true;
}

// A lure never warps Garu. On the wrong floor he has to take a real stair,
// then looks around the sound's actual source. Visual contact wins first.
function followLure(s,dt){
 const n=s.n;
 const queued=activeLure(n.lureTarget,s.time);
 if(!queued||n.state!=='inspect'){
  n.lureTarget=null;
  return false;
 }
 const o=lureById[queued.id],other=!!n.upper!==o.upper;
 n.inspect=null;n.hold=0;
 if(other){
  const from=n.upper?'top':'ground',dest=n.upper?'ground':'top';
  let index=0,best=Infinity;
  for(const [i,stair] of galleryStairs.entries()){
   // Prefer the curved flights; the narrow spiral makes traversal slower.
   const score=len(n,stair[from])+len(o,stair[dest])+(i===2?4:0);
   if(score<best){index=i;best=score;}
  }
  const at=galleryStairs[index][from];
  if(travel(s,at,dt,n.rage?3.43:3.10,0,.11)&&!startClimb(n,index,false)){
   n.lureTarget=null;n.target=null;n.state='patrol';
  }
  return true;
 }
 if(!travel(s,o,dt,n.rage?3.58:3.19,0,.34))return true;
 n.lureTarget=null;n.target={x:o.x,z:o.z,upper:o.upper,ring:true};
 if(len(n,o)<.68)n.hold=n.rage?1.5:3.05;
 else{n.state='patrol';n.target=null;}
 return true;
}
// A real visitor can interrupt a routine gallery tour. Route to the
// west flight as on the ordinary patrol, retaining the landing cue, not
// an instant U-turn back into a player who has just climbed up behind him.
// If the way is blocked, let the normal upstairs circuit keep moving.
function respondDownstairs(s,dt){
 return !travel(s,galleryStairs[0].top,dt,3.10,0,.11)||startClimb(s.n,0,false);
}
function floorPatrol(s,dt){
 const n=s.n;
 if(n.upper){
  n.tour??=joinCircuit(n);
  const dest=galleryCircuit[n.tour];
  if(!travel(s,dest,dt,n.rage?2.92:2.4,0,.11))return;
  if(++n.tour<galleryCircuit.length)return;
  n.tour=null;
  if(!startClimb(n,0,false))n.tour=joinCircuit(n);
  return;
 }
 // Turn off the regular route after crossing the entrance hall. Do this
 // independently of the player's location, including when they are outside.
 if(n.tour===0){
  if(travel(s,galleryStairs[1].ground,dt,2.32,0,.11)&&!startClimb(n,1,false))n.tour=null;
  return;
 }
 if(travel(s,patrol[n.index],dt,n.rage?2.21:1.9)){
  if(n.index===1)n.tour=0;
  // Keep pre-expansion waypoint IDs stable in old saves. The first
  // upstairs circuit still precedes the longer west-wing detour.
  n.index=n.index===17?26:n.index===25?0:n.index===patrol.length-1?18:n.index+1;
 }
}
export function tick(s,dt,input={}) {
 if(s.phase!=='play')return;let p=s.p,n=s.n;s.time+=dt;s.hintT=Math.max(0,s.hintT-dt);s.flash=Math.max(0,s.flash-dt*2.5);s.newLoot=Math.max(0,s.newLoot-dt*1.7);p.cool=Math.max(0,p.cool-dt);
 tickVisitors(s,dt,tell);
 if(n.rageMotion&&(!n.rage||n.state!=='chase'||n.trail||!sameFloor(s)||p.hidden))n.rageMotion=null;
 n.meleeFollow=Math.max(0,(n.meleeFollow||0)-dt);
 if(p.slipFrom&&(p.hidden||s.time-p.slipFrom.time>=.28))p.slipFrom=null;
 if(n.state!=='chase'){n.melee=null;n.meleeFollow=0;n.braced=false;}
 if(p.transition){p.transition.time+=dt;if(p.transition.time>=p.transition.total)p.transition=null;}
 const x0=p.x,z0=p.z;
 const u=input.side||0,v=input.forward||0,m=Math.hypot(u,v),sp=4.85*(input.inWater?.73:1);
 let speed=0;
 if(!p.hidden&&!p.transition&&!s.doorImpact&&m>.02&&dt>0){
  const z=Math.max(1,m),c=Math.cos(p.yaw),a=Math.sin(p.yaw);
  movePlayer(s,(v*a+u*c)/z*sp*dt,(-v*c+u*a)/z*sp*dt);
  const distance=Math.hypot(p.x-x0,p.z-z0);
  speed=distance/dt;
  const range=playerFootstep(s,distance,speed,input.inWater);
  if(speed>3.1)for(const o of lures)if(o.plate&&!!p.upper===o.upper&&len(p,o)<.54&&Math.hypot(x0-o.x,z0-o.z)>=.54)triggerLure(s,o);
  if(range)hearFootstep(s,range);
 }
 if(s.bells?.left&&dt>0)tickBells(s,dt,speed,bellSource);
 tickStaff(s,dt);
 // Echoes come from the east stair, never from the player's new position.
 // No pre-arrival alarm, and no teleporting a pursuit or interrupting a KO.
 if(s.flueRattleAt!=null&&s.time>=s.flueRattleAt){
  s.flueRattleAt=null;s.sound.push('flueLand');
  if(n.state==='patrol'&&!n.transition){
   if(!n.upper){
    n.tour=0;
    if(n.index===1)n.index=2; // the sound brought the normal east visit forward
   }
   Object.assign(n,{state:'inspect',target:{...galleryStairs[1][n.upper?'top':'ground']},hold:0,inspect:null,clock:10});
   tell(s,'音が響いた！ ガルおじが東階段へ向かう。',2.8);
  }
 }
 if(n.state==='away')return;
 n.rearm=Math.max(0,n.rearm-dt);
 if(n.state==='stun'){n.stun-=dt;if(n.stun>0)return;n.state='inspect';n.clock=7;n.clue=true;n.target=target(n.x,n.z);n.hold=0;n.rage=true;n.rageSearchAt=s.time+3.8;n.checked.clear();s.sound.push('rage');tell(s,'ガルおじが怒りモードに！ 走ると足音でバレやすい。',3);}
 if(stairTick(s,dt))return;
 if(n.state!=='chase')makeRoom(s);
 const d=len(p,n),within=sameFloor(s)&&(p.upper||inHouse(p.x,p.z,s));
 const f=face(n.yaw,p.x-n.x,p.z-n.z)/Math.max(.01,d);
 // A head-on meeting starts a duel before a patrol can turn away. At the
 // back, keep the surprise prompt valid while the player remains unseen.
 const challenge=canDuel(s.weapon?.id)&&n.state!=='chase'&&within&&!p.hidden&&d<=DUEL_ENTER&&f>.10&&
   face(p.yaw,n.x-p.x,n.z-p.z)>d*.22&&clearEncounter(s);
 const seen=challenge||!p.hidden&&within&&d<(n.state==='chase'?(n.rage?14.0:13):(n.rage?11.8:10.7))&&garuVisible(s)&&
   (f>(n.state==='chase'?-.5:.46)||d<(n.state==='chase'?GARU_REACH:2.1)&&!(searching(n)&&n.slipped)&&!(canDuel(s.weapon?.id)&&canStun(s)));
 s.notice=Math.max(0,Math.min(1,s.notice+dt*(seen?(d<3?2.95:(n.rage?1.72:1.45)):-1.23)));
 if(challenge||seen&&s.notice>.72&&n.state!=='chase'){hunt(s);s.notice=1;s.sound.push('alert');tell(s,'見つかった！ 視線を切って逃げろ！',2.55);}
 if(visitPatrol(s,dt,travel,tell,staffSight,respondDownstairs))return;
 if(n.state==='chase'){n.lureTarget=null;chase(s,dt,seen,within);return;}
 if(n.lureTarget&&followLure(s,dt))return;
 if(n.state==='inspect'){
  const h=hides[n.inspect];
  if(h&&(n.upper||s.shatteredHides?.has(h.i))){
   n.hold=0;n.inspect=null;n.state='patrol';return;
  }
  if(n.hold>0){
   if(h)advanceInspection(s,h,dt,cueAt);
   else{n.hold-=dt;n.yaw+=dt*.6;}
   if(n.hold<=0){
    n.inspect=null;n.state='patrol';n.slipped=false;
    if(h){
     n.checked.add(h.i);
     if(p.hidden?.index===h.i&&len(n,h)<1.4&&visible(n,h,s)){damage(s);return;}
    }
   }
   return;
  }
  const to=h?inspectionSpot(h):n.target;
  const speed=to?.ring?(n.rage?3.92:3.54):(n.rage?2.92:2.60);
  const arrived=travel(s,to,dt,speed,0,h?.015:.29);makeRoom(s);
  if(arrived){if(!n.upper&&n.inspect===null){const candidates=hides.filter(h=>len(n,h)<(n.rage?8.2:6)&&!n.checked.has(h.i)&&!s.shatteredHides?.has(h.i)).sort((a,b)=>len(n,a)-len(n,b));if(candidates.length&&(n.rage||n.clue||p.hidden?.seen||Math.random()<.55)){n.inspect=candidates[0].i;n.target=candidates[0];n.clock=5;n.clue=false;return;}}
   if(h){
    // Route failure is not an arrival. No opening a cabinet through a wall.
    if(len(n,to)>.38||!visible(n,h,s)){n.state='patrol';n.inspect=null;return;}
    n.hold=searchDuration(n);n.yaw=h.yaw;n.slipped=false;
   }else n.hold=1.5;
  }else if((n.clock-=dt)<0){n.state='patrol';n.inspect=null;}return;
 }
 // Empty displays never change a patrol. Only actual physical damage
 // remains evidence (tickProps); foundClues is legacy save data only.
 if(!n.upper&&n.rage&&s.time>=n.rageSearchAt){
  n.rageSearchAt=s.time+7.4;
  if(n.checked.size>=hides.length)n.checked.clear();
  const candidate=hides.filter(h=>!n.checked.has(h.i)&&!s.shatteredHides?.has(h.i)).sort((a,b)=>len(n,a)-len(n,b)).find(h=>nextCell(n,h,s));
  if(candidate){n.state='inspect';n.inspect=candidate.i;n.target=candidate;n.clock=10;n.hold=0;s.sound.push('rageSearch');return;}
 }
 floorPatrol(s,dt);
 makeRoom(s);
}
