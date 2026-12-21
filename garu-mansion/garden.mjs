import {finish} from './estate-atlas.mjs';
// East terrace. No solid cells: the shallow pool and its broad steps can be crossed.
import {T,H} from './world.mjs';
const ivory=0xfff9e9, porcelain=0xf4f6ed, teak=0xba8758, steel=0x9db6bf;
const turquoise=0x139baf, dark=0x246276, brass=0xdbab61;
const up=[0,1,0];
const rgb=c=>[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255,1];
const left=()=>18*T+1.6;
const north=11.52, south=33.7, mid=(north+south)/2, length=south-north, width=6;
// The world reads these fixtures, so do not evaluate its grid dimensions at
// import time. All positions are in metres. Local depth runs along the X axis.
const parasolZ=[16,28.5];
export const outdoorFurniture=parasolZ.flatMap((center,pair)=>[-1,1].map((side,i)=>({
 id:'patio-chair-'+(pair*2+i+1), name:'プールサイドのデッキチェア',kind:'patio-chair',
 axis:'x',normal:-1,x:58.86,z:center+side*1.06,cacheY:.53,
 collisionWidth:.87,collisionDepth:2.04,decor:true,outdoor:true,prize:null,value:0,hits:1,
 towel:i?0xf68352:turquoise
})));
export function poolInterior(x,z,padding=0){
 return x>left()-padding&&x<left()+width+padding&&z>north-padding&&z<south+padding;
}
// Single-face panels for the paving, submerged steps and animated reflections.
function panel(m,x,y,z,w,d,c,mode=0){
 if(!m.quad)return m.box(x,y-.001,z,w,.002,d,c,mode);
 const a=x-w/2,b=x+w/2,f=z-d/2,g=z+d/2;
 m.quad([a,y,f],[a,y,g],[b,y,g],[b,y,f],up,rgb(c),mode);
}
function daybed(m,x,z,color){
 panel(m,x+.04,.079,z+.06,2.15,.92,0x9b805f);
 for(const a of [-.7,.7])m.box(x+a,.213,z,.085,.28,.77,teak,3);
 m.box(x,.34,z,2.04,.11,.87,teak,3);
 m.box(x-.336,.454,z,1.34,.136,.81,ivory);
 m.box(x-.63,.53,z,.44,.024,.824,color);
 for(const a of [-.14,.14])panel(m,x-.63+a,.546,z,.035,.83,porcelain);
 for(const side of [-1,1]){
  // The towel hangs over the seat and the brass hinge joins the teak frame.
  m.box(x-.63,.478,z+side*.41,.44,.117,.017,color);
  m.box(x+.315,.397,z+side*.432,.10,.094,.029,brass,6);
 }
 if(!m.quad){m.box(x+.68,.68,z,.65,.22,.81,ivory);return;}
 // A tilted cushion with its own sides and piping.
 const A=[x+.31,.52,z-.405],B=[x+.31,.52,z+.405],C=[x+.91,1.02,z+.405],D=[x+.91,1.02,z-.405];
 const lower=p=>[p[0]+.075,p[1]-.105,p[2]], a=lower(A),b=lower(B),c=lower(C),d=lower(D);
 m.quad(A,B,C,D,[-.64,.77,0],rgb(ivory));
 m.quad(a,d,c,b,[.64,-.77,0],rgb(teak));
 m.quad(D,C,c,d,[.77,.64,0],rgb(porcelain));
 m.quad(A,D,d,a,[0,0,-1],rgb(ivory));m.quad(B,b,c,C,[0,0,1],rgb(ivory));
 m.box(x+.713,.934,z,.165,.135,.625,porcelain);
}
function chairRemains(m,{x,z,towel}){
 // Short splintered rails and a displaced cushion replace the entire seat.
 // The deck is at .074; omit the hidden undersides of the fallen pieces.
 const piece=(dx,dz,w,d,h,angle,c,mat=0)=>{
  const a=x+dx,b=z+dz,y=.076;
  if(!m.quad)return m.box(a,y+h/2,b,w,h,d,c,mat);
  const cs=Math.cos(angle),sn=Math.sin(angle),color=rgb(c);
  const point=(u,v)=>[a+u*cs-v*sn,y+h,b+u*sn+v*cs];
  const p=[point(-w/2,-d/2),point(-w/2,d/2),point(w/2,d/2),point(w/2,-d/2)];
  const normal=[[-cs,0,-sn],[-sn,0,cs],[cs,0,sn],[sn,0,-cs]];
  m.quad(...p,up,color,mat);
  for(let i=0;i<4;i++){
   const A=p[i],B=p[(i+1)%4];
   m.quad(A,[A[0],y,A[2]],[B[0],y,B[2]],B,normal[i],color,mat);
  }
 };
 const side=towel===turquoise?-1:1;
 piece(-.50,-side*.19,.76,.104,.078,side*.38,teak,3);
 piece(.58,side*.26,.83,.095,.09,side*-.47,teak,3);
 piece(.03,side*.21,.42,.083,.074,side*.91,0x8e5936,3);
 piece(.47,-side*.16,.59,.34,.13,side*.21,ivory);
 piece(-.54,side*.22,.38,.28,.046,side*-.31,towel);
 m.box(x+.88,.114,z-side*.21,.088,.076,.083,brass,6);
}
export function addOutdoorFurniture(m,s={}){
 for(const o of outdoorFurniture){
  if((s.fixtureHits?.get(o.id)||0)>=o.hits)chairRemains(m,o);
  else daybed(m,o.x,o.z,o.towel);
 }
}
function umbrella(m,x,z,accent){
 m.box(x,.17,z,.6,.2,.6,ivory);m.box(x,1.32,z,.058,2.34,.058,brass);
 m.box(x,2.56,z,.095,.22,.095,brass);
 if(!m.tri||!m.quad){m.diamond(x,2.3,z,1.48,.34,accent,0,0);return;}
 const p=i=>[x+1.47*Math.cos(i*Math.PI/6),2.13,z+1.47*Math.sin(i*Math.PI/6)];
 for(let i=0;i<12;i++){
  const a=p(i),b=p(i+1),angle=(i+.5)*Math.PI/6,dx=Math.cos(angle),dz=Math.sin(angle),col=rgb(i%2?ivory:accent);
  m.tri([x,2.55,z],b,a,[.27*dx,.96,.27*dz],col);
  m.tri([x,2.547,z],a,b,[-.27*dx,-.96,-.27*dz],col);
  m.quad(a,b,[b[0],2.01,b[2]],[a[0],2.01,a[2]],[dx,0,dz],col);
 }
}
function planter(m,x,z,h){
 m.box(x,.34,z,.78,.56,.78,porcelain);m.box(x,.6,z,.85,.1,.85,ivory);
 m.box(x,.65,z,.71,.024,.71,0x765137);
 m.box(x,h/2+.28,z,.18,h-.56,.18,0x9c7041,3);
 if(!m.tri){
  m.diamond(x,h,z,.57,.74,0x307855,x,0);
  m.diamond(x,h+.61,z,.45,.59,0x63934e,z,0);
  return;
 }
 // Two crossing tiers of folded leaves. Give each half a darker underside.
 for(let i=0;i<10;i++){
  const a=i*2.4+x,u=Math.cos(a),v=Math.sin(a),span=i<6?1.37:.82;
  const point=(d,y,w=0)=>[x+span*d*u-v*w,h+y,z+span*d*v+u*w];
  const bud=point(0,-.04),tip=point(1,i<6?-.36+.15*(i%3):.51);
  const ridge=point(.53,i<6?.35:.64);
  for(const s of [-1,1]){
   const rim=point(.54,i<6?.24:.48,.23*s);
   const n=[-.38*s*v,.9,.38*s*u];
   const light=rgb(s<0?0x2d805c:0x5e9b56);
   m.tri(bud,ridge,rim,n,light,finish.leaf);m.tri(ridge,tip,rim,n,light,finish.leaf);
  }
 }
}
function ring(m,x,z){
 if(!m.quad)return;
 const q=(i,r,y)=>[x+r*Math.cos(i*Math.PI/8),y,z+r*Math.sin(i*Math.PI/8)];
 for(let i=0;i<16;i++){
  const a=(i+.5)*Math.PI/8,u=Math.cos(a),v=Math.sin(a);
  const c=rgb(i%4<2?0xff6537:ivory),side=rgb(i%4<2?0xd04929:0xe7ddc8);
  m.quad(q(i,.55,.05),q(i,.55,.15),q(i+1,.55,.15),q(i+1,.55,.05),[u,0,v],side);
  m.quad(q(i,.55,.15),q(i,.45,.245),q(i+1,.45,.245),q(i+1,.55,.15),[u*.5,.86,v*.5],c);
  m.quad(q(i,.45,.245),q(i,.32,.17),q(i+1,.32,.17),q(i+1,.45,.245),[-u*.5,.86,-v*.5],c);
  m.quad(q(i,.32,.17),q(i,.32,.05),q(i+1,.32,.05),q(i+1,.32,.17),[-u,0,-v],side);
 }
}
function pool(m,x){
 // Gradual deepening from the shallow, tiled steps to the centre of the lane.
 for(let k=0;k<10;k++){
  const dz=length/10,z=north+(k+.5)*dz;
  panel(m,x,.05,z,6,dz,0x129fc9,1);
  for(const s of [-1,1]){
   panel(m,x+s*2.25,.053,z,1.5,dz,0x13b2d0,1);
   panel(m,x+s*2.67,.056,z,.66,dz,0x30c7d3,1);
  }
 }
 for(const s of [-1,1]){
  m.box(x+s*(width/2+.17),.085,mid,.34,.09,length,ivory);
  m.box(x,.085,mid+s*(length/2+.17),width+.68,.09,.34,ivory);
  panel(m,x+s*2.94,.06,mid,.12,length,0x167b9c,1);
  for(let n=1;n<20;n++)panel(m,x+s*3.17,.134,north+n*length/20,.34,.018,0xbebba9);
  for(let n=-2;n<=2;n++)panel(m,x+n*1.12,.134,mid+s*(length/2+.17),.018,.34,0xbebba9);
 }
 for(let i=0;i<4;i++){
  panel(m,x,.063,south-.21-i*.42,width,.42,[0x9debdc,0x7cdedb,0x5cd7d6,0x40cacd][i],1);
  panel(m,x,.066,south-.39-i*.42,width,.036,0xc4fce5,1);
 }
 for(const z of [south-4,south-3.3]){
  for(const dx of [-.2,.43])m.box(x-3+dx,.42,z,.069,.72,.069,steel,6);
  m.box(x-2.885,.78,z,.707,.075,.081,steel,6);
  m.box(x-2.885,.819,z,.64,.012,.064,porcelain,1);
  m.box(x-3.2,.16,z,.16,.075,.16,dark);
 }
 ring(m,x+1.34,south-3.05);
}
export function addGarden(m){
 const l=left(), r=l+width,x=l+width/2,edge=22*T, end=(H-1)*T;
 const west=18*T;
 // Limestone on three sides; warmer timber on the sunbathing deck.
 panel(m,(west+edge)/2,.07,(north+11)/2,edge-west,north-11,0xece3cc,2);
 panel(m,(west+edge)/2,.07,(end+south)/2,edge-west,end-south,0xece3cc,2);
 panel(m,(west+l)/2,.07,mid,l-west,length,0xece3cc,2);
 panel(m,r+.18,.07,mid,.36,length,0xece3cc);
 panel(m,(r+.36+edge)/2,.074,mid,edge-r-.36,length+.72,0xddb684,3);
 pool(m,x);
 // Clipped hedging along the perimeter; keep the main walk to the west clear.
 m.box(edge-.18,.34,mid,.36,.54,26,0xe2d4bd);
 for(let i=0;i<10;i++){
  const z=mid+(i-4.5)*2.6;
  m.box(edge-.2,.88,z,.4,.74+(i%3)*.08,2.605,[0x498759,0x5b9863,0x397e58][i%3],finish.leaf);
 }
 for(const z of parasolZ){
  umbrella(m,r+1.73,z,turquoise);
 }
 for(const [u,v,h] of [[l-.64,north-.74,2.78],[r+1.71,north-.69,3.03],[edge-.93,22.3,2.94],[edge-.93,34.8,2.57],[l-.68,south+.66,2.85]])planter(m,u,v,h);
}
export function addGardenMotion(m,t=0){
 for(let i=0;i<58;i++){
  const a=t*1.3+i*3.64,w=.051+.179*(.5+.5*Math.sin(a));
  const x=left()+.46+((i*41)%97)/96*5.08+.112*Math.sin(a*.71),z=north+.38+((i*23)%59)/58*(length-.76)+.15*Math.cos(a);
  panel(m,x,.071,z,w,.013+i%3*.009,i%4?0x95e7e9:0xddfffa,1);
 }
}
