import {cabinWallAt,clearWheelhouseLine} from './cabin-supply.mjs';
import {castArcHeight} from './cast-motion.mjs';
// Vessel dimensions are shared by the drawn deck and casting collision.
export const DECK_SECTIONS=[[-7.95,.1],[-7.35,1.87],[-6.5,2.54],[-4.9,2.86],[-3.4,2.9],[-1.7,2.9],[0,2.9],[1.7,2.9],[3.4,2.9],[5.1,2.9],[6.85,2.84],[7.16,2.57]];
export function deckWidth(z){
 let i=1;
 while(i<DECK_SECTIONS.length-1&&DECK_SECTIONS[i][0]<z)i++;
 const [a,x]=DECK_SECTIONS[i-1],[b,y]=DECK_SECTIONS[i];
 return x+(y-x)*(z-a)/(b-a);
}
const SEA=-.82,ROOF=2.593;
function solidAt(x,y,z){
 if(cabinWallAt(x,z) && y<=2.47)return 'cabin';
 if(Math.abs(x)<=1.45 && z>=2.61 && z<=5.65 && y>=2.38 && y<=ROOF)return 'cabin';
 if(z>=DECK_SECTIONS[0][0]&&z<=DECK_SECTIONS.at(-1)[0]&&Math.abs(x)<=Math.max(0,deckWidth(z))&&y<=0)return 'deck';
 return '';
}
export function castLanding(x,z,yaw,pitch){
 // Camera pitch determines distance; an overhead animation is decorative,
 // not a guarantee that the float will land outside the boat.
 const drop=Math.max(0,-Math.tan(pitch));
 const reach=Math.min(26,2.42/Math.max(.075,drop));
 const dx=-Math.sin(yaw)*reach,dz=-Math.cos(yaw)*reach;
 const position=t=>({x:x+dx*t,y:2.02+(SEA-2.02)*t+castArcHeight(reach)*4*t*(1-t),z:z+dz*t});
 let last=0;
 for(let i=1;i<=80;i++){
  const t=i/80,p=position(t),hit=solidAt(p.x,p.y,p.z);
  if(hit){
   let a=last,b=t;
   for(let j=0;j<8;j++){const m=(a+b)*.5,k=position(m);if(solidAt(k.x,k.y,k.z))b=m;else a=m;}
   const k=position(a);if(hit==='deck')k.y=.035;
   return {...k,reach:reach*a,wet:false,surface:hit};
  }
  last=t;
 }
 return {x:x+dx,y:SEA,z:z+dz,reach,wet:true,surface:'water'};
}
export function cameraThrow(x,z,yaw,pitch){
 // Use the same physical obstructions as casting, but a shorter lob.
 return castLanding(x,z,yaw,Math.min(pitch,-Math.atan(2.42/11.6)));
}
export function nearestPunch(x,z,yaw,candidates){
 const fx=-Math.sin(yaw),fz=-Math.cos(yaw);let nearest=null,k=Infinity;
 for(const c of candidates){
  const dx=c.x-x,dz=c.z-z,d=Math.hypot(dx,dz),f=dx*fx+dz*fz;
  if(d>2.18||f<Math.max(.035,d*.56))continue;
  if(!clearWheelhouseLine(x,z,c.x,c.z))continue;
  const cost=d+(1-f/Math.max(d,.01))*.68;
  if(cost<k){nearest=c.id;k=cost;}
 }
 return nearest;
}
