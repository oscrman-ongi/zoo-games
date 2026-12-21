import {demolition,demolitionAt,destroyed} from './demolition.mjs';
// One arcade action, one nearest contact. Geometry is sampled only for the
// selected slot, in the same horizontal coordinates as mansion movement.
import {T,W,H,cellSolid,loot,hides,routes,inHouse,exitsSealed} from './world.mjs';
import {northLimit,westLimit} from './villa-plan.mjs';
import {gallerySight,galleryY,libraryCore} from './balcony.mjs';
import {fixtures,onFixtureFace,smashed} from './hidden-fortune.mjs';
import {outdoorFurniture,poolInterior} from './garden.mjs';
import {landingCamera} from './entry-routes.mjs';
import {closetAxes} from './closet-view.mjs';
import {penthouseLoot} from './penthouse.mjs';
import {clubTables,clubBenches} from './villa-plan.mjs';
import {roomDoor,roomFittings} from './owner-room.mjs';
import {staffFor,staffInReach} from './house-staff.mjs';

// Equipment has no distance limit. Only trace the part inside this world:
// neither the geometry loops nor the trail ever receive infinite coordinates.
export const PULSE_REACH=Infinity;
function edgeDistance(x,dir,tiles,first=0){
 return dir>0?(tiles*T-x)/dir:dir<0?(first*T-x)/dir:Infinity;
}
const heights={bench:1.10,clock:2.28,screen:1.86,planter:1.65,table:.70,sofa:1.11,
 seat:1.12,chair:1.10,desk:1.04,stool:.61,'patio-chair':1.0,wall:2.43,cabinet:1.39};
const epsilon=.000001;
function boxDistance(px,pz,dx,dz,x,z,hx,hz){
 const ax=x-px,az=z-pz;
 if(Math.abs(dx)<epsilon&&Math.abs(ax)>hx||Math.abs(dz)<epsilon&&Math.abs(az)>hz)return Infinity;
 const a=Math.abs(dx)<epsilon?-Infinity:(ax-Math.sign(dx)*hx)/dx;
 const b=Math.abs(dx)<epsilon?Infinity:(ax+Math.sign(dx)*hx)/dx;
 const c=Math.abs(dz)<epsilon?-Infinity:(az-Math.sign(dz)*hz)/dz;
 const d=Math.abs(dz)<epsilon?Infinity:(az+Math.sign(dz)*hz)/dz;
 const enter=Math.max(a,c,.04);
 return enter<=Math.min(b,d)?enter:Infinity;
}
export function tracePulse(s,props,actor){
 const {p}=s,up=p.upper,inside=inHouse(p.x,p.z,s),level=up?galleryY:0;
 const camera=landingCamera({y:1.66+Math.sin(s.step||0)*.024-(poolInterior(p.x,p.z)?.23:0),pitch:p.pitch||0},s);
 const dx=Math.sin(p.yaw),dz=-Math.cos(p.yaw),dy=Math.tan(camera.pitch),eye=camera.y;
 let distance=Math.min(edgeDistance(p.x,dx,W,up?0:westLimit-1),edgeDistance(p.z,dz,H,northLimit-1));
 let kind='air',object=null,index=-1,y=eye+dy*distance;
 // A miss terminates on the building instead of leaving a line through a wall.
 function stop(d){
  if(d>.01&&d<distance){distance=d;kind='solid';object=null;index=-1;y=eye+dy*d;}
 }
 if(dy<0)stop((.03-eye)/dy);
 if(dy>0&&inside)stop(((up?3.02:3.24)-eye)/dy);
 if(!up){
  const tx=p.x+dx*distance,tz=p.z+dz*distance;
  const right=Math.min(W-1,Math.floor(Math.max(p.x,tx)/T)),back=Math.min(H-1,Math.floor(Math.max(p.z,tz)/T));
  for(let r=Math.max(northLimit-1,Math.floor(Math.min(p.z,tz)/T));r<=back;r++){
   for(let c=Math.max(westLimit-1,Math.floor(Math.min(p.x,tx)/T));c<=right;c++){
    if(!cellSolid(c,r,s))continue;
    const d=boxDistance(p.x,p.z,dx,dz,(c+.5)*T,(r+.5)*T,T/2,T/2),o=demolitionAt(c,r);
    if(d<=.01||d>=distance)continue;
    if(o&&inside){distance=d;kind='demolish';object=o;index=o.id;y=eye+dy*d;}
    else stop(d);
   }
  }
 }
 function item(k,o,i,x,z,hx,hz,h,low=0,pad=0){
  if(Math.abs(x-p.x)>distance+hx+pad||Math.abs(z-p.z)>distance+hz+pad)return;
  const d=boxDistance(p.x,p.z,dx,dz,x,z,hx+pad,hz+pad);
  if(d>=distance||d<.08&&k!=='staff')return;
  const depth=Math.min(distance,d+Math.min(hx,hz)),hitY=eye+dy*depth;
  if(hitY<low-pad||hitY>h+pad)return;
  if(up&&!gallerySight(p,o))return;
  kind=k;distance=d;object=o;index=i;y=Math.min(h,Math.max(low,hitY));
 }
 if(!up){
  const z=inside?11*T-.12:12*T+.15;
  const sealed=exitsSealed(s);
  for(let i=0;i<2;i++)if(sealed||!s.breached.has(i)){
   const o=inside?routes[i].b:routes[i].a;
   item(sealed?'solid':'entry',o,i,o.x,z,1.08,.045,i?3:2.82,i?0:.4);
  }
  if(inside){
   if(!s.roomOpen)item('solid',roomDoor,-1,roomDoor.x,roomDoor.z,T/2,.055,3.25);
   for(const o of roomFittings)item('solid',o,-1,o.x,o.z,o.collisionWidth/2,o.collisionDepth/2,1.25);
   item('solid',libraryCore,-1,libraryCore.x,libraryCore.z,.87,.87,3.15);


   for(const h of hides)if(!s.shatteredHides.has(h.i)){
    const a=closetAxes(h);
    item('storage',h,h.i,a.x,a.z,a.sideways?.34:.65,a.sideways?.65:.34,2.23);
   }
   for(const o of props){
    if(s.broken.has(o.i))continue;
    if(o.kind==='weapon')item('solid',o,-1,o.x,o.z,.25,.25,s.taken.has(o.i)?.75:1.38);
    else {
     const size=o.kind==='vase'?.29:.41;
     item('prop',o,o.i,o.x,o.z,size,size,.88,0,.15);
    }
   }
  }
 }
 if(inside||up)for(const o of demolition){
  if(o.cells.length||o.upper!==!!up||destroyed(s,o))continue;
  item('demolish',o,o.id,o.x,o.z,(o.hi[0]-o.lo[0])/2,(o.hi[2]-o.lo[2])/2,o.hi[1]-level,Math.max(0,o.lo[1]-level));
 }
 if(inside||up)for(const o of up?penthouseLoot:loot){
  // Valuable objects stay collectible. Their plinths are cover, not targets.
  item('solid',o,-1,o.x,o.z+.25,.39,.37,s.bag.includes(o.i)?1.16:1.77);
 }
 for(const o of inside||up?fixtures:outdoorFurniture){
  if(!!o.upper!==!!up||smashed(s,o))continue;
  const side=o.axis==='x',w=(o.collisionWidth??(o.kind==='wall'?1.69:1.31))/2,d=(o.collisionDepth??.28)/2;
  item(onFixtureFace(p,o)?'fixture':'solid',o,o.id,o.modelX??o.x,o.modelZ??o.z,
    side?d:w,side?w:d,heights[o.kind]??1.28,0,.095);
 }
 if(s.entered&&(inside||up))for(const q of staffFor(s)){
  // Reject off-axis helpers before asking for a swept visibility check.
  // A close face-on contact may start inside the expanded character box.
  const x=q.x-p.x,z=q.z-p.z,f=x*dx+z*dz;
  if(q.upper!==!!up||q.downAt!==null||f<=0||f>distance+.57||Math.abs(x*dz-z*dx)>.57||x*x+z*z<.065)continue;
  if(staffInReach(s,q))item('staff',q,q.i,q.x,q.z,.30,.30,1.86,.04,.10);
 }
 if(actor){
  const n=actor.o,l=Math.hypot(n.x-p.x,n.z-p.z);
  // combatContext already checked visibility and the assisted character
  // silhouette. A nearer surface still wins; never pierce a second object.
  if(l-.38<distance){
   kind='actor';object=n;index=-1;distance=Math.max(.13,l-.46);
   y=Math.max(.52,Math.min(2.06,eye+dy*distance));
  }
 }
 const endX=kind==='actor'?object.x-(object.x-p.x)*Math.min(.42,.46/(distance+.46)):p.x+dx*distance;
 const endZ=kind==='actor'?object.z-(object.z-p.z)*Math.min(.42,.46/(distance+.46)):p.z+dz*distance;
 return {kind,object,index,dx,dz,fromX:p.x+dx*.48-dz*.092,fromY:level+eye+dy*.48-.091,
  fromZ:p.z+dz*.48+dx*.092,x:endX,y:y+level,z:endZ,upper:!!up,inward:!inside,distance};
}
