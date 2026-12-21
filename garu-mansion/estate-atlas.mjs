// One small, deterministic sheet shared by both renderers. No downloads,
// render-to-texture, camera copies or frame-time texture updates.
//   512 x 160  distant coast, equirectangular (row 124 = the horizon)
//   512 x 160  in-world film print
//   344 x 168  blurred ceiling/window reflection probe at 4 texels / metre
//   160 x 160  fan motif, woven nap, foliage, water caustics
//   512 x  24  embossed leather bindings (last unused strip, no new image)
export const ATLAS_SIZE=512;
export const finish={lacquer:9,screen:10,crewel:11,leaf:12,drape:13,felt:14,books:15};
const {sin,cos,floor,abs,min,max,hypot,PI}=Math;
const sat=t=>min(1,max(0,t));
const mix=(a,b,k)=>a+(b-a)*k;
const smooth=k=>k*k*(3-2*k);

function terrain(){
 const mask=255,data=new Float32Array(256*256);
 let seed=32023;
 for(let i=0;i<data.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  data[i]=seed/2147483648-1;
 }
 // The number of horizontal cells is a power of two. Both the sky and the
 // material panel wrap without a seam at the end of the texture.
 return (u,v,w,h=w)=>{
  const x=u*w,y=v*h,a=floor(x),b=floor(y);
  const left=a&(w-1),right=(a+1)&(w-1),up=(b&(h-1)&mask)*256,dn=((b+1)&(h-1)&mask)*256;
  const fx=smooth(x-a),fy=smooth(y-b);
  return mix(mix(data[up+left],data[up+right],fx),mix(data[dn+left],data[dn+right],fx),fy);
 };
}
function panorama(data,n){
 for(let i=0;i<512;i++){
  const u=(i+.5)/512,wave=sin(2*PI*u);
  const ridge=103-9*wave-9*n(u,.2,8)-6*n(u,.35,16)-3*n(u,.56,32)-2*n(u,.57,64)-n(u,.09,128);
  const headland=115-5*sin(4*PI*u+.84)-8*n(u,.38,8)-3*n(u,.64,32)-n(u,.55,128);
  const pines=119-4.5*n(u,.33,32)-1.6*n(u,.4,128)+3*wave;
  for(let j=0;j<160;j++){
   const v=(j+.5)/160,idx=(j*512+i)*4;
   const haze=smooth(sat((j-5)/112)),light=sat(.4+.37*cos(PI*2*u-.4)+.48*haze);
   let r=64+149*haze+14*light,g=146+87*haze+9*light,b=211+33*haze+4*light;
   const cl=n(u,v,8,16)+.47*n(u,v,32,32)+.26*n(u,v,64,128);
   const cirrus=sat((cl-.26)*1.21)*.71*sat((132-j)/37);
   r=mix(r,255,cirrus);g=mix(g,251,cirrus);b=mix(b,243,cirrus);
   if(j>ridge){
    const m=5*n(u,v,32)+9*n(u,v,8)+sat((j-ridge)/17)*30;
    r=123+21*light+m;g=163+11*light+m;b=188+m;
   }
   if(j>headland){
    const m=15*n(u,v,16)+6*n(u,v,128)+15*sat((j-headland)/10);
    r=82+m;g=136+m;b=146+m;
   }
   if(j>pines){const m=13*n(u,v,128);r=57+m;g=108+m;b=106+m;}
   if(j>=124){
    const m=12*n(u,v,64,256)+20*n(u,v,8,128),fade=sat((j-123)/29);
    r=131-fade*82+m;g=199-fade*35+m;b=218-fade*51+m;
   }
   data[idx]=r;data[idx+1]=g;data[idx+2]=b;data[idx+3]=255;
  }
 }
}
function film(data,n){
 // A still from the owner's imaginary adventure film: a sailboat beyond
 // the dusk archipelago, viewed from the cinema's central aisle.
 const put=(x,y,r,g,b)=>{
  const i=((160+y)*512+x)*4;
  data[i]=r;data[i+1]=g;data[i+2]=b;data[i+3]=255;
 };
 const shore=(u,l)=>n(u,l+.21,8)*12+n(u,l+.73,16)*6+n(u,l+.24,32)*2+n(u,l+.33,64)*2;
 for(let i=0;i<512;i++){
  const u=i/512,X=i-343;
  const a=69+shore(u,0),b=94+shore(u,.37)-37*abs(u-.58);
  const c=121+shore(u,.78)-93*abs(u-.48),d=176+shore(u,.28)-161*abs(u-.48);
  for(let j=0;j<160;j++){
   const v=j/160,fade=sat(v*2.04),sun=hypot(X,j-54);
   const cloud=n(u,v,16,64)*13+n(u,v,4,16)*21+n(u,v,32,128)*6;
   const m=sat(1-sun/94)*62+cloud*fade;
   let r=89+170*fade+m*1.22,g=64+108*fade+m,b=125-40*fade+m*.8;
   if(sun<24){r=255;g=245; b=173+1.7*(24-sun);}
   if(j>a){const m=cloud*.43+17*sat(1-abs(X)/115);r=192+m;g=92+m;b=95+m;}
   if(j>b){const m=cloud*.4;r=134+m;g=69+m;b=93+m;}
   if(j>92){
    const band=n(u,v,32,256),wave=n(u,v,64,256)+.71*n(u,v,8,256);
    const sparkle=sat(1-abs(X+wave*16)/(19+(j-91)*.67))*sat(.87+band+.51*wave);
    const d=sat((j-92)/62),m=wave*16;
    r=212-127*d+m+sparkle*105;g=103-51*d+m+sparkle*133;b=94-22*d+m+sparkle*65;
   }
   if(j>c&&j<101+4*n(u,.13,16)){r=66;g=53;b=84;}
   if(j>d&&j<114+6*n(u,.48,8)){r=39;g=42;b=70;}
   // Pine ridges and a narrow foreground penninsula framing the yacht.
   const foot=abs(u-.528)*2.27,moss=15*n(u,.44,32)+7*n(u,.47,128);
   if(j>181-(foot**5)*42+moss){r=21;g=28;b=46;}
   const grain=2*n(u,v,256);
   put(i,j,r+grain,g+grain,b+grain);
  }
 }
 const stroke=(x0,y0,x1,y1,p)=>{
  const count=Math.max(1,Math.round(hypot(x1-x0,y1-y0)*1.5));
  for(let j=0;j<=count;j++)put(Math.round(mix(x0,x1,j/count)),Math.round(mix(y0,y1,j/count)),...p);
 };
 const navy=[31,27,52],sail=[255,221,150],shade=[196,112,85];
 for(const [x,y,r] of [[121,39,6],[142,33,5],[164,37,4],[118,53,4],[141,47,3]]){
  stroke(x-r,y-2,x,y+1,navy);stroke(x,y+1,x+r,y-3,navy);
 }
 for(let t=0;t<5;t++)stroke(208+t*2,119+t,251-t*2,118+t,navy);
 stroke(232,76,232,121,navy);
 for(let t=0;t<33;t++){
  stroke(230,82+t,230-.59*t,82+t,sail);
  if(t>5)stroke(234,82+t,234+.46*(t-5),82+t,shade);
 }
 for(let t=0;t<9;t++)stroke(216+t,126+t*2,244-t*1.5,126+t*2,[85+t*7,54+t*3,75]);
}
function reflection(data){
 // Project the luminous surfaces at a single proxy height. The view ray
 // is reprojected for every polished floor sample, so these soft glints
 // travel with the camera. R warm, G daylight, B shadow. No second scene.
 const ramp=(x,w,h)=>sat((w-abs(x))/h);
 const band=(x,period,w)=>sat((abs(x-period*Math.round(x/period))-.06)/w);
 for(let j=0;j<168;j++)for(let i=0;i<344;i++){
  const x=(i+.5)*.25,z=(j+.5)*.25;
  let hot=0,sky=0,shade=0;
  if(x>10&&x<48&&z<34){
   const r=hypot(x-28.875,z-21.24);
   hot+=ramp(r-1.78,.39,.36)+ramp(r-.87,.31,.28)+.64*ramp(r,.52,.47);
   sky+=.43*ramp(r,4.12,.48)*band(x-28.875,2.12,.28);
   sky+=ramp(z-30,1.13,.49)*band(x-11,1.86,.39)*(1-ramp(x-28.875,1.44,.25));
   sky+=ramp(x-46,1.18,.56)*band(z,1.69,.29);
   sky+=ramp(x-11.6,1.22,.66)*band(z,1.94,.35);
   shade+=ramp(x-28.875,1.5,.2)*ramp(z-30,1.3,.41);
   for(const x0 of [16.5,40.94]){
    hot+=ramp(x-x0,1.44,.75)*ramp(z-23.2,.69,.54);
    hot+=ramp(abs(x-x0)-3.86,.56,.51)*ramp(z-23,6.3,.7)*band(z,2.6,.59)*.68;
   }
   for(const x0 of [26.9,30.8,41.7,46.3,12.4,20.6])hot+=ramp(x-x0,.58,.5)*ramp(z-16.7,.9,.64);
  }
  if(z<4.1){
   sky+=ramp(z-.63,1,.42)*band(x,1.375,.21);
   hot+=ramp(z-2.49,.42,.37)*.86;
  }
  if(x>=61){
   sky+=ramp(x-63.86,1.09,.54)*band(z,2.75,.43);
   hot+=ramp(x-72.875,.39,.32)+ramp(abs(x-72.875)-8.25,.46,.37);
   for(const x0 of [68.75,77]){
    hot+=ramp(x-x0,1.53,.49)*ramp(z-16.5,.54,.36);
    hot+=ramp(x-x0,1.9,1.2)*ramp(z-6.15,1.29,.94);
   }
  }
  if(z>32&&x>24&&x<34)hot+=ramp(x-28.875,3.8,.51)*ramp(z-34,.52,.35);
  const offset=((320+j)*512+i)*4;
  data[offset]=sat(hot)*255;data[offset+1]=sat(sky)*255;data[offset+2]=sat(shade)*255;data[offset+3]=255;
 }
}
function fabrics(data,n){
 for(let y=0;y<160;y++)for(let x=0;x<160;x++){
  const u=(x+.5)/160,v=(y+.5)/160,i=((320+y)*512+352+x)*4;
  // Overlapping gilded scallops and alternating woven warp/weft.
  const a=(x%40)-20,b=(y%40)-20,c=20-abs(a);
  const ring=min(abs(hypot(a,b)-19),abs(hypot(c,20-abs(b))-19));
  const box=min(abs(abs(a)+abs(b)-20),abs(abs(a)-abs(b)));
  data[i]=max(155*sat(1.8-ring),68*sat(1.48-box),239*sat((2.9-hypot(a,b))*.69));
  data[i+1]=128+n(u,v,128)*24+sin(PI*(x+y)*.5)*11+8*n(u,v,16);
  const green=n(u,v,8)*37+n(u,v,32)*52+n(u,v,64)*33+n(u,v,128)*27;
  data[i+2]=130+green;
  const caustic=abs(.76*n(u,v,8)+.38*n(u,v,16)+.11*n(u,v,32));
  data[i+3]=255*sat(1.4-17*caustic);
 }
}
function library(data){
 const leather=[[131,51,34],[178,105,56],[43,93,86],[45,61,79],[104,42,53],[180,137,87]];
 // The shelf rail is geometry. Book widths, heights, labels and narrow
 // foiled bands vary within a repeat; the renderer shifts each row.
 for(let i=0,x=0;x<512;i++){
  const size=6+(i*7+i*i*3)%9,h=16+(i*13)%7;
  const c=leather[(i*19+floor(i/3)+floor(i/7))%leather.length];
  for(let j=0;j<size&&x<512;j++,x++)for(let y=0;y<24;y++){
   const u=((y+488)*512+x)*4;
   const label=(y===h-3||y===3||i%3&&y===h-6)&&j>1&&j<size-1;
   const shade=y>h?.22:j===0?.37:j===1?1.36:j===size-1?.7:1+y*.007;
   const col=label?[224,170,85]:y>h?[49,33,24]:c;
   data[u]=col[0]*shade;data[u+1]=col[1]*shade;data[u+2]=col[2]*shade;data[u+3]=255;
  }
 }
}
let atlas;
export function estateAtlas(){
 if(atlas)return atlas;
 const data=new Uint8ClampedArray(ATLAS_SIZE*ATLAS_SIZE*4),noise=terrain();
 panorama(data,noise);film(data,noise);reflection(data);fabrics(data,noise);library(data);
 return atlas=new Uint8Array(data.buffer);
}
