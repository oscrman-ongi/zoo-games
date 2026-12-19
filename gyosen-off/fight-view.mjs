const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const ease=n=>(n=clamp(n),n*n*(3-2*n));
const lerp=(a,b,k)=>a+(b-a)*k;

// Ramming takes over at the actual current fish position, not a scripted spawn
// point. The tail of the take leaves the fish along the hull to hand off smoothly.
export function ramPath(start,contact,q){
 const p=clamp(q),n=ease(p/.70),r=ease((p-.70)/.30);
 const dz=contact.z-start.z, side=Math.sign(contact.x||1), skim=dz<-.12?-1:1;
 return {
  x:lerp(start.x,contact.x,n)+r*side*.48,
  y:lerp(start.y,contact.y,n)+.16*Math.sin(Math.PI*n)-.04*r,
  z:lerp(start.z,contact.z,n)+skim*r*1.38
 };
}

// Keep actors outside the first-person camera-to-catch lane, not just behind
// a fixed port-side coordinate (the scene can be viewed from either rail).
export function clearOfCatch(cx,cz,tx,tz,ax,az){
 const dx=tx-cx,dz=tz-cz,xx=ax-cx,zz=az-cz,l=dx*dx+dz*dz;
 if(l<.01)return Math.hypot(xx,zz)>.92;
 const u=(xx*dx+zz*dz)/l;
 if(u<-.12||u>1.22)return true;
 return Math.hypot(xx-clamp(u)*dx,zz-clamp(u)*dz)>.86;
}
export function netHelperSeat(cx,cz,tx,tz,side){
 const dx=tx-cx,dz=tz-cz,d=Math.max(.01,Math.hypot(dx,dz));
 const fx=dx/d,fz=dz/d,rx=-fz,rz=fx;
 const valid=(x,z)=>({x:clamp(x,-2.30,2.3),z:clamp(z,-5.85,5.80)});
 const order=side<0?[-1,1]:[1,-1];
 const usable=(p)=>!(Math.abs(p.x)<1.28&&p.z>2.61&&p.z<5.65)&&clearOfCatch(cx,cz,tx,tz,p.x,p.z);
 for(const s of order){
  const p=valid(cx-fx*.73+rx*1.67*s,cz-fz*.73+rz*1.67*s);
  if(usable(p))return p;
 }
 return valid(cx-fx*1.32,cz-fz*1.32);
}
