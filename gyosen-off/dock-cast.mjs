// Contiguous triangle ranges from build_cast.py, in the original unindexed
// vertex stream. A head turn includes the muzzle, eye patches, ears and cap.
// The hands, card and briefcase always belong to the same body assembly.
import {PI,sin,cos,ease} from './dock-art.mjs?v=36';
export const castIds=['suzuki','ondas','nu','arrow'];
const parts={
 suzuki:{count:56226,neck:1.18,foot:.144,head:[[5934,44742],[50574,56226]],
  left:[[0,1008],[46716,47022],[49086,49392]],right:[[1008,2016],[47022,47328],[49392,49698]]},
 ondas:{count:9066,neck:1.04,foot:.201,head:[[846,4770],[7278,8106]],left:[[8394,8682]],right:[[8106,8394]]},
 nu:{count:52224,neck:1.02,foot:.27,head:[[0,2808],[7263,46044]],
  left:[[2808,4107],[46044,46464]],right:[[4107,5403],[46464,46884]],
  pawL:[[5403,5547],[5691,6477],[49248,49392]],pawR:[[5547,5691],[6477,7263],[49392,49536]],
  rangefinder:[[49536,52224]]},
 arrow:{count:7194,neck:.39,foot:.224,head:[],left:[[5940,6180]],right:[[5700,5940]]},
};
const cache=new WeakMap();
export function partition(T,id,geometry){
 const spec=parts[id],pos=geometry?.attributes?.position;
 if(!pos||pos.count!==spec.count||geometry.index)return null;
 if(cache.has(geometry))return cache.get(geometry);
 const groups={},taken=new Uint8Array(pos.count);
 for(const [name,spans] of Object.entries(spec)){
  if(!Array.isArray(spans)||!spans.length)continue;
  const indices=groups[name]=[];
  for(const [first,last] of spans)for(let i=first;i<last;i++){indices.push(i);taken[i]=1;}
 }
 groups.body=[];for(let i=0;i<taken.length;i++)if(!taken[i])groups.body.push(i);
 const meshes={};
 for(const [name,list] of Object.entries(groups)){
  const g=new T.BufferGeometry();
  for(const attr of ['position','normal','color']){
   const src=geometry.attributes[attr];if(!src)continue;
   const data=new Float32Array(3*list.length);
   for(let i=0;i<list.length;i++){
    const j=list[i];data[3*i]=src.getX(j);data[3*i+1]=src.getY(j);data[3*i+2]=src.getZ(j);
   }
   g.setAttribute(attr,new T.BufferAttribute(data,3));
  }
  meshes[name]=T.BufferGeometryUtils.mergeVertices(g,1e-6);
  meshes[name].computeBoundingBox();meshes[name].computeBoundingSphere();g.dispose();
 }
 cache.set(geometry,meshes);return meshes;
}
export function castMember(A,p,id,actor,{twin=false}={}){
 const {T,group,mesh,orb,soft}=A,spec=parts[id],src=actor?.children?.[0]??actor;
 const root=group(p,'Dock • '+id),body=group(root,'Dock • torso',0,spec.neck,0);
 const head=group(body,'Dock • head'),footprints=[],feet=[],arms=[];
 const pieces=partition(T,id,src?.geometry),cloth=new T.MeshStandardMaterial({vertexColors:true,roughness:.75,side:T.DoubleSide});
 const at=(child,name,dx,dy,dz=0)=>{
  const item=mesh(child,pieces[name],cloth,-dx,-dy,-dz);item.name=id+'/'+name;
  return item;
 };
 if(pieces){
  at(body,'body',0,spec.neck);
  if(pieces.head)at(head,'head',0,spec.neck);
  if(pieces.rangefinder&&!twin)at(body,'rangefinder',0,spec.neck);
 }else if(src){
  const m=src.clone(true);m.visible=true;m.position.set(0,-spec.neck,0);m.rotation.set(0,0,0);body.add(m);
 }else{
  orb(body,0x455962,0,.7-spec.neck,0,.28,.69,.22);
  orb(head,0xc79975,0,1.6-spec.neck,.02,.26,.28,.26);
 }
 const base=soft(root,0,.002,0,1.64,.92,.53);
 for(const sign of [-1,1]){
  const foot=group(root,'Dock • planted shoe');feet.push(foot);
  if(pieces)at(foot,sign===1?'left':'right',0,0,0);
  footprints.push(soft(foot,sign*spec.foot,.0026,.052,id==='suzuki'?.46:.63,.52,.83));
  if(pieces?.pawL){
   const arm=group(body,'Dock • forepaw',sign*.294,.763-spec.neck,0);
   arms.push(arm);at(arm,sign===1?'pawL':'pawR',sign*.294,.763);
  }
 }
 function pose({x=0,y=0,z=0,yaw=0,look=0,nod=0,lean=0,tilt=0,stride=0,walk=0,reach=0,afloat=false}={}){
  // Move each foot only while it is unloaded. At least one sole remains at
  // the origin plane through the entire step, including the turn and nod.
  const travel=[ease(0,.5,walk)*stride,ease(.5,1,walk)*stride],mid=(travel[0]+travel[1])*.5;
  const lift=Math.abs(sin(walk*2*PI));
  root.position.set(x+sin(yaw)*mid,y,z+cos(yaw)*mid);
  root.rotation.set(0,yaw,0,'YXZ');
  body.position.set(0,spec.neck+.018*lift,0);
  body.rotation.set(lean+(id==='arrow'?nod*.27:0),id==='arrow'?look*.48:0,tilt,'YXZ');
  head.rotation.set(nod,look,0,'YXZ');
  for(let i=0;i<2;i++){
   const h=.054*Math.max(0,(i?-1:1)*sin(walk*2*PI));
   feet[i].position.set(0,h,travel[i]-mid);
   footprints[i].visible=!afloat&&h<.018;
   if(arms[i])arms[i].rotation.z=(i?-1:1)*(.42-reach);
  }
  base.visible=!afloat;
 }
 return {id,root,body,head,arms,feet,pose};
}
