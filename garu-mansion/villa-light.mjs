import {closetAxes} from './closet-view.mjs';
// Villa lighting in world metres. A single, camera-independent 8 texels/m
// bake serves both renderers. Occupancy comes from the actual geometry.
export const lightWidth=688;
const W=lightWidth,H=336,S=8,N=W*H;
export const SUN=[.585,.465,.665];
const sx=SUN[0]/SUN[1],sz=SUN[2]/SUN[1];
const unit=x=>Math.min(1,Math.max(0,x));

function stamp(a,x0,y0,x1,y1,x2,y2){
 const L=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),R=Math.min(W-1,Math.floor(Math.max(x0,x1,x2)-.5));
 const T=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),B=Math.min(H-1,Math.floor(Math.max(y0,y1,y2)-.5));
 if(L>R||T>B)return;
 const dx=x1-x0,dy=y1-y0,ex=x2-x0,ey=y2-y0,A=dx*ey-dy*ex;
 if(Math.abs(A)<.001)return;
 const du=ey/A,dv=-dy/A;
 for(let y=T;y<=B;y++){
  let u=(L+.5-x0)*du-(y+.5-y0)*ex/A,v=(L+.5-x0)*dv+(y+.5-y0)*dx/A;
  for(let x=L,i=y*W+L;x<=R;x++,i++,u+=du,v+=dv)if(u>=-.00001&&v>=-.00001&&u+v<=1.00001)a[i]=255;
 }
}
function blur(input,r){
 const tmp=new Uint8Array(N),out=new Uint8Array(N),k=1/(2*r+1);
 for(let row=0;row<N;row+=W){
  let v=0;for(let x=0;x<r;x++)v+=input[row+x];
  for(let x=0;x<W;x++){
   if(x+r<W)v+=input[row+x+r];if(x>r)v-=input[row+x-r-1];
   tmp[row+x]=v*k+.5;
  }
 }
 for(let x=0;x<W;x++){
  let v=0;for(let y=0;y<r;y++)v+=tmp[x+y*W];
  for(let y=0,i=x;y<H;y++,i+=W){
   if(y+r<H)v+=tmp[i+r*W];if(y>r)v-=tmp[i-(r+1)*W];
   out[i]=v*k+.5;
  }
 }
 return out;
}
function patch(a,x,z,w,d,strength,hard=false){
 const left=Math.max(0,Math.floor((x-w)*S)),right=Math.min(W,Math.ceil((x+w)*S));
 for(let j=Math.max(0,Math.floor((z-d)*S));j<Math.min(H,(z+d)*S);j++){
  const v=((j+.5)/S-z)/d;
  for(let i=left;i<right;i++){
   const u=((i+.5)/S-x)/w;
   a[j*W+i]+=strength*(hard?1:Math.max(0,1-u*u-v*v)**2);
  }
 }
}
// Sunlight through the two levels of glazing. Project each pane from its
// actual sill and head height. Casing shadows soften as the ray travels.
function windowLight(a,side,wall,l,r,panes,lo=.30,hi=3.03,exposure=1){
 const slope=side?sx:sz,k=side?sz/sx:sx/sz,start=lo*slope,end=hi*slope,step=(r-l)/panes;
 for(let j=Math.floor(start*S);j<Math.ceil(end*S);j++){
  const d=(j+.5)/S,shift=d*k,soft=.13+d*.027;
  const falloff=unit(Math.min(end-d,d-start)/soft);
  const q=Math.floor((wall-d)*S);
  for(let i=Math.floor((l-shift)*S);i<(r-shift)*S;i++){
   const u=(i+.5)/S+shift-l,inside=unit(Math.min(u,r-l-u)/soft);
   const x=side?q:i,z=side?i:q;
   // A high shaft cannot travel through the walls of the side rooms.
   if(lo>3&&(x<22*S||x>35.75*S||z<16.5*S))continue;
   const glass=unit((Math.abs(u-Math.round(u/step)*step)-.034)/soft);
   const v=falloff*inside*(.11+.89*glass)*exposure;
   a[z*W+x]=Math.max(a[z*W+x],v);
  }
 }
}
export function bakeVillaLight(raw,hides,props){
 const near=new Uint8ClampedArray(N),cast=new Uint8ClampedArray(N),direct=new Uint8ClampedArray(N);
 const portal=new Float32Array(N),glow=new Float32Array(N),fill=new Float32Array(N);
 for(let i=0;i<raw.length;i+=33){
  const h0=raw[i+1],h1=raw[i+12],h2=raw[i+23];
  if(Math.max(h0,h1,h2)<.143)continue;
  const a=raw[i],b=raw[i+2],c=raw[i+11],d=raw[i+13],e=raw[i+22],f=raw[i+24];
  stamp(direct,(a-sx*h0)*S,(b-sz*h0)*S,(c-sx*h1)*S,(d-sz*h1)*S,(e-sx*h2)*S,(f-sz*h2)*S);
  if(Math.min(h0,h1,h2)>1.02)continue;
  // A short skew gives even a paper-thin panel a penumbra.
  stamp(near,(a-.041*h0)*S,(b-.041*h0)*S,(c-.041*h1)*S,(d-.041*h1)*S,(e-.041*h2)*S,(f-.041*h2)*S);
  stamp(cast,(a-.35*h0)*S,(b-.29*h0)*S,(c-.35*h1)*S,(d-.29*h1)*S,(e-.35*h2)*S,(f-.29*h2)*S);
 }
 // Even when smashed, the footings of containers remain in their places.
 for(const h of hides){
  const {x,z,sideways}=closetAxes(h),w=sideways?.33:.65,d=sideways?.65:.33;
  patch(near,x,z,w,d,255,true);patch(cast,x-.29,z-.21,w+.24,d+.19,242,true);
 }
 // Keep only permanent bases in the bake. Furniture, pottery and boxes
 // have separate contact shadows that disappear on destruction.
 // Equipment stands rotate on replay. Their contact shadows are dynamic.
 for(const [l,r,n] of [[9.05,14.3,3],[16.85,21.5,3],[23.9,29.6,4]]){
  windowLight(portal,true,46.75,l,r,n);patch(fill,46.73,(l+r)/2,6.1,4.8,.245);
 }
 for(const [l,r,n] of [[11.65,16.55,3],[19.3,21.1,1],[25,27.8,2],[29.95,32.75,2],[36.1,38.7,2],[41.1,46.05,3]]){
  windowLight(portal,false,30.25,l,r,n,.35,2.9);patch(fill,(l+r)/2,30.25,3.3,4.88,.214);
 }
 windowLight(portal,false,30.25,22.71,35.04,9,3.58,6.23,.82);
 windowLight(portal,true,35.75,8.25,30.25,10,3.91,6.14,.76);
 // Skylight and clerestory: cooler diffuse spill, independent of the
 // directional shadows above. Anchor every local light in room coordinates.
 patch(fill,28.875,21.24,5.72,5.96,.127);
 for(const x of [22.32,35.43])patch(fill,x,20.9,2.88,7.72,.187);
 for(const z of [12.07,19.8])patch(fill,11,z,6.26,5,.281);
 for(const x of [15.85,28.875,41.7])patch(fill,x,8.25,6.4,5.65,.282);
 for(const [x,z,w,d] of [[28.875,21.24,3.76,4.02],[16.5,22.98,3.75,3.18],[40.94,23.33,3.77,3.36],[28.87,11.35,3.93,3.11],[28.87,33.7,3.9,1.61]]){
  patch(glow,x,z,w,d,.87);
 }
 // The wall lights, hearth and recessed gallery spots throw smaller
 // warm pools. The narrow core reads on the panel, the skirt on the floor.
 for(const [x,z] of [[26.93,16.54],[30.82,16.54],[41.67,16.54],[46.31,16.54],
   [41.99,13.73],[46.24,13.73],[11.06,24.81],[11.06,27.43],[23.375,27.44],
   [34.375,27.44],[39.9,29.98],[12.36,13.72],[20.626,13.72]]){
  patch(glow,x,z,1.9,2.09,.49);patch(glow,x,z,.76,.84,.79);
 }
 for(const x of [13.7,19.4])for(const z of [9.5,11,12.5])patch(glow,x,z,1.06,1.22,.55);
 // Soft daylight along the continuous north window. Warm islands mark
 // the three arched connections without additional textures or lights.
 patch(fill,28.875,.46,25.4,4.12,.295);
 patch(fill,55,1.375,11,2.45,.23);
 patch(fill,63.25,18.72,6.17,18.75,.31);
 for(const x of [68.75,77]){
  patch(glow,x,16.5,4.15,3.11,.91);
  patch(glow,x,6.1,5.01,4.38,.57);
  patch(glow,x,27.78,4.5,4.51,.44);
 }
 patch(fill,72.875,32.71,7.3,4.21,.38);
 for(const x of [17.875,28.875,39.875]){
  patch(glow,x,4.1,3.2,3.1,.72);
  patch(glow,x,6.875,1.28,1.92,.39);
 }
 const contact=blur(near,1),ambient=blur(blur(near,5),6),shadow=blur(blur(cast,2),1),sun=blur(direct,1);
 const data=new Uint8ClampedArray(N*4);
 for(let j=0,i=0;j<H;j++)for(let c=0;c<W;c++,i++){
  const x=(c+.5)/S,z=(j+.5)/S,inside=x>10.9&&x<46.9&&z<30.34||x>=63.25&&x<=82.5&&z<33;
  const ao=1-(contact[i]*.333+ambient[i]*.326+shadow[i]*.179)/255;
  // Preserve detail in overlapping window light. Outside the light pools
  // cool indirect illumination is retained, including beneath the stairs.
  const sky=unit(fill[i]*3.65),warm=unit(glow[i]);
  const sunlight=inside?unit(portal[i])*(1-shadow[i]/255):1-(.54*direct[i]+.46*sun[i])/255;
  // R: diffuse strength, G: low sun, B: diffuse window light,
  // A: warm overhead bounce. Values are linear-filtered at draw time.
  data[i*4]=184*(inside?.874-.059*sunlight-.101*sunlight*(sky+warm):.826)*ao;
  data[i*4+1]=255*sunlight;
  data[i*4+2]=255*sky;
  data[i*4+3]=255*warm;
 }
 return {width:W,height:H,data:new Uint8Array(data.buffer)};
}
