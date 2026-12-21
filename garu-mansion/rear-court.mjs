// A second path between the old wings, not an outdoor route around the lock.
// Every planter screen below uses the same rectangle as navigation and map.
import {northLimit,courtNorth,courtMouths,courtLeft,courtRight,courtIslands,courtPass} from './villa-plan.mjs';
import {addPrivateRoom} from './owner-room.mjs';
import {finish} from './estate-atlas.mjs';
import {fronds} from './fronds.mjs';
import {westLimit,westMouth,westLink} from './villa-plan.mjs';

export function groundMapFrame(cv,W,H){
 const rows=H-northLimit,cols=W-westLimit,mul=Math.min(9,(cv.width-12)/cols,(cv.height-30)/rows);
 return {mul,x0:(cv.width-cols*mul)/2-westLimit*mul,y0:(cv.height-rows*mul)/2-northLimit*mul};
}
export function drawCourtMap(g,x0,y0,mul){
 g.fillStyle='#99775a';
 g.fillRect(x0+9*mul,y0+northLimit*mul,mul*3,mul*3);
 g.fillRect(x0+10*mul,y0+(courtNorth-1)*mul,mul,mul*1.01);
 for(let r=courtNorth;r<0;r++)for(let c=courtLeft;c<courtRight;c++){
  const open=courtPass(c,r);
  g.fillStyle=open?'#478d8b':'#283c3c';
  g.fillRect(x0+c*mul,y0+r*mul,mul,mul);
 }
 for(const c of courtMouths){
  const x=x0+c*mul;
  g.fillStyle='#ffe391';
  for(const i of [0,1])g.fillRect(x+i*(mul-1),y0-mul,1,mul*1.63);
 }
 g.font='bold 10px sans-serif';g.fillStyle='#c5f7ef';g.textAlign='center';
 g.fillText('ガルおじの私室',x0+10.5*mul,y0+northLimit*mul-6);
 g.fillText('北の奥庭',x0+5.5*mul,y0+courtNorth*mul-5);
}

const T=2.75,L=courtLeft*T,R=courtRight*T,N=courtNorth*T,C=(L+R)/2;
const shell=0xfff9ea,limestone=0xebe5d9,ink=0x172832,brass=0xcc9b5a,gilt=0xffe391;
const cedar=0x885a3d,chalk=0xfffdf3,teal=0x215a61,down=[0,-1,0];
const green=0x457b52,rose=0x995036;

// Cut the sill as well as the glass. All doors are visible from the old
// route and go all the way through: there is no teleport at the threshold.
export function northGlazing(g){
 const f=g.plane('z',0,1);
 for(const [a,b] of [[(westMouth+1)*T,L],[L+T,R-T],[R,46.75]]){
  f.face(a,0,b,.48,.003,limestone,5);
  f.box((a+b)/2,.486,.046,b-a,.079,.12,brass,6);
 }
 for(const c of [westMouth,...courtMouths]){
  const x=(c+.5)*T;
  const light=c===westMouth?0x81ffe0:gilt;
  for(const k of [-1,1]){
   const u=x+k*1.292;
   f.box(u,1.372,.024,.145,2.744,.217,ink,6);
   f.panel(u,1.377,.138,.07,2.644,light,1);
   f.panel(u,1.371,-.091,.075,2.642,brass,6);
  }
  f.box(x,2.732,.041,T,.277,.22,ink,6);
  f.panel(x,2.614,.16,2.448,.047,light,1);
  for(const k of [-1,1])for(let j=0;j<3;j++){
   const u=x+k*(.33+j*.205);
   f.wedge([u,2.784],[u+k*.122,2.784],[u-k*.059,2.667],.169,gilt,1);
  }
 }
}

function seaRail(f,a,b,n){
 f.face(a,.012,b,.742,0,limestone,5);
 f.face(a,.713,b,.806,.021,brass,6);
 f.face(a,.806,b,2.992,0,[.55,.81,.9,.205],4);
 f.face(a,2.982,b,3.159,.015,ink,6);
 f.face(a,3.14,b,3.244,.018,chalk,5);
 const d=(b-a)/n;
 for(let i=0;i<=n;i++){
  const u=a+d*i;
  f.panel(u,1.898,.026,.072,2.207,ink,6);
  f.panel(u+.024,1.824,.032,.014,2.041,gilt,6);
 }
}

function consoleWall(g){
 // The private room starts behind the real, stateful doors.
 const f=g.plane('z',N,1);
 for(const [l,h] of [[L,C-T/2],[C+T/2,R]])seaRail(f,l,h,4);
 f.panel(C,3.64,0,T,1.48,0xefe1cf,5);
 for(const k of [-1,1]){
  const u=C+k*1.314;
  f.panel(u,1.93,.025,.135,3.861,ink,6);
  f.panel(u,1.92,.033,.103,3.841,cedar,3);
  f.panel(u,1.745,.046,.059,2.412,gilt,1);
  f.panel(C+k*1.234,1.82,.026,.031,3.08,brass,6);
 }
 f.panel(C,3.31,.033,1.688,.042,brass,6);
 f.panel(C,3.51,.03,2.041,.076,ink,6);
 f.panel(C,3.569,.036,1.918,.049,gilt,1);
 // Stone and luminous trim continue along both outer bays.
 const cut=westLink*T,west=g.plane('x',L,1);
 seaRail(west,N,cut,1);
 seaRail(west,cut+T,0,3);
 seaRail(g.plane('x',R,-1),N,0,5);
}

// Glazed lantern above the panel. The inner roof floats over shorter
// timber colonnades on either side. Keep the ocean visible at eye level.
function lantern(g){
 const {slab,rect,annulus}=g,H=4.38;
 for(const k of [-1,1]){
  const x=C+k*11;
  slab(x-1.375,x+1.375,N,0,3.214,cedar,3,down);
  slab(x-1.375,x+1.375,N,0,3.374,chalk,5);
  for(const j of [-1,1])rect(x+j*.984,3.197,N/2,.064,-N,gilt,1,down);
  for(let i=1;i<=9;i++)rect(x,3.171,-i*1.375,2.75,.084,ink,6,down);
  // Stepped clerestory with slender gold-braced ribs. The piers grow out
  // of the clipped garden, not the walking lanes between planters.
  const edge=C+k*9.625,side=g.plane('x',edge,-k);
  side.face(N,3.183,0,3.417,0,chalk,5);
  side.face(N,3.417,0,H,0,[.61,.85,.92,.22],4);
  const end=g.plane('z',N,1);
  end.face(Math.min(C+k*T/2,edge),3.218,Math.max(C+k*T/2,edge),H,0,[.61,.85,.92,.22],4);
  for(let j=0;j<=5;j++)side.panel(N+j*T,3.867,.01,.125,1.08,ink,6);
  for(const z of [-10.865,-5.631,-2.616]){
   g.b(edge-k*.103,3.135,z,.198,2.49,.186,shell,5);
   g.b(edge-k*.103,3.865,z,.21,.105,.208,brass,6);
  }
  for(let j=0;j<=3;j++)end.panel(C+k*(T/2+j*T),3.78,.015,.131,1.201,ink,6);
 }
 slab(L+T,R-T,N,0,H,[.74,.89,.91,.27],4,down);
 for(let j=0;j<=7;j++){
  const x=L+T+j*T;
  rect(x,H-.018,N/2,.278,-N,chalk,5,down);
  rect(x,H-.037,N/2,.041,-N,brass,6,down);
 }
 for(let i=0;i<=5;i++)rect(C,H-.044,N+i*T,R-L-2*T,.154,ink,6,down);
 const z=N+T;
 annulus(C,4.136,z,2.18,.116,brass,6,20,down);
 annulus(C,4.132,z,2.065,.094,gilt,1,20,down);
 annulus(C,4.028,z,1.284,.092,gilt,1,16,down);
 for(const x of [C-1.23,C+1.23])g.b(x,4.192,z,.032,.335,.032,ink,6);
 for(const x of [C-2.12,C+2.12])g.b(x,4.238,z,.042,.233,.042,ink,6);
}

// The old promenade looks through real glazing into a recessed garden.
// Cut-metal layers echo the evening sun on the other side of the pavilion.
function sunGarden(g,l,r){
 const f=g.plane('z',-2.633,1);
 f.face(l,.06,r,2.695,0,0x90cac8,7);
 f.face(l,2.687,r,2.759,0,brass,6);
 f.face(l,2.759,r,3.463,0,cedar,3);
 f.face(l,3.455,r,3.53,0,limestone,5);
 f.ellipse(C,1.759,.714,.714,.044,0xffcc73,1,24);
 for(const k of [-1,1]){
  for(let j=0;j<5;j++){
   const x=C+k*(.67+j*1.792),h=1.52+.49*Math.sin(j*4+k);
   f.wedge([x-1.72,.76],[x+.29*k,h],[x+1.72,.76],.092,0x4d8282,7);
   f.wedge([x-1.77,.746],[x-.29*k,1.58-h*.228],[x+1.77,.746],.158,0x23515c,7);
  }
  for(let j=0;j<3;j++){
   const x=C+k*(1.58+j*.795),y=2.104+.168*Math.cos(j*2.06+k);
   for(const i of [-1,1])f.wedge([x,y],[x+i*.19,y+.104],[x+i*.061,y+.065],.08,ink);
  }
 }
 f.face(l,.06,r,.757,.165,teal,7);
 for(let i=0;i<5;i++)f.panel(C,.99-i*.076,.217,1.987-i*.279,.028,gilt,1);
 for(const y of [.612,2.632])f.face(l,y-.045,r,y+.045,.372,brass,6);
 g.slab(l,r,-2.75,0,.545,0x1d5e63,7);
 for(const k of [-1,1])for(const n of [2.476,5.671,8.522]){
  fronds(g,C+k*n,.57,-1.478,n>4?1.33:.944,k*n);
 }
}

// A real, head-high island to turn around or disappear behind. Its two
// sides have different finishes, so returning from the panel is legible.
function island(g,tile,i){
 const [a,b,c,d]=tile,l=a*T,r=b*T,u=c*T,v=d*T;
 const h=[2.697,2.027,3.46,2.19][i],wall=i===2,shirt=i===1?teal:i===3?rose:green;
 const sides=[
  [g.plane('x',l,-1),u,v],[g.plane('x',r,1),u,v],
  [g.plane('z',u,-1),l,r],[g.plane('z',v,1),l,r]
 ];
 for(const [f,p,q] of sides){
  if((i===0||wall)&&f.n[2]===1)continue;
  const mid=(p+q)/2,w=q-p;
  f.face(p,0,q,.685,0,limestone,5);
  f.panel(mid,.687,.012,w,.075,brass,6);
  f.face(p,.721,q,h,0,wall?ink:0x346649,wall?finish.crewel:finish.leaf);
  f.panel(mid,h-.028,.012,w,.103,wall?cedar:shirt,wall?3:finish.leaf);
  const n=Math.max(1,Math.round(w/T));
  for(let j=0;j<n;j++){
   const x=p+(j+.5)*w/n;
   f.panel(x,.376,.009,1.652,.242,ink,6);
   f.panel(x,.379,.013,1.485,.048,gilt,1);
   if(!wall)continue;
   for(let k=-2;k<=2;k++)f.panel(x+k*.448,2.075,.021,.062,2.633,cedar,3);
  }
 }
 g.slab(l,r,u,i===0?-2.63:v,h,wall?limestone:shirt,wall?5:finish.leaf);
 if(i===0){
  sunGarden(g,l,r);
 }else if(wall){
  const f=g.plane('z',u,-1),x=(l+r)/2;
  // A bronze setting sun on the return face. Points to the two passages.
  f.ellipse(x,2.113,1.103,1.103,.043,brass,6,22);
  f.ellipse(x,2.113,1.048,1.048,.054,0x17424a,7,22);
  f.ellipse(x,2.301,.547,.547,.061,0xf1ab64,6,18);
  for(let j=0;j<5;j++)f.panel(x,1.964-j*.148,.071,1.943-j*.178,.06,gilt,6);
 }else{
  const x=(l+r)/2,z=(u+v)/2;
  for(const k of [-1,1]){
   const a=x+.387*k,b=z+.81*k;
   for(let j=0;j<8;j++){
    const point=t=>[a+Math.sin(t*Math.PI/4)*.831,h+.39,b+Math.cos(t*Math.PI/4)*.751];
    const A=point(j),B=point(j+1),t=(j+.5)*Math.PI/4;
    g.tri([a,h-.165,b],A,B,[Math.sin(t)*.7,-.71,Math.cos(t)*.7],0x205338,finish.leaf);
    g.tri(A,B,[a+.15*k,h+(k===1?1.41:1.98),b],[Math.sin(t)*.83,.55,Math.cos(t)*.83],j%2?0x59925f:0x72a857,finish.leaf);
   }
  }
 }
}

function paving(g){
 const {slab,rect}=g;
 for(let i=0;i<3;i++)slab(L+i*8.25,L+(i+1)*8.25,N,0,.004,shell,5);
 // Two direct, exposed sea-facing approaches; the paths around the
 // planters break sight at their bends and feed the panel from below.
 for(const c of courtMouths){
  const x=(c+.5)*T,left=c===courtLeft;
  rect(x,.01,N/2,1.868,-N,left?0x1b5157:0x7b3840,finish.crewel);
  for(const k of [-1,1])rect(x+.861*k,.014,N/2,.048,-N,gilt,6);
  for(let j=0;j<6;j++){
   const v=-(j+1)*1.83;
   for(const k of [-1,1])g.tri([x,.019,v],[x+k*.441,.019,v+.269],[x+k*.11,.019,v-.005],[0,1,0],gilt,6);
  }
 }
 rect(C,.021,N+T/2,22.33,1.709,ink,finish.crewel);
 for(const k of [-1,1])rect(C,.023,N+T/2+k*.789,22.36,.048,brass,6);
 for(const x of [9.5*T,12.5*T]){
  for(const k of [-1,1])rect(x+k*.895,.012,-7.98,.055,8.624,brass,6);
  const west=x<C,u=(x+(west?17.875:39.875))/2;
  for(const k of [-1,1])rect(u,.016,-4.125+k*.885,west?8.25:5.5,.05,brass,6);
 }
 rect(C,.026,N+2.545,1.78,4.786,teal,7);
 for(const k of [-1,1])rect(C+k*.819,.028,N+2.545,.038,4.786,gilt,6);
}

export function addRearCourt(g){
 paving(g);consoleWall(g);lantern(g);addPrivateRoom(g);
 for(const [i,rect] of courtIslands.entries())island(g,rect,i);
}
