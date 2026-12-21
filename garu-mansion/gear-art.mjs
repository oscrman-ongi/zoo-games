import {isBlade} from './blades.mjs';
import {drawHeirloom} from './blade-art.mjs';
// Jewellery-scale miniature props. Cache the faceted models, not world poses:
// a stowed tool can reappear on its original pedestal with no new geometry.
const cache=new Map(), tau=Math.PI*2, {cos,sin}=Math;
const blue=0x223451, navy=0x101c2e, glint=0xedfcff, steel=0x8ca4ba;
const gold=0xe9ad55, brass=0x985625, walnut=0x884025, aqua=0x74fbff;
function model(kind,near){
 const faces=[];
 if(isBlade(kind)){
  drawHeirloom({tri:(...face)=>faces.push(face)},kind,[.210,.123,0],[-.264,.782,0],[1,0,0],near);
  return faces;
 }
 let transform=(x,y,z)=>[x,y,z];
 function tri(a,b,c,col,mode=6){
  const ax=b[0]-a[0],ay=b[1]-a[1],az=b[2]-a[2],bx=c[0]-a[0],by=c[1]-a[1],bz=c[2]-a[2];
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx,l=Math.hypot(nx,ny,nz);
  if(l>1e-9)faces.push([a,b,c,[nx/l,ny/l,nz/l],col,mode]);
 }
 function quad(a,b,c,d,color,mode){tri(a,b,c,color,mode);tri(a,c,d,color,mode);}
 function profile(path,front,side,depth=.025,mode=6){
  // Near-convex extrusions in local XY. Orient the front toward the viewer.
  let area=0;
  for(let i=0;i<path.length;i++){
   const [x,y]=path[i],[u,v]=path[(i+1)%path.length];area+=x*v-y*u;
  }
  if(area<0)path=path.slice().reverse();
  const a=path.map(([x,y])=>transform(x,y,depth));
  const b=path.map(([x,y])=>transform(x,y,-depth));
  for(let i=1;i<a.length-1;i++){
   tri(a[0],a[i],a[i+1],front,mode);tri(b[0],b[i+1],b[i],side,mode);
  }
  for(let i=0;i<a.length;i++){
   const j=(i+1)%a.length;quad(a[i],b[i],b[j],a[j],side,mode);
  }
 }
 function stripe(x,y,u,v,r,c,z,mode=6){
  const k=r/Math.hypot(u-x,v-y),dx=(v-y)*k,dy=(x-u)*k;
  quad(transform(x+dx,y+dy,z),transform(u+dx,v+dy,z),transform(u-dx,v-dy,z),transform(x-dx,y-dy,z),c,mode);
 }
 function rect(x,y,w,h,z,front,side=navy,mode=6){
  profile([[x,y],[x+w,y],[x+w,y+h],[x,y+h]],front,side,z,mode);
 }
 function tube(path,r,colors,closed=false,mode=6){
  const n=near?6:4,L=path.length;
  const rings=path.map(([x,y,z=0],i)=>{
   const prev=path[closed?(i+L-1)%L:Math.max(0,i-1)],next=path[closed?(i+1)%L:Math.min(L-1,i+1)];
   const a=Math.atan2(next[1]-prev[1],next[0]-prev[0])+Math.PI/2;
   const rad=Array.isArray(r)?r[i]:r;
   return Array.from({length:n},(_,k)=>transform(x+cos(a)*cos(tau*k/n)*rad,y+sin(a)*cos(tau*k/n)*rad,z+sin(tau*k/n)*rad));
  });
  for(let i=0;i<L-(closed?0:1);i++){
   const a=rings[i],b=rings[(i+1)%L];
   for(let j=0;j<n;j++){
    const k=(j+1)%n;quad(a[j],a[k],b[k],b[j],colors[j%colors.length],mode);
   }
  }
  if(!closed)for(let i=1;i<n-1;i++){
   const a=rings[0],b=rings[L-1];
   tri(a[0],a[i+1],a[i],colors[0],mode);tri(b[0],b[i],b[i+1],colors[1]??colors[0],mode);
  }
 }
 if(kind==='club'){
  const pos=t=>[.235-.365*t,.019+.698*t];
  tube([pos(0),pos(1)],[.023,.016],[steel,glint,0x49657b,0x304257]);
  tube([pos(0),pos(.34)],[.039,.030],[0x46596e,blue,navy,0x344657],false,7);
  tube([pos(.90),pos(1.01)],[.022,.035],[steel,0xb9cad7,0x57687a]);
  for(const t of [.025,.308,.898])tube([pos(t),pos(t+.022)],t>.5?.026:.04,[brass,gold,0xf8da96]);
  if(near)for(let i=0;i<6;i++){
   const [x,y]=pos(.068+i*.039);stripe(x-.025,y-.019,x+.026,y+.019,.004,0x70869c,.035);
  }
  profile([[-.144,.69],[-.319,.63],[-.358,.654],[-.38,.763],[-.349,.790],[-.152,.776],[-.105,.725],[-.108,.678]],steel,0x354a61,.041);
  profile([[-.142,.706],[-.317,.649],[-.349,.672],[-.362,.756],[-.339,.773],[-.172,.76]],0xc5d7e6,0x667e94,.044);
  stripe(-.341,.777,-.15,.766,.009,glint,.046,1);
  for(let i=0;i<(near?5:3);i++){
   const k=near?i:i*2;stripe(-.336+k*.002,.75-k*.018,-.173-k*.016,.742-k*.011,.004,0x334554,.046);
  }
 }else if(kind==='rope'){
  const n=near?24:12;
  for(let j=0;j<(near?3:2);j++){
   const x=.207-j*.06,y=.265-j*.06,z=j*.011;
   const pts=Array.from({length:n},(_,i)=>{
    const a=tau*i/n;return [x*cos(a)-.038*sin(a),.31+y*sin(a),z];
   });
   tube(pts,.036,[0xcd8a48,0xffdd91,0xe7ae5e,0x7c4826,0xaa6631],true,7);
   if(near)for(let i=0;i<n;i++){
    const a=tau*i/n,[u,v]=pts[i];
    stripe(u-.029*cos(a)-.014*sin(a),v-.029*sin(a)+.014*cos(a),
      u+.029*cos(a)+.014*sin(a),v+.029*sin(a)-.014*cos(a),.004,0x985124,z+.032,7);
   }
  }
  tube([[.16,.39,0],[.238,.295,.01],[.31,.23,.02],[.322,.139,.03],[.301,.052,.03]],
    .031,[0x8d552e,0xf3c174,0xd49957],false,7);
  rect(-.1,.413,.126,.20,.063,0xb74027,0x832b19,7);
  rect(-.106,.484,.138,.043,.067,gold,brass);
  if(near){rect(-.089,.428,.1,.012,.068,0xf4ae78,brass);rect(-.089,.578,.1,.012,.068,0xf4ae78,brass);}
  rect(.269,.04,.064,.051,.052,0xbd4825,brass,7);
 }else if(kind==='hunter'){
  // Silhouette and palette match the enamel and walnut fantasy prop in hand.
  transform=(x,y,z)=>[x*.863+y*.505,.324-x*.505+y*.863,z];
  profile([[-.477,.026],[-.477,.091],[.05,.107],[.08,.021]],blue,navy,.040);
  stripe(-.47,.078,.009,.087,.009,steel,.041);
  profile([[-.283,.03],[-.247,-.024],[-.095,-.034],[-.05,.027]],walnut,0x4c251d,.044,3);
  profile([[.045,.092],[.223,.083],[.46,.001],[.453,-.159],[.35,-.128],[.14,-.025],[.045,-.041]],walnut,0x48261c,.043,3);
  stripe(.204,.042,.423,-.017,.010,0xd27c42,.045,3);
  if(near)stripe(.247,.011,.408,-.082,.006,0xc46d35,.046,3);
  rect(.427,-.157,.039,.17,.048,navy);
  profile([[-.092,-.036],[-.074,.098],[.062,.111],[.093,.081],[.08,-.02],[.044,-.05]],gold,brass,.054);
  rect(-.064,-.023,.128,.105,.056,blue,brass);
  profile([[-.038,.032],[0,.072],[.039,.032],[0,-.012]],aqua,0x348da2,.059,1);
  for(const x of [-.459,-.311])rect(x,.022,.022,.076,.043,gold,brass);
  if(near){
   stripe(-.473,.039,-.08,.042,.005,0x8ca6ba,.042);
   stripe(-.233,.012,-.12,.006,.007,0xf4b174,.046,3);
   stripe(.414,-.14,.414,-.007,.009,gold,.049);
  }
 }else if(kind==='stun'){
  transform=(x,y,z)=>[x*.966-y*.259+.081,.02+x*.259+y*.966,z];
  profile([[-.091,.007],[.076,.007],[.116,.247],[.155,.284],[.155,.428],[.117,.459],[-.11,.459],[-.147,.422],[-.147,.269],[-.114,.232]],0xf9ac22,0x9a5314,.063);
  profile([[-.071,.031],[.067,.031],[.084,.233],[.112,.299],[.112,.391],[-.106,.391],[-.106,.287],[-.086,.23]],blue,navy,.066);
  for(const x of [-.125,.067]){
   rect(x,.448,.063,.10,.048,blue,navy);
   rect(x-.004,.526,.071,.039,.05,aqua,0x159bac,1);
  }
  if(near)for(let i=0;i<3;i++)rect(-.072+i*.052,.337,.04,.02,.069,aqua,0x259dc4,1);
  const zap=[[-.09,.547],[-.044,.58],[-.02,.55],[.015,.61],[.033,.538],[.09,.55]];
  tube(zap,.013,[0x16ccff,0xecffff,0x67ffff],false,1);
  stripe(.029,.305,-.035,.218,.024,aqua,.07,1);
  stripe(-.043,.208,.035,.217,.015,aqua,.07,1);
  stripe(.029,.221,-.024,.129,.021,aqua,.07,1);
 }
 return faces;
}

function cachedModel(kind,near){
 const key=kind+Number(near);
 if(!cache.has(key))cache.set(key,model(kind,near));
 return cache.get(key);
}
// Reuse the pedestal's fictional enamel model in a fixed horizontal pose.
// Give the wall renderer only a transform, never a mutable reference to the cache.
export function drawWallEdition(mesh,point,direction,near,y){
 const turn=([x,h,z])=>[x*.863-h*.505,x*.505+h*.863,z];
 const at=([x,h,z])=>{
  const [u,v,d]=turn([x,h-.324,z]);
  return point(1.76*u,y+1.76*v,1.76*d);
 };
 for(const [a,b,c,n,col,mode] of cachedModel('hunter',near)){
  mesh.tri(at(a),at(b),at(c),direction(...turn(n)),col,mode);
 }
}
export function drawGearPickup(mesh,item,t,player){
 const dx=player.x-item.x,dz=player.z-item.z,d2=dx*dx+dz*dz;
 if(d2>26*26)return;
 const near=d2<7.5*7.5;
 // Slight motion shows thickness without a profile disappearing edge-on.
 const a=Math.atan2(dx,dz)+.22+.22*sin(t*.82+item.i),cs=cos(a),sn=sin(a);
 const y=.838+.021*sin(t*2.15+item.i);
 function point(v){return [item.x+v[0]*cs+v[2]*sn,y+v[1],item.z+v[2]*cs-v[0]*sn];}
 for(const [p,q,r,[x,h,z],color,mode] of cachedModel(item.weapon,near)){
  mesh.tri(point(p),point(q),point(r),[x*cs+z*sn,h,z*cs-x*sn],color,mode);
 }
}
