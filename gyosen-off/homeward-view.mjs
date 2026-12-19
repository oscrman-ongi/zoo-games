// Harbor approach cinematic. Keep the live vessel and crew transforms owned
// by world.mjs; only the shot and passing shoreline are overridden here.
const mix=(a,b,t)=>a+(b-a)*t;
const sat=x=>Math.max(0,Math.min(1,x));
const smooth=(a,b,t)=>{const x=sat((t-a)/(b-a));return x*x*(3-2*x);};
export function createHomewardView(T,{scene,boat,camera,actors={}}){
 const harbor=new T.Group();harbor.name='Homeward • harbor';harbor.visible=false;scene.add(harbor);
 const site=new T.Group();harbor.add(site);
 const materials=new Map(),cube=new T.BoxGeometry(),pole=new T.CylinderGeometry(1,1,1,8),stone=new T.DodecahedronGeometry(1,0),roof=new T.CylinderGeometry(1,1,1,3,1,false,Math.PI/2);
 const mat=(color,em=false)=>{const k=color+':'+em;if(!materials.has(k))materials.set(k,em?new T.MeshBasicMaterial({color,toneMapped:false}):new T.MeshLambertMaterial({color}));return materials.get(k);};
 function form(p,geometry,c,x,y,z,w,h,d,em=false){
  const o=new T.Mesh(geometry,mat(c,em));o.position.set(x,y,z);o.scale.set(w,h,d);p.add(o);return o;
 }
 const box=(p,c,x,y,z,w,h,d,em)=>form(p,cube,c,x,y,z,w,h,d,em);
 const column=(p,c,x,y,z,r,h,em)=>form(p,pole,c,x,y,z,r,h,r,em);
 const colors=[0x3d4449,0x515157,0x4d5458,0x606363];
 const nearBreakwater=new T.Group();site.add(nearBreakwater);
 function rubble(x,z,i,near=false){
  const o=form(near?nearBreakwater:site,stone,colors[i%4],x,-.22+Math.sin(i*1.73)*.30,z,1.08+.42*Math.cos(i),1.03+.16*Math.sin(i*4),1.3);
  o.rotation.set(.18*i,.39*i,.32*i);
 }
 for(let i=0;i<23;i++){
  rubble(8.4+Math.sin(i*11)*.36,9.8-i*1.38,i,true);
  if(i<13)rubble(-11.2+Math.sin(i*7)*.32,-3.6-i*1.36,i+4);
 }
 const mirrors=[],nearLamps=new T.Group();site.add(nearLamps);
 function lamps(x,z,i){
  column(nearLamps,0x242b30,x,2.34,z,.075,3.45);
  box(nearLamps,0x353642,x-.35,4.02,z,.74,.11,.13);
  box(nearLamps,0x2a333a,x-.69,3.97,z,.29,.25,.29);
  box(nearLamps,0xffd796,x-.69,3.85,z,.31,.095,.30,true);
  box(nearLamps,0xfff1bf,x-.69,3.966,z,.22,.108,.228,true);
  for(let j=0;j<7;j++){
   const o=box(nearLamps,[0xb68556,0xe5b678,0x886b51][(j+i)%3],x-1.59-j*.48,-.71,z+.04*Math.sin(j),.25+.18*Math.sin(j*3.2+i),.012,.11+.10*Math.sin(j));
   mirrors.push({o,j,i,x,z});
  }
 }
 const quay= new T.Group();site.add(quay);
 // Segment the pier top and cap the land-facing end: avoids the Canvas
 // painter treating the whole dock as an occluder in a close-up.
 for(let i=0;i<18;i++){
  const z=-23.05+i*1.948,near=z>-14&&z<3.2;
  const support=box(quay,0x555957,11.7,-.13,z,5.9,1.38,1.95);
  const deck=box(quay,0x8c8e81,11.63,.61,z,6,.20,1.95);
  support.userData.near=deck.userData.near=near;
 }
 const quayTrim=new T.Group();site.add(quayTrim);
 box(quayTrim,0xdea358,8.65,.719,-6.5,.14,.025,34,true);
 for(let i=0;i<8;i++){
  const z=9.5-i*4.4;
  column(quayTrim,0x2c2e31,9.03,.90,z,.15,.48);
  box(quayTrim,0x242c30,9,.31,z,.17,.18,.63);
  if(i%2===0)lamps(9.8,z-2,i);
 }
 // A single basalt headland under the harbor, with three walkable tiers.
 const island=new T.Group();island.name='Homeward • island village';site.add(island);
 const rocks=[0x474d53,0x52565a,0x62615e,0x373f48,0x696768];
 const tiers=[[14.2,.69,-12.9,66.5,11.2],[20.2,4.04,-13.5,57.7,17],[27.5,7.28,-15.2,48.8,14.4]];
 const P=[],C=[],tint=new T.Color();
 function tri(a,b,c,h){tint.setHex(h);for(const v of [a,b,c]){P.push(...v);C.push(tint.r,tint.g,tint.b);}}
 function quad(a,b,c,d,h){tri(a,b,c,h);tri(a,c,d,h);}
 const coast=[[-54,25],[-48,19],[-43,16],[-36,14],[-29,14],[-22,14],[-14,14],[-6,14],[2,14],[10.8,14],[16,18],[22,25],[25,33]];
 for(let i=0;i<coast.length-1;i++){
  const [z,x]=coast[i],[Z,X]=coast[i+1],mid=(z+Z)*.5,tx=(X+x)*.5-1.8*(.6+.38*Math.sin(i*8.1));
  tri([x,.69,z],[X,.69,Z],[tx,-.6,mid],rocks[(i+1)%5]);
  tri([X,.69,Z],[X-1.2,-1.23,Z],[tx,-.6,mid],rocks[(i+2)%5]);
  tri([x,.69,z],[tx,-.6,mid],[x-1.1,-1.23,z],rocks[(i+4)%5]);
  quad([x,.69,z],[45,.69,z],[45,.69,Z],[X,.69,Z],0x555c50);
  if(i>1&&i<11){
   const edge=20.2+.65*Math.sin(i*2.32),peak=9+3.3*Math.sin((i-1)*.27);
   quad([edge-3.5,.69,z],[edge,4.04,z],[edge,4.04,Z],[edge-3.5,.69,Z],rocks[i%5]);
   quad([27.4,4.04,z],[29.9,7.24,z],[29.9,7.24,Z],[27.4,4.04,Z],rocks[(i+1)%5]);
   tri([34.9,7.27,z],[38.7,peak,mid],[34.9,7.27,Z],rocks[(i+2)%5]);
   quad([34.9,7.27,Z],[38.7,peak,mid],[46.4,peak*.94,mid],[48.3,4.2,Z],rocks[(i+3)%5]);
   quad([48.3,4.2,Z],[46.4,peak*.94,mid],[44,-1.32,mid],[48,-1.3,Z],rocks[(i+4)%5]);
   tri([34.9,7.27,z],[38.7,peak,mid],[44,-1.32,mid],rocks[(i+3)%5]);
  }
 }
 for(let k=0;k<3;k++){
  const [x,y,z,l,d]=tiers[k];
  if(k){
   box(island,rocks[k],x+d*.5,y-.34,z,d,.68,l);
   for(let i=0;i<13;i++)box(island,rocks[(i+k)%5],x-.06,y-.34,z+(i-6)*l*.074,.24,.56+.16*Math.sin(i*2),l*.068);
  }
  box(island,k===0?0x606361:0x77786b,x+.92,y+.025,z,1.80,.045,l*.91);
  for(let i=0;i<11;i++)box(island,0x999486,x+.055,y+.055,z+(i-5)*l*.079,.13,.08,l*.075);
  for(let i=0;i<7;i++){
   const Z=z+(i-3)*l*.124+.39*Math.sin(4.4*i+k),X=x+4.45+(i%2)*.57;
   const h=1.9+.38*((i*7+k)%5),w=2.8+.34*((i+k)%3),f=3.1+.30*((i*5+2*k)%5);
   const wall=[0x99907d,0x978781,0x898a78,0x6f7b7b,0xa79774,0x825947][(i+k*3)%6],edge=X-w*.5,top=y+h+.02;
   box(island,0x4f5353,X,y+.16,Z,w+.22,.32,f+.14);box(island,wall,X,y+h*.51,Z,w,h,f);
   quad([edge-.2,top,Z-f*.56],[edge-.2,top,Z+f*.56],[X,top+.89,Z+f*.56],[X,top+.89,Z-f*.56],i%5===2?0x694c45:0x394653);
   quad([X,top+.89,Z-f*.56],[X,top+.89,Z+f*.56],[X+w*.56,top,Z+f*.56],[X+w*.56,top,Z-f*.56],0x303b48);
   for(const s of [-1,1])tri([edge,top,Z+f*.5*s],[X+w*.5,top,Z+f*.5*s],[X,top+.89,Z+f*.5*s],wall);
   box(island,0x665b54,X+.35,top+.67,Z+.68,.38,1.12,.44);
   box(island,0x32383d,X+.35,top+1.25,Z+.68,.49,.11,.51);
   box(island,0x353d3b,edge-.025,y+.51,Z,.09,.98,.53);
   for(const side of [-1,1]){
    const wz=Z+side*f*.295,wy=y+h*.68,lit=(i+side+k)%4!==0;
    box(island,0x393c39,edge-.035,wy,wz,.105,.59,.56);
    box(island,lit?0xffcd87:0x49565b,edge-.093,wy,wz,.045,.43,.39,lit);
    box(island,0x795f4b,edge-.126,wy,wz,.025,.044,.42);
    box(island,0xa39d8d,edge-.1,wy-.31,wz,.16,.07,.66);
   }
   box(island,0x9b9380,(edge+x+1.7)*.5,y+.05,Z,edge-x-1.51,.035,.52);
  }
 }
 function stairs(x,y,z,X,Y){
  for(let i=0;i<13;i++){
   const ox=mix(x,X,(i+.5)/13),oy=mix(y,Y,(i+1)/13);
   box(island,i%2?0x96978b:0xa09a87,ox,oy-.18,z,(X-x)/13+.05,.36,1.08);
   if(i%4===0)for(const Z of [z-.53,z+.53])column(island,0x4c4942,ox,oy+.255,Z,.045,.49);
  }
 }
 stairs(14.2,.72,5.55,20.6,4.08);stairs(20.9,4.08,-3.36,27.9,7.32);
 const light=new T.Group();light.name='Homeward • cliff lighthouse';light.position.set(29.2,7.30,-30.1);island.add(light);
 column(light,0x5e605c,0,.20,0,1.09,.39);column(light,0xc2bbae,0,2.32,0,.61,4.40);
 for(const y of [1.26,3.14])column(light,0x895450,0,y,0,.62,.61);
 column(light,0x394653,0,4.42,0,.94,.24);column(light,0xffda8a,0,4.92,0,.53,.70,true);
 for(let i=0;i<8;i++)column(light,0x354453,.60*Math.sin(i*Math.PI/4),4.91,.60*Math.cos(i*Math.PI/4),.036,.78);
 form(light,new T.ConeGeometry(.89,.71,8),0x824b42,0,5.64,0,1,1,1);
 for(let i=0;i<14;i++)for(let j=0;j<3;j++){
  const z=19.2-i*4.99,x=15.05+Math.sin(i*2.88)*.30;
  const r=form(island,stone,rocks[(i+j+1)%5],x-j*.44,-.38+j*.13,z+.37*j,1.2,.86+.07*j,.91);
  r.rotation.set(.17*i,.38*j,.20*i+j);
 }
 const cliffGeo=new T.BufferGeometry();
 cliffGeo.setAttribute('position',new T.Float32BufferAttribute(P,3));cliffGeo.setAttribute('color',new T.Float32BufferAttribute(C,3));cliffGeo.computeVertexNormals();
 const cliff=new T.Mesh(cliffGeo,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
 cliff.name='Homeward • connected basalt hill';island.add(cliff);
 const beacon=new T.Group();site.add(beacon);beacon.position.set(-8.7,0,1.1);
 column(beacon,0x45494b,0,.26,0,.69,.89);
 column(beacon,0x8e7965,0,1.65,0,.43,2.45);
 column(beacon,0xb7473a,0,2.73,0,.52,.39);
 column(beacon,0xea7360,0,3.02,0,.45,.22,true);
 const redLantern=column(beacon,0xffa080,0,3.17,0,.12,.23,true);
 const crane=new T.Group();site.add(crane);crane.position.set(10.8,.50,-14.2);
 box(crane,0x564837,0,.26,0,.94,.53,1.45);
 box(crane,0x544e3f,0,3,0,.34,5.3,.38);
 const boom=box(crane,0x817052,-1.91,5.32,0,4.66,.23,.28);boom.rotation.z=.23;
 const craneChain=column(crane,0x35373b,-4.14,3.97,0,.021,1.75);craneChain.visible=true;
 box(crane,0xc29453,-4.14,3.1,0,.21,.30,.26);
 const localEye=new T.Vector3(),eye=new T.Vector3(),aim=new T.Vector3(),up=new T.Vector3(0,1,0);
 const shot=new T.Matrix4(),q=new T.Quaternion(),boatQ=new T.Quaternion();
 let active=false,oldFog=null;
 function reset(){
  if(!active)return;
  harbor.visible=false;active=false;
  if(oldFog&&scene.fog){scene.fog.color.copy(oldFog.color);scene.fog.density=oldFog.density;}
  oldFog=null;
 }
 function step(end,age=0,dt=0,{dock=false}={}){
  if(!end?.home){reset();return false;}
  if(!active){active=true;harbor.visible=true;if(scene.fog?.color)oldFog={color:scene.fog.color.clone(),density:scene.fog.density};}
  const t=Math.min(5.5,Math.max(0,Number(age)||0)),arrive=smooth(.15,4.9,t),near=smooth(1.96,5.3,t),turn=smooth(1.15,5.1,t);
  site.position.set(mix(2.6,-2.7,near),0,mix(-21.0,1.9,arrive));site.rotation.y=.12*(1-turn);
  for(const {o,j,i,x,z} of mirrors){const f=t*(1.44+j*.22)+i*1.8+j*3.04;o.scale.x=.23+.14*Math.sin(f)+.37*(1-j/8);o.position.set(x-1.62-j*.49,.723+.026*Math.sin(f),z+.13*Math.sin(f+.67));}
  redLantern.scale.y=.17+.10*(.5+.5*Math.sin(4*t));
  for(const part of quay.children)part.visible=!dock||!part.userData.near;
  quayTrim.visible=nearLamps.visible=nearBreakwater.visible=!dock;
  if(scene.fog?.color){scene.fog.color.set(0x586c70);if(Number.isFinite(scene.fog.density))scene.fog.density=mix(.013,.007,near);}
  // High trailing view gives the trawler scale, then settles off the quay.
  // Sightline follows the hull, while the breakwater slides aft.
  boat.updateWorldMatrix(true,false);
  eye.set(mix(-9.0,-4.4,turn),mix(7.8,3.58,near)+.06*Math.sin(t*2.7),mix(16.4,8.8,turn));
  aim.set(mix(9.8,2.16,turn),mix(3.2,1.45,near),mix(-13.8,-6.0,turn));
  const glance=smooth(3.15,5.13,t);
  aim.x+=3.37*glance;aim.z+=1.9*glance;
  shot.lookAt(eye,aim,up);q.setFromRotationMatrix(shot);
  if(camera.parent){
   camera.parent.getWorldQuaternion(boatQ);
   q.premultiply(boatQ.invert());camera.parent.worldToLocal(localEye.copy(eye));
  }else localEye.copy(eye);
  camera.position.copy(localEye);camera.quaternion.copy(q);camera.updateWorldMatrix(true,false);
  harbor.updateWorldMatrix(true,true);
  return true;
 }
 return {step,reset};
}
