import {northGlazing,addRearCourt} from './rear-court.mjs';
import {addWestHouse} from './west-house.mjs';
import {fronds} from './fronds.mjs';
import {finish} from './estate-atlas.mjs';
import {closetAxes} from './closet-view.mjs';
import {drawScenery} from './scenery-art.mjs';
import {wingGates,gardenBeds,suiteBed,penthouseLoot} from './penthouse.mjs';
import {northWalls,northArches,northPiers,courtMouths,westMouth} from './villa-plan.mjs';
import {eastClub} from './east-club.mjs';
// Villa Garu / interior. Dimensions are in metres. All visible architecture
// is procedural geometry; no external assets or billboard façades.
import {galleryY,galleryPots,spiral as libraryWell,spiralPoint,stairRoute} from './balcony.mjs';
const pi=Math.PI, tau=2*pi, sin=Math.sin, cos=Math.cos, C=28.875;
const up=[0,1,0], down=[0,-1,0], signs=[-1,1];
const porcelain=0xfffbf3, stone=0xeee9dd, shell=0xf9f6ed, cream=0xe9dfca,
 ash=0xd3c6b5, pewter=0x988674, ink=0x233438, dark=0x192c32, coal=0x202831,
 mahogany=0x704435, oak=0xb1835b, brass=0xc99a58, gilt=0xe7be76,
 teal=0x265965, ocean=0x42878d, clay=0xc86f4f, goldLight=0xffdf94, glow=0xfff0c7;
const rgb=n=>typeof n==='number'?[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255,1]:n;
const unit=(x,y,z)=>{const d=Math.hypot(x,y,z)||1;return [x/d,y/d,z/d];};
const spiral=(x,z,r,a,rz=r)=>[x+cos(a)*r,z+sin(a)*rz];
function geometry(m){
 const b=(...args)=>m.box(...args), rod=(...args)=>m.rod(...args);
 const quad=(a,b,c,d,n,col,M=0)=>m.quad(a,b,c,d,n,rgb(col),M);
 const tri=(a,b,c,n,col,M=0)=>m.tri(a,b,c,n,rgb(col),M);
 const slab=(x0,x1,z0,z1,y,col,M=0,n=up)=>quad([x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0],n,col,M);
 const rect=(x,y,z,w,d,c,M,n=up)=>slab(x-w/2,x+w/2,z-d/2,z+d/2,y,c,M,n);
 // World-facing plane; u follows the length of the wall, d is towards the room.
 function plane(axis,k,s){
  const side=axis==='x', n=side?[s,0,0]:[0,0,s];
  const p=(u,v,d=0)=>side?[k+s*d,v,u]:[u,v,k+s*d];
  const box=(u,v,d,w,h,t,c,M)=>b(...p(u,v,d),side?t:w,h,side?w:t,c,M);
  const face=(u0,v0,u1,v1,d,c,M)=>quad(p(u0,v0,d),p(u1,v0,d),p(u1,v1,d),p(u0,v1,d),n,c,M);
  const panel=(u,y,d,w,h,c,M)=>face(u-w/2,y-h/2,u+w/2,y+h/2,d,c,M);
  const wedge=(a,b,c,d,col,M)=>tri(p(...a,d),p(...b,d),p(...c,d),n,col,M);
  function ellipse(u,v,w,h,d,color,M=0,count=18){
   for(let i=0;i<count;i++){
    const A=tau*i/count,B=A+tau/count;
    wedge([u,v],[u+w*cos(A),v+h*sin(A)],[u+w*cos(B),v+h*sin(B)],d,color,M);
   }
  }
  return {n,p,box,face,panel,wedge,ellipse};
 }
 // Low vertex-count rail extrusion, connecting two sloped 3-D sections.
 function edge(a,b,h,dir,col,M=0){
  const dx=b[0]-a[0],dz=b[2]-a[2];
  quad(a,b,[b[0],b[1]+h,b[2]],[a[0],a[1]+h,a[2]],unit(dz*dir,0,-dx*dir),col,M);
 }
 const ringPts=(x,z,r,N,rz=r,phase=0)=>Array.from({length:N},(_,i)=>spiral(x,z,r,i*tau/N+phase,rz));
 // A closed planar shape in counterclockwise (x,z) order; optionally raked top.
 function form(points,y0,y1,col,M=0,cap=col,base=false,underside=down){
  const top=underside===down?up:underside.map(v=>-v);
  const to3=(p,y)=>[p[0],typeof y==='number'?y:y(...p),p[1]];
  const A=points.map(p=>to3(p,y0)),B=points.map(p=>to3(p,y1));
  for(let i=0;i<A.length;i++){
   const a=A[i],b=A[(i+1)%A.length],c=B[(i+1)%A.length],d=B[i];
   quad(a,b,c,d,unit(b[2]-a[2],0,a[0]-b[0]),col,M);
   if(i>0&&i<A.length-1){
    if(cap!==null)tri(B[0],d,c,top,cap,M);
    if(base)tri(A[0],b,a,underside,col,M);
   }
  }
 }
 function round(x,y,z,r,h,col,M=0,N=12,rz=r,cap=col,base=false){
  form(ringPts(x,z,r,N,rz),y,y+h,col,M,cap,base);
 }
 function disc(x,y,z,r,c,M=0,N=20,rz=r,n=up){
  const p=ringPts(x,z,r,N,rz);for(let i=1;i<N-1;i++)tri([p[0][0],y,p[0][1]],[p[i][0],y,p[i][1]],[p[i+1][0],y,p[i+1][1]],n,c,M);
 }
 function annulus(x,y,z,r,w,c,M=0,N=32,n=up){
  for(let i=0;i<N;i++){
   const a=i*tau/N,d=(i+1)*tau/N,f=(R,t)=>[x+R*cos(t),y,z+R*sin(t)];
   quad(f(r,a),f(r,d),f(r-w,d),f(r-w,a),n,c,M);
  }
 }
 return {b,rod,tri,quad,slab,rect,plane,edge,form,round,disc,annulus,ringPts};
}

function floorAndCeiling(g){
 const {slab,rect,b,disc,annulus,tri}=g;
 // Slabs are split at the actual expansion joints so the fallback renderer
 // does not cull the far end of the long wings.
 for(const [x0,x1] of [[11,22],[22,35.75],[35.75,46.75]]){
  const mid=(x0+x1)/2,main=x0===22;
  for(const [z0,z1] of [[8.25,16.5],[16.5,24.75],[24.75,30.25]]){
   const library=main&&z0===8.25,lounge=!main&&z0!==8.25;
   slab(x0,x1,z0,z1,0,library?0xc29469:lounge?0xeadcca:porcelain,library||lounge?3:5);
   slab(x0,x1,z0,z1,main?6.86:3.24,porcelain,0,down);
   if(!main||library){
    for(const x of [x0+.63,x1-.63])rect(x,.006,(z0+z1)/2,.046,z1-z0,brass,6);
   }
  }
  if(!main){
   for(const [a,d] of [[8.25,13.75],[16.5,30.25]]){
    const z=(a+d)/2,h=d-a;
    for(const k of signs){
     b(mid+k*5.13,3.15,z,.74,.17,h,stone);
     b(mid+k*4.75,3.19,z,.06,.06,h-.8,glow,1);
     b(mid,3.14,z+k*(h/2-.4),9.5,.18,.8,stone);
     rect(mid,3.19,z+k*(h/2-.83),9.46,.075,goldLight,1,down);
    }
    for(let j=a+1.1;j<d-1;j+=2.6)for(const side of signs){
     const x=mid+side*3.9;
     disc(x,3.227,j,.124,ink,6,8,.124,down);
     disc(x,3.220,j,.085,glow,1,8,.085,down);
    }
   }
  }
 }
 for(const s of signs){
  const x=C+s*6.55;
  b(x,6.63,19.25,.65,.45,22,shell);
  b(x-s*.341,6.53,19.25,.05,.118,22,glow,1);
  b(C,6.63,19.25+s*10.62,12.45,.45,.76,shell);
  b(C,6.57,19.25+s*10.21,12.45,.11,.064,glow,1);
 }
 // Skylight lantern, sunken ceiling and two-piece brass reveal.
 const Z=21.24;
 disc(C,6.84,Z,4.46,0xd0c7b9,0,48,4.46,down);
 disc(C,6.827,Z,4.15,0xe3f1ef,1,48,4.15,down);
 annulus(C,6.803,Z,4.25,.062,gilt,6,48,down);
 annulus(C,6.781,Z,3.83,.076,porcelain,1,48,down);
 for(let i=0;i<16;i++){
  const a=i*tau/16;
  g.rod([C+cos(a)*2.08,6.789,Z+sin(a)*2.08],[C+cos(a)*4.15,6.789,Z+sin(a)*4.15],.017,0xc4bdad,6);
 }
 annulus(C,6.774,Z,2.1,.056,pewter,6,32,down);
 // A stone compass / brass mosaic set flush into the entrance floor.
 const z=23.73;
 for(const s of signs){
  rect(C+s*2.21,.006,23.375,.075,13.75,teal,5);
  rect(C+s*2.31,.007,23.375,.035,13.75,brass,6);
 }
 disc(C,.010,z,2.56,0xf7f3e8,5,48);
 annulus(C,.013,z,2.56,.13,dark,5,48);
 annulus(C,.014,z,2.46,.063,gilt,6,48);
 annulus(C,.016,z,2.22,.04,brass,6,48);
 annulus(C,.017,z,1.9,.045,teal,5,48);
 for(let i=0;i<16;i++){
  const a=i*tau/16,p=(r,t)=>[C+sin(t)*r,.019,z+cos(t)*r];
  for(const d of signs)tri(p(.17,a),p(.83,a+d*pi/16),p(i%2?1.45:2.10,a),up,d===1?brass:teal,i%2?5:6);
 }
 // Mother-of-pearl chapter ring. Small ticks alternate with the
 // compass points; the four cardinal inlays lead into the passages.
 for(let i=0;i<32;i++){
  const a=(i+.5)*pi/16,q=(r,t)=>[C+sin(t)*r,.021,z+cos(t)*r];
  g.quad(q(1.975,a),q(2.08,a-.036),q(2.158,a),q(2.08,a+.036),up,teal,5);
  if(!(i%2))g.quad(q(2.24,a-.102),q(2.386,a-.127),q(2.386,a+.127),q(2.24,a+.102),up,ink,5);
 }
 disc(C,.022,z,.39,dark,5,20);
 annulus(C,.025,z,.37,.088,gilt,6,20);
}

function windows(g){
 const {plane}=g;
 function curtain(f,u,low,high,j,c=0xeee2ca){
  const {p}=f;
  const pleat=t=>[p(u+t*j,high,.18+.067*cos(t*44.88)),p(u+t*j*.82,low,.16+.097*cos(t*44.88))];
  for(let i=0;i<8;i++){
   const [a,b]=pleat(i*.07),[c0,d]=pleat((i+1)*.07);
   g.quad(a,b,d,c0,f.n,i%2?c:0xc2b5a4,7);
  }
 }
 function wall(axis,k,s,a,d,h,lo,hi,spans){
  const f=plane(axis,k,s),{face,panel,box}=f;
  face(a,0,d,lo,.001,stone,5);face(a,hi,d,h,.001,shell);
  let t=a;
  for(const [l,r] of spans){
   if(t<l)face(t,lo,l,hi,.001,shell);
   face(l-.066,lo-.047,r+.066,lo+.041,.017,ink,6);
   box((l+r)/2,lo-.04,.05,r-l+.18,.1,.185,stone,5);
   face(l-.06,hi-.025,r+.06,hi+.053,.018,ink,6);
   for(const j of signs){
    const u=j===1?l:r;
    panel(u,(lo+hi)/2,.018,.093,hi-lo,ink,6);
    if(r-l>3.55&&axis==='x')curtain(f,u,.11,Math.min(h-.19,hi+.20),j);
   }
   t=r;
  }
  if(t<d)face(t,lo,d,hi,.001,shell);
  face(a,.009,d,.108,.016,ash,5);
 }
 wall('x',11,1,8.25,30.25,3.25,.65,2.84,[[10,14.1],[17.4,22.2]]);
 wall('x',46.75,-1,8.25,30.25,3.25,.30,3.03,[[9.05,14.3],[16.85,21.5],[23.9,29.6]]);
 wall('z',30.25,-1,11,46.75,3.25,.35,2.9,[[11.65,16.55],[19.3,21.1],[25,27.8],[29.95,32.75],[36.1,38.7],[41.1,46.05]]);
 // Double height side clerestories actually look out over the wing roofs.
 for(const side of signs){
  const x=C+side*6.875, f=plane('x',x,-side);
  f.box(19.25,6.36,-.045,22,.46,.19,shell);
  // Leave full-height clear spans on both ends of the upstairs circuit.
  for(const [a,b,n] of [[8.25,12.65,2],[15.92,26.85,5],[29.05,30.25,1]]){
   f.box((a+b)/2,3.53,-.045,b-a,.58,.19,stone,5);
   f.box((a+b)/2,3.86,.01,b-a,.12,.26,cream,5);
   for(let i=0;i<=n;i++){
    const z=a+i*(b-a)/n;
    f.box(z,5.01,0,.085,2.38,.18,ink,6);
    if(i<n)f.face(z,3.91,z+(b-a)/n,6.14,-.045,[.54,.83,.9,.28],4);
   }
  }
  for(const [a,b] of wingGates){
   for(const j of [a,b])f.box(j,4.82,0,.106,2.60,.31,oak,3);
   f.box((a+b)/2,6.07,0,b-a,.138,.34,brass,6);
   f.box((a+b)/2,5.99,0,b-a-.20,.026,.09,glow,1);
   f.box((a+b)/2,3.52,0,b-a,.026,.33,gilt,6);
  }
  for(const z of [11.8,16.34,24.87,29.94]){
   f.box(z,4.95,.17,.35,3.4,.35,stone,5);
   f.box(z,4.99,.366,.057,2.97,.05,brass,6);
  }
 }
 // Upper walls: walnut brise-soleil to the south, gallery canvas to the north.
 for(const side of signs){
  const f=plane('z',side===1?8.25:30.25,side);
  f.face(22,3.22,35.75,6.86,.007,stone,5);
  if(side===-1){
   f.panel(C,4.91,.03,12.45,2.82,ink);
   for(let i=-4;i<=4;i++){
    f.panel(C+i*1.37,4.91,.045,1.29,2.67,i%2?0xa6d4e2:0x90c0cf,4);
    f.box(C+i*1.37-.69,4.91,.084,.088,2.75,.135,oak,3);
   }
   for(const s of signs)curtain(f,C+6.1*s,3.40,6.38,-s);
  }
 }
}

// A continuous ribbon of north-facing glass, with side rooms between the
// load-bearing piers. Layered sheets for panels, not dozens of box backs.
function promenade(g){
 const {plane,rect,slab}=g;
 const glass=plane('z',0,1),north=plane('z',5.50,-1);
 const shades=[0x46685f,0x2b5563,0x863f36];
 for(const [l,r] of [[11,22],[22,35.75],[35.75,46.75]]){
  slab(l,r,0,8.25,0,0xf3ecdd,5);
  slab(l,r,0,8.25,3.222,shell,0,down);
  rect((l+r)/2,.009,1.616,r-l,1.642,0x204351,finish.crewel);
  for(const s of signs)rect((l+r)/2,.014,1.616+s*.708,r-l,.037,gilt,6);
  for(const z of [.32,2.54])rect((l+r)/2,3.205,z,r-l,.084,glow,1,down);
 }
 northGlazing(g);
 glass.face(11,2.83,46.75,3.244,.003,oak,3);
 glass.box(C,2.853,.046,35.75,.11,.12,ink,6);
 for(let i=0;i<13;i++){
  const l=11+i*2.75,r=l+2.75;
  if(i+4===westMouth||courtMouths.includes(i+4))continue;
  glass.face(l,.499,r,2.86,0,[.50,.78,.89,.26],4);
  glass.box(l,1.684,.01,.061,2.356,.111,ink,6);
  glass.panel(l+1.375,1.667,.025,.044,2.36,mahogany,6);
  glass.face(l,2.35,r,2.397,.029,brass,6);
  glass.wedge([l+.045,2.312],[l+.045,1.377],[l+.574,2.312],.011,[.87,.96,1,.23],4);
  // Narrow roof battens and brass expansion joints follow the bays.
  rect(l+.028,3.198,1.387,.055,2.72,oak,3,down);
  rect(l+.012,.006,3.954,.022,2.914,brass,6);
 }
 for(const [i,[l,r]] of northArches.entries()){
  const x=(l+r)/2;
  rect(x,.010,5.356,1.79,5.767,shades[i],finish.crewel);
  rect(x,3.192,4.047,2.26,1.64,mahogany,3,down);
  rect(x,3.184,4.047,2.12,1.5,glow,1,down);
  for(const k of signs){
   rect(x+k*.79,.016,5.356,.037,5.76,gilt,6);
   north.panel(x+k*1.632,1.58,.019,.2,2.67,ink,6);
   north.panel(x+k*1.632,1.61,.032,.101,1.71,glow,1);
  }
 }
 for(const [i,[l,r]] of northPiers.entries()){
  const x=(l+r)/2,f=plane('z',2.75,-1);
  f.panel(x,1.666,.015,r-l,3.013,mahogany,3);
  for(let j=-6;j<=6;j++)f.panel(x+j*.208,1.625,.025,.036,2.91,oak,3);
  painting(g,f,x,1.654,1.958,1.245,i?3:1);
 }
 for(const [l,r] of northWalls){
  const width=r-l;
  for(const f of [north,plane('z',8.25,1)]){
   f.panel((l+r)/2,.569,.020,width-.21,.738,0xd5c2a9,5);
   f.panel((l+r)/2,.937,.023,width-.21,.043,brass,6);
  }
 }
 for(const [x,s] of [[11,1]]){
  const end=plane('x',x,s);
  end.face(0,0,5.5,3.24,.003,oak,3);
  end.panel(1.522,1.589,.012,2.358,2.918,teal,7);
  end.ellipse(1.522,1.601,.861,.861,.019,brass,6,18);
  end.ellipse(1.522,1.601,.78,.78,.025,0x527d80,4,18);
  end.box(1.522,.324,.056,2.42,.041,.062,glow,1);
 }
}

function arcades(g){
 const {b,quad,plane,rect}=g;
 const masonry=(x0,x1,z0,z1,h=3.25)=>{
  b((x0+x1)/2,h/2,(z0+z1)/2,x1-x0,h,z1-z0,porcelain);
  b((x0+x1)/2,.075,(z0+z1)/2,x1-x0+.03,.15,z1-z0+.03,ash,5);
  b((x0+x1)/2,.17,(z0+z1)/2,x1-x0+.039,.025,z1-z0+.039,brass,6);
 };
 for(const [x0,x1] of [[11,13.75],[19.25,27.5],[30.25,35.75],[41.25,46.75]])masonry(x0,x1,13.75,16.5);
 for(const [a,b] of northWalls)masonry(a,b,5.5,8.25);
 for(const [a,b] of northPiers)masonry(a,b,2.75,5.5);
 for(const x of [22,33]){masonry(x,x+2.75,8.25,11);masonry(x,x+2.75,27.5,30.25);}
 // Extruded barrel-vaults. Side panels have a curved intrados, not a
 // rectangular doorway texture; jambs line up with the navigation openings.
 function portal(axis,L,R,A,D){
  const start=plane(axis,A,-1),end=plane(axis,D,1);
  const width=R-L,mid=(L+R)/2,w=width/2,h=width>3?.73:.84,y=2.17;
  const N=14, arc=(i,r=0)=>[mid-(w+r)*cos(i*pi/N),y+(h+r)*sin(i*pi/N)];
  for(let i=0;i<N;i++){
   const a=arc(i),d=arc(i+1),outerA=arc(i,.105),outerD=arc(i+1,.105);
   for(const f of [start,end]){
    quad(f.p(...a),f.p(...d),f.p(d[0],3.25),f.p(a[0],3.25),f.n,stone,5);
    quad(f.p(...a,.026),f.p(...d,.026),f.p(...outerD,.026),f.p(...outerA,.026),f.n,oak,3);
    quad(f.p(...a,.03),f.p(...d,.03),f.p(...arc(i+1,.029),.03),f.p(...arc(i,.029),.03),f.n,brass,6);
   }
   const t=(i+.5)*pi/N;
   const n=axis==='z'?unit(h*cos(t),-w*sin(t),0):unit(0,-w*sin(t),h*cos(t));
   quad(start.p(...a),end.p(...a),end.p(...d),start.p(...d),n,cream,5);
  }
  for(const f of [start,end])for(const u of [L-.055,R+.055]){
   f.box(u,1.103,.03,.115,2.18,.12,oak,3);
   f.panel(u,1.104,.097,.039,2.157,brass,6);
  }
  const pt=start.p(mid,y+h-.01,-(D-A)/2);
  rect(...pt,axis==='z'?width*.41:.065,axis==='x'?width*.41:.065,glow,1,down);
 }
 for(const [l,r] of [[13.75,19.25],[27.5,30.25],[35.75,41.25]])portal('z',l,r,13.75,16.5);
 for(const [l,r] of northArches)portal('z',l,r,5.5,8.25);
 for(const x of [22,33])portal('x',11,13.75,x,x+2.75);
 for(const side of signs){
  // Entrance block is a fluted onyx pilaster, not an exposed tile wall.
  const x=C+side*5.5, f=plane('z',27.5,-1);
  f.panel(x,1.66,.023,2.75,3.18,mahogany,3);
  for(let i=-7;i<=7;i++)f.box(x+.172*i,1.67,.079,.082,3.16,.13,oak,3);
  f.box(x,1.71,.165,.21,1.67,.10,ink,6);
  f.panel(x,1.71,.228,.119,1.52,goldLight,1);
  // Wing-level structural posts support the upper ribbon windows.
  for(const z of [24.67,27.65]){
   const u=C+side*6.822;
   b(u,1.63,z,.29,3.26,.33,shell,5);
   b(u,3.09,z,.43,.24,.47,cream);
   b(u,2.95,z,.389,.053,.40,brass,6);
  }
  const u=C+side*6.91;
  b(u,3.16,22,.32,.21,11,cream,5);
  b(u-side*.17,3.068,22,.045,.06,11,brass,6);
 }
 // Transparent landing reveals the lounge below. The cross-hall at z=17.875
 // remains entirely open so both the player and the patrol can pass beneath.
 // Split the actual structural slab and its parquet, not just the top texture.
 const {x:sx,z:sz,well:r}=libraryWell;
 for(const [x0,x1,z0,z1] of [[22,sx-r,8.25,16.50],[sx+r,35.75,8.25,16.50],
   [sx-r,sx+r,8.25,sz-r],[sx-r,sx+r,sz+r,16.50]]){
  b((x0+x1)*.5,3.375,(z0+z1)*.5,x1-x0,.29,z1-z0,stone,5);
  g.slab(x0,x1,z0,z1,3.526,0xdab691,3);
 }
 for(const x of [22.36,35.39])rect(x,3.531,12.375,.045,8.25,brass,6);
 b(C,3.14,13.45,11,.14,.60,mahogany,3);
 b(C,3.06,13.50,10.8,.034,.052,goldLight,1);
}

function flights(g){
 const {quad,edge,b,rod}=g;
 const lift=(a,h)=>[a[0],a[1]+h,a[2]], glass=[.49,.82,.88,.22];
 // Segmented twin stringers and continuous glass, with a tread every 16 cm.
 // The helper intentionally uses the same curve as the playable camera.
 for(const side of signs){
  const N=22;
  function at(i,k=0,h=0){
   const t=i/N,r=stairRoute(side===-1?0:1,(.7+t*8.25)/10.10);
   const w=.90+.141*Math.pow(cos(t*pi),8);
   return [r.x+k*w,r.y+h,r.z];
  }
  for(let i=0;i<N;i++){
   const a=at(i,-1),d=at(i,1),c=at(i+1,1),f=at(i+1,-1);
   const u=lift(a,.16),v=lift(d,.16);
   quad(u,v,c,f,up,i%2?stone:porcelain,5);
   quad(a,d,v,u,[0,0,1],0xb9997a,3);
   edge([a[0],a[1]+.105,a[2]+.004],[d[0],d[1]+.105,d[2]+.004],.049,-1,mahogany,3);
   edge([a[0],a[1]+.116,a[2]+.009],[d[0],d[1]+.116,d[2]+.009],.018,-1,glow,1);
   quad(lift(a,-.20),lift(d,-.20),lift(c,-.20),lift(f,-.20),unit(0,-1,-.427),cream,5);
   for(const k of signs){
    const start=at(i,k),end=at(i+1,k),out=-k;
    const outset=(p,h,dx)=>[p[0]+k*dx,p[1]+h,p[2]];
    // Connect the stringer to floor level only under the lower run. The
    // upper third strictly clears the transverse arcade behind the stairs.
    const floorZ=19.25;
    if(start[2]>floorZ){
     const to=at(Math.min(i+1,N*2/3),k);
     quad([start[0],.007,start[2]],[to[0],.007,to[2]],to,start,unit(k,0,k*(to[0]-start[0])/.375),0xd4c6b1,5);
    }
    edge(outset(start,-.201,.009),outset(end,-.201,.009),.375,out,porcelain,5);
    edge(outset(start,.018,.014),outset(end,.018,.014),.045,out,brass,6);
    edge(lift(start,.165),lift(end,.165),.83,out,glass,4);
    if(i%3===0||i===N-1)rod(lift(start,.13),lift(start,1.04),.033,brass,6);
    // A broad angled top strip and matching edge, including inside faces.
    const R=(p,x)=>[p[0]+x,p[1]+1.048,p[2]];
    quad(R(start,-.056),R(start,.056),R(end,.056),R(end,-.056),unit(0,1,-.427),gilt,6);
    for(const v of signs)edge(lift(R(start,.056*v),-.074),lift(R(end,.056*v),-.074),.074,-v,mahogany,3);
   }
  }
  for(const k of signs){
   const a=at(0,k),t=at(N,k);
   b(a[0],.54,a[2],.125,1.08,.125,brass,6);
   b(a[0],1.08,a[2],.149,.067,.149,glow,1);
   b(t[0],4.04,t[2],.064,1.05,.064,brass,6);
  }
  // Rear wall below the high step, behind the cross-hall.
  const u=at(N*2/3,-1),v=at(N*2/3,1);
  b((u[0]+v[0])/2,1.087,19.275,v[0]-u[0],2.175,.05,stone,5);
 }
 // Cantilevered bow-front balcony in three layers: stone, bronze, glass.
 const W=3.538;
 function curve(i,y,shift=0){const f=(i-9)/9;return [C+W*f,y,16.5+.87*(1-f*f)+shift];}
 for(let i=0;i<18;i++){
  const a=curve(i,3.52),d=curve(i+1,3.52);
  const aa=[a[0],3.52,16.5],dd=[d[0],3.52,16.5];
  quad(a,d,dd,aa,up,stone,5);
  quad(lift(a,-.29),lift(d,-.29),lift(dd,-.29),lift(aa,-.29),down,porcelain,5);
  edge(lift(a,-.29),lift(d,-.29),.29,-1,stone,5);
  edge(curve(i,3.27,.011),curve(i+1,3.27,.011),.052,-1,brass,6);
  edge(curve(i,3.43,.012),curve(i+1,3.43,.012),.035,-1,glow,1);
  edge(a,d,.972,-1,glass,4);
  if(i%3===0)rod(a,lift(a,1.02),.026,brass,6);
  rod(lift(a,1.012),lift(d,1.012),.047,brass,6);
 }
 for(const side of signs){
  const x=C+side*5.521;
  b(x+side*.74,4.01,16.48,1.275,.99,.042,glass,4);
  b(x+side*.74,4.54,16.48,1.275,.067,.072,brass,6);
 }
}

// A compact, single-turn library stair. The opening is cut into the same
// slab seen from below. Each tread has a visible underside and a brass nose.
function libraryFlight(g){
 const {x,z,well:r,radius:R,steps:N}=libraryWell;
 const {quad,round,rod,b,plane,rect,tri}=g,Y=galleryY;
 const p=(i,radius,h=0)=>{const q=spiralPoint(i/N,radius);return [q.x,q.y+h,q.z];};
 const height=Y/N,glass=[.43,.74,.78,.25];
 round(x,.02,z,.107,Y+1.04,teal,6,12);
 round(x,.01,z,.22,.135,brass,6,12);
 round(x,Y+1.02,z,.135,.075,gilt,6);
 round(x,Y+1.095,z,.105,.10,glow,1);
 for(let i=0;i<N;i++){
  const a=p(i,.098,height),d=p(i,R,height),e=p(i+1,R),f=p(i+1,.098);
  const h=-.067,below=q=>[q[0],q[1]+h,q[2]];
  const nx=(d[0]-x)/R,nz=(d[2]-z)/R;
  quad(a,d,e,f,up,i%2?cream:porcelain,5);
  quad(below(a),below(d),below(e),below(f),down,oak,3);
  quad(below(a),below(d),d,a,[nz,0,-nx],brass,6);
  quad(below(d),below(e),e,d,[nx,0,nz],teal,6);
  const lo=p(i,R,.98),hi=p(i+1,R,.98);
  rod(lo,hi,.038,gilt,6);
  if(i%2===0)rod(d,lo,.022,brass,6);
 }
 // The top tread exits tangentially onto the bridge west of the newel.
 const lx=x-r,rx=x+r,n=z-r,s=z+r;
 b(x-r/2,Y-.051,z+.54,r,.102,r-.09,stone,5);
 rect(x-r/2,Y+.009,z+.54,r,r-.09,0xdab691,3);
 const rail=(u,v,a,c)=>{
  const point=(x,z,h)=>[x,Y+h,z];
  const p0=point(u,v,.043),p1=point(a,c,.043),q0=point(u,v,1),q1=point(a,c,1);
  quad(p0,p1,q1,q0,unit(c-v,0,u-a),glass,4);
  rod(p0,q0,.028,brass,6);rod(p1,q1,.028,brass,6);
  rod(q0,q1,.043,gilt,6);rod(p0,p1,.024,teal,6);
 };
 rail(lx,z+.09,lx,n);rail(lx,n,rx,n);rail(rx,n,rx,s);
 rail(rx,s,lx,s);rail(lx,z+.09,x,z+.09);
 // Lit directional plaques read "1F ↓" on the landing and "2F ↑" below.
 function plaque(f,u,y,upstairs){
  f.box(u,y,0,.76,.47,.068,brass,6);
  f.panel(u,y,.038,.712,.422,teal,7);
  const line=(dx,dy,w,h)=>f.panel(u+dx,y+dy,.046,w,h,glow,1);
  const k=upstairs?-1:1;
  line(.208,0,.032,.221);
  f.wedge([u+.107,y+k*.057],[u+.309,y+k*.057],[u+.208,y+k*.16],.046,glow,1);
  line(-.071,0,.029,.26);line(-.014,.117,.122,.026);line(-.023,.012,.097,.025);
  if(upstairs){line(-.219,0,.031,.26);line(-.245,.116,.076,.028);}
  else{
   for(const d of [-.118,0,.118])line(-.215,d,.144,.027);
   line(-.158,.06,.028,.12);line(-.274,-.06,.028,.12);
  }
 }
 plaque(plane('x',lx,-1),z-.39,Y+.762,true);
 plaque(plane('z',s,1),x-.32,1.09,false);
 // Brass and teal linework distinguishes the two new library bays from
 // the existing desk, while keeping every new walking lane unobstructed.
 for(const side of signs){
  const u=C+side*5.38;
  rect(u,Y+.016,13.97,1.85,3.53,teal,7);
  rect(u,Y+.019,13.97,1.68,3.34,gilt,6);
  rect(u,Y+.022,13.97,1.61,3.27,ocean,finish.crewel);
  for(const j of [-1,1])tri([u,Y+.026,13.97+j*.78],[u-.26,Y+.026,13.97],[u+.26,Y+.026,13.97],up,j===1?gilt:cream,6);
 }
}

function chandelier(g){
 const {round,rod,edge,annulus,quad}=g;
 const Z=21.24;
 round(C,6.70,Z,.38,.15,brass,6,16,.38,null,true);
 // Triple orbital chandelier. Each suspended ellipse has a brass rim and a
 // lit underside. Heights and rakes differ, so the silhouette reads in FPS.
 const orbits=[[1.84,5.39,.28,0],[1.44,4.89,.31,2.07],[.93,4.33,.17,4]];
 for(const [r,y,h,k] of orbits){
  const N=32;
  const p=(i,off=0,dy=0)=>[C+cos(i*tau/N)*(r+off),y+h*sin(i*tau/N+k)+dy,Z+sin(i*tau/N)*(r+off)];
  for(let i=0;i<N;i++){
   const a=p(i),d=p(i+1),u=p(i,-.097),v=p(i+1,-.097);
   edge(a,d,.069,1,gilt,6); edge(u,v,.069,-1,brass,6);
   quad(a,d,v,u,down,glow,1);
   quad(p(i,0,.069),p(i+1,0,.069),p(i+1,-.097,.069),p(i,-.097,.069),up,gilt,6);
   if(i%8===0)rod(p(i,-.05,.07),[C+.32*cos(i*tau/N),6.77,Z+.32*sin(i*tau/N)],.012,pewter,6);
  }
 }
 for(let j=0;j<11;j++){
  const t=j*2.4,x=C+.59*cos(t),z=Z+.59*sin(t),y=4.74-.098*j;
  rod([C+.15*cos(t),6.74,Z+.15*sin(t)],[x,y,z],.013,brass,6);
  crystal(x,y+.045,z,.121,j%2?.51:.419,j);
 }
 function crystal(x,y,z,w,h,j){
  // Faceted drop, not a sprite; cool refractions alternate with warm tips.
  const pos=i=>[x+w*cos(i*pi*.4),y-h*.36,z+w*sin(i*pi*.4)];
  for(let i=0;i<5;i++){
   const a=i*pi*.4+.314;
   const glass=[0xffd487,0xfff7de,0xe5f3ff,0xffefc4,0xb6ccdc][(j+i)%5];
   g.tri([x,y,z],pos(i),pos(i+1),unit(cos(a),.37,sin(a)),glass,1);
   g.tri([x,y-h,z],pos(i),pos(i+1),unit(cos(a),-.57,sin(a)),i%2?glass:glow,1);
  }
 }
 for(let i=0;i<18;i++){
  const t=i*tau/18,r=1.43;
  crystal(C+r*cos(t),4.91+.31*sin(t+2.07),Z+r*sin(t),.073,i%2?.412:.25,i);
 }
}

function plinths(g,loot){
 const {disc,b,form,rect}=g;
 for(const l of loot){
  const {x}=l,z=l.z+.29;
  const profile=(w,d,r)=>{
   const a=x-w/2,c=x+w/2,f=z-d/2,h=z+d/2;
   return [[a+r,f],[c-r,f],[c,f+r],[c,h-r],[c-r,h],[a+r,h],[a,h-r],[a,f+r]];
  };
  const y=l.upper?galleryY:0;
  disc(x,y+.032,z,.74,0xb6ac9c,0,12,.55);
  form(profile(.97,.77,.12),y+.035,y+.13,ink,6);
  form(profile(.86,.68,.09),y+.13,y+.98,l.zone==='宝物庫'||l.upper?teal:stone,5);
  form(profile(1.00,.82,.12),y+.98,y+1.046,brass,6);
  form(profile(.93,.75,.12),y+1.046,y+1.088,ink,6);
  b(x,y+1.114,z,.752,.056,.553,0x2d525a,7);
  for(const s of signs)g.plane('z',z+s*.34,s).panel(x,y+.84,.01,.39,.076,brass,6);
 }
}

function upperWings(g){
 const {b,plane,rect,slab,round,rod,disc}=g,Y=galleryY,sky=[.48,.78,.85,.19];
 const block=(x,y,z,w,h,d,c,M=0)=>b(x,Y+y,z,w,h,d,c,M);
 // Frosted lower panels, clear upper panes, continuous weather seals.
 function glass(f,a,b,n){
  f.box((a+b)/2,Y+.116,0,b-a,.232,.118,stone,5);
  f.box((a+b)/2,6.07,0,b-a,.125,.158,ink,6);
  for(let j=0;j<=n;j++){
   const z=a+(b-a)*j/n;
   f.box(z,4.86,0,.063,2.46,.083,ink,6);
   if(j===n)break;
   f.face(z,Y+.225,z+(b-a)/n,4.24,0,[.51,.73,.78,.32],4);
   f.face(z,4.24,z+(b-a)/n,6.01,0,sky,4);
  }
  f.box((a+b)/2,4.24,0,b-a,.038,.085,brass,6);
 }
 for(const [left,right,west] of [[11,22,true],[35.75,46.75,false]]){
  for(const side of signs){
   glass(plane('z',side>0?9.85:29.65,side),left,right,6);
   rect((left+right)/2+side*5.14,Y+.014,19.75,.041,19.7,brass,6);
  }
  glass(plane('x',west?left:right,west?1:-1),9.85,29.65,10);
  for(let j=0;j<3;j++){
   const z=9.85+j*6.60;
   slab(left,right,z,z+6.60,Y+.006,west?0xeadfcf:0xca996d,west?5:3);
   slab(left,right,z,z+6.60,6.114,west?[.67,.82,.88,.23]:porcelain,west?4:0,down);
  }
  for(let i=0;i<9;i++){
   const z=10.85+2.2*i;
   if(west){
    // Pergola ribs cast faint diagonal bands across the porcelain.
    g.quad([11,Y+.011,z],[11,Y+.011,z+.18],[22,Y+.011,z-.55],[22,Y+.011,z-.73],up,[.22,.23,.23,.105]);
    block(16.5,2.55,z,11,.074,.11,oak,3);
   }else for(const x of [37.1,45.3]){
    disc(x,6.106,z,.109,brass,6,8,.109,down);
    disc(x,6.099,z,.077,glow,1,8,.077,down);
   }
  }
 }
 // Axial bridge floats above the entrance, with a continuous view into
 // the hall to its north and down through the bronze-edged parapets.
 const [a,d]=wingGates[1],z=(a+d)/2;
 block(C,-.137,z,13.75,.274,d-a,shell,5);
 rect(C,Y+.006,z,13.75,d-a-.08,0x99684b,3);
 rect(C,Y+.013,z,13.75,1.4,teal,finish.crewel);
 for(const s of signs){
  const v=z+s*(d-a)/2;
  rect(C,Y+.019,z+s*.61,13.75,.031,gilt,6);
  block(C,-.071,v,13.75,.044,.067,glow,1);
  block(C,.503,v,13.75,.998,.036,[.59,.86,.92,.25],4);
  block(C,1.015,v,13.75,.063,.089,mahogany,3);
  for(let j=0;j<=8;j++)block(22+j*13.75/8,.48,v,.039,1.05,.053,brass,6);
 }
 // A succession of indoor planters makes two paths through the winter garden.
 for(const [x,v,w,h] of gardenBeds){
  rect(x-.085,Y+.022,v-.089,w+.31,h+.29,[.17,.14,.09,.18]);
  rect(x-.025,Y+.026,v-.031,w+.13,h+.11,[.13,.11,.09,.22]);
  block(x,.263,v,w,.52,h,stone,5);
  block(x,.506,v,w+.055,.055,h+.055,brass,6);
  block(x,.533,v,w-.19,.027,h-.19,0x474c39);
  for(const j of [-1,0,1]){
   const u=x+(w>h?w*.295*j:0),q=v+(w>h?0:h*.30*j),k=j===0?1.09:.68;
   plant(g,u,q,k,Y+.43);
   for(let i=0;i<4;i++){
    const cx=u+cos(i*2.42)*.28,cz=q+sin(i*2.42)*.27;
    rod([u,Y+.871,q],[cx,Y+1.18*k+.40,cz],.014,0x477b43);
    round(cx,Y+1.18*k+.40,cz,.071,.075,i%2?0xed916e:0xffdd8a,1,5);
   }
  }
 }
 // Principal suite: upholstered bed, walnut dividing wall with art on
 // its reverse, twin suspended lanterns and a velvet bench.
 const [x0,v0,w0,h0]=suiteBed;
 rect(x0,Y+.014,v0+.61,5.76,5.48,0x235667,finish.crewel);
 for(const k of signs){
  rect(x0+k*2.68,Y+.023,v0+.61,.033,5.18,0xdaa660,7);
  rect(x0,Y+.023,v0+.61+k*2.56,5.36,.033,0xdaa660,7);
 }
 block(x0,1.18,17.08,4.2,2.36,.29,mahogany,3);
 painting(g,plane('z',16.935,-1),x0,Y+1.35,2.56,1.34,3);
 rect(x0-.058,Y+.025,v0-.065,w0+.2,h0+.28,[.10,.08,.09,.29]);
 block(x0,.22,v0,w0-.19,.36,h0,oak,3);
 block(x0,.485,v0,w0,.31,h0,cream,7);
 block(x0,.669,v0+.45,w0+.038,.122,h0-.78,porcelain,7);
 block(x0,.704,v0+1.095,w0+.10,.134,.60,teal,finish.crewel);
 block(x0,.524,16.47,3.26,.25,.74,teal,7);
 block(x0,.408,16.47,3.18,.056,.70,gilt,6);
 for(let i=-3;i<=3;i++)disc(x0+i*.397,Y+.652,16.47,.021,brass,6,6);
 for(const s of signs){
  block(x0,.775,v0+1.095+s*.227,w0+.092,.012,.019,gilt,7);
  block(x0+s*(w0*.5+.036),.499,v0+.462,.07,.44,h0-.796,porcelain,7);
  block(x0+s*(w0*.5+.057),.514,v0+1.095,.055,.467,.6,teal,7);
 }
 for(let i=-4;i<=4;i++)block(x0+i*.39,1.015,17.287,.375,1.42,.155,0x34626b,7);
 for(const s of signs){
  block(x0+s*.737,.812,17.767,1.234,.318,.724,porcelain,7);
  block(x0+s*.482,.95,17.985,.531,.285,.343,0xb9794a,finish.crewel);
  block(x0+s*1.42,.205,16.47,.112,.393,.54,brass,6);
  const x=x0+s*1.544;
  rod([x,6.112,17.62],[x,Y+1.50,17.62],.017,ink,6);
  round(x,Y+1.33,17.62,.15,.365,glow,1,10,.15,gilt,true);
  round(x,Y+1.29,17.62,.16,.052,brass,6,10);
 }
 // The fireplace screen is a live route detail drawn by entry-routes.
 block(45.12,1.30,24.71,3.26,2.60,.42,stone,5);
 block(44.9,.128,24.36,2.60,.256,.62,ink,5);
 block(44.9,1.645,24.375,2.52,.15,.32,mahogany,3);
 for(const s of signs){
  block(44.9+s*1.016,.901,24.389,.267,1.363,.22,teal,5);
  block(44.9+s*.896,.901,24.269,.035,1.346,.033,gilt,6);
  block(44.9+s*1.18,1.03,25.12,.46,2.06,.64,mahogany,3);
 }
 painting(g,plane('z',24.50,-1),44.9,Y+2.117,1.47,.58,2);
}

export function addVillaInterior(mesh,{loot=[]}={}){
 const g=geometry(mesh);
 floorAndCeiling(g);windows(g);arcades(g);flights(g);libraryFlight(g);chandelier(g);plinths(g,loot);hallDecor(g);salon(g);lounge(g);collections(g);
 upperWings(g);plinths(g,penthouseLoot);promenade(g);eastClub(g);addRearCourt(g);addWestHouse(g);
}

// A little in-world art collection. Every canvas is made of coloured,
// individually layered polygons: six landscapes and the owner's coat of arms.
function painting(g,f,u,v,w,h,theme=0,d=.075){
 const {box,panel,ellipse,wedge,p}=f;
 const [sky,far,mid,front,sun]=[
  [0xffdeb0,0xc4a891,0x5a8690,0x214952,0xe77c48],
  [0xc3d8d5,0x7ba29c,0x346a73,0x193641,0xefad51],
  [0xeadccc,0xc59278,0x754d43,0x302e36,0xc24c35],
  [0xffebc5,0xe2ac6b,0xb46f54,0x41303c,0xef8042]
 ][theme%4];
 box(u,v,d,w+.108,h+.108,.082,mahogany,3);
 panel(u,v,d+.045,w+.067,h+.067,brass,6);
 panel(u,v,d+.052,w,h,porcelain,7);
 const X=t=>u+w*(t-.5)*.947,Y=t=>v+h*(t-.5)*.903;
 const point=(x,y,O)=>p(X(x),Y(y),d+O);
 f.face(X(0),Y(0),X(1),Y(1),d+.061,sky,7);
 const sx=theme%2?.31:.68,r=Math.min(w*.134,h*.245);
 ellipse(X(sx),Y(.684),r,r,d+.067,sun,0,22);
 for(let j=0;j<3;j++){
  const N=12,layer=(x,t)=>point(x,t,d*.002+.072+j*.007);
  const H=x=>.535-.146*j +.14*sin((x*6.4+j*8.54+theme))+.055*sin(x*16.4+j*.6+theme*.4)+.034*cos(x*41+j);
  for(let i=0;i<N;i++){
   const a=i/N,b=(i+1)/N;
   g.quad(layer(a,0),layer(b,0),layer(b,H(b)),layer(a,H(a)),f.n,[far,mid,front][j],7);
  }
 }
 for(let i=0;i<7;i++){
  const a=(.49+.62*i)%1* .78+.093;
  f.panel(X(a),Y(.035+.023*i),d+.097,.045*w*(1+.65*sin(i)),.008*h,i%2?gilt:cream);
 }
 for(let i=0;i<3;i++){
  const a=(theme%2?.74:.25)+i*.049,y=.84-.035*i;
  wedge([X(a-.028),Y(y)],[X(a),Y(y-.028)],[X(a+.024),Y(y+.015)],d+.089,front);
 }
}
function portrait(f,u,v,w,h){
 const {box,panel,ellipse,wedge}=f;
 box(u,v,.061,w+.17,h+.17,.09,mahogany,3);panel(u,v,.114,w+.103,h+.103,gilt,6);
 panel(u,v,.119,w,h,teal,7);
 const X=t=>u+w*t,Y=t=>v+h*t,face=0xda842d,umber=0x4e2b20;
 const disk=(x,y,r,t,d,c)=>ellipse(X(x),Y(y),r*w,t*h,.125+d*.003,c,0,20);
 disk(0,-.045,.43,.38,0,0x4e8180);
 for(const s of signs){
  const ear=(A,B,D,col,k)=>{
   const P=(x,y)=>[X(x*s),Y(y)];
   wedge(P(.09,.07),P(A,B),P(D,.19),.125+.003*k,col);
  };
  ear(.369,.468,.32,umber,1);ear(.352,.44,.304,face,2);
 }
 disk(0,-.035,.339,.284,3,umber);disk(0,-.027,.326,.27,4,face);
 for(const s of signs){
  disk(s*.133,.005,.084,.062,5,umber);disk(s*.133,.012,.073,.054,6,0xffcb75);
  disk(s*.111,.023,.025,.035,7,umber);
  wedge([X(.222*s),Y(.105)],[X(.047*s),Y(.035)],[X(.053*s),Y(-.005)],.152,umber);
  disk(.067*s,-.12,.074,.053,8,umber);disk(.069*s,-.108,.075,.054,9,face);
 }
 disk(0,-.083,.04,.021,10,umber);
 for(const s of signs)wedge([X(0),Y(-.335)],[X(.365*s),Y(-.194)],[X(.286*s),Y(-.45)],.162,ink);
 disk(0,-.376,.071,.05,14,gilt);
}
function sconce(g,f,u,v=1.74){
 f.panel(u,v,.046,.236,1.28,ink,6);
 f.box(u,v,.104,.127,1.15,.152,brass,6);
 f.box(u,v,.147,.159,.893,.187,glow,1);
 f.box(u,v,.24,.044,.9,.05,brass,6);
}
function plant(g,x,z,scale=1,y=0){
 const {round,disc}=g;
 const k=scale,h=.44*k;
 disc(x,y+.016,z,.42*k,0xa89780,0,12,.30*k);
 round(x,y+.02,z,.255*k,h,cream,5,9);
 round(x,y+h-.049,z,.273*k,.055*k,brass,6,9);
 disc(x,y+h+.015,z,.252*k,mahogany,3,9);
 fronds(g,x,y+h,z,k,x*.67+z);
}
function bookcase(g,f,u,w,y=.19,h=2.83,d=.025){
 const {box,panel}=f;
 box(u,y+h/2,d,w,h,.158,mahogany,3); 
 panel(u,y+h/2,d+.094,w-.12,h-.15,0x302e2d,3);
 const stripe=[0x964835,0xb2905e,0x69887e,0x375561,0xcdad7d,0x8b9789,0xe9dbbe,0x68463c];
 const rows=5,dy=(h-.18)/rows;
 for(let j=0;j<rows;j++){
  const H=y+.096+j*dy;
  box(u,H,d+.12,w-.042,.061,.247,oak,3);
  let left=u-w/2+.096;
  for(let i=0;left<u+w*.5-.155&&i<34;i++){
   const t=(i+1)*57.3+j*41.73+w*79.12,v=Math.min(u+w/2-.062-left,.111+.032*cos(t*.09)+.027*cos(t));
   const a=left+v/2,bh=dy*(.694+.124*cos(t*2.3));
   const color=stripe[(i*17+j*3+Math.floor(u*3))%stripe.length];
   panel(a,H+.031+bh/2,d+.218,v-.008,bh,color,7);
   if((i+j)%3!==0)panel(a,H+bh*.69,d+.225,v*.86,.029,brass,6);
   left+=v+((i+j*5)%10===9?.11:.006);
  }
 }
 for(const side of signs)box(u+side*(w/2-.042),y+h/2,d+.127,.10,h,.28,oak,3);
 box(u,y+h-.06,d+.14,w+.072,.111,.30,oak,3);
 panel(u,y+h-.125,d+.244,w-.083,.023,goldLight,1);
}
export function addInteriorEntrance(mesh,broken){
 const door=geometry(mesh).plane('z',30.25,-1);
 // Pair of full-height entrance doors with a deep reveal. The panel detail
 // on the inside corresponds to the entrance route on the south elevation.
 if(broken){
  for(let i=0;i<9;i++){
   const x=C-1.02+i*.245;
   door.wedge([x,.02],[x+.24,.02],[x+.11,.16+.39*Math.abs(sin(i*2.4))],.06,mahogany,3);
   door.box(x+.11,.028,.30+.14*cos(i),.18,.042,.26,i%2?oak:mahogany,3);
  }
  for(const k of signs)door.panel(C+k*1.084,1.50,.045,.09,2.96,ink,6);
  return;
 }
 door.panel(C,1.53,.02,2.26,3.06,ink,6);
 for(const s of signs){
  const x=C+s*.532;
  door.panel(x,1.454,.035,1.049,2.867,mahogany,3);
  for(let j=0;j<6;j++)door.panel(x-.425+.17*j,1.487,.042,.143,2.718,0x875740,3);
  door.box(C+s*.154,1.23,.114,.061,1.122,.141,brass,6);
  door.panel(x,2.703,.055,.97,.03,gilt,6);
 }
}
function hallDecor(g){
 const {b,quad,plane,rod,disc,round,rect}=g;
 const front=plane('z',16.5,1);
 for(const s of signs){
  const x=C+s*3.982;
  front.panel(x,1.70,.025,4.47,3.04,0xb49a7d,5);
  front.panel(x,1.73,.038,4.28,2.86,stone,5);
  front.panel(x,1.74,.049,2.51,2.82,teal,finish.crewel);
  for(let i=-8;i<=8;i++)front.panel(x+i*.148,1.74,.058,.037,2.83,0x316774,6);
  sconce(g,front,C+s*1.941);
  const u=C+s*3.79;
  if(s===1)painting(g,front,u,1.84,2.1,1.62,1);
  else portrait(front,u,1.84,1.54,1.94);
  // The library is lined with individually bound books beside a north window.
  bookcase(g,plane('x',C+s*4.125,-s),9.634,2.585);
  bookcase(g,plane('z',13.75,-1),C+s*2.902,2.30);
  const upper=plane('z',8.25,1);
  bookcase(g,upper,C+s*4.963,2.91,3.62,2.73);
  const pot=galleryPots[s===-1?0:1];
  plant(g,pot.x,pot.z,1.28,3.54);
  plant(g,C+s*5.995,17.095,.85);
  plant(g,s===-1?27.82:C+s*1.83,8.94,.74);
 }
 const rear=plane('z',8.25,1);
 painting(g,rear,C,5.225,6.25,2.263,1);
 for(let j=-1;j<=1;j++){
  rear.box(C+1.4*j,6.491,.188,.99,.063,.175,brass,6);
  rear.panel(C+1.4*j,6.47,.283,.82,.037,glow,1);
 }
 // Desk, reading lamps, books and chair are all dynamic furniture.
 for(const x of [25.27,28.875,32.48]){
  disc(x,3.22,12.09,.139,brass,6,12,.139,down);
  disc(x,3.21,12.09,.079,glow,1,12,.079,down);
 }
 rect(C,.012,11.16,5.69,3.72,0x702e2f,7);
 rect(C,.014,11.16,5.43,3.57,0xcc995e,7);
 rect(C,.016,11.16,5.28,3.42,0x783b33,finish.crewel);
}

// Fixtures use their gameplay offsets. No closed object is baked into the
// building: broken wardrobes, looted plinths and debris remain independent.
export function addVillaCloset(mesh,h,broken){
 const {x,z,sideways:side,fx,fz}=closetAxes(h);
 const f=geometry(mesh).plane(side?'x':'z',side?x:z,side?fx:fz),u=side?z:x;
 const honey=h.i%2?0xb8855c:0xa27550;
 if(broken){
  f.box(u,.216,0,1.28,.42,.65,honey,3);
  f.box(u-.19,.10,.36,.49,.17,.89,mahogany,3);
  f.box(u+.39,.069,.37,.39,.13,.65,oak,3);
  f.panel(u,.204,.333,1.24,.051,brass,6);return;
 }
 f.box(u,1.11,0,1.295,2.2,.659,mahogany,3);
 f.box(u,2.225,0,1.379,.088,.725,brass,6);
 f.panel(u,.14,.338,1.283,.069,gilt,6);
 for(const s of signs){
  const a=u+s*.311;
  f.panel(a,1.176,.336,.598,1.989,honey,3);
  f.panel(a,1.284,.345,.458,1.569,mahogany,3);
  f.panel(a,1.284,.354,.409,1.525,honey,3);
  f.box(u+s*.105,1.101,.395,.039,.393,.075,gilt,6);
 }
}

export function addVillaProp(mesh,o,{state,t}={}){
 const {x,z}=o;
 if(o.kind==='vase'||o.kind==='crate'){
  drawScenery(mesh,o,state,t,!!state?.broken?.has(o.i));
  return;
 }
 if(o.kind==='weapon'){
  mesh.box(x,.373,z,.513,.715,.513,teal,5);
  mesh.box(x,.087,z,.582,.092,.582,ink,6);
  mesh.box(x,.708,z,.573,.054,.573,gilt,6);
  mesh.box(x,.746,z,.521,.032,.521,state?.taken?.has(o.i)?ink:0x91d9d4,1);
 }
}

function salon(g){
 const {plane,round,rect,rod,b,disc,form}=g;
 // Music island. Actual tapered legs, strings, keyboard, raised lid, music
 // stand and upholstered bench, occupying only c14-15/r8 of the nav plan.
 const z=23.44,x=41.21;
 rect(x,.018,z,6.52,3.56,0x876040,7);
 rect(x,.020,z,6.39,3.43,0xc9a97d,7);
 // Long-pile peacock wool with an embroidered inner border, matched to
 // the pleated sun above the strings. All detail lives on the instrument.
 rect(x,.024,z,6.24,3.29,0x204859,finish.crewel);
 for(const k of signs){
  rect(x,.026,z+k*1.493,5.94,.025,0xd1a861,7);
  rect(x+k*2.961,.026,z,.022,2.99,0xd1a861,7);
 }
 const black=0x111822,ebony=0x253340;
 const outline=[[39.37,23.83],[39.37,22.86],[39.45,22.60],[39.63,22.41],[39.91,22.28],[40.25,22.21],[40.70,22.2],[41.08,22.26],[41.39,22.42],[41.62,22.72],[41.94,22.92],[42.49,23.03],[42.71,23.18],[42.71,23.83]];
 for(const [u,v] of [[39.58,23.76],[42.52,23.76],[40.38,22.49]]){
  rod([u,.124,v],[u,.879,v],.097,ebony,finish.lacquer);
  round(u,.058,v,.109,.109,brass,6,7);
  round(u,.685,v,.112,.062,gilt,6,7);
  round(u,.028,v,.069,.038,black,finish.lacquer,7);
 }
 form(outline,.781,1.07,black,finish.lacquer,ebony,true);
 const inner=outline.map(([u,v])=>[41+(u-41)*.94,23.07+(v-23.07)*.916]);
 form(inner,1.074,1.102,0xac7e3e,6);
 for(let j=0;j<24;j++){
  const X=39.65+j*.124;
  rect(X,1.113,23.25,j%4?.011:.031,j<15?1.04:.322,j%4?gilt:mahogany,6);
 }
 const lid=outline.map(([u,v])=>[u,Math.min(v,23.58)]);
 const tilt=(u,v)=>1.17+(v-22.2)*.718,normal=unit(0,-1,.718);
 form(lid,tilt,(u,v)=>tilt(u,v)+.071,black,finish.lacquer,ebony,true,normal);
 // Double brass pinstripe follows the true, asymmetrical lid outline.
 const inset=([u,v],d)=>{u=40.95+(u-40.95)*(1-d*.6);v=23.22+(v-23.22)*(1-d);return [u,tilt(u,v)-.009,v];};
 for(let j=0;j<lid.length;j++){
  const a=lid[j],b=lid[(j+1)%lid.length];
  for(const v of [.049,.112])g.quad(inset(a,v),inset(b,v),inset(b,v+.019),inset(a,v+.019),normal,v<.06?gilt:brass,6);
 }
 // Chased half sun, carved inlay and lozenges. Position is measured along
 // the raked surface rather than in screen space, including the highlights.
 const pt=(a,r,d=.015)=>{
  const u=40.823+.788*r*sin(a),v=22.81+.601*r*cos(a);
  return [u,tilt(u,v)-d,v];
 };
 for(let i=-7;i<=7;i++){
  const a=i*.19635,k=i%2?.838:1;
  g.tri(pt(a,.14),pt(a-.085,k),pt(a+.085,k),normal,i%2?0x99734b:0xd8b275,6);
  g.quad(pt(a-.082,.20),pt(a+.082,.20),pt(a+.082,.33),pt(a-.082,.33),normal,ink,finish.lacquer);
  g.quad(pt(a-.089,1.016),pt(a+.089,1.016),pt(a+.089,1.067),pt(a-.089,1.067),normal,gilt,6);
 }
 const crest=(a,r,dy)=>[40.823+cos(a)*r,tilt(0,22.81+sin(a)*r*.81)-dy,22.81+sin(a)*r*.81];
 for(let i=0;i<16;i++){
  const a=i*pi/8;
  g.tri(crest(0,0,.021),crest(a,.151,.021),crest(a+pi/8,.151,.021),normal,gilt,6);
  g.tri(crest(0,0,.031),crest(a,.115,.03),crest(a+pi/8,.115,.03),normal,teal,6);
 }
 rod([42.42,1.1,23.26],[42.53,tilt(42.53,23.52),23.52],.034,brass,6);
 b(41.04,.873,23.992,3.33,.133,.318,black,finish.lacquer);
 const front=plane('z',24.154,1);
 front.panel(41.04,.853,0,3.29,.021,brass,6);
 for(const i of signs)b(41.04+i*1.596,.989,23.968,.15,.129,.362,black,finish.lacquer);
 // 52 ivory naturals, 36 raised black keys. Only their exposed faces are
 // emitted; the unseen rear and lower faces share a keyed ebony bed.
 const width=3.034/52,bed=39.523;
 for(let j=0;j<52;j++){
  const u=bed+width*(j+.5);
  rect(u,.997,23.973,width-.003,.267,porcelain);
  front.panel(u,.968,-.046,width-.003,.058,0xeae0c8);
  if(j===51||[1,4].includes(j%7))continue;
  const v=u+width*.5;
  rect(v,1.036,23.917,.037,.157,black,finish.lacquer);
  front.panel(v,1.016,-.158,.037,.039,black,finish.lacquer);
  for(const k of signs)plane('x',v+k*.0185,k).panel(23.917,1.016,0,.157,.039,black,finish.lacquer);
 }
 // Three pedals on a lyre support, lit edge and central music stand.
 for(const k of signs)rod([41.04+.145*k,.214,23.72],[41.04+.247*k,.796,23.564],.034,brass,6);
 b(41.04,.207,23.732,.428,.119,.146,black,finish.lacquer);
 for(let i=-1;i<=1;i++)b(41.04+i*.137,.176,23.836,.085,.036,.253,brass,6);
 b(41.04,1.209,23.748,.904,.439,.043,black,finish.lacquer);
 b(41.04,1.085,23.786,.944,.033,.095,gilt,6);
 const page=plane('z',23.814,1);
 for(const k of signs){
  const X=41.04+k*.194;
  b(X,1.273,23.791,.378,.382,.031,porcelain);
  page.panel(X,1.428,0,.113,.009,ink);
  for(let j=0;j<3;j++){
   const Y=1.157+j*.097;
   for(let i=-2;i<=2;i++)page.panel(X,Y+i*.011,0,.318,.003,pewter);
   for(let i=0;i<5;i++){
    const a=X-.125+i*.055,v=Y+sin(i*2+j+k)*.02;
    page.panel(a,v,.003,.021,.015,coal);
    page.panel(a+.008,v+.015,.004,.006,.037,coal);
   }
  }
 }
 // The piano bench is now independently damageable.
 // A recessed hearth corresponds to the chimney entry, between two windows.
 const f=plane('z',30.25,-1);
 f.box(39.9,1.59,.106,2.358,3.175,.23,cream,5);
 f.panel(39.9,.748,.238,2.128,1.263,ink,6);
 f.box(39.9,.126,.265,2.442,.157,.403,stone,5);
 f.box(39.9,1.402,.278,2.404,.127,.243,mahogany,3);
 for(let i=0;i<11;i++){
  const x=39.089+.159*i,h=.57+.227*cos(i*2.3);
  f.wedge([x-.121,.264],[x+.03,h],[x+.137,.264],.249,i%2?0xff8747:0xffbf55,1);
 }
 painting(g,f,39.9,2.26,1.835,1.16,3,.263);
 const south=plane('z',16.5,1);
 painting(g,south,44,1.834,3.859,1.64,0);
 for(const x of [41.668,46.31])sconce(g,south,x);
 plant(g,41.91,16.969,.94);plant(g,46.04,26.05,1.21);
 for(const j of [-1,0,1]){
  const x=40.937+j*.85;
  rod([x,3.233,23.334],[x,2.734,23.334],.017,brass,6);
  round(x,2.64,23.334,.32,.13,brass,6,14,.32,null,true);
  disc(x,2.631,23.334,.28,glow,1,14,.28,down);
 }
}

function lounge(g){
 const {b,rect,rod,form,plane,round,disc,quad}=g;
 const z=23.378,x=16.5;
 rect(x,.017,z,6.273,3.936,0xa47456,7);
 rect(x,.020,z,6.12,3.781,0xe1cbae,7);
 rect(x,.023,z,5.94,3.596,0xc6ad8d,finish.crewel);
 for(const s of signs)for(let i=0;i<3;i++)rect(x,.026,z+s*(1.61-.054*i),5.93,.032,0xf3e3ca,7);
 // Sofa, both side seats, table and tabletop objects use renderHiddenFortune.
 // Layered paper pendant with brass armature above the conversation pit.
 for(const s of [-1,0,1]){
  const X=16.5+s*.975,Y=s===0?2.30:2.527;
  rod([X,Y,22.982],[X,3.234,22.982],.021,brass,6);
  for(let j=-1;j<=1;j++){
   const k=j===0?.414:.309;
   round(X,Y+.125*j,22.982,k,.121,j===0?glow:0xe5c898,1,12,k,null,true);
  }
 }
 const wall=plane('z',16.5,1);
 painting(g,wall,12.377,1.759,1.672,2.12,2);
 painting(g,wall,20.622,1.759,1.672,2.12,3);
 plant(g,11.67,17.06,1.075);
 plant(g,21.35,17.13,1.183);
 plant(g,11.64,23.33,1.16);
 const side=plane('x',11,1);
 side.panel(26.12,.497,.074,1.561,.81,ink,6);
 for(let j=0;j<6;j++)side.box(26.12,.19+j*.124,.093,1.527,.041,.105,pewter,6);
 for(const s of signs)sconce(g,side,26.12+s*1.31);
}
function collections(g){
 const {plane,rod,rect,disc}=g;
 const east=plane('z',13.75,-1),west=plane('x',22,-1);
 // Vault face: inset concentric steel rings, locking bosses and an eight-spoke wheel.
 const X=44.128,Y=1.623;
 east.panel(X,Y,.024,5.192,3.145,teal,5);
 for(let i=-4;i<=4;i++)east.panel(X+.578*i,Y,.032,.018,3.111,brass,6);
 east.panel(X,Y,.046,3.22,3.07,dark,6);
 for(const [r,d,c] of [[1.488,.061,brass],[1.423,.07,0x243741],[1.29,.077,0x889696],[1.208,.085,0x53636a],[.91,.093,0xb5b5ac],[.857,.10,0x687c7c],[.678,.11,brass],[.603,.12,0x30454b]]){
  east.ellipse(X,Y,r,r,d,c,6,30);
 }
 for(let i=0;i<16;i++){
  const a=tau*i/16;
  east.ellipse(X+1.085*cos(a),Y+1.085*sin(a),.064,.064,.127,gilt,6,8);
  if(i%2===0)rod(east.p(X,Y,.17),east.p(X+.639*cos(a),Y+.639*sin(a),.17),.044,brass,6);
 }
 east.ellipse(X,Y,.209,.209,.228,gilt,6,16);
 east.ellipse(X,Y,.144,.144,.232,ink,6,16);
 for(const j of signs){
  sconce(g,east,X+2.11*j);
  east.box(X-1.42,Y+.72*j,.13,.259,.461,.157,0x8f9da2,6);
 }
 for(const x of [37.82,40.285,42.75,45.215])rect(x,.008,11,.044,5.5,brass,6);
 for(const z of [8.69,10.99,13.34])rect(41.25,.009,z,10.99,.042,brass,6);
 // The west wing has three independent skylit artworks and a gallery light track.
 painting(g,west,9.64,1.736,2.025,2.29,0);
 painting(g,east,12.36,1.736,1.88,2.09,1);
 painting(g,east,20.626,1.736,1.896,2.09,2);
 for(const [x,w] of [[12.36,1.84],[20.626,1.84]]){
  east.box(x,2.906,.27,w,.063,.178,brass,6);
  east.panel(x,2.867,.324,w-.096,.037,glow,1);
 }
 plant(g,11.738,13.074,.909);plant(g,36.218,8.813,.85);
 for(const x of [13.7,19.4]){
  rect(x,3.207,11,.088,3.899,ink,6,down);
  for(let i=0;i<3;i++){
   rod([x,3.219,9.5+i*1.5],[x,3.011,9.5+i*1.5],.099,ink,6);
   disc(x,3.006,9.5+i*1.5,.085,glow,1,10,.085,down);
  }
 }
}
