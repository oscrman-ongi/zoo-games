import {useDirectPress} from './game-touch.mjs';
import {closetAxes} from './closet-view.mjs';
import {stairBounds,galleryY} from './balcony.mjs';

// Same vertical field of view as the CPU and WebGL renderer.
const FOV_TAN=Math.tan(.51);
export function beginGesture(id,x,y,t){return {id,x,y,sx:x,sy:y,t,drag:false};}
export function moveGesture(g,x,y){
 if(!g.drag&&Math.hypot(x-g.sx,y-g.sy)<9)return null;
 const dx=x-g.x,dy=y-g.y;g.x=x;g.y=y;g.drag=true;
 return {dx,dy};
}
export function isTap(g,x,y,t){return !g.drag&&t-g.t<420&&Math.hypot(x-g.sx,y-g.sy)<9;}

export function tapRay(cam,width,height,x,y){
 const u=(x-width/2)*2*FOV_TAN/height,v=(height/2-y)*2*FOV_TAN/height;
 const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 return [s*(cp-v*sp)+c*u,sp+v*cp,-c*(cp-v*sp)+s*u];
}
export function targetBounds(a,upper,T){
 const {x,z}=a.o;
 // Axis-aligned bounds around the visible interactable, not its navigation cell.
 function box(y0,y1,hx,hz,cx=x,cz=z){return [[cx-hx,y0,cz-hz],[cx+hx,y1,cz+hz]];}
 switch(a.id){
  case 'route': {
   if(!a.inward){
    const mark=box(-.03,.42,.64,.55);
    if(a.i===0||a.i===1)return [mark,box(a.i===0?.38:.02,2.95,1.08,.19,x,11*T-.06)];
    if(a.i===3)return [box(.008,.17,.84,.78,x-.45,z),mark];
    return [mark];
   }
   if(a.i===3)return [box(.02,1.52,.24,1.08,3*T-.17,z),box(-.03,.26,.40,.64)];
   const y0=a.i===0?.41:.04,y1=a.i===2?1.3:2.94;
   return [box(y0,y1,a.i===2?.81:1.10,.26,x,12*T+.13),box(-.03,.27,.61,.50)];
  }
  case 'key':return [box(.29,.86,.34,.34)];
  case 'roomKey':{
   const y=upper?galleryY:0;
   // The floating key and the KO pose are one tap, even over a stair.
   return [box(y+.88,y+1.85,.55,.55),box(y+.05,y+.96,.98,.92)];
  }
  case 'visitor':return [box(.07,a.i==='ondas'?1.94:1.8,.39,.38)];
  case 'roomDoor':return [box(.015,2.90,1.30,.14)];
  case 'lure':{
   const {floor,y,plate,kind}=a.o;
   return plate?[box(floor,floor+.11,.47,.40)]:
    [box(y-.19,y+(kind==='chime'?.50:kind==='speaker'?.58:.38),.36,.32),
     box(y-.68,y-.19,.22,.23)];
  }
  case 'unlock':return [box(.84,2.08,.61,.13,x,z+.08),box(2.17,2.75,.21,.18,x,z+.12)];
  case 'loot':{
   // The rotating object is forward of its map point. The gold coin lid
   // sweeps a 0.342 m radius; the velvet pad and gilded rim sit further out.
   const y=a.o.upper?galleryY:0;
   const bounds=[box(y+1.13,y+1.87,.38,.38,x,z+.155),box(y+.978,y+1.192,.50,.41,x,z+.29)];
   // Tapping the new glint (or the glass seal) is just as deliberate as
   // tapping the gem. Don't widen all the way to the neighbouring exhibit.
   if(a.display==='sealed')bounds.push(box(y+1.15,y+1.97,.45,.38,x,z+.228));
   if(a.display==='open'||a.display==='pair')bounds.push(box(y+1.82,y+2.27,.20,.20,x,z+.228));
   if(a.display&&a.display!=='normal')bounds.push(box(y+.74,y+1.12,.46,.37,x,z+.29));
   return bounds;
  }
  case 'cache':{
   const o=a.o,side=o.axis==='x';
   return [box(o.cacheY-.27,o.cacheY+.46,side?.25:.45,side?.45:.25,x+(side?-.052*o.normal:0),z+(side?0:-.052*o.normal))];
  }
  case 'pickup':{
   const side=a.o.axis==='x',wide=(y,h,w,d)=>box(y,h,side?d:w,side?w:d);
   if(a.dropped)return [wide(.10,.92,.93,.36)];
   if(a.o.mount==='armor')return [wide(.23,2.37,.58,.55)];
   if(a.o.mount==='plaque')return [wide(.94,2.13,1.01,.27)];
   return [box(.685,1.68,.51,.51)];
  }
  case 'hide':{
   const c=closetAxes(a.o),side=c.sideways;
   return [box(0,2.34,side?.46:.75,side?.75:.46,c.x+c.fx*.24,c.z+c.fz*.24)];
  }
  case 'stairs':return stairBounds(a.i,upper);
  case 'staff':{
   const y=upper?galleryY:0;
   return [box(y+1.28,y+1.86,.28,.28),box(y+.48,y+1.28,.37,.37),box(y+.05,y+.48,.25,.25)];
  }
  case 'stun':return [box(.08+(upper?galleryY:0),2.60+(upper?galleryY:0),.67,.67)];
  default:return [];
 }
}
function intersect(origin,ray,[low,high]){
 let enter=.075,exit=Infinity;
 for(let i=0;i<3;i++){
  if(Math.abs(ray[i])<1e-9){if(origin[i]<low[i]||origin[i]>high[i])return Infinity;continue;}
  const a=(low[i]-origin[i])/ray[i],b=(high[i]-origin[i])/ray[i];
  enter=Math.max(enter,Math.min(a,b));exit=Math.min(exit,Math.max(a,b));
  if(enter>exit)return Infinity;
 }
 return enter;
}
// Project the box edges, not a halo around the navigation coordinate.
// This finds the nearest part of a rotated silhouette in CSS pixels, including
// diagonal misses. Offscreen-only and near-plane-crossing boxes get no snap.
function edgeMiss(cam,width,height,x,y,[lo,hi]){
 const c=Math.cos(cam.yaw),s=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 const lens=height/(2*FOV_TAN),corners=[];
 let best=Infinity;
 for(let i=0;i<8;i++){
  const dx=(i&1?hi:lo)[0]-cam.x,dy=(i&2?hi:lo)[1]-cam.y,dz=(i&4?hi:lo)[2]-cam.z;
  const f=s*dx-c*dz,depth=cp*f+sp*dy;
  if(depth<=.075)return Infinity;
  const u=width/2+lens*(c*dx+s*dz)/depth,v=height/2-lens*(cp*dy-sp*f)/depth;
  corners.push([u,v]);
  for(let bit=1;bit<=4;bit*=2)if(i&bit){
   const [a,b]=corners[i-bit],du=a-u,dv=b-v;
   const t=Math.min(1,Math.max(0,((x-u)*du+(y-v)*dv)/(du*du+dv*dv||1)));
   const px=u+du*t,py=v+dv*t;
   if(px>=0&&px<width&&py>=0&&py<height)best=Math.min(best,Math.hypot(x-px,y-py));
  }
 }
 return best;
}
const collectible=new Set(['loot','cache','pickup','key','roomKey']);
export function selectTap(candidates,cam,width,height,x,y,upper,T){
 if(!(width>0&&height>0&&x>=0&&y>=0&&x<width&&y<height))return null;
 if(candidates[0]?.id==='leave-hide')return null;
 const origin=[cam.x,cam.y,cam.z],ray=tapRay(cam,width,height,x,y);
 const margin=Math.min(26,Math.max(17,Math.min(width,height)*.058));
 let pick=null,depth=Infinity,other=null,distance=Infinity,snap=null,miss=Infinity;
 for(const a of candidates){
  const item=collectible.has(a.id);
  for(const b of targetBounds(a,upper,T)){
   const d=intersect(origin,ray,b);
   if(d<Infinity){
    if(item){
     if(d<=.075){
      // Standing inside a broad interaction box must not turn the entire
      // screen into an action button. Keep only taps toward the object.
      const v=origin.map((o,i)=>(b[0][i]+b[1][i])*.5-o);
      const dot=v[0]*ray[0]+v[1]*ray[1]+v[2]*ray[2];
      if(dot<=.76*Math.hypot(...v)*Math.hypot(...ray))continue;
     }
     if(d<depth){pick=a;depth=d;}
    }else if(d<distance){other=a;distance=d;}
   }else if(!pick){
    const gap=edgeMiss(cam,width,height,x,y,b);
    if(gap<miss&&gap<=(item?margin:12)){snap=a;miss=gap;}
   }
  }
 }
 // Broad stair/portal and storage volumes can cover the actual artwork.
 // Only consider a nearby miss when no direct target was under the finger.
 return pick||other||snap;
}

// Only the primary touch is guaranteed to synthesize a click. The joystick can
// already own it, so the action buttons must react to a second pointer directly.
export function bindActionPress(button, activate){
 useDirectPress(button);
 button.addEventListener('pointerdown',e=>{
  if(e.button!==0||button.disabled)return;
  e.preventDefault();
  activate();
 },{passive:false});
 // Keyboard and assistive-technology clicks have no preceding pointerdown.
 button.addEventListener('click',e=>{if(e.detail===0&&!e.pointerType&&!button.disabled)activate();});
}
