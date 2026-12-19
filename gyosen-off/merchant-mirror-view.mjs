import {glassFracture} from './camera-clue.mjs?v=36';
// The ghost trawler: an interrupted live feed from below the waterline.
// All coordinates below use the boat's frame. Nothing is ever reparented;
// the ship and its crew in the recording borrow only immutable mesh data.
const sin=Math.sin,cos=Math.cos,pi=Math.PI,clamp=n=>Math.max(0,Math.min(n,1));
const mix=(a,b,u)=>a+(b-a)*u;
function ease(a,b,t){const p=clamp((t-a)/(b-a));return p*p*(3-2*p)}
const vanishing=[['suzuki',1.86,6.0],['ondas',-.08,12.5],['arrow',-2.02,14.5],['nu',-4.57,20.2]];
// Nothing happens on the real deck between matched shots. The audience
// has a few seconds to check the same positions before we dive again.
export function mirrorShotAt(t){
 if(t>=23.1)return 'twins';
 if(t>=18.7||t>=10.9&&t<15.7||t>=3.1&&t<7.8)return 'water';
 return 'deck';
}
const cuts=[3.1,7.8,10.9,15.7,18.7,23.1];
// Stage the recording well below the visible islands: in the CPU renderer
// there is no depth-writing water surface to mask them.
const depth=-360;

export function createMirrorView(T,{boat,camera,actors}){
 const group=(parent,name)=>{const g=new T.Group();g.name=name;parent.add(g);return g;};
 const root=group(boat,'Mirror • scene'),overlay=group(camera,'Mirror • viewfinder');
 const ghosts=group(root,'Mirror • deep'),twins=group(root,'Mirror • deck'),comparison=group(root,'Mirror • actual crew');
 const saved=new Map(),up=new T.Vector3(0,1,0),look=new T.Matrix4(),target=new T.Vector3();
 root.visible=overlay.visible=false;
 let set=null,underwater=false,shot=null;
 function makeSet(){
  const cuboid=new T.BoxGeometry(),ball=new T.SphereGeometry(1,10,7),disc=new T.CylinderGeometry(1,1,1,28).rotateX(pi/2),
   torus=new T.TorusGeometry(1,.024,4,32),ice=new T.OctahedronGeometry(1),materials=new Map();
  function mat(color){
   if(typeof color!=='number')return color;
   if(!materials.has(color))materials.set(color,new T.MeshBasicMaterial({color,toneMapped:false,side:T.DoubleSide,fog:false}));
   return materials.get(color);
  }
  function shape(g,geo,c,x=0,y=0,z=0,w=1,h=1,d=1){
   const m=new T.Mesh(geo,mat(c));m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m;
  }
  const box=(g,c,...a)=>shape(g,cuboid,c,...a);
  // Keep only the small matte nose cap; the original cast mesh now owns
  // the eyes in every shot, with no coplanar or protruding face overlays.
  const noseCap=new T.SphereGeometry(1,18,11);
  const noseMat=new T.MeshLambertMaterial({color:0x241913,side:T.FrontSide});
  function portrait(g){
   shape(g,noseCap,noseMat,0,1.228,.539,.145,.091,.107);
   shape(g,ball,0x504039,-.025,1.266,.637,.044,.011,.008);
  }
  function duplicate(g,id){
   const source=actors[id]?.children?.[0]||actors[id];
   if(!source)return;
   const model=source.clone(!source.isMesh);
   model.position.set(0,0,0);model.rotation.set(0,0,0);model.visible=true;
   if(id==='nu'&&model.geometry?.attributes.color)portrait(g);
   g.add(model);return model;
  }
  // A separate vertex-colour stream grades both WebGL and Canvas footage
  // without touching any of the original position, index or normal buffers.
  function coldPrint(source,amount){
   const c=source.attributes.color;
   if(!c)return source;
   const color=c.clone(),g=new T.BufferGeometry();
   for(let i=0;i<c.count;i++){
    const r=c.getX(i),v=c.getY(i),b=c.getZ(i);
    color.setXYZ(i,mix(r,.07*r+.003,amount),mix(v,.32*v+.12*r+.018,amount),mix(b,.55*b+.14*r+.043,amount));
   }
   for(const [key,attr] of Object.entries(source.attributes))g.setAttribute(key,key==='color'?color:attr);
   if(source.index)g.setIndex(source.index);
   return g;
  }

  // A cold blue horizon, caustic shadows and drifting plankton. The software
  // renderer supplies its own water column in the 'underwater' render pass.
  ghosts.position.y=depth;
  const water=shape(ghosts,new T.SphereGeometry(29,24,14),new T.ShaderMaterial({
   side:T.BackSide,uniforms:{clock:{value:0}},
   vertexShader:`varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 ray;uniform float clock;
   void main(){
    vec3 d=normalize(ray);float t=clock*.42;
    float h=smoothstep(-.64,.86,d.y);
    float u=d.z/(1.26-d.y),s=sin(12.*u-1.5*t)+sin(23.*u+t)*.53;
    float shaft=pow(.51+.49*sin(51.*u+.7*s+t),5.);
    vec3 dark=vec3(.001,.005,.021),light=vec3(.024,.27,.33);
    vec3 col=mix(dark,light,h*h*(.90+.26*s+.3*shaft));
    col+=vec3(.2,.51,.47)*smoothstep(.55,.85,d.y+s*.03);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
  }));
  const dustGeo=new T.BufferGeometry(),dustPos=new T.BufferAttribute(new Float32Array(380*3),3);
  dustGeo.setAttribute('position',dustPos);
  const dust=new T.Points(dustGeo,new T.PointsMaterial({size:.026,transparent:true,opacity:.68,color:0xa0ebff,depthWrite:false}));
  dust.frustumCulled=false;ghosts.add(dust);
  const ship=group(ghosts,'Mirror • inverted trawler');
  const hull=boat.children.find(c=>c.isMesh&&c.geometry?.attributes?.color);
  if(hull){
   shape(ship,coldPrint(hull.geometry,1),new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
  }else box(ship,0x1a5565,0,-.45,0,5.7,.9,14);
  const copies=vanishing.map(([id,z,at])=>{
   const g=group(ship,'Mirror • '+id),model=duplicate(g,id);
   if(model?.isMesh){
    model.geometry=coldPrint(model.geometry,.61);
    model.material=new T.MeshBasicMaterial({vertexColors:!!model.geometry.attributes.color,side:T.DoubleSide});
   }
   const halo=shape(ship,torus,0x90faff,-2.08,1.06,z);
   halo.rotation.y=pi/2;
   const shards=Array.from({length:11},(_,i)=>shape(ship,ice,i%2?0x65dce9:0xd5ffff));
   return {id,g,z,at,halo,shards};
  });
  const surface=vanishing.map(([id,z])=>{
   const g=group(comparison,'Mirror • actual '+id);
   duplicate(g,id);
   return {g,id,z};
  });
  const marks=group(overlay,'Mirror • recording'),shutter=group(overlay,'Mirror • shutter');
  const bars=[-1,1].map(()=>box(shutter,0x021117));
  const corners=[];
  for(const i of [-1,1])for(const j of [-1,1]){
   const c=group(marks,'brackets');
   box(c,0xd9fffc,-i*.065,0,0,.13,.010,.001);
   box(c,0xd9fffc,0,-j*.062,0,.01,.13,.001);
   corners.push({c,i,j});
  }
  const rec=shape(marks,disc,0xff5f59,0,.83,0,.033,.033,.002);
  const scan=box(marks,0x60b6b9,0,0,0,1,.003,.001);
  // Matching oversized camera housings; the branching white fracture on the
  // glass itself is the clue. No colour-coding or light on either candidate.
  function rangefinder(g){
   const cam=group(g,'Mirror • camera');
   cam.position.set(0,.62,.445);
   box(cam,0x17202b,0,0,0,.685,.382,.212);
   box(cam,0xc6d6d5,0,.155,.009,.692,.082,.216);
   box(cam,0x708093,.234,.211,.004,.122,.045,.12);
   box(cam,0x24404a,-.226,.159,.12,.155,.066,.035);
   box(cam,0xdbf9f9,-.226,.159,.145,.128,.046,.018);
   box(cam,0x383d46,.277,-.035,.121,.113,.26,.061);
   for(let i=0;i<4;i++)box(cam,0x666c79,.25+.019*i,-.038,.154,.008,.21,.008);
   for(const [r,z,c] of [[.226,.116,0x0b1921],[.207,.147,0xb3c6be],[.185,.169,0x122c39],[.16,.186,0x145366],[.138,.19,0x072439]]){
    shape(cam,disc,c,-.024,-.007,z,r,r,.033);
   }
   shape(cam,disc,0xafe3e3,-.111,.051,.211,.027,.013,.005).rotation.z=.63;
   shape(cam,disc,0xee493d,-.279,.053,.12,.022,.022,.009);
   const crack=group(cam,'Mirror • cracked lens');
   crack.position.set(-.024,-.007,.219);
   for(const path of glassFracture)for(let i=1;i<path.length;i++){
     const [x,y]=path[i-1],[u,v]=path[i];
     box(crack,0xf7ffff,(x+u)/2,(y+v)/2,0,Math.hypot(u-x,v-y)+.009,path[0][1]===.151?.020:.014,.004).rotation.z=Math.atan2(v-y,u-x);
    }
   const reveal=group(cam,'Mirror • false eye');
   shape(reveal,disc,0xb31835,-.024,-.007,.221,.16,.16,.005);
   shape(reveal,disc,0xff6744,-.024,-.007,.227,.118,.118,.004);
   shape(reveal,disc,0x320311,-.024,-.007,.231,.033,.113,.005);
   shape(reveal,disc,0xffd2ad,-.069,.062,.239,.022,.022,.003);
   return {crack,reveal};
  }
  const pair=[-1,1].map(side=>{
   const g=group(twins,side<0?'Mirror • left':'Mirror • right');
   const body=group(g,'Mirror • body');
   body.position.y=-1;duplicate(body,'nu');
   const shadow=shape(twins,disc,0x73492e,side*1.04,.055,-1.08,.63,.4,.005);
   shadow.rotation.x=pi/2;
   return {side,g,shadow,...rangefinder(body)};
  });
  const push=group(camera,'Mirror • shove');
  const rubber=new T.MeshLambertMaterial({color:0x354958});
  const sleeve=new T.MeshLambertMaterial({color:0xea972d});
  const hands=[-1,1].map(side=>{
   const h=group(push,'deck glove');
   shape(h,ball,sleeve,0,-.38,.32,.115,.128,.56).rotation.x=.86;
   shape(h,disc,rubber,0,-.083,.062,.097,.087,.114).rotation.x=.51;
   shape(h,ball,rubber,0,.004,0,.091,.116,.053);
   shape(h,ball,rubber,-side*.08,.012,-.013,.037,.082,.032).rotation.z=.74*side;
   for(let j=0;j<4;j++){
    const x=(j-1.5)*.043;
    shape(h,ball,rubber,x,.099+sin(j*1.2)*.02,-.019,.023,.078,.025).rotation.z=-x*2;
   }
   return {h,side};
  });
  const splash=group(twins,'Mirror • overboard');
  const foam=Array.from({length:22},(_,i)=>shape(splash,ice,[0x77cbd6,0xd3fbff,0x9ee6f1][i%3]));
  const ripples=[0,1,2].map(()=>shape(splash,torus,0xc3f6fc));
  return {water,dustPos,ship,copies,surface,marks,bars,corners,rec,scan,pair,push,hands,splash,foam,ripples};
 }

 function aim(x,y,z,tx,ty,tz,bank){
  camera.position.set(x,y,z);
  look.lookAt(camera.position,target.set(tx,ty,tz),up);
  camera.quaternion.setFromRotationMatrix(look);camera.rotateZ(bank);
 }
 function finder(t,closed){
  const {bars,marks,corners,rec,scan}=set;
  overlay.visible=underwater||closed>0;
  if(!overlay.visible)return;
  const half=.19*Math.tan(camera.fov*pi/360);
  overlay.position.z=-.19;overlay.scale.setScalar(half);
  marks.visible=underwater&&closed<.05;
  for(const {c,i,j} of corners)c.position.set(i*camera.aspect*.94,j*.91,0);
  rec.position.x=camera.aspect*.89;rec.visible=sin(t*7)>.12;
  scan.position.y=(t*.52%1)*1.95-.97;
  scan.scale.x=camera.aspect*1.96;
  for(const [i,b] of bars.entries()){
   b.visible=closed>0;
   b.position.set(0,(i?1:-1)*(1.535-closed*1.06),.009);
   b.scale.set(2.2*camera.aspect,1.08,.002);
  }
 }
 const aboard=(e,id)=>e.aboard?e.aboard[id]===true:saved.get(actors[id])===true;
 function below(e,t){
  const {ship,copies,dustPos,water}=set;
  let shudder=0;
  ship.position.y=.18*sin(t*1.18);
  ship.rotation.set(.035*sin(t),.06*sin(.84*t),pi+.043*cos(t));
  for(const {id,g,z,at,halo,shards} of copies){
   const present=aboard(e,id);
   const dt=t-at,v=ease(-.04,.26,dt),k=clamp((dt+.045)/.65);
   if(present)shudder+=Math.exp(-Math.abs(dt)*20);
   g.visible=present&&v<1;
   g.position.set(-1.82,.035+.076*sin(2.2*t+z)+v*.75,z+.037*sin(t*2));
   g.rotation.set(-.39,-pi/2+.17*sin(t*1.55+z)+v*4,.075*cos(t+z),'YXZ');
   g.scale.set(1-v,(1-v)*(1+.48*sin(v*pi)),1-v);
   halo.visible=present&&k>0&&k<.75;
   halo.scale.setScalar(.08+1.13*Math.sqrt(k));
   for(let i=0;i<shards.length;i++){
    const m=shards[i],a=i*2.4,r=Math.sqrt(k)*(.64+.15*(i%5));
    m.visible=present&&k>0&&k<1;
    m.position.set(-1.91-.35*k,1.1+sin(a)*r+k*k,z+r*cos(a));
    m.scale.set(.026*(1-k),(.42+.049*i)*(1-k)*.65,.03*(1-k));
    m.rotation.x=pi/2-a;
   }
  }
  water.material.uniforms.clock.value=t;
  for(let i=0;i<dustPos.count;i++){
   dustPos.setXYZ(i,i*.618%1*14-3,((i*.419+t*(.02+.008*(i%4)))%1)*12-7,(i*.757%1)*23-13+.22*sin(t+i));
  }
  dustPos.needsUpdate=true;
  // Keep the empty berth in the frame. A second overturned Nu at the
  // lens reads like the disappearance failed, so hold the empty rail.
  compareCamera(t,true,0,.027*shudder*sin(31*t));
 }
 function compareCamera(t,below=false,near=0,shake=0){
  const w=Math.max(0,1.9-camera.aspect)*4.1;
  const side=below?-1:1, level=below?depth:0;
  const start=t<3.1?ease(0,2.7,t):1;
  const x=mix(11.3+1.55*(1-start)+w,5.18,near);
  const y=level+side*(3.3+.09*sin(t*1.4))-.2*near;
  const z=mix(-.88+.35*sin(t*.22),-3.42,near);
  const tx=mix(.82,2.2,near),ty=level+side*.91-.22*near;
  aim(x,y,z,tx,ty,mix(-.88,-3.45,near),.012*sin(t*1.6)+shake);
 }
 function onSurface(e,t){
  for(const {g,id,z} of set.surface){
   g.visible=aboard(e,id);
   g.position.set(1.82,.035+.016*sin(t*2.2+z),z);
   g.rotation.set(.04*cos(t+z),pi/2+.11*sin(t*1.55+z),-.034*cos(t+z),'YXZ');
  }
  compareCamera(t);
 }
 function onDeck(e,t){
  const {pair,push,hands,splash,ripples,foam}=set;
  const out=e.stage==='win'||e.stage==='lose',lose=e.stage==='lose';
  const side=out?e.choice:1,a=out?e.age:0;
  const rise=e.stage==='intro'?ease(23.1,26.0,t):1;
  const reach=ease(0,.64,a),pushOff=ease(.54,.69,a),p=clamp((a-.66)/1.24),follow=ease(.66,1.9,a);
  const reveal=ease(2.21,2.99,a),threat=lose?ease(3,3.76,a):0;
  const x=side*(1.04+4.39*p);
  const cy=1.04+4*2.10*p*(1-p)-1.96*p*p;
  const z=-1.08-.72*p;
  for(const twin of pair){
   const {g,crack,shadow}=twin,id=twin.side,selected=out&&id===side;
   crack.visible=id===e.realSide;
   twin.reveal.visible=lose&&!selected&&a>2.33;
   shadow.visible=!selected||p<.42;
   if(selected){
    const sink=Math.max(0,a-1.9);
    g.visible=sink<.15;
    g.position.set(x,cy-sink*9,z);
    g.rotation.set(-.035-.24*pushOff-1.9*p,-id*.31+.92*p,-id*(pi*1.13*p+.05*pushOff),'YXZ');
   }else{
    g.visible=true;
    const rock=t*2+id*.67;
    g.position.set(id*1.04,1.04+.017*sin(rock),-1.08);
    g.rotation.set(.018*cos(rock)-.11*reveal+.21*threat,-id*(.31+.39*follow-.70*reveal),.026*sin(rock)-id*(.1*follow+.19*threat));
   }
  }
  // Before the shove there must be no camera bias toward either twin.
  // Keep the whole cracked lens above the bottom row even on short phones.
  const dist=2.87+Math.max(0,1.38-camera.aspect)*2.6;
  const eyeX=mix(.48*reach+1.68*follow,-1.04,reveal);
  const eyeY=mix(1.25+.59*(1-rise)+.15*reach+1.22*follow,1.17+.03*threat,reveal);
  const eyeZ=mix(dist-1.08+.76*(1-rise)-(dist-1.86)*reach-.56*follow,1.53-.34*threat,reveal);
  const focusX=mix(reach*(1.04+4.37*p),-1.04,reveal);
  const focusY=mix(.77+.34*reach+.83*(cy-1.04)+sin(pi*p)*.28,.82-.06*threat,reveal);
  const bank=side*((.048*sin(pushOff*pi)-.104*sin(pi*p))*(1-reveal)+.038*sin(reveal*pi)+.058*threat);
  aim(side*eyeX,eyeY,eyeZ,side*focusX,focusY,z*(1-reveal)-1.08*reveal,bank+.006*sin(2*t));
  push.visible=out&&a>.13&&a<1.26;
  if(push.visible){
   const raise=ease(.13,.51,a)-ease(.86,1.26,a),lunge=pushOff-ease(.74,1.1,a);
   for(const {side:id,h} of hands){
    h.position.set(id*(.27+.15*lunge),-.89+.63*raise+.19*lunge,-.59-.59*lunge);
    h.rotation.set(-.34+.27*lunge,-id*.19,id*(.29-.24*lunge));
   }
  }
  const k=clamp((a-1.86)/.9);
  splash.visible=k>0&&k<1;
  if(splash.visible){
   splash.position.set(5.43*side,-.78,-1.8);
   for(let j=0;j<foam.length;j++){
    const m=foam[j],ang=j*2.4,r=(1.2+.19*(j%5))*Math.sqrt(k);
    m.position.set(cos(ang)*r,(1.32+.4*(j%6))*sin(pi*k)-k*1.37,sin(ang)*r);
    m.scale.set(.16*(1-k),(.47+.08*(j%4))*(1-k),.16*(1-k));
    m.rotation.set(sin(ang)*.58,0,-cos(ang)*.58);
   }
   for(let i=0;i<ripples.length;i++){
    const m=ripples[i],r=k*3.44-.34*i;
    m.visible=r>0;m.scale.setScalar(Math.max(.01,r));m.rotation.x=pi/2;m.position.y=.08*i;
   }
  }
 }
 function reset(){
  if(!root.visible)return;
  root.visible=overlay.visible=false;
  set.push.visible=underwater=false;shot=null;
  for(const [actor,visible] of saved)actor.visible=visible;
  saved.clear();
 }
 function step(e,dt){
  if(e?.kind!=='mirror'){reset();return;}
  if(!set)set=makeSet();
  if(!root.visible){
   for(const [id] of vanishing)if(actors[id])saved.set(actors[id],actors[id].visible);
   root.visible=true;
  }
  for(const actor of saved.keys())actor.visible=false;
  const intro=e.stage==='intro',t=intro?e.age:e.time;
  shot=intro?mirrorShotAt(t):'twins';
  underwater=shot==='water';
  ghosts.visible=underwater;
  comparison.visible=shot==='deck';
  twins.visible=shot==='twins';
  set.push.visible=false;
  if(underwater)below(e,t);
  else if(comparison.visible)onSurface(e,t);
  else onDeck(e,t);
  const close=intro?Math.max(...cuts.map(c=>ease(c-.20,c-.02,t)-ease(c+.02,c+.29,t))):0;
  finder(t,close);
  root.updateWorldMatrix(true,true);camera.updateWorldMatrix(true,true);
 }
 return {step,reset,get underwater(){return underwater;},get shot(){return shot;}};
}

