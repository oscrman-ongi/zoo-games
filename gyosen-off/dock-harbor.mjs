import {sin,cos,PI,rng,gradient,print,line} from './dock-art.mjs?v=36';

function sky(c,w,h,night){
 const r=rng();
 gradient(c,w,h,night?[[0,'#09132d'],[.5,'#203859'],[.77,'#568394'],[1,'#87b1b6']]:
  [[0,'#153760'],[.46,'#5881a6'],[.68,'#e09683'],[.79,'#ffc886'],[.91,'#ffd9a2'],[1,'#f8bb8c']]);
 const cx=w*.574,cy=.829*h;
 if(!night){
  const g=c.createRadialGradient(cx,cy,10,cx,cy,.44*h);
  g.addColorStop(0,'#fffed2');g.addColorStop(.28,'#ffcc7677');g.addColorStop(1,'#f7826100');
  c.fillStyle=g;c.fillRect(0,0,w,h);
  c.fillStyle='#ffffdf';c.beginPath();c.arc(cx,cy,18,0,PI*2);c.fill();
 }
 for(let i=0;i<68;i++){
  c.fillStyle=night?'#9bcee216':(i%3?'#ffdfb129':'#665b7521');
  const x=r()*w,y=(.27+r()*.57)*h,a=15+r()*110;
  for(let j=0;j<6;j++){
   c.beginPath();c.ellipse(x+j*a*.31,y+r()*4-2,a*(.1+r()*.58),.9+r()*6,.011,0,PI*2);c.fill();
  }
 }
 for(let j=0;j<3;j++){
  const ground=x=>h*(.817+.056*j+.039*sin(x*.011+j*3.1)+.028*sin(x*.024+j*7)+.009*cos(x*.071)+.008*sin(x*.12));
  c.fillStyle=(night?['#385475','#284663','#142e43']:['#ab8180','#73647a','#36475c'])[j];
  c.beginPath();c.moveTo(0,h);
  for(let x=0;x<=w;x+=4)c.lineTo(x,ground(x)+r()*2);
  c.lineTo(w,h);c.closePath();c.fill();
  if(j!==2)continue;
  for(let i=0;i<390;i++){
   const x=r()*w,y=h-2-r()*(h-ground(x))*.58,b=3+r()*10;
   c.fillStyle=r()<.5?'#1e344a':'#2d4554';c.fillRect(x,y,b,b);
   c.fillStyle=r()>.43?'#ffce7d':'#fe9162';c.fillRect(x+1,y+1,2+r()*3,1.5);
  }
 }
}
function timber(c,w,h){
 const r=rng(6881);c.fillStyle='#23343b';c.fillRect(0,0,w,h);
 const H=h/25;
 for(let j=0;j<25;j++){
  const y=j*H;
  for(let x=-r()*350;x<w;){
   const len=280+r()*370;
   c.save();c.beginPath();c.rect(x,y,len-1.3,H-1.7);c.clip();
   const l=32+8*r();
   c.fillStyle='hsl('+(20+12*r())+',16%,'+l+'%)';c.fillRect(x,y,len,H);
   for(let k=0;k<64;k++){
    const xx=x+r()*len-75,yy=y+r()*H,u=15+r()*190;
    c.beginPath();c.moveTo(xx,yy);c.bezierCurveTo(xx+u*.25,yy+1.5,xx+u*.61,yy-2.2,xx+u,yy+.4);
    c.strokeStyle=k%3?'#23192520':'#ffebca2b';c.lineWidth=.45+1.1*r();c.stroke();
   }
   c.fillStyle='#e2c6998c';c.fillRect(x,y,len,1.2);c.fillRect(x,y,1,H);
   c.fillStyle='#14192355';c.fillRect(x,y+H-3,len,2);
   for(const xx of [x+7,x+len-7])for(const yy of [y+8,y+H-8]){
    c.fillStyle='#25262c';c.beginPath();c.arc(xx,yy,1.6,0,2*PI);c.fill();c.fillStyle='#998669';c.fillRect(xx-1,yy-1,2,1);
   }
   c.restore();x+=len;
  }
 }
 // Wide pools of reflected light, under the lamps at each side of the pier.
 for(const x of [w*.295,w*.705]){
  const g=c.createRadialGradient(x,h*.2,8,x,h*.2,h*.44);
  g.addColorStop(0,'#ffc67486');g.addColorStop(1,'#f8953600');
  c.fillStyle=g;c.fillRect(x-h*.45,0,h*.9,h*.69);
 }
 for(let y of [25,h-32]){
  c.fillStyle='#e5ad54';c.fillRect(0,y,w,6);
  for(let x=0;x<w;x+=46){c.fillStyle='#162934';c.fillRect(x,y,20,6);}
 }
}
function ocean(c,w,h){
 const r=rng(144);
 gradient(c,w,h,[[0,'#548297'],[.38,'#337184'],[1,'#123e55']]);
 for(let i=0;i<5100;i++){
  const x=r()*w,y=r()*h,l=3+r()**3*54;
  c.fillStyle=r()>.52?'#9cd5c830':'#071a3a30';
  c.fillRect(x,y,l,r()*2.8);
 }
 for(let j=0;j<8;j++){
  const x=(.2+.08*j)*w;
  for(let k=0;k<114;k++){
   const z=r();c.fillStyle=k%3?'#f9bd6d65':'#ffa74b44';c.fillRect(x+(r()-.5)*(.005+z*.053)*w,h*z*.68,1+r()*14,1+r()*2);
  }
 }
}
export function harbor(A,root,boat){
 const {T,group,mesh,box,orb,cyl,card,flat,mat,rail,tube,ring,soft,glow,grain,decal,batch}=A;
 const port=group(root,'Dock • north pier'),facade=group(port,'Dock • customs arcade');
 const world=group(port,'Dock • harbor water'),land=group(world,'Dock • distant shore');
 const steel=mat(0x244052,'metal'),gold=mat(0xcc9041,'metal'),lamp=mat(0xffe1a0,'light'),white=mat(0xfff5c9,'light');
 const red=mat(0xbf4734),wood=grain(3,0x965e3c),blue=mat(0x265767);
 const backdrops=[false,true].map(n=>decal('dusk'+n,2048,512,(c,w,h)=>sky(c,w,h,n),'light'));
 const back=[];
 for(const s of [-1,1]){
  const m=card(world,backdrops[0],0,10.8,44*s,185,24);m.rotation.y=s===1?PI:0;
  back.push(m);
 }
 const water=flat(world,decal('water',1024,512,ocean,'unlit'),0,-.8,0,90,90);
 water.name='Dock • harbor surface';
 const sparkle=group(world,'Dock • ripples');
 for(let i=0;i<51;i++){
  const stripe=flat(sparkle,mat([0xffcf8c,0x9ed8e2,0x7db4ba][i%3],'unlit'),sin(19*i)*10,-.787,-6.5-(i%17)*1.23,.38,.041);
  stripe.userData.offset=stripe.position.x;
 }
 const tower=group(land,'Dock • lighthouse',-1.06,-.81,-18);
 cyl(tower,steel,0,.3,0,1.08,.64);cyl(tower,0xefe1c1,0,2.2,0,.47,3.6);
 for(let j of [1,2.25,3.5])cyl(tower,red,0,j,0,.475,.54);
 cyl(tower,steel,0,4.07,0,.71,.18);cyl(tower,white,0,4.46,0,.36,.61);
 for(let j=0;j<6;j++)cyl(tower,steel,.42*sin(j*PI/3),4.46,.42*cos(j*PI/3),.026,.62);
 mesh(tower,new T.ConeGeometry(.64,.49,10),red,0,5,0);
 const beacon=glow(land,-1.06,3.65,-17.41,3,0xffba65);
 for(const s of [-1,1]){
  const village=group(land,'Dock • fishing village',0,0,s*23);
  for(let j=0;j<23;j++){
   const x=(j-11)*1.95,z=cos(j*3)*.64,h=.692+.34*(j%4);
   box(village,[0x49595b,0x775948,0x486173,0x7f7159][j%4],x,h/2-.6,z,1.83,h+.55,1.68);
   const roof=mesh(village,new T.ConeGeometry(1,.73,4),steel,x,h+.035,z,1.59,1,1.59);
   roof.rotation.y=PI/4;
   for(let k of [-1,0,1])box(village,(j+k)%3?lamp:blue,x+k*.46,h-.89,z-s*.856,.25,.34,.03);
  }
  box(village,steel,0,-.67,0,50,.57,4);
 }
 land.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=false;});batch(land);
 const deck=flat(port,decal('old cedar',2048,1024,timber,'paint'),0,0,0,21,11);
 deck.name='Dock • walkable pavement';deck.castShadow=false;
 box(port,0x393837,0,-.38,0,21,.742,11).castShadow=false;
 const trim=group(port,'Dock • quay ironwork');
 for(const s of [-1,1])for(const side of [-1,1]){
  const moor=group(trim,'Dock • mooring',side*2.54,0,5.13*s);
  box(moor,steel,0,.035,0,.57,.07,.49);
  cyl(moor,steel,0,.24,0,.137,.34);cyl(moor,gold,0,.44,0,.21,.06);
  for(let j=0;j<4;j++)ring(moor,0xd0a16a,0,.11+.054*j,0,.17,.03,22).rotation.x=PI/2;
  for(const d of [-1,1])for(const f of [-1,1])cyl(moor,gold,d*.223,.081,f*.176,.023,.022);
  tube(moor,0xd0a16a,[[side*.184,.12,0],[side*.34,.089,-s*.04],[side*.77,.046,-s*.081],[side*1.42,.053,0],[side*2.05,.193,s*.05],[side*2.467,.271,s*.018]],.03);
  box(trim,steel,side*5.1,.58,s*5.14,.2,1.16,.2);
  rail(trim,steel,[side*5.1,1.07,s*5.14],[side*9,1.07,s*5.14],.046);
  soft(port,side*2.54,.002,5.13*s,1.2,.65,.70);
 }
 batch(trim);
 const decor=group(facade,'Dock • fish market');
 const windows=decal('lamp windows',512,256,(c,w,h)=>{
  gradient(c,w,h,[[0,'#ad6845'],[.5,'#f8ac5f'],[1,'#ffe0a1']]);
  for(let i=0;i<=7;i++){c.fillStyle='#293436';c.fillRect(i*73-5,0,10,h);}
  for(let y of [0,120,244])c.fillRect(0,y,w,12);
 },'light');
 const board=decal('co-op',512,120,(c,w,h)=>{
  c.fillStyle='#253d41';c.fillRect(0,0,w,h);c.strokeStyle='#dbb37c';c.lineWidth=5;c.strokeRect(6,6,w-12,h-12);
  print(c,'北 海 漁 協',w/2,h*.53,74,'#ffe0a1');
 });
 for(const side of [-1,1]){
  const x=side*5.68,wall=group(decor,'Dock • market side',x,0,-4.27);
  box(wall,blue,0,1.64,0,5.45,3.28,.19);
  for(let j=0;j<21;j++)box(wall,j%2?0x334b50:0x385457,(j-10)*.26,1.59,.111,.244,3.15,.084);
  box(wall,steel,0,3.13,.26,5.76,.23,1.38);
  box(wall,wood,0,2.92,.86,5.76,.22,.147);
  for(const j of [-2.57,2.57])box(wall,wood,j,1.51,.35,.205,3.02,.23);
  box(wall,wood,0,1.1,.22,4.8,.125,.345);
  card(wall,windows,0,1.82,.181,4.44,1.19);
  card(wall,board,-side*1.02,2.63,.206,1.53,.35);
  const lx=side*3.41;
  rail(decor,steel,[lx,3.14,-3.5],[lx,2.56,-3.5],.023);
  cyl(decor,steel,lx,2.52,-3.5,.133,.099);
  orb(decor,mat(0xffb453,'light'),lx,2.235,-3.5,.199,.295,.199);
  cyl(decor,steel,lx,1.946,-3.5,.13,.051);
  for(let j=-2;j<=2;j++)ring(decor,red,lx,2.235+j*.085,-3.5,.199*Math.sqrt(1-(j*.085/.295)**2),.009,20).rotation.x=PI/2;
  glow(facade,lx,2.235,-3.25,1.31,0xff9426,.66);
  for(let j=0;j<3;j++){
   const X=side*(4.8+.12*j),Y=.205+j*.423;
   box(decor,j%2?0x476976:0x336271,X,Y,-2.94,1.18,.41,.82);
   box(decor,0x819f9e,X,Y+.15,-2.94,1.22,.078,.86);
   for(let k=-4;k<=4;k++)box(decor,steel,X+k*.113,Y-.035,-2.526,.051,.163,.018);
  }
  const buoy=group(decor,'Dock • life ring',side*4.76,1.85,-3.98);
  ring(buoy,red,0,0,0,.39,.102);
  for(let i=0;i<4;i++)mesh(buoy,new T.TorusGeometry(.39,.107,8,6,.47),0xf4e8c8).rotation.z=i*PI/2+.4;
 }
 const cord=Array.from({length:17},(_,i)=>[(i-8)*.455,2.76+.0073*(i-8)**2,-3.29]);
 tube(decor,steel,cord,.014,24);
 for(const [i,[x,y,z]] of cord.entries()){
  if(i%2===0){cyl(decor,steel,x,y-.06,z,.028,.12);orb(decor,lamp,x,y-.154,z,.052,.077,.052);
   glow(facade,x,y-.151,z+.064,.48,0xffaf5a,.56);}
 }
 batch(decor);
 const vessel=group(world,'Dock • your trawler',.27,-.09,10.1);
 const hull=boat?.children?.find(c=>c.isMesh&&c.geometry?.attributes?.color);
 if(hull){
  const model=mesh(vessel,hull.geometry,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.79}));
  model.castShadow=model.receiveShadow=false;
 }
 for(const x of [-4.8,2.8])glow(vessel,x,1.17,-2.6,1.18,0xffce81,.53).rotation.y=PI;
 return {port,facade,deck,vessel,step(route,t,offshore=false){
  const night=route==='mirror';facade.visible=!night;
  // Leave the existing quay at the landward end of the short jetty.
  port.position.z=night?-7.3:0;world.position.x=night?-6.12:0;
  port.visible=!offshore;
  vessel.visible=route==='escape';
  vessel.rotation.y=PI/2;
  vessel.position.y=-.15+sin(t*1.97)*.055;vessel.rotation.z=sin(t*1.69)*.015;
  for(const o of back)o.material=backdrops[+night];
  beacon.material.opacity=.4+.42*(.5+.5*cos(t*2.6))**7;
  sparkle.children.forEach((o,i)=>{
   o.position.x=o.userData.offset+.26*sin(t*1.3+i);
   o.scale.x=.31+.29*cos(t*2.2+i*8);
  });
 }};
}

export function dockLights(T,root){
 const sky=new T.HemisphereLight(0xfff4e2,0xb8bacb,1.62);
 const sun=new T.DirectionalLight(0xffddb5,2.24),rim=new T.DirectionalLight(0xffbe83,2.47);
 sun.position.set(-4.6,7.5,4.6);rim.position.set(4,3,-6);root.add(sky,sun,rim);
 sun.castShadow=true;
 Object.assign(sun.shadow.camera,{left:-5.33,right:5.33,top:4.34,bottom:-4.34,near:.2,far:21});
 sun.shadow.camera.updateProjectionMatrix();
 sun.shadow.mapSize.set(1536,1536);sun.shadow.normalBias=.009;
 sun.shadow.bias=-.00019;sun.shadow.radius=2.1;
 let was='';
 return mode=>{
  if(was===mode)return;was=mode;
  const deep=mode==='deep',cold=mode==='night'||deep;
  sky.color.setHex(deep?0x90ebff:cold?0xb6e4ff:0xfff2dd);sky.groundColor.setHex(deep?0x5673ab:cold?0x7190aa:0xbbbdce);
  sky.intensity=deep?1.71:cold?1.36:1.58;
  sun.color.setHex(deep?0x91f6ff:cold?0xc4ebff:0xffdbad);sun.intensity=deep?1.91:cold?1.83:2.21;
  rim.color.setHex(cold?0x64ddff:0xffbb82);rim.intensity=deep?3.8:cold?3.7:2.43;
 };
}
