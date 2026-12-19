// Shared cartoon starbursts, wake spray, trail and shock rings. Coordinates
// are in world space so the wave and spark tails don't drift with the boat.
export function createStormFX(T,{scene}) {
  const batch=16, cap=128, batches=[], pool=[], tau=Math.PI*2;
  const shades=[0xfff7bc,0xffb137,0xff6324,0xf2ffff,0x5de7ff,0x449dcc,0xca8e59,0x745147,0x90f6e6].map(h=>new T.Color(h));
  const material=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true,toneMapped:false,fog:false});
  const root=new T.Group();root.name='Storm FX';root.visible=false;scene.add(root);
  // Octahedra in batches rather than a draw call per spark. Also render on
  // the game's software projection path (no GPU particle shader required).
  for(let i=0;i<cap;i++){
    pool.push({p:new T.Vector3(),v:new T.Vector3(),axis:new T.Vector3(),life:0});
    if(i%batch)continue;
    const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(batch*18),3),
      col=new T.BufferAttribute(new Float32Array(batch*18),3),idx=[];
    for(let j=0;j<batch;j++)for(let k=0;k<4;k++){
      const a=j*6,b=a+2+k,c=a+2+(k+1)%4;
      idx.push(a,b,c,a+1,c,b);
    }
    pos.setUsage(T.DynamicDrawUsage);col.setUsage(T.DynamicDrawUsage);
    g.setAttribute('position',pos);g.setAttribute('color',col);g.setIndex(idx);
    g.boundingSphere=new T.Sphere(new T.Vector3(),240);
    const m=new T.Mesh(g,material);m.frustumCulled=false;m.visible=false;
    root.add(m);batches.push(m);
  }
  let cursor=0,dirty=false,delay=0;
  const dir=new T.Vector3(),src=new T.Vector3(),dst=new T.Vector3(),u=new T.Vector3(),
    v=new T.Vector3(),axis=new T.Vector3(),r=new T.Vector3(),z=new T.Vector3(),
    side=new T.Vector3(),across=new T.Vector3(),up=new T.Vector3(0,1,0),right=new T.Vector3(1,0,0);
  function read(vec,p){return Array.isArray(p)||ArrayBuffer.isView(p)?vec.fromArray(p):vec.copy(p)}
  const rand=(a,b)=>a+Math.random()*(b-a);
  function particle(point,vel,speed,orient,len,width,life,gravity,c1,c2,mode=0) {
    const e=pool[cursor]; cursor=(cursor+1)%cap;
    e.p.copy(point);e.v.copy(vel).multiplyScalar(speed);e.axis.copy(orient);
    e.life=e.dur=life;e.len=len;e.width=width;e.g=gravity;e.delay=delay;
    e.c1=shades[c1];e.c2=shades[c2];e.mode=mode;
  }
  function radial(i,n,offset=0) {const a=tau*(i+offset)/n;return r.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(v,Math.sin(a))}
  function ring(center,size,time,c1,c2) {
    const n=16;
    for(let i=0;i<n;i++){
      radial(i,n);axis.crossVectors(dir,r);
      particle(center,r,size/time,axis,size*.226,size*.04,time,0,c1,c2,1);
    }
  }
  function burst(from,to,kind='fire'){
    if(!from&&!to)return;
    read(src,from??to);read(dst,to??from);
    dir.subVectors(dst,src);const d=dir.length();
    if(!Number.isFinite(d))return;
    delay=kind==='pirateHit'?.074:0;
    if(d<.00001)dir.set(0,0,-1);else dir.multiplyScalar(1/d);
    if(kind==='splash')dir.copy(up);
    u.crossVectors(dir,Math.abs(dir.y)<.95?up:right).normalize();
    v.crossVectors(dir,u);
    if(kind==='fire'){
      // An asymmetric little sun with a stretched centre and orbiting flecks.
      particle(src,dir,.58,dir,.19,.058,.079,0,3,1);
      for(let i=0;i<8;i++){
        radial(i,8,rand(-.14,.14)).addScaledVector(dir,rand(.08,.71)).normalize();
        particle(src,r,rand(.95,1.84),r,i%2?.036:.077,rand(.009,.021),rand(.067,.127),.65,i%2?1:0,2);
      }
      if(d>.4){
        // A travelling glint rather than a line that fills the crosshair.
        const time=.083;
        particle(src,dir,d/time,dir,Math.min(2.15,d*.16),.037,time,0,0,1,2);
        z.copy(src).addScaledVector(u,.044).addScaledVector(v,.018);
        particle(z,dir,d/time,dir,Math.min(1.22,d*.092),.015,time,0,3,4,2);
      }
    }else if(kind==='krakenSlam'||kind==='krakenStrike'){
      // A diagonal sheet of spray through the rail, then heavier falling droplets.
      const impact=kind==='krakenStrike',n=impact?42:33;
      for(let i=0;i<n;i++){
        const f=(i+.5)/n;
        z.copy(src).addScaledVector(dir,d*(.08+.91*f));
        z.x+=rand(-.32,.32);z.z+=rand(-1.16,1.16);z.y+=rand(-.12,.20);
        r.copy(dir).multiplyScalar(rand(.53,1.2));r.y+=impact?rand(.64,2.16):rand(.32,1.42);
        r.z+=rand(-.40,.26);r.normalize();
        particle(z,r,impact?rand(5.3,11.1):rand(3.6,8.9),r,rand(.19,.51),rand(.019,.092),rand(.39,.89),12.8,i%6===0?4:3,5);
      }
    }else if(kind==='kiteYank'){
      for(let i=0;i<8;i++){
        radial(i,8);particle(dst,r,1.82,r,.11,.017,.21,.8,3,8);
      }
    }else{
      const big=kind==='pirateDefeat',prop=kind==='propPop',foam=kind==='splash',wood=kind==='crack';
      if(foam||big||prop)ring(dst,foam?2.52:prop?1.28:5.75,foam?.54:prop?.36:.74,foam?3:0,foam?4:2);
      if(!wood&&!foam)particle(dst,up,.38,dir,big?2.75:prop?.82:.91,big?1.54:prop?.38:.52,big?.43:prop?.29:.168,0,3,1);
      const n=big?45:foam?27:prop?23:wood?17:12;
      for(let i=0;i<n;i++){
        radial(i,n,rand(-.38,.38)).addScaledVector(dir,foam?rand(.42,2.6):rand(-1.1,.05));
        if(!foam)r.y+=rand(.15,.94);
        r.normalize();
        const size=(big?2.1:foam?.86:wood?.73:1)*rand(.58,1.4);
        const speed=(big?11:foam?6.2:wood?3.5:6.3)*rand(.44,1.28);
        particle(dst,r,speed,r,size*rand(.09,.34),size*rand(.021,.087),
          (big?1.21:foam?.91:wood?.58:.33)*rand(.56,1.22),foam?15:10,
          foam?3:wood?6:i%3?0:1,foam?i%2?4:5:wood?7:2);
      }
    }
    dirty=true;
  }
  function step(dt){
    if(!dirty)return;
    const delta=Math.max(0,Math.min(dt,.25));
    let count=0,pending=false;
    for(const e of pool){
      if(e.life<=0)continue;
      if(e.delay>0){e.delay-=delta;pending=true;if(e.delay>0)continue}
      const t=1-e.life/e.dur,shrink=1-t*t;
      const m=batches[Math.floor(count/batch)],attrs=m.geometry.attributes,
        pos=attrs.position.array,col=attrs.color.array;
      const base=(count++%batch)*18;
      axis.copy(e.axis);
      if(e.g>0&&e.v.lengthSq()>.001)axis.copy(e.v).normalize();
      side.crossVectors(axis,Math.abs(axis.y)<.98?up:right).normalize();
      across.crossVectors(axis,side);
      const width=e.width*shrink;
      axis.multiplyScalar(e.len*(e.mode===1?t:e.mode===2?Math.min(1,t*5,(1-t)*5):shrink));
      side.multiplyScalar(width);across.multiplyScalar(width);
      const a=e.c1,b=e.c2,f=Math.min(1,t*1.43);
      for(let i=0;i<6;i++){
        const j=base+i*3,ax=i<2?axis:i<4?side:across,sgn=i%2?-1:1;
        pos[j]=e.p.x+sgn*ax.x;pos[j+1]=e.p.y+sgn*ax.y;pos[j+2]=e.p.z+sgn*ax.z;
        const k=i===1?.73:1;
        col[j]=(a.r+(b.r-a.r)*f)*k;col[j+1]=(a.g+(b.g-a.g)*f)*k;col[j+2]=(a.b+(b.b-a.b)*f)*k;
      }
      e.p.addScaledVector(e.v,delta);e.v.y-=e.g*delta;e.life-=delta;
    }
    for(let i=0;i<batches.length;i++){
      const m=batches[i],n=Math.min(batch,count-i*batch);
      m.visible=n>0;if(!m.visible)continue;
      const g=m.geometry;if(n<batch)g.attributes.position.array.fill(0,n*18);
      g.setDrawRange(0,24*n);g.attributes.position.needsUpdate=g.attributes.color.needsUpdate=true;
    }
    root.visible=count>0;dirty=pending||root.visible;
  }
  function clear(){for(const e of pool)e.life=0;root.visible=dirty=false;cursor=0}
  return {burst,step,clear};
}
