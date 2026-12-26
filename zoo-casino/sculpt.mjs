// Shared physical geometry in metres. All figures face +Z.
export const T=globalThis.THREE, PI=Math.PI, TAU=PI*2;
export const vec=(...a)=>new T.Vector3(...a);
export const mat=(color,roughness=.6,metalness=0,props={})=>new T.MeshStandardMaterial({color,roughness,metalness,...props});
export const light=(color,intensity=1)=>{let m=new T.MeshBasicMaterial({color,toneMapped:false});m.userData.glow=intensity;return m};
export function group(p,x=0,y=0,z=0,ry=0){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;p?.add(g);return g
}
const geom=new Map(),colorMat=new Map();
function cache(k,make){if(!geom.has(k))geom.set(k,make());return geom.get(k)}
export function mesh(p,g,m,x=0,y=0,z=0){
 if(typeof m==='number'){if(!colorMat.has(m))colorMat.set(m,mat(m));m=colorMat.get(m)}
 const a=new T.Mesh(g,m);a.position.set(x,y,z);p.add(a);return a;
}
export function box(p,m,x,y,z,w,h,d,r=0){
 if(r)return mesh(p,cache([w,h,d,r].join(':'),()=>new T.RoundedBoxGeometry(w,h,d,2,r)),m,x,y,z);
 const b=mesh(p,cache('unit',()=>new T.BoxGeometry()),m,x,y,z);b.scale.set(w,h,d);return b;
}
export function plane(p,m,x,y,z,w,h,flat=false){
 const a=mesh(p,cache('plane',()=>new T.PlaneGeometry()),m,x,y,z);a.scale.set(w,h,1);if(flat)a.rotation.x=-PI/2;return a
}
export function ball(p,m,x,y,z,w,h=w,d=w,segments=20){
 const a=mesh(p,cache('s'+segments,()=>new T.SphereGeometry(1,segments,Math.max(6,segments/2))),m,x,y,z);
 a.scale.set(w,h,d);return a
}
export function cyl(p,m,x,y,z,r,h,rt=r,n=40){
 const ratio=rt/r;let o=mesh(p,cache('c'+n+':'+ratio,()=>new T.CylinderGeometry(ratio,1,1,n)),m,x,y,z);o.scale.set(r,h,r);return o;
}
export function ring(p,m,x,y,z,r,t,n=64,vertical=false){
 let a=mesh(p,cache('r'+n+':'+t/r,()=>new T.TorusGeometry(1,t/r,8,n)),m,x,y,z);a.scale.setScalar(r);if(!vertical)a.rotation.x=-PI/2;return a;
}
export function rod(p,m,start,end,r,n=10,rt=r){
 let s=vec(...start),e=vec(...end),mid=s.clone().lerp(e,.5);let a=cyl(p,m,...mid.toArray(),r,s.distanceTo(e),rt,n);a.quaternion.setFromUnitVectors(vec(0,1,0),e.sub(s).normalize());return a;
}
export function arch(p,m,x,y,z,r,thick,start=0,length=PI){
 const a=mesh(p,cache(['a',r,thick,length].join(':'),()=>new T.TorusGeometry(r,thick,8,40,length)),m,x,y,z);
 a.rotation.z=start;return a;
}
export function profile(p,m,x,y,z,points,n=32){
 const k='l'+points.join()+';'+n;
 return mesh(p,cache(k,()=>new T.LatheGeometry(points.map(a=>new T.Vector2(...a)),n)),m,x,y,z);
}
export function polygon(p,m,coords) {
 const pos=[];for(let i=1;i<coords.length-1;i++)pos.push(...coords[0],...coords[i],...coords[i+1]);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.computeVertexNormals();return mesh(p,geo,m);
}
export function curve(p,m,coords,t,steps=24) {return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(a=>vec(...a))),steps,t,6,false),m)}
export const brass=mat(0xe9b65e,.24,.72),darkBrass=mat(0x9c5625,.33,.62),gold=mat(0xffd584,.2,.65),
 ivory=mat(0xffefd2,.58,0,{side:T.DoubleSide}),black=mat(0x181924,.56),satin=mat(0x353442,.33,.16,{side:T.DoubleSide}),
 red=mat(0xb31231,.41,.08),green=mat(0x05574b,.83),leather=mat(0x401729,.39,.04),
 wood=mat(0x5c251a,.32,.06),darkwood=mat(0x2c1015,.31,.11),bulb=light(0xffe7a7,7),crystal=light(0xfff9e6,3.8);
const linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
export const names={arrow:'矢印',ondas:'オンダス',garu:'ガルおじ',nu:'ヌートリア',suzuki:'鈴木',kumo:'雲おじ'};
const areas={
 // V43 original triangle ranges without the nautical props.
 garu:{end:5346,head:[[1728,4092]],neck:.89,feet:[[4092,4536],[4536,4980]]},
 arrow:{end:7194,head:[],neck:.74,feet:[[5700,5940],[5940,6180]]},
 ondas:{end:9066,head:[[846,4770],[7278,8106]],neck:1.04},
 nu:{end:49536,head:[[0,2808],[7263,46044]],neck:1.02},
 suzuki:{end:56226,head:[[5934,44742],[50574,56226]],neck:1.18}
};
function suit(g,id,freeArms=false) {
 const owner=id==='garu',cloth=owner?black:mat(0x172638,.48),coat=owner?[[.20,.153],[.30,.19],[.355,.29],[.391,.414],[.373,.55],[.332,.655],[.294,.753],[.274,.854]]:[[.28,.204],[.399,.281],[.445,.38],[.461,.48],[.441,.612],[.382,.72],[.407,.77]];
 const robe=profile(g,cloth,0,0,0,coat,48);
 if(!owner)robe.scale.z=.777;
 const top=owner?.81:.747,at=owner?.318:.331,bottom=owner?.401:.366;
 const Z=y=>at+(top-y)*.33;
 polygon(g,ivory,[[-.163,top,Z(top)],[0,bottom+.04,Z(bottom+.04)],[.163,top,Z(top)]]);
 for(const s of [-1,1]){
   const v=(x,y,z=0)=>[s*x,y,Z(y)+z];
   polygon(g,satin,[v(.118,top,.019),v(.265,top-.073,-.028),v(.166,top-.138,.02),v(.061,top-.19,.02)]);
   polygon(g,satin,[v(.176,top-.11,.016),v(.264,top-.175,-.03),v(.012,bottom,.006),v(.068,top-.18,.026)]);
   rod(g,brass,v(.116,top,.024),v(.008,bottom,.017),.005,8);
   polygon(g,ivory,[v(0,top+.006,.025),v(.14,top+.016,.031),v(.108,top-.103,.042)]);
   const tie=ball(g,owner?red:black,s*.083,top-.028,at+.092,.089,.064,.041,26);tie.rotation.z=s*.23;
 }
 ball(g,owner?red:black,0,top-.03,at+.125,.047,.05,.034);
 for(const dy of [.155,.224,.292])ball(g,brass,0,top-dy,Z(top-dy)+.017,.014,.014,.012,12);
 ball(g,gold,.254,top-.14,owner?.217:.277,.042,.042,.012).rotation.y=.65;
 if(owner&&freeArms)return;
 for(let s of [-1,1]){
  if(owner){
   rod(g,black,[s*.213,.872,.012],[s*.459,.868,.12],.127,22,.112);
   rod(g,ivory,[s*.452,.868,.113],[s*.49,.869,.134],.113,24);
   rod(g,brass,[s*.451,.868,.112],[s*.458,.869,.117],.115,24);
  }else{
   rod(g,cloth,[s*.321,.686,.054],[s*.539,.636,.146],.092,24,.087);
   rod(g,ivory,[s*.532,.64,.14],[s*.56,.64,.161],.088,24);
  }
 }
}
const inRange=(r,j)=>r&&r[0]<=j&&j<r[1];
// Optional joints for the roulette company only. Vertices and normals stay
// in the original V43 coordinates. The dealer wears a pair of jointed sleeves.
const joints={
 garu:[['sleeves',0,0,0,[[0,468],[1044,1728]]]],
 arrow:[['hand',-.537,.743,.154,[[306,390],[6180,6522]]]],
 ondas:[['fist',-.455,.699,.204,[[450,702],[6894,7086]]],['right',0,0,0,[[8682,8874]]],['left',0,0,0,[[0,450],[702,846],[7086,7278],[8874,9066]]]],
 nu:[['left',.478,.728,0,[[5403,5547],[5691,6477]]],['right',-.478,.728,0,[[5547,5691],[6477,7263]]]]
};
// The WebGL grade is deeper than the CPU one; lift the figures' own paint to
// keep their approved colours (golden Garu, pale Nu) on both.
let lift=1;export const liftPaint=v=>{lift=v},lifted=x=>x**lift;
export function makeActor(id,articulate=false,raw=false) {
 const paint=raw?x=>x:x=>x**lift;
 const a=areas[id],src=globalThis.CAST_DATA[id];
 if(!src||src.length<9*a.end)throw new Error('3D model missing: '+id);
 const root=group(),body=group(root,0,a.neck,0),head=group(body),feet=[group(root),group(root)];
 const extra=articulate?joints[id]||[]:[],bones={};
 const pivots=extra.map(([name,x,y,z])=>bones[name]=group(body,x,y-a.neck,z));
 const parts=[[],[],[],[],...extra.map(()=>[])],surface=mat(0xffffff,.61,0,{vertexColors:true,side:T.DoubleSide});
 for(let j=0;j<a.end;j++){
  if(extra.length){
   const b=extra.findIndex(part=>part[4].some(r=>inRange(r,j)));
   if(b!==-1){if(extra[b][0]!=='sleeves')parts[4+b].push(j);continue}
  }
  let k=a.head.some(r=>inRange(r,j))?1:inRange(a.feet?.[0],j)?2:inRange(a.feet?.[1],j)?3:0;parts[k].push(j);
 }
 parts.forEach((idx,i)=>{
  if(!idx.length)return;
  let geo=new T.BufferGeometry(),p=[],n=[],c=[];
  for(const j of idx){
   let q=j*9;p.push(src[q],src[q+1],src[q+2]);n.push(src[q+3],src[q+4],src[q+5]);
   const x=src[q],y=src[q+1];
   const fabric=id==='garu'&&((j>=468&&j<1044)||(j<468&&x>-.44)||(j>=1044&&j<1284)||(j>=4092&&j<4980&&y>.082))||id==='arrow'&&(j>=6858||j>=5700&&j<6180&&y>.08);
   if(fabric)c.push(.013,.014,.024);else for(let v=q+6;v<q+9;v++)c.push(paint(linear(src[v])));
  }
  for(let [k,d] of [['position',p],['normal',n],['color',c]])geo.setAttribute(k,new T.Float32BufferAttribute(d,3));
  const b=mesh([body,head,...feet,...pivots][i],T.BufferGeometryUtils.mergeVertices(geo,1e-6),surface,0,i<2?-a.neck:0,0);
  if(i>=4){const [,x,y,z]=extra[i-4];b.position.set(-x,-y,-z)}
  b.name=id+'-'+i;
 });
 if(id==='garu'||id==='arrow')suit(group(body,0,-a.neck),id,articulate);
 root.name=id;return {id,root,body,head,feet,neck:a.neck,bones}
}
export async function cloud(source){
 const file=source||await fetch('./Kumo-Oji-Puff.glb').then(r=>{if(!r.ok)throw Error('Cloud model unavailable');return r.arrayBuffer()});
 const gltf=await new T.GLTFLoader().parseAsync(file,'');
 const root=group(),body=group(root),head=group(body),model=gltf.scene;
 head.add(model);model.updateMatrixWorld(true);
 const fixed=[];
 model.traverse(obj=>{
  if(!obj.isMesh)return;
  const src=obj.geometry.clone();if(obj.isSkinnedMesh){
   const p=src.attributes.position,v=vec();for(let i=0;i<p.count;i++){obj.applyBoneTransform(i,v.fromBufferAttribute(p,i));p.setXYZ(i,v.x,v.y,v.z)}
   src.computeVertexNormals();
  }
  src.applyMatrix4(obj.matrixWorld);const m=obj.material;m.side=T.DoubleSide;fixed.push([src,m]);
 });
 head.remove(model);for(const [geo,m] of fixed)mesh(head,geo,m);
 root.name='kumo';return {root,body,head,neck:0,id:'kumo',feet:[]};
}
export function setActor(p,a,x,y,z,yaw=0,size=1){p.add(a.root);a.root.position.set(x,y,z);a.root.rotation.y=yaw;a.root.scale.setScalar(size);return a}
