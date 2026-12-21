// These four exhibits are authored in local coordinates: +u = right, +d =
// toward the viewer. Bake the rigid parts only once. A swap changes which
// groups we submit, never the architecture buffers or the cache size.
import {armoryPlan} from './armory-plan.mjs';
import {displayFixtures,destroyed} from './demolition.mjs';
import {drawHeirloom} from './blade-art.mjs';
import {drawWallEdition} from './gear-art.mjs';

const ink=0x132235,night=0x0b1520,iron=0x44556e,steel=0x859db4,silver=0xc9e2ec,
 brass=0xb77b31,gold=0xf4bd58,gilt=0xffeaad,ice=0xabffff,red=0xa32f40,berry=0x5b1729;
const sides=[-1,1],tau=Math.PI*2;
const up=[0,1,0];
function basis(o){
 const fx=o.axis==='x'?o.normal:0,fz=o.axis==='z'?o.normal:0;
 const vector=(u,y,d)=>[u*fz+d*fx,y,d*fz-u*fx];
 const pt=(u,y,d)=>[o.x+u*fz+d*fx,y,o.z+d*fz-u*fx];
 return {pt,vector,right:vector(1,0,0),front:vector(0,0,1)};
}
function studio(o,mesh,near){
 const {pt,vector,right,front}=basis(o);
 const tri=(p,q,r,n,col,mode=6)=>mesh.tri(p,q,r,n,col,mode);
 function quad(a,b,c,d,n,col,mode){tri(a,b,c,n,col,mode);tri(a,c,d,n,col,mode);}
 function sheet(poly,d,c,mode){
  const p=poly.map(([x,y])=>pt(x,y,d));
  for(let i=2;i<p.length;i++)tri(p[0],p[i-1],p[i],front,c,mode);
 }
 function panel(x,y,d,w,h,c,mode=6){
  const a=w/2,b=h/2;
  quad(pt(x-a,y-b,d),pt(x+a,y-b,d),pt(x+a,y+b,d),pt(x-a,y+b,d),front,c,mode);
 }
 function block(x,y,d,w,h,l,c,side=ink,mode=6){
  panel(x,y,d,w,h,c,mode);
  const a=w/2,b=h/2;
  for(const s of sides){
   const u=x+s*a,v=y+s*b;
   quad(pt(u,y-b,d),pt(u,y+b,d),pt(u,y+b,d-l),pt(u,y-b,d-l),vector(s,0,0),side,mode);
   quad(pt(x-a,v,d),pt(x+a,v,d),pt(x+a,v,d-l),pt(x-a,v,d-l),[0,s,0],s>0?c:side,mode);
  }
 }
 function jewel(x,y,d,w,h,c,lighter=gilt){
  tri(pt(x,y+h,d),pt(x-w,y,d),pt(x,y-h,d),front,c,1);
  tri(pt(x,y+h,d),pt(x,y-h,d),pt(x+w,y,d),front,lighter,1);
 }
 // Sections of a hammered surface. Varying centres and slopes give the
 // shoulder, visor and greaves their silhouettes even in profile.
 function shell(rows,n=8){
  if(!near)n=Math.max(5,Math.floor(n*.67));
  let prev;
  for(const [y,x,z,w,l,c,mode=6] of rows){
   const ring=[];
   for(let i=0;i<n;i++){
    const a=(i+.5)*tau/n;ring.push(pt(x+Math.sin(a)*w,y,z+Math.cos(a)*l));
   }
   if(prev){
    const [h,u,v,b,r]=prev.row;
    for(let i=0;i<n;i++){
     const j=(i+1)%n,a=(i+1)*tau/n,dx=Math.sin(a),dz=Math.cos(a);
     const dy=((b-w)*dx*dx+(r-l)*dz*dz+(u-x)*dx+(v-z)*dz)/(y-h);
     const q=Math.hypot(dx,dy,dz)||1;
     quad(prev.ring[i],prev.ring[j],ring[j],ring[i],vector(dx/q,dy/q,dz/q),c,mode);
    }
   }
   prev={row:[y,x,z,w,l],ring};
  }
  for(let j=2;j<n;j++)tri(prev.ring[0],prev.ring[j-1],prev.ring[j],up,rows.at(-1)[5]);
 }
 return {right,pt,front,vector,panel,block,sheet,jewel,shell,near};
}

function suit(g,eastern){
 const {shell,block,panel,sheet,jewel,near}=g;
 const base=eastern?berry:ink,trim=eastern?red:steel,shine=eastern?gold:silver;
 // Octagonal plinth, sabatons, articulated knees and flared hip lames.
 shell([[.018,0,0,.63,.50],[.079,0,0,.63,.50,iron,5],[.102,0,0,.61,.49,gold],
  [.19,0,0,.55,.43,night,5],[.225,0,0,.58,.46,brass],[.258,0,0,.58,.46,ink]],8);
 for(const s of sides){
  const x=.178*s;
  shell([[.252,x,.064,.149,.225],[.328,x,.064,.144,.217,base],
   [.407,x,.002,.101,.131,trim],[.56,x,0,.103,.099,iron],[.76,x,0,.128,.134,shine],
   [.79,x,0,.137,.14,gold],[.852,x,0,.148,.148,trim],[.92,x,0,.129,.116,iron],
   [1.16,x*.73,0,.145,.15,base]],7);
  if(near){
   sheet([[x-.097,.853],[x,.91],[x+.097,.853],[x,.74]],.143,shine);
   jewel(x,.838,.146,.035,.052,brass);
   sheet([[x-.015,.76],[x+.017,.76],[x,.422]],.128,gold);
  }
 }
 // Segmented breastplate and a high gorget.
 shell([[.954,0,0,.35,.225],[1.011,0,0,.353,.222,gold],[1.141,0,0,.307,.197,base],
  [1.176,0,0,.325,.21,trim],[1.24,0,0,.239,.167,base],[1.284,0,0,.244,.17,brass],
  [1.36,0,0,.245,.16,base],[1.60,0,0,.355,.246,trim],[1.738,0,0,.369,.209,shine],
  [1.782,0,0,.289,.174,iron],[1.814,0,0,.21,.147,gold],[1.884,0,0,.141,.124,base]],10);
 sheet([[-.14,1.735],[.14,1.735],[0,.863]],.231,base,7);
 sheet([[-.111,1.71],[.111,1.71],[0,.96]],.242,eastern?ink:berry,7);
 for(const s of sides){
  // Rounded pauldrons and two vambraces meeting at the removable exhibit.
  const x=s*.368;
  shell([[1.267,x,.105,.104,.095],[1.382,x,.091,.119,.137,base],[1.592,x,0,.126,.138,iron],
   [1.634,x,0,.201,.219,brass],[1.675,x,0,.201,.218,shine],
   [1.764,s*.35,0,.17,.181,trim],[1.824,s*.329,0,.096,.118,shine]],8);
  shell([[1.306,x,.131,.109,.115],[1.372,s*.306,.228,.137,.125,trim],
   [1.495,s*.199,.289,.102,.124,shine],[1.53,s*.158,.318,.091,.119,brass],
   [1.568,s*.099,.344,.095,.086,ink],[1.622,s*.086,.35,.081,.075,trim]],7);
  if(near){
   sheet([[s*.195,1.664],[s*.56,1.65],[s*.53,1.58],[s*.26,1.584]],.203,base);
   panel(x,1.632,.214,.275,.018,gold);
   jewel(x,1.681,.226,.041,.067,gold);
   for(let k=0;k<3;k++)panel(s*.093,1.533+.036*k,.431,.089,.019,silver);
  }
 }
 // A ridged closed helm with a narrow dark eye slit; different heraldry
 // distinguishes the scarlet eastern suit from the blue hall sentinel.
 shell([[1.81,0,.03,.12,.127],[1.908,0,.04,.191,.176,iron],
  [2.033,0,.03,.219,.214,trim],[2.066,0,.03,.221,.218,gold],
  [2.133,0,.025,.211,.225,night],[2.156,0,.018,.242,.253,brass],
  [2.208,0,0,.195,.185,shine],[2.283,0,0,.12,.117,trim],[2.316,0,0,.046,.062,gold]],10);
 for(const s of sides){
  sheet([[0,2.057],[s*.199,2.047],[s*.141,1.914],[0,1.843]],.24,s===1?iron:trim);
  if(near)for(let j=1;j<=3;j++){
   const u=j*.041*s;
   sheet([[u,2.023],[u+.012*s,2.018],[u*.76+.012*s,1.89+j*.018],[u*.76,1.894+j*.018]],.246,night);
  }
  if(eastern){
   sheet([[s*.008,2.189],[s*.238,2.236],[s*.39,2.486],[s*.112,2.253]],.25,gold);
   sheet([[s*.193,2.214],[s*.296,2.075],[s*.315,1.9],[s*.184,1.985]],.117,red);
  }
 }
 sheet([[0,2.292],[.032,2.13],[0,1.849],[-.032,2.13]],.262,gold);
 if(!eastern){
  // Crimson plume rolls backward, the sightline from the doorway is clear.
  shell([[2.264,0,0,.032,.041],[2.388,-.037,-.043,.078,.091,red,7],
   [2.478,-.111,-.149,.13,.117,0xd73542,7],[2.505,-.187,-.224,.022,.041,red,7]],7);
 }
 jewel(0,2.173,.272,.041,.076,eastern?red:0x1cbfcc);
}

function plaque(g){
 const {block,panel,sheet,jewel,near}=g;
 block(0,1.563,-.209,2.04,1.28,.142,0x76432f,0x482a23,3);
 panel(0,1.563,-.203,1.973,1.211,gold);
 panel(0,1.563,-.196,1.927,1.161,ink);
 panel(0,1.563,-.189,1.861,1.099,0x1d474b,7);
 for(const s of sides){
  for(const t of sides){
   const x=s*.924,y=1.563+t*.543;
   sheet([[x,y],[x-s*.237,y],[x-s*.046,y-t*.042],[x,y-t*.213]],-.175,brass);
   if(near)jewel(x-s*.066,y-t*.066,-.163,.024,.034,gold);
  }
  block(.546*s,1.477,-.055,.071,.227,.15,brass,ink);
  block(.546*s,1.39,.095,.072,.063,.168,gold,brass);
  if(near)block(.546*s,1.428,.094,.074,.083,.048,gilt,brass);
  panel(0,1.563+s*.472,-.176,.594,.012,brass);
 }
 block(0,2.147,-.022,.97,.065,.206,brass,iron);
 panel(0,2.119,-.017,.87,.025,0xffefbc,1);
 jewel(0,1.098,-.166,.075,.057,brass);
}
function shadow(mesh,pt,drop){
 const n=12,rx=drop?.79:.681,rz=drop?.17:.552;
 for(let j=0;j<2;j++){
  const y=.032+j*.002,a=j?.109:.071,scale=j?1:1.21;
  const center=pt(0,y,0),color=[.04,.048,.067,a];
  const ring=i=>pt(Math.sin(i*tau/n)*rx*scale,y,Math.cos(i*tau/n)*rz*scale);
  for(let i=0;i<n;i++)mesh.tri(center,ring(i),ring(i+1),up,color,0);
 }
}
const rack=armoryPlan.map((o,i)=>({o,shell:displayFixtures[i],...basis(o),layers:new Map()}));
function drawLayer(m,r,layer,near){
 const key=layer+Number(near);
 if(!r.layers.has(key)){
  const faces=[],mesh={tri:(...args)=>faces.push(args)};
  const {o,pt,right,vector}=r,low=layer==='drop';
  if(near&&(low||layer==='frame'&&o.mount==='armor'))shadow(mesh,pt,low);
  if(layer==='frame'){
   const g=studio(o,mesh,near);
   if(o.mount==='plaque')plaque(g);else suit(g,o.weapon==='katana');
  }else if(o.mount==='plaque')drawWallEdition(mesh,pt,vector,near,low?.49:1.55);
  else if(low)drawHeirloom(mesh,o.weapon,pt(-.60,.43,0),pt(.76,.57,0),vector(0,-1,0),near);
  else drawHeirloom(mesh,o.weapon,pt(0,1.591,.415),pt(0,.278,.423),right,near);
  r.layers.set(key,faces);
 }
 for(const face of r.layers.get(key))m.tri(...face);
}
function glint(m,r,t,low){
 const {o,pt,front}=r;
 const a=(t*.49+o.i*.371)%1;
 if(a>.58)return;
 const u=low||o.mount==='plaque'?(a-.29)*1.9:0;
 const y=low?.52:o.mount==='plaque'?1.65:1.47-a*1.63;
 const d=low||o.mount==='plaque'?.114:.482,v=Math.sin(a*Math.PI/.58);
 const center=pt(u,y,d),c=[.78,1,1,.86*v];
 for(const k of sides)for(const j of sides){
  const p=pt(u+k*.084*v,y,d),q=pt(u+k*.015*v,y+j*.017*v,d),b=pt(u,y+j*.124*v,d);
  m.tri(center,p,q,front,c,1);m.tri(center,q,b,front,c,1);
 }
}
export function drawArmory(m,s,t,visible,eye=s.p){
 for(const r of rack){
  const {o}=r,x=o.x-eye.x,z=o.z-eye.z,d2=x*x+z*z;
  // Through the outer garden glazing only the nearer display is
  // discernible; don't stage the entire hall behind the closed facade.
  if(d2>27*27||(!s.entered&&d2>15*15)||!visible(o,1.74))continue;
  const near=d2<8*8,low=destroyed(s,r.shell);
  if(!low)drawLayer(m,r,'frame',near);
  if(s.taken?.has(o.i))continue;
  drawLayer(m,r,low?'drop':'held',near);
  if(near&&!s.reduceMotion)glint(m,r,t,low);
 }
}
