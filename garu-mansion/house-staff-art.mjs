import {galleryY} from './balcony.mjs';
import {staffFor} from './house-staff.mjs';
import {staffSight} from './world.mjs';

// Miniature character rigs. Each part is built once in its own local pose,
// then fed straight to the shared staging buffer (WebGL and software path).
// Local +Z is the face, +Y is up. Five silhouettes: cloche, bun & books,
// straw boater & watering can, tea set, and the cinema's striped duster.
const {PI,sin,cos,hypot}=Math;
const cream=0xfff7df,ink=0x211c28,gold=0xf5bd61,white=0xffffff,red=0xc24136;
const styles=[
 [0x243d60,0x13203d,0xffc797,0x462935,0xd15738],
 [0x973e54,0x4b2444,0xe8ae85,0x352533,0xffc45e],
 [0x388674,0x184942,0xbe7961,0x252130,0xeda345],
 [0xb44e43,0x65223c,0xf4b98b,0x201a27,0xffdb79],
 [0x6d66b5,0x363270,0xe0a476,0x65443f,0x8eead5]
];
const unit=([x,y,z])=>{const k=hypot(x,y,z)||1;return [x/k,y/k,z/k]};
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const minus=(a,b)=>a.map((v,i)=>v-b[i]);
function model(i){
 const [cloth,shade,skin,hair,trim]=styles[i];
 const parts={};
 let out;
 function group(id){out=parts[id]=[];}
 function tri(a,b,c,col,mat=8){
  const n=unit(cross(minus(b,a),minus(c,a)));
  for(const p of [a,b,c])out.push(...p,...n,(col>>16&255)/255,(col>>8&255)/255,(col&255)/255,mat);
 }
 function quad(a,b,c,d,col,mat){tri(a,b,c,col,mat);tri(c,d,a,col,mat);}
 // Elliptical profiles let the coat, head and hats share seams, without
 // overlapping spheres for every little bevel. Ring order: low to high.
 function shape(x,z,profile,col,n=8,mat=8){
  const rings=profile.map(([y,w,d=w,f=0])=>Array.from({length:n},(_,j)=>{
   const a=2*PI*(j+.5)/n;
   return [x+w*sin(a),y,z+f+d*cos(a)];
  }));
  for(let j=0;j<n;j++){
   const k=(j+1)%n;
   for(let r=1;r<rings.length;r++)quad(rings[r-1][j],rings[r-1][k],rings[r][k],rings[r][j],col,mat);
   if(j>0&&j<n-1){
    const a=rings[0],b=rings.at(-1);
    tri(a[0],a[k],a[j],col,mat);tri(b[0],b[j],b[k],col,mat);
   }
  }
 }
 function bead(x,y,z,r,c,d=r,h=r,n=6,mat=8){
  shape(x,z,[[y-h,r*.52,d*.52],[y,r,d],[y+h,r*.52,d*.52]],c,n,mat);
 }
 function tube(a,b,r,R,col,n=6,mat=8){
  const d=unit(minus(b,a)),u=unit(cross(Math.abs(d[2])>.9?[1,0,0]:[0,0,1],d)),v=cross(d,u);
  const ring=(p,w)=>Array.from({length:n},(_,j)=>p.map((x,k)=>x+w*(u[k]*cos(2*PI*j/n)+v[k]*sin(2*PI*j/n))));
  const l=ring(a,r),h=ring(b,R);
  for(let j=0;j<n;j++){
   const k=(j+1)%n;quad(l[j],l[k],h[k],h[j],col,mat);
  }
 }
 for(const sign of [-1,1]){
  group(sign<0?'leftFoot':'rightFoot');
  const x=sign*.109;
  shape(x,0,[[.096,.056,.06],[.36,.072,.076],[.836,.108,.102]],shade,6);
  // Polished shoe, sole and gaiter.
  shape(x,.037,[[.013,.083,.154],[.084,.086,.156],[.136,.063,.093,-.032]],ink,6);
  shape(x,0,[[.124,.067,.065],[i===2?.31:.19,.074,.08]],i===2?0x794432:cream,6);
 }
 group('skirt');
 if(i!==2&&i!==4)shape(0,0,[[.452,.306,.227],[.49,.315,.227],[.917,.189,.133]],shade,9);
 group('body');
 shape(0,0,[[.775,.218,.151],[.91,.187,.138],[1.202,.246,.17],[1.302,.199,.113],[1.342,.097,.09]],cloth);
 shape(0,0,[[.871,.212,.158],[.934,.201,.156]],i===1?0x482138:cream);
 shape(0,.018,[[1.279,.094],[1.412,.074]],skin,6);
 shape(0,.016,[[1.283,.158,.126],[1.36,.109,.092]],cream);
 if(i===0){
  out=parts.skirt;
  quad([-.217,.52,.222],[.217,.52,.222],[.133,.923,.155],[-.133,.923,.155],cream);
  quad([-.224,.514,.226],[.224,.514,.226],[.223,.548,.225],[-.223,.548,.225],gold,6);
  out=parts.body;
  quad([-.09,.917,.157],[.09,.917,.157],[.14,1.25,.162],[-.14,1.25,.162],cream);
 }else if(i===2||i===4){
  quad([-.161,.697,.187],[.161,.697,.187],[.164,1.224,.178],[-.164,1.224,.178],shade);
  quad([-.122,.819,.193],[.122,.819,.193],[.138,.978,.19],[-.138,.978,.19],0x895334);
  bead(.095,.992,.191,.023,gold,.012);
 }else{
  tri([-.146,1.299,.142],[0,1.09,.178],[.146,1.299,.142],cream);
  for(let j=0;j<3;j++)bead(-.024,1.064-.069*j,.159,.018,gold,.017,.018,4,6);
 }
 for(const sign of [-1,1]){
  if(i!==1)tube([sign*.123,1.247,.14],[sign*.132,1.324,-.02],.028,.026,cream,4);
  if(i!==1)tube([sign*.132,1.324,-.02],[sign*.063,.929,-.163],.027,.022,cream,4);
  tube([sign*.018,1.275,.157],[sign*.098,1.273,.168],.017,.046,trim,5);
  bead(sign*.072,.916,-.153,.062,trim,.039,.048,5);
 }
 bead(0,1.276,.165,.032,gold,.035,.034,5,6);
 group('head');
 shape(0,.01,[[1.357,.080,.086,.017],[1.429,.171,.15,.018],[1.525,.207,.192,.005],[1.680,.203,.182],[1.744,.14,.143]],skin,10);
 for(const sign of [-1,1]){
  bead(sign*.188,1.497,.018,.041,skin,.033,.058);
  bead(sign*.196,1.442,.026,.018,gold,.022,.026,4,6);
 }
 // Hair cap, swept fringe and side locks.
 shape(0,-.052,[[1.533,.218,.131],[1.661,.235,.262,.014],[1.77,.174,.211],[1.793,.076,.098]],hair,9);
 shape(0,-.108,[[1.401,.16,.097],[1.511,.217,.16],[1.635,.215,.164]],hair,8);
 for(const sign of [-1,1])tube([sign*.181,1.52,.083],[sign*.155,1.682,.071],.028,.077,hair,5);
 tube([-.185,1.575,.096],[.04,1.703,.142],.029,.064,hair,6);
 tube([.035,1.702,.142],[.179,1.592,.098],.064,.022,hair,6);
 if(i===0){
  shape(0,-.067,[[1.738,.198,.166],[1.809,.176,.15],[1.843,.122,.104]],cream,8);
  bead(0,1.611,-.236,.113,hair,.095,.106,7);
  tube([-.153,1.764,.053],[.153,1.764,.053],.014,.014,gold,5,6);
 }else if(i===1||i===3){
  bead(0,1.787,-.147,.131,hair,.103,.104,8);
  shape(0,-.132,[[1.774,.137,.11],[1.802,.135,.11]],trim);
  tube([-.18,1.768,-.095],[.197,1.846,-.154],.009,.009,gold,5,6);
 }else if(i===4){
  shape(0,-.045,[[1.69,.237,.24],[1.765,.203,.195],[1.838,.097,.104]],trim,8);
  bead(.171,1.694,-.149,.065,cream,.064,.058,6);
 }else{
  shape(0,-.01,[[1.715,.338,.302],[1.744,.34,.303],[1.757,.209,.195],[1.864,.156,.156]],0xe6b568,10);
  shape(0,-.01,[[1.758,.222,.208],[1.803,.199,.185]],shade,10);
  bead(.169,1.787,.1,.047,red,.031,.05,5);
 }
 group('eyes');
 for(const sign of [-1,1]){
  const x=.082*sign;
  bead(x,1.507,.185,.027,ink,.018,.039,6);
  bead(x+.006,1.524,.201,.009,white,.008,.011,4,1);
  tube([sign*.052,1.571,.202],[sign*.116,1.58,.167],.010,.009,hair,5);
  if(i===1){
   const point=j=>[x+.063*sin(j*PI/4),1.514+.059*cos(j*PI/4),.213-.012*sign*sin(j*PI/4)];
   for(let j=0;j<8;j++)tube(point(j),point(j+1),.007,.007,ink,4);
  }
 }
 if(i===1)tube([-.035,1.523,.207],[.035,1.523,.207],.006,.006,ink,4);
 group('blink');
 for(const sign of [-1,1])tube([sign*.055,1.511,.21],[sign*.116,1.51,.186],.008,.008,ink,4);
 group('mouth');
 for(const sign of [-1,1])tube([0,1.438,.176],[sign*.046,1.451,.176],.007,.006,0x863e37,4);
 group('cry');
 bead(0,1.444,.177,.04,0x6e252d,.019,.044,7);
 group('freeHand');
 tube([-.186,1.216,0],[-.29,.99,.059],.097,.079,cloth);
 tube([-.29,.99,.059],[-.285,.828,.168],.077,.055,cloth);
 tube([-.285,.862,.149],[-.285,.819,.175],.064,.063,cream);
 bead(-.285,.797,.193,.062,skin,.067,.075);
 group('carry');
 tube([.186,1.216,0],[.29,.975,.008],.097,.079,cloth);
 tube([.29,.975,.008],[.284,1.012,.257],.077,.059,cloth);
 tube([.284,1.005,.206],[.284,1.015,.257],.064,.063,cream);
 bead(.284,1.03,.282,.068,skin,.074,.067);
 if(i===0){
  shape(.308,.296,[[1.077,.244],[1.116,.269]],gold,10,6);
  shape(.308,.296,[[1.117,.217],[1.179,.216],[1.262,.151],[1.291,.079]],0xd9e1e6,10,6);
  bead(.308,1.316,.296,.049,gold,.049,.035,6,6);
 }else if(i===1){
  for(let j=0;j<3;j++){
   const y=1.082+j*.065,x=.242-.015*j;
   shape(x,.268,[[y,.246,.183],[y+.062,.246,.183]],[0x275b61,0xb85837,0x49365d][j],4);
   shape(x,.282,[[y+.012,.236,.184],[y+.05,.236,.184]],cream,4);
  }
 }else if(i===3){
  shape(.305,.298,[[1.079,.23],[1.11,.257]],0x6d3229,10,6);
  shape(.24,.32,[[1.111,.077],[1.21,.11],[1.267,.069]],0x5a9d89,8);
  bead(.24,1.288,.32,.043,gold,.045,.026,6);
  tube([.208,1.159,.34],[.102,1.246,.393],.04,.023,0x75b69a);
  shape(.449,.286,[[1.109,.048],[1.21,.062]],cream,7);
  shape(.449,.286,[[1.208,.052],[1.213,.052]],0x794432,7);
 }else if(i===4){
  tube([.254,.933,.263],[.418,1.37,.334],.019,.021,gold);
  for(let j=0;j<4;j++)bead(.42+.025*j,1.35+j*.066,.348,.091,j%2?cream:trim,.079,.073,6);
 }else{
  shape(.32,.34,[[.732,.126],[.763,.139],[.963,.14]],0x96cbd3,8,6);
  tube([.326,.79,.401],[.387,1.017,.638],.047,.026,0x96cbd3,6,6);
  tube([.387,1.017,.638],[.406,1.035,.674],.025,.065,gold,6,6);
  for(const d of [-1,1])tube([.314,.948,.344+d*.112],[.289,1.036,.278],.017,.017,ink,5);
 }
 for(const key in parts)parts[key]=new Float32Array(parts[key]);
 return parts;
}
const rigs=[];
function drawRig(m,q,s){
 const i=q.i,b=rigs[i]??=model(i),cy=cos(q.yaw),sy=sin(q.yaw),floor=q.upper?galleryY:0;
 const asleep=q.downAt!==null,crying=q.cry!==null&&s.time-q.cry<1.7;
 const down=asleep?(s.reduceMotion?1:Math.min(1,(s.time-q.downAt)/.48)):0;
 const collapse=down*down*(3-2*down);
 const t=s.reduceMotion?0:s.time;
 const walk=s.reduceMotion?0:q.walk*Math.max(0,1-5*q.notice)*Math.max(0,1-4*collapse);
 const legs=-PI*.5*collapse;
 // Keep the planted heel and flared hem above the floor throughout the
 // seated pose, rather than sinking the whole standing figure into it.
 const hip=.784*cos(legs)-.148*sin(legs)+.024*Math.abs(walk),lean=.338*collapse-.078*q.notice;
 function part(v,pivot=.784,angle=0,spine=lean,depth=1){
  // Compose the part and spine turns once per rigid bone.
  const a=angle+spine,c=cos(a),k=sin(a),y0=hip+(pivot-.784)*cos(spine),z0=(pivot-.784)*sin(spine);
  for(let j=0;j<v.length;j+=10){
   const x=v[j],y=v[j+1]-pivot,z=v[j+2]*depth,f=z0+y*k+z*c;
   const nx=v[j+3],ny=v[j+4],nz=v[j+5],nf=ny*k+nz*c;
   m.a.push(q.x-x*cy+f*sy,floor+y0+y*c-z*k,q.z-x*sy-f*cy,
    -nx*cy+nf*sy,ny*c-nz*k,-nx*sy-nf*cy,v[j+6],v[j+7],v[j+8],1,v[j+9]);
  }
 }
 part(b.leftFoot,.784,legs+.24*walk,0);
 part(b.rightFoot,.784,legs-.24*walk,0);
 part(b.skirt,.784,legs,0,1-.43*collapse);
 part(b.body);
 const headAngle=collapse*.48+(t&&!asleep?sin(3*t+i)*.029:0);
 part(b.head,1.336,headAngle);
 part(asleep||t&&(t+.85*i)%3.63<.11?b.blink:b.eyes,1.336,headAngle);
 part(crying?b.cry:b.mouth,1.336,headAngle);
 const startled=crying?1:q.notice*.62;
 part(b.freeHand,1.216,-2.031*startled-.30*walk+(crying&&t?.138*sin(t*22):0));
 part(b.carry,1.216,t&&!asleep?.026*sin(t*2+i):-.24*collapse);
 const y=floor+.024;
 for(let j=0;j<10;j++){
  const a=j*PI/5,h=(j+1)*PI/5,r=.399+collapse*.12;
  m.tri([q.x,y,q.z],[q.x+r*cos(a),y,q.z+r*.77*sin(a)],[q.x+r*cos(h),y,q.z+r*.77*sin(h)],
   [0,1,0],[.05,.06,.12,.21],0);
 }
 const age=s.staffImpact?.i===i?s.time-s.staffImpact.time:1;
 if(age<.28){
  const k=age/.28,r=s.reduceMotion?.3:.18+.48*k;
  for(let j=0;j<7;j++){
   const a=j*2*PI/7,d=.084*(1-k);
   m.diamond(q.x+cos(s.p.yaw)*r*cos(a),floor+1.35+r*sin(a),q.z+sin(s.p.yaw)*r*cos(a),d,d*1.4,j%2?gold:cream,a,1);
  }
 }
 if(q.notice>0||crying){
  const active=crying||q.cry!==null,fill=active?1:q.notice,color=active?0xff4834:0xffc844;
  const y=floor+1.982+.033*(active?Math.abs(sin(t*10)):0);
  m.diamond(q.x,y,q.z,.063,.063,color,t,1);
  m.rod([q.x,y+.098,q.z],[q.x,y+.142+.186*fill,q.z],.049,color,1);
 }else if(asleep&&down===1){
  for(let j=0;j<2;j++){
   const a=t*2.6+j*PI;
   m.diamond(q.x+.29*sin(a),floor+1.32+.082*cos(a*2),q.z+.29*cos(a),.051,.077,0xffdd78,a,1);
  }
 }
}
export function drawHouseStaff(m,s,eye,visible){
 if(!s.entered||s.phase==='ready')return;
 for(const q of staffFor(s)){
  if(!s.p.transition&&!!s.p.upper!==q.upper||!visible(q,1.34))continue;
  const d2=(eye.x-q.x)**2+(eye.z-q.z)**2;
  if(d2>23*23&&!staffSight(s,q,s.p)||d2<.065&&q.downAt===null)continue;
  drawRig(m,q,s);
 }
}
