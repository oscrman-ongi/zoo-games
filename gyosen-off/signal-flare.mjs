// A single world-space launch. The camera is sampled once, so looking
// around afterwards does not drag the light, its smoke or reflection.
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const ignition=.9,lifetime=3.35,pi=Math.PI;
const regular={light:0xff4512,edge:'#ff4514',core:'#ffbd48',smoke:'#f4cda9',ash:'#97878a'};
const dark={light:0x9e63ff,edge:'#8654ff',core:'#d6baff',smoke:'#4e4765',ash:'#130f22'};

// Cache a few small soft textures. The Canvas renderer draws the same
// billboards in its own depth list, using the unscaled texture sources.
function stamps(T,palette,makeCanvas){
 function texture(size,paint){
  const canvas=makeCanvas();canvas.width=canvas.height=size;
  const ctx=canvas.getContext('2d');
  ctx.translate(size/2,size/2);ctx.scale(size/2,size/2);
  function spot(x,y,r,stops){
   const g=ctx.createRadialGradient(x,y,0,x,y,r);
   for(const [f,c] of stops)g.addColorStop(f,c);
   ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  paint(ctx,spot);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;return tex;
 }
 const {edge,core,smoke,ash}=palette;
 const halo=texture(128,(_,spot)=>spot(0,0,1,[[0,'#fff5d3'],[.045,core],[.13,edge+'ce'],[.32,edge+'62'],[.62,edge+'1e'],[1,edge+'00']]));
 const star=texture(128,(ctx,spot)=>{
  const rim=[[0,'#ffffff'],[.2,'#fffbf4ee'],[.48,core+'a6'],[1,edge+'00']];
  spot(0,0,.38,rim);ctx.save();ctx.scale(1,.029);spot(0,0,1,rim);
  ctx.restore();ctx.scale(.055,.64);spot(0,0,1,rim);
 });
 const cloud=texture(96,(_,spot)=>{
  for(let i=0;i<24;i++){
   const r=.52*Math.sqrt(i/24),a=i*2.39996;
   spot(Math.cos(a)*r,Math.sin(a)*r,.37+.08*Math.cos(i*4),
    [[0,smoke+'a4'],[.44,ash+'62'],[1,ash+'00']]);
  }
 });
 return {halo,star,cloud};
}

export function createSignalFlare(T,{scene,camera,play,makeCanvas=()=>document.createElement('canvas')}){
 const group=new T.Group(),vec=()=>new T.Vector3();
 group.name='Distress flare';group.visible=false;scene.add(group);
 // Keeping the same light count avoids a shader recompile on the first tap.
 const lamp=new T.PointLight(regular.light,0,38,2);scene.add(lamp);
 const sea=scene.userData.signal,eye=vec(),heading=vec(),side=vec(),pos=vec(),up=new T.Vector3(0,1,0);
 const textures=new Map();
 let start=-1,black=false,rise=0,sound=null;
 function sprite(additive,order){
  const m=new T.SpriteMaterial({transparent:true,depthWrite:false,toneMapped:false,fog:false,
   blending:additive?T.AdditiveBlending:T.NormalBlending});
  const s=new T.Sprite(m);s.renderOrder=order;s.userData.signalSprite=true;group.add(s);return s;
 }
 const smoke=Array.from({length:18},()=>sprite(false,10));
 const sparks=Array.from({length:8},()=>sprite(true,11));
 const glow=sprite(true,12),core=sprite(true,13);
 function stamp(s,p,size,alpha,angle=0){
  s.visible=alpha>.003;if(!s.visible)return;
  s.position.copy(p);s.scale.set(size,size,1);s.material.opacity=clamp(alpha);s.material.rotation=angle;
 }
 function at(t,p){
  const u=clamp(t/ignition),f=u*(.32+.68*u),d=Math.max(0,t-ignition);
  p.copy(eye).addScaledVector(heading,1.64+13.1*f+1.24*d)
   .addScaledVector(side,.62+6.45*f+.43*Math.sin(pi*f)+1.14*d);
  p.y+=-.52+(rise+.52)*f+.77*f*(1-f)+.42*d-.49*d*d;
  return p;
 }
 function clear(){
  if(start<0)return false;
  start=-1;group.visible=false;lamp.intensity=0;sea.w=0;
  sound?.stop();sound=null;return true;
 }
 function step(now){
  if(start<0)return;
  const t=Math.max(0,(now-start)/1000);
  if(t>=lifetime){clear();return;}
  const d=t-ignition,burst=Math.exp(-((d/.145)**2));
  const burn=1-ease((t-1.55)/1.37),power=(.69+.31*burst)*burn;
  const head=at(t,glow.position),distance=eye.distanceTo(head);
  lamp.position.copy(head);lamp.intensity=(8+distance*distance*1.06)*power;
  sea.set(head.x,head.y,head.z,(black?-1:1)*power);
  stamp(glow,head,distance*(.37+.36*burst+.06*ease(d*10)),burn);
  stamp(core,head,distance*(.12+.21*burst),burn,.07);
  for(let i=0;i<smoke.length;i++){
   const birth=ignition*(i+.4)/smoke.length,age=t-birth,f=clamp(age/2.33);
   const p=at(birth,pos);
   p.addScaledVector(side,age*(.74+.32*Math.sin(i*2.7))+.07*Math.sin(i*6.8));
   p.y+=age*(.32+.22*Math.cos(i*1.7));
   stamp(smoke[i],p,.15+.56*birth+1.19*f,ease(age/.08)*(1-ease(f))*(black?.69:.45),i*1.26+age*.43);
  }
  for(let i=0;i<sparks.length;i++){
   const age=d-.018*i,a=i*2.4;
   pos.copy(head).addScaledVector(side,Math.cos(a)*age*2.04).addScaledVector(heading,.72*age*Math.sin(a));
   pos.y+=age*(.86+1.29*Math.sin(a)-3.1*age);
   stamp(sparks[i],pos,.235+.09*Math.cos(i),age>0?burn*(1-ease(age/.95)):0,a);
  }
 }
 function launch(kind,now){
  if(start>=0)return;
  black=kind==='blackFlare';
  const palette=black?dark:regular;
  if(!textures.has(palette))textures.set(palette,stamps(T,palette,makeCanvas));
  const images=textures.get(palette);
  glow.material.map=images.halo;core.material.map=images.star;
  for(const s of smoke)s.material.map=images.cloud;
  for(const s of sparks)s.material.map=images.star;
  camera.getWorldPosition(eye);camera.getWorldDirection(heading);
  // Place the burn above the reticle but below the top HUD at a normal
  // deck view. A steep downward glance never aims the signal into the sea.
  rise=14.74*Math.tan(Math.max(.145,Math.min(.88,Math.asin(heading.y)+.316)));
  heading.y=0;heading.normalize();side.crossVectors(heading,up).normalize();
  lamp.color.set(palette.light);group.visible=true;start=now;
  sound=play(black?'blackFlare':'signalFlare');step(now);
 }
 return {launch,step,clear};
}
