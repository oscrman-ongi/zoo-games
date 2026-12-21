// Three nested, bevelled footprints, separate from the fixed light field so
// a demolished object cannot leave an opaque mark on a newly exposed rug.
const up=[0,1,0];
const ink=[[.047,.053,.067,.057],[.047,.053,.067,.093],[.036,.040,.055,.15]];
const shape={crate:[.80,.737],vase:[.435,.435],weapon:[.547,.547],cabinet:[1.36,.495]};
function contact(m,x,y,z,w,d,soft,round){
 const X=w*.5,Z=d*.5;
 for(let i=soft?0:1;i<3;i++){
  const spread=i===0?.186:i===1?.089:.025;
  const a=X+spread,b=Z+spread,dx=x-spread*.55,dz=z-spread*.47;
  const k=round?.545:.226,A=a*(1-k),B=b*(1-k),h=y+.002*i;
  const left=dx-a,right=dx+a,north=dz-b,south=dz+b,c=ink[i];
  if(!round){
   m.quad([left,h,north],[right,h,north],[right,h,south],[left,h,south],up,c);
   continue;
  }
  m.quad([dx-A,h,north],[dx+A,h,north],[right,h,dz-B],[left,h,dz-B],up,c);
  m.quad([left,h,dz-B],[right,h,dz-B],[right,h,dz+B],[left,h,dz+B],up,c);
  m.quad([left,h,dz+B],[right,h,dz+B],[dx+A,h,south],[dx-A,h,south],up,c);
 }
}
export function addFurnitureContactShadows(m,s,fixtures,props){
 const p=s.p||{};
 const vx=Math.sin(p.yaw),vz=-Math.cos(p.yaw);
 function draw(o){
  const side=o.axis==='x',off=o.kind==='cabinet'?-.134*(o.normal||1):0;
  const x=(o.modelX??o.x)+(side?off:0),z=(o.modelZ??o.z)+(side?0:off);
  const d2=(p.x-x)**2+(p.z-z)**2;
  if(d2>15*15)return;
  if(!p.transition&&Math.abs(p.pitch||0)<.8&&(x-p.x)*vx+(z-p.z)*vz<-(o.collisionWidth||1.6)-1)return;
  const y=(o.heightOffset??(o.upper?3.52:0))+(o.upper?.018:.030);
  if(o.kind==='desk'){
   for(const k of [-1,1])contact(m,x+k*2.064,y,z,1.336,.839,d2<81,false);
   return;
  }
  const w=o.collisionWidth??shape[o.kind]?.[0],d=o.collisionDepth??shape[o.kind]?.[1];
  if(!w||!d)return;
  const round=o.kind==='vase'||o.kind==='planter'||o.kind==='table';
  const scale=o.kind==='table'?.768:round?.89:1;
  contact(m,x,y,z,scale*(side?d:w),scale*(side?w:d),d2<81,round);
 }
 for(const o of fixtures){
  if(o.kind==='wall'||(s.fixtureHits?.get(o.id)||0)>=(o.hits??1))continue;
  draw(o);
 }
 for(const o of props){
  if(s.broken?.has(o.i)||s.taken?.has(o.i))continue;
  draw(o);
 }
}
