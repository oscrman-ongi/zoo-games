import {galleryY} from './balcony.mjs';
// Collectible-only geometry. World positions, prices and interaction IDs stay
// in world.mjs, so replacing the old icons cannot change heist balance.
const PI=Math.PI, TAU=PI*2, sin=Math.sin,cos=Math.cos;
const gold=[0x8f591f,0xb97d31,0xe6b64e,0xffdc85,0xb2823c,0xf2c367];
const silver=[0x687885,0x9ba7aa,0xd6dbdc,0xf8f9ee,0x919b9b,0xc5ccd0];
const blue=[0x22489b,0x295db9,0x478fe2,0x8fd5ff,0x153f8b,0x4470db];
const ice=[0x67859e,0x9ec5da,0xd1ebf4,0xffffff,0x7587b0,0xadd4ed];
const ruby=[0x7e1830,0xb41f40,0xf04d5a,0xffa193,0x76132e,0xd1374d];
const green=[0x126152,0x1a7b60,0x35b48d,0xadf5ce,0x0e574a,0x249c73];
const pearl=[0xc9b6a1,0xe4d3bc,0xf2dfcc,0xfff5e5,0xc3b3aa,0xe8d7de];
const arr=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const normal=(a,b,c)=>{
 const [x,y,z]=b.map((v,i)=>v-a[i]),[u,v,w]=c.map((a0,i)=>a0-a[i]);
 const n=[y*w-z*v,z*u-x*w,x*v-y*u],size=Math.hypot(...n)||1;
 return n.map(v=>v/size);
};
const cache=new Map();
function localModel(id,hi){
 const tris=[];
 const tri=(a,b,c,col,mat=6)=>tris.push([a,b,c,normal(a,b,c),col,mat]);
 const quad=(a,b,c,d,col,mat=6)=>{tri(a,b,c,col,mat);tri(a,c,d,col,mat);};
 function spans(a,b,palette,mat=6){
  for(let j=0;j<a.length;j++){const k=(j+1)%a.length;quad(a[j],a[k],b[k],b[j],palette[j%palette.length],mat);}
 }
 const poly=(n,cx,cy,cz,rx,ry,yAxis,angle=0)=>arr(n,i=>{
  const a=i*TAU/n+angle;
  return yAxis?[cx+cos(a)*rx,cy,cz-sin(a)*ry]:[cx+cos(a)*rx,cy+sin(a)*ry,cz];
 });
 function cap(c,r,col,up=true,mat=6){
  for(let j=0;j<r.length;j++){
   const a=r[j],b=r[(j+1)%r.length];if(up)tri(c,a,b,col,mat);else tri(c,b,a,col,mat);
  }
 }
 function block(x,y,z,w,h,d,col,mat=6){
  const X=x-w/2,U=x+w/2,Y=y-h/2,V=y+h/2,Z=z-d/2,W=z+d/2;
  const a=[[X,Y,Z],[U,Y,Z],[U,Y,W],[X,Y,W]],b=a.map(([u,,v])=>[u,V,v]);
  spans(b,a,[col],mat);
  quad(b[0],b[3],b[2],b[1],col,mat);quad(a[0],a[1],a[2],a[3],col,mat);
 }
 function disk(x,y,z,rx,ry,d,met,dial,mat=6,n=hi?18:10){
  const a=poly(n,x,y,z-d/2,rx*.86,ry*.86,false),b=poly(n,x,y,z-d*.31,rx,ry,false);
  const c=poly(n,x,y,z+d*.26,rx,ry,false),f=poly(n,x,y,z+d*.5,rx*.91,ry*.91,false);
  // Front and back discs include recessed bevels.
  spans(a,b,[met[0],met[1]],mat);spans(b,c,[met[1],met[2]],mat);spans(c,f,[met[2],met[3],met[3],met[5]],mat);
  cap([x,y,z+d*.5],f,dial,true,mat);cap([x,y,z-d*.5],a,met[1],false,mat);
 }
 function pipe(points,r,p,n=hi?6:4,mat=6){
  const rings=points.map(([x,y,z],j)=>{
   const p=points[(j+points.length-1)%points.length],q=points[(j+1)%points.length];
   const u=Math.atan2(q[1]-p[1],q[0]-p[0])+PI/2;
   return arr(n,k=>[x+cos(u)*cos(TAU*k/n)*r,y+sin(u)*cos(TAU*k/n)*r,z+sin(TAU*k/n)*r]);
  });
  // A torus along a closed path in the local XY plane.
  for(let i=0;i<rings.length;i++)spans(rings[i],rings[(i+1)%rings.length],p,mat);
 }
 function jewel(x,y,z,s,h,d,p,n=8){
  const girdle=poly(n,x,y,z,s,d,true,PI/n),cut=poly(n,x,y+h*.58,z,s*.58,d*.58,true,PI/n);
  const base=[x,y-h*.98,z];
  for(let i=0;i<n;i++){
   const k=(i+1)%n;
   if(hi&&s>.09){
    tri(girdle[i],girdle[k],cut[k],p[i%p.length]);
    tri(girdle[i],cut[k],cut[i],p[(i+1)%p.length]);
    const a=girdle[i],b=girdle[k],shoulder=[x+(a[0]+b[0]-2*x)*.37,y-h*.32,z+(a[2]+b[2]-2*z)*.37];
    tri(girdle[k],girdle[i],shoulder,p[(i+3)%p.length]);
    tri(shoulder,girdle[i],base,p[(i+4)%p.length]);
    tri(girdle[k],shoulder,base,p[(i+2)%p.length]);
   }else{
    quad(girdle[i],girdle[k],cut[k],cut[i],p[i%p.length]);
    tri(girdle[k],girdle[i],base,p[(i+3)%p.length]);
   }
  }
  cap([x,y+h*.58,z],cut,p[2]);
  if(hi)tri(cut[0],cut[1],[x,y+h*.582,z],p[3],1);
 }
 function orb(x,y,z,rx,ry,rz,p){
  const n=hi?8:6,h=poly(n,x,y,z,rx,rz,true,PI/n),
    top=poly(n,x,y+ry*.59,z,.81*rx,.81*rz,true,PI/n),bot=poly(n,x,y-ry*.58,z,.82*rx,.82*rz,true,PI/n);
  spans(h,top,p);spans(bot,h,p);
  for(let i=0;i<n;i++){
   const next=(i+1)%n;
   tri(top[i],top[next],[x,y+ry,z],p[2+(i%2)]);
   tri(bot[next],bot[i],[x,y-ry,z],p[i%3]);
  }
 }
 function dial(wrist,met,dialcol){
  const y=wrist?.333:.343,z=.043,r=wrist?.208:.235;
  if(wrist){
   block(0,.325,-.098,.233,.586,.079,0x20272e,7);
   for(let i=0;i<(hi?9:5);i++){
    const h=.071+i*(hi?.061:.121);
    if(Math.abs(h-y)>r*.73){
     block(0,h,-.053,.237,.051,.038,0x394653,7);
     block(-.114,h,-.054,.021,.048,.043,met[2]);
     block(.114,h,-.054,.021,.048,.043,met[2]);
    }
   }
  }else if(id===13){
   jewel(0,y+r+.012,0,.057,.073,.044,blue,6);
  }else{
   const ly=y+r+.041;
   block(0,ly,.018,.080,.065,.082,met[2]);
   pipe(poly(hi?12:8,0,ly+.065,.02,.050,.041,false),.014,met,4);
  }
  disk(0,y,z,r,r,.101,met,met[0]);
  cap([0,y,z+.062],poly(hi?18:10,0,y,z+.062,r*.876,r*.876,false),dialcol,true,wrist?6:5);
  block(.229,y,.031,.068,.049,.067,met[2]);
  const count=hi?12:4,c=poly(count,0,y,z+.065,.171,.171,false,PI/2);
  for(let i=0;i<c.length;i++){
   const p=c[i],k=i%3===0||!hi?.71:.83,n=[p[0]*k,y+(p[1]-y)*k,p[2]];
   const [a,b]=n,d=Math.hypot(p[0],p[1]-y)||1,dx=-(p[1]-y)*.010/d,dy=p[0]*.010/d;
   quad([a+dx,b+dy,p[2]],[a-dx,b-dy,p[2]],[p[0]-dx,p[1]-dy,p[2]],[p[0]+dx,p[1]+dy,p[2]],wrist?0xe6e4d8:0x57483e);
  }
  for(const [dx,dy,w] of [[-.09,.09,.020],[.104,.06,.010]]){
   const v=[0,y,z+.069];
   tri([-w,y-.016,v[2]],[w,y-.016,v[2]],[dx,y+dy,v[2]],wrist?0xffdf87:met[0]);
  }
  block(0,y,z+.074,.028,.028,.018,met[2]);
  if(hi&&wrist)cap([0,y-.088,z+.069],poly(10,0,y-.088,z+.069,.032,.032,false),0xd4af5e);
  if(hi)quad([-.128,y+.055,z+.070],[.126,y+.125,z+.070],[.108,y+.145,z+.070],[-.123,y+.078,z+.070],[.89,.94,1,.19],6);
 }
 function crown(){
  const n=10,S=.248, y=.172;
  const a=poly(n,0,y,0,S,.195,true,PI/n),b=poly(n,0,y+.052,0,S*1.11,.216,true,PI/n);
  const c=poly(n,0,y+.137,0,S*1.06,.207,true,PI/n),inner=poly(n,0,y+.133,0,S*.93,.172,true,PI/n);
  spans(a,b,gold);spans(b,c,gold);spans(c,inner,gold);
  for(let i=0;i<n;i++){
   const k=(i+1)%n,U=c[i],V=c[k],dx=(U[0]+V[0])*.53,dz=(U[2]+V[2])*.53,py=.51+(i%2?.09:0);
   const tip=[dx,py,dz],lip=[dx*.94,py-.05,dz*.94];
   tri(U,V,tip,gold[2+i%3]);tri(inner[k],inner[i],lip,gold[0+i%2]);quad(V,inner[k],lip,tip,gold[1]);quad(inner[i],U,tip,lip,gold[3]);
   if(hi||i%2===0)jewel(dx,py+.005,dz,.037,.054,.037,i%2?ruby:ice,4);
  }
  cap([0,.235,0],poly(n,0,.235,0,.222,.165,true),0x741333,true,7);
  jewel(0,.348,.212,.077,.09,.035,ruby,6);
 }
 function statuette(){
  // A miniature gold Garu sculpture on a dark stone base.
  block(0,.134,0,.40,.085,.29,0x2d3842,5);
  block(0,.183,0,.43,.033,.31,gold[2]);
  orb(0,.299,.015,.139,.122,.111,gold);
  orb(0,.453,.029,.162,.128,.128,gold);
  for(const s of [-1,1]){
   orb(s*.103,.574,.009,.046,.110,.047,gold);
   orb(s*.104,.225,.062,.063,.043,.060,gold);
   block(s*.054,.477,.144,.045,.018,.011,0x7a4617);
  }
  orb(.166,.343,.028,.063,.068,.063,gold);orb(0,.427,.157,.049,.031,.024,gold);
 }
 function necklace(){
  block(0,.260,-.130,.58,.342,.064,0x253d3a,7);
  const N=hi?13:7;
  const curve=i=>{const x=-.257+.514*i/(N-1);return [x,.35+1.86*x*x,.04-.41*x*x];};
  for(let j=0;j<N;j++){
   const [x,y,z]=curve(j);block(x,y,z,.046,.018,.025,gold[j%5]);
   if(hi&&(j%2===0))jewel(x,y-.014,z+.018,.020,.033,.023,green,4);
  }
  jewel(0,.284,.066,.122,.172,.095,green,8);jewel(0,.342,.051,.040,.054,.040,ice,4);
 }
 function chest(){
  block(0,.247,0,.50,.202,.32,0x6c392e,3);
  block(0,.355,.104,.47,.026,.114,gold[0]);
  block(0,.177,0,.523,.042,.342,gold[1]);
  block(0,.327,.163,.513,.025,.027,gold[2]);
  for(const x of [-.19,.19]){
   block(x,.259,.17,.04,.177,.022,gold[2]);block(x,.494,-.19,.035,.196,.03,gold[2]);
  }
  const A=[-.246,.353,-.13],B=[.246,.353,-.13],C=[.246,.594,-.237],D=[-.246,.594,-.237];
  quad(A,B,C,D,0x754438,3);quad(D,C,B,A,0x9a5e48,3);
  for(let i=0;i<(hi?9:5);i++){
   const a=TAU*i*.618,r=i%3*.048;
   const x=cos(a)*r*2.1,y=.338+(i%4)*.028,z=.074+sin(a)*r,n=hi?8:5;
   const front=poly(n,x,y,z+.011,.062,.057,false),back=poly(n,x,y,z-.011,.060,.055,false);
   spans(back,front,[gold[1],gold[4]]);cap([x,y,z+.011],front,gold[2]);cap([x,y,z-.011],back,gold[0],false);
   if(hi)cap([x,y,z+.013],poly(6,x,y,z+.013,.032,.030,false),gold[3]);
  }
  block(0,.289,.178,.080,.068,.028,gold[3]);block(0,.278,.196,.016,.022,.007,0x604420);
 }
 switch(id){
  case 0:dial(false,gold,0xf4e1b7);break;
  case 1:
   pipe(poly(hi?18:12,0,.284,0,.157,.164,false),.034,silver,hi?6:4);
   for(const k of [-1,1])block(k*.077,.442,0,.043,.061,.075,silver[2]);
   jewel(0,.493,.022,.129,.137,.105,ice);break;
  case 2:statuette();break;
  case 3:jewel(0,.333,0,.225,.28,.185,blue);break;
  case 4:dial(true,silver,0x234145);break;
  case 5:necklace();break;
  case 6:jewel(0,.363,.034,.26,.285,.20,ruby,10);break;
  case 7:crown();break;
  case 8:chest();break;
  case 9:dial(false,silver,0xd7e6e1);break;
  case 10:
   for(const s of [-1,1]){
    pipe(poly(hi?12:8,s*.12,.402,.015,.043,.057,false),.009,gold,4);
    block(s*.12,.304,.016,.027,.076,.027,gold[2]);
    orb(s*.12,.237,.028,.082,.090,.078,pearl);
   }break;
  case 11:
   jewel(0,.382,0,.271,.36,.218,ice,12);break;
  case 12:{
   // Hinged diadem with a central red pear and crystal drops.
   const a=poly(14,0,.07,0,.277,.206,true),b=poly(14,0,.131,0,.265,.204,true);
   spans(a,b,gold);
   for(let i=-2;i<=2;i++){
    const x=.106*i,y=.33-.063*Math.abs(i),z=.18-i*i*.017;
    block(x,(y+.09)/2,z,.023,y-.08,.027,gold[3]);
    jewel(x,y,z,i?.059:.089,i?.088:.159,.054,i?ice:ruby,hi?8:5);
    if(hi)orb(x,y+(i?.067:.11),z,.019,.019,.019,gold);
   }
   break;
  }
  case 13:
   block(0,.075,0,.524,.091,.206,0x273b42,5);
   block(0,.13,0,.471,.026,.202,silver[2]);
   for(const s of [-1,1])block(.195*s,.201,0,.075,.148,.125,silver[1]);
   dial(false,silver,0x244754);break;
  case 14:
   block(0,.076,0,.34,.1,.23,gold[1]);
   block(0,.228,0,.031,.25,.033,gold[2]);
   for(let i=0;i<8;i++){
    const a=i*PI/4;
    jewel(.164*cos(a),.382+.161*sin(a),.018,.092,.101,.06,green,hi?8:4);
   }
   orb(0,.382,.073,.092,.092,.079,gold);break;
  case 15:{
   block(0,.05,0,.35,.083,.302,gold[1]);
   block(0,.107,0,.299,.041,.25,gold[3]);
   const low=poly(6,0,.126,0,.144,.12,true),high=poly(6,0,.44,0,.095,.08,true);
   spans(low,high,green);
   for(let i=0;i<6;i++)tri(high[i],high[(i+1)%6],[0,.618,0],green[(i+2)%6]);
   if(hi)block(0,.149,0,.294,.026,.245,gold[2]);
   break;
  }
  case 16:{
   block(0,.055,0,.268,.089,.228,0x142633,5);
   block(0,.118,0,.213,.041,.186,gold[2]);
   const n=hi?12:6,ring=(y,r)=>poly(n,0,y,0,r,r,true);
   const shapes=[ring(.135,.101),ring(.205,.027),ring(.264,.046),ring(.359,.17),ring(.538,.166)];
   for(let i=0;i<4;i++)spans(shapes[i],shapes[i+1],gold);
   cap([0,.399,0],shapes[4],gold[0]);
   for(const s of [-1,1])pipe(arr(hi?9:5,(i)=>[s*(.184+.081*cos(i*TAU/(hi?9:5))),.413+.083*sin(i*TAU/(hi?9:5)),0]),.016,gold);
   break;
  }
  case 17:{
   block(0,.037,0,.412,.047,.193,0x341d25,7);
   const reel=poly(hi?19:10,0,.288,.062,.235,.235,false);
   spans(reel,reel.map(([x,y])=>[x,y,-.062]),gold);
   for(const s of [-1,1]){
    cap([0,.288,s*.062],reel.map(([x,y])=>[x,y,s*.062]),gold[3]);
    for(let i=0;i<5;i++){
     const a=i*TAU/5,p=[.146*cos(a),.288+.146*sin(a),s*.064];
     cap(p,poly(hi?10:5,...p,.049,.049,false),0x56352e);
    }
   }
   if(hi)orb(0,.288,0,.058,.058,.085,ruby);
   break;
  }
 }
 return tris;
}
export function drawLuxuryLoot(mesh,item,t,distance=0,heading=null){
 const hi=distance<8.75;
 const key=item.i*2+(hi?1:0);
 if(!cache.has(key))cache.set(key,localModel(item.i,hi));
 // An angled watch stand presents the dial from the player's approach
 // instead of presenting the back of the watch for half the inspection.
 const phase=t*.39+item.i*.58;
 const a=heading===null?phase:heading+.32*sin(phase*1.3),ca=cos(a),sa=sin(a);
 const rest=[.099,.076,.080,.046,.029,.078,.065,.145,.137,.099,.126,.021,.064,.026,.021][item.i]||0;
 const base=item.upper?galleryY:0;
 const y=base+1.189-rest+sin(t*2.3+item.i)*.006,z=item.z+.155;
 const xy=([x,h,v])=>[item.x+x*ca+v*sa,y+h,z+v*ca-x*sa];
 mesh.box(item.x,base+1.159,item.z+.23,.595,.046,.432,0x73404d,7);
 for(const [p,q,r,[nx,ny,nz],color,mat] of cache.get(key)){
  mesh.tri(xy(p),xy(q),xy(r),[nx*ca+nz*sa,ny,nz*ca-nx*sa],color,mat);
 }
 if(hi&&[1,3,5,6,7,11,12,14].includes(item.i)){
  const phase=Math.max(0,sin(t*2.0+item.i*1.4))**14;
  if(phase>.22)mesh.diamond(...xy([.13,.58,.075]),.025+.051*phase,.021+.065*phase,0xfff3d9,t,1);
 }
}
