import {T,PI,TAU,group,mesh,mat,light,box,ball,cyl,ring,rod,brass,gold,bulb,makeActor} from './sculpt.mjs';
import {print} from './decor.mjs';
import {clamp} from './rules.mjs';
const {sin,cos,pow}=Math;
const ease=x=>1-pow(1-clamp(x),3);
const ruby=mat(0xde0028,.53,.21,{emissive:0x480004,emissiveIntensity:.37}),wine=mat(0x510c24,.2,.26),onyx=mat(0x130c1d,.21,.39),amber=light(0xff8726),white=light(0xfff9db);
function stamp(p,m,points,z,bevel,depth){
 const s=new T.Shape();s.moveTo(...points[0]);for(const pt of points.slice(1))s.lineTo(...pt);s.closePath();
 return mesh(p,new T.ExtrudeGeometry(s,{depth,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,steps:1}),m,0,0,z)
}
export function seven(){
 const a=group(),pts=[[-.73,.89],[.72,.89],[.72,.52],[.51,.16],[.32,-.29],[.21,-.89],[-.38,-.89],[-.23,-.36],[.02,.12],[.32,.51],[-.38,.51],[-.48,.3],[-.73,.3]];
 stamp(a,brass,pts,-.14,.09,.2);
 stamp(a,gold,pts,.09,.049,.042);
 stamp(a,ruby,pts,.158,.018,.045);
 for(let i=0;i<6;i++)ball(a,bulb,-.584+i*.22,.709,.206,.03,.03,.026,10);
 for(let i=0;i<6;i++)ball(a,amber,.525-.82*i/5+.215*(i/5)**2,.45-i*.224,.21,.029,.029,.023,10);
 return a
}
function coin(){
 const a=group();
 cyl(a,brass,0,0,0,1,.157,1,56).rotation.x=PI/2;
 for(let i=0;i<48;i++){const p=group(a,0,0,0);p.rotation.z=TAU*i/48;box(p,gold,0,.999,0,.036,.023,.131)}
 for(const n of [-1,1]){
  const f=group(a,0,0,.08*n,n===1?0:PI);
  for(const r of [.962,.91,.698])ring(f,gold,0,0,.005,r,.016,64,true);
  cyl(f,wine,0,0,.004,.684,.024,.684,56).rotation.x=PI/2;
  for(let i=0;i<24;i++){const p=group(f);p.rotation.z=i*PI/12;box(p,gold,0,.807,.018,.072,.072,.021).rotation.z=PI/4}
  for(const side of [-1,1]){
   ball(f,gold,side*.163,.316,.021,.114,.164,.06).rotation.z=side*-.225;
   ball(f,gold,side*.409,.105,.021,.105,.149,.061).rotation.z=side*-.42;
   ball(f,gold,side*.17,-.255,.026,.236,.184,.068).rotation.z=-side*.38
  }
  ball(f,gold,0,-.15,.024,.269,.231,.072);
 }
 return a
}
function machine(scene){
 const base=group(scene),rolls=[],chase=[];
 box(base,wine,0,0,-.52,5.79,3.16,.88,.21);
 box(base,gold,0,0,-.083,5.61,2.93,.18,.09);
 box(base,onyx,0,0,.007,5.48,2.79,.166,.078);
 for(const s of [-1,1]){
  for(const y of [1.058,1.342])box(base,brass,0,s*y,.121,5.36,.06,.088,.024);
  for(let j=0;j<21;j++)chase.push(ball(base,bulb,(j-10)*.247,s*1.19,.127,.059,.059,.05,12));
  box(base,ruby,s*2.555,0,.119,.214,2.05,.13,.046);
  for(let i=-3;i<=3;i++)ball(base,bulb,s*2.551,.287*i,.188,.055,.055,.04,10);
  box(base,gold,s*2.358,0,.234,.053,2.072,.105);
  box(base,brass,s*.778,0,.234,.047,2.08,.106)
 }
 // Wrap the same twelve symbols around three independent curved reels.
 for(let k=0;k<3;k++){
  const geo=new T.PlaneGeometry(1.506,2.074,1,36);
  const {uv,position}=geo.attributes;
  for(let j=0;j<position.count;j++){
   const u=position.getY(j);
   position.setZ(j,.237-.109*u*u)
  }
  geo.computeVertexNormals();
  mesh(base,geo,print('band',1,1,.32,.31),(k-1)*1.558,0,0);
  rolls.push({uv,position})
 }
 return {base,spin(stops,line,t){
  rolls.forEach(({uv,position},i)=>{
   const remain=Math.max(0,[2.02,2.57,3.32][i]-t);
   const offset=stops[i]+line-1+remain*Math.min(8,remain*14)-(remain?0:.063*sin(28*(t-[2.02,2.57,3.32][i]))*Math.exp(-10*(t-[2.02,2.57,3.32][i])));
   for(let j=0;j<uv.count;j++)uv.setY(j,1-(offset+.5-clamp(position.getY(j)/1.606,-.495,.495))/12);
   uv.needsUpdate=true
  });
  chase.forEach((x,i)=>x.material=(i+Math.floor(t*18))%5<2?white:amber)
 }}
}
export function shower(p){
 const coins=[],disk=group(),face=light(0xffdf73);
 cyl(disk,brass,0,0,0,.18,.034,.18,20);
 cyl(disk,face,0,0,0,.155,.037,.155,20);
 cyl(disk,brass,0,0,0,.122,.04,.122,20);
 box(disk,face,0,0,0,.112,.043,.112).rotation.y=.785;
 for(let j=0;j<84;j++){const c=disk.clone();p.add(c);coins.push(c)}
 // Falling coins are decoration: they never take a pointer or block a sight line.
 p.traverse(o=>{if(o.isMesh&&coins.some(c=>c===o.parent))o.raycast=()=>{}});
 return (t,H,limit=84)=>{
  coins.forEach((c,i)=>{
   const u=t-(i*.034)%2.3-(i>40?.55:0),side=i%2?1:-1,f=Math.abs(sin(i*37.17)),z=sin(i*81.3);
   c.visible=t>=0&&i<limit&&u>=0&&u<2.1;if(!c.visible)return;
   c.position.set(side*(.59+u*(1.18+2.45*f)),H*(-.24+u*(1.51+.64*Math.abs(cos(11*i)))-1.09*u*u),z*2.7+u*.63);
   c.rotation.set(i+u*6.33,z*9*u,u*4+f);c.scale.setScalar(.57+.55*f)
  })
 }
}
export function stage(world){
 const scene=new T.Scene(),lens=new T.PerspectiveCamera(52,1,.1,60);
 const hemi=new T.HemisphereLight(0xfff1df,0xb0506a,.62);
 const key=new T.DirectionalLight(0xfff0ce,1.75);key.position.set(-3,4,5);
 const back=new T.DirectionalLight(0xffac46,2.7);back.position.set(4,4,-5);
 const flash=new T.PointLight(0xffde91,11,15);scene.add(hemi,key,back,flash);
 const token=coin(),cabinet=machine(scene),cast=group(scene),logo=group(scene);
 const digit=seven(),digits=[digit,digit.clone(),digit.clone()];logo.add(...digits);
 scene.add(token);
 const garu=makeActor('garu'),ondas=makeActor('ondas');cast.add(garu.root,ondas.root);
 const rain=shower(scene);
 return (t,d,w,h)=>{
  const H=Math.max(8.9,6.72*h/w),z=12;
  lens.aspect=w/h;lens.fov=Math.atan(H/(2*z))*360/PI;lens.position.z=z;lens.updateProjectionMatrix();
  const end=t-5.16,duo=t-3.86,isEnd=end>=0;
 // A short knock as each reel locks, a longer one when the sevens land.
  let knock=0;if(!d.reduced){for(const at of [2.02,2.57,3.32])if(t>=at&&t<at+.2)knock=.085*(1-(t-at)/.2);if(isEnd&&d.jack&&end<.75)knock=.2*(1-end/.75)}
  lens.position.x=knock*sin(t*91);lens.position.y=knock*cos(t*77);
  flash.position.set(4.3*sin(t*3.6),2.5*cos(t*4),3);
  back.color.setHex(isEnd?0xffaf35:0xff5271);
  token.visible=t<1.38;
  if(token.visible){
   const v=ease(t/1.03),drop=clamp((t-.99)/.39);
   token.position.set(-1.4*(1-v),H*(.062-.31*(1-v)-.74*drop**2),2.3-6*(1-v)+drop*7);
   token.rotation.set(-.36+.52*sin(3.9*t)+drop*.94,TAU*(v-1)*1.37+.25*sin(t*6),.22*cos(t*5));
   token.scale.setScalar(1.76)
  }
  const machine=cabinet.base;
  machine.visible=t>=1.34&&t<3.86||isEnd&&!d.jack;
  if(machine.visible){
   const q=ease((t-1.34)/1.94);
   machine.rotation.set(isEnd?-.04:.26*(1-q),isEnd?.08*sin(t*3):-.72*(1-q),isEnd?.025*cos(t*2):.19*(1-q));
   const v=ease(end/.47);
   machine.position.set(isEnd?0:2.26*(1-q),H*(isEnd?.117:.029),isEnd?-7+v*5.75:6.36*(1-q)+.42);
   cabinet.spin(d.stops,d.line,t)
  }
  logo.visible=isEnd&&d.jack;
  if(logo.visible){
   logo.position.y=.112*H;
   digits.forEach((a,i)=>{
    const u=end-i*.107,q=ease(u/.58);
    a.visible=u>0;
    a.position.set((i-1)*(1.874+.48*(1-q)),(1-q)*2+.068*sin(4*t+i),-6+6.6*q+.22*sin(3*t+i));
    a.rotation.set(-.113+.12*sin(t*3+i),-PI*(1-q)+.12*sin(3*t+i),.072*(1-i)-.35*(1-q));
    a.scale.setScalar(1.08+.15*Math.exp(-6*Math.abs(u-.51)))
   })
  }
  cast.visible=duo>=0;
  if(cast.visible){
   const close=!isEnd,k=clamp(duo/1.3),pop=sin(k*PI);
   for(const [i,a] of [garu,ondas].entries()){
    const s=i?1:-1,jump=Math.max(0,sin((end-.26*i)*5.18)),sc=close?(i?1.77:2.05):Math.min(1.41,H*.099)*(i?.89:1);
    a.root.scale.setScalar(sc);
    a.root.position.set(s*(close?1.47:1.28),close?-sc*1.18+.62*pop:-.214*H+.21*jump,-.32+(close?2.52*k:0));
    a.root.rotation.y=-s*(close?.49-.52*ease(k*1.75):.29+.18*cos(end*3));
    a.head.rotation.x=close?-.16+.31*sin(k*PI*2):-.088+.112*sin(end*4);
    a.head.rotation.z=s*(close?-.23*pop:.087*sin(t*4));
    a.body.rotation.z=s*(close?.174*pop:.071*cos(t*4));
    if(close&&!d.triple){
     a.root.position.y-=.6*pop;
     a.head.rotation.y=s*.36*sin(4*PI*k)*pop;
     a.head.rotation.x=.23*pop*(i?1:-1);
     a.body.rotation.z=s*pop*(d.gross?.135:-.07);
    }
    a.body.rotation.x=close?-.14*pop:.077*cos(t*5)
   }
  }
  rain(d.jack||d.triple?end-.18:-1,H);
  world.project(scene,lens)
 }
}
