// Short mesh-only destruction beat; used by both renderers.
const wood=[0x70472c,0x9c6239,0xb78047,0x5f3c28,0xd6a468];
const rand=i=>Math.sin(i*93.21+77.34)*.5+.5;
export function impactCamera(shot,door){
 if(!door)return shot;
 const strike=door.strikeAt??.13,glass=door.material==='glass';
 const blend=Math.min(1,door.age/strike);
 const d=door.faceYaw-door.yaw0;
 const yaw=door.yaw0+Math.atan2(Math.sin(d),Math.cos(d))*blend;
 const q=Math.max(0,door.age-strike),kick=door.cracked?Math.max(0,1-q/(glass?.20:.26)):0;
 return {...shot,x:shot.x+Math.sin(q*78)*.038*kick,y:shot.y+Math.cos(q*97)*.036*kick,z:shot.z-(glass?Math.min(.12,q*.46)*(door.inward===false?-1:1):0),
  yaw:yaw+Math.sin(q*79)*.024*kick,pitch:door.pitch0*(1-blend)-.10*blend+Math.cos(q*59)*.044*kick};
}

export function drawDoorImpact(m,door,x,z){
 if(!door?.cracked)return;
 const t=Math.max(0,door.age-.13);
 // The slab splits inward into two wooden panels as smaller chips fly out.
 for(const k of [-1,1]){
  for(let row=0;row<3;row++){
   const c=x+k*(.46+t*(.90+row*.30)),cz=z-t*(2.6+row*.66);
   const base=.23+row*.74+t*(1.65-row*.52)-t*t*(3.5+row);
   const theta=k*(t*(2+row*.85)),s=Math.sin(theta),v=Math.cos(theta);
   for(let i=0;i<4;i++){
    const gap=(i-1.5)*.196,cy=base+.37+Math.sin(i+row)*.07;
    m.rod([c+gap*v-s*.34,Math.max(.06,cy-v*.34),cz+gap*s],
          [c+gap*v+s*.34,Math.max(.08,cy+v*.34),cz+gap*s+t*.38],.095,wood[(row+i)%wood.length],3);
   }
  }
 }
 for(let i=0;i<34;i++){
  const a=rand(i)*Math.PI*2,k=rand(i+45),speed=.9+k*3;
  const sx=x+(rand(i+80)-.5)*1.91+Math.cos(a)*t*speed;
  const sy=Math.max(.047,.29+2.20*k+(1.2+rand(i+159))*t-6*t*t);
  const sz=z+Math.sin(a)*t*speed;
  m.diamond(sx,sy,sz,.051+k*.054,.044+k*.084,wood[i%wood.length],a+t*9,0);
 }
 for(let i=0;i<14;i++){
  const a=i*2.4,r=t*(1.45+rand(i+120));
  m.diamond(x+Math.cos(a)*r,.36+rand(i+33)*1.72+t*.49,z+Math.sin(a)*r,
   .12+t*.42,.14+t*.33,[.81,.68,.52,Math.max(0,.28*(1-t/.5))],a,0);
 }
}

// Glass fragments are thin spinning triangles instead of wood-colored cubes.
export function drawWindowImpact(m,entry,x,z){
 const strike=entry.strikeAt??.19;
 if(!entry.cracked){
  if(entry.age<.074)return;
  const grow=Math.min(1,(entry.age-.074)/.10),cy=1.48;
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5+.1,k=rand(i+7),r=(.40+k*.65)*grow;
   const end=[x+Math.cos(a)*r,cy+Math.sin(a)*r,z+.006];
   const mid=[x+Math.cos(a+.13)*r*.48,cy+Math.sin(a+.13)*r*.48,z+.012];
   m.rod([x,cy,z+.012],mid,.012,0xd9f8ff,4);
   m.rod(mid,end,.009,0x9ecddd,4);
   if(grow>.39)m.rod(mid,[mid[0]+Math.cos(a-.48)*r*.34,mid[1]+Math.sin(a-.48)*r*.34,z+.012],.008,0xe4fcff,4);
  }
  return;
 }
 const t=entry.age-strike;
 for(let i=0;i<35;i++){
  const a=rand(i+59)*Math.PI*2,k=rand(i+27),b=a+t*(6+k*10);
  const dx=(rand(i+13)-.5)*1.85+Math.cos(a)*t*(.7+k*2.4);
  const y=Math.max(.052,.53+rand(i+3)*2.07+(.4+k)*t-6.2*t*t);
  const dz=(rand(i+38)>.24?-1:1)*t*(.67+k*3.6);
  const edge=.055+k*.155,r=rand(i+24)*.9+.1;
  const cp=Math.cos(b),sp=Math.sin(b);
  const c=[x+dx,y,z+dz],u=[cp*edge,sp*edge,edge*r],v=[-sp*edge*.68,cp*edge*.82,-edge*(1-r)];
  const rgb=i%5===0?[.93,.995,1,.92]:[.58+k*.26,.83+k*.12,.91+k*.08,.56+k*.29];
  m.tri(c,c.map((q,j)=>q+u[j]),c.map((q,j)=>q+v[j]),[0,.24,.97],rgb,4);
  if(i%4===0)m.rod(c,c.map((q,j)=>q+u[j]),.011,0xdef4f3,4);
 }
}
