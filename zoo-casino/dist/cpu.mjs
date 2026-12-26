// Depth-buffered fallback from the V43 renderer, with cached static room geometry.
const stride=11;
const byte=x=>Math.min(255,Math.max(0,x|0));
const sq=x=>x*x;
const linearToSRGB=x=>x<.0031308?12.92*x:1.055*x**(1/2.4)-.055;
const table=new Uint8Array(8192);
for(let i=0;i<table.length;i++){
 const x=i/2048;
 table[i]=byte(linearToSRGB((x*(1.48*x+.231))/(x*(1.6*x+.57)+.19))*255+.5);
}
const film=x=>table[Math.min(8191,Math.max(0,(x*2048)|0))];
const texels=new WeakMap();
function textureLevel(map,step){
 if(!map?.image?.data)return null;
 let chain=texels.get(map);
 if(!chain){
  const {data,width,height}=map.image;
  chain=[{w:width,h:height,p:new Uint32Array(data.buffer,data.byteOffset,width*height)}];
  texels.set(map,chain);
 }
 let n=0;
 while(step>1.85&&chain[n].w>=4&&chain[n].h>=4){
  if(!chain[n+1]){
   const src=chain[n],w=src.w>>1,h=src.h>>1,p=new Uint32Array(w*h);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
    const k=2*j*src.w+i*2,a=src.p[k],b=src.p[k+1],c=src.p[k+src.w],d=src.p[k+src.w+1];
    const rb=((a&0xff00ff)+(b&0xff00ff)+(c&0xff00ff)+(d&0xff00ff))>>2;
    const ag=(((a>>>8)&0xff00ff)+((b>>>8)&0xff00ff)+((c>>>8)&0xff00ff)+((d>>>8)&0xff00ff))>>2;
    p[j*w+i]=(rb&0xff00ff)|((ag&0xff00ff)<<8);
   }
   chain.push({w,h,p});
  }
  step/=2;n++;
 }
 return chain[n];
}
export function hallRaster(T,ctx){
 const view=new T.Matrix4(),normal=new T.Matrix3(),frustum=new T.Frustum(),vp=new T.Matrix4();
 const worldEye=new T.Vector3(),localEye=new T.Vector3();
 let saved,stored,w,h,pixels,depth,frame,fx,fy,near,far;
 let vertices=new Float32Array(0);
 const clipped=new Float32Array(4*stride);
 const lightDir=new T.Vector3(-4.6,7.5,4.6).normalize(),backDir=new T.Vector3(4,3,-6).normalize();
 const modes={
  sun:[.92,.93,1.01,1.23,.96,.71,1,.55,.26],
  night:[.53,.7,.91,.68,.94,1.07,.21,.98,1.4],
  deep:[.24,.52,.8,.39,1,1.16,.29,1.05,1.21]
 };
 let light,opacity,transparent,add,map,culling;
 function resize(W,H){
  if(w===W&&h===H)return;
  saved=stored=null;w=W;h=H;frame=ctx.createImageData(w,h);pixels=new Uint32Array(frame.data.buffer);
  depth=new Float32Array(w*h);
 }
 function triangle(v,a,b,c){
  const ax=v[a],ay=v[a+1],bx=v[b],by=v[b+1],cx=v[c],cy=v[c+1];
  if((ax<0&&bx<0&&cx<0)||(ax>=w&&bx>=w&&cx>=w)||(ay<0&&by<0&&cy<0)||(ay>=h&&by>=h&&cy>=h))return;
  const abx=bx-ax,aby=by-ay,acx=cx-ax,acy=cy-ay,area=abx*acy-aby*acx;
  if(Math.abs(area)<.004||(area>0&&culling===T.FrontSide)||(area<0&&culling===T.BackSide))return;
  const r=1/area;
  let low=a,mid=b,high=c;
  if(v[low+1]>v[mid+1]){low=b;mid=a;}
  if(v[mid+1]>v[high+1]){const k=mid;mid=high;high=k;}
  if(v[low+1]>v[mid+1]){const k=low;low=mid;mid=k;}
  const yl=v[low+1],ym=v[mid+1],yh=v[high+1],xl=v[low],xm=v[mid],xh=v[high];
  const first=Math.max(0,Math.ceil(yl-.5)),last=Math.min(h,Math.ceil(yh-.5));
  if(last<=first)return;
  const slope=(xh-xl)/(yh-yl),lo=(xm-xl)/(ym-yl||1),hi=(xh-xm)/(yh-ym||1);
  const q0=v[a+2],r0=v[a+3],g0=v[a+4],b0=v[a+5],u0=v[a+6],v0=v[a+7];
  const dqdx=((v[b+2]-q0)*acy-(v[c+2]-q0)*aby)*r,dqdy=((v[c+2]-q0)*abx-(v[b+2]-q0)*acx)*r;
  const drdx=((v[b+3]-r0)*acy-(v[c+3]-r0)*aby)*r,drdy=((v[c+3]-r0)*abx-(v[b+3]-r0)*acx)*r;
  const dgdx=((v[b+4]-g0)*acy-(v[c+4]-g0)*aby)*r,dgdy=((v[c+4]-g0)*abx-(v[b+4]-g0)*acx)*r;
  const dbdx=((v[b+5]-b0)*acy-(v[c+5]-b0)*aby)*r,dbdy=((v[c+5]-b0)*abx-(v[b+5]-b0)*acx)*r;
  const dudx=((v[b+6]-u0)*acy-(v[c+6]-u0)*aby)*r,dudy=((v[c+6]-u0)*abx-(v[b+6]-u0)*acx)*r;
  const dvdx=((v[b+7]-v0)*acy-(v[c+7]-v0)*aby)*r,dvdy=((v[c+7]-v0)*abx-(v[b+7]-v0)*acx)*r;
  let tex=null,tw=0,th=0;
  if(map){
   const qi=3/(q0+v[b+2]+v[c+2]);
   const du=(u0+v[b+6]+v[c+6])*qi/3,dv=(v0+v[b+7]+v[c+7])*qi/3;
   const size=Math.sqrt(Math.abs((dudx-du*dqdx)*(dvdy-dv*dqdy)-(dudy-du*dqdy)*(dvdx-dv*dqdx))*map.image.width*map.image.height)*qi;
   const level=textureLevel(map,size);tex=level.p;tw=level.w;th=level.h;
  }
  for(let row=first;row<last;row++){
   const y=row+.5,edge1=xl+(y-yl)*slope,edge2=y<ym?xl+(y-yl)*lo:xm+(y-ym)*hi;
   const begin=Math.max(0,Math.ceil(Math.min(edge1,edge2)-.5)),end=Math.min(w,Math.ceil(Math.max(edge1,edge2)-.5));
   if(begin>=end)continue;
   const dx=begin+.5-ax,dy=y-ay;
   let q=q0+dqdx*dx+dqdy*dy,cr=r0+drdx*dx+drdy*dy,cg=g0+dgdx*dx+dgdy*dy,cb=b0+dbdx*dx+dbdy*dy;
   let u=u0+dudx*dx+dudy*dy,s=v0+dvdx*dx+dvdy*dy;
   for(let j=row*w+begin,lastPixel=row*w+end;j<lastPixel;j++,q+=dqdx,cr+=drdx,cg+=dgdx,cb+=dbdx,u+=dudx,s+=dvdx){
    if(q<=depth[j])continue;
    let R=cr,G=cg,B=cb,alpha=opacity;
    if(tex){
     const inv=1/q;
     const U=u*inv,V=s*inv;
     const tx=Math.min(tw-1,((U-Math.floor(U))*tw)|0),ty=Math.min(th-1,((V-Math.floor(V))*th)|0);
     const k=tex[ty*tw+tx];R*= (k&255)/255;G*= ((k>>>8)&255)/255;B*= ((k>>>16)&255)/255;
     if(transparent)alpha*=(k>>>24)/255;
    }
    if(transparent){
     if(alpha<.003)continue;
     const was=pixels[j],remain=add?1:1-alpha;
     R=R*alpha+(was&255)*remain;G=G*alpha+((was>>>8)&255)*remain;B=B*alpha+((was>>>16)&255)*remain;
    }else depth[j]=q;
    pixels[j]=0xff000000|(byte(B)<<16)|(byte(G)<<8)|byte(R);
   }
  }
 }
 // Clip in eye space first. Extrapolating screen UVs at z=0 makes triangles
 // fold over the camera, especially along the table rail.
 function clip(v,a,b,c){
  let n=0;
  for(let k=0;k<3;k++){
   const j=k===0?a:k===1?b:c,u=k===0?b:k===1?c:a,D=v[j+10],E=v[u+10];
   if(D>=near){for(let i=0;i<8;i++)clipped[n+i]=v[j+i];n+=stride;}
   if((D>=near)===(E>=near))continue;
   const t=(near-D)/(E-D),q=1/near;
   clipped[n]=w*.5+fx*q*(v[j+8]+(v[u+8]-v[j+8])*t);
   clipped[n+1]=h*.5-fy*q*(v[j+9]+(v[u+9]-v[j+9])*t);
   clipped[n+2]=q;
   for(let i=3;i<=5;i++)clipped[n+i]=v[j+i]+(v[u+i]-v[j+i])*t;
   for(let i=6;i<=7;i++)clipped[n+i]=q*((D>=near?v[j+i]*D:v[j+i])*(1-t)+(E>=near?v[u+i]*E:v[u+i])*t);
   n+=stride;
  }
  if(n>=stride*3)triangle(clipped,0,stride,2*stride);
  if(n===stride*4)triangle(clipped,0,stride*2,stride*3);
 }
 function draw(o,camera,scene){
  const m=o.material,g=o.geometry,p=g.attributes.position,uv=g.attributes.uv?.array,n=g.attributes.normal?.array;
  const pos=p.array,col=m.vertexColors&&g.attributes.color?.array,idx=g.index?.array,total=idx?.length??p.count;
  const {r,g:green,b}=m.color,unlit=!!m.isMeshBasicMaterial;
  opacity=m.opacity;transparent=m.transparent;add=m.blending===T.AdditiveBlending;
  map=m.map?.image?.data?m.map:null;culling=m.side;
  const mv=view.multiplyMatrices(camera.matrixWorldInverse,o.matrixWorld).elements;
  const l=normal.getNormalMatrix(o.matrixWorld).elements;
  const fog=m.fog?scene.fog:null,fd=sq(fog?.density||0);
  const fr=linearToSRGB(fog?.color.r||0)*255,fg=linearToSRGB(fog?.color.g||0)*255,fb=linearToSRGB(fog?.color.b||0)*255;
  if(vertices.length<stride*p.count)vertices=new Float32Array(stride*p.count);
  const v=vertices;
  const ur=255*linearToSRGB(r),ug=255*linearToSRGB(green),ub=255*linearToSRGB(b);
  const ex=worldEye.x-o.matrixWorld.elements[12],ey=worldEye.y-o.matrixWorld.elements[13],ez=worldEye.z-o.matrixWorld.elements[14];
  const specular=m.roughness<.5?(.19+.22*m.metalness):.028;
  for(let i=0,j=0,k=0;i<p.count;i++,j+=stride,k+=3){
   const x=pos[k],y=pos[k+1],z=pos[k+2];
   const X=mv[0]*x+mv[4]*y+mv[8]*z+mv[12],Y=mv[1]*x+mv[5]*y+mv[9]*z+mv[13],D=-(mv[2]*x+mv[6]*y+mv[10]*z+mv[14]);
   const q=D>=near?1/D:1;
   v[j]=w*.5+fx*X*q;v[j+1]=h*.5-fy*Y*q;v[j+2]=q;
   v[j+8]=X;v[j+9]=Y;v[j+10]=D;
   let R=ur,G=ug,B=ub;
   if(!unlit&&n){
    const nx=n[k],ny=n[k+1],nz=n[k+2];
    let a=l[0]*nx+l[3]*ny+l[6]*nz,bn=l[1]*nx+l[4]*ny+l[7]*nz,c=l[2]*nx+l[5]*ny+l[8]*nz;
    const iv=1/Math.sqrt(a*a+bn*bn+c*c||1);a*=iv;bn*=iv;c*=iv;
    const sun=Math.max(0,a*lightDir.x+bn*lightDir.y+c*lightDir.z),rim=Math.max(0,a*backDir.x+bn*backDir.y+c*backDir.z);
    const sky=.41+.12*bn;
    const eyeDot=(ex*a+ey*bn+ez*c)/Math.sqrt(ex*ex+ey*ey+ez*ez||1);
    const spec=specular*sq(sq(Math.max(0,eyeDot)))*sun;
    const lr=light[0]*sky+light[3]*sun*.68+light[6]*rim*.88;
    const lg=light[1]*sky+light[4]*sun*.68+light[7]*rim*.88;
    const lb=light[2]*sky+light[5]*sun*.68+light[8]*rim*.88;
    R=film((col?col[k]:1)*r*lr+spec);G=film((col?col[k+1]:1)*green*lg+spec);B=film((col?col[k+2]:1)*b*lb+spec);
   }
   if(m.userData.emission){R=255;G=248;B=238}if(fd){
    const blend=1-1/(1+fd*D*D);R+=(fr-R)*blend;G+=(fg-G)*blend;B+=(fb-B)*blend;
   }
   v[j+3]=R;v[j+4]=G;v[j+5]=B;v[j+6]=map?uv[i*2]*map.repeat.x*q:0;
   v[j+7]=map?(map.flipY?1-uv[i*2+1]*map.repeat.y:uv[i*2+1]*map.repeat.y)*q:0;
  }
  for(let i=0;i<total-2;i+=3){
   const a=(idx?idx[i]:i)*stride,b=(idx?idx[i+1]:i+1)*stride,c=(idx?idx[i+2]:i+2)*stride;
   const d0=v[a+10],d1=v[b+10],d2=v[c+10];
   if(d0>far&&d1>far&&d2>far)continue;
   if(d0>=near&&d1>=near&&d2>=near)triangle(v,a,b,c);
   else if(d0>=near||d1>=near||d2>=near)clip(v,a,b,c);
  }
 }
 function render(scene,camera,W,H,mode=0){
  resize(W,H);near=camera.near;far=camera.far;
  fx=camera.projectionMatrix.elements[0]*w*.5;fy=camera.projectionMatrix.elements[5]*h*.5;
  const bg=scene.background?.getHex?.()??0x223746;
  if(mode===2&&saved){pixels.set(saved);depth.set(stored)}else{pixels.fill(scene.background===null?0:0xff000000|((bg&255)<<16)|(bg&65280)|(bg>>>16));depth.fill(0)}
  scene.updateMatrixWorld();camera.updateWorldMatrix(true,false);
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  worldEye.setFromMatrixPosition(camera.matrixWorld);
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  light=[1.08,1.01,1.18,1.24,1.03,.9,1.32,.69,.28];
  const opaque=[],alpha=[];
  scene.traverseVisible(o=>{
   if(!o.isMesh||!o.material.color||o.material.opacity<=0||!frustum.intersectsObject(o))return;
   const c=o.geometry.boundingSphere;
   const distance=localEye.copy(c.center).applyMatrix4(o.matrixWorld).distanceToSquared(worldEye);
   (o.material.transparent?alpha:opaque).push({o,distance});
  });
  opaque.sort((a,b)=>a.distance-b.distance);
  alpha.sort((a,b)=>a.o.renderOrder-b.o.renderOrder||b.distance-a.distance);
  for(const {o} of opaque)draw(o,camera,scene);
  for(const {o} of alpha)draw(o,camera,scene);
  if(mode===1){saved=pixels.slice();stored=depth.slice();return}ctx.putImageData(frame,0,0);
 }
 return {render};
}
