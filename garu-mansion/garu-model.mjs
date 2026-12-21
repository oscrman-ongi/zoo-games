// ガルおじ — native, dependency-free mesh port of the supplied 「ガルおじ 3Dモデル.html」.
// Original ratios and profile points in model units (+Z = nose, Y = up). The face
// is the contour of the embedded 335x250 image, triangulated into the skull;
// there is no floating decal, depth bias, external texture or viewer runtime.
import {duelPose} from './duel-rig.mjs';
import {guardPose} from './guard-track.mjs';
import {garuHeight} from './garu-floors.mjs';
import {inspectionPose} from './stealth.mjs';
const {sin,cos,PI,hypot}=Math, TAU=2*PI;
const FUR=0, INK=1, IRIS=2, RED=3, TRIM=4, MARK=5, GOLD=6;
const shades=[0xed8b22,0x2a1307,0xffd274,0xe54a24,0x4e2313,0xe21c16,0xffcf62];
const modes=[8,0,1,8,8,1,1];
function rgba(n){return [(n>>16&255)/255,(n>>8&255)/255,(n&255)/255,1];}
const palette=shades.map(rgba);
const angry=palette.slice();angry[FUR]=rgba(0xf27721);angry[IRIS]=rgba(0xff7c47);
const vec=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const f=hypot(...a)||1; return a.map(x=>x/f);};
const add=(a,b,s=1)=>a.map((x,i)=>x+b[i]*s);
const around=(n,fn)=>Array.from({length:n},(_,i)=>fn(i*TAU/n,i));
const part=()=>({v:[],f:[]});
function vertex(p,pos,normal){
 const i=p.v.length/6;
 p.v.push(...pos,...unit(normal));
 return i;
}
function triangle(p,a,b,c,color=FUR){
 const v=p.v;
 const pos=i=>v.slice(i*6,i*6+3), normal=i=>v.slice(i*6+3,i*6+6);
 const n=cross(vec(pos(b),pos(a)),vec(pos(c),pos(a)));
 if(dot(n,n)<1e-20) return;
 if(dot(n,add(add(normal(a),normal(b)),normal(c)))<0)[b,c]=[c,b];
 // Keep the vertex with the most face-like normal first for flat-shade fallbacks.
 const d=dot(n,normal(a)),e=dot(n,normal(b)),f=dot(n,normal(c));
 if(Math.abs(e)>Math.abs(d)&&Math.abs(e)>Math.abs(f))[a,b,c]=[b,c,a];
 else if(Math.abs(f)>Math.abs(d))[a,b,c]=[c,a,b];
 p.f.push(a,b,c,color);
}
function bridge(p,a,b,color=FUR){
 for(let i=0;i<a.length;i++){
  const j=(i+1)%a.length;
  triangle(p,a[i],a[j],b[i],color);
  triangle(p,b[i],a[j],b[j],color);
 }
}
// A zipper bridge lets the outline of the head use more vertices than its poles.
function zip(p,a,b){
 let i=0,j=0;
 const m=a.length,n=b.length;
 while(i<m||j<n){
  if((i+1)*n<=(j+1)*m){triangle(p,a[i%m],a[(i+1)%m],b[j%n]);i++;}
  else {triangle(p,a[i%m],b[(j+1)%n],b[j%n]);j++;}
 }
}
function cap(p,ring,pole,color=FUR){
 ring.forEach((k,i)=>triangle(p,k,ring[(i+1)%ring.length],pole,color));
}
function oval(p,center,r,n,steps,color=FUR){
 const at=(x,y,z)=>vertex(p,add(center,[r[0]*x,r[1]*y,r[2]*z]),[x/r[0],y/r[1],z/r[2]]);
 let past=null;
 for(let i=1;i<steps;i++){
  const t=(i/steps-.5)*PI;
  const ring=around(n,a=>at(cos(t)*cos(a),sin(t),cos(t)*sin(a)));
  if(!past)cap(p,ring,at(0,-1,0),color);else bridge(p,past,ring,color);
  past=ring;
 }
 cap(p,past,at(0,1,0),color);
}
// Tapered solids have welded seams and capped ends, including the tail tip.
function tube(p,points,r0,r1,n,color=FUR){
 let prev;
 const last=points.length-1;
 const anchor=Math.abs(points[0][2]-points[last][2])>.5?[1,0,0]:[0,0,1];
 let length=0; const dist=points.map((v,i)=>i?(length+=hypot(...vec(v,points[i-1]))):0);
 for(let i=0;i<=last;i++){
  const p0=points[i], tangent=unit(vec(points[Math.min(last,i+1)],points[Math.max(0,i-1)]));
  const u=unit(cross(anchor,tangent)),v=cross(tangent,u),r=r0+(r1-r0)*dist[i]/length;
  const ring=around(n,a=>{
   const dir=add(u.map(x=>x*cos(a)),v,sin(a));
   return vertex(p,add(p0,dir,r),add(dir,tangent,(r0-r1)/length));
  });
  if(prev)bridge(p,prev,ring,color);
  if(i===0||i===last){
   const normal=i===0?tangent.map(x=>-x):tangent;
   const flat=ring.map(j=>vertex(p,p.v.slice(j*6,j*6+3),normal));
   for(let j=1;j<flat.length-1;j++)triangle(p,flat[0],flat[j],flat[j+1],color);
  }
  prev=ring;
 }
}
function stroke(p,pts,width,axis,normal,color=INK){
 let prev;
 for(let i=0;i<pts.length;i++){
  const r=width*(i===0||i===pts.length-1?.65:1);
  const pair=[-r,r].map(d=>vertex(p,add(pts[i],axis,d),normal));
  if(prev){
   triangle(p,prev[0],prev[1],pair[0],color);
   triangle(p,pair[0],prev[1],pair[1],color);
  }
  prev=pair;
 }
}
function torso(){
 const b=part();
 // Original pear-shaped lathe. Its throat eases 10% narrower front-to-back.
 const profile=[[0,0],[.20,.01],[.295,.06],[.355,.20],[.39,.38],[.375,.55],[.33,.70],[.295,.84],[.272,.98],[.255,1.10],[.225,1.20],[0,1.26]];
 const rings=profile.map(([r,h])=>{
  const y=h*.82, q=Math.min(1,Math.max(0,(y-.52)/.34));
  return [r*1.08,.16+y,r*1.08*(1-.1*q*q*(3-2*q))];
 });
 let past;
 // The last two throat rings are buried inside the head.
 for(let i=1;i<rings.length-3;i++){
  const [w,h,d]=rings[i],[dw,dh,dd]=vec(rings[i+1],rings[i-1]);
  const ring=around(12,a=>vertex(b,[w*cos(a),h,d*sin(a)],
    [d*dh*cos(a),-dw*d*cos(a)**2-dd*w*sin(a)**2,w*dh*sin(a)]));
  if(past)bridge(b,past,ring);
  else cap(b,ring,vertex(b,rings[0],[0,-1,0]));
  past=ring;
 }
 cap(b,past,vertex(b,rings.at(-1),[0,1,0]));
 return b;
}
// Scaled XY coordinates on the input sphere (1 unit = 1e-5). The first
// 18 vertices are a shared ring. All three triangle lists share vertices.
const FACE_XY = [
  34300,0,32231,11731,26275,22048,17150,29705,5956,33779,-5956,33779,-17150,29705,-26275,22048,
  -32231,11731,-34300,0,-32231,-11731,-26275,-22048,-17150,-29705,-5956,-33779,5956,-33779,17150,-29705,
  26275,-22048,32231,-11731,11706,19928,12395,19670,12647,18434,9499,9558,9263,7727,9686,6585,
  19053,9651,26174,12683,27344,12668,28018,11944,26824,9833,27666,4775,26386,-1127,24098,-4736,
  19672,-7505,15955,-7797,12383,-6294,9671,-3625,7637,983,7100,4045,7591,10792,9134,15685,
  -14290,19686,-12522,18402,-8143,10732,-6744,6684,-6253,1149,-7746,-3797,-10036,-6677,-13781,-8714,
  -17300,-9037,-21524,-7506,-24263,-5101,-25593,-3140,-27247,2362,-27079,8120,-28144,10092,-27446,10791,
  -25719,10792,-9732,6824,-9458,7412,-10009,9215,-14738,18449,3780,14850,4595,13757,3077,8124,
  3114,5745,4948,1922,4807,1380,3709,978,2467,1742,1376,3724,996,7924,2054,12610,
  2894,14377,-953,-8418,1813,-8661,3737,-9720,3612,-12103,825,-15574,2759,-18076,4698,-19148,
  8893,-20194,13343,-18663,15716,-16632,15069,-14906,15926,-14166,20124,-15937,20406,-17268,19718,-17976,
  17810,-17665,15377,-20117,10702,-22134,8017,-22376,4249,-21570,-135,-18599,-2773,-20532,-6038,-21850,
  -9614,-22134,-12934,-21331,-15873,-19390,-16818,-17502,-16351,-16158,-15366,-16421,-12924,-18651,-10720,-19440,
  -7382,-19710,-5036,-19075,-2232,-17232,-1546,-15574,-4107,-12345,-4271,-9701,-3721,-9086,24138,9037,
  24714,8874,25143,7639,25395,3574,24419,-230,22808,-2866,20508,-4764,17471,-5599,14713,-5007,
  12132,-3168,10349,-230,9607,3543,14514,5179,16096,1812,17524,1192,18587,1419,20350,3651,
  20792,7542,-24871,7755,-16455,5451,-15729,1865,-13883,207,-11608,831,-10856,1722,-10403,3874,
  -8743,3539,-8764,-279,-10262,-3766,-12664,-5797,-15068,-6613,-18586,-6293,-21655,-4494,-23785,-1685,
  -24689,740,-25223,3805,18400,16600,-4600,24900,4600,24900,11073,13996,14369,8118,7345,7418,
  -17726,8808,-13729,7816,-12374,13832,
];
const FACE_FUR = [
  6,7,40,147,6,40,2,3,146,148,3,4,11,49,10,13,94,95,5,6,147,25,2,146,
  1,29,0,99,49,11,17,86,16,87,15,16,87,89,15,86,87,16,96,13,95,13,96,12,
  96,97,12,44,73,68,73,67,68,69,44,68,18,3,148,39,18,148,72,148,147,8,55,7,
  55,56,7,25,26,2,26,1,2,1,26,27,29,30,0,30,17,0,30,31,17,99,100,49,
  49,50,10,85,86,17,31,85,17,32,85,31,85,32,84,89,90,15,15,90,14,102,47,101,
  47,100,101,97,98,12,98,11,12,98,99,11,34,35,75,67,35,66,73,74,67,35,74,75,
  74,35,67,149,21,150,3,19,146,18,19,3,61,39,148,72,61,148,53,8,9,52,53,9,
  154,60,152,152,60,56,7,60,40,56,60,7,43,69,70,69,43,44,41,147,40,149,24,146,
  24,149,150,24,25,146,51,52,9,10,51,9,50,51,10,33,34,84,32,33,84,87,88,89,
  76,34,75,94,92,93,92,13,14,92,94,13,47,48,100,100,48,49,107,108,106,108,105,106,
  105,108,104,108,103,104,108,47,102,103,108,102,47,108,46,108,109,46,45,73,44,35,36,66,
  64,65,37,36,65,66,65,36,37,20,149,146,19,20,146,54,55,8,53,54,8,42,43,70,
  42,72,147,41,42,147,28,1,27,28,29,1,76,79,80,79,76,78,76,77,78,90,91,14,
  91,92,14,45,110,73,109,110,46,110,45,46,64,151,63,151,64,37,151,38,63,61,62,39,
  62,38,39,38,62,63,71,42,70,42,71,72,82,83,81,34,83,84,76,83,34,81,83,80,
  83,76,80,21,22,150,22,23,150,59,57,58,59,153,57,153,154,152,153,59,154,148,5,147,
  5,148,4,
];

const FACE_INK = [
  106,94,93,107,106,93,152,56,129,104,96,95,105,94,106,94,105,95,105,104,95,26,25,27,
  100,99,101,30,116,31,85,87,86,81,90,89,90,81,80,102,98,97,99,98,101,98,102,101,
  103,96,104,103,102,97,96,103,97,70,64,63,69,64,70,64,69,68,56,53,129,55,53,56,
  53,145,129,53,52,145,60,41,40,41,60,154,114,30,29,52,144,145,51,50,143,144,51,143,
  51,144,52,117,118,32,117,32,31,116,117,31,118,33,32,88,85,84,85,88,87,74,76,75,
  76,74,73,92,78,93,139,47,46,47,139,140,50,142,143,142,50,49,141,142,49,48,141,49,
  141,48,140,48,47,140,73,108,107,137,45,44,127,124,126,124,125,126,120,35,34,35,120,121,
  36,35,121,122,36,121,36,122,37,127,123,124,123,127,128,123,24,150,24,123,128,122,23,37,
  23,123,150,123,23,122,65,64,68,67,65,68,65,67,66,149,20,39,20,18,39,20,19,18,
  38,149,39,149,38,21,54,53,55,42,41,154,115,116,30,114,115,30,25,28,27,112,28,25,
  113,114,29,28,113,29,113,28,112,111,24,128,111,112,25,24,111,25,82,88,84,82,81,89,
  88,82,89,92,79,78,77,107,93,78,77,93,77,73,107,77,76,73,91,90,80,79,91,80,
  91,79,92,138,45,137,138,139,46,45,138,46,110,108,73,108,110,109,119,120,34,33,119,34,
  119,33,118,23,151,37,38,151,21,62,61,72,71,70,63,62,71,63,71,62,72,83,82,84,
  132,133,131,136,137,44,43,136,44,135,130,131,130,152,129,42,58,43,151,22,21,22,151,23,
  134,135,131,133,134,131,57,136,43,58,57,43,136,57,135,59,42,154,59,58,42,153,130,135,
  57,153,135,130,153,152,
];

const FACE_IRIS = [
  141,132,131,132,141,140,124,122,121,144,143,131,117,116,126,139,132,140,143,142,131,142,141,131,
  127,114,128,125,117,126,117,125,118,120,124,121,123,122,124,127,115,114,116,115,126,115,127,126,
  114,113,128,113,111,128,111,113,112,139,138,132,119,125,124,120,119,124,125,119,118,138,133,132,
  133,138,137,130,144,131,144,130,145,145,130,129,134,136,135,134,133,137,136,134,137,
];
function skull(){
 const p=part(), R=.46;
 function at(x,y,z){
  const flat=z>.24;
  return vertex(p,[x*1.03,y*.96,(flat?.24+(z-.24)*.7:z)*.88],
   [x/1.03,y/.96,z/(.88*(flat?.7:1))]);
 }
 for(let i=0;i<FACE_XY.length;i+=2){
  const x=FACE_XY[i]*1e-5, y=FACE_XY[i+1]*1e-5;
  at(x,y,Math.sqrt(R*R-x*x-y*y));
 }
 for(const [list,material] of [[FACE_FUR,FUR],[FACE_INK,INK],[FACE_IRIS,IRIS]]){
  for(let i=0;i<list.length;i+=3)triangle(p,list[i],list[i+1],list[i+2],material);
 }
 let previous=around(18,(_,i)=>i);
 for(const [a,n] of [[Math.acos(.24/R),22],[1.29,26],[PI/2,26],[1.87,22],[2.17,18],[2.49,14],[2.80,8]]){
  const ring=around(n,t=>at(R*sin(a)*cos(t),R*sin(a)*sin(t),R*cos(a)));
  zip(p,previous,ring);previous=ring;
 }
 cap(p,previous,at(0,0,-R));
 return p;
}
function ear(side){
 const p=part();
 // Four source cubics; rounded leaf cross-section replacing the dense bevel.
 const path=[[0,0],[.104,.020],[.149,.160],[.126,.310],[.108,.430],[.041,.520],[0,.560]];
 const points=[];
 for(let i=0;i<2;i++){
  for(let j=0;j<4;j++){
   const t=j*.25,q=1-t,k=i*3;
   points.push([0,1].map(a=>path[k][a]*q**3+3*path[k+1][a]*q*q*t+3*path[k+2][a]*q*t*t+path[k+3][a]*t**3));
  }
 }
 points.push(path[6]);
 points.push(...points.slice(1,-1).reverse().map(([x,y])=>[-x,y]));
 const count=points.length;
 const edging=points.map((v,i)=>{
  const before=points[(i+count-1)%count],after=points[(i+1)%count];
  return unit([after[1]-before[1],before[0]-after[0],0]);
 });
 const rim=points.map(([x,y],i)=>vertex(p,add([x,y,0],edging[i],.028),edging[i]));
 for(const d of [-1,1]){
  const inner=points.map(([x,y],i)=>vertex(p,[x,y,d*.055],add([0,0,d],edging[i],.30)));
  bridge(p,rim,inner);cap(p,inner,vertex(p,[0,.25,d*.064],[0,0,d]));
 }
 stroke(p,[[-side*.047,.07,.061],[-side*.060,.20,.066],[-side*.056,.28,.066],[-side*.042,.35,.063],[-side*.01,.44,.060]],.008,[1,0,0],[0,0,1]);
 return p;
}
function arm(side){
 const p=part(), s=side;
 const path=[[0,0,0],[.10*s,-.020,.006],[.20*s,-.058,.013],[.30*s,-.09,.020],[.40*s,-.084,.027],[.495*s,-.048,.032]];
 tube(p,path,.091,.065,7);
 if(s<0){
  oval(p,[-.575,-.042,.036],[.112,.1064,.112],8,5);
  for(const u of [-.032,.032]){
   const points=[.066,.036,.003,-.026].map((v,i)=>{
    const x=u*(i===1||i===2?.78:1);
    return [-.575+x,v-.042,.036+.112*Math.sqrt(1-(x/.112)**2-(v/.1064)**2)+.001];
   });
   stroke(p,points,.0065,[1,0,0],[0,0,1]);
  }
 }else{
  // Reinstate the single oxblood glove from the supplied reference artwork.
  tube(p,[[.430,-.07,.028],[.516,-.042,.04]],.108,.122,8,TRIM);
  oval(p,[.625,.020,.105],[.194,.205,.20],12,6,RED);
 }
 return p;
}
function leg(s){
 // Loft the original ellipsoidal thigh and long flattened foot together.
 // Adjacent rings share vertices through the ankle, even at full stride.
 const p=part();
 // y, center x, center z, half width, half depth
 const profile=[
  [-.350,.105,.132,0,0],[-.348,.105,.132,.131,.233],[-.309,.104,.140,.174,.295],
  [-.272,.097,.130,.155,.247],[-.246,.060,.043,.117,.143],
  [-.176,.034,.004,.159,.171],[-.046,.010,0,.196,.207],[.093,-.012,0,.163,.175],[.20,-.03,0,0,0]
 ];
 const at=(i,a)=>{
  const [y,x,z,w,d]=profile[i];
  return [x*s+w*cos(a),y,z+d*sin(a)];
 };
 let prev;
 for(let i=1;i<profile.length-1;i++){
  const ring=around(10,a=>{
   const [, , ,w,d]=profile[i];
   const along=vec(at(i+1,a),at(i-1,a));
   return vertex(p,at(i,a),cross(along,[-w*sin(a),0,d*cos(a)]));
  });
  if(prev)bridge(p,prev,ring);
  else cap(p,ring,vertex(p,at(0,0),[0,-1,0]));
  prev=ring;
 }
 cap(p,prev,vertex(p,at(profile.length-1,0),[0,1,0]));
 for(const dx of [-.055,.055]){
  stroke(p,[[s*.100+dx,-.269,.327],[s*.097+dx,-.271,.366],[s*.104+dx,-.298,.404]],
     .006,[1,0,0],[0,.89,.44]);
 }
 return p;
}
function tail(){
 const p=part();
 const key=[[0,0,0],[0,-.03,-.30],[0,.03,-.55],[0,.16,-.72],[0,.34,-.8]],curve=[];
 for(let i=0;i<4;i++){
  const [a,b,c,d]=[key[Math.max(0,i-1)],key[i],key[i+1],key[Math.min(4,i+2)]];
  curve.push(b,b.map((v,j)=>(9*v+9*c[j]-a[j]-d[j])/16));
 }
 curve.push(key[4]);
 tube(p,curve,.125,.015,7);
 return p;
}
function flare(){
 const p=part();
 // Four raised corners, matching his 💢 reaction.
 for(const x of [-1,1])for(const y of [-1,1]){
  const rows=[[[.068,.009],[.064,.025]],[[.026,.026],[.038,.038]],[[.009,.068],[.025,.064]]];
  let prior;
  for(const row of rows){
   const ring=row.map(([u,v])=>vertex(p,[x*u,y*v,0],[0,0,1]));
   if(prior){triangle(p,prior[0],prior[1],ring[0],MARK);triangle(p,ring[0],prior[1],ring[1],MARK);}
   prior=ring;
  }
 }
 return p;
}
function star(){
 const p=part(), edge=around(10,(a,i)=>{
  const r=i%2?.037:.082;
  return vertex(p,[r*sin(a),r*cos(a),0],[sin(a),cos(a),0]);
 });
 cap(p,edge,vertex(p,[0,0,.025],[0,0,1]),GOLD);
 cap(p,edge,vertex(p,[0,0,-.025],[0,0,-1]),GOLD);
 return p;
}
// Immutable indexed geometry, one reusable skinning buffer per rigid part.
function bake(p,occlusion=null){
 p.v=new Float32Array(p.v);
 p.f=new Uint16Array(p.f);
 p.tmp=new Float32Array(p.v.length);
 p.shade=new Float32Array(p.v.length/6);
 for(let i=0;i<p.shade.length;i++){
  p.shade[i]=occlusion?occlusion(p.v[6*i],p.v[6*i+1],p.v[6*i+2]):1;
 }
 return p;
}
// Soft contact shading baked once at the chin, ears, wrists and hips.
const ramp=v=>Math.max(0,Math.min(1,v));
const body=bake(torso(),(x,y)=>1-.22*ramp((y-.67)/.24)-.08*ramp((.45-y)/.22));
const head=bake(skull()),tailMesh=bake(tail(),(x,y,z)=>1-.17*ramp((.30+z)/.24));
const spark=bake(star()),anger=bake(flare());
const sides=[-1,1].map(s=>({
 s,ear:bake(ear(s),(x,y)=>1-.16*ramp(1-y/.35)),
 arm:bake(arm(s),x=>1-.22*ramp(1-Math.abs(x)/.25)),
 leg:bake(leg(s),(x,y)=>1-.15*ramp((y+.18)/.21)*ramp((.13-x*s)/.20))
}));
// Rigid frame: row-major rotation + translation; uniform scale is kept
// separate so that interpolation never skews the analytical unit normals.
function frame(p,x,y,z,rx=0,ry=0,rz=0,k=1){
 const X=cos(rx),u=sin(rx),Y=cos(ry),v=sin(ry),Z=cos(rz),w=sin(rz);
 const b=[Y*Z,-Y*w,v,x, X*w+u*v*Z,X*Z-u*v*w,-u*Y,y, u*w-X*v*Z,u*Z+X*v*w,X*Y,z,k];
 if(!p)return b;
 const a=[];
 for(let i=0;i<12;i+=4){
  for(let j=0;j<3;j++)a[i+j]=p[i]*b[j]+p[i+1]*b[4+j]+p[i+2]*b[8+j];
  a[i+3]=p[i+3]+p[12]*(p[i]*x+p[i+1]*y+p[i+2]*z);
 }
 a[12]=p[12]*k;
 return a;
}
function position(a,x,y,z){
 return [0,4,8].map(i=>a[i+3]+a[12]*(a[i]*x+a[i+1]*y+a[i+2]*z));
}
function draw(mesh,p,a,colors){
 const v=p.v,f=p.f,b=p.tmp,k=a[12];
 for(let i=0;i<v.length;i+=6){
  const x=v[i]*k,y=v[i+1]*k,z=v[i+2]*k,nx=v[i+3],ny=v[i+4],nz=v[i+5];
  b[i]  =a[0]*x+a[1]*y+a[2]*z+a[3];
  b[i+1]=a[4]*x+a[5]*y+a[6]*z+a[7];
  b[i+2]=a[8]*x+a[9]*y+a[10]*z+a[11];
  b[i+3]=a[0]*nx+a[1]*ny+a[2]*nz;
  b[i+4]=a[4]*nx+a[5]*ny+a[6]*nz;
  b[i+5]=a[8]*nx+a[9]*ny+a[10]*nz;
 }
 // Mesh.smooth format, but no per-vertex temporary arrays or spread calls.
 const out=mesh.a;
 for(let i=0;i<f.length;i+=4){
  const m=f[i+3],c=colors[m];
  for(let j=i;j<i+3;j++){
   const u=f[j]*6,ao=p.shade[f[j]];
   out.push(b[u],b[u+1],b[u+2],b[u+3],b[u+4],b[u+5],c[0]*ao,c[1]*ao,c[2]*ao,1,modes[m]);
  }
 }
}
// n.yaw=0 looks down -Z in the estate. The return value is the world-space
// bare-hand socket, so that a separately rendered prop stays attached in motion.
export function addGaruModel(mesh,n,t=0,combat=null,guard=guardPose(n,combat),reduced=false){
 if(!n||n.state==='away')return null;
 const collapse=n.state==='stun'&&combat?.beat?.kind==='guardBreak'?ramp((combat.beat.age-.14)/.31):1;
 const fall=collapse*collapse*(3-2*collapse);
 const down=n.state==='stun'&&fall>0||n.state==='defeated';
 const pose=down?null:duelPose(combat,reduced);
 const idle=n.state==='idle',chase=n.state==='chase', rage=!!n.rage&&!down, colors=rage?angry:palette;
 const stage=combat?.stage, progress=ramp(combat?.progress||0);
 const wind=chase&&!down?ramp(n.melee?.progress||0):0;
 const follow=chase&&!down?ramp((n.meleeFollow||0)/.18):0;
 const swing=down?0:stage==='windup'||stage==='special'?progress:
  stage==='parry'?1-1.4*progress:stage==='opening'?-.48:stage==='recover'?-.27:0;
 const search=inspectionPose(n);
 const pace=n.gait==null?t*(chase?12.6:8.3):n.gait*PI, walk=down||idle||n.braced||n.melee||follow||n.hold>0?0:chase?1:.49;
 const stride=pose?.stride??sin(pace)*walk, lift=Math.abs(cos(pace))*walk;
 const still=down?0:sin(t*3.6), glance=down||chase?0:search?-.47*search.look:sin(t*1.9)*(idle?.055:.14);
 const base=garuHeight(n),world=frame(null,n.x,base,n.z,0,PI-(n.yaw||0),0,.897);
 const plant=(pose?.step||0)+(guard?.step||0),turn=(pose?.turn||0)+(guard?.turn||0);
 const roll=(pose?.roll??stride*.035)+(guard?.roll||0);
 const jump=pose?.lift||0;
 const root=down?frame(frame(world,0,.567*fall,-.18*sin(fall*PI),-.36*fall,0,PI*.5*fall),0,-1.05*fall,0):frame(world,0,-.010+lift*.028+jump,plant);
 const bend=search?.054*search.reach+.084*search.knock-.056*search.pull:0;
 const tilt=pose?.lean??(chase?.104-.028*swing-.19*wind+.22*follow:.014*still+bend);
 const lean=down?root:frame(root,0,.50-(pose?.dip||0)-(guard?.dip||0),0,tilt+(guard?.lean||0),turn,roll);
 const spine=down?root:frame(lean,0,-.50+.010*still,0);
 draw(mesh,body,spine,colors);
 const headPose=frame(spine,0,1.35,0,down?0:(pose?-.10-pose.lean*.78:chase?-.16:-.04)+still*.022,glance-turn*.65,down?-.06:.018*still,1.10);
 draw(mesh,head,headPose,colors);
 draw(mesh,tailMesh,frame(spine,0,.52,-.30,down?.16:idle?.017+.061*still:.2175+.09*still,down?0:idle?-1.16+.13*sin(t*2.3):.30*sin(t*4.2),0),colors);
 let grip;
 for(const a of sides){
  const s=a.s;
  const earTilt=down?(s<0?.18:.74):.611+.04*still+.052*stride*s+(rage?.08:0)+((pose?.roll||0)+(guard?.roll||0))*s;
  draw(mesh,a.ear,frame(headPose,.235*s,.31,-.02,-.06-lift*.12,0,-s*earTilt),colors);
  const step=down?0:Math.max(0,s*stride);
  const legPose=frame(root,.325*s,.36,.02-s*plant*.86,down?0:s*(stride*.50+plant*.50),.30*s+turn*.28,0);
  if(!down){
   // A stance foot touches the floor as the opposite toes roll forward.
   const v=a.leg.v;
   let floor=Infinity;
   for(let i=0;i<31*6;i+=6){
    const y=legPose[4]*v[i]+legPose[5]*v[i+1]+legPose[6]*v[i+2];
    floor=Math.min(y,floor);
   }
   legPose[7]=base+step*.075+legPose[12]*(jump-floor);
  }
  draw(mesh,a.leg,legPose,colors);
  const bare=s<0;
  let az=down?(bare?1.18:.71):idle?(bare?-.052+.026*still:.28+.04*still):bare?(rage||chase?-.17-.68*swing:.11+stride*.21):
    (chase?.41:.19)+stride*.18+.06*still;
  let ay=down?-.12*s:idle?(bare?.35:-.30):bare?(rage||chase?.49-.27*swing:.29-.15*stride):-.39+.13*stride;
  // The oversized glove winds back at the shoulder, then drives forward
  // without translating the actor through the player's view.
  if(pose){ay=bare?pose.ay:-.58-pose.turn*.63;az=bare?pose.az:.32+pose.step*1.1;}
  if(search&&!bare){
   ay=-.39-search.reach*.31-.43*search.knock-.42*search.turn+.22*search.pull;
   az=.20+search.reach*.55-.23*search.turn-.16*search.knock-.98*search.look;
  }
  if(!bare&&!rage&&(wind||follow)){ay+=.92*wind-1.15*follow;az-=.77*wind+.22*follow;}
  if(bare&&rage&&(wind||follow)){ay-=.57*wind-.61*follow;az-=.62*wind-.28*follow;}
  if(!bare&&guard){
   ay+=(guard.ay-ay)*guard.weight;
   az+=(guard.az-az)*guard.weight;
  }
  const reach=search&&!bare?.109*search.knock+.136*search.turn-.14*search.pull:0;
  const armPose=frame(spine,.20*s,.98,.02+(bare===rage ? .30*follow : 0)+reach,0,ay,az);
  draw(mesh,a.arm,armPose,colors);
  if(bare)grip=position(armPose,-.575,-.042,.036);
  else if(guard){
   // The pulse ends at the gloved hand, even on the gallery or in a turn.
   [guard.x,guard.y,guard.z]=position(armPose,.625,.020,.105);
  }
 }
 if(rage)draw(mesh,anger,frame(headPose,.171,.245,.293,-.48,.36,-.16,1+.08*sin(t*9)),angry);
 if(n.state==='stun'&&fall>.84){
  const focus=position(headPose,0,0,0);
  for(let i=0;i<3;i++){
   const u=t*3.7+i*TAU/3;
   draw(mesh,spark,frame(null,focus[0]+cos(u)*.30,base+1.04+.045*sin(2*u),focus[2]+sin(u)*.30,
      .12,PI-(n.yaw||0)+u,1.4*u),palette);
  }
 }
 return grip;
}
