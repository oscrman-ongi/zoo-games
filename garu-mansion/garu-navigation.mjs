// Short-segment navigation on the ground floor. The regular room grid cannot
// distinguish a sofa from a walkable aisle inside the same cell. Subdivide
// only when direct travel is obstructed and cache the flood for a moving NPC.
const routes=new WeakMap();
import {eastEdge,northLimit,westLimit} from './villa-plan.mjs';
const step=.55, width=(eastEdge-westLimit)*5, height=(12-northLimit)*5, originX=westLimit*2.75, originZ=northLimit*2.75;
const count=width*height;
const point=i=>({x:originX+(i%width+.5)*step,z:originZ+(Math.floor(i/width)+.5)*step});
function nearest(open,p,clear){
 const col=Math.floor((p.x-originX)/step),row=Math.floor((p.z-originZ)/step);
 let best=-1,cost=Infinity;
 for(let reach=0;reach<=4;reach++){
  for(let r=Math.max(0,row-reach);r<=Math.min(height-1,row+reach);r++){
   for(let c=Math.max(0,col-reach);c<=Math.min(width-1,col+reach);c++){
    const i=r*width+c;
    if(!open[i])continue;
    const q=point(i),score=(p.x-q.x)**2+(p.z-q.z)**2;
    if(score<cost&&(!clear||clear(p,q))){best=i;cost=score;}
   }
  }
  if(best!==-1)break;
 }
 return best;
}
function flood(map,goal){
 const {next,queue,open}=map;
 let end=0;
 next.fill(-1);next[goal]=goal;queue[end++]=goal;
 for(let j=0;j<end;j++){
  const i=queue[j],col=i%width;
  visit(i-width,i);visit(i+width,i);
  if(col)visit(i-1,i);
  if(col<width-1)visit(i+1,i);
 }
 function visit(i,from){
  if(open[i]&&next[i]===-1){next[i]=from;queue[end++]=i;}
 }
 map.goal=goal;
}
export function detour(n,to,revision,free,clear){
 let map=routes.get(n);
 if(!map||map.revision!==revision){
  const open=new Uint8Array(count);
  for(let i=0;i<count;i++){
   const p=point(i);open[i]=free(p.x,p.z)?1:0;
  }
  map={revision,open,goal:-1,next:new Int16Array(count),queue:new Int16Array(count)};
  routes.set(n,map);
 }
 // The nearest centre across the lip of a chair can be open but not
 // reachable in a straight step. Do not snap through that corner.
 const goal=nearest(map.open,to),start=nearest(map.open,n,clear);
 if(start===-1||goal===-1)return null;
 if(map.goal!==goal)flood(map,goal);
 let i=start;
 if(map.next[i]===-1)return null;
 // Look a few cells ahead rather than lurching between cell centres.
 let waypoint=point(i);
 for(let depth=0;depth<6&&i!==goal;depth++){
  i=map.next[i];
  const q=point(i);
  if(!clear(n,q))break;
  waypoint=q;
 }
 return waypoint;
}
