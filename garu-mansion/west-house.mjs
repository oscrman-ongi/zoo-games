// 西館. All lengths in metres. No second scene, transfer gate or map
// transition: even the two branches of every cross-wall are real passages.
import {westNorth,westSouth,westLimit,westBounds,westPass,westMouth,westLink,westWalls,westIslands} from './villa-plan.mjs';
import {finish} from './estate-atlas.mjs';
import {fronds} from './fronds.mjs';

const T=2.75,X=westLimit*T,N=westNorth*T,S=westSouth*T,M=westMouth*T,V=westLink*T;
const paper=0xfff8de,stone=0xede6d8,cream=0xfffdf4,ink=0x192d34;
const cedar=0xa87048,walnut=0x603728,red=0x833a36,teal=0x186466;
const amber=0xffdf95,brass=0xc39a58,celadon=0x85ffe1;
const down=[0,-1,0],up=[0,1,0],glass=[.48,.82,.91,.205];

export function drawWestMap(g,x0,y0,mul){
 for(let r=westNorth;r<westSouth;r++)for(let c=westLimit;c<=5;c++){
  if(!westBounds(c,r))continue;
  g.fillStyle=!westPass(c,r)?'#302c32':c>=0?'#477a7a':r<-1?'#916445':r<3?'#825157':'#427554';
  g.fillRect(x0+c*mul,y0+r*mul,mul,mul);
 }
 g.fillStyle='#85ffe1';
 for(const edge of [0,1]){
  g.fillRect(x0+(westMouth+edge)*mul-edge,y0-.71*mul,1,mul*1.38);
  g.fillRect(x0+5.4*mul,y0+(westLink+edge)*mul-edge,1.29*mul,1);
 }
 g.font='bold 10px sans-serif';g.textAlign='center';g.fillStyle='#ffe2ae';
 g.fillText('西館',x0-4*mul,y0+westNorth*mul-5);
 g.fillStyle='#c5f7ef';g.fillText('温室',x0-4*mul,y0+westSouth*mul+12);
}

function bay(f,a,b,h,count,tone=ink){
 f.face(a,0,b,.597,0,stone,5);
 f.face(a,.58,b,.669,.009,brass,6);
 f.face(a,.661,b,h-.228,0,glass,4);
 f.face(a,h-.228,b,h,.018,tone,3);
 f.face(a,h-.243,b,h-.189,.024,amber,1);
 for(let i=0;i<=count;i++){
  const x=a+(b-a)*i/count;
  f.panel(x,h*.5+.227,.027,.118,h-.408,tone,6);
  f.panel(x-.031,h*.5+.224,.041,.024,h-.66,brass,6);
 }
}
function rail(g,r,h,col,cap=brass){
 const [x1,x2,z1,z2]=r.map(i=>i*T);
 const edges=[[g.plane('z',z1,-1),x1,x2],[g.plane('z',z2,1),x1,x2],
              [g.plane('x',x1,-1),z1,z2],[g.plane('x',x2,1),z1,z2]];
 for(const [f,l,r] of edges){
  f.face(l,.001,r,h,0,col,5);
  f.face(l,.054,r,.164,.012,ink,6);
  f.face(l,h-.109,r,h,.016,cap,6);
 }
 g.slab(x1,x2,z1,z2,h,col,5);
 return edges;
}
function arch(g,f,x,h){
 // Open in the middle, two chamfered shoulders framing the threshold.
 for(const k of [-1,1]){
  const u=x+k*1.306;
  f.panel(u,h*.5,.032,.131,h,walnut,3);
  f.panel(u-k*.013,1.49,.057,.041,2.46,amber,1);
  f.wedge([u,2.292],[u,2.91],[x+k*.723,2.91],.031,brass,6);
  f.wedge([u,2.404],[u,2.91],[x+k*.802,2.91],.036,ink,3);
 }
 f.face(x-T/2,2.88,x+T/2,h,.04,cedar,3);
 f.panel(x,2.917,.06,T,.06,amber,1);
}
function sections(g){
 for(const [i,r] of westWalls.entries()){
  const h=i<3?3.48:3.72;
  const edges=rail(g,r,h,stone,walnut);
  for(const [f,a,b] of edges){
   f.face(a,.231,b,.273,.012,brass,6);
   f.face(a,2.994,b,3.081,.012,cedar,3);
   const count=(b-a)/T;
   for(let j=1;j<count;j++)f.panel(a+j*T,1.65,.018,.057,2.797,brass,6);
  }
 }
 for(const [r,pass] of [[-2,[-7,-3]],[2,[-7,-2]]]){
  for(const i of pass){
   const x=(i+.5)*T,z=r*T;
   for(const sign of [-1,1])arch(g,g.plane('z',sign===-1?z:z+T,sign),x,3.61);
   g.rect(x,2.894,z+T/2,T,T,walnut,3,down);
   g.rect(x,2.863,z+T/2,.23,2.28,amber,1,down);
   g.rect(x,.013,z+T/2,1.67,T,r===2?teal:red,finish.crewel);
   for(const side of [-1,1])g.rect(x+side*.755,.017,z+T/2,.05,T,brass,6);
  }
 }
}
function pendant(g,x,y,z,r){
 // Six facets per paper lantern, warm centre and contrasting end rings.
 g.b(x,(y+3.51)/2,z,.039,3.51-y,.039,ink,6);
 const p=(j,s,v)=>[x+Math.cos(j*Math.PI/3)*r*s,y+v*r,z+Math.sin(j*Math.PI/3)*r*s];
 for(let j=0;j<6;j++){
  const u=(j+.5)*Math.PI/3,normal=[Math.cos(u),0,Math.sin(u)];
  for(const [v,w,a,b,c] of [[-1,-.773,.559,1,brass],[-.773,.773,1,1,j%2?amber:paper],[.773,1,1,.559,ink]]){
   g.quad(p(j,a,v),p(j+1,a,v),p(j+1,b,w),p(j,b,w),normal,c,a===b?1:6);
  }
 }
 g.disc(x,y-r,z,.558*r,amber,1,6,.558*r,down);
}
function crossing(g){
 const {plane,slab,rect}=g;
 const east=M+T,h=3.45;
 slab(0,east,N,0,.003,cream,5);slab(east,east+T,V,V+T,.003,stone,5);
 slab(0,east,N,0,h,paper,5,down);slab(east,east+T,V,V+T,h,cedar,3,down);
 bay(plane('z',N,1),0,east,h,5);
 bay(plane('x',east,-1),N,V,h,1);
 bay(plane('x',east,-1),V+T,0,h,3);
 for(const sign of [-1,1]){
  const k=plane('z',sign===1?V:V+T,sign);
  k.face(east,0,east+T,3.424,0,walnut,3);
  for(let j=1;j<=6;j++)k.panel(east+j*T/7,1.667,.02,.084,2.965,j%2?brass:paper,j%2?6:1);
  arch(g,plane('x',east+T,sign),V+T/2,3.34);
  rect(east+T/2,.018,V+T/2+sign*.838,T,.058,celadon,1);
 }
 // Follow either the mint stone seams or the gold ceiling ribbon.
 for(const z of [-9.625,-1.375]){
  rect(east/2,.013,z,east,1.758,teal,finish.crewel);
  for(const k of [-1,1])rect(east/2,.02,z+k*.816,east,.042,brass,6);
 }
 rect(M+T/2,.022,-5.5,1.711,11,teal,7);
 for(const k of [-1,1])rect(M+T/2+k*.809,.026,-5.5,.04,11,brass,6);
 for(let j=0;j<=9;j++){
  const x=(j+.5)*1.375;
  rect(x,h-.017,N/2,.291,-N,cedar,3,down);
  rect(x,h-.025,N/2,.039,-N,amber,1,down);
 }
 const edges=rail(g,westIslands[0],2.41,ink);
 for(const [f,l,r] of edges){
  f.face(l+.146,.251,r-.146,2.159,.021,teal,finish.crewel);
  const m=(l+r)/2;
  for(const sign of [-1,1])for(let j=0;j<3;j++){
   const x=m+sign*(.528+.205*j);
   f.panel(x,1.19,.033,.081,1.757-.37*j,j===0?celadon:brass,j===0?1:6);
  }
  f.ellipse(m,1.21,.302,.302,.036,amber,1,12);
 }
 for(let j=0;j<3;j++)pendant(g,3.58+j*1.897,2.951+(j%2)*.088,-6.875,.403);
 // Upper beams tie the open landing into both the tea room and archive.
 for(const [z0,z1] of [[N,-5.5],[-2.75,0]]){
  const d=z1-z0;
  g.b(0,3.145,z0+d/2,.232,.658,d,cedar,3);
  rect(0,2.81,z0+d/2,.11,d,amber,1,down);
 }
 // Solid west garden parapet on the other side of this rear wall.
 // Offset the gallery surface from the coincident garden parapet.
 const rear=plane('z',-.022,-1);
 rear.face(0,0,M,3.448,0,stone,5);
 for(let i=0;i<8;i++)rear.panel((i+.5)*M/8,1.706,.018,.113,3.38,cedar,3);
}

function teaRoom(g){
 const {plane,slab,rect}=g,h=3.49,south=-5.5;
 slab(X,0,N,south,0,cedar,3);slab(X,0,N,south,h,walnut,3,down);
 bay(plane('z',N,1),X,0,h,8,walnut);
 for(let j=0;j<8;j++){
  const x=X+(j+.5)*T;
  rect(x,h-.016,-9.625,2.531,7.61,paper,0,down);
  for(let i=0;i<3;i++)rect(x,.008,N+T*(i+.5),2.643,2.683,(i+j)%2?0xe1c189:0xdec699,7);
 }
 for(const sign of [-1,1])rect(-11,3.447,-9.625+sign*3,22,.102,amber,1,down);
 const f=plane('x',X,1);
 f.face(N,0,south,h,0,red,3);
 f.face(N+.59,.41,south-.59,3.081,.031,0x154447,finish.crewel);
 f.ellipse(-9.625,1.835,1.048,1.048,.07,amber,6,24);
 // Gilded folding screen with a family of origami cranes in silhouette.
 for(const i of [-1,0,1]){
  const x=-9.625+i*1.801,y=1.654+i*.327,s=i===0?.92:.58;
  for(const [u,v,w,color] of [
   [[-.6,0],[.18,-.192],[.39,.079],ink],[[0,-.121],[-.52,.701],[.307,.072],i===0?ink:cream],
   [[.179,-.172],[.809,.513],[.423,.032],cedar],[[-.16,.048],[-.771,.253],[-.47,-.116],ink]
  ])f.wedge(...[u,v,w].map(([a,b])=>[x+a*s,y+b*s]),.101,color,6);
 }
 for(let j=0;j<7;j++)f.panel(-9.625,1.176-j*.094,.116,4.91-j*.434,.039,brass,6);
 for(const [i,cell] of westIslands.slice(1,3).entries()){
  const edges=rail(g,cell,.718,walnut),x=(cell[0]+cell[1])*T/2,z=-9.625;
  for(const [f,l,r] of edges){
   f.face(l+.081,.216,r-.081,.561,.021,red,finish.crewel);
  }
  rect(x,.739,z,(cell[1]-cell[0])*T-.12,2.61,0x331d1d,finish.lacquer);
  // A slatted screen rises out of the central tea island. The stand, cups
  // and tall ceramic vessel stay entirely inside its physical footprint.
  // Give both sides an outward normal. With culling enabled the player
  // coming from the clock room must see exactly the cover Garu sees.
  for(const sign of [-1,1]){
   const partition=plane('x',x-.343,sign);
   partition.face(z-1.23,.759,z+1.23,2.66,.01,paper,0);
   for(let j=0;j<7;j++)partition.panel(z-1.206+.402*j,1.716,.036,.061,2.001,walnut,3);
   for(let j=0;j<4;j++)partition.panel(z,.81+.602*j,.051,2.49,.054,walnut,3);
   const side=plane('z',z+sign*1.23,sign);
   side.face(cell[0]*T+.12,.745,x-.34,2.36,0,0xaf5539,finish.crewel);
   for(let n=0;n<3;n++)side.panel(cell[0]*T+.161+(x-cell[0]*T-.533)*n/2,1.571,.03,.074,1.702,walnut,3);
   side.face(cell[0]*T+.12,2.28,x-.34,2.39,.04,brass,6);
  }
  for(const k of [-1,1])g.round(x+.564,.763,z+k*.668,.168,.204,paper,5,6);
  g.round(x+.547,.785,z,.264,.345,i?teal:ink,finish.lacquer,8);
  g.round(x+.547,1.13,z,.229,.091,brass,6,8);
  pendant(g,x+.196,2.924,z,.34);
 }
}

function shelves(f,a,b){
 const bays=Math.max(1,Math.round((b-a)/1.375)),d=(b-a)/bays;
 f.face(a,.167,b,2.846,.027,walnut,3);
 f.face(a+.076,.292,b-.076,2.741,.046,paper,finish.books);
 for(let i=0;i<7;i++)f.panel((a+b)/2,.27+i*.415,.063,b-a,.049,cedar,3);
 for(let j=0;j<=bays;j++)f.panel(a+j*d,1.527,.082,.097,2.73,walnut,3);
 f.face(a,2.792,b,2.865,.097,brass,6);
}
function library(g){
 const {plane,slab,rect}=g,h=3.614;
 slab(X,0,-5.5,8.25,.002,0xc49265,3);
 slab(X,0,-2.75,5.5,h,paper,0,down);
 const west=plane('x',X,1),east=plane('x',0,-1);
 west.face(-2.75,0,5.5,h,0,stone,5);
 shelves(west,-2.711,-.03);shelves(west,2.78,5.46);
 east.face(0,0,5.5,h,0,cedar,3);
 shelves(east,.092,5.422);
 shelves(plane('z',-2.75,1),-16.451,-8.295);
 shelves(plane('z',5.5,-1),-16.451,-5.543);
 for(const cell of westIslands.slice(3,5)){
  const edges=rail(g,cell,2.961,walnut);
  for(const [f,l,r] of edges)shelves(f,l+.064,r-.064);
 }
 for(const z of [-1.375,4.125]){
  rect(X/2,.011,z,-X,1.886,red,finish.crewel);
  for(const k of [-1,1])rect(X/2,.016,z+k*.892,-X,.052,brass,6);
 }
 for(let i=0;i<8;i++){
  const x=(i+.5)*T;
  rect(-x,3.603,1.375,2.384,7.79,walnut,3,down);
  rect(-x,3.579,1.375,2.235,7.647,0xc4966a,3,down);
  rect(-x,3.566,1.375,.122,7.302,amber,1,down);
 }
 // Four restrained gallery lights over the centre aisle.
 for(let i=1;i<=4;i++)pendant(g,-i*4.115,3.075,1.375,.366);
 // The west clock marks the cabinet. The dial and carving don't protrude
 // through the moving model when the player opens the cache.
 const z=1.375;
 west.ellipse(z,2.263,.704,.704,.022,walnut,3,20);
 west.ellipse(z,2.263,.63,.63,.039,paper,5,20);
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6;
  west.panel(z+.535*Math.cos(a),2.263+.535*Math.sin(a),.055,.056,.064,ink,6);
 }
 west.wedge([z-.052,2.272],[z+.044,2.221],[z-.173,2.774],.072,ink,6);
 west.wedge([z-.042,2.232],[z+.037,2.295],[z+.368,2.143],.081,ink,6);
}

function conservatory(g){
 const {plane,slab,rect}=g,h=3.727,n=8.25;
 slab(X,0,n,S,.002,0xe6eee4,5);
 for(const [x,k] of [[X,1],[0,-1]]){
  const f=plane('x',x,k);
  bay(f,n,S,h,4);
  // Tapered conservatory braces hold the rafters on the fixed mullions.
  for(let j=0;j<=4;j++){
   const z=n+j*T;
   f.panel(z,1.84,.093,.22,3.705,teal,6);
   f.panel(z,1.83,.105,.043,3.461,brass,6);
   for(const d of [-1,1]){
    if(j===0&&d<0||j===4&&d>0)continue;
    f.wedge([z,2.477],[z+.71*d,3.575],[z+.848*d,3.575],.119,teal,6);
    f.wedge([z,2.477],[z,2.689],[z+.848*d,3.575],.122,teal,6);
   }
  }
 }
 const south=plane('z',S,-1);
 bay(south,X,-13.75,h,3);bay(south,-11,0,h,4);
 south.face(-13.75,0,-11,h,0,stone,5);
 for(const x of [-13.548,-11.203])south.panel(x,1.852,.03,.13,3.68,teal,6);
 // A double pitched conservatory with clear glass and steel rafters.
 // The pitches are true geometry rather than a texture on a flat ceiling.
 const peak=5.115;
 for(let i=0;i<2;i++)for(const sign of [-1,1]){
  const x=-5.5-i*11,edge=x+sign*5.5,normal=[-sign*.245,-.969,0];
  const slope=(a,b,offset,c,m)=>g.quad([x,peak+offset,a],[edge,h+offset,a],[edge,h+offset,b],[x,peak+offset,b],normal,c,m);
  slope(n,S,0,glass,4);
  for(let j=0;j<=8;j++)slope(n+j*1.375-.058,n+j*1.375+.058,-.015,teal,6);
  if(sign===1)rect(x,peak-.109,(S+n)/2,.166,S-n,cream,5,down);
  for(const z of [n,S])plane('z',z,z===n?1:-1).wedge([edge,h-.034],[x,peak],[x,h-.034],0,glass,4);
 }
 // Rose canopy above each end bay. Trailing leaves stay above all swept
 // body paths and never appear in the collision grid as solid walls.
 for(const x of [-21.71,-.29])for(const j of [0,2,4]){
  const z=n+.314+j*2.585;
  g.b(x,3.029,z,.571,.116,.602,brass,6);
  fronds(g,x,3.074,z,.969,x+j);
  for(let k=0;k<9;k++){
   const a=.191+.267*k,w=.079+.093*Math.sin(a),b=x+.12*Math.cos(k*4),y=3.454-a*.403;
   const point=[b,y,z+.267*Math.sin(k*1.7)];
   g.tri(point,[b-w,y-.03,point[2]+w],[b,y-.307,point[2]+w],[0,0,1],k%2?0x2c6749:0x72ae4f,finish.leaf);
   g.tri(point,[b+w,y-.045,point[2]-w],[b,y-.307,point[2]+w],[0,0,1],k%3?0x548e39:0xb75057,finish.leaf);
  }
 }
 for(const cell of westIslands.slice(5)){
  const x=(cell[0]+cell[1])*T/2,z=12.375;
  const frames=rail(g,cell,.945,stone,teal);
  for(const [f,a,b] of frames){
   f.face(a+.19,.346,b-.19,.678,.017,teal,finish.crewel);
   f.panel((a+b)/2,.516,.039,1.46,.047,amber,1);
  }
  rect(x,.953,z,2.61,2.613,0x326044,finish.leaf);
  fronds(g,x,.957,z,2.014,x,true);
  for(const k of [-1,1]){
   fronds(g,x+.765*k,.957,z+.603*k,.856,x*.17+k);
   for(let j=0;j<3;j++){
    const a=x+.527*k+.269*Math.sin(j*2),b=z+.48*k+.412*Math.cos(j*2);
    const o=plane('z',b,k);
    o.panel(a,1.336,.001,.027,.728,0x3b813c,finish.leaf);
    o.ellipse(a,1.731,.131,.114,.01,j===1?0xffb361:0xea745f,1,7);
   }
  }
 }
 for(const x of [-20.625,-13.75,-1.375]){
  for(const sign of [-1,1])rect(x+sign*.812,.012,13.74,.053,10.978,brass,6);
 }
}

export function addWestHouse(g){
 crossing(g);sections(g);teaRoom(g);library(g);conservatory(g);
}
