// The rigged company: Inarizushi deals, Yoshio and Pero play. Each file is read
// once; every scene gets its own skeleton over the same geometry.
import {T,PI,vec,group,lifted} from './sculpt.mjs';
const files={ina:'Inarizushi-ane-dealer',yoshio:'Yoshio',pero:'Pero-shi'},stock={};
const {sin,cos,exp,min,max,abs}=Math;
const FACES=['smile','rest','blink','mid','happy','shout','stern'],looks={};
const PRINTS={'Hair.001':'hairt','Tail fur':'tailt',Cards:'cards'};
export const guestIds=Object.keys(files);
export const arrived=id=>!!stock[id];
// A guest who cannot be loaded simply stays home; the casino opens regardless.
export async function invite(){
 const loader=new T.GLTFLoader(),art=new T.TextureLoader();
 await Promise.all([
  ...guestIds.map(async id=>{try{
   const r=await fetch('./'+files[id]+'.glb');if(!r.ok)throw Error(r.status);
   const {scene}=await loader.parseAsync(await r.arrayBuffer(),'');prepare(id,scene);stock[id]=scene
  }catch(e){console.error('guest '+id,e)}}),
  ...[...FACES,...Object.values(PRINTS)].map(async n=>{try{const t=await art.loadAsync('./art/ina-'+n+'.webp');t.flipY=false;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;t.wrapS=t.wrapT=T.RepeatWrapping;looks[n]=t}catch(e){console.error('face '+n,e)}})
 ]);
 if(stock.ina&&[...FACES,...Object.values(PRINTS)].some(n=>!looks[n]))delete stock.ina;
 stock.ina?.traverse(o=>{const m=o.material;if(m){const t=looks[m.name==='Face'?'rest':PRINTS[m.name]];if(t)m.map=t}})
}
function prepare(id,scene){
 const seen=new Set();
 scene.traverse(o=>{
  if(!o.isMesh)return;
  if(!seen.has(o.geometry)){
   seen.add(o.geometry);o.geometry.boundingSphere=new T.Sphere(vec(0,1,0),1.7);
   const c=o.geometry.attributes.color;if(c&&id!=='ina'){const f=new Float32Array(c.count*3);for(let i=0;i<c.count;i++){f[i*3]=lifted(c.getX(i));f[i*3+1]=lifted(c.getY(i));f[i*3+2]=lifted(c.getZ(i))}o.geometry.setAttribute('color',new T.BufferAttribute(f,3))}
  }
  const m=o.material;if(seen.has(m))return;seen.add(m);
  if(id!=='ina'){m.color.setRGB(lifted(m.color.r),lifted(m.color.g),lifted(m.color.b));m.side=T.DoubleSide;return}
  // Drawn, not lit: keep the cel colours level with the lamps around her.
  // Edge samples can carry a colour slightly below zero, and pow() of that is
  // not a number: the bloom then spreads each one into a glowing dot.
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <tonemapping_fragment>','gl_FragColor.rgb=pow(clamp(gl_FragColor.rgb,0.,1.),vec3(1.04))*.8;\n#include <tonemapping_fragment>')}
 })
}
function copy(scene){
 const pair=new Map(),twin=scene.clone();
 (function walk(a,b){pair.set(a,b);a.children.forEach((c,i)=>walk(c,b.children[i]))})(scene,twin);
 scene.traverse(o=>{if(o.isSkinnedMesh){const n=pair.get(o);n.bind(new T.Skeleton(o.skeleton.bones.map(b=>pair.get(b)),o.skeleton.boneInverses),o.bindMatrix)}});
 return twin
}
const sizes={ina:[1.95,.36],yoshio:[1.99,.8],pero:[1.9,.62]};
export function makeGuest(id){
 if(!stock[id])return null;
 const model=copy(stock[id]),root=group(),body=group(),head=group(),bone={},rest={};
 model.updateMatrixWorld(true);root.add(model);root.name=id;
 model.traverse(o=>{
  if(o.isBone)bone[o.name.replace('.','')]=o;
  if(o.isMesh){o.raycast=()=>{};o.boundingSphere=o.geometry.boundingSphere}
 });
 const q=()=>new T.Quaternion(),up=vec(0,1,0);
 for(const [k,b] of Object.entries(bone))rest[k]={q:b.quaternion.clone(),w:b.getWorldQuaternion(q()),p:b.position.clone()};
 // Taps meet a simple figure instead of a hundred thousand moving triangles.
 const [tall,wide]=sizes[id],touch=new T.Mesh(new T.CapsuleGeometry(wide,max(.01,tall-2*wide),4,10),new T.MeshBasicMaterial());touch.position.y=tall/2;touch.visible=false;root.add(touch);
 const outline=[],faceMats=[];
 model.traverse(o=>{if(!o.isMesh)return;const n=o.material.name;if(/^Outline/.test(n))outline.push(o);if(n==='Face'){o.material=o.material.clone();o.material.onBeforeCompile=stock.ina&&o.material.onBeforeCompile;faceMats.push(o.material)}});
 let feel='',mood='',until=0,blink=2,last=0,lean=0,deal=0,push=0;
 function face(n){if(n===feel)return;feel=n;for(const m of faceMats)if(looks[n]){m.map=looks[n]}}
 const e=new T.Euler(),t1=q(),t2=q(),t3=q(),d=vec();
 const turn=(k,x,y,z)=>{const b=bone[k];if(b)b.quaternion.copy(rest[k].q).multiply(t1.setFromEuler(e.set(x,y,z)))};
 // Swing about the figure's own axes, whatever way the bone was drawn.
 const tilt=(k,x,y,z)=>{const b=bone[k],r=rest[k];if(!b)return;b.parent.isBone?t2.copy(rest[b.parent.name.replace('.','')].w).invert():t2.identity();b.quaternion.copy(t2).multiply(t1.setFromEuler(e.set(x,y,z))).multiply(r.w)};
 // Point the two halves of an arm, given in the figure's own directions.
 function arm(s,a,b,k=1){
  const u=bone['UpperArm'+s],f=bone['Forearm'+s];if(!u||!f)return;
  const wu=rest['UpperArm'+s].w,wf=rest['Forearm'+s].w,base=rest.Spine.w;
  t1.setFromUnitVectors(d.copy(up).applyQuaternion(wu),vec(...a).normalize());const nu=q().slerp(t1,k).multiply(wu);
  t1.setFromUnitVectors(d.copy(up).applyQuaternion(wf),vec(...b).normalize());const nf=q().slerp(t1,k).multiply(wf);
  u.quaternion.copy(t2.copy(base).invert()).multiply(nu);f.quaternion.copy(t3.copy(nu).invert()).multiply(nf)
 }
 const actor={id,root,body,head,feet:[],neck:0,bones:{},guest:true,outline,
  // Unlit figures still darken the floor behind them.
  shade(){model.traverse(o=>{if(o.isMesh)o.castShadow=/^(Hair\.001|Vest|Trousers|Tail fur)$/.test(o.material.name)})},
  // mood: how she takes what just happened, for a few seconds.
  feel(m,ms=2600){mood=m;until=performance.now()+ms},
  pose(now,{talk=false,deal:dealing=0,seated=false}={}){
   const t=now/1000,dt=min(.1,max(0,t-last));last=t;if(now>until)mood='';
   const soft=k=>1-exp(-dt*k),cross=mood==='cross';
   lean+=((cross?1:0)-lean)*soft(9);deal+=(dealing-deal)*soft(12);push+=((talk?1:0)-push)*soft(8);
   tilt('Spine',body.rotation.x*(id==='ina'?.6:1)+.1*lean,body.rotation.y,body.rotation.z);
   tilt('Head',head.rotation.x+(id==='ina'?.04*push*sin(t*5):0)-.05*lean,head.rotation.y,head.rotation.z+(id==='ina'?.05*sin(t*.8):0));
   if(id==='ina'){
    if(t>blink)blink=t+.14+(sin(t*7)+1.4)*1.7;
    const shut=blink-t<.14,beat=sin(t*17)+.6*sin(t*11.3);
    face(cross?talk&&beat>-.3?'shout':'stern':mood==='glad'?'happy':talk?beat>.5?'smile':beat>-.5?'mid':'rest':shut?'blink':mood==='proud'?'smile':'rest');
    const flick=max(0,sin(t*1.3)-.93)*4;turn('EarL',.05*sin(t*1.1)-.35*lean,0,-.25*flick-.3*lean);turn('EarR',.05*sin(t*1.1+1)-.35*lean,0,.25*flick+.3*lean);
    turn('Tail',.07*sin(t*1.7),0,(mood==='glad'?.3*sin(t*9):.14*sin(t*1.6))+(cross?.06*sin(t*30):0));
    // One finger raised for every point she makes; the other hand keeps the cards.
    const p=max(push,lean),wag=.12*sin(t*6)*p;
    arm('R',[-.38+.1*deal,-1+.55*p+.2*deal,.25+.35*p+.6*deal],[.1+.25*deal+wag,-.35+1.25*p+.1*deal,1-.35*p]);
    arm('L',[.42,-1,.3+.3*deal],[-.12-.3*deal,-.12+.05*sin(t*1.4),1])
   }else if(id==='yoshio'){
    turn('EarL',.06*sin(t*1.7),0,.05*sin(t*2.3));turn('Tail',0,0,.12*sin(t*1.3));
    tilt('UpperArmR',-.5*push-.7*lean+.05*sin(t*1.6),0,-.35*push+.1*sin(t*7)*push-.5*lean)
   }else{
    const joy=mood==='glad'?1:0;
    tilt('UpperArmL',-.35*push+.04*sin(t*1.5),0,.08+.3*push+joy*(.9+.2*sin(t*9)));tilt('UpperArmR',-.2*push+.04*sin(t*1.5+1),0,-.08-joy*(.9+.2*sin(t*9)))
   }
  }};
 face('rest');return actor
}
