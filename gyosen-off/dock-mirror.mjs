import {castMember} from './dock-cast.mjs?v=36';
import {glassFracture} from './camera-clue.mjs?v=36';
import {PI,sin,cos,ease,mix,pulse,rng,gradient,line} from './dock-art.mjs?v=36';

export const mirrorTime=Object.freeze({water:4.45,shore:8.1,shutter:12.04,black:12.89,end:13.65});

// Two short curtain movements with separate attacks. Drive their timing
// from the same audio clock so a slow animation frame can't merge them.
export function playMirrorShutter(voice){
 if(!voice?.createBuffer)return;
 const rate=voice.sampleRate,buffer=voice.createBuffer(1,Math.ceil(rate*.24),rate);
 const data=buffer.getChannelData(0),noise=rng(671);
 for(const [start,pitch,level,decay] of [[0,1840,.32,88],[.011,704,.26,55],[.078,1220,.36,74],[.098,328,.31,44]]){
  let last=0;
  for(let j=Math.round(rate*start);j<data.length;j++){
   const t=j/rate-start,n=noise()*2-1;
   const click=.61*(n-last)+.24*sin(2*PI*pitch*t)+.34*sin(2*PI*.42*pitch*t);
   data[j]+=level*click*Math.exp(-decay*t)*Math.min(1,1400*t);last=n;
  }
 }
 const source=voice.createBufferSource();
 source.buffer=buffer;source.connect(voice.destination);source.start(voice.currentTime);
}

function glass(c,w,h,eye){
 const r=rng(67),radius=w/2;
 const g=c.createRadialGradient(radius,radius,0,radius,radius,radius);
 const stops=eye?['#fff7a7','#ffb448','#e43e21','#8c132c','#29081c']:['#09263e','#081931','#134157','#196888','#051527'];
 stops.forEach((v,i)=>g.addColorStop(i/4,v));
 c.fillStyle=g;c.fillRect(0,0,w,h);
 c.translate(radius,radius);
 for(let i=0;i<(eye?550:12);i++){
  const a=r()*2*PI,p=r()*.67+.04;
  if(eye){
   line(c,[[p*radius*cos(a),p*radius*sin(a)],[(.48+r()*.55)*radius*cos(a+.023),(.48+r()*.55)*radius*sin(a+.023)]],i%2?'#590e191f':'#ffea9033',r()*3.7);
  }else{
   c.strokeStyle=i%2?'#61cfdb25':'#10233180';c.lineWidth=1+r()*2.7;c.beginPath();c.arc(0,0,radius*(.07+i*.075),0,2*PI);c.stroke();
  }
 }
 if(!eye){
  c.fillStyle='#a9edf02e';c.beginPath();c.ellipse(-radius*.24,-radius*.58,radius*.97,radius*.26,-.41,0,2*PI);c.fill();
  c.fillStyle='#97e9f030';c.beginPath();c.ellipse(radius*.38,radius*.61,radius*.54,radius*.088,-.51,0,2*PI);c.fill();
 }
}

function rangefinder(A,parent,broken){
 const {group,mat,mesh,box,disk,orb,ring,glow,decal,rail,batch,T}=A;
 const cam=group(parent,'Dock • rangefinder',0,.563-1.02,.411);
 const shell=group(cam,'Dock • leather and chrome'),lens=group(cam,'Dock • coated optics',-.024,-.007,.216);
 const enamel=mat(0x122432,'glaze'),chrome=mat(0xaec3c3,'metal'),edge=mat(0x536476,'metal');
 const leather=decal('pebbled leather',256,128,(c,w,h)=>{
  const r=rng();c.fillStyle='#172534';c.fillRect(0,0,w,h);
  for(let j=0;j<2600;j++){c.fillStyle=j%2?'#5471835c':'#07121a63';c.fillRect(r()*w,r()*h,1+r()*2,1+r()*2);}
 });
 box(shell,leather,0,0,0,.685,.382,.212,.029);
 box(shell,chrome,0,.151,.006,.699,.084,.221,.011);
 box(shell,chrome,0,-.179,.001,.685,.026,.212,.01);
 box(shell,edge,.234,.211,.004,.122,.039,.12,.012);
 const strobe=box(cam,mat(0xc7d7cc,'light'),.108,.151,.119,.144,.048,.022,.004);
 box(shell,enamel,-.226,.155,.12,.155,.066,.035,.008);
 box(shell,mat(0x91d5dc,'glaze'),-.226,.155,.143,.118,.038,.014);
 box(shell,0x1b2530,.272,-.024,.117,.126,.247,.058,.017);
 for(let j=0;j<5;j++)box(shell,edge,.231+.018*j,-.03,.149,.006,.202,.005);
 disk(shell,mat(0xf35940,'light'),-.279,.055,.108,.018);
 for(const sign of [-1,1]){
  orb(shell,chrome,sign*.31,.103,-.11,.023);
 }
 const barrel=new T.CylinderGeometry(1,1,1,56);
 for(const [radius,z,h,c] of [[.217,.124,.042,enamel],[.204,.155,.021,chrome],[.193,.18,.032,edge],[.173,.196,.019,enamel]]){
  const o=mesh(shell,barrel,c,-.024,-.007,z,radius,h,radius);o.rotation.x=PI/2;
 }
 for(let j=0;j<64;j++){
  const a=j*PI/32;
  box(shell,chrome,-.024+.185*cos(a),-.007+.185*sin(a),.196,.01,.002,.002).rotation.z=a;
 }
 ring(shell,chrome,-.024,-.007,.208,.163,.009,64);
 ring(shell,mat(0x2a8c9b,'metal'),-.024,-.007,.212,.153,.004,64);
 batch(shell);
 disk(lens,decal('coated lens',512,512,(c,w,h)=>glass(c,w,h,false),'light'),0,0,0,.153);
 const iris=group(lens,'Dock • iris behind the glass',0,0,.001);
 disk(iris,decal('iris',512,512,(c,w,h)=>glass(c,w,h,true),'light'),0,0,0,.151);
 const pupil=disk(iris,mat(0x15061a,'light'),0,0,.001,.033,.132);
 disk(iris,mat(0xffd19c,'light'),-.037,.058,.002,.016);
 disk(iris,mat(0xffffe2,'light'),-.026,.074,.002,.006);
 const redGlow=glow(lens,0,0,.012,.83,0xff4129,.35);
 const glare=disk(lens,mat(0xc3f5f8,'light'),-.084,.064,.0045,.024,.01);glare.rotation.z=.56;
 const cracks=group(lens,'Dock • real fracture');
 if(broken)for(const [j,path] of glassFracture.entries())for(let i=1;i<path.length;i++){
  const [x,y]=path[i-1],[u,v]=path[i];
  const stroke=group(cracks,'glass',x*.95,y*.95,.0036);
  stroke.rotation.z=Math.atan2(v-y,u-x);
  const length=.95*Math.hypot(u-x,v-y),w=j?.0063:.009;
  box(stroke,mat(0x071c26,'light'),length*.5,-w*.34,0,length+.002,w*1.65,.0003);
  box(stroke,mat(0xf1ffff,'light'),length*.5,0,.00034,length+.002,w,.0003);
 }
 cracks.visible=broken;
 const straps=[-1,1].map(sign=>({
  sign,belt:rail(parent,0x4f2f23,[0,0,0],[1,0,0],.014)
 }));
 function expose(opened,t){
  for(const {sign,belt} of straps){
   A.between(belt,[sign*.253,-.255,.143],[sign*.31,cam.position.y+.108,cam.position.z-.123],.014);
  }
  iris.visible=!broken&&opened>.002;iris.scale.y=Math.max(.0001,opened);
  pupil.scale.x=.025+.02*(1-opened);
  pupil.position.x=.028*(1-ease(mirrorTime.shutter+.32,mirrorTime.shutter+.51,t));
  glare.position.x=-.08+.007*sin(t*2);
  redGlow.visible=iris.visible;redGlow.material.opacity=.29*opened;
  strobe.material=mat(!broken&&t>=mirrorTime.shutter&&t<mirrorTime.shutter+.16?0xffffff:0xc7d7cc,'light');
 }
 return {cam,iris,cracks,lens,expose};
}

function deepWater(c,w,h){
 const r=rng(734);
 gradient(c,w,h,[[0,'#6ce0df'],[.19,'#187388'],[.57,'#123e58'],[1,'#020e26']]);
 const top=c.createRadialGradient(w*.5,0,0,w*.5,0,h*.65);
 top.addColorStop(0,'#e7fffa');top.addColorStop(.42,'#42f1ff63');top.addColorStop(1,'#0c354200');c.fillStyle=top;c.fillRect(0,0,w,h);
 for(let i=0;i<81;i++){
  const x=w*(.27+r()*.5),s=1+r()*32;const ray=c.createLinearGradient(0,0,0,h);
  ray.addColorStop(0,'#c0fff92a');ray.addColorStop(.86,'#70d6ef00');
  c.fillStyle=ray;c.beginPath();c.moveTo(x,0);c.lineTo(x+s,0);c.lineTo((x-w*.48)*2+w*.46+s*1.8,h);c.lineTo((x-w*.48)*2+w*.46,h);c.fill();
 }
 for(let i=0;i<1800;i++){
  const x=r()*w,y=r()*h;c.fillStyle=i%3?'#97f4ee4a':'#e5ffec83';c.beginPath();c.arc(x,y,.16+r()**3*2,0,PI*2);c.fill();
 }
}

// Keep the physical piles through all three shots. Red bands, cream rings
// and the copper collar continue past the waterline at y = -0.8 m.
function landing(A,parent){
 const {T,group,mat,grain,box,cyl,orb,glow,ring,soft,lathe,rail,tube,flat,fade,haze,batch}=A;
 const quay=group(parent,'Dock • landing'),pier=group(parent,'Dock • pier timbers');
 const iron=mat(0x193143,'metal'),brass=mat(0xc2884d,'metal'),red=mat(0xc6492e),white=mat(0xf7d598);
 const planks=group(pier,'Dock • pier deck'),piles=[];
 const extension=1.5; // Finish the walk on the pier, beyond the end of the ramp.
 for(let j=0;j<17+extension/.25;j++){
  box(planks,grain(j%3,[0x956347,0xab7351,0x87583c][j%3]),0,-.06,-1.675+j*.25,2.98,.12,.247,.008);
  for(const x of [-1.252,1.252])cyl(planks,iron,x,.0008,-1.675+j*.25,.012,.002);
 }
 for(const x of [-1.28,1.28])box(planks,grain(3,0x60402a),x,-.241,.325+extension/2,.178,.242,4.25+extension);
 for(const z of [-1.23,.53,2.21])box(planks,grain(2,0x825439),0,-.434,z,3.30,.146,.194);
 batch(planks);
 for(const side of [-1,1]){
  for(const z of [-1.23,.53,2.21]){
   const post=group(pier,'Dock • piling',side*1.66,0,z);
   const wood=grain(1,0x6f4c37);
   cyl(post,wood,0,-2.47,0,.167,7.05);
   cyl(post,iron,0,1.045,0,.182,.075);
   cyl(post,brass,0,1.085,0,.153,.025);
   for(const h of [.763,-1.435,-3.85]){
    cyl(post,red,0,h,0,.171,.274);
    for(const k of [-1,1])cyl(post,white,0,h+k*.174,0,.172,.074);
   }
   for(const h of [.31,-.59,-2.3,-4.45]){
    cyl(post,iron,0,h,0,.175,.11);
    for(const k of [-1,1])ring(post,brass,0,h+k*.052,0,.176,.009,24).rotation.x=PI/2;
   }
   if(z===.53)piles.push(post);
   for(let i=0;i<3;i++)ring(post,0xbb8850,0,.405+i*.041,0,.183,.022,20).rotation.x=PI/2;
   batch(post);
  }
  for(const z of [-1.23,.53]){
   const x=side*1.66;
   tube(pier,0xe1b072,[[x,.435,z+.13],[x,.262,z+.84],[x,.435,z+1.55]],.023);
   rail(pier,grain(1,0x77503c),[x,-.61,z],[x,-2.06,z+1.65],.072);
  }
 }
 // First person. The gunwales and fenders pass to either side on the
 // walk down the short gangway. The dock beyond the ramp stays level.
 const vessel=group(quay,'Dock • berth',0,0,extension),hull=mat(0x296276);
 box(vessel,hull,0,-.192,4.99,9,.98,3.86);
 box(vessel,0x657878,0,.308,4.99,9,.021,3.86);
 const ramp=group(vessel,'Dock • gangway',0,.177,2.785);
 ramp.rotation.x=-.39;
 box(ramp,iron,0,0,0,1.34,.05,.78);
 for(let j=-3;j<=3;j++)box(ramp,brass,0,.035,j*.102,1.25,.018,.027);
 for(const side of [-1,1]){
  const x=side*.86;
  box(vessel,hull,side*2.59,.491,3.174,3.55,.393,.168);
  box(vessel,white,side*2.59,.677,3.174,3.55,.036,.187);
  for(let j=0;j<4;j++){
   cyl(vessel,iron,x+side*j,.932,3.19,.035,.56);
   ring(vessel,iron,x+.77*side+side*j,-.17,2.942,.186,.077,24);
  }
  for(const y of [.935,1.194])rail(vessel,white,[x,y,3.19],[side*4.16,y,3.19],.037);
  rail(vessel,white,[x,1.19,3.19],[x,1.19,3.96],.036);
  cyl(vessel,iron,x,.75,3.96,.039,.901);
 }
 batch(vessel);
 // Warm hanging streetlight, keyed against the cool moonlight.
 const lamp=group(quay,'Dock • pier light',1.292,0,-.65);
 cyl(lamp,iron,0,.133,0,.167,.266);cyl(lamp,iron,0,1.517,0,.069,2.921);
 for(const y of [.241,.306,2.722,2.931])cyl(lamp,brass,0,y,0,.096,.051);
 tube(lamp,iron,[[0,2.91,0],[-.05,3.26,.025],[-.31,3.388,.116],[-.864,3.388,.42],[-.954,3.25,.50],[-.954,3.165,.50]],.047);
 const shade=group(lamp,'Dock • shade',-.954,3.128,.50);
 cyl(shade,brass,0,.018,0,.107,.085);
 lathe(shade,iron,0,0,0,[[.383,-.169],[.335,-.113],[.174,-.03],[.084,0],[.077,.035]],36);
 ring(shade,brass,0,-.17,0,.382,.013).rotation.x=PI/2;
 cyl(shade,mat(0xffba65,'light'),0,-.173,0,.362,.012);
 orb(shade,mat(0xffefbe,'light'),0,-.198,0,.207,.126,.207);
 glow(shade,0,-.22,.24,2.52,0xffab4e,.71);
 const key=new T.PointLight(0xffbb6d,5.9,5.4,1.83);
 key.position.set(0,-.41,.53);shade.add(key);
 const pool=flat(quay,fade(0xffb759,.47,haze,true),0,.0011,.053,3.22,3.7);
 soft(quay,1.292,.0021,-.65,.88,.68,.68);
 batch(lamp);
 return {quay,pier,piles,lamp,pool};
}

// Reuse the two arm sections and the intact fingers of the baked model.
// Each hand turns into the side grip before the camera moves forward and
// then up, clearing the chin. The fingers never pass across the lens.
function photographer(A,copy){
 const {T,group,mesh}=A;
 const rigs=[];
 for(const [j,arm] of copy.arms.entries()){
  const sign=j===0?-1:1,src=arm.children[0];
  const node=group(copy.body,'Dock • camera arm '+sign);
  // The index buffer preserves partition()'s original triangle order.
  function piece(name,start,count,x,y){
   const geo=new T.BufferGeometry();
   // Retain only the referenced vertices, including for CPU depth tests
   // and culling. Other sections of this limb move independently.
   for(const [k,attr] of Object.entries(src.geometry.attributes)){
    const section=new T.BufferAttribute(new Float32Array(count*attr.itemSize),attr.itemSize);
    for(let i=0;i<count;i++)section.copyAt(i,attr,src.geometry.index.getX(start+i));
    geo.setAttribute(k,section);
   }
   const joint=group(node,name);
   mesh(joint,geo,src.material,-sign*x,-y,0);
   return joint;
  }
  const shoulder=piece('shoulder',930,144,.294,.763);
  const wrist=piece('wrist',0,144,.50,.741);
  const paw=piece('paw',144,786,.666,.759);
  const centre=new T.Vector3(sign*.294,.763-1.02,0);
  const mid=new T.Vector3(),end=new T.Vector3(),axis=new T.Vector3(sign,0,0),dir=new T.Vector3();
  arm.visible=false;
  function bone(part,from,to,length){
   dir.subVectors(to,from);
   part.position.copy(from);
   part.scale.x=dir.length()/length;
   part.quaternion.setFromUnitVectors(axis,dir.normalize());
  }
  function grip(close,lift,rise){
   const x=mix(.68,sign===1?.456:.455,close);
   end.set(sign*x,mix(.675,copy.cam.position.y+1.02-.019,close)-1.02,
    mix(.156,copy.cam.position.z-.064,close));
   mid.set(sign*(.501-.011*close),mix(.604,.482,close)-1.02+.192*rise,
    .041+.088*close+.199*lift);
   bone(shoulder,centre,mid,.206);
   paw.position.copy(end);
   end.x+=sign*.039*close;
   bone(wrist,mid,end,.182);
   paw.rotation.set(0,-sign*mix(.39,PI/2,close),sign*(.18-.18*close),'YXZ');
  }
  rigs.push({grip,paw,node,sign});
 }
 function pose(t){
  const close=ease(8.54,9.43,t),lift=ease(9.46,10.47,t),rise=ease(9.79,11.06,t);
  copy.cam.position.set(0,.563-1.02+.418*rise,.411+.399*lift);
  for(const rig of rigs)rig.grip(close,lift,rise);
 }
 return {rigs,pose};
}

export function mirrorScene(A,parent,actors,camera){
 const {group,mat,card,fade,decal,texture,glow,T}=A;
 const twin=broken=>{
  const actor=castMember(A,parent,'nu',actors.nu,{twin:true});
  actor.root.name=broken?'Dock • under the jetty':'Dock • waiting at the lamp';
  return {...actor,...rangefinder(A,actor.body,broken)};
 };
 const real=twin(true),copy=twin(false),twins=[real,copy];
 const hands=photographer(A,copy),site=landing(A,parent);
 const below=group(parent,'Dock • blue below');
 const sheet=card(below,decal('light shafts',1024,768,deepWater,'light'),0,-3.42,-4.4,18,9);
 sheet.name='Dock • down light';
 const ripple=texture('water ceiling',1024,512,(c,w,h)=>{
  const r=rng(44);
  gradient(c,w,h,[[0,'#72e1d9'],[.51,'#257688'],[1,'#133945']]);
  for(let i=0;i<1250;i++){
   const x=r()*w,y=r()*h,dx=r()*85+9;
   c.beginPath();c.ellipse(x,y,dx,1+r()*6,.142*sin(.018*x+.08*y),0,PI*2);
   c.fillStyle=i%4?'#8cece61e':'#f2f7cf42';c.fill();
  }
 });
 const surface=A.flat(below,mat(0xffffff,'light',ripple),0,-.798,0,14,12);
 surface.rotation.x=PI/2;
 const mist=glow(below,-.46,-1.34,-2.26,4.97,0x59dce9,.48);
 const r=rng(8652);
 const air=texture('bubble',96,96,(c,w,h)=>{
  const g=c.createRadialGradient(48,48,2,48,48,46);g.addColorStop(0,'#c2faf807');g.addColorStop(.7,'#9ae5f231');g.addColorStop(.95,'#a7f5ffb3');g.addColorStop(1,'#90d2f400');c.fillStyle=g;c.fillRect(0,0,w,h);
  c.strokeStyle='#ffffffdd';c.lineWidth=6;c.beginPath();c.arc(48,48,36,3.72,4.82);c.stroke();
 });
 const airMat=fade(0xcffcff,.86,air),bubbles=Array.from({length:67},(_,j)=>{
  const d=.025+.11*r()**3;const b=card(below,airMat,0,0,0,d,d);
  return {b,x:(j%2?-1:1)*(.50+1.68*r()),y:r()*4,z:r()*2.4-1.35,v:.47+r()*1.31,d};
 });
 // The same optical exposure plane is rendered in WebGL and Canvas.
 // Its position is camera-relative, independent of the live boat's roll.
 const exposure=card(parent,fade(0xffffff,0),0,0,0,.78,.34);
 exposure.name='Dock • shutter exposure';exposure.renderOrder=30;
 const a=new T.Vector3(),b=new T.Vector3();
 function step(home,t,i,shot){
  const dive=i===1,dt=t-mirrorTime.shutter;
  below.visible=dive;site.quay.visible=!dive;
  real.root.visible=dive;copy.root.visible=!dive;
  const eye=ease(.258,.378,dt);
  real.expose(0,t);
  copy.pose({x:0,z:0,nod:-.04+.084*pulse(1.59,1.97,2.05,2.52,t)-.08*ease(9.44,10.71,t),
   look:.124*(1-ease(.12,1.13,t)),tilt:.037*pulse(1.3,2.1,2.96,3.89,t)});
  hands.pose(t);
  copy.expose(eye*(1-ease(.806,.85,dt)),t);
  site.pool.material.opacity=.43+.017*sin(4*t);
  if(i===0){
   const walk=ease(-.43,2.79,t),k=ease(1.22,4.45,t),dip=pulse(.66,1.18,1.33,1.94,t);
   const step=.038*sin(t*PI*4.1)*(1-ease(1.6,2.36,t));
   shot(.27-.39*walk+.032*sin(t*6)*(1-k),1.91-.53*walk-.11*k-.083*dip+step,6.69-2.92*walk-.38*k,
    .11-.16*k,1.191+.175*pulse(.21,.89,1.2,1.81,t)-.236*walk-.14*dip,.12,46.9-6.7*k,-.139*step);
  }else if(dive){
   const d=t-mirrorTime.water,k=ease(.18,3.56,d);
   real.pose({x:-.04+.072*sin(d*1.48),y:-3.229-.077*d+.044*sin(3*d),z:-.089+.046*sin(d*2),
    reach:.64+.14*sin(d*3),nod:-.096+.061*sin(d*2.1),afloat:true});
   real.root.rotation.set(-.023+.036*sin(d*1.3),-.072+.094*sin(d*1.6),.122+.042*sin(d*2.1),'YXZ');
   for(const {b,x,y,z,v,d} of bubbles){
    b.position.set(x+.092*sin(t*3+y),((y+t*v)%4.47)-5.32,z);
    b.scale.set(d*(1+.13*sin(t*7+y)),d,1);
   }
   mist.material.opacity=.5+.115*sin(t*3);
   real.lens.getWorldPosition(a);parent.worldToLocal(a);
   shot(mix(-.36,a.x-.097,k),mix(-2.24,a.y+.153,k),mix(3.70,a.z+1.214,k),
    mix(0,a.x,k),mix(-2.16,a.y+.069,k),mix(-.013,a.z,k),43.4-9.4*k,-.026+.026*k);
  }else{
   // Stay in one continuous move from the invitation to the exposure.
   const close=ease(10.02,11.94,t),focus=ease(10.02,11.71,t),creep=ease(8.1,10.62,t);
   copy.lens.getWorldPosition(b);parent.worldToLocal(b);
   shot(mix(-.155,b.x,close),mix(1.264,b.y,close),mix(3.498-.298*creep,b.z+.834,close),
    mix(0,b.x,focus),mix(.908,b.y,focus),mix(.174,b.z,focus),40.6-10.7*close);
  }
  const fadeOut=ease(mirrorTime.black-.062,mirrorTime.black,t);
  const flash=dt>=0?1-ease(.091,.295,dt):0;
  exposure.visible=flash>0||fadeOut>0;
  if(exposure.visible){
   camera.getWorldPosition(exposure.position);camera.getWorldQuaternion(exposure.quaternion);
   exposure.translateZ(-.078);exposure.material.color.setHex(fadeOut>0?0x000000:0xfff8eb);
   exposure.material.opacity=fadeOut||.94*flash;
  }
 }
 return {step,real,copy,twins,hands:hands.rigs,site,exposure,shutter:playMirrorShutter};
}
