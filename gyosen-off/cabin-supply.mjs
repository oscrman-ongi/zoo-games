// Locations match the equipment shelf, navigation chart bench and port icebox.
export const supplies=Object.freeze({
 flare:Object.freeze({id:'flare',name:'信号弾',x:-.64,y:.90,z:4.39}),
 fuel:Object.freeze({id:'fuel',name:'燃料缶',x:.64,y:.86,z:4.47}),
 tv:Object.freeze({id:'tv',name:'壊れた小型テレビ',x:-.13,y:.844,z:4.92}),
 camera:Object.freeze({id:'camera',name:'カメラ',x:1.64,y:.49,z:.71}),
});
export function cabinWallAt(x,z,r=0){
 const ax=Math.abs(x);
 if(z<2.97-r||z>5.29+r||ax>1.16+r)return false;
 return ax>1.04-r||z>5.13-r||(z<3.11+r&&ax>.51-r);
}
export function clearWheelhouseLine(x,z,X,Z){
 for(let j=1,n=Math.max(8,Math.ceil(Math.hypot(X-x,Z-z)/.075));j<=n;j++){
  const t=j/n;
  if(cabinWallAt(x+(X-x)*t,z+(Z-z)*t))return false;
 }
 return true;
}
export function approachableSupply(px,pz,id){
 const o=supplies[id];
 if(!o||Math.hypot(px-o.x,pz-o.z)>(id==='tv'?1.53:1.36))return false;
 if(id!=='camera'&&(pz<3.12||pz>5.13||Math.abs(px)>.98))return false;
 return clearWheelhouseLine(px,pz,o.x,o.z);
}
