// Cold-water foam, arcs, and ballistic spray at the world-space line end.
// Two reusable batches, also visible in the Canvas triangle renderer.
const sat=n=>Math.max(0,Math.min(1,n)),{sin,cos,PI}=Math,TAU=2*PI;
const cubic=(a,b,n)=>{const f=sat((n-a)/(b-a));return f*f*(3-2*f)};
export function createFishFX(T,{scene,boat,camera}){
 const group=new T.Group();group.name='Fishing • whitecaps and spray';group.visible=false;scene.add(group);
 const mk=(max,sz)=>{
  const g=new T.BufferGeometry(),p=new T.BufferAttribute(new Float32Array(max*sz*3),3),c=new T.BufferAttribute(new Float32Array(max*sz*3),3),idx=[];
  p.setUsage(T.DynamicDrawUsage);c.setUsage(T.DynamicDrawUsage);g.setAttribute('position',p);g.setAttribute('color',c);
  for(let i=0;i<max*sz;i+=sz)if(sz===4)idx.push(i,i+1,i+2,i+1,i+3,i+2);else idx.push(i,i+1,i+2,i,i+2,i+3,i,i+3,i+4,i,i+4,i+1,i+5,i+2,i+1,i+5,i+3,i+2,i+5,i+4,i+3,i+5,i+1,i+4);
  g.setIndex(idx);g.boundingSphere=new T.Sphere(new T.Vector3(),35);
  const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false}));m.frustumCulled=false;group.add(m);
  return {m,p:p.array,c:c.array,n:0,max,sz};
 };
 const surface=mk(188,4),spray=mk(94,6),water=new T.Color(0xa6e4e8),crest=new T.Color(0xf2fcfb),blue=new T.Color(0x74a9b7);
 const out=new T.Vector3(),up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0),ve=new T.Vector3(),side=new T.Vector3(),edge=new T.Vector3();
 const droplet=Array.from({length:spray.max},()=>({life:0})),wave=Array.from({length:6},()=>({life:0}));
 let clock=0,dclock=0,weather=.8,rCursor=0,dCursor=0,acc=0,seed=0xDFC471,dir=0,skid=0;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function level(x,z){
  const Z=z-clock*12,d=Math.hypot(x,z);
  let y=.136*sin(x*.96+Z*.695-clock*1.7)+.077*sin(x*.51-Z*.435+clock*.9)+.046*sin(x*1.55+Z*1.12)+.17*sin(Z*.174-x*.35)+.25*sin(x*.263+z*.087-clock*.87);
  y+=.48*sin(z*.126-x*.044-clock*1.57)*cubic(4,33,d);
  y*=.85+.22*weather+cubic(7,44,d)*(.64+weather*1.53);
  y+=.27*Math.exp(-Math.abs(Math.abs(x)-(3+Math.max(z+3,0)*.22))*2.1)*cubic(-8,-2,z);
  return y-.94;
 }
 function dropletStart(x,z,angle,power,skipped=false){
  const e=droplet[dCursor++%droplet.length],s=power*(.35+rand()*.82);
  e.x=x;e.z=z;e.y=level(x,z)+.055+rand()*.11;
  e.vx=cos(angle)*s*.82;e.vz=sin(angle)*s*.82+1.2;
  e.vy=power*(.41+rand()*.64);e.life=e.total=.26+rand()*(.19+power*.12);
  e.jet=power>2&&(dCursor%3===0);e.vy*=e.jet?1.31:1;
  e.radius=(.030+rand()*.057)*(.82+.29*power)*(e.jet?1.44:1);e.skipped=skipped;
 }
 function pulse(kind,worldPosition){
  if(!worldPosition)return;
  const x=worldPosition.x??worldPosition[0],z=worldPosition.z??worldPosition[2];
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  const huge=['land','landed','splash','ram'].includes(kind),cast=kind==='cast',surge=kind==='surge'||kind==='circle',bite=kind==='bite';
  const p=kind==='ram'?6.15:huge?5.35:surge?3.7:cast?1.4:bite?2:3.55,n=kind==='ram'?59:huge?44:surge?26:cast?8:bite?14:24;
  const w=wave[rCursor++%wave.length];
  w.x=x;w.z=z;w.life=w.total=huge?1.7:surge?1.05:.9;w.radius=p*.92;w.width=.041+p*.025;
  for(let i=0;i<n;i++)dropletStart(x,z,i*TAU/n+(rand()-.5)*.6,p*(.68+.52*rand()));
  group.visible=true;
 }
 function vertex(b,i,x,y,z,col,brightness){
  i*=3;b.p[i]=x;b.p[i+1]=y;b.p[i+2]=z;
  b.c[i]=col.r*brightness;b.c[i+1]=col.g*brightness;b.c[i+2]=col.b*brightness;
 }
 function quad(ax,az,bx,bz,cx,cz,dx,dz,col,k,h=.075){
  if(surface.n>=surface.max)return;
  const j=surface.n++*4;
  vertex(surface,j,ax,level(ax,az)+h,az,col,k*.62);vertex(surface,j+1,bx,level(bx,bz)+h,bz,col,k);
  vertex(surface,j+2,cx,level(cx,cz)+h,cz,col,k*.56);vertex(surface,j+3,dx,level(dx,dz)+h,dz,col,k*.91);
 }
 function ring(x,z,r,width,a0,a1,segments,age,scale,k){
  for(let i=0;i<segments;i++){
   if((i+Math.floor(age*3))%7===4)continue;
   const a=a0+(a1-a0)*(i+.04)/segments,b=a0+(a1-a0)*(i+.93)/segments;
   const ra=r+sin(a*9-age*5)*width*.59,rb=r+sin(b*9-age*5)*width*.59;
   quad(x+ra*cos(a),z+ra*sin(a)*scale,x+(ra+width)*cos(a),z+(ra+width)*sin(a)*scale,
    x+rb*cos(b),z+rb*sin(b)*scale,x+(rb+width)*cos(b),z+(rb+width)*sin(b)*scale,(i%4)?water:crest,k*(.64+.36*cos(i*2.13-age)*cos(i*2.13-age)));
  }
 }
 function finish(b){
  const {m,sz,n}=b;m.visible=n>0;
  if(n){b.p.fill(0,n*sz*3);m.geometry.setDrawRange(0,n*(sz===4?6:24));m.geometry.attributes.position.needsUpdate=true;m.geometry.attributes.color.needsUpdate=true;}
 }
 function step(dt,{phase='',position,tension=0,surge=0,depth=0,fishDir=0,stage,time,storm}={}){
  dt=Number.isFinite(dt)?Math.min(.20,Math.max(0,dt)):0;
  dclock+=dt;clock=Number.isFinite(time)?time%2048:dclock%2048;
  if(Number.isFinite(storm))weather=sat(storm);
  const x=position?.x??position?.[0],z=position?.z??position?.[2];
  const reel=phase==='reel',bite=phase==='bite',cast=phase==='cast',fight=reel||bite,
    active=(fight||cast)&&Number.isFinite(x)&&Number.isFinite(z);
  const force=sat(tension),boost=sat(surge),emerge=Math.max(stage==='dive'?.22:0,1-cubic(.25,2.15,Math.max(0,depth))),surfaceFight=active&&fight&&emerge>.05;
  surface.n=spray.n=0;
  if(active){
   const near=camera?Math.hypot(x-camera.position.x,z-camera.position.z):8;
   const f=surfaceFight?emerge*(.38+.53*force+.66*boost):.13;
   const period=cast?.95:surfaceFight?.44-.16*force-.13*boost:.64;
   const p=(dclock%period)/period,r=(.27+.65*p)*(1+.9*f)*(1+.08*Math.max(0,near-4));
   ring(x,z+.11*p,r,(.033+f*.08)*(1-p*.7),-PI,PI,24,p,1+.13*f,.66+.24*f);
   if(surfaceFight){
    if(stage==='circle'){
     ring(x,z,1.60+.28*sin(clock*7),.18,-PI,PI,30,clock*.77,.79,.98);
     ring(x,z,2.46+.31*cos(clock*5),.11,-PI,PI,30,clock*.51+.41,.88,.81);
    }
    dir+=(fishDir-dir)*(1-Math.exp(-dt*9));
    skid+=dt*(4+6*force+16*boost);
    // Parallel wakes curve away from the apex as it moves sideways.
    for(let es of [-1,1]){
     for(let i=0;i<12;i++){
      const q=i/12,Q=(i+.86)/12,k=1-q;
      const L=1.07+f*2.9,h=.055+f*.13,w=sin(skid-7*q)*.14;
      const tx=v=>x+(v*v*(es*(.99+f*.55)-1.31*dir)+es*(.14+w))*L*.8,tz=v=>z+v*(1.73+f*2.2);
      quad(tx(q)-h*k,tz(q),tx(q)+h*k,tz(q),tx(Q)-h*k,tz(Q),tx(Q)+h*k,tz(Q),
       i%4===0?crest:water,.49+.40*k,.08+.023*sin(skid-i*.62)*sin(skid-i*.62));
     }
    }
    acc+=dt*(6+15*force+20*boost)*emerge;
    while(acc>=1){acc--;dropletStart(x+(rand()-.5)*(.8+f),z+(rand()-.5)*(.62+f),rand()*TAU,(.78+1.69*f)*(stage==='surface'?1.20:1));}
   }else acc=0;
  }else acc=0;
  for(const w of wave){
   if(w.life<=0)continue;
   const p=1-w.life/w.total,k=1-p,r=.25+w.radius*p;
   ring(w.x,w.z+.86*p,r,w.width*(.4+.9*k),-PI,PI,27,p,.85+.26*p,.65+.33*k);
   if(w.radius>1.7)ring(w.x,w.z+1.26*p,r*.54,w.width*.83*k,-PI,PI,20,p,1.11,.64+.35*k);
   w.life-=dt;
  }
  for(const e of droplet){
   if(e.life<=0)continue;
   e.x+=e.vx*dt;e.z+=e.vz*dt;e.y+=e.vy*dt;e.vy-=10.82*dt;e.life-=dt;
   if(e.y<level(e.x,e.z)){
    if(!e.skipped&&e.life>0&&e.vy<-.75&&e.radius>.065){
     e.y=level(e.x,e.z)+.035;e.vy*=-.23;e.vx*=.57;e.vz*=.66;e.radius*=.62;e.skipped=true;
    }else{e.life=0;continue}
   }
   const k=sat(e.life/e.total),r=e.radius*Math.sqrt(k),j=spray.n++*6,base=e.skipped?blue:crest;
   ve.set(e.vx,e.vy,e.vz).normalize();side.crossVectors(ve,Math.abs(ve.y)<.95?up:right).normalize();edge.crossVectors(ve,side).multiplyScalar(r*.64);
   side.multiplyScalar(r*.67);ve.multiplyScalar(r*(1+Math.abs(e.vy)*((e.jet&&!e.skipped)?.85:.29)));
   out.set(e.x,e.y,e.z);
   const b=.45+.5*Math.sqrt(k);
   vertex(spray,j,out.x+ve.x,out.y+ve.y,out.z+ve.z,base,1.00);
   vertex(spray,j+1,out.x+side.x,out.y+side.y,out.z+side.z,base,b);
   vertex(spray,j+2,out.x+edge.x,out.y+edge.y,out.z+edge.z,water,b);
   vertex(spray,j+3,out.x-side.x,out.y-side.y,out.z-side.z,water,b*.78);
   vertex(spray,j+4,out.x-edge.x,out.y-edge.y,out.z-edge.z,water,b*.68);
   vertex(spray,j+5,out.x-ve.x,out.y-ve.y,out.z-ve.z,water,b*.75);
  }
  finish(surface);finish(spray);group.visible=surface.n+spray.n>0;
 }
 function reset(){
  for(const d of droplet)d.life=0;for(const w of wave)w.life=0;
  clock=dclock=dCursor=rCursor=acc=skid=dir=0;seed=0xDFC471;weather=.8;group.visible=false;
 }
 return {step,pulse,reset};
}
