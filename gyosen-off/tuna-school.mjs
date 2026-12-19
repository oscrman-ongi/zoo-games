import {seaHeight} from './sea-state.mjs';
// A feeding run in ship-relative coordinates. Target and visible school share
// one clock: a delayed animation frame or pause never desynchronizes a cast.
const {sin,cos,PI,hypot}=Math, tau=PI*2;
function smooth(a,b,x){x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)}
export function schoolAt(time=0){
 const t=Number.isFinite(time)?Math.max(0,time):0;
 // Let the crew sail for a few seconds before the first sign of feeding.
 // Later encounters have different spacing and fly-bys, not a fixed timer loop.
 const schedule=[0,32,74,110,153],group=Math.floor(t/153),clock=t-group*153;
 let slot=0;while(slot<3&&clock>=schedule[slot+1])slot++;
 const cycle=group*4+slot,age=clock-schedule[slot],side=cycle%2?1:-1;
 const offset=.65*sin((cycle+1)*2.13),gather=smooth(1.7,6.1,age);
 const close=smooth(2,8,age),pass=smooth(13.6,22.5,age);
 const life=smooth(.8,3.9,age)*(1-smooth(19.3,24,age));
 const feed=smooth(4.5,7.6,age)*(1-smooth(15.5,20.2,age));
 const x=side*(6.3+offset+4.0*close+10.6*pass+.31*sin(t*.79));
 const z=-24.4+(17.2+offset)*close+12.4*pass+.54*sin(t*.73);
 return {x,z,turn:side<0?'left':'right',side,feed,gather,
         window:age>=7.8&&age<15.1,visible:life>.005,cycle,life,age};
}
export function schoolQuality(time,mark){
 if(!mark||mark.wet===false||!Number.isFinite(mark.x)||!Number.isFinite(mark.z))return 0;
 const s=schoolAt(time);if(!s.visible)return 0;
 const distance=hypot(mark.x-s.x,mark.z-s.z);
 return s.life*s.feed*(1-smooth(1.7,4.8,distance));
}
// Match the actual swells of the world shader, not a flat billboard plane.
function surface(x,z,t){return seaHeight(x,z,t,.81)}
export function createTunaSchool(T,{scene}){
 // Single fixed-size batch; double sided unlit faces work in software too.
 const geo=new T.BufferGeometry(),maxTri=408;
 const pos=new T.BufferAttribute(new Float32Array(maxTri*9),3).setUsage(T.DynamicDrawUsage);
 const col=new T.BufferAttribute(new Float32Array(maxTri*9),3).setUsage(T.DynamicDrawUsage);
 geo.setAttribute('position',pos);geo.setAttribute('color',col);
 geo.boundingSphere=new T.Sphere(new T.Vector3(),37);
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false}));
 mesh.name='Tuna • feeding run';mesh.visible=false;scene.add(mesh);
 const white=new T.Color(0xfcfdf1),pearl=new T.Color(0xc9e4e9),blue=new T.Color(0x294866),
  slate=new T.Color(0x102537),silver=new T.Color(0x8acfe7),gold=new T.Color(0xfbb640),
  aqua=new T.Color(0x66dece),spume=new T.Color(0xcafff2);
 let n=0,t=0;
 function v(x,y,z,c,k=1){
  pos.setXYZ(n,x,y,z);col.setXYZ(n++,c.r*k,c.g*k,c.b*k);
 }
 // Bird-local axis: U spans the wings, V follows the flight path. Each
 // outer wing trails the shoulder beat and has dark primaries.
 function gull(s,i){
  const a=t*(.68+.042*i)+i*2.39,r=2.45+(i%4)*.73+(1-s.gather)*(3.7+i*.58);
  const dip=s.feed*Math.pow(Math.max(0,cos(1.1*t+i*2.23)),8);
  const u=cos(a),w=sin(a),x=s.x+r*u,z=s.z+r*w;
  const y=2.08+.58*i+.62*sin(a*1.46+i)+(1-s.gather)*1.4-dip*(2.50+.52*i);
  const k=s.life*(.77+.076*(i%4)),beat=t*(9.8+.38*i)+i;
  const effort=.36+.64*Math.max(0,sin(t*2.4+i));
  function p(l,h,d,c){
   v(x+k*(u*l-w*d),y+k*(h+.26*l-.55*d*sin(.94*t+i*2.23)*dip),z+k*(w*l+u*d),c);
  }
  for(let side=-1;side<=1;side+=2){
   const h=.18+.21*sin(beat)*effort,H=.1+.52*sin(beat-.50)*effort;
   p(0,0,-.23,pearl);p(0,.03,.19,white);p(side*.54,h,.12,white);
   p(0,0,-.23,pearl);p(side*.54,h,.12,white);p(side*.54,h,-.086,pearl);
   p(side*.54,h,.12,white);p(side*.54,h,-.086,pearl);p(side*.84,H*.72,-.09,pearl);
   p(side*.54,h,-.086,blue);p(side*.84,H*.72,-.09,slate);p(side*1.03,H,-.315,slate);
   p(0,.13,.23,white);p(side*.126,0,.08,white);p(0,-.06,-.39,pearl);
   p(0,-.11,.09,pearl);p(side*.126,0,.08,white);p(0,-.06,-.39,white);
  }
  p(0,.13,.23,gold);p(.025,.056,.42,gold);p(0,-.04,.19,gold);
 }
 // String of lopsided, short-lived foam flecks over the same moving
 // water surface as the boat. No luminous rings or fixed marker.
 function wake(s){
  for(let i=0;i<44;i++){
   const q=(t*(.69+.046*(i%5))+i*.618)%1;
   const offset=(sin(i*4.57)*1.9+cos(i*3.4)*.81)*(.48+q*.68);
   const duration=.32+.26*(.5+.5*sin(i*7.6+s.age*.88));
   if(q>duration)continue;
   const hx=s.x+offset*.82-s.side*q*2.8,z=s.z+(i%4-1.4)*.66-q*3.1+offset*.43;
   const w=(.10+.20*(i%5)/4)*(1+q)*s.life*s.feed, y=surface(hx,z,t)+.035;
   const f=.63+(1-q)*.27;
   v(hx-w,y,z-.10,pearl,f);v(hx+w*.85,y+.018,z+.08,white,f);
   v(hx+w*.25,y+.006,z+.27,pearl,f);
  }
 }
 // Bait flashes, followed by a much larger, dark-backed breaching tuna.
 // Tail, dorsal and both sides of the fish rotate through the breach arc.
 function breach(s,i){
  const big=i===0,period=big?9.3:1.78+(i%5)*.19,age=(s.age+i*.477+(big?.81+s.cycle*.32:0))%period;
  const p=age/(big?1.04:.55);
  if(p>=1.66||s.feed<(big?.63:.24))return;
  const a=big?-.45+s.cycle*.76:i*2.40+t*.68;
  const R=big?.1:.45+1.14*(i%4)/3;
  const dx=cos(a),dz=sin(a),u=Math.min(1,p),q=(u-.5)*(big?3.2:1.1);
  const x=s.x+R*dz+q*dx,z=s.z-R*dx+q*dz;
  const base=surface(x,z,t),height=4*u*(1-u);
  if(p<1){
   const scale=s.life*(big?1.09:.24+.04*(i%3)),y=base+(big?1.15:.47)*height-.11;
   const b=1.14-2.28*u,B=cos(b),H=sin(b);
   function f(l,h,w,c){
    const along=(l*B-h*H)*scale;
    v(x+dx*along-dz*w*scale,y+scale*(h*B+l*H),z+dz*along+dx*w*scale,c);
   }
   for(let sd=-1;sd<=1;sd+=2){
    f(.78,0,0,blue);f(.12,.23,0,slate);f(.12,0,.175*sd,silver);
    f(.78,0,0,white);f(.12,-.205,0,white);f(.12,0,.175*sd,silver);
    f(-.65,0,0,blue);f(.12,.23,0,slate);f(.12,0,.175*sd,silver);
    f(-.65,0,0,silver);f(.12,-.205,0,pearl);f(.12,0,.175*sd,white);
    f(-.47,0,0,blue);f(-.98,.315*sd,.075*sin(12*p),big?gold:silver);f(-.78,0,0,blue);
   }
   if(big){
    f(.20,.19,0,blue);f(-.055,.42,0,gold);f(-.13,.13,0,slate);
    for(let sd=-1;sd<=1;sd+=2){
     f(.31,.02,.13*sd,blue);f(-.23,-.17,.42*sd,slate);f(.06,-.05,.13*sd,blue);
    }
   }
  }
  const e=p<.5?p*2:(p-.87)/.79;
  if(e<0||e>=1)return;
  const amp=s.feed*s.life*(big?1.36:.66);
  for(let j=0;j<(big?18:5);j++){
   const g=j*2.4+i*3.67,r=(.04+.53*e)*amp,xx=x+cos(g)*r,zz=z+sin(g)*r;
   const h=amp*4*e*(1-e)*(.3+.52*(j%4)/3),w=amp*(1-e)*.076;
   v(xx-w,base+h*.63,zz,spume);v(xx+w,base+h*.76,zz+.04,aqua);
   v(xx+w*cos(g)+.14*h,base+h+.12*amp,zz+w*sin(g),white);
  }
 }
 function step(time=0,phase='deck'){
  const s=schoolAt(time);
  mesh.visible=s.visible&&(phase==='deck'||phase==='cast'||phase==='bite');
  if(!mesh.visible){s.visible=false;s.window=false;return s}
  n=0;t=Number.isFinite(time)?Math.max(0,time)%2048:0;
  for(let i=0;i<6;i++)gull(s,i);
  if(s.feed>.02)wake(s);
  for(let i=0;i<8;i++)breach(s,i);
  pos.array.fill(0,n*3); // Canvas traverses the whole buffer, unlike WebGL.
  geo.setDrawRange(0,n);pos.needsUpdate=true;col.needsUpdate=true;
  return s;
 }
 function dispose(){scene.remove(mesh);geo.dispose();mesh.material.dispose()}
 return {step,quality:schoolQuality,dispose};
}
