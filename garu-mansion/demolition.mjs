// Destruction is a property of authored placeable objects, not arbitrary
// physics debris. Floors, stairs, the perimeter and escape interlocks stay put.
import {armoryPlan} from './armory-plan.mjs';
import {villaCell,westWalls,westIslands,clubWalls,clubTables,clubBenches,courtIslands} from './villa-plan.mjs';
const T=2.75, key=(c,r)=>c+128*r, map=new Map(), objects=[];
const colors={wall:0xe5d9c4,wood:0xa67b55,fabric:0x74425a,green:0x69815b,stone:0xbbc6bd};
function add(name,kind,lo,hi,hits=2,cells=[],collision=null,live=false){
 const [a,b,c]=lo,[x,y,z]=hi,o=Object.freeze({id:objects.length+1,name,kind,lo,hi,hits,cells,collision,live,
 x:(a+x)/2,z:(c+z)/2,y:(y+b)/2,upper:b>=3.515,color:colors[kind]});
 objects.push(o);for(const [c,r] of cells)map.set(key(c,r),o);return o;
}
function tile(c,r,kind='wall',height=3.07,name='間仕切り壁'){
 if(map.has(key(c,r)))return;
 const outerWest=c===-8||c===4&&r>=0,outerEast=c===-1&&r>=0||c===16&&r>2||c===29;
 const outerSouth=r===10&&c>3&&c<17;
 add(name,kind,[c*T+(outerWest?.060:-.075),.012,r*T-.075],[(c+1)*T+(outerEast?-.060:.075),height,(r+1)*T+(outerSouth?-.055:.075)],kind==='wall'?3:2,[[c,r]]);
}
// The cut includes the framed art, plinth trim and shelves attached to
// a partition facing an open room. The interaction envelope stays smaller.
export function destructionBounds(o){
 if(o.cells.length!==1)return o;
 const [[c,r]]=o.cells,lo=[...o.lo],hi=[...o.hi];
 if(villaCell(c-1,r)===0)lo[0]-=.27;
 if(villaCell(c+1,r)===0)hi[0]+=.27;
 if(villaCell(c,r-1)===0)lo[2]-=.27;
 if(villaCell(c,r+1)===0)hi[2]+=.27;
 return {...o,lo,hi};
}
const opposite=(c,r)=>(villaCell(c-1,r)===0&&villaCell(c+1,r)===0)||(villaCell(c,r-1)===0&&villaCell(c,r+1)===0);
// Architectural columns that carry the two live stairs are never in this set.
for(const r of [1,2,3,5,10])for(let c=4;c<17;c++)
 if(villaCell(c,r)===1&&opposite(c,r))tile(c,r,'wall',3.02,r<=2?'北廊下の間仕切り':'本館の間仕切り');
function cells(rects,kind,height,name){
 for(const [l,h,a,b] of rects)for(let r=a;r<b;r++)for(let c=l;c<h;c++)tile(c,r,kind,height,name);
}
cells(westWalls,'wall',3.02,'西館の間仕切り');
cells(westIslands.slice(0,3),'wood',2.70,'西館の衝立・茶台');
cells(westIslands.slice(3,5),'wood',3.05,'大書庫の本棚');
cells(westIslands.slice(5),'green',3.15,'温室の植栽');
cells(clubWalls,'wall',3.02,'東別棟の間仕切り');
cells(courtIslands.slice(1),'green',2.45,'奥庭の植栽・腰壁');
function furniture(name,kind,x,z,hx,hz,y,height,hits=1,cells=[],collision=null){
 return add(name,kind,[x-hx,y+.005,z-hz],[x+hx,y+height,z+hz],hits,cells,collision);
}
furniture('グランドピアノ','wood',41.045,23.18,1.73,1.06,0,2.29,2,[[14,8],[15,8]]);
for(const o of clubTables)furniture('ビリヤード台','wood',o.x,o.z,o.collisionWidth/2+.07,o.collisionDepth/2+.07,0,1.12,2,[],o);
for(const o of clubBenches)furniture('映写室の座席','fabric',o.x,o.z,o.collisionWidth/2+.05,o.collisionDepth/2+.08,0,1.18,1,[],o);
for(const [x,z,hx,hz] of [[39.93,18.73,1.69,1.57]]){
 furniture('主寝室のベッド','fabric',x,z,hx,hz,3.52,1.56,2,[],{x,z,hx:1.63,hz:1.51,upper:true});
}
// Live drawables use the same impact IDs but are hidden by their own draw
// pass rather than clipping unrelated static scenery near them.
export const lureDemolition=Object.freeze(Object.fromEntries([
 ['parlor',17.875,21.05,false],['salon',43.52,18.65,false],['glass',18.50,-3.05,false],
 ['billiard',69.70,13.46,false],['winter',19.75,19.75,true],['suite',43.72,16.65,true],
 ['western',6.875,-9.625,false],['archives',-4.125,4.125,false],['greenhouse',-17.875,15.125,false],
].map(([id,x,z,upper])=>{
 const y=upper?3.52:0;return [id,add('音の仕掛け','wood',[x-.35,y+.012,z-.29],[x+.35,y+1.55,z+.29],1,[],null,true)];
})));
// Shells break independently of their contents. These are live meshes;
// never cut a rectangle out of the wall behind a destroyed plaque.
export const displayFixtures=Object.freeze(armoryPlan.map(o=>{
 const {x,z}=o,armor=o.mount==='armor',w=armor?.56:1.02,d=armor?.43:.25;
 const [hx,hz]=o.axis==='x'?[d,w]:[w,d];
 return add(armor?'飾り鎧':'壁の飾り台',armor?'stone':'wood',
  [x-hx,armor?.01:.84,z-hz],[x+hx,armor?2.51:2.25,z+hz],armor?2:1,[],armor?o:null,true);
}));
export const demolition=Object.freeze(objects);
export const demolitionAt=(c,r)=>map.get(key(c,r));
export const demolitionById=i=>Number.isInteger(i)&&i>=1&&i<=objects.length?objects[i-1]:null;
export const destroyed=(s,o)=>!!o&&(s?.demolition?.get(o.id)??0)>=o.hits;
export const demolishedCell=(s,c,r)=>!!s?.demolitionRevision&&destroyed(s,demolitionAt(c,r));
const collisions=new Map(objects.filter(o=>o.collision).map(o=>[o.collision,o]));
const upperObjects=objects.filter(o=>o.collision?.upper);
export const removedFurniture=(s,o)=>!!s?.demolitionRevision&&destroyed(s,collisions.get(o));
export const upperRemoved=(s,x,z)=>!!s?.demolitionRevision&&upperObjects.some(o=>o.x===x&&o.z===z&&destroyed(s,o));
export function strikeDemolition(s,o,damage){
 const prev=s.demolition?.get(o.id)??0;
 if(prev>=o.hits)return false;
 (s.demolition??=new Map()).set(o.id,Math.min(prev+damage,o.hits));
 if(destroyed(s,o))s.demolitionRevision=(s.demolitionRevision||0)+1;
 return true;
}
export function castDemolition(s,p,width,visible){
 const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw);
 let best=null;
 for(const o of objects){
  if(o.upper!==!!p.upper||destroyed(s,o)||Math.abs(p.x-o.x)>width+1.9||Math.abs(p.z-o.z)>width+1.9)continue;
  const low=o.lo,hi=o.hi;
  const bestX=Math.max(low[0]+.08,Math.min(hi[0]-.08,p.x)),bestZ=Math.max(low[2]+.08,Math.min(hi[2]-.08,p.z));
  const ax=bestX-p.x,az=bestZ-p.z,reach=Math.hypot(ax,az);
  const wall=o.cells.length===1;
  const pad=wall?.06:.02;
  let enter=.045,leave=width;
  for(const [origin,dir,l,r] of [[p.x,dx,low[0]-pad,hi[0]+pad],[p.z,dz,low[2]-pad,hi[2]+pad]]){
   if(Math.abs(dir)<1e-7){if(origin<l||origin>r){enter=Infinity;break;}}
   else{
    const a=(l-origin)/dir,b=(r-origin)/dir;
    enter=Math.max(enter,Math.min(a,b));leave=Math.min(leave,Math.max(a,b));
   }
  }
  const aimed=enter<=leave;
  const d=aimed?enter:reach;
  if(d>width||!aimed&&(wall||reach<.045||(dx*ax+dz*az)/reach<.73))continue;
  const q=aimed?{x:p.x+dx*d,z:p.z+dz*d}:{x:bestX,z:bestZ};
  const last=aimed?Math.max(0,d-.19):d*.84;
  const outside=aimed?{x:p.x+dx*last,z:p.z+dz*last}:{x:p.x+ax*.84,z:p.z+az*.84};
  if(visible&&!visible(p,outside,s))continue;
  const rank=d+(aimed?0:.47);
  if(!best||rank<best.rank)best={o,q,dist:d,rank,aimed};
 }
 return best;
}
// Store only values whose IDs and durability correspond to the immutable
// authored map. A reset drops all rows; old snapshots just have none.
export function restoreDemolition(rows){
 if(rows===undefined)return new Map();
 if(!Array.isArray(rows)||rows.length>objects.length)throw Error('Invalid demolition rows');
 const map=new Map();
 for(const row of rows){
  const o=demolitionById(row?.[0]),h=row?.[1];
  if(!o||row.length!==2||!Number.isInteger(h)||h<1||h>o.hits||map.has(o.id))throw Error('Invalid demolition row');
  map.set(o.id,h);
 }
 return map;
}
const wobble=(i,j)=>.5+.5*Math.sin(i*132.53+j*79.17);
export function drawDemolition(m,s,visible,isSolid=(c,r)=>villaCell(c,r)===1){
 if(!s.demolition?.size)return;
 for(const [id,hits] of s.demolition){
  const o=demolitionById(id);
  if(!o||!visible(o,2))continue;
  const y=o.upper?3.52:0;
  if(hits>=o.hits){
   if(o.cells.length){
    // Cap every neighbouring solid wall newly exposed by the cut, so the
    // side of an intact cell is stone/wood rather than a hollow one-way face.
    for(const [c,r] of o.cells)for(const [dc,dr] of [[-1,0],[1,0],[0,-1],[0,1]]){
     if(!isSolid(c+dc,r+dr,s)||demolishedCell(s,c+dc,r+dr))continue;
     const x=(c+.5)*T+dc*(T/2-.019),z=(r+.5)*T+dr*(T/2-.019);
     const h=c<0&&o.kind==='wall'&&(r===-2||r===2)?(r===-2?3.43:3.54):Math.min(3.05,o.hi[1]);
     const col=o.kind==='wall'?0xac9a8c:o.kind==='green'?0x63765d:0x997254;
     m.box(x,y+h*.5,z,dc?.045:T,h,dc?T:.045,col,o.kind==='wall'?5:3);
     for(let j=0;j<3;j++){
      const u=(wobble(id,j+dc*13+dr*8)-.5)*1.9;
      m.box(x+(dc?-dc*.028:u),y+.54+j*.81,z+(dr?-dr*.028:u),dc?.05:.27,.076,dc?.27:.05,0x866f62,5);
     }
    }
    // Replace the footprint with a real floor, including signed rooms whose
    // terrain never had a base under an intact masonry block.
    m.box(o.x,y-.06,o.z,o.hi[0]-o.lo[0]-.075,.123,o.hi[2]-o.lo[2]-.075,0xc1ac91,5);
    for(const [c,r] of o.cells)if(c<0&&(r===-2||r===2)){
     // The old partition supplied the soffit between the two roof bays.
     m.box((c+.5)*T,r===-2?3.446:3.55,(r+.5)*T,T,.131,T,0xd9bda0,3);
    }
   }
   for(let j=0;j<5;j++){
    const a=wobble(id,j),b=wobble(id,j+31),x=o.x+(a-.5)*(o.hi[0]-o.lo[0])*.87,z=o.z+(b-.5)*(o.hi[2]-o.lo[2])*.87;
    const w=.07+.12*a;
    m.diamond(x,y+.032+b*.054,z,w,.05+.08*b,j%2?o.color:0x897b70,j*.72,5);
   }
  }else if(o.kind==='wall'){
   // Draw from both faces so the damage survives crossing around the room.
   for(const sign of [-1,1])for(const axis of [0,2]){
    const level=(sign<0?o.lo[axis]:o.hi[axis])+sign*.006;
    const point=(u,v)=>axis===0?[level,y+v,o.z+u]:[o.x+u,y+v,level];
    const turn=sign*.22;
    for(const [u,v,a,b] of [[-.54,2.42,-.13,1.96],[-.13,1.96,.17,1.61],[.17,1.61,-.20,.93],[.17,1.61,.48,1.37],[-.13,1.96,-.32,1.71]]){
     m.rod(point(u+turn,v),point(a+turn,b),hits>1?.028:.017,0x726258,5);
    }
    // Decor can hide a hairline crack, but the room-side chips remain
    // readable without drawing opaque cracks on top of a floating picture.
    for(let j=0;j<hits;j++){
     const u=wobble(id,j+axis*5+23)-.5,edge=level+sign*(.18+.13*j);
     m.diamond(axis===0?edge:o.x+u,y+.035,axis===0?o.z+u:edge,.06+j*.02,.045,0xb6a195,j*.71,5);
    }
   }
  }
 }
}
