import {dockRaster} from './dock-raster.mjs?v=36';
// Lightweight 3D triangle projection for browsers with no hardware WebGL.
export function makeSoftware(T){
 const domElement=document.createElement('canvas'),g=domElement.getContext('2d',{alpha:false,desynchronized:true});
 const viewModel=new T.Matrix4(),inverse=new T.Matrix4(),a=new T.Vector3(),localEye=new T.Vector3();
 const caches=new WeakMap(), palette=new Map();let W=0,H=0,last=0;
 if(!g)throw Error('Canvas unavailable');
 const sRGB=x=>Math.round(255*Math.max(0,Math.min(1,x<.0031308?12.92*x:1.055*x**.416666667-.055)));
 function style(r,b,c,light){
  const x=sRGB(r*light)>>3,y=sRGB(b*light)>>3,z=sRGB(c*light)>>3,k=(x<<10)+(y<<5)+z;
  let col=palette.get(k);if(!col){col='rgb('+((x<<3)+3)+','+((y<<3)+3)+','+((z<<3)+3)+')';palette.set(k,col)}return col;
 }
 let width=0,height=0,dock=false,raster=null,lastSignal=false;
 function setSize(w,h){
  width=w;height=h;
  const scale=dock?Math.min(1.5,1440/Math.max(w,1),Math.sqrt(1080000/Math.max(1,w*h))):Math.min(.78,686/Math.max(w,1));W=Math.max(2,Math.round(w*scale));H=Math.max(2,Math.round(h*scale));
  if(domElement.width!==W||domElement.height!==H){
   domElement.width=W;domElement.height=H;last=-Infinity;
  }
 }
 function marine(cam,t,p,night){
  const below=p==='underwater',storm=p==='kraken'||p==='kite',y=(.5+.69*Math.tan(cam.rotation.x))*H;
  let gr=g.createLinearGradient(0,0,0,H);
  if(below){
   gr.addColorStop(0,'#346f7e');gr.addColorStop(.40,'#153f57');gr.addColorStop(1,'#020d24');g.fillStyle=gr;g.fillRect(0,0,W,H);
   for(let i=0;i<7;i++){
    const x=(i/6)*W+.11*W*Math.sin(t*.68+i);const d=(i%3+1)*W*.09;
    let ray=g.createLinearGradient(0,0,0,H);ray.addColorStop(0,'#a0dbe031');ray.addColorStop(.9,'#4a8ba121');ray.addColorStop(1,'#40618300');
    g.fillStyle=ray;g.beginPath();g.moveTo(x,0);g.lineTo(x+d*.3,0);g.lineTo(x+d,H);g.lineTo(x-d*.9,H);g.fill();
   }
   return;
  }
  gr.addColorStop(0,storm?'#141e33':'#233447');gr.addColorStop(.48,storm?'#657582':'#788b97');gr.addColorStop(1,'#173540');
  g.fillStyle=gr;g.fillRect(0,0,W,H);
  if(y>0){g.save();g.beginPath();g.rect(0,0,W,Math.max(y,0));g.clip();
   for(let i=0;i<8;i++){
    let x=((i*.18+.1-Math.sin(cam.rotation.y)*.41)%1+1)%1*W;
    let z=y-18-(i*23)%90;let p=g.createRadialGradient(x,z,3,x,z,W*.25);
    p.addColorStop(0,'#2037488f');p.addColorStop(.50,'#1e304157');p.addColorStop(1,'#ffffff00');g.fillStyle=p;g.fillRect(x-W*.26,z-W*.24,W*.52,W*.48);
   }g.restore();
  }
  const level=Math.max(0,Math.min(H-1,y));
  gr=g.createLinearGradient(0,level,0,H);
  gr.addColorStop(0,storm?'#627885':'#708a94');gr.addColorStop(.40,storm?'#1f364b':'#294653');gr.addColorStop(1,storm?'#162938':'#243c4a');
  g.fillStyle=gr;g.fillRect(0,level,W,H-level);
  g.lineWidth=1;
  for(let j=0;j<171;j++){
   const o=(j*.618033+t*(.70+(j%8)*.055))%1,p=(j*.38197+.085*Math.sin(t*1.7+j))%1,dp=o**2;
   const cx=((p+1)%1)*W,cy=level+dp*(H-level),len=3+dp*((j%5)*6+26);
   g.strokeStyle=j%5===0?'rgba(218,238,242,.44)':j%3===0?'rgba(192,222,226,.24)':'rgba(17,26,42,.25)';
   g.beginPath();g.moveTo(cx,cy);g.quadraticCurveTo(cx+len*.52,cy-dp*(storm?9:6),cx+len,cy-dp*2.8);g.stroke();
  }
  if(night>.002){g.fillStyle="rgba(6,12,34,"+(.74*night)+")";g.fillRect(0,0,W,H);}
 }
 // Project the signal onto the moving water before drawing the gunwales.
 function reflection(cam,signal,t){
  a.copy(signal).project(cam);
  if(a.z<0||a.z>1||Math.abs(a.x)>1.36)return;
  const x=(a.x*.5+.5)*W,y=(.5+.69*Math.tan(cam.rotation.x))*H;
  if(y>=H)return;
  g.save();g.globalCompositeOperation='lighter';
  g.fillStyle=signal.w<0?'#9663ff':'#ff5421';
  for(let i=0;i<44;i++){
   const u=(i+.5)/44,cy=y+u*u*H*.35,w=H*(.013+.09*u);
   const dx=w*(Math.sin(i*3.1+2*t)+Math.cos(i*1.47+t*3.8));
   g.globalAlpha=Math.abs(signal.w)*(.16+.5*Math.sin(i*6.7+t*3)**2)*(1-u);
   g.fillRect(x+dx-w*.5,cy,w,1+u*H*.009);
  }
  g.restore();
 }
 function rainfall(t,p){
  if(p==='underwater')return;
  g.lineWidth=.62;g.strokeStyle=p==='kraken'?'#d7edfc50':'#c5dfef37';g.beginPath();
  for(let i=1;i<67;i++){
   const x=((i*.618033+t*.23)%1)*W,y=((i*.3947+t*(1.61+(i%5)*.1))%1)*H,len=5+(i%11)*1.84;
   g.moveTo(x,y);g.lineTo(x+len*.44,y+len);
  }
  g.stroke();
 }
 function render(scene,cam,t=0,phase='deck'){
  const useDock=!!scene.userData.dock;
  if(dock!==useDock){
   dock=useDock;setSize(width,height);last=-Infinity;
   if(!dock)raster=null;
  }
  const signal=scene.userData.signal;
  const n=performance.now();if(n-last<(dock?30:44)&&lastSignal===!!signal?.w)return;last=n;
  lastSignal=!!signal?.w;
  if(dock){
   raster??=dockRaster(T,g);
   raster.render(scene,cam,W,H);return;
  }
  const night=scene.userData.night||0;
  marine(cam,t,phase,night);cam.updateMatrixWorld(true);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
  if(signal?.w)reflection(cam,signal,t);
  const pr=cam.projectionMatrix.elements,fx=pr[0]*W/2,fy=pr[5]*H/2,faces=[],lineFns=[];
  scene.traverseVisible(o=>{
   if(o.isSprite&&o.userData.signalSprite){
    a.setFromMatrixPosition(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
    const depth=-a.z;if(depth<=.073)return;
    const x=W*.5+fx*a.x/depth,y=H*.5-fy*a.y/depth,size=o.scale.x*fy/depth;
    faces.push([depth-o.renderOrder*.001,null,[x,y,size],0,o.material]);return;
   }
   if(o.isPoints){
    const d=o.geometry.attributes.position;if(!d)return;
    const m=viewModel.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld).elements;
    g.fillStyle='#e0fbfc97';
    for(let j=0;j<d.count;j+=4){
     const x=d.getX(j),y=d.getY(j),z=d.getZ(j),q=-(m[2]*x+m[6]*y+m[10]*z+m[14]);if(q<.10)continue;
     const f=.48+1.4/q,u=W/2+fx*(m[0]*x+m[4]*y+m[8]*z+m[12])/q,v=H/2-fy*(m[1]*x+m[5]*y+m[9]*z+m[13])/q;g.fillRect(u,v,f,f);
    }return;
   }
   if(o.isLine){
    const d=o.geometry.attributes.position;if(!d)return;
    const pts=[];for(let k=0;k<d.count;k++){a.fromBufferAttribute(d,k).applyMatrix4(o.matrixWorld).project(cam);if(a.z<1)pts.push([W*(.5+.5*a.x),H*(.5-.5*a.y)])}
    if(pts.length>1)lineFns.push(pts);return;
   }
   if(!o.isMesh||o.material?.isShaderMaterial)return;
   const geo=o.geometry,p=geo.attributes.position;
   if(!p||!p.count)return;
   if(!geo.boundingSphere)geo.computeBoundingSphere();
   const sph=geo.boundingSphere;
   a.copy(sph.center).applyMatrix4(o.matrixWorld).applyMatrix4(cam.matrixWorldInverse);const d=-a.z,rr=sph.radius*o.matrixWorld.getMaxScaleOnAxis();
   if(d+rr<.08||d-rr>145 || Math.abs(a.x)-rr>(d+rr)*1.3/Math.max(.3,pr[0])||Math.abs(a.y)-rr>(d+rr)*1.3/Math.max(.3,pr[5]))return;
   const m=viewModel.multiplyMatrices(cam.matrixWorldInverse,o.matrixWorld).elements,world=o.matrixWorld.elements;
   let buf=caches.get(geo);if(!buf){buf=new Float32Array(p.count*5);caches.set(geo,buf)}
   for(let i=0,j=0;i<p.count;i++,j+=5){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const X=m[0]*x+m[4]*y+m[8]*z+m[12],Y=m[1]*x+m[5]*y+m[9]*z+m[13],D=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
    buf[j]=X;buf[j+1]=Y;buf[j+2]=D;
    if(D>.073){buf[j+3]=W*.5+fx*X/D;buf[j+4]=H*.5-fy*Y/D;}
   }
   const eyeLayers=geo.userData.eyeLayers,eyeDepth=[0,0],eyeView=[0,0];
   if(eyeLayers){
    localEye.setFromMatrixPosition(cam.matrixWorld).applyMatrix4(inverse.copy(o.matrixWorld).invert());
    for(const sign of [-1,1]){
     const n=(sign+1)/2,x=sign*.194,y=1.435,z=.395;
     const dx=localEye.x-x,dy=localEye.y-y,dz=localEye.z-z;
     eyeView[n]=(sign*.43*dx+.903*dz)/Math.max(.001,Math.hypot(dx,dy,dz));
     eyeDepth[n]=-(m[2]*x+m[6]*y+m[10]*z+m[14]);
    }
   }
   const index=geo.index?.array,c=geo.attributes.color,k=geo.attributes.normal,count=(index?.length??p.count),base=o.material.color??{r:.52,g:.68,b:.75};
   for(let i=0;i<count-2;i+=3){
    const v0=index?index[i]:i,v1=index?index[i+1]:i+1,v2=index?index[i+2]:i+2,j=v0*5,l=v1*5,u=v2*5;
    // The deck is a single batched mesh. Its hidden subfloor must not
    // cover the visible planking in a painter-ordered fallback renderer.
    if(p.count>8000&&(o.parent===cam.parent||o.parent===cam.userData.deckParent)&&phase!=='underwater'&&Math.abs(cam.position.z)<7.4){
     const a0=p.getY(v0),a1=p.getY(v1),a2=p.getY(v2);
     // The lower, flat hatch plates sit underneath the lid. In the low
     // event cuts, their separate large triangles otherwise sort in front.
     if(phase==='merchantEvent'&&Math.abs(a0-a1)+Math.abs(a0-a2)<.002
       &&(Math.abs(a0-.015)<.0002||Math.abs(a0+.001)<.0002))continue;
     if(a0<-.008&&a1<-.008&&a2<-.008&&Math.abs(a0-a1)+Math.abs(a0-a2)<.002)continue;
    }
    let z0=buf[j+2],z1=buf[l+2],z2=buf[u+2];
    if(z0<=.073&&z1<=.073&&z2<=.073)continue;
    let face;
    if(z0<=.073||z1<=.073||z2<=.073){
     const pts=[], verts=[j,l,u];
     for(let v=0;v<3;v++){
      const p=verts[v],q=verts[(v+1)%3],z=buf[p+2],nz=buf[q+2];
      if(z>.073)pts.push(buf[p+3],buf[p+4]);
      if((z>.073)!==(nz>.073)){const r=(.073-z)/(nz-z);pts.push(W/2+fx*(buf[p]+(buf[q]-buf[p])*r)/.073,H/2-fy*(buf[p+1]+(buf[q+1]-buf[p+1])*r)/.073);}
     }
     if(pts.length<6)continue;face=pts;
    }else face=[buf[j+3],buf[j+4],buf[l+3],buf[l+4],buf[u+3],buf[u+4]];
    let loX=Infinity,hiX=-Infinity,loY=Infinity,hiY=-Infinity;
    for(let k=0;k<face.length;k+=2){loX=Math.min(loX,face[k]);hiX=Math.max(hiX,face[k]);loY=Math.min(loY,face[k+1]);hiY=Math.max(hiY,face[k+1]);}
    if(loX>W||hiX<0||loY>H||hiY<0||(hiX-loX)*(hiY-loY)<.41)continue;
    let signed=(face[2]-face[0])*(face[5]-face[1])-(face[4]-face[0])*(face[3]-face[1]);
    if(o.material.side!==T.DoubleSide&&signed>0)continue;
    if(k){
     let nx=(k.getX(v0)+k.getX(v1)+k.getX(v2))/3,ny=(k.getY(v0)+k.getY(v1)+k.getY(v2))/3,nz=(k.getZ(v0)+k.getZ(v1)+k.getZ(v2))/3;
     var light=.74+.30*Math.max(0,(-.25*world[0]+.84*world[1]-.34*world[2])*nx+(-.25*world[4]+.84*world[5]-.34*world[6])*ny+(-.25*world[8]+.84*world[9]-.34*world[10])*nz);
    }else var light=.94;
    let r=c?(c.getX(v0)+c.getX(v1)+c.getX(v2))/3:base.r, gg=c?(c.getY(v0)+c.getY(v1)+c.getY(v2))/3:base.g, b=c?(c.getZ(v0)+c.getZ(v1)+c.getZ(v2))/3:base.b;
    let depth=(Math.max(z0,.073)+Math.max(z1,.073)+Math.max(z2,.073))/3;
    // The original low-relief eyes are six nested patches. Painter sorting
    // by per-triangle centers alone interleaves iris and sclera at a glance.
    const eyeLayer=eyeLayers?.[i/3]??0;
    if(eyeLayer){
     const side=eyeLayer>0?1:0,view=eyeView[side];
     if(view<.22||signed>0)continue;
     depth=eyeDepth[side]-(.053+.113*Math.min(1,view))-Math.abs(eyeLayer)*.001;
    }
    // Flat triangles crossing the whole foreground have far vertices but still
    // need to cover only the lower bodies, not foreground HUD props.
    const dusk=o.material.isMeshBasicMaterial?0:night;
    if(signal?.w&&o.userData.signalDeck){
     const glow=Math.abs(signal.w)*.58/(1+depth*.085);
     r+=glow*(signal.w<0?.44:1);gg+=glow*.13;b+=glow*(signal.w<0?1:.025);
    }
    faces.push([depth,style(r*(1-.30*dusk),gg*(1-.13*dusk),b,light*(1-.47*dusk)),face,eyeLayer]);
   }
  });
  faces.sort((a,b)=>b[0]-a[0]);g.lineWidth=.4;
  for(const [,c,p,eye,sprite] of faces){
   if(sprite){
    const [x,y,size]=p;
    g.save();g.translate(x,y);g.rotate(-sprite.rotation);g.globalAlpha=sprite.opacity;
    if(sprite.blending===T.AdditiveBlending)g.globalCompositeOperation='lighter';
    g.drawImage(sprite.map.image,-size/2,-size/2,size,size);g.restore();continue;
   }
   g.fillStyle=g.strokeStyle=c;g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill();if(eye||Math.abs((p[2]-p[0])*(p[5]-p[1])-(p[4]-p[0])*(p[3]-p[1]))>38)g.stroke();
  }
  g.strokeStyle='#ccf6e595';g.lineWidth=1;for(const p of lineFns){g.beginPath();g.moveTo(...p[0]);for(let j=1;j<p.length;j++)g.lineTo(...p[j]);g.stroke();}
  rainfall(t,phase);
 }
 return {domElement,setSize,render,setPixelRatio(){},isSoftware:true};
}
