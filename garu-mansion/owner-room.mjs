// The door, solid barrier and interior use one set of coordinates, not a
// hidden trigger that can be reached from the garden or the floor above.
import {northLimit,courtNorth} from './villa-plan.mjs';
const T=2.75,C=10.5*T,N=northLimit*T,S=courtNorth*T;
export const roomDoor=Object.freeze({x:C,z:S,y:1.38});
export const lockPanel=Object.freeze({x:C,z:N+.10,y:1.44});
export const roomFittings=[-1,1].map(k=>({x:C+k*3.56,z:N+4.125,collisionWidth:1.13,collisionDepth:3.4}));
export const roomDoorOpen=s=>s.roomKey&&s.roomOpen;
export const doorBlocks=(s,x,z,r)=>!roomDoorOpen(s)&&z-r<S&&Math.abs(x-C)<1.5*T+r;
export const roomInstruction=s=>!s.roomKey?'ガルおじを気絶させて私室の鍵を奪おう':
 !s.roomOpen?'北の奥庭の先で私室の扉を開けよう':'私室の奥の端末で封鎖を解除しよう';

// A private trophy room, not a generic second bedroom. The old champion
// keeps his match medals, a laurel portrait and the control panel here.
const walnut=0x724233,oak=0xa56346,gold=0xdfb467,ink=0x172931,
 light=0xffe3a8,cream=0xfff1cd,velvet=0x763342,down=[0,-1,0];
function wall(f,a,b){
 f.face(a,0,b,3.35,0,walnut,3);
 f.face(a,.27,b,3.09,.009,oak,3);
 f.face(a,1.07,b,2.96,.016,ink,6);
 for(const v of [.21,1.015,3.055])f.face(a,v,b,v+.038,.034,gold,6);
 f.face(a,3.16,b,3.204,.027,light,1);
}
function champion(f,u){
 f.panel(u,2.036,.035,2.19,1.73,gold,6);
 f.panel(u,2.036,.044,2.12,1.665,velvet,7);
 f.ellipse(u,2.02,.63,.63,.052,gold,6);
 f.ellipse(u,2.02,.57,.57,.061,ink,6);
 // Opposing ears, narrowed eyes and a brass championship plaque.
 for(const k of [-1,1]){
  f.wedge([u+k*.081,2.29],[u+k*.596,2.712],[u+k*.303,2.115],.078,0xc97b3c,6);
  for(let j=0;j<6;j++){
   const a=.65+j*.312,x=u+k*Math.sin(a)*.787,y=2.14+Math.cos(a)*.76;
   f.wedge([x,y-.085],[x+k*.167,y+.095],[x+k*.062,y-.101],.074,gold,6);
  }
 }
 f.ellipse(u,2.015,.414,.352,.085,0xe28e3f,6);
 for(const k of [-1,1])f.wedge([u+k*.067,2.053],[u+k*.319,2.128],[u+k*.174,1.952],.097,ink,6);
 f.wedge([u-.081,1.935],[u+.081,1.935],[u,1.844],.097,ink,6);
 f.panel(u,1.383,.079,.71,.152,gold,6);
 f.panel(u,1.386,.088,.465,.036,ink,6);
}
export function addPrivateRoom(g){
 const {slab,rect,plane,annulus,b}=g,Z=N+1.5*T,L=C-1.5*T,R=C+1.5*T;
 const back=plane('z',N,1),south=plane('z',S-T,-1);
 wall(back,L,R);
 back.panel(C,1.608,.042,1.796,3.218,ink,6);
 for(const [a,l,r] of [[N,L,R],[S-T,C-T/2,C+T/2]]){
  const z=a===N?S-T:S;
  slab(l,r,a,z,0,oak,3);
  slab(l,r,a,z,3.35,cream,5,down);
  for(const x of [l,r])wall(plane('x',x,x===l?1:-1),a,z);
 }
 // The passage is as wide as its collision cell; the lintel never drops
 // into the camera, even while looking back from inside.
 plane('z',S,-1).panel(C,3.12,0,T,.46,walnut,3);
 rect(C,3.34,S-T/2,1.3,.102,light,1,down);
 for(const [a,z] of [[L,C-T/2],[C+T/2,R]]){
  wall(south,a,z);champion(south,(a+z)/2);
 }
 for(const k of [-1,1]){
  const x=C+k*2.48;
  back.panel(C+k*.88,1.571,.055,.047,3.135,gold,6);
  back.panel(C+k*.779,1.606,.056,.052,2.046,light,1);
  for(let i=-1;i<=1;i++){
   const u=x+i*.799;
   for(const j of [-1,1])back.wedge([u,1.913],[u+j*.328,2.748],[u+j*.115,2.748],.049,i?velvet:0x4fa3ae,7);
   back.ellipse(u,1.908,.239,.239,.065,gold,6,12);
   back.ellipse(u,1.908,.176,.176,.074,0xca8544,6,12);
   back.panel(u,1.426,.056,.396,.084,gold,6);
  }
  const cabinet=roomFittings[k<0?0:1],x0=cabinet.x,side=plane('x',x0-k*.553,-k);
  b(x0,.446,Z,1.101,.846,3.375,walnut,3);
  b(x0,.905,Z,1.13,.081,3.4,cream,5);
  for(let j=-1;j<=1;j++){
   const z=Z+j*1.066;
   side.panel(z,.442,.008,1.019,.708,oak,3);
   side.panel(z,.626,.02,.417,.053,gold,6);
  }
  champion(plane('x',k<0?L:R,-k),Z);
 }
 rect(C,.009,Z,4.98,6.1,gold,6);
 rect(C,.016,Z,4.89,6.01,velvet,7);
 for(const y of [.025,3.324]){
  const floor=y<1,n=floor?[0,1,0]:down;
  annulus(C,y,Z,1.956,.054,gold,6,24,n);
  annulus(C,y,Z,1.743,.093,floor?gold:light,floor?6:1,24,n);
 }
}
