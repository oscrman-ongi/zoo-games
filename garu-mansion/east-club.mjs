// The bridge, planted cut-through and pool club form a continuous 1F.
import {finish} from './estate-atlas.mjs';
import {clubWalls,clubTables,clubBenches} from './villa-plan.mjs';
const stone=0xf7f2e6,oak=0xb7845d,walnut=0x6b3f31,brass=0xd7a653,ink=0x172c34,
      sea=0x1e6265,blue=0x23536b,red=0x813047,velvet=0x571d31,lamp=0xffefba;
const down=[0,-1,0],sides=[-1,1];
// Roof undersides and wall panels are single sheets rather than stacked boxes.
export function eastClub(g){
 const {b,rect,slab,plane}=g;
 // A cross-passage between planters lets a pursuit switch sides mid-span.
 for(const [a,d] of [[46.75,55],[55,63.25]]){
  slab(a,d,0,2.75,.004,oak,3);
  slab(a,d,5.5,8.25,.004,0xd1c5ab,2);
  slab(a,d,0,2.75,3.21,walnut,3,down);
  slab(a,d,0,2.75,3.395,stone,5);
  for(const z of [.28,2.47])rect((a+d)/2,3.205,z,8.25,.052,lamp,1,down);
  for(const z of [.48,2.27])rect((a+d)/2,.009,z,8.25,.068,brass,6);
 }
 slab(55,57.75,2.75,5.5,.004,0xd1c5ab,2);
 for(const [a,d] of [[46.75,55],[57.75,63.25]]){
  const x=(a+d)/2;
  b(x,.49,4.125,d-a,.98,2.75,stone,5);
  b(x,1.01,4.125,d-a,.073,2.75,brass,6);
  b(x,1.44,4.125,d-a-.10,.82,2.65,0x28553e,finish.leaf);
  for(let j=0;j<4;j++){
   const u=a+(j+.5)*(d-a)/4;
   b(u,1.85,4.125,(d-a)/4-.09,.23+.29*(j%2),2.49,j%2?0x437349:0x5c8c57,finish.leaf);
   // Ranks of garden uplights in the stone parapet under the box hedge.
   for(const k of sides){
    const f=plane('z',4.125+1.375*k,k);
    f.panel(u,.528,.014,.97,.517,brass,6);
    f.panel(u,.528,.024,.92,.458,ink,6);
    for(let i=-1;i<=1;i++)f.panel(u,.51+i*.095,.028,.705,.042,lamp,1);
   }
  }
 }
 const north=plane('z',0,1);
 north.face(46.75,0,63.25,.32,0,stone,5);
 north.face(46.75,.32,63.25,3.21,0,[.48,.75,.88,.29],4);
 for(let j=0;j<=6;j++){
  const x=46.75+2.75*j;
  for(const z of [.054,2.687]){
   b(x,1.603,z,.102,3.21,.115,ink,6);
   plane('z',z,z<1?1:-1).panel(x,1.58,.061,.041,3.15,brass,6);
  }
  rect(x,3.157,1.375,.103,2.75,oak,3,down);
 }
 b(55,3.305,2.75,16.5,.193,.12,stone,5);
 // The pool on the other side of this parapet is in the public garden.
 b(55,.48,9.625,11,.96,2.75,stone,5);
 for(let j=0;j<8;j++){
  const x=49.5+(j+.5)*1.375;
  b(x,1.05,9.625,1.366,.43+.15*(j%3),2.71,j%2?0x558e55:0x366c50,finish.leaf);
 }
 for(let j=0;j<10;j++)rect(47.58+j*1.65,.012,6.875,1.54,1.86,j%2?stone:0xe8e2d3,5);
 // Pool-facing ribbon window and cantilevered white eaves.
 const west=plane('x',63.25,1),outside=plane('x',60.5,-1);
 west.face(2.75,0,5.5,3.26,.003,walnut,3);
 for(const f of [west,outside]){
  f.face(8.25,0,33,.64,0,stone,5);
  f.face(8.25,2.87,33,3.52,0,stone,5);
  f.face(8.25,2.87,33,2.94,.011,brass,6);
  f.face(8.25,.64,33,.73,.011,ink,6);
  for(let i=0;i<=9;i++)f.panel(8.25+i*2.75,1.78,.008,.093,2.22,ink,6);
 }
 west.face(8.25,.64,33,2.87,0,[.36,.66,.78,.32],4);
 west.face(22,0,24.75,3.22,.018,velvet,7);
 slab(60.5,63.25,8.25,33,.633,oak,3);
 slab(60.5,63.25,8.25,33,2.872,ink,6,down);
 for(const z of [8.25,33])plane('z',z,z>10?1:-1).face(60.5,0,63.25,3.52,0,stone,5);
 for(let j=0;j<3;j++){
  const a=j*11,d=a+11,mid=(a+d)/2;
  const left=j?59.7:63.25;
  slab(left,82.5,a,d,3.52,stone,5);
  plane('x',left,-1).face(a,3.23,d,3.52,0,stone,5);
  if(j)slab(left,63.25,a,d,3.23,stone,5,down);
  slab(63.25,82.5,a,d,0,[stone,oak,velvet][j],[5,3,7][j]);
  slab(63.25,82.5,a,d,3.234,j===2?ink:stone,0,down);
  const right=plane('x',82.5,-1);
  right.face(a,0,d,3.52,0,j===2?velvet:walnut,j===2?7:3);
  for(let i=0;i<9;i++)right.panel(a+(i+.5)*11/9,1.6,.01,.042,3.19,brass,6);
  for(const x of [64.625,72.875,81.125]){
   rect(x,3.208,mid,.09,10.68,lamp,1,down);
   for(const s of sides)rect(x+s*1.22,.012,mid,.056,11,brass,6);
  }
 }
 north.face(63.25,0,82.5,3.5,0,sea,7);
 for(let i=0;i<7;i++){
  const x=64.625+i*2.75;
  north.panel(x,1.62,.009,2.59,2.8,oak,3);
  north.panel(x,1.62,.017,2.43,2.66,ink,finish.crewel);
  north.panel(x,1.62,.029,.075,1.63,lamp,1);
  for(const k of sides){
   north.wedge([x+k*.09,.79],[x+k*.09,2.424],[x+k*.388,1.61],.035,brass,6);
   north.wedge([x+k*.164,.79],[x+k*.214,.79],[x+k*.857,1.616],.035,brass,6);
  }
 }
 for(const [l,r,a,d] of clubWalls){
  const x=(l+r)*1.375,z=(a+d)*1.375,w=(r-l)*2.75,h=(d-a)*2.75;
  b(x,1.619,z,w,3.238,h,a===8?velvet:sea,7);
  b(x,.117,z,w+.04,.23,h+.04,brass,6);
  for(const s of sides){
   const f=plane('z',z+s*h/2,s);
   f.panel(x,1.78,.01,w-.42,2.35,oak,3);
   f.panel(x,1.78,.017,w-.57,2.20,ink,finish.crewel);
   for(const k of sides)f.panel(x+k*(w/2-.38),1.78,.024,.063,1.97,lamp,1);
   if(w>3){
    // The club sign has two wings of hammered brass inlay.
    for(const k of sides)for(let i=0;i<4;i++){
     const a=x+k*(.90+.128*i),y=1.718+(.184*i-.264);
     f.wedge([a,y],[x+k*2.163,y+.375],[a,y+.105],.038,i%2?brass:0xb7814a,6);
    }
   }else if(a!==5){
    // A fluted cast shell on the entry piers echoes the salon lid.
    for(let j=-5;j<=5;j++){
     const pt=(a,r)=>[x+.956*Math.sin(a)*r,1.382+1.164*r*Math.cos(a)];
     const ang=j*.24;
     f.wedge(pt(ang,.132),pt(ang-.1,1),pt(ang+.1,1),.05,j%2?0xb87948:brass,6);
    }
    f.ellipse(x,1.384,.188,.186,.061,lamp,1,12);
    f.ellipse(x,1.384,.127,.127,.064,sea,6,10);
   }
  }
 }
 billiards(g);
 cinema(g);
}

function billiards({b,rect,disc,plane,tri,quad}){
 // Recessed cue racks sit flush against the two sides of the central pier.
 for(const k of sides){
  const f=plane('x',72.875+k*1.375,k);
  f.panel(16.5,1.693,.012,4.679,2.398,brass,6);
  f.panel(16.5,1.693,.021,4.541,2.283,walnut,3);
  f.panel(16.5,1.693,.029,4.417,2.173,ink,finish.crewel);
  for(let j=-4;j<=4;j++){
   const z=16.5+.379*j;
   f.panel(z,1.669,.062,.046,1.771,0xe4c08b,3);
   f.panel(z,1.012,.072,.066,.443,j%2?red:sea,6);
   f.panel(z,1.242,.084,.063,.038,brass,6);
   f.panel(z,2.535,.074,.049,.059,stone,5);
  }
  for(const y of [.83,2.187])f.panel(16.5,y,.096,3.91,.063,brass,6);
 }
 for(const [i,{x,z,collisionWidth:w,collisionDepth:d}] of clubTables.entries()){
  const felt=i?0x18674c:0x187285;
  rect(x,.016,z,5.08,3.68,i?0x17393c:0x1d3040,finish.crewel);
  for(const k of sides){
   rect(x,.02,z+k*1.734,4.874,.02,brass,7);
   rect(x+k*2.437,.02,z,.02,3.468,brass,7);
  }
  for(const k of sides){
   b(x+k*1.24,.385,z,.357,.77,1.42,walnut,3);
   b(x+k*1.24,.127,z,.397,.09,1.45,brass,6);
   b(x+k*1.04,2.939,z,.038,.599,.038,brass,6);
  }
  b(x,.763,z,w,.247,d,walnut,3);
  b(x,.816,z,w+.006,.032,d+.006,brass,6);
  rect(x,.89,z,w-.22,d-.22,felt,finish.felt);
  for(const k of sides){
   b(x,.917,z+k*.912,w,.061,.126,oak,3);
   b(x+k*1.697,.917,z,.126,.061,1.71,oak,3);
   for(const j of [-1,0,1]){
    disc(x+j*1.615,.953,z+k*.838,.115,brass,6,10);
    disc(x+j*1.615,.956,z+k*.838,.088,0x0e151d,0,10);
   }
   const edge=plane('z',z+k*(d*.5+.008),k);
   edge.panel(x,.739,.005,2.978,.068,ink,finish.lacquer);
   for(const j of sides){
    edge.panel(x+j*1.556,.782,.008,.252,.24,brass,6);
    edge.panel(x+j*1.556,.777,.012,.125,.14,walnut,3);
   }
   for(let j=-2;j<=2;j++)edge.panel(x+j*.251,.737,.008,.033,.041,brass,6);
   for(let j=-3;j<=3;j++)rect(x+j*.39,.951,z+k*.912,.025,.025,stone,5);
  }
  b(x,2.554,z,2.69,.172,.576,ink,6);
  rect(x,2.463,z,2.58,.479,lamp,1,down);
  for(const k of sides){
   const f=plane('z',z+k*.288,k);
   f.panel(x,2.582,.006,2.592,.022,brass,6);
   for(let j=-5;j<=5;j++)f.panel(x+j*.232,2.523,.009,.126,.043,lamp,1);
  }
  for(const [u,v,col] of [[-.78,-.09,stone],[.17,.4,0xdb4344],[.51,-.16,brass],[.66,-.25,ink],[.67,-.061,0xde7e2b]]){
   // Faceted spheres with a dark contact ellipse and a travelling
   // softbox highlight. All ten balls share the existing static batch.
   const X=x+u,Z=z+v,top=[X,1.044,Z],base=[X,.891,Z];
   const ring=(j,r,h)=>[X+r*Math.cos(j*Math.PI/4),h,Z+r*Math.sin(j*Math.PI/4)];
   disc(X+.018,.895,Z+.033,.109,i?0x0c4635:0x0b4055,0,8,.081);
   for(let j=0;j<8;j++){
    const a=(j+.5)*Math.PI/4,U=Math.cos(a),V=Math.sin(a);
    const q=ring(j,.077,.966),r=ring(j+1,.077,.966),a1=ring(j,.051,1.021),b1=ring(j+1,.051,1.021);
    const u0=ring(j,.052,.911),v0=ring(j+1,.052,.911);
    tri(base,u0,v0,[U*.48,-.87,V*.48],col,6);
    quad(u0,v0,r,q,[U*.903,-.429,V*.903],col,6);
    quad(q,r,b1,a1,[U*.93,.365,V*.93],col,6);
    tri(top,a1,b1,[U*.34,.943,V*.34],col,6);
   }
   rect(X-.013,1.045,Z-.015,.029,.019,stone,1);
  }
 }
 // Brass-edged emblems on the flanking walls of the billiard room.
 for(const z of [11,22])for(const x of [68.75,77]){
  const f=plane('z',z,z===11?1:-1);
  f.ellipse(x,1.7,.87,.87,.026,brass,6,14);
  f.ellipse(x,1.7,.77,.77,.032,sea,7,14);
  for(const [u,v,c] of [[0,1.95,brass],[-.26,1.52,stone],[.26,1.52,red]])
   f.ellipse(x+u,v,.22,.22,.044,c,6,10);
 }
}

function cinema({b,plane,rect,slab}){
 const x=72.875,f=plane('z',33,-1),outside=plane('z',35.75,1);
 f.face(63.25,0,82.5,3.52,0,velvet,7);
 outside.face(60.5,0,82.5,3.52,0,stone,5);
 outside.panel(71.5,1.725,.015,20.45,2.388,walnut,3);
 for(let j=0;j<13;j++)outside.panel(61.98+j*1.58,1.725,.032,.132,2.384,brass,6);
 plane('x',60.5,-1).face(33,0,35.75,3.52,0,stone,5);
 slab(60.5,82.5,33,35.75,3.52,stone,5);
 // The film is an in-world picture with its own material and true
 // perspective under oblique views. The art is drawn once, not per frame.
 f.panel(x,1.77,.053,8.398,2.91,brass,6);
 f.panel(x,1.77,.063,8.31,2.81,ink,6);
 f.panel(x,1.77,.082,8.03,2.50,stone,finish.screen);
 rect(x,.018,27.5,2.508,10.88,0x46122d,finish.crewel);
 for(const s of sides){
  f.panel(x+s*6.06,1.595,.117,3.51,3.18,0x923044,finish.drape);
  f.panel(x+s*4.251,1.62,.138,.043,2.94,lamp,1);
  f.panel(x+s*7.99,1.62,.138,.043,2.94,lamp,1);
  rect(x+s*1.211,.022,27.5,.062,10.88,brass,6);
  rect(x+s*1.124,.022,27.5,.015,10.88,brass,6);
  // Gilded stepped coves with an amber strip recessed in the ceiling.
  for(let i=0;i<3;i++){
   const u=x+s*(2.38+i*1.974);
   rect(u,3.167,27.5,1.472,10.76,0x302233,7,down);
   for(const k of sides)rect(u+k*.756,3.141,27.5,.033,10.76,brass,6,down);
   for(let j=0;j<5;j++)rect(u,3.123,22.92+j*2,.224,.132,lamp,1,down);
  }
 }
 for(const {x,z,collisionWidth:w,collisionDepth:d} of clubBenches){
  b(x,.28,z+.086,w,.512,d-.172,red,7);
  b(x,.569,z-.393,w,1.08,.254,velvet,7);
  for(let i=0;i<4;i++){
   const xx=x+(i-1.5)*1.08;
   b(xx,.842,z-.303,.963,.571,.266,red,7);
   const back=plane('z',z-.522,-1);
   back.panel(xx,.634,.013,.992,.923,0x75223d,7);
   back.panel(xx,.679,.021,.863,.676,0x5f1733,7);
   back.panel(xx,.921,.028,.754,.026,brass,6);
   back.panel(xx,.962,.028,.754,.012,brass,6);
   back.panel(xx,.482,.026,.657,.278,0x471828,finish.crewel);
   back.panel(xx,.631,.032,.664,.021,0xb38658,6);
   back.panel(xx,.206,.021,.439,.036,ink,6);
   back.panel(xx,.206,.025,.209,.022,lamp,1);
   b(xx-.485,.575,z+.11,.109,.15,.711,walnut,3);
   rect(xx-.485,.657,z+.11,.063,.61,brass,6);
  }
  rect(x,.02,z+.571,w,.06,lamp,1);
 }
}
