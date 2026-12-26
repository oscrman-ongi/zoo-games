// Shared scenery and stand-in figures for the closing films and the race track.
import {T,PI,TAU,vec,group,mesh,mat,light,box,plane,ball,cyl,ring,rod,gold,black,leather,bulb,makeActor} from './sculpt.mjs';
import {print,stack,drape,column,lamp,medallion,chandelier} from './decor.mjs';
import {makeGuest} from './guests.mjs';
import {clamp} from './rules.mjs';
const {sin,cos,abs,max,min,exp}=Math;
export const smooth=(t,a=0,b=1)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)},bump=(u,a,b)=>sin(PI*clamp((u-a)/(b-a)));
export const noise=i=>{const v=sin(i*127.1+3.7)*43758.5453;return v-Math.floor(v)};
// Lettering painted on a board: shop signs, posters, a slate.
export function board(p,text,x,y,z,w,h,{bg='#8c1020',ink='#ffe6a3',edge='#e9b75a',vertical=false,size=.72,glow=0}={}){
 const c=document.createElement('canvas'),k=320/max(w,h);c.width=Math.round(w*k);c.height=Math.round(h*k);const g=c.getContext('2d');
 g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);if(edge){g.strokeStyle=edge;g.lineWidth=7;g.strokeRect(7,7,c.width-14,c.height-14)}
 g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';const rows=vertical?[...text]:text.split('\n'),step=c.height*.88/rows.length,widest=max(...rows.map(r=>r.length));
 const px=min(step*size*1.2,c.width*.86/widest);g.font='900 '+px+'px "Hiragino Mincho ProN","Noto Serif CJK JP","Yu Mincho",serif';rows.forEach((r,i)=>g.fillText(r,c.width/2,c.height*.06+step*(i+.52)));
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;const m=new T.MeshStandardMaterial({map:t,roughness:.6});if(glow){m.emissive.setHex(0xffffff);m.emissiveMap=t;m.emissiveIntensity=glow}
 return mesh(p,new T.PlaneGeometry(w,h),m,x,y,z)
}
export function set(sky,fog,density){
 const scene=new T.Scene();scene.background=new T.Color(sky);scene.fog=new T.FogExp2(fog,density);
 const key=new T.DirectionalLight(0xfff0d8,1.9);key.position.set(-3,7,6);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.radius=3;key.shadow.normalBias=.03;key.shadow.bias=-.0004;
 Object.assign(key.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.5,far:24});const rim=new T.DirectionalLight(0xffb45e,1.3);rim.position.set(3,4,-6);
 const fill=new T.HemisphereLight(0xfff1e6,0x5a2c3c,.8);scene.add(key,key.target,rim,fill);return {scene,key,rim,fill}
}
export function hallSet(){
 const s=set(0x1c0812,0x2a0c16,.02),{scene}=s;
 const f=plane(scene,print('carpet',2,6,.93),0,0,0,12,20,true);f.receiveShadow=true;drape(scene,0,-4.2,14,7.4,mat(0x7c0d28,.78));
 for(const q of [-1,1]){column(scene,q*3.1,-3.3);lamp(scene,q*3.1,2.7,-2.7)}medallion(scene,0,3.7,-4);chandelier(scene,0,5.4,-1.4,.9,true);
 const p=new T.PointLight(0xffdca0,14,10,1.8);p.position.set(0,3.6,1.4);scene.add(p);return s
}
export function streetSet(sky=0x0b1030){
 const s=set(sky,sky,.022),{scene}=s;s.key.color.setHex(0xaebcff);s.key.intensity=1.05;s.fill.intensity=.55;
 const g=plane(scene,mat(0x2c2d3d,.42,.1),0,0,2,40,40,true);g.receiveShadow=true;
 for(let i=0;i<8;i++)box(scene,mat(0x3a3b4e,.7),0,.005,-1+i*2.2,.16,.01,1.1);
 for(const q of [-1,1])for(let i=0;i<5;i++){
  const h=5+5*noise(i*3+q),x=q*(6.1+2.3*noise(i+q*5)),z=-7+i*3.4,b=box(scene,mat([0x232544,0x2b2140,0x1d2a44][i%3],.8),x,h/2,z,3.4,h,3);b.castShadow=false;
  for(let j=0;j<12;j++)if(noise(j*7+i*13+q)>.4)plane(scene,j%3?light(0xffd58a,1.3):light(0x9fc4ff,1),x-q*1.72,1.6+(j>>2)*1.35,z-1+(j%4)*.66,.36,.6).rotation.y=-q*PI/2
 }
 const pts=[];for(let i=0;i<220;i++)pts.push((noise(i)-.5)*46,6+17*noise(i+400),-18-6*noise(i+800));
 const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.PointsMaterial({color:0xfff6da,size:.09,fog:false}));scene.add(stars);s.stars=stars;
 return s
}
// The casino's own front door, with a lit sign over it.
export function frontDoor(p,z=-3.4){
 const g=group(p,0,0,z);box(g,mat(0x5a1020,.7),0,3.2,-.3,8.4,6.4,.5);for(const q of [-1,1]){column(g,q*2.1,.2);lamp(g,q*1.55,2.2,.1);box(g,gold,q*3.3,2.1,0,1.1,2.4,.06);box(g,light(0xffc876,1.4),q*3.3,2.1,.04,.95,2.2,.03)}
 box(g,light(0xffd99a,1.7),0,1.35,-.02,2,2.7,.05);const leaves=[-1,1].map(q=>{const j=group(g,q*1.02,0,.06),d=box(j,leather,-q*.51,1.35,0,1,2.7,.08);box(j,gold,-q*.51,1.35,.05,.78,2.35,.02);box(j,leather,-q*.51,1.35,.065,.7,2.25,.02);ball(j,gold,-q*.9,1.3,.12,.05);return {j,q}});
 board(g,'動物園カジノ',0,3.72,.12,3.5,.82,{glow:.45});for(let i=-9;i<=9;i++)for(const y of [3.2,4.24])ball(g,bulb,i*.2,y,.16,.036,.036,.036,8);
 const p1=new T.PointLight(0xffc27a,16,8,1.8);p1.position.set(0,3,1.6);g.add(p1);return {g,open(k){for(const l of leaves)l.j.rotation.y=l.q*1.7*k}}
}
export const heap=(p,x,z,n,r,seed=1)=>{const g=group(p,x,0,z);for(let i=0;i<n;i++){const a=i*2.4+seed,q=r*Math.sqrt(i/n);stack(g,cos(a)*q,0,sin(a)*q,4+Math.round(20*(1-q/r)+4*noise(i+seed)),[1000,500,100,50][i%4],.14,true)}return g};
export function rainfall(scene,n=170){
 const pos=new Float32Array(n*6),geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));const o=new T.LineSegments(geo,new T.LineBasicMaterial({color:0x9fb8e8,transparent:true,opacity:.5}));o.frustumCulled=false;scene.add(o);
 return t=>{for(let i=0;i<n;i++){const x=(noise(i)-.5)*11,z=-4+9*noise(i+50),y=6.5*(1-((t*1.25+noise(i+90))%1));pos.set([x,y,z,x+.03,y+.3,z],i*6)}geo.attributes.position.needsUpdate=true}
}
let puff;
export const soft=()=>{if(!puff){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,32);r.addColorStop(0,'#fffc');r.addColorStop(.5,'#fff5');r.addColorStop(1,'#fff0');g.fillStyle=r;g.fillRect(0,0,64,64);puff=new T.CanvasTexture(c)}return puff};
export function vapour(scene,x,y,z,n=9,size=1){
 const a=Array.from({length:n},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:soft(),transparent:true,depthWrite:false}));scene.add(o);return o});
 return (t,k=1)=>a.forEach((p,i)=>{const q=(t*.36+i/n)%1;p.position.set(x+.11*sin(q*6+i*2)*size,y+.95*q*size,z);p.scale.setScalar((.18+.46*q)*size);p.material.opacity=.5*k*(1-q)*smooth(q,0,.2)})
}
export function fireworks(scene){
 const n=46,bursts=[[-1.7,3.6,-3.4,0xffc84a,0],[1.8,4.2,-3.3,0xff5a7c,.7],[0,4.7,-3.5,0x7fd8ff,1.4],[-1.9,5,-3.4,0xb8ff8a,2.2],[1.7,3.3,-3.2,0xffe6a0,2.8]].map(([x,y,z,c,at])=>{
  const pos=new Float32Array(n*3),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));const m=new T.PointsMaterial({color:new T.Color(c).multiplyScalar(1.5),size:.1,transparent:true,fog:false,depthWrite:false}),o=new T.Points(g,m);o.frustumCulled=false;scene.add(o);return {x,y,z,at,pos,g,m,o}});
 return t=>bursts.forEach((b,k)=>{const u=(t-b.at)%3.6;b.o.visible=t>b.at&&u<1.9;if(!b.o.visible)return;const r=1.35*(1-exp(-u*2.7));for(let i=0;i<n;i++){const a=i*2.4,h=1-2*(i+.5)/n,s=Math.sqrt(1-h*h);b.pos.set([b.x+cos(a)*s*r,b.y+h*r-.5*u*u,b.z+sin(a)*s*r],i*3)}b.g.attributes.position.needsUpdate=true;b.m.opacity=1-smooth(u,.8,1.9)})
}
// Cast for one film. Each figure gets the few moves every scene needs.
export function troupe(scene,getWorld){
 const all=[],make=(id,x,z,ry=0,k=1,y=0)=>{
  let a;if(['ina','yoshio','pero'].includes(id))a=makeGuest(id);
  else if(id==='kumo'){const src=getWorld()?.actors.kumo;if(src){a={root:group(),id,neck:0,feet:[]};a.body=group(a.root);a.head=src.head.clone(true);a.head.rotation.set(0,0,0);a.body.add(a.head)}}
  else a=makeActor(id);
  if(!a)return {gone:true,root:group(),set(){},pose(){}};
  scene.add(a.root);const m={a,root:a.root,at:[x,y,z,ry],k,pose:null,mark:null};
  // o: hop, lean, roll, yaw, look (head pitch), turn (head yaw), tilt, walk, talk, dx, dy, dz
  m.set=(t,o={})=>{const s=id.length+x*3;a.root.position.set(x+(o.dx||0),y+(o.dy||0)+max(0,o.hop||0),z+(o.dz||0));a.root.rotation.set(o.fall||0,ry+(o.yaw||0),o.tip||0);a.root.scale.setScalar(k);
   a.body.rotation.set((o.lean||0)+.012*sin(t*2+s)+(o.talk?.05*sin(t*19):0),o.twist||0,(o.roll||0)+.012*sin(t*1.5+s));a.head.rotation.set((o.look||0)+.02*sin(t*1.7+s),(o.turn||0)+.05*sin(t*.9+s),o.tilt||0);
   (a.feet||[]).forEach((f,j)=>{f.position.z=o.walk?.16*sin(t*o.walk+j*PI):0;f.position.y=o.walk?.07*max(0,cos(t*o.walk+j*PI)):0});a.pose?.(t*1000,{talk:!!o.talk})};
  m.cheer=(t,p=0)=>m.set(t,{hop:.24*abs(sin(t*5.6+p)),roll:.09*sin(t*5.6+p),look:-.12});
  all.push(m);if(id==='ina')a.shade?.();return m};
 return make
}
