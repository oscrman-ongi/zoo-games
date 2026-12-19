import {seaHeight,breakerCenter,breakerHeight} from './sea-state.mjs';
// Ship-time swell train. An angled crest picks up the bow, rolls across the
// deck and passes astern; separate from events, damage, or input.
const impacts=[15.2,34.1,56.8,78.6,97.3],repeat=103.6;
const strength=[1,.87,1.09,.92,1.03],side=[-1,1,1,-1,1],sin=Math.sin,exp=Math.exp;
const cap=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
function smooth(a,b,x){const t=cap((x-a)/(b-a));return t*t*(3-2*t)}
const calm=new Set(['deck','cast','bite','reel']);
export function swellAt(t,weight=1){
 const block=Math.floor(Math.max(0,t)/repeat),clock=t-block*repeat;
 let i=0;while(i<impacts.length-1&&clock>impacts[i]+4.1)i++;
 const age=clock-impacts[i],from=block%2?-side[i]:side[i],gain=strength[i]*cap(weight);
 const surface=gain*smooth(-3.5,-2.35,age)*(1-smooth(1.73,3.1,age));
 const hull=gain*smooth(-.9,-.33,age)*(1-smooth(1.52,2.75,age));
 return {index:block*impacts.length+i,age,from,
  z:-5.8+8.55*age,skew:.37*from,amplitude:2.11*surface,
  roll:from*hull*(.205*exp(-((age-.28)**2)/.185)-.105*exp(-((age-1.09)**2)/.18)),
  pitch:hull*(.150*exp(-((age+.13)**2)/.135)-.128*exp(-((age-.83)**2)/.24)),
  heave:hull*(.65*exp(-((age-.22)**2)/.23)-.27*exp(-((age-1.12)**2)/.235)),
  splash:gain*smooth(-.22,.13,age)*(1-smooth(.88,1.46,age))};
}
export const swellHeight=breakerHeight;
export function createSwellClock(){
 let weight=0,previous=-Infinity,idx=-1;
 return (t,phase,enabled,dt)=>{
  if(t<previous-.001){weight=0;previous=-Infinity;idx=-1;}
  const live=enabled&&calm.has(phase);
  weight+=(Number(live)-weight)*Math.min(1,(dt||0)*3.8);
  const wave=swellAt(t,weight);
  // Once per crest, even if this frame advances across the impact. Do not
  // replay a swell that went by while in a scripted sequence.
  wave.cue=false;
  if(wave.age>=0&&wave.index!==idx){
   wave.cue=live&&wave.age<.43&&(wave.age>0?previous<t:previous<=t);
   idx=wave.index;
  }
  previous=t;
  return wave;
 };
}

export function createSwellCrest(T,scene){
 // Canvas cannot render the ocean shader: this seamless in-world patch
 // matches the local wave while keeping the limits irregular and dark.
 const N=36, rows=[-6.4,-4.0,-2.6,-1.34,-.56,.04,.46,1.13,2.4,3.91,5.7],geometry=new T.BufferGeometry();
 const count=(N-1)*(rows.length-1)*6;
 const p=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
 const c=new T.BufferAttribute(new Float32Array(count*3),3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',p);geometry.setAttribute('color',c);
 geometry.boundingSphere=new T.Sphere(new T.Vector3(0,-.5,-10),42);
 const m=new T.Mesh(geometry,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 m.name='North Sea • Canvas breaker';m.frustumCulled=false;m.visible=false;scene.add(m);
 const colors=[0x263e52,0x2a4357,0x2e465a,0x344e61,0x405d70,0x9fb8bb,0x668a98,0x405d6f,0x30495b,0x2a4254,0x263d50].map(hex=>new T.Color(hex));
 const base=new T.Color(0x283f53);
 function step(t,k,wave,canvas=false){
  m.visible=canvas&&wave.amplitude>.16;if(!m.visible)return;
  let n=0;const gain=cap(wave.amplitude/2);
  function at(i,j){
   const edge=i/(N-1),x=36*edge-18;
   const r=rows[j]+(.15+.16*Math.abs(j-5))*Math.sin(x*.73-t*2.83)+.24*Math.sin(x*1.34+t*6.2);
   const z=breakerCenter(x,wave)+r, h=breakerHeight(x,z,wave);
   const y=seaHeight(x,z,t,k)+h+.025;
   const fade=(1-smooth(7.1,17.8,Math.abs(x)))*smooth(.14,1.45,wave.amplitude);
   const spots=(j===5||j===6)?smooth(.26,.81,.52+.29*sin(i*2.13+t*8.7)+.22*sin(i*.67-t*1.9)):1;
   const shade=(.78+.19*sin(i*1.63+t*4.6)**2)*(.79+.21*gain);
   const ink=colors[j],a=spots*shade*fade;
   p.setXYZ(n,x,y,z);
   c.setXYZ(n++,base.r+(ink.r-base.r)*a,base.g+(ink.g-base.g)*a,base.b+(ink.b-base.b)*a);
  }
  for(let i=0;i<N-1;i++)for(let j=0;j<rows.length-1;j++){
   at(i,j);at(i+1,j);at(i+1,j+1);
   at(i,j);at(i+1,j+1);at(i,j+1);
  }
  p.needsUpdate=c.needsUpdate=true;
 }
 return {step,mesh:m};
}
