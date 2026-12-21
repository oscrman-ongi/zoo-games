// The pedestal and the animated 3D hand share an authored local model.
// Local y=0 is the wrist and y=1 is the contact tip. Cache two LODs per
// silhouette; neither posing nor swapping inserts new entries in the cache.
const cache=new Map();
const brass=0xe6ad52,bronze=0x79502a,gilt=0xffe29a,ink=0x16283d,steel=0x8ca7bf;
const silver=0xc4dfeb,white=0xf4ffff,ice=0x59f6fd,blue=0x0783c4,ruby=0xdc5544;
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
function geometry(id,near){
 const vertices=[],faces=[],points=new Map();
 function put(p){
  const key=p.join(',');
  if(!points.has(key)){points.set(key,vertices.length);vertices.push(p);}
  return points.get(key);
 }
 function tri(a,b,c,col,mode=6){
  const n=cross(sub(b,a),sub(c,a));
  if(Math.hypot(...n)>.0000001)faces.push([put(a),put(b),put(c),unit(n),col,mode]);
 }
 function quad(a,b,c,d,col,mode){tri(a,b,c,col,mode);tri(a,c,d,col,mode);}
 // Stacked ferrules, wrap, pommel and guards. Large angular changes in
 // radius bevel each lip without an extra set of co-planar faces.
 function rings(rows,facets=near?6:4){
  const rr=rows.map(([y,r])=>Array.from({length:facets},(_,j)=>{
   const a=Math.PI*2*j/facets;return [r*Math.cos(a),y,r*Math.sin(a)];
  }));
  for(let i=1;i<rr.length;i++)for(let j=0;j<facets;j++){
   const k=(j+1)%facets,p=rr[i-1],q=rr[i],c=rows[i][2];
   quad(p[j],q[j],q[k],p[k],Array.isArray(c)?c[j%c.length]:c,rows[i][3]);
  }
 }
 const lit=id==='saber',long=id==='longsword',silk=long?[0x69303d,ruby,0x813b38]:[0x20394c,0x345477,ink];
 rings([[-.145,0],[-.116,.046,lit?steel:brass],[-.082,.041,lit?ink:bronze],
   [.122,.040,lit?[ink,0x3a5a6c,ink]:silk,lit?6:7],[.145,.045,lit?silver:brass]]);
 if(near)for(let i=0;i<6;i++){
  const p=-.072+i*.031;
  if(lit){
   rings([[p,.041],[p+.009,.042,i===4?ice:steel,i===4?1:6]],5);
  }else for(const side of [-1,1]){
   const z=.040*side;
   quad([-.027*side,p+.013,z],[0,p,z],[.027*side,p+.013,z],[0,p+.026,z],i%2?gilt:brass);
  }
 }
 if(lit){
  rings([[.144,.045],[.165,.062,steel],[.185,.062,ink],[.191,.061,ice,1],
   [.207,.061,ink],[.223,.052,silver],[.226,.032,blue,1]]);
  // White core, cyan edge and a second, translucent emissive envelope.
  rings([[.212,.039],[.97,.039,ice,1],[1,.006,white,1]]);
  for(const side of [-1,1]){
   const path=(x,y)=>[x*side,y,side*.040];
   quad(path(-.019,.226),path(.019,.226),path(.019,.97),path(-.019,.97),white,1);
   tri(path(-.019,.97),path(.019,.97),path(0,1),white,1);
  }
  for(const [w,a] of [[.058,.39],[.080,.16]]){
   const c=[.05,.84,1,a];
   quad([-w,.21,0],[w,.21,0],[w,.98,0],[-w,.98,0],c,1);
   tri([-w,.98,0],[w,.98,0],[0,1.017,0],c,1);
  }
 }else{
  if(long){
   // Winged crossguard with a deep enamel centre.
   for(const side of [-1,1]){
    const at=(x,y,z)=>[side*x,y,z];
    for(const front of [-1,1]){
     // The software renderer culls by normal. Wind both wings outwards.
     const z=.027*front,flip=side!==front;
     const plate=(a,b,c,col,mode)=>flip?tri(a,c,b,col,mode):tri(a,b,c,col,mode);
     const l=at(0,.157,z),r=at(.20,.112,z),u=at(.154,.181,z),t=at(0,.207,z);
     plate(l,r,u,brass);plate(l,u,t,brass);
     plate(at(0,.157,z*1.04),at(.20,.112,z*1.04),at(.119,.157,z*1.04),bronze);
     plate(u,r,at(.178,.16,z),gilt,1);
     plate(at(0,.115,z*1.08),at(.069,.182,z*1.08),at(0,.278,z*1.08),brass);
     plate(at(0,.15,z*2),at(.034,.182,z*2),at(0,.229,z*2),side<0?ruby:0x852339,1);
    }
    const f=side*.027;
    quad(at(0,.207,f),at(.154,.181,f),at(.154,.181,-f),at(0,.207,-f),gilt);
    quad(at(0,.157,-f),at(.20,.112,-f),at(.20,.112,f),at(0,.157,f),bronze);
    quad(at(.20,.112,-f),at(.154,.181,-f),at(.154,.181,f),at(.20,.112,f),brass);
   }
  }else{
   rings([[.143,.042],[.145,.060,brass],[.150,.090,ink],[.155,.107,brass],[.173,.107,gilt],[.178,.053,ink],
    [.210,.045,brass]],near?10:6);
  }
  // A polished fuller on the greatsword, an asymmetric curved ridge on
  // the katana. A moving blade is legible from either side of the bind.
  const rows=long?[[.19,0,.067],[.27,0,.074],[.79,0,.055],[1,0,0]]:
   [[.21,0,.038],[.45,.025,.037],[.68,.024,.034],[.87,.011,.032],[.95,0,.026],[1,-.024,0]];
  for(const sign of [-1,1]){
   const ar=rows.map(([t,x,r])=>[[x-r,t,0],[x-r*.66,t,r*.30*sign],[x,t,r*.47*sign],[x+r*.63,t,r*.28*sign],[x+r,t,0]]);
   for(let j=1;j<ar.length;j++){
    const p=ar[j-1],q=ar[j],cols=long?[silver,steel,0x4d6784,white]:[ink,steel,silver,white];
    for(let i=0;i<4;i++){
     const col=cols[i];
     if(sign===1)quad(p[i],p[i+1],q[i+1],q[i],col,i===3?1:6);
     else quad(p[i+1],p[i],q[i],q[i+1],col,i===3?1:6);
    }
   }
   if(long){
    tri([-.012*sign,.24,.038*sign],[.012*sign,.24,.038*sign],[0,.64,.024*sign],gilt,1);
   }else if(near){
    for(const t of [.236,.255,.274])
     quad([-.020*sign,t,.02*sign],[.010*sign,t+.004,.02*sign],[.010*sign,t+.011,.02*sign],[-.02*sign,t+.007,.02*sign],ink);
   }
  }
 }
 return {vertices,faces};
}
export function drawHeirloom(mesh,id,a,b,right,near=true){
 const key=id+Number(near);
 if(!cache.has(key))cache.set(key,geometry(id,near));
 const {vertices,faces}=cache.get(key);
 const d=sub(b,a),axis=unit(d),view=cross(right,axis);
 const f=unit(Math.hypot(...view)>.01?view:cross([0,1,0],axis)),u=cross(axis,f);
 const width=Math.min(1.16,Math.hypot(...d));
 const v=vertices.map(([x,y,z])=>[
  a[0]+d[0]*y+width*(u[0]*x+f[0]*z),
  a[1]+d[1]*y+width*(u[1]*x+f[1]*z),
  a[2]+d[2]*y+width*(u[2]*x+f[2]*z)
 ]);
 for(const [i,j,k,[x,y,z],col,mode] of faces){
  const n=[u[0]*x+axis[0]*y+f[0]*z,u[1]*x+axis[1]*y+f[1]*z,u[2]*x+axis[2]*y+f[2]*z];
  mesh.tri(v[i],v[j],v[k],n,col,mode);
 }
}
