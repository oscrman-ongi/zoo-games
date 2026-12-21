import {fronds} from './fronds.mjs';
import {finish} from './estate-atlas.mjs';
// Estate joinery. Local x follows a piece's width, +z faces the visitor.
// Draw directly into either renderer's existing mesh: no textures or new passes.
const {sin,cos,PI,hypot}=Math, tau=PI*2, signs=[-1,1];
const ivory=0xeee9df,glaze=0xe2e7e4,gold=0xc49856,edge=0xdeb979,wood=0x704737,
      dark=0x422b25,oak=0x975f42,ink=0x233239,velvet=0x914548,sea=0x4e7b79,deep=0x305c62;
const up=[0,1,0],front=[0,0,1];
function unit(x,y,z){const d=hypot(x,y,z)||1;return [x/d,y/d,z/d];}
function craft(m,o,near){
 const X=o.modelX??o.x,Z=o.modelZ??o.z,Y=o.heightOffset||0,side=o.axis==='x',k=o.modelNormal||o.normal||1;
 const p=(x,y,z)=>side?[X+k*z,Y+y,Z+x]:[X+x,Y+y,Z+k*z];
 const n=([a,b,c])=>side?[k*c,b,a]:[a,b,k*c];
 const quad=(a,b,c,d,N,col,mat)=>m.quad(p(...a),p(...b),p(...c),p(...d),n(N),col,mat);
 const tri=(a,b,c,N,col,mat)=>m.tri?m.tri(p(...a),p(...b),p(...c),n(N),col,mat):quad(a,b,c,c,N,col,mat);
 const box=(x,y,z,w,h,d,c,M)=>m.box(...p(x,y,z),side?d:w,h,side?w:d,c,M);
 const rod=(a,b,r,c,M)=>m.rod(p(...a),p(...b),r,c,M);
 const flat=(x,y,z,w,h,c,M=6)=>quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z],front,c,M);
 function disk(x,y,z,w,h,c,M=6,horizontal=false,N=near?20:10){
  const ring=i=>horizontal?[x+w*cos(i*tau/N),y,z+h*sin(i*tau/N)]:[x+w*cos(i*tau/N),y+h*sin(i*tau/N),z];
  for(let i=1;i<N-1;i++)tri(ring(0),ring(i),ring(i+1),horizontal?up:front,c,M);
 }
 // Rounded corners with a raked crown: highlights keep upholstery seams visible.
 function trim(x,y,z,w,h,d,r,c,M=3,bevel=0){
  if(!near){box(x,y,z,w,h,d,c,M);return;}
  const ring=(H,inset)=>{
   const a=w/2-inset,b=d/2-inset,q=Math.min(r,a*.8,b*.8);
   return [[-a+q,-b],[a-q,-b],[a,-b+q],[a,b-q],[a-q,b],[-a+q,b],[-a,b-q],[-a,-b+q]].map(([u,v])=>[x+u,H,z+v]);
  };
  const base=ring(y-h/2,0),lip=near?bevel:0,mid=ring(y+h/2-lip,0),top=lip?ring(y+h/2,lip):mid;
  for(let i=0;i<8;i++){
   const j=(i+1)%8,a=base[i],b=base[j],v=unit(b[2]-a[2],0,a[0]-b[0]);
   quad(a,b,mid[j],mid[i],v,c,M);
   if(lip)quad(mid[i],mid[j],top[j],top[i],unit(v[0],1,v[2]),c,M);
   if(i>0&&i<7)tri(top[0],top[i],top[j],up,c,M);
  }
 }
 // Smooth revolution profile, so ceramic shoulders reflect the windows smoothly.
 function turn(x,z,rows,count=near?16:8,aspect=1){
  const slope=(a,b,ang)=>unit((b[1]-a[1])*cos(ang),a[0]-b[0],(b[1]-a[1])*sin(ang)/aspect);
  const rings=rows.map(([r,y])=>Array.from({length:count},(_,i)=>[x+r*cos(i*tau/count),y,z+aspect*r*sin(i*tau/count)]));
  for(let i=1;i<rows.length;i++){
   const [,,c,M=5]=rows[i],a=rings[i-1],b=rings[i];
   const smooth=near&&m.smooth&&M===5;
   const normals=(j)=>a.map((_,l)=>n(slope(rows[Math.max(0,j-1)],rows[Math.min(rows.length-1,j+1)],l*tau/count)));
   const L=smooth&&normals(i-1),U=smooth&&normals(i);
   for(let j=0;j<count;j++){
    const v=(j+1)%count;
    if(smooth){
     const A=p(...a[j]),B=p(...a[v]),C=p(...b[v]),D=p(...b[j]);
     m.smooth(A,B,C,L[j],L[v],U[v],c,M);m.smooth(A,C,D,L[j],U[v],U[j],c,M);
    }else quad(a[j],a[v],b[v],b[j],slope(rows[i-1],rows[i],(j+.5)*tau/count),c,M);
   }
  }
 }
 function stem(x,z,h,col=wood){
  const bottom=.035,a=.038,b=.06;
  if(!near){box(x,h*.5,z,.078,h,.078,col,3);return;}
  for(const s of signs){
   quad([x-a,bottom,z+s*a],[x+a,bottom,z+s*a],[x+b,h,z+s*b],[x-b,h,z+s*b],[0,0,s],col,3);
   quad([x+s*a,bottom,z-a],[x+s*a,bottom,z+a],[x+s*b,h,z+b],[x+s*b,h,z-b],[s,0,0],col,3);
  }
  box(x,.06,z,.083,.06,.083,gold,6);
 }
 return {near,box,quad,tri,rod,flat,disk,trim,turn,stem};
}
function bench(g,o){
 const {near,trim,stem,flat,disk,box,rod}=g,stool=o.kind==='stool',chair=o.kind==='chair';
 const w=stool?1.61:chair?.68:2.02,d=stool?.45:chair?.63:.8,col=stool?ink:chair?deep:velvet;
 for(const s of signs)for(const k of signs)stem(s*(w/2-.108),k*(d/2-.087),.425,stool?ink:wood);
 trim(0,.381,0,w-.035,.101,d,.065,stool?ink:dark,3,.018);
 flat(0,.407,d/2+.002,w-.15,.014,gold);
 trim(0,.51,0,w,.18,d,.092,col,7,.053);
 if(stool){for(let i=-2;i<=2;i++)disk(i*.26,.601,0,.017,.017,gold,6,true,6);return;}
 const z=-d/2+.103;
 trim(0,.785,z,w-.046,.56,.174,.056,col,7,.049);
 trim(0,1.069,z,w-.027,.049,.177,.051,wood,3,.012);
 flat(0,1.048,z+.091,w-.15,.01,edge);
 if(near)for(let i=-1;i<=1;i++)for(const y of [.739,.925]){
  const x=i*w*.255;disk(x,y,z+.088,.026,.025,chair?0x1c4044:0x662f34,7,false,8);
  disk(x,y,z+.09,.011,.011,gold,6,false,6);
 }
 if(!chair)for(const s of signs){
  trim(s*.935,.634,0,.144,.313,.784,.044,velvet,7,.032);
  rod([s*.934,.79,-.304],[s*.934,.79,.378],.061,0x80383d,7);
  disk(s*.934,.79,.38,.056,.056,oak,3);
  disk(s*.934,.79,.383,.025,.025,gold);
 }
}
function desk(g){
 const {box,trim,disk,flat,turn,near,rod}=g;
 // Twin drawer banks positioned outside the writing recess.
 for(const k of signs){
  const x=k*2.064;
  trim(x,.439,0,1.31,.783,.815,.055,wood,3,.025);
  box(x,.091,0,1.336,.112,.839,dark,3);
  for(let j=0;j<3;j++){
   const y=.267+j*.216;
   flat(x,y,.411,1.19,.199,oak,3);flat(x,y,.415,1.13,.154,wood,3);
   flat(x,y,.421,.213,.026,gold);
  }
  // Pleated ivory reading lamps and chased brass bases.
  const u=k*2.18;
  disk(u,.964,.044,.168,.168,gold,6,true);
  rod([u,.96,.044],[u,1.481,.044],.025,gold,6);
  turn(u,.044,[[.263,1.33],[.197,1.593,ivory,7],[.184,1.601,gold,6]],near?16:8);
  disk(u,1.594,.044,.184,.184,0xf8e6c1,0,true);
 }
 box(0,.576,-.342,2.97,.517,.091,dark,3);
 box(0,.766,.023,2.92,.17,.805,wood,3);
 trim(0,.905,0,5.65,.09,.98,.088,ivory,5,.026);
 flat(0,.837,.427,5.443,.027,gold);
 for(let j=0;j<4;j++)box(.051*j,.983+j*.062,.173,.70,.06,.38,j%2?deep:0xb86743,7);
}
function seating(g,o){
 const {trim,box,quad,rod,turn,disk,near}=g;
 if(o.kind==='table'){
  turn(0,0,[[.742,.043],[.626,.293,wood,3],[.972,.327,dark,3],[.984,.391,gold,6],[1.01,.416,ivory],[.994,.445,ivory]],near?22:12,.5);
  disk(0,.445,0,.994,.497,ivory,5,true,near?22:12);
  box(-.301,.471,.093,.58,.049,.329,wood,7);box(-.271,.515,.121,.531,.045,.297,0xae6144,7);
  turn(.406,-.016,[[.069,.446],[.11,.605,deep,5],[.115,.622,gold,6]],8);
  for(let i=0;i<7;i++){
   const a=i*2.4;quad([.406,.609,-.016],[.36,.733,.02],[.406+.161*cos(a),.72+.17*sin(a*3),-.016+.154*sin(a)],[.45,.71,-.04],up,i%2?0x489568:0x547450,7);
  }
  return;
 }
 if(o.kind==='sofa'){
  trim(0,.228,0,5.21,.305,1.117,.082,deep,7);
  trim(0,.702,-.442,5.13,.751,.312,.093,deep,7);
  for(let i=-2;i<=2;i++){
   const x=i*.968;
   trim(x,.47,.135,.938,.208,.817,.084,0x6b9591,7,.045);
   trim(x,.814,-.209,.92,.582,.289,.095,sea,7,.051);
  }
  for(const i of [-1,0,1])g.flat(i*1.58,.211,.561,1.55,.024,gold);
  for(const k of signs)for(let j=0;j<2;j++){
   const x=k*(1.75-j*.44),z=.124+j*.111;
   const corner=(u,v)=>[x+u+v*.125*k,.85+v-u*.087*k,z-v*.36];
   const q=[corner(-.28,-.245),corner(.28,-.245),corner(.28,.264),corner(-.28,.264)];
   const face=[x,.86,z+.104];
   for(let a=0;a<4;a++){
    const t=PI*(a-1)*.5;
    g.tri(q[a],q[(a+1)%4],face,unit(.33*cos(t),.266+.36*sin(t),.93),j?ivory:0xc87553,finish.crewel);
   }
   if(near)for(let a=0;a<4;a++)rod(q[a],q[(a+1)%4],.011,j?gold:0xe8aa88,7);
  }
 }else{
  const k=o.id==='lounge-left'?-1:1;
  trim(0,.244,0,.859,.363,1.37,.095,deep,7);
  trim(0,.494,-.078,.841,.186,1.441,.105,0x5b8e89,7,.054);
  trim(k*.333,.597,-.297,.246,.451,1.875,.102,0x32646d,7,.056);
 }
}
function clock(g){
 const {trim,box,flat,disk,rod,quad,near}=g;
 box(0,1.08,0,.678,2.1,.421,wood,3);
 flat(0,.85,.213,.498,1.033,ink);
 for(const k of signs){
  if(near)rod([k*.276,.286,.225],[k*.276,1.408,.225],.052,oak,3);
  flat(k*.284,.85,.279,.015,1.11,edge);
  flat(k*.161,.96,.217,.011,.808,0x95784f);
 }
 for(const y of [.143,1.417,2.204]){
  trim(0,y,0,.859,.151,.541,.061,dark,3,.029);
  flat(0,y+.04,.272,.732,.018,gold);
 }
 trim(0,1.811,0,.837,.687,.51,.065,wood,3);
 disk(0,1.812,.26,.334,.334,gold);
 disk(0,1.812,.265,.311,.311,ink);
 disk(0,1.812,.27,.291,.291,ivory,5);
 for(let i=0;i<12;i++){
  const t=i*PI/6,a=j=>[j*cos(t),1.812+j*sin(t),.274],V=(j,s)=>a(j).map((q,l)=>q+s*[-sin(t),cos(t),0][l]);
  const y=i%3?.228:.193;
  quad(V(y,-.008),V(y,.008),V(.268,.01),V(.268,-.01),front,ink,3);
 }
 rod([0,1.812,.282],[-.136,1.882,.282],.014,ink,6);
 rod([0,1.812,.283],[.149,1.976,.283],.009,ink,6);
 disk(0,1.812,.298,.025,.025,edge,6,false,8);
}
function screen(g,o){
 const {box,quad,near}=g,blue=o.id==='west-screen';
 const depth=i=>i%2?.108:-.108, x=i=>(i-1.5)*.51;
 for(let i=0;i<=3;i++){
  const a=x(i),d=depth(i);box(a,.933,d,.05,1.828,.064,dark,3);
  if(near)box(a,1.833,d,.058,.053,.073,gold,6);
  if(i===3)break;
  const b=x(i+1),e=depth(i+1),N=unit((d-e)/.51,0,1);
  const p=(u,h,v)=>[a+(b-a)*u,h,d+(e-d)*u+v];
  const band=(l,r,y,h,v,c,M)=>quad(p(l,y,v),p(r,y,v),p(r,h,v),p(l,h,v),N,c,M);
  band(0,1,.147,1.783,0,blue?0x395c60:0x7d4639,7);
  for(const h of [.147,1.736])band(0,1,h,h+.047,.004,oak,3);
  if(near)for(const l of [.096,.892])band(l,l+.012,.221,1.695,.005,gold,6);
  // One continuous gilded landscape in three lacquer panels.
  for(let j=0;j<(near?3:1);j++){
   const elevation=k=>.89-.159*j+.119*sin(k*1.55+j*4)+.136*cos(k*2.34+j*.86);
   const col=[0xdaa969,0xa9865a,blue?0x1e414a:0x522f2b][j];
   for(let l=0;l<4;l++){
    const u=.096+l*.201,v=u+.201,h=.008+j*.004;
    quad(p(u,.246,h),p(v,.246,h),p(v,elevation(i*4+l+1),h),p(u,elevation(i*4+l),h),N,col,j===0?6:7);
   }
  }
  if(i===1){
   const circle=j=>p(.5+.262*cos(j*PI/8),1.342+.137*sin(j*PI/8),.012);
   for(let j=0;j<8;j++)quad(p(.5,1.342,.012),circle(j*2),circle(j*2+1),circle(j*2+2),N,edge,6);
  }
 }
}
function planter(g,o){
 const {turn,tri,near,disk}=g,blue=o.id==='hall-fern',c=blue?0x649e98:glaze;
 turn(0,0,[[.205,.021],[.212,.082,gold,6],[.231,.116,c],[.301,.518,c],[.28,.568,c],[.316,.593,gold,6],[.307,.659,c],[.269,.667,c]]);
 disk(0,.664,0,.273,.273,0x554037,3,true);
 fronds(g,0,.651,0,blue?1.06:.994,o.x+o.z,near);
 // Gilded flutes follow the taper of the ceramic urn.
 const blades=near?16:8;
 for(let i=0;i<blades;i++){
  const a=(i+.5)*tau/blades,v=[cos(a),0,sin(a)];
  const face=(t,r,y)=>[cos(a+t)*r,y,sin(a+t)*r];
  tri(face(-.108,.298,.502),face(0,.248,.167),face(.108,.298,.502),v,i%2?0xd1ae75:0xaa7445,6);
 }
}
function porcelain(g,o){
 const {turn,near,disk,quad}=g,c=o.i%2?0x547991:0x467875;
 const profile=near?[[.214,.015],[.229,.061,wood,3],[.192,.15,wood,3],[.233,.187,gold,6],
  [.166,.21,ivory],[.167,.236,c],[.227,.306,ivory],[.276,.405,ivory],[.283,.469,glaze],
  [.271,.55,glaze],[.231,.625,ivory],[.149,.693,c],[.102,.757,glaze],[.107,.823,glaze],
  [.143,.851,gold,6],[.118,.867,edge,6],[.095,.817,c]]:
  [[.212,.015],[.218,.191,wood,3],[.17,.216,ivory],[.284,.445,glaze],[.25,.586,ivory],[.101,.758,c],[.136,.859,gold,6]];
 turn(0,0,profile,near?16:8);
 disk(0,near?.816:.861,0,near?.095:.136,near?.095:.136,ink,0,true);
 if(!near)return;
 // Cobalt brushwork: repeating leaf medallions laid onto the vessel's belly.
 for(let i=0;i<8;i++){
  const a=i*PI/4,Q=(j,y,r)=>[r*cos(a+j),y,r*sin(a+j)],N=[cos(a),0,sin(a)];
  for(const k of signs)quad(Q(0,.375,.273),Q(k*.194,.459,.289),Q(k*.083,.548,.276),Q(0,.478,.29),N,c,5);
 }
}
function chest(g){
 const {trim,flat,box,near,quad}=g;
 trim(0,.378,0,.794,.707,.737,.042,oak,3,.016);
 trim(0,.798,0,.821,.132,.761,.046,wood,3,.024);
 for(const y of [.151,.715])trim(0,y,0,.825,.063,.769,.049,gold,6);
 for(const k of signs){
  box(k*.326,.45,0,.066,.853,.771,wood,3);
  box(0,.697,k*.391,.134,.164,.028,gold,6);
  if(!near)continue;
  for(const y of [.284,.416,.548]){
   const z=k*.373;
   quad([-.339,y,z],[.339,y,z],[.339,y+.006,z],[-.339,y+.006,z],[0,0,k],dark,3);
   const x=.398*k;
   quad([x,y,-.33],[x,y,.33],[x,y+.006,.33],[x,y+.006,-.33],[k,0,0],dark,3);
  }
  for(const j of signs)for(const y of [.15,.714]){
   const z=.389*k;
   quad([.326*j-.018,y,z],[.326*j,y+.018,z],[.326*j+.018,y,z],[.326*j,y-.018,z],[0,0,k],edge,6);
  }
 }
 flat(0,.694,.406,.042,.061,dark);
}
function remains(g,o){
 const {rod,trim,disk,tri,quad,near}=g,k=o.kind,ceramic=k==='vase'||k==='planter';
 const span=Math.max(.54,(o.collisionWidth||1)*.435);
 if(ceramic){
  const tint=k==='vase'?0x567d9a:0x599288;
  for(let i=0;i<10;i++){
   const a=i*2.4,x=cos(a)*(.228+.11*sin(a*4)),z=sin(a)*.33;
   const v=[x,.046,z],w=[x+.182*cos(a),.054,z+.157*sin(a)],u=[x-.109*sin(a),.087,z+.109*cos(a)],q=[x+.097,.153+.04*sin(i),z-.042];
   tri(v,w,q,unit(sin(a),.48,-cos(a)),i%2?ivory:tint,5);
   tri(v,u,q,unit(-sin(a),.68,cos(a)),i%3?ivory:gold,5);
  }
  if(k==='planter'){
   disk(0,.052,0,.24,.283,0x573b2c,3,true);
   for(let i=0;i<5;i++)quad([0,.081,0],[.24*cos(i),.142,.17*sin(i)],[.501*cos(i),.082,.412*sin(i)],[.208*cos(i+.42),.12,.208*sin(i+.42)],up,0x638455,7);
  }
  return;
 }
 for(let i=0;i<7;i++){
  const a=i*2.4,x=span*sin(a),z=.272*cos(a*1.7),q=[x,.055+.046*(i%3),z];
  rod(q,[x*.53,.067,z+.178*sin(i)],.033,i%3===0?gold:wood,i%3===0?6:3);
  tri(q,[x+.116,.05,z+.152],[x-.13,.059,z+.036],up,i%2?oak:dark,3);
 }
 if(['bench','stool','chair','sofa','seat'].includes(k))trim(-.086,.127,.056,k==='sofa'?1.04:.546,.158,.409,.074,k==='bench'?velvet:sea,7,.036);
 if(k==='clock'){disk(.168,.143,.054,.26,.237,ivory,5,true);rod([.168,.15,.054],[.317,.154,.148],.014,ink,6);}
 if(k==='table'||k==='desk')for(let i=0;i<5;i++)tri([-.34,.062,0],[.09,.191,-.26],[span*cos(i*1.9),.052,.37*sin(i)],up,i%2?ivory:glaze,5);
 if(k==='screen'||k==='crate')trim(.03,.101,-.15,.624,.082,.208,.032,k==='screen'?deep:oak,3);
}
const art={bench,stool:bench,chair:bench,desk,table:seating,seat:seating,sofa:seating,clock,screen,planter,crate:chest,vase:porcelain};
const cache=new WeakMap();
export function drawScenery(m,o,s,t=0,broken=false){
 const near=!s?.p||hypot(s.p.x-o.x,s.p.z-o.z)<6.4;
 const g=craft(m,o,near),key=(broken?2:0)+(near?1:0);
 // Reuse baked, opaque vertices rather than rebuilding curved pieces at 60Hz.
 // Small mesh inspection adapters use the ordinary parameterized geometry.
 const packed=typeof m.a?.append==='function'&&m.a.length%33===0;
 let variants=packed&&cache.get(o),vertices=variants&&variants[key];
 if(vertices){
  m.a.append(vertices);
 }else{
  const at=packed?m.a.length:0;
  if(broken)remains(g,o);else art[o.kind](g,o);
  if(packed&&m.a.length>at){
   if(!variants){variants=[];cache.set(o,variants);}
   variants[key]=m.a.data.slice(at,m.a.length);
  }
 }
 if(!broken&&o.kind==='clock'){
  const x=.124*sin(t*3.4);
  g.rod([0,1.338,.234],[x,.624,.234],.014,gold,6);
  g.disk(x,.624,.254,.128,.128,gold);g.disk(x,.624,.261,.091,.091,edge);
 }
}
