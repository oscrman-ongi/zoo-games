import {demolitionById,destroyed,drawDemolition} from './demolition.mjs';
import {partitionArchitecture,drawRanges} from './destruction-mesh.mjs';
import {drawVisitors,visitorSwing} from './visitors.mjs';
import {drawGuest} from './guest-models.mjs';
import {drawLures} from './sound-lures.mjs';
import {drawHouseStaff} from './house-staff-art.mjs';
import {drawLocks} from './exit-lock.mjs';
import {lockPanel,exitsSealed} from './world.mjs';
import {drawArmory} from './armory-art.mjs';
import {drawGearPickup} from './gear-art.mjs';
import {addOccupiedCloset,closetCamera} from './closet-view.mjs';
import {inspectionPose,slipCamera} from './stealth.mjs';
import {duelCamera,drawDuelBeat,drawEnemySwing,drawDuelStep} from './duel-effects.mjs';
import {drawDuelRig} from './duel-rig.mjs';
import {drawExhibit} from './exhibit-art.mjs';
import {penthouseLoot} from './penthouse.mjs';
import {fixtures,renderHiddenFortune,renderFixtureImpact} from './hidden-fortune.mjs';
import {impactCamera,drawDoorImpact,drawWindowImpact} from './door-impact.mjs';
import {pulseCamera,drawPulse,pulseDelay} from './pulse-fx.mjs';
import {drawEntryDetails,landingCamera} from './entry-routes.mjs';
import {galleryY,stairCamera} from './balcony.mjs';
import {garuHeight} from './garu-floors.mjs';
import {addGarden,addGardenMotion,addOutdoorFurniture,poolInterior} from './garden.mjs';
import {addVillaInterior,addVillaCloset,addVillaProp,addInteriorEntrance} from './villa-interior.mjs';
import {addVillaExterior,addVillaMarkers} from './villa-exterior.mjs';
import {addGaruModel} from './garu-model.mjs';
import {drawRageMotion,rageSwing} from './rage-motion.mjs';
import {guardPose} from './guard-track.mjs';
import {props as villaProps} from './props.mjs';
import {T,W,H,$,grid,inside,cellSolid,loot,hides,routes,escape,inHouse,canEscape} from './world.mjs';
import {addFurnitureContactShadows} from './contact-shadow.mjs';
import {SUN,bakeVillaLight,lightWidth} from './villa-light.mjs';
import {clubShell,northLimit,westLimit} from './villa-plan.mjs';
import {estateAtlas,ATLAS_SIZE,finish} from './estate-atlas.mjs';
// Dusk settles over the whole run. No delayed arrival or timed lighting cue.
export const goldenHour=s=>s.phase==='ready'?0:s.reduceMotion?1:Math.min(1,.10+s.time*.45);
const rgba=(n,a=1)=>[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255,a];
const P=(x,y,z)=>[x,y,z], e=(i)=>i%2;
const isHouse=(c,r)=>c>=3&&c<=17&&r>=0&&r<=11||clubShell(c,r);
const clip=(n,a,b)=>Math.max(a,Math.min(b,n));
// Interleaved position/normal/colour/material. Capacity grows only at a
// scene high-water mark; clearing a frame does not free or copy its storage.
class Vertices {
 constructor(triangles){this.data=new Float32Array(triangles*33);this.length=0}
 reserve(end){
  if(end<=this.data.length)return;
  const next=new Float32Array(Math.max(end,this.data.length*2));
  next.set(this.data);this.data=next;
 }
 push(x,y,z,nx,ny,nz,r,g,b,a,m){
  const i=this.length;
  if(i+11>this.data.length)this.reserve(i+11);
  const v=this.data;
  v[i]=x;v[i+1]=y;v[i+2]=z;v[i+3]=nx;v[i+4]=ny;v[i+5]=nz;
  v[i+6]=r;v[i+7]=g;v[i+8]=b;v[i+9]=a;v[i+10]=m;
  this.length=i+11;
 }
 append(v){this.reserve(this.length+v.length);this.data.set(v,this.length);this.length+=v.length}
 view(){return this.data.subarray(0,this.length)}
}
class Mesh{
 constructor(opaque=16384,glass=512){this.a=new Vertices(opaque);this.t=new Vertices(glass)}
 tri(a,b,c,n,col,m=0){this.smooth(a,b,c,n,n,n,col,m)}
 smooth(a,b,c,na,nb,nc,col,m=0){
  const C=typeof col==='number'?rgba(col):col,alpha=C[3]??1,x=alpha<.99?this.t:this.a;
  x.push(a[0],a[1],a[2],na[0],na[1],na[2],C[0],C[1],C[2],alpha,m);
  x.push(b[0],b[1],b[2],nb[0],nb[1],nb[2],C[0],C[1],C[2],alpha,m);
  x.push(c[0],c[1],c[2],nc[0],nc[1],nc[2],C[0],C[1],C[2],alpha,m);
 }
 quad(a,b,c,d,n,col,m=0){this.tri(a,b,c,n,col,m);this.tri(a,c,d,n,col,m);}
 box(x,y,z,w,h,d,color,mode=0){
  const c=typeof color==='number'?rgba(color):color;const a=x-w/2,b=x+w/2,L=y-h/2,U=y+h/2,M=z-d/2,N=z+d/2;
  this.quad(P(a,L,M),P(a,U,M),P(b,U,M),P(b,L,M),[0,0,-1],c,mode);
  this.quad(P(b,L,N),P(b,U,N),P(a,U,N),P(a,L,N),[0,0,1],c,mode);
  this.quad(P(a,L,N),P(a,U,N),P(a,U,M),P(a,L,M),[-1,0,0],c,mode);
  this.quad(P(b,L,M),P(b,U,M),P(b,U,N),P(b,L,N),[1,0,0],c,mode);
  this.quad(P(a,U,M),P(a,U,N),P(b,U,N),P(b,U,M),[0,1,0],c,mode);
  this.quad(P(a,L,N),P(a,L,M),P(b,L,M),P(b,L,N),[0,-1,0],c,mode);
 }
 rod(a,b,r,color,mode=0){
  const v=b.map((k,i)=>k-a[i]),l=Math.hypot(...v)||1,n=v.map(k=>k/l);
  let u=[n[2],0,-n[0]],q=Math.hypot(...u);if(q<.01){u=[1,0,0];q=1;}
  u=u.map(k=>k/q);
  const w=[n[1]*u[2]-n[2]*u[1],n[2]*u[0]-n[0]*u[2],n[0]*u[1]-n[1]*u[0]];
  const point=(x,t)=>x.map((k,i)=>k+r*(u[i]*Math.cos(t)+w[i]*Math.sin(t)));
  const col=rgba(color);
  for(let i=0;i<6;i++){
   const h=i*Math.PI/3,j=h+Math.PI/3,k=(h+j)/2;const dir=u.map((v,i)=>v*Math.cos(k)+w[i]*Math.sin(k));
   this.quad(point(a,h),point(b,h),point(b,j),point(a,j),dir,col,mode);
  }
 }
 diamond(x,y,z,w,h,col,ang,mode=1){
  const rgba0=typeof col==='number'?rgba(col):col;const a=P(x,y+h,z),b=P(x,y-h*.6,z);
  const ps=Array.from({length:5},(_,i)=>P(x+w*Math.cos(i*Math.PI*2/5+ang),y,z+w*Math.sin(i*Math.PI*2/5+ang)));
  for(let i=0;i<5;i++){let t=i*Math.PI*2/5+ang;
   let n=[Math.cos(t)*.65,.5,Math.sin(t)*.65];this.tri(a,ps[i],ps[(i+1)%5],n,rgba0,mode);
   this.tri(b,ps[i],ps[(i+1)%5],[n[0],-.4,n[2]],rgba0,mode);
  }
 }
}
// One seamless 256 KiB pack shared by WebGL and the CPU fallback.
// R: honed marble, G: oak, B: lime plaster, A: jointed slabs. Mid-grey
// means "keep the architect's colour". No image fetches or per-frame noise.
let finishPack;
function villaFinishes(){
 if(finishPack)return finishPack;
 const map=new Uint8ClampedArray(256*256*4), random=new Float32Array(256*256);
 let seed=318331;
 for(let i=0;i<random.length;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  random[i]=seed/2147483648-1;
 }
 function noise(u,v,w,h=w){
  const x=u*w,y=v*h,a=Math.floor(x),b=Math.floor(y),f=x-a,g=y-b;
  const i=a&(w-1),j=(a+1)&(w-1),k=(b&(h-1))*256,l=((b+1)&(h-1))*256;
  const t=f*f*(3-2*f),s=g*g*(3-2*g);
  return (random[k+i]*(1-t)+random[k+j]*t)*(1-s)+(random[l+i]*(1-t)+random[l+j]*t)*s;
 }
 const ridge=(x,k)=>Math.max(0,1-k*Math.abs(x));
 for(let y=0;y<256;y++)for(let x=0;x<256;x++){
  const i=y*256+x,u=(x+.5)/256,v=(y+.5)/256,fleck=random[i];
  const cloud=noise(u,v,4),mote=noise(u+.43,v,8),grit=noise(u,v,32);
  const grain=noise(u,v+.11,64),spark=noise(u+.08,v,128);
  // Two scales of mineral veins: a smoky wash flanked by fine ochre splits.
  const curve=Math.sin(6.2831853*(u-v)+cloud+grit*.13)+mote*.78+grain*.08+spark*.048;
  const split=curve+.42*noise(u+.31,v,16)+.088*grit;
  const marble=134+cloud*8+mote*6+grit*3+fleck*2
     -ridge(curve,2.4)*16-ridge(curve,13)*34-ridge(split,18)*19;
  const board=Math.floor(u*8),local=u*8-board,tint=random[board+200];
  const end=(v+.5+.5*tint)%1, bend=noise(u,v,16,4),fiber=noise(u,v+.33,64,8);
  const knot=Math.max(0,1-((local-.5)**2*5+(end-.5)**2*100));
  const phase=local*27.7+bend*3.1+fiber*.8+knot*knot*4.1;
  const wood=128+tint*14+bend*12+fiber*9+6*Math.sin(phase)+7*Math.sin(phase*2+spark*.76)
     +fleck*3-11*knot-(local<.032||end<.004?34:local>.97?12:0);
  const plaster=128+cloud*6+mote*4+grit*5+grain*5+fleck*6;
  const joint=(x&63)===0||(y&63)===0,bevel=(x&63)===1||(y&63)===1;
  map[i*4]=marble;map[i*4+1]=wood;map[i*4+2]=plaster;
  map[i*4+3]=marble+(joint?-36:bevel?9:0);
 }
 return finishPack=new Uint8Array(map.buffer);
}
function bindFinishes(g){
 const tx=g.createTexture();g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,tx);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,256,256,0,g.RGBA,g.UNSIGNED_BYTE,villaFinishes());
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);
 g.generateMipmap(g.TEXTURE_2D);
 return tx;
}
const vertex=`attribute vec3 aP,aN;attribute vec4 aC;attribute float aM;uniform mat4 viewProj;uniform vec3 forward;uniform float aspect;
varying vec3 p,n;varying vec4 color;varying float mat;
void main(){
 n=aN;color=aC;mat=aM;
 if(aM>29.5){
  // One clipped triangle, at infinity. Its 3D rays are interpolated in
  // screen space, so the skyline follows pitch as well as heading.
  vec3 right=normalize(cross(forward,vec3(0.,1.,0.)));
  p=forward+.5593587*(aP.x*aspect*right+aP.y*cross(right,forward));
  gl_Position=vec4(aP.xy,.99998,1.);
 }else{p=aP;gl_Position=viewProj*vec4(aP,1.);}
}`;
const fragment=`precision highp float;
varying vec3 p,n;varying vec4 color;varying float mat;
uniform vec3 eye,forward;uniform float indoors,panic,shadowReady;uniform sampler2D shadowMap;uniform mat4 sunVP;
uniform sampler2D finishes,villaLight,decor;uniform float clockTime,dusk;
vec4 cloth(vec2 uv){return texture2D(decor,(vec2(352.5,320.5)+fract(uv)*159.)/512.);}
vec3 coast(vec3 dir){
 float v=clamp(124.-dir.y*164.,.5,159.5);
 vec3 rgb=texture2D(decor,vec2(fract(atan(dir.x,-dir.z)*.31830989+.15),v/512.)).rgb;
 float rim=1.-smoothstep(.05,.65,abs(dir.y));
 return mix(rgb,rgb*vec3(1.04,.81,.85)+vec3(.20,.012,-.047)*rim,dusk);
}
float shadowSample(vec2 uv,float reference){vec3 d=texture2D(shadowMap,uv).rgb;float v=d.r+d.g/255.+d.b/65025.;return step(reference,v);}
float visibility(vec3 pos,float diffuse){
 if(shadowReady<.5)return 1.;
 vec4 p2=sunVP*vec4(pos,1.);vec3 uv=p2.xyz*.5+.5;
 if(uv.x<.002||uv.y<.002||uv.x>.998||uv.y>.998||uv.z>1.)return 1.;
 float ref=uv.z-max(.00065,.0028*(1.-diffuse));vec2 k=vec2(.00145);
 // In the sea-facing bays the oblique PCF taps can straddle their own
 // receiver. Keep that slope bias local to the sunlit court.
 if(pos.z<0.||pos.x<0.)ref-=.00257;
 return .25*(shadowSample(uv.xy-k,ref)+shadowSample(uv.xy+k,ref)+shadowSample(uv.xy+vec2(-k.x,k.y),ref)+shadowSample(uv.xy+vec2(k.x,-k.y),ref));
}
void main(){
 if(mat>29.5){gl_FragColor=vec4(coast(normalize(p)),1.);return;}
 if(mat>9.5&&mat<10.5){
  vec2 uv=vec2((76.89-p.x)/8.03,(3.02-p.y)*.4);
  gl_FragColor=vec4(texture2D(decor,vec2(clamp(uv.x,.002,.998),(.5+159.*clamp(uv.y,0.,1.)+160.)/512.)).rgb,1.);return;
 }
 vec3 N=normalize(n),D=p-eye,V=-normalize(D);
 vec3 L=normalize(vec3(.585,.465,.665)),H=normalize(L+V);if(mat>3.5&&mat<4.5&&dot(N,V)<0.)N=-N;
 float lam=max(0.,dot(N,L)),light=visibility(p,lam),spec=max(0.,dot(N,H));
 float fresnel=pow(1.-max(0.,dot(N,V)),3.);
 vec3 albedo=color.rgb;float shine=0.;
 vec2 X=abs(N.y)>.7?p.xz:(abs(N.x)>.6?p.zy:p.xy);
 // Material id is constant per triangle. Project in metres (no seams along
 // triangulation diagonals) and filter down to the footprint of a pixel.
 bool metal=mat>5.5&&mat<6.5,lacquer=mat>8.5&&mat<9.5;
 bool timber=mat>2.5&&mat<3.5,stone=mat>4.5&&mat<5.5,paving=mat>1.5&&mat<2.5;
 vec2 scale=timber?vec2(.54,.31):stone?vec2(.20):paving?vec2(.18):vec2(.84);
 vec4 detail=(texture2D(finishes,X*scale)-vec4(.502));
 if(mat<.5&&color.r>.72&&color.g>.66&&color.b>.54){
  albedo*=1.+detail.b;shine=.024;
 }
 if(mat>.5&&mat<1.5){shine=.10;}
 if(paving){albedo*=1.+detail.a*.83+detail.b*.38;shine=.02;}
 if(timber){albedo*=1.+detail.g*vec3(.93,1.10,1.19);shine=.070;}
 if(mat>3.5&&mat<4.5){
  vec3 reflection=reflect(-V,N);
  vec3 sky=coast(reflection);
  sky=mix(vec3(.22,.33,.36),sky,smoothstep(-.31,.16,reflection.y));
  vec3 pane=mix(albedo*.68,sky,.37+fresnel*.51);
  pane+=.10*pow(max(0.,dot(reflection,L)),19.)+.027+detail.b*.17;
  albedo=pane;shine=.23;
 }
 if(stone){
  float vein=(N.y>.9&&p.y<.008)?detail.a:detail.r;
  albedo*=1.+vein*vec3(1.09,1.015,.87);
  // Low, cool glancing sheen, rather than mirror-bright white floors.
  albedo=mix(albedo,vec3(.84,.91,.96),fresnel*.19);
  shine=.15;
 }
 if(metal||lacquer){albedo*=.985+detail.b*.35;shine=.39+fresnel*.17;}
 if(mat>14.5){
  float row=(X.y-.27)/.415;
  vec2 at=vec2(.5+fract(X.x*.16667+floor(row)*.273)*511.,488.5+fract(row)*23.);
  albedo=texture2D(decor,at/512.).rgb;shine=.082;
 }else if(mat>6.5&&mat<7.5||mat>10.5){
  vec4 f=cloth(X*(mat>11.5&&mat<12.5?.81:.52));
  albedo*=.986+detail.b*1.07+(f.g-.5)*.44;
  if(mat>10.5&&mat<11.5)albedo+=vec3(.34,.23,.105)*f.r*(abs(N.y)<.7&&p.x>60.?.44:1.);
  if(mat>11.5&&mat<12.5)albedo*=.98+(f.b-.5)*1.12;
  if(mat>12.5&&mat<13.5){
   float fold=.5+.5*cos((X.x-72.875)*15.47);
   albedo*=.51+fold*.59+fold*fold*.43;
   albedo+=vec3(.083,.023,.018)*f.r;
  }
  if(mat>13.5){
   float c=abs(abs(p.x-72.875)-4.125),d=abs(p.z-16.5);
   albedo*=1.42-.48*c*c*.31-.26*d*d;
  }
  shine=.031;
 }
 // Ground plane occlusion, window bounce, and warmer sun near apertures.
 vec4 field=texture2D(villaLight,p.xz/vec2(${lightWidth/8}.,42.));
 // The court is entirely north of the old light map. Its side colonnades
 // and overhead lantern are analytic, not row-zero texture smear or a
 // second large light texture. Thin lines come from the clerestory ribs.
 if(p.x<0.||p.z<0.&&p.x<16.5){
  // Sunlit cross-ribs in the conservatory; amber under the library
  // pendants. Signed surfaces use no additional light texture or pass.
  vec2 q=abs(fract((p.xz-vec2(.47,.33)*p.y)/2.75+.5)-.5);
  float pane=smoothstep(.021,.114,min(q.x,q.y));
  float house=step(7.,p.z);
  float reading=step(-4.125,p.z)*(1.-house)*(1.-step(.0,p.x));
  float lightBand=1.-smoothstep(.03,.46,abs(fract(p.x/5.5)-.5));
  field=vec4(.556-.042*reading+.019*lightBand,.068+pane*(.176+.146*house),
    .394+.206*house-.235*reading,.172+.20*reading+.203*lightBand);
 }else if(p.z<0.){
  vec2 cell=abs(fract((p.xz-vec2(.51,.67)*p.y)/2.75+.5)-.5);
  float rib=smoothstep(.012,.113,min(cell.x,cell.y));
  vec2 offset=(p.xz-vec2(28.875,-11.))*vec2(.195,.298);
  float halo=max(0.,1.-dot(offset,offset));
  float aisle=smoothstep(8.92,10.,abs(p.x-28.875));
  float edge=clamp(min(12.375-abs(p.x-28.875),p.z+13.75)*1.12,0.,1.);
  field=vec4(.49+edge*.101-aisle*.042,.016+.316*rib,.49+aisle*.133,.098+.538*halo);
 }
 float sun=field.g,sky=field.b,warm=field.a;
 float plane=(1.-smoothstep(.13,.22,p.y))*smoothstep(.69,.96,N.y);
 float high=smoothstep(2.75,3.72,p.y);
 float lit=.703+.134*(N.y*.5+.5)+.343*lam*(.22+.78*light);
 float base=field.r*1.38587*(1.+sun*.328+warm*.205+sky*.23);
 float lift=.944+sky*.147+warm*.134-.196*(1.-smoothstep(.0,1.,p.y));
 lift+=.125*high*(smoothstep(.1,.61,N.y)-.4);
 float irradiance=mix(lit*lift,.902*base,plane);
 float dist=length(D),beam=smoothstep(.58,.96,dot(normalize(D),forward))/(1.+dist*dist*.035);
 float brass=metal?1.:0.;
 vec3 specCol=mix(vec3(1.,.94,.81),mix(albedo,vec3(1.),.45),brass);
 float low=1.-high;
 float amber=low*(warm*.38+sun*plane*.46);
 vec3 rgb=albedo*irradiance*mix(vec3(.981,.997,1.022),vec3(1.084,.988,.885),amber);
 // Soft strip-box reflections across polished brass, bevels and piano
 // lacquer. Angular projection keeps adjacent triangles continuous.
 if(metal||lacquer){
  vec3 ray=reflect(-V,N);
  float u=abs(N.x)>.6?ray.z:ray.x;
  float k=u*.83+ray.y*.74+ray.z*.27;
  float panel=1.-smoothstep(.06,.16,abs(k-.28));
  float strip=1.-smoothstep(.008,.057,abs(k+.36));
  float soft=1.-smoothstep(.12,.57,abs(k+.46));
  if(lacquer){
   rgb=albedo*(.49+.5*soft)+vec3(.39,.56,.65)*(.05+.22*panel+.31*strip+.28*fresnel);
  }else{
   float ls=.31*panel+.47*strip+.17*soft;
   rgb=rgb*(.82+.24*soft)+mix(rgb,vec3(1.,.93,.78),.69)*ls;
  }
 }
 rgb+=specCol*shine*pow(spec,26.)*(.24+.76*light);
 float bounce=warm*.051+plane*sun*.054;
 rgb+=vec3(bounce,bounce*.44,sky*.032-bounce*.38);
 rgb+=plane*fresnel*(.03+.105*sky+.052*warm)*vec3(.93,.97,1.);
 if((stone||paving||timber)&&N.y>.84&&(p.y<.146||abs(p.y-3.52)<.045)){
  // Reproject a ceiling and aperture probe into the floor. It is soft,
  // intentionally; no screen history, stencils, extra camera or pass.
  vec2 q=p.xz+D.xz*(1.78/max(.45,-D.y));
  vec3 glint=texture2D(decor,clamp(q*4.,vec2(.5),vec2(343.5,167.5))/512.+vec2(0.,.625)).rgb;
  if(p.z<0.||p.x<0.){
   vec2 ribs=abs(fract(q/2.75+.5)-.5);
   float glass=smoothstep(.0,.079,min(ribs.x,ribs.y));
   glint=vec3(.018,.27*glass,.28*(1.-glass));
  }
  float k=(.32+.68*(1.-V.y))*(paving?.31:(timber?.65:1.));
  rgb*=1.-glint.b*k*.22;
  rgb+=k*(vec3(.236,.178,.077)*glint.r+vec3(.165,.236,.28)*glint.g);
 }
 rgb+=dusk*(vec3(.018,-.008,-.029)+vec3(.079,.011,-.046)*low*(warm+sky));
 if(mat>.5&&mat<1.5)rgb=mix(rgb,albedo,.73);
 if(mat>.5&&mat<1.5&&p.x>51.06&&p.x<57.17&&p.z>10.24&&p.z<33.73&&p.y<.069){
  vec4 a=texture2D(finishes,p.xz*vec2(.316,.344)+clockTime*vec2(.019,.051));
  vec4 b=texture2D(finishes,p.xz*vec2(.20,.164)+clockTime*vec2(-.031,.028));
  float ripple=(a.b-.502)*1.24+(b.b-.502)*1.14;
  float caustic=max(0.,.466-b.r);
  float edge=smoothstep(0.,1.,(52.94-p.x)*.52+ripple*2.41);
  vec3 water=albedo*(.797-edge*.29+.044*fresnel+ripple*.47);
  float wave=cloth(p.xz*vec2(.69,.51)+vec2(ripple*.21,clockTime*.014)).a;
  vec3 reflected=vec3(.59,.80,.93)+smoothstep(.0,.11,ripple)*.21;
  // Dark blue-green reflection under the white ribbon windows, broken
  // by the same wind as the caustics on the lane.
  float bank=abs(p.x-54.1+D.x*1.17+ripple*3.3);
  float shade=smoothstep(4.0,5.1,bank);
  reflected=mix(reflected,vec3(.084,.35,.36),shade);
  rgb=mix(water,reflected,.12+.49*fresnel)+caustic*.62+ripple*.43;
  rgb+=vec3(.15,.174,.139)*wave*(.52+.5*sun);
  rgb*=.847+.153*sun;
  rgb+=dusk*vec3(.078,.001,-.045);
 }
 if(mat>7.5&&mat<8.5)rgb=mix(albedo*(.794+.17*lam),vec3(.17,.07,.034),.72*(1.-smoothstep(.07,.27,dot(N,V))));
 rgb+=beam*.021*vec3(1.,.85,.7);
 float fog=1.-exp(-dist*(.0105-.005*indoors));vec3 farCol=mix(vec3(.64,.78,.86),vec3(.69,.69,.665),indoors);
 rgb=mix(rgb,farCol,min(.40,fog));rgb+=panic*.035*vec3(1.,.08,.19)*beam;
 // Roll bright porcelain into white without clipping the mineral detail.
 vec3 peak=max(rgb-.89,vec3(0.));rgb=min(rgb,vec3(.89))+peak/(1.+peak*7.25);
 gl_FragColor=vec4(clamp(rgb,0.,1.),color.a);
}`;
const shadowVertex=`attribute vec3 aP;uniform mat4 lightVP;void main(){gl_Position=lightVP*vec4(aP,1.);}`;
const shadowFrag=`precision highp float;void main(){float d=min(gl_FragCoord.z,0.99998);vec3 x=fract(d*vec3(1.,255.,65025.));x-=x.yzz*vec3(1./255.,1./255.,0.);gl_FragColor=vec4(x,1.);}`;
function prog(g,v,f,attrs,unis){
 const p=g.createProgram();
 try{
  for(const [type,source] of [[g.VERTEX_SHADER,v],[g.FRAGMENT_SHADER,f]]){
   const shader=g.createShader(type);
   try{
    g.shaderSource(shader,source);g.compileShader(shader);
    if(!g.getShaderParameter(shader,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(shader));
    g.attachShader(p,shader);
   }finally{g.deleteShader(shader)}
  }
  g.linkProgram(p);
  if(!g.getProgramParameter(p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(p));
  const a={},u={};for(const l of attrs)a[l]=g.getAttribLocation(p,l);for(const l of unis)u[l]=g.getUniformLocation(p,l);
  return {p,a,u};
 }catch(error){g.deleteProgram(p);throw error}
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const shadeSize=704;
function sunMatrix(){
 // Orthographic bay sized to the estate. The basis targets the center of the site.
 const center=[W*T/2,1,H*T/2],dir=SUN;
 const k=Math.hypot(dir[0],dir[2]),r=[dir[2]/k,0,-dir[0]/k];
 const u=[dir[1]*r[2]-dir[2]*r[1],dir[2]*r[0]-dir[0]*r[2],dir[0]*r[1]-dir[1]*r[0]];
 const out=new Float32Array(16);
 for(let i=0;i<3;i++){out[i*4]=r[i]/48;out[i*4+1]=u[i]/34;out[i*4+2]=-dir[i]/47;}
 out[12]=-dot(r,center)/48;out[13]=-dot(u,center)/34;out[14]=dot(dir,center)/47;out[15]=1;
 return out;
}
function bakeSun(g,buffer,count){
 let o,tx,fb,db,complete=false;
 try{
  o=prog(g,shadowVertex,shadowFrag,['aP'],['lightVP']);
  const sun=sunMatrix();
  tx=g.createTexture();fb=g.createFramebuffer();db=g.createRenderbuffer();
  g.bindTexture(g.TEXTURE_2D,tx);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,shadeSize,shadeSize,0,g.RGBA,g.UNSIGNED_BYTE,null);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
  g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
  g.bindFramebuffer(g.FRAMEBUFFER,fb);g.framebufferTexture2D(g.FRAMEBUFFER,g.COLOR_ATTACHMENT0,g.TEXTURE_2D,tx,0);
  g.bindRenderbuffer(g.RENDERBUFFER,db);g.renderbufferStorage(g.RENDERBUFFER,g.DEPTH_COMPONENT16,shadeSize,shadeSize);g.framebufferRenderbuffer(g.FRAMEBUFFER,g.DEPTH_ATTACHMENT,g.RENDERBUFFER,db);
  if(g.checkFramebufferStatus(g.FRAMEBUFFER)!==g.FRAMEBUFFER_COMPLETE){g.bindFramebuffer(g.FRAMEBUFFER,null);return null;}
  g.viewport(0,0,shadeSize,shadeSize);g.clearColor(1,1,1,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.enable(g.DEPTH_TEST);g.disable(g.BLEND);
  g.useProgram(o.p);g.uniformMatrix4fv(o.u.lightVP,false,sun);g.bindBuffer(g.ARRAY_BUFFER,buffer);g.enableVertexAttribArray(o.a.aP);g.vertexAttribPointer(o.a.aP,3,g.FLOAT,false,44,0);g.drawArrays(g.TRIANGLES,0,count);
  g.disableVertexAttribArray(o.a.aP);complete=true;
  return {tx,sun};
 }catch(e){return null;}
 finally{
  g.bindFramebuffer(g.FRAMEBUFFER,null);
  if(fb)g.deleteFramebuffer(fb);
  if(db)g.deleteRenderbuffer(db);
  if(o){g.useProgram(null);g.deleteProgram(o.p);}
  if(tx&&!complete)g.deleteTexture(tx);
 }
}
function matrix(eye,yaw,pitch,aspect){
 const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw);
 const f=[sy*cp,sp,-cy*cp],r=[cy,0,sy],u=[-sy*sp,cp,cy*sp];
 const v=[r[0],u[0],-f[0],0,r[1],u[1],-f[1],0,r[2],u[2],-f[2],0,-dot(r,eye),-dot(u,eye),dot(f,eye),1];
 const stretch=1/Math.tan(.51),near=.06,far=Math.hypot(W-westLimit,H-northLimit)*T+2, Q=(far+near)/(near-far), R=2*far*near/(near-far), pv=new Float32Array(16);
 for(let j=0;j<4;j++){const i=j*4;pv[i]=stretch/aspect*v[i];pv[i+1]=stretch*v[i+1];pv[i+2]=Q*v[i+2]+R*v[i+3];pv[i+3]=-v[i+2];}
 return {pv,f,r};
}
export function cameraAt(state,t){
 const p=state.p;
 if(state.phase==='ready'){
  const anim=Math.sin(t*.28)*.065;
  return {x:54.7,z:39.5,y:3.07,yaw:-.702+anim,pitch:-.145,title:true};
 }
 if(p.hidden&&hides[p.hidden.index])return closetCamera(hides[p.hidden.index],p.hidden);
 const ramp=stairCamera(p),v=ramp||p;
 const bob=ramp?0:Math.sin(state.step)*.024;
 const level=ramp?ramp.y:p.upper?galleryY:poolInterior(p.x,p.z)?-.23:0;
 const shot=landingCamera({x:v.x,z:v.z,y:level+1.66+bob,yaw:v.yaw,pitch:p.pitch,title:false},state);
 return pulseCamera(duelCamera(impactCamera(slipCamera(shot,state),state.doorImpact),state),state);
}
function actorShadow(m,n){
 if(!n||n.state==='away')return;
 const sx=n.state==='stun'?1.14:.62,sz=n.state==='stun'?.36:.53;
 for(let k=0;k<3;k++)for(let i=0;i<14;i++){
  const t=i*Math.PI/7,u=(i+1)*Math.PI/7,r=1+k*.19,y=garuHeight(n)+.033+k*.001;
  m.tri([n.x,y,n.z],[n.x+Math.cos(t)*sx*r,y,n.z+Math.sin(t)*sz*r],[n.x+Math.cos(u)*sx*r,y,n.z+Math.sin(u)*sz*r],[0,1,0],[.10,.14,.17,.11/(k*.75+1)],0);
 }
}
// Horizon masonry is one continuous course: avoid drawing the hidden
// floor undersides or two opposing faces at each interior masonry joint.
const levelGround=(m,x,z,y,w,color,mat)=>{
 const a=x-w/2,b=x+w/2,c=z-w/2,d=z+w/2;
 m.quad([a,y,c],[a,y,d],[b,y,d],[b,y,c],[0,1,0],color,mat);
};
function parapet(m,c,r,x,z){
 levelGround(m,x,z,.7875,T+.025,0xe5e3d7,5);
 for(const sign of [-1,1])for(const side of [false,true]){
  const i=c+(side?sign:0),j=r+(side?0:sign);
  if(i<0||i>=W||j<0||j>=H||grid[j][i]&&!isHouse(i,j))continue;
  const p=(a,h,ledge)=>side?[x+sign*(T*.5+ledge),h,z+a]:[x+a,h,z+sign*(T*.5+ledge)];
  const n=side?[sign,0,0]:[0,0,sign];
  for(const [u,v,e,col] of [[0,.72,0,0xb8bfb0],[.705,.788,.0125,0xe5e3d7]]){
   const w=T*.5+e;
   m.quad(p(-w,u,e),p(w,u,e),p(w,v,e),p(-w,v,e),n,col,5);
  }
 }
}
function fixed(){
 // Reserve the full signed estate (including private and western wings)
 // once; avoid doubling the static buffer while the mobile scene boots.
 const m=new Mesh(47104,800),args={T,W,H,grid,loot,hides,props:villaProps,routes};
 m.box(W*T/2,-.22,H*T/2,W*T,.4,H*T,0x8a9e7c,2);
 for(let z=0;z<H;z++)for(let x=0;x<W;x++){
  const o=$(x,z);
  if(isHouse(x,z))continue;
  if(grid[z][x]){
   parapet(m,x,z,o.x,o.z);
   if((x+z)%2===0){m.box(o.x,.98,o.z,.35,.49,.35,0xe4e2d7,5);m.box(o.x,1.24,o.z,.43,.07,.43,0xe9e1d0,5);}
  }else{
   if(z===12||z===13||x===2)levelGround(m,o.x,o.z,.013,T,e(x+z)?0xe0dacb:0xccceb9,2);
   if((x*3+z*7)%8===0&&z<12&&x<18&&x!==2){
    m.rod([o.x,0,o.z],[o.x,1.45,o.z],.13,0x735741,3);
    m.diamond(o.x,1.55,o.z,.75,.84,0x507c5c,x+z,0);m.diamond(o.x,2.06,o.z,.54,.78,0x739965,x,0);
   }
  }
 }
 addVillaExterior(m,args);addVillaInterior(m,args);addGarden(m);
 return partitionArchitecture(m,n=>new Vertices(n));
}
function portalMark(m,o,highlight,t){
 const c=highlight?0x7fcdd0:0xc7b88e;
 for(let i=0;i<5;i++)m.box(o.x+(i-2)*.16,.025,o.z,.09,.02,.06,c,1);
 if(highlight)m.diamond(o.x,.07+Math.sin(t*3)*.035,o.z,.10,.045,c,0,1);
}
function gardenKey(m,o,t){
 const a=t*1.15,x=o.x,z=o.z,y=.57+Math.sin(t*3)*.05,k=(u,v,w=0)=>[x+Math.cos(a)*u-Math.sin(a)*w,y+v,z+Math.sin(a)*u+Math.cos(a)*w];
 for(let i=0;i<10;i++){
  const b=i*Math.PI/5,c=b+Math.PI/5;
  m.rod(k(-.099+Math.cos(b)*.115,.074+Math.sin(b)*.112),k(-.099+Math.cos(c)*.115,.074+Math.sin(c)*.112),.021,i%3?0xc48939:0xffe19a,6);
 }
 m.rod(k(-.006,.012),k(.225,-.117),.030,0xe8b655,6);
 for(const [u,v] of [[.145,-.071],[.202,-.107]])m.rod(k(u,v),k(u+.025,v-.068),.025,0xd69b3e,6);
 const glint=Math.max(0,Math.sin(t*3+.7));
 m.diamond(...k(-.16,.20),.026+glint*.023,.039+glint*.045,[1,.87,.42,.53+glint*.44],a,1);
}
function dynamic(s,props,t,m,eye,aspect){
 // Cull object groups before expanding them into the staging arrays. Use the
 // real camera (closet views, stairs and title included), landscape frustum
 // and a conservative world-space margin for wide furniture and tall cases.
 const sy=Math.sin(eye.yaw),cy=Math.cos(eye.yaw),cp=Math.cos(eye.pitch),sp=Math.sin(eye.pitch);
 const half=Math.tan(.51)*aspect,extent=Math.hypot(half,1);
 const visible=(o,radius=3)=>{
  const x=o.x-eye.x,z=o.z-eye.z,f=(sy*x-cy*z)*cp+((o.upper?4.7:1.2)-eye.y)*sp;
  return f>-radius&&Math.abs(cy*x+sy*z)<f*half+extent*radius;
 };
 m.a.length=m.t.length=0;
 addVillaMarkers(m,{T,routes,breached:s.breached,t});addInteriorEntrance(m,s.breached?.has(1));
 drawEntryDetails(m,s,routes,T,t);
 drawLures(m,s,t,visible);
 drawHouseStaff(m,s,eye,visible);
 drawVisitors(m,s,t,visible,drawGuest,eye);
 drawDemolition(m,s,visible,cellSolid);
 if(!exitsSealed(s))for(const [i,r] of routes.entries())if(!r.oneWay&&i!==3)portalMark(m,r.b,s.unlocked||s.breached?.has(i),t);
 drawLocks(m,s,routes,T,t,lockPanel,exitsSealed(s),inHouse(s.p.x,s.p.z,s));
 if(!s.key&&s.keySpot&&s.phase!=='ready')gardenKey(m,s.keySpot,t);
 for(const h of hides){
  if(!visible(h))continue;
  if(s.p.hidden?.index===h.i&&!s.shatteredHides?.has(h.i))addOccupiedCloset(m,h,s.n.inspect===h.i?inspectionPose(s.n):null);
  else addVillaCloset(m,h,s.shatteredHides?.has(h.i));
 }
 for(const l of loot){
  if(l.i>=15&&(s.p.upper||Math.abs(s.p.x-l.x)>32))continue;
  if(visible(l,1.5))drawExhibit(m,s,l,t,eye);
 }
 if(s.p.upper||s.p.transition)for(const l of penthouseLoot){
  if(visible(l,1.5))drawExhibit(m,s,l,t,eye);
 }
 drawArmory(m,s,t,visible,eye);
 for(const o of props){
  if(!visible(o,2))continue;
  addVillaProp(m,o,{state:s,t});
  if(s.taken?.has(o.i)||s.broken?.has(o.i))continue;
  if(o.kind==='weapon')drawGearPickup(m,o,t,s.p);
 }
 renderHiddenFortune(m,s,t,visible);
 addFurnitureContactShadows(m,s,fixtures,props);
 addOutdoorFurniture(m,s,t);
 addGardenMotion(m,s.reduceMotion?0:t);
 const demo=s.phase==='ready',actor=demo?{x:52.7,z:35.05,yaw:2.72,state:'idle',rage:false}:s.n;
 actorShadow(m,actor);
 const guard=demo?null:guardPose(actor,s.combat,s.reduceMotion);
 const motion=demo?null:visitorSwing(s)??rageSwing(s);
 const actorStart=m.a.length;
 const actorHand=addGaruModel(m,actor,t,demo?null:motion?.combat??s.combat,guard,s.reduceMotion);
 const rig=!demo&&drawDuelRig(m,motion??s,actorHand,t);
 if(actor.rageMotion)drawRageMotion(m,s,actorStart,guard);
 if(!demo&&s.combat?.footwork)drawDuelStep(m,s);
 if(rig&&s.combat?.engaged&&s.n.state==='chase'&&!s.p.hidden)
  drawEnemySwing(m,s.n,rig.edge,s.combat.stage,s.combat.progress,s.combat.pattern);
 drawDuelBeat(m,s,rig?.focus);
 drawPulse(m,s,guard);
 const pulse=s.playerSwing?.trace;
 if(pulse?.kind==='entry'&&!s.reduceMotion&&s.playerSwing.age>=pulseDelay(pulse)){
  const beat={age:s.playerSwing.age-pulseDelay(pulse)+.13,strikeAt:.13,cracked:true};
  if(pulse.index===0)drawWindowImpact(m,beat,routes[0].a.x,pulse.inward?12*T+.25:11*T-.25);
  else drawDoorImpact(m,beat,routes[1].a.x,pulse.inward?12*T+.17:11*T-.19);
 }
 const field=s.rageFx;
 if(field){for(let i=0;i<15;i++){
  const angle=i*.27+(1-field.t)*.58,r=(1-field.t)*1.25+.10;
  m.diamond(field.x+Math.sin(angle)*r,.22+field.t*.68+Math.sin(i)*.18,field.z+Math.cos(angle)*r,.10,.10,i%2?0xffc484:0xff7959,angle,1);
 }}
 if(s.doorImpact?.material==='glass')drawWindowImpact(m,s.doorImpact,routes[0].a.x,s.doorImpact.inward===false?11*T-.25:12*T+.25);
 else drawDoorImpact(m,s.doorImpact,routes[1].a.x,12*T+.17);
 const fx=s.propFx;
 if(fx&&['plaster','cabinet'].includes(fx.kind)&&!(fx.pulse&&s.reduceMotion))renderFixtureImpact(m,fx);
 else if(fx&&!fx.pulse&&!(rig&&['club','katana','longsword','saber','clash'].includes(fx.kind)&&s.combat?.beat)){
  const high=['club','katana','longsword','saber','clash','bounce','hunter','stun','fist','rope','special'].includes(fx.kind);
  const col={plaster:0xe4d9be,cabinet:0xb98658,clash:0xffe68b,club:0xffc76e,katana:0xe0f9ff,longsword:0xffce7a,saber:0x57faff,bounce:0x9eeeff,stun:0xbfadff,hunter:0xffa06f,rope:0xe8d5ab,special:0xff784d}[fx.kind]??0xf8ae68;
  const decor={bench:[0x983d47,0x8b603f,0xd6a967],clock:[0xc99758,0xffe7c5,0x774632],screen:[0x9b693b,0xe9c475,0x803e36],planter:[0xe8dfcd,0x5c8d55,0x693e25],table:[0x805438,0xb4764a,0xc9b5a0],chair:[0x905b37,0x5d7c80,0xc29557],seat:[0x746048,0x5d8581,0x93a79b],stool:[0x42302d,0xa98855,0x715a55],desk:[0x815736,0xc39869,0xb39353],sofa:[0xa58e7e,0x916347,0xb18963],'patio-chair':[0xf1e7d7,0xaa7a51,0x48888c]}[fx.kind];
  for(let i=0;i<(high||decor?15:9);i++){
   const q=i*2.4,r=(1-fx.t)*(high||decor?1.72:1.2);
   m.diamond(fx.x+Math.cos(q)*r,(fx.y??0)+Math.max(.09,fx.t*(.5+e(i)*.50))+(high ? .76 : decor ? .28 : 0),fx.z+Math.sin(q)*r,.043+fx.t*.04,high||decor ? .13 : .09,decor?decor[i%3]:col,q,decor?3:1);
  }
 }
 return m;
}
export function createRenderer(canvas,invalidate=()=>{}){
 let engine=null,proxy=null,lost=false,disposed=false;
 function release(){
  engine?.dispose?.();engine=null;
  if(proxy){proxy.width=proxy.height=1;proxy.remove();proxy=null;}
 }
 function open(){
  if(!lost){
   try{
    const gpu=webglRenderer(canvas);
    if(gpu)return gpu;
    return canvasRenderer(canvas);
   }catch(e){ /* On this canvas WebGL already owns the drawing surface. */ }
  }
  proxy=document.createElement('canvas');proxy.className='fallback-view';
  proxy.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
  canvas.after(proxy);
  return canvasRenderer(proxy);
 }
 // Drop CPU references immediately. Build the fallback lazily on a visible
 // frame, not in the middle of an OS context-loss / tab suspension event.
 function lose(e){
  e.preventDefault();
  if(lost||disposed)return;
  lost=true;release();invalidate();
 }
 function restore(){
  if(!lost||disposed)return;
  lost=false;release();invalidate();
 }
 engine=open();
 canvas.addEventListener('webglcontextlost',lose);
 canvas.addEventListener('webglcontextrestored',restore);
 return {
  draw(s,props,t){
   if(disposed||!canvas.clientWidth||!canvas.clientHeight)return;
   engine??=open();engine.draw(s,props,t);
  },
  dispose(){
   if(disposed)return;
   disposed=true;
   canvas.removeEventListener('webglcontextlost',lose);
   canvas.removeEventListener('webglcontextrestored',restore);
   release();
  }
 };
}
function webglRenderer(canvas){
 const g=canvas.getContext('webgl',{antialias:false,alpha:false,depth:true});if(!g)return null;
 const buffers=[],textures=[];
 let program;
 function buffer(){const b=g.createBuffer();buffers.push(b);return b}
 function texture(t=g.createTexture()){textures.push(t);return t}
 function dispose(){
  if(g.isContextLost?.())return;
  g.useProgram(null);
  for(const b of buffers)g.deleteBuffer(b);
  for(const t of textures)g.deleteTexture(t);
  if(program)g.deleteProgram(program);
 }
 try{
 const main=prog(g,vertex,fragment,['aP','aN','aC','aM'],['viewProj','eye','forward','indoors','panic','shadowReady','shadowMap','sunVP','finishes','villaLight','clockTime','decor','aspect','dusk']);
 program=main.p;
 const staticBuf=buffer(),dynBuf=buffer(),glassBuf=buffer(),dynGlassBuf=buffer();
 // After the one-time uploads and the light bake, no draw closure needs a
 // second (JS-side) copy of the complete building.
 let staticMesh=fixed();
 const architecture=staticMesh.a.length,opaqueRanges=staticMesh.opaque.ranges,glassRanges=staticMesh.glass.ranges;
 // Append *after* counting shadow casters so the far sky never enters
 // the depth or irradiation bakes. It is part of the same GPU upload.
 for(const [x,y] of [[-1,-1],[3,-1],[-1,3]])staticMesh.a.push(x,y,0,0,0,1,1,1,1,1,30);
 const opaqueCount=staticMesh.a.length/11,glassCount=staticMesh.t.length/11;
 g.bindBuffer(g.ARRAY_BUFFER,staticBuf);g.bufferData(g.ARRAY_BUFFER,staticMesh.a.view(),g.STATIC_DRAW);
 const shadow=bakeSun(g,staticBuf,architecture/11);
 if(shadow)texture(shadow.tx);
 g.bindBuffer(g.ARRAY_BUFFER,glassBuf);g.bufferData(g.ARRAY_BUFFER,staticMesh.t.view(),g.STATIC_DRAW);
 const offTex=texture();g.bindTexture(g.TEXTURE_2D,offTex);g.texImage2D(g.TEXTURE_2D,0,g.RGBA,1,1,0,g.RGBA,g.UNSIGNED_BYTE,new Uint8Array([255,255,255,255]));g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.NEAREST);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.NEAREST);
 const offVP=sunMatrix(),finishes=texture(bindFinishes(g));
 const baked=bakeVillaLight(staticMesh.a.data.subarray(0,architecture),hides,villaProps),lightTex=texture();
 staticMesh=null;
 const scene=new Mesh(20480,768);
 function stream(buf,v){
  if(!v.length)return;
  g.bindBuffer(g.ARRAY_BUFFER,buf);
  if(v.uploadCapacity!==v.data.byteLength){
   g.bufferData(g.ARRAY_BUFFER,v.data.byteLength,g.DYNAMIC_DRAW);
   v.uploadCapacity=v.data.byteLength;
  }
  g.bufferSubData(g.ARRAY_BUFFER,0,v.view());
  surfaces(buf,v.length/11);
 }
 g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,lightTex);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,baked.width,baked.height,0,g.RGBA,g.UNSIGNED_BYTE,baked.data);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
 const art=texture();
 g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,art);
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA,ATLAS_SIZE,ATLAS_SIZE,0,g.RGBA,g.UNSIGNED_BYTE,estateAtlas());
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
 g.activeTexture(g.TEXTURE0);
 g.enable(g.DEPTH_TEST);g.enable(g.BLEND);
 // Some low-end WebGL surfaces use 16-bit depth. Authored reliefs, movie
 // layers and inlays run back-to-front: let the later layer win rounded ties.
 if(g.getParameter?.(g.DEPTH_BITS)===16)g.depthFunc(g.LEQUAL);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);
 function bindGeometry(buf){
  g.bindBuffer(g.ARRAY_BUFFER,buf);
  for(const [n,s,pos] of [['aP',3,0],['aN',3,3],['aC',4,6],['aM',1,10]]){g.enableVertexAttribArray(main.a[n]);g.vertexAttribPointer(main.a[n],s,g.FLOAT,false,44,pos*4);}
 }
 function surfaces(buf,count){bindGeometry(buf);g.drawArrays(g.TRIANGLES,0,count);}
 function architecturePass(buf,state,ranges,total){
  bindGeometry(buf);
  drawRanges(state,ranges,total,(start,count)=>g.drawArrays(g.TRIANGLES,start,count));
 }
 function draw(state,props,t){
  const width=canvas.clientWidth,height=canvas.clientHeight,scale=Math.min(devicePixelRatio||1,1.45,1280/Math.max(1,width));
  const w=Math.max(1,Math.round(width*scale)),h=Math.max(1,Math.round(height*scale));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;g.viewport(0,0,w,h);}else g.viewport(0,0,w,h);
  const cam=cameraAt(state,t),home=inHouse(cam.x,cam.z,state),chase=state.n.state==='chase';
  const eye=[cam.x,cam.y,cam.z],c=matrix(eye,cam.yaw,cam.pitch,w/h);
  g.clearColor(home?.60:.61,home?.60:.79,home?.58:.87,1);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
  g.useProgram(main.p);
  g.uniformMatrix4fv(main.u.viewProj,false,c.pv);g.uniform3fv(main.u.eye,eye);g.uniform3fv(main.u.forward,c.f);
  g.uniform1f(main.u.indoors,home?1:0);g.uniform1f(main.u.panic,chase?1:0);
  g.uniform1f(main.u.shadowReady,shadow?1:0);g.uniformMatrix4fv(main.u.sunVP,false,shadow?.sun||offVP);
  g.uniform1f(main.u.clockTime,state.reduceMotion?0:t%4096);
  g.uniform1f(main.u.dusk,goldenHour(state));g.uniform1f(main.u.aspect,w/h);
  g.activeTexture(g.TEXTURE3);g.bindTexture(g.TEXTURE_2D,art);g.uniform1i(main.u.decor,3);
  g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,lightTex);g.uniform1i(main.u.villaLight,2);
  g.activeTexture(g.TEXTURE1);g.bindTexture(g.TEXTURE_2D,shadow?.tx||offTex);g.uniform1i(main.u.shadowMap,1);
  g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,finishes);g.uniform1i(main.u.finishes,0);
  architecturePass(staticBuf,state,opaqueRanges,opaqueCount);
  dynamic(state,props,t,scene,cam,w/h);stream(dynBuf,scene.a);
  g.depthMask(false);
  if(glassCount)architecturePass(glassBuf,state,glassRanges,glassCount);
  stream(dynGlassBuf,scene.t);
  g.depthMask(true);
 }
 return {draw,dispose};
 }catch(error){dispose();throw error;}
}

// For software rasterization, store a finish and a projection axis in the
// unused high byte of opaque pixels. Shade only the visible fragments, once,
// before blending glass. World position is reconstructed from reciprocal z,
// so clipping a large floor triangle never makes the texture slide or stretch.
function finishLevels(){
 const levels=[villaFinishes()];
 for(let n=128;n>=16;n>>=1){
  const prev=levels[levels.length-1],mip=new Uint8Array(n*n*4),stride=n*8;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=(y*n+x)*4,j=i*2+y*stride;
   for(let c=0;c<4;c++)mip[i+c]=(prev[j+c]+prev[j+c+4]+prev[j+c+stride]+prev[j+c+stride+4]+2)>>2;
  }
  levels.push(mip);
 }
 return levels;
}
// Fixed-point bilinear gather of one pair of channels, used for glints.
// Axis & material travel in the high byte, no extra normal/ID framebuffers.
function imageRGB(atlas,x,y){
 const u=x|0,v=y|0,j=(v<<9)+u,fx=((x-u)*16+.5)|0,fy=((y-v)*16+.5)|0,p=16-fx,q=16-fy;
 const A=atlas[j],B=atlas[j+1],C=atlas[j+512],D=atlas[j+513],mask=0xff00ff;
 const rb=(((A&mask)*p+(B&mask)*fx)*q+((C&mask)*p+(D&mask)*fx)*fy)>>>8;
 const g=(((A&65280)*p+(B&65280)*fx)*q+((C&65280)*p+(D&65280)*fx)*fy)>>>8;
 return (rb&mask)|(g&65280);
}
function skyPixel(art,rx,rz,vy,dx,dy,dusk){
    // Only the uncovered pixels sample the panorama. No sky framebuffer.
    const alt=vy/Math.sqrt(1+dx*dx+dy*dy);
    const x=(Math.atan2(rx,-rz)*162.97466+588.3)%512;
    const k=imageRGB(art,Math.min(510.999,x),Math.max(0,Math.min(158.999,123.5-alt*164)));
    if(!dusk)return k|0xff000000;
    const rim=Math.max(0,1-Math.abs(alt)*1.6);
    const r=Math.min(255,(k&255)*(1+dusk*.04)+51*rim*dusk);
    const g=((k>>8)&255)*(1-dusk*.19)+3*rim*dusk;
    const b=(k>>16)*(1-dusk*.15)-12*rim*dusk;
    return 0xff000000|(b<<16)|(g<<8)|r;
   }
function metalPixel(color,rx,rz,vy,dx,dy,dusk,m,horizontal,side){
    const invLen=1/Math.sqrt(1+dx*dx+dy*dy);
    const k=((side?rz:rx)*.83+vy*(horizontal?-.74:.74)+rz*(horizontal||side?.27:-.27))*invLen;
    const panel=Math.max(0,Math.min(1,(.16-Math.abs(k-.28))*10));
    const strip=Math.max(0,Math.min(1,(.057-Math.abs(k+.36))*20.4));
    const soft=Math.max(0,Math.min(1,(.57-Math.abs(k+.46))*2.23));
    const fresnel=1-Math.abs(horizontal?vy:side?rx:rz)*invLen;
    const gleam=m===8?.31*panel+.47*strip+.17*soft:.05+.22*panel+.31*strip+.28*fresnel*fresnel*fresnel;
    const base=m===8?.82+.24*soft+gleam*.30:.49+.5*soft;
    const r=Math.min(255,(color&255)*base+gleam*(m===8?173:95)+dusk*5);
    const g=Math.min(255,((color>>8)&255)*base+gleam*(m===8?162:139));
    const b=Math.min(255,((color>>16)&255)*base+gleam*(m===8?138:166));
    return 0xff000000|(b<<16)|(g<<8)|r;
   }
function waterPixel(color,wx,wz,vy,rxz,t,dusk,levels,art){
    let strength,specular,cool,amber;
    // Surface ripples shift independently of the tile pattern below.
    const a=levels[0],i0=(((wx*81+t*5)|0)&255)+((((wz*88+t*13)|0)&255)<<8);
    const i1=(((wx*51-t*8)|0)&255)+((((wz*42+t*7)|0)&255)<<8);
    const ripple=(a[4*i0+2]-128)*1.25+(a[4*i1+2]-128)*1.1;
    const glow=Math.max(0,118-a[4*i1])*.86;
    const edge=Math.min(1,Math.max(0,(52.94-wx)*.52+ripple*.013));
    const u=wx*.69+ripple*.00082,v=wz*.51+t*.014;
    const caustic=art[((320+((v-Math.floor(v))*159.99|0))<<9)+352+((u-Math.floor(u))*159.99|0)]>>>24;
    const bank=Math.min(1,Math.max(0,(Math.abs(wx-54.1+rxz*1.17+ripple*.013)-4)*.91));
    const grazing=Math.max(0,1+vy),reflection=.112+.42*grazing*grazing*grazing;
    strength=(.80-edge*.29+grazing*.05+ripple*.002)*(1-reflection);
    specular=glow*.88+ripple*.47+caustic*.118+(206-bank*121)*reflection;
    cool=(26-bank*15)*reflection-dusk*4;amber=(-51-bank*9)*reflection+dusk*17;
    const mul=256*strength|0;
    const r=Math.max(0,Math.min(255,((color&255)*mul>>8)+amber+specular));
    const g=Math.max(0,Math.min(255,(((color>>>8)&255)*mul>>8)+amber*.37+specular));
    const b0=Math.max(0,Math.min(255,(((color>>>16)&255)*mul>>8)+cool-amber*.48+specular));
    return 0xff000000|((b0|0)<<16)|((g|0)<<8)|(r|0);
}
function finishPixels(pixels,depth,levels,width,height,cam,lens,irr,art,t,dusk){
 const cy=Math.cos(cam.yaw),sy=Math.sin(cam.yaw),sp=Math.sin(cam.pitch),cp=Math.cos(cam.pitch);
 const step=1/lens,x0=(.5-width/2)*step;
 for(let y=0;y<height;y++){
  const dy=(height/2-y-.5)*step,forward=cp-sp*dy,vy=sp+cp*dy;
  let dx=x0;
  for(let i=y*width,end=i+width;i<end;i++,dx+=step){
   const color=pixels[i],flag=color>>>24;
   if(flag===255)continue;
   const m=flag&31,inv=depth[i],rx=cy*dx+sy*forward,rz=sy*dx-cy*forward;
   if(!inv){pixels[i]=skyPixel(art,rx,rz,vy,dx,dy,dusk);continue;}
   if(inv<.026){pixels[i]=color|0xff000000;continue;}
   const z=1/inv,wx=cam.x+rx*z,wz=cam.z+rz*z,wy=cam.y+vy*z;
   const horizontal=flag<32,side=flag>=32&&flag<64;
   const u=side?wz:wx,v=horizontal?wz:wy;
   if(m===10){
    const fx=Math.min(510.999,Math.max(0,(76.89-wx)*63.76-.5));
    const fy=Math.min(318.999,Math.max(160,160+(3.02-wy)*63.6));
    pixels[i]=imageRGB(art,fx,fy)|0xff000000;continue;
   }
   if(m===8||m===9){pixels[i]=metalPixel(color,rx,rz,vy,dx,dy,dusk,m,horizontal,side);continue;}
   if(m===7){pixels[i]=waterPixel(color,wx,wz,vy,rx*z,t,dusk,levels,art);continue;}
   if(m===15){
    const row=(v-.27)/.415,col=u*.16667+Math.floor(row)*.273;
    pixels[i]=imageRGB(art,(col-Math.floor(col))*510.999,488+(row-Math.floor(row))*22.999)|0xff000000;
    continue;
   }
   const scale=m===3?.54:m===1||m===6?.84:m===2?.18:.20;
   const channel=m===3?1:m===1||m===6||m>=11?2:m===5?0:3;
   const footprint=z*scale*(horizontal?1.38:1);
   const lod=footprint<1.85?0:footprint<3.68?1:footprint<7.34?2:footprint<14.68?3:4;
   const n=256>>lod,mask=n-1,map=levels[lod];
   const U=u*scale*n-.5,V=v*(m===3?.31:scale)*n-.5;
   const x=Math.floor(U),j=Math.floor(V),fx=U-x,fy=V-j;
   const left=(x&mask)*4+channel,right=((x+1)&mask)*4+channel;
   const top=(j&mask)*n*4,bottom=((j+1)&mask)*n*4;
   const a=map[left+top],b=map[left+bottom];
   const grain=(a+(map[right+top]-a)*fx)*(1-fy)+(b+(map[right+bottom]-b)*fx)*fy-128;
   let strength=1,amber=0,cool=0,specular=0;
   if(m>=11||m===6){
    const k=m===12?.81:.52,tx=u*k,ty=v*k;
    const sheet=art[((320+((ty-Math.floor(ty))*159.99|0))<<9)+352+((tx-Math.floor(tx))*159.99|0)];
    strength=.986+(((sheet>>8)&255)-128)*.0017;
    if(m===11){
     const motif=(sheet&255)*Math.min(1,inv*7.5)*(!horizontal&&wx>60?.44:1);
     amber=motif*.185;specular=motif*.14;
    }else if(m===12)strength*=.98+(((sheet>>16)&255)-128)*.00440;
    else if(m===13){
     const fold=.5+.5*Math.cos((wx-72.875)*15.47);
     strength*=.51+fold*.59+fold*fold*.43;amber=(sheet&255)*.063;
    }else if(m===14){
     const l=Math.abs(wx-72.875)-4.125,h=wz-16.5;
     strength*=1.42-.15*l*l-.26*h*h;
    }
   }
   if(wy<3.39&&wx>.1&&wx<lightWidth/8-.19&&wz>.1&&wz<41.8){
    // One bilinear four-channel irradiance lookup. Fixed-point weights let
    // each pair of colour channels interpolate together without carry.
    const tx=wx*8-.5,ty=wz*8-.5,u=tx|0,v=ty|0,j=v*lightWidth+u;
    const fx=((tx-u)*16+.5)|0,fy=((ty-v)*16+.5)|0,p=16-fx,q=16-fy;
    const A=irr[j],B=irr[j+1],C=irr[j+lightWidth],D=irr[j+lightWidth+1],mask=0xff00ff;
    const rb=(((A&mask)*p+(B&mask)*fx)*q+((C&mask)*p+(D&mask)*fx)*fy)>>>8;
    const ga=((((A>>>8)&mask)*p+((B>>>8)&mask)*fx)*q+(((C>>>8)&mask)*p+((D>>>8)&mask)*fx)*fy)>>>8;
    const ao=(rb&255)/184,sun=(ga&255)/255,sky=(rb>>>16)/255,warm=(ga>>>16)/255;
    if(wy<.144&&horizontal){
     strength*=ao*(1+sun*.34+warm*.20+sky*.23);
     amber+=sun*13+warm*9;cool+=(1-sun)*6+sky*7;
     if(m>=2&&m<=5){
      const grazing=Math.max(0,1+vy);
      specular+=(sky*18+warm*8+4)*grazing*grazing;
      const h=1.78/Math.max(.45,cam.y-wy);
      const px=(wx+(wx-cam.x)*h)*4-.5,py=(wz+(wz-cam.z)*h)*4-.5;
      if(px>0&&px<343&&py>0&&py<167){
       const probe=imageRGB(art,px,320+py),k=(.32+.68*grazing)*(m===2?.31:m===3?.65:1);
       const fire=(probe&255)*k,sky=((probe>>8)&255)*k;
       strength*=1-(probe>>16)*k*.00086;
       amber+=fire*.099-sky*.09;cool+=sky*.067-fire*.014;
       specular+=.146*fire+.247*sky;
      }
     }
    }else{
     const fade=1-Math.max(0,1-wy*1.05)*.19-Math.max(0,wy-2.63)*.145;
     strength*=fade*(.944+sky*.133+warm*.087+Math.min(0,ao-.65)*.15);
     amber+=warm*11;cool+=sky*9;
    }
    amber+=dusk*(6+(warm+sky)*19);cool-=dusk*5;
   }else if((wz<0&&wx<16.5||wx<0)&&wy<5.2){
    const house=wz>=7,reading=wz>=-4.125&&!house&&wx<0;
    const lightBand=Math.max(0,1-Math.abs(wx/5.5-Math.floor(wx/5.5)-.5)*2.6);
    if(horizontal&&wy<.144){
     const a=wx/2.75,b=wz/2.75,rib=Math.min(1,10*Math.abs(a-Math.round(a)),10*Math.abs(b-Math.round(b)));
     strength*=.799+rib*(house?.198:.125)+.063*lightBand;
     if(m===4||m===5)specular+=rib*(1+vy)*14;
    }else strength*=1.006-Math.max(0,1-wy)*.184+.045*lightBand;
    amber+=5+3*lightBand+(reading?6:0)+dusk*16;cool+=house?8:2;
   }else if(wz<0&&wy<4.4){
    // Same signed skylight, stepped roof and warm lantern as WebGL.
    const x=wx-28.875,h=wz+11,halo=Math.max(0,1-.038*x*x-.089*h*h);
    const edge=Math.max(0,Math.min(1,(12.375-Math.abs(x))*1.12,(wz+13.75)*1.12));
    const aisle=Math.max(0,Math.min(1,Math.abs(x)-8.92));
    if(wy<.144&&horizontal){
     const u=wx/2.75,v=wz/2.75,rib=Math.min(1,10*Math.abs(u-Math.round(u)),10*Math.abs(v-Math.round(v)));
     strength*=.762+.151*edge-.082*aisle+.11*rib+.062*halo;
     if(m===4||m===5){
      const a=u+(wx-cam.x)*.39,b=v+(wz-cam.z)*.39;
      const glass=Math.min(1,12*Math.abs(a-Math.round(a)),12*Math.abs(b-Math.round(b)));
      specular+=(1+vy)*(19*glass-8);
     }
     amber+=rib*7;
    }else strength*=1.009-Math.max(0,1-wy)*.183-Math.max(0,wy-3.1)*.081;
    amber+=halo*10+dusk*(16+9*halo);
    cool+=5+aisle*4-dusk*5;
   }
   const mul=((256+grain*Math.min(1,inv*10))*strength)|0;
   const r=Math.max(0,Math.min(255,((color&255)*mul>>8)+amber+specular));
   const g=Math.max(0,Math.min(255,(((color>>>8)&255)*mul>>8)+amber*.37+specular));
   const b0=Math.max(0,Math.min(255,(((color>>>16)&255)*mul>>8)+cool-amber*.48+specular));
   const shaded=0xff000000|((b0|0)<<16)|((g|0)<<8)|(r|0);
   pixels[i]=shaded;
   // Weld two texel samples only inside the same distant primitive.
   // Depth, silhouettes and text are still tested at native resolution.
   if(i+1<end&&m<=6&&inv<.37&&color===pixels[i+1]&&Math.abs(inv-depth[i+1])<.002){
    pixels[++i]=shaded;dx+=step;
   }
  }
 }
}

// Full perspective software renderer for browsers that do not expose WebGL.
function canvasRenderer(canvas){
 const g=canvas.getContext('2d',{alpha:false});if(!g)throw Error('3D描画を開始できません');
 const fixedMesh=fixed(),raw=fixedMesh.a.view(),transparent=fixedMesh.t.view(),scene=new Mesh(20480,768);
 const safeMax=35,worldExtent=Math.hypot(W-westLimit,H-northLimit)*T,levels=finishLevels();
 const irr=new Uint32Array(bakeVillaLight(raw,hides,villaProps).data.buffer),art=new Uint32Array(estateAtlas().buffer);
 let pixels=null,zbuf=null,rgb32=null,globalFrame=-10;
 // Opaque triangles are streamed through one scratch face. Only the
 // per-cell offsets, lighting and bounds need to survive between draws.
 const face={pts:[[0,0,0],[0,0,0],[0,0,0]]},glassPool=[],glass=[];
 function readFace(data,i,q){
   const ax=data[i],ay=data[i+1],az=data[i+2],bx=data[i+11],by=data[i+12],bz=data[i+13],cx=data[i+22],cy=data[i+23],cz=data[i+24];
   const ux=bx-ax,uy=by-ay,uz=bz-az,vx=cx-ax,vy=cy-ay,vz=cz-az;
   let gx=uy*vz-uz*vy,gy=uz*vx-ux*vz,gz=ux*vy-uy*vx;
   let nx=data[i+3]+data[i+14]+data[i+25],ny=data[i+4]+data[i+15]+data[i+26],nz=data[i+5]+data[i+16]+data[i+27];
   const l=Math.sqrt(nx*nx+ny*ny+nz*nz)||1;nx/=l;ny/=l;nz/=l;
   if(gx*nx+gy*ny+gz*nz<0){gx=-gx;gy=-gy;gz=-gz;}
   const a=q.pts[0],b=q.pts[1],c=q.pts[2];
   a[0]=ax;a[1]=ay;a[2]=az;b[0]=bx;b[1]=by;b[2]=bz;c[0]=cx;c[1]=cy;c[2]=cz;
   q.x=(ax+bx+cx)/3;q.y=(ay+by+cy)/3;q.z=(az+bz+cz)/3;
   q.nx=nx;q.ny=ny;q.nz=nz;q.gx=gx;q.gy=gy;q.gz=gz;
   q.r=(data[i+6]+data[i+17]+data[i+28])/3;q.gg=(data[i+7]+data[i+18]+data[i+29])/3;
   q.b=(data[i+8]+data[i+19]+data[i+30])/3;q.alpha=data[i+9];q.m=data[i+10];
   return q;
 }
 const depthSize=192, SV=sunMatrix(), shade=new Float32Array(depthSize*depthSize);shade.fill(2);
 function lightProjection([x,y,z]){
  return [(SV[0]*x+SV[4]*y+SV[8]*z+SV[12]+1)*depthSize/2,(SV[1]*x+SV[5]*y+SV[9]*z+SV[13]+1)*depthSize/2,(SV[2]*x+SV[6]*y+SV[10]*z+SV[14]+1)*.5];
 }
 for(let offset=0;offset<raw.length;offset+=33){
  const q=readFace(raw,offset,face);
  if(Math.hypot(q.gx,q.gy,q.gz)<.00001)continue;
  const [a,b,c]=q.pts.map(lightProjection),dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],area=dx*ey-dy*ex;
  if(Math.abs(area)<.052)continue;
  const left=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),right=Math.min(depthSize-1,Math.floor(Math.max(a[0],b[0],c[0])-.5));
  const top=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),bottom=Math.min(depthSize-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
  if(right<left||bottom<top)continue;
  const db=ey/area,dc=-dy/area,dd=-ex/area,de=dx/area,dzB=b[2]-a[2],dzC=c[2]-a[2];
  for(let y=top;y<=bottom;y++){
   let A=db*(left+.5-a[0])+dd*(y+.5-a[1]),B=dc*(left+.5-a[0])+de*(y+.5-a[1]),k=y*depthSize+left;
   for(let x=left;x<=right;x++,k++,A+=db,B+=dc){if(A<0||B<0||A+B>1)continue;const z=a[2]+A*dzB+B*dzC;if(z<shade[k])shade[k]=z;}
  }
 }
 function sunAt(q){
  const i=Math.floor((SV[0]*q.x+SV[4]*q.y+SV[8]*q.z+SV[12]+1)*depthSize/2);
  const j=Math.floor((SV[1]*q.x+SV[5]*q.y+SV[9]*q.z+SV[13]+1)*depthSize/2);
  const z=(SV[2]*q.x+SV[6]*q.y+SV[10]*q.z+SV[14]+1)*.5;
  if(i<1||i>=depthSize-1||j<1||j>=depthSize-1)return 1;
  const threshold=z-.0032,mid=j*depthSize+i;
  return .2*(+(shade[mid]>threshold)+ +(shade[mid-1]>threshold)+ +(shade[mid+1]>threshold)+ +(shade[mid-depthSize]>threshold)+ +(shade[mid+depthSize]>threshold));
 }
 const blocks=new Map(),bounds=new Float32Array(raw.length/33*8);
 for(let offset=0;offset<raw.length;offset+=33){
  const q=readFace(raw,offset,face),k=Math.floor(q.x/(T*3))+':'+Math.floor(q.z/(T*3));
  if(!blocks.has(k))blocks.set(k,{all:[],shell:[]});
  const block=blocks.get(k);block.all.push(offset);
  let r2=0;
  for(const v of q.pts)r2=Math.max(r2,(v[0]-q.x)**2+(v[1]-q.y)**2+(v[2]-q.z)**2);
  if(r2>=1.15)block.shell.push(offset);
  const j=offset/33*8;
  bounds[j]=q.x;bounds[j+1]=q.y;bounds[j+2]=q.z;
  bounds[j+3]=Math.sqrt(r2)+.0001;bounds[j+4]=sunAt(q);
  bounds[j+5]=q.gx;bounds[j+6]=q.gy;bounds[j+7]=q.gz;
 }
 function draw(s,props,t){
  const cw=canvas.clientWidth,ch=canvas.clientHeight;if(!cw||!ch)return;
  const scale=Math.min(1,740/cw,490/ch),width=Math.round(cw*scale),height=Math.round(ch*scale);
  if(!width||!height)return;
  if(!pixels||canvas.width!==width||canvas.height!==height){
   globalFrame=-10;canvas.width=width;canvas.height=height;pixels=g.createImageData(width,height);zbuf=new Float32Array(width*height);
   rgb32=new Uint32Array(pixels.data.buffer);
  }
  if(t-globalFrame<.033)return;globalFrame=t;
  rgb32.fill(0);zbuf.fill(0);
  function raster(a,b,c,color,alpha=1){
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],area=dx*ey-dy*ex;if(Math.abs(area)<.07)return;
   const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),x1=Math.min(width-1,Math.floor(Math.max(a[0],b[0],c[0])-.5));
   const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),y1=Math.min(height-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
   if(x1<x0||y1<y0)return;
   const iA=1/area,dBx=ey*iA,dBy=-ex*iA,dCx=-dy*iA,dCy=dx*iA;
   const dzB=b[2]-a[2],dzC=c[2]-a[2],dzX=dBx*dzB+dCx*dzC;
   const min=-.001,wide=x1-x0>15,ds=dBx+dCx;
   // Trim the empty portions of long spans before entering the pixel loop.
   const ib=1/dBx,ic=1/dCx,is=1/ds;
   for(let y=y0;y<=y1;y++){
    const x=x0+.5-a[0],v=y+.5-a[1];let bW=dBx*x+dBy*v,cW=dCx*x+dCy*v;
    let z=a[2]+bW*dzB+cW*dzC,lo=x0,hi=x1;
    if(wide&&alpha>=.995){
     // Solve the three barycentric inequalities at scanline level. Large
     // opaque spans only need a depth test and two writes per fragment.
     let start=0,stop=x1-x0;
     if(dBx>0)start=Math.max(start,(min-bW)*ib);else if(dBx<0)stop=Math.min(stop,(min-bW)*ib);else if(bW<min)continue;
     if(dCx>0)start=Math.max(start,(min-cW)*ic);else if(dCx<0)stop=Math.min(stop,(min-cW)*ic);else if(cW<min)continue;
     if(ds<0)start=Math.max(start,(1-min-bW-cW)*is);else if(ds>0)stop=Math.min(stop,(1-min-bW-cW)*is);else if(bW+cW>=1-min)continue;
     if(start>stop)continue;
     const skip=Math.ceil(start),first=y*width+x0,last=first+Math.floor(stop);z+=skip*dzX;
     for(let k=first+skip;k<=last;k++,z+=dzX)if(z>zbuf[k]){rgb32[k]=color;zbuf[k]=z;}
     continue;
    }
    let idx=y*width+lo;
    for(let col=lo;col<=hi;col++,bW+=dBx,cW+=dCx,z+=dzX,idx++){
     if(z>zbuf[idx]&&bW>=min&&cW>=min&&bW+cW<1-min){
      if(alpha>=.995){rgb32[idx]=color;zbuf[idx]=z;}
      else {
       const d=rgb32[idx],a1=1-alpha;
       const r=((color&255)*alpha+(d&255)*a1+.5)|0;
       const g=(((color>>>8)&255)*alpha+((d>>>8)&255)*a1+.5)|0;
       const b=(((color>>>16)&255)*alpha+((d>>>16)&255)*a1+.5)|0;
       rgb32[idx]=0xff000000|(b<<16)|(g<<8)|r;
      }
     }
    }
   }
  }
  const cam=cameraAt(s,t),home=inHouse(cam.x,cam.z,s),ox=cam.x,oy=cam.y,oz=cam.z,yaw=cam.yaw,pitch=cam.pitch;
  const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),cx=width/2,cz=height/2, lens=height/(2*Math.tan(.51)), near=.075;
  // A fixed scratch triangle for the common path. Reusing projection and
  // clipping storage offsets the per-pixel irradiance work on mobile CPUs.
  const pts=[[0,0,0],[0,0,0],[0,0,0]],cut=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
  const projected=[[0,0,0],[0,0,0],[0,0,0],[0,0,0]];
  function camera(v,out){
   const x=v[0]-ox,y=v[1]-oy,z=v[2]-oz,f=sy*x-cy*z;
   out[0]=cy*x+sy*z;out[1]=cp*y-sp*f;out[2]=sp*y+cp*f;
  }
  // Long sightlines need both the target and its cover, including the last
  // pulse when the loadout has already switched back to the near slot.
  const fullScene=!cam.title&&(s.weapon?.id==='hunter'||s.playerSwing?.id==='hunter');
  const limit=cam.title?52:fullScene?worldExtent:home?22:safeMax, bg=home?[170,176,176]:[145,185,198];
  const tanX=cx/lens,tanY=cz/lens,planeX=Math.hypot(1,tanX),planeY=Math.hypot(1,tanY);
  function quadPoly(q){
   const dx=q.x-ox,dy=q.y-oy,dz=q.z-oz;if(q.sun===undefined&&dx*dx+dz*dz>limit*limit&&q.y>-.1)return;
   if(q.alpha>=.99&&q.gx*dx+q.gy*dy+q.gz*dz>0.&&q.m!==12)return;
   camera(q.pts[0],pts[0]);camera(q.pts[1],pts[1]);camera(q.pts[2],pts[2]);
   let a=pts,count=3;
   if(pts[0][2]<near||pts[1][2]<near||pts[2][2]<near){
    count=0;
    for(let i=0;i<3;i++){
     const x=pts[i],y=pts[(i+1)%3];
     if(x[2]>=near){const v=cut[count++];v[0]=x[0];v[1]=x[1];v[2]=x[2];}
     if((x[2]>=near)===(y[2]>=near))continue;
     const h=(near-x[2])/(y[2]-x[2]),v=cut[count++];
     v[0]=x[0]+(y[0]-x[0])*h;v[1]=x[1]+(y[1]-x[1])*h;v[2]=near;
    }
    if(count<3)return;
    a=cut;
   }
   let xmin=1e7,xmax=-1e7,ymin=1e7,ymax=-1e7;
   const poly=projected;
   for(let i=0;i<count;i++){
    const v=a[i],q=poly[i],aa=cx+lens*v[0]/v[2],bb=cz-lens*v[1]/v[2];
    xmin=Math.min(aa,xmin);xmax=Math.max(aa,xmax);ymin=Math.min(bb,ymin);ymax=Math.max(bb,ymax);
    q[0]=aa;q[1]=bb;q[2]=1/v[2];
   }
   if(xmax<0||xmin>width||ymax<0||ymin>height||xmax-xmin<.2||ymax-ymin<.2)return;
   const kind=q.m===1&&q.y<.069&&q.x>51.06&&q.x<57.17&&q.z>10.24&&q.z<33.73?7:q.m===5?(q.ny>.9&&q.y<.008?4:5):q.m===2||q.m===3?q.m:q.m===7?6:q.m===6?8:q.m>=9&&q.m<=14?q.m:
    q.m===15?15:q.m===0&&q.r>.72&&q.gg>.66&&q.b>.54?1:0;
   const finish=kind&&q.alpha>=.995?kind+(Math.abs(q.ny)>.7?0:Math.abs(q.nx)>.6?32:64):255;
   // Co-planar faces share their illumination. A centroid-based spotlight
   // would otherwise leave a diagonal through a single marble slab.
   const dist=Math.sqrt(dx*dx+dy*dy+dz*dz), f=(dx*sy*cp+dy*sp-dz*cy*cp)/Math.max(.01,dist);
   const d=kind?Math.abs(q.nx*dx+q.ny*dy+q.nz*dz):dist;
   const light=kind?.12/(1+d*d*.025):Math.max(0,Math.min(1,(f-.60)/.38))*.49/(1+d*d*.023);
   const direct=Math.max(0,SUN[0]*q.nx+SUN[1]*q.ny+SUN[2]*q.nz),vis=q.sun??sunAt(q);
   const flat=kind&&q.ny>.8&&q.y<.144;
   const lam=flat?.31:direct*(.19+.81*vis);
   const bias=q.m===1?.36:q.m===4?.21:q.m===6?.12:.04,haze=1-Math.exp(-d*(home?.010:.0135));
   const rim=q.m===8?.58*(1-Math.max(0,Math.min(1,(Math.abs((q.nx*dx+q.ny*dy+q.nz*dz)/Math.max(d,.001))-.07)/.27))):0;
   const metal=q.m===6?(.02+.18*Math.pow(Math.abs(q.ny*.82+.27*q.nx+.49*q.nz),6)):0;
   const value=255*(q.m===8?.794+.17*lam:.753+lam*.341+light*.24+bias*.54+metal)*(1-rim)*(1-haze),edge=rim*(1-haze);
   const r=Math.round(Math.min(255,q.r*value*(q.m===4?.82:1+lam*.025)+edge*64+bg[0]*haze));
   const gr=Math.round(Math.min(255,q.gg*value*(q.m===4?.954:1)+edge*29+bg[1]*haze));
   const b=Math.round(Math.min(255,q.b*value*(q.m===4?1.07:1.02-lam*.084)+edge*13+bg[2]*haze));
   const col=(finish<<24)|(b<<16)|(gr<<8)|r;
   for(let i=1;i<count-1;i++)raster(poly[0],poly[i],poly[i+1],col,q.alpha);
  }
  const bx=Math.floor(ox/(T*3)),bz=Math.floor(oz/(T*3)),neigh=cam.title?6:home?3:4;
  // Keep distant architectural shells but skip their finials and props.
  // Otherwise a large floor or room wall can vanish with its centroid.
  for(let x=Math.floor(westLimit/3);x<=Math.floor(W/3);x++)for(let z=Math.floor(northLimit/3);z<=Math.floor(H/3);z++){
   const block=blocks.get(x+':'+z);if(!block)continue;
   const arr=fullScene||(Math.abs(x-bx)<=neigh&&Math.abs(z-bz)<=neigh)?block.all:block.shell;
   for(const offset of arr){
    if(s.demolitionRevision&&fixedMesh.opaque.tags[offset/33]&&destroyed(s,demolitionById(fixedMesh.opaque.tags[offset/33])))continue;
    const j=offset/33*8,dx=bounds[j]-ox,dy=bounds[j+1]-oy,dz=bounds[j+2]-oz;
    if(bounds[j+5]*dx+bounds[j+6]*dy+bounds[j+7]*dz>0&&raw[offset+10]!==finish.leaf)continue;
    const f=sy*dx-cy*dz,d=cp*f+sp*dy,r=bounds[j+3];
    if(r<1.08&&dx*dx+dz*dz>limit*limit)continue;
    if(d+r<near||Math.abs(cy*dx+sy*dz)>d*tanX+r*planeX||Math.abs(cp*dy-sp*f)>d*tanY+r*planeY)continue;
    face.sun=bounds[j+4];quadPoly(readFace(raw,offset,face));
   }
  }
  face.sun=undefined;
  dynamic(s,props,t,scene,cam,width/height);
  for(let i=0;i<scene.a.length;i+=33)quadPoly(readFace(scene.a.data,i,face));
  finishPixels(rgb32,zbuf,levels,width,height,cam,lens,irr,art,s.reduceMotion?0:t,goldenHour(s));
  let count=0;
  function collect(data,length,tags){
   for(let i=0;i<length;i+=33){
    if(tags&&s.demolitionRevision&&tags[i/33]&&destroyed(s,demolitionById(tags[i/33])))continue;
    const q=glassPool[count]??={pts:[[0,0,0],[0,0,0],[0,0,0]]};
    readFace(data,i,q);
    q.distance=(q.x-ox)**2+(q.z-oz)**2;
    glass[count++]=q;
   }
  }
  collect(transparent,transparent.length,fixedMesh.glass.tags);collect(scene.t.data,scene.t.length);
  glass.length=count;
  glass.sort((a,b)=>b.distance-a.distance);
  for(const q of glass)quadPoly(q);
  g.putImageData(pixels,0,0);
 }
 return {draw};
}
