// HDR pipeline shared by the hall, the films and the table wheel:
// multisampled scene -> bloom pyramid -> grade. The CPU renderer never uses it.
import {T,PI,group} from './sculpt.mjs';
const forced=new URLSearchParams(globalThis.location?.search).get('q');
const quad=`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const pass=(fragmentShader,uniforms,extra={})=>new T.ShaderMaterial({vertexShader:quad,fragmentShader,uniforms,depthTest:false,depthWrite:false,toneMapped:false,...extra});
const tex=()=>({value:null});
export const looks={
 hall:{exposure:1.1,bloom:.34,saturation:1.06,vignette:.36,warm:-.012},
 film:{exposure:1.16,bloom:.5,saturation:1.05,vignette:0,warm:0},
 wheel:{exposure:1.08,bloom:.24,saturation:1.05,vignette:0,warm:-.02}
};
export function pipeline(renderer){
 const cam=new T.OrthographicCamera(-1,1,1,-1,0,1),screen=new T.Scene(),face=new T.Mesh(new T.PlaneGeometry(2,2));
 face.frustumCulled=false;screen.add(face);
 const half=(w,h,o={})=>new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,...o});
 const bright=pass(`varying vec2 u;uniform sampler2D t;uniform vec2 px;
  vec3 tap(vec2 o){vec3 c=clamp(texture2D(t,u+o*px).rgb,vec3(0.),vec3(14.));c=mix(c,vec3(0.),vec3(isnan(c)));float l=max(c.r,max(c.g,c.b));return c*smoothstep(1.1,2.3,l);}
  void main(){gl_FragColor=vec4((tap(vec2(-1.,-1.))+tap(vec2(1.,-1.))+tap(vec2(-1.,1.))+tap(vec2(1.,1.)))*.25,1.);}`,{t:tex(),px:{value:new T.Vector2()}});
 const down=pass(`varying vec2 u;uniform sampler2D t;uniform vec2 px;
  void main(){vec3 c=texture2D(t,u).rgb*4.;
  c+=texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb;
  gl_FragColor=vec4(c/8.,1.);}`,{t:tex(),px:{value:new T.Vector2()}});
 const up=pass(`varying vec2 u;uniform sampler2D t;uniform vec2 px;uniform float k;
  void main(){vec3 c=texture2D(t,u+vec2(px.x*2.,0.)).rgb+texture2D(t,u-vec2(px.x*2.,0.)).rgb+texture2D(t,u+vec2(0.,px.y*2.)).rgb+texture2D(t,u-vec2(0.,px.y*2.)).rgb;
  c+=2.*(texture2D(t,u+px).rgb+texture2D(t,u-px).rgb+texture2D(t,u+vec2(px.x,-px.y)).rgb+texture2D(t,u+vec2(-px.x,px.y)).rgb);
  gl_FragColor=vec4(c/12.*k,1.);}`,{t:tex(),px:{value:new T.Vector2()},k:{value:.8}},{blending:T.AdditiveBlending,transparent:true});
 // Khronos neutral curve keeps the reds red where ACES turned them pink.
 const final=pass(`varying vec2 u;uniform sampler2D t,b;uniform float exposure,bloom,saturation,vignette,warm,seed;uniform vec3 wash;
  vec3 neutral(vec3 c){float x=min(c.r,min(c.g,c.b)),o=x<.08?x-6.25*x*x:.04;c-=o;float p=max(c.r,max(c.g,c.b));if(p<.76)return c;
   float d=.24,n=1.-d*d/(p+d-.76);c*=n/p;float g=1.-1./(.15*(p-n)+1.);return mix(c,vec3(n),g);}
  vec3 srgb(vec3 c){return mix(12.92*c,1.055*pow(max(c,vec3(.00001)),vec3(1./2.4))-.055,step(.0031308,c));}
  void main(){vec4 s=texture2D(t,u);if(isnan(s.r+s.g+s.b))s=vec4(0.,0.,0.,1.);vec3 glow=texture2D(b,u).rgb*bloom;
   float a=clamp(s.a+max(glow.r,max(glow.g,glow.b))*.9,0.,1.);
   vec3 c=(s.rgb+glow)/max(a,.001)*exposure;
   c*=vec3(1.+warm,1.,1.-warm*1.4);c=mix(vec3(dot(c,vec3(.2126,.7152,.0722))),c,saturation);
   vec2 q=u-.5;c*=1.-vignette*smoothstep(.12,.62,dot(q,q)*1.35);c+=wash*(.12+dot(q,q)*1.7);
   c=srgb(neutral(max(c,vec3(0.))));
   c+=(fract(sin(dot(gl_FragCoord.xy+seed,vec2(12.9898,78.233)))*43758.5453)-.5)/200.;
   gl_FragColor=vec4(clamp(c,0.,1.)*a,a);}`,{t:tex(),b:tex(),exposure:{value:1},bloom:{value:1},saturation:{value:1},vignette:{value:0},warm:{value:0},seed:{value:0},wash:{value:new T.Vector3()}});
 const sets=new Map();
 function targets(w,h){
  const key=w+'x'+h;let s=sets.get(key);if(s){sets.delete(key);sets.set(key,s);return s}
  if(sets.size>2){const [k,old]=sets.entries().next().value;old.main.dispose();old.chain.forEach(x=>x.dispose());sets.delete(k)}
  s={main:half(w,h,{depthBuffer:true,samples:4}),chain:[]};
  for(let i=0,a=w,b=h;i<5&&Math.min(a,b)>10;i++){a=Math.ceil(a/2);b=Math.ceil(b/2);s.chain.push(half(a,b))}
  sets.set(key,s);return s
 }
 function blit(m,to){face.material=m;renderer.setRenderTarget(to);renderer.render(screen,cam)}
 return {wash:final.uniforms.wash.value,render(scene,lens,w,h,look,shadow=true){
  const {main,chain}=targets(w,h),auto=renderer.autoClear;
  renderer.shadowMap.autoUpdate=shadow;
  renderer.setRenderTarget(main);renderer.clear();renderer.render(scene,lens);
  renderer.shadowMap.autoUpdate=false;
  let from=main;
  chain.forEach((to,i)=>{const m=i?down:bright;m.uniforms.t.value=from.texture;m.uniforms.px.value.set(1/from.width,1/from.height);blit(m,to);from=to});
  renderer.autoClear=false;
  for(let i=chain.length-1;i>0;i--){up.uniforms.t.value=chain[i].texture;up.uniforms.px.value.set(.5/chain[i].width,.5/chain[i].height);blit(up,chain[i-1])}
  renderer.autoClear=true;
  for(const k in look)final.uniforms[k].value=look[k];
  final.uniforms.t.value=main.texture;final.uniforms.b.value=chain[0].texture;final.uniforms.seed.value=performance.now()%97;
  renderer.setRenderTarget(null);renderer.setViewport(0,0,w,h);blit(final,null);
  renderer.autoClear=auto;renderer.shadowMap.autoUpdate=true
 }}
}
// Beams under the chandeliers, drifting dust, confetti and mood lamps.
export function atmosphere(scene){
 const fx=group(scene),beams=[];
 for(const [x,y,z,r] of [[0,4.3,-.735,2.5],[0,4.7,5.56,2.1],[-4.386,4.5,1.033,1.9],[4.386,4.5,1.033,1.9],[-4.386,4.5,-5.03,1.8],[4.386,4.5,-5.03,1.8]]){
  const m=new T.ShaderMaterial({uniforms:{k:{value:.075},tint:{value:new T.Color(0xffc676)}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:`varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}`,
   fragmentShader:`varying vec2 q;varying vec3 n,e;uniform float k;uniform vec3 tint;void main(){float edge=pow(abs(dot(normalize(n),normalize(e))),2.3);gl_FragColor=vec4(tint*k*edge*pow(q.y,1.6)*smoothstep(1.,.86,q.y),1.);}`});
  const b=new T.Mesh(new T.CylinderGeometry(.5,r,y,40,1,true),m);b.position.set(x,y/2,z);fx.add(b);beams.push(m)
 }
 const N=170,pos=new Float32Array(N*3),rnd=new Float32Array(N);
 for(let i=0;i<N;i++){pos.set([(Math.random()-.5)*15,Math.random()*4.6,Math.random()*15-7.5],i*3);rnd[i]=Math.random()}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('r',new T.BufferAttribute(rnd,1));
 const dust=new T.ShaderMaterial({uniforms:{t:{value:0},px:{value:2}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float r;uniform float t,px;varying float a;void main(){vec3 p=position;p.y=mod(p.y+t*(.02+.05*r),4.6);p.x+=.3*sin(t*.3+r*40.);p.z+=.3*cos(t*.23+r*70.);
   vec4 v=modelViewMatrix*vec4(p,1.);a=(.25+.75*pow(.5+.5*sin(t*(.8+r)+r*90.),3.))*smoothstep(.5,1.6,-v.z);gl_PointSize=px*(9.+15.*r)/max(1.,-v.z);gl_Position=projectionMatrix*v;}`,
  fragmentShader:`varying float a;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(vec3(1.,.8,.48)*a*.62*pow(max(0.,1.-d),2.),1.);}`});
 const motes=new T.Points(geo,dust);motes.frustumCulled=false;fx.add(motes);
 const C=150,paper=new T.InstancedMesh(new T.PlaneGeometry(.052,.088),new T.MeshStandardMaterial({roughness:.3,metalness:.55,side:T.DoubleSide}),C),dummy=new T.Object3D(),tint=new T.Color();
 const seed=Array.from({length:C},()=>Array.from({length:5},Math.random));
 seed.forEach((_,i)=>paper.setColorAt(i,tint.setHex([0xffcf5a,0xe8173f,0x25c9a5,0xfff1c4,0xff8a2b][i%5])));
 paper.visible=false;paper.frustumCulled=false;fx.add(paper);
 const lamps=[-1,1].map(()=>{const p=new T.PointLight(0xffc04d,0,9,1.6);fx.add(p);return p});
 let mood='',at=0;const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
 return {fx,start(kind,now){mood=kind;at=now},tick(now,look,wash,px){
  dust.uniforms.t.value=now/1000;dust.uniforms.px.value=px;wash.set(0,0,0);paper.visible=false;for(const l of lamps)l.intensity=0;
  if(!mood)return;
  const t=(now-at)/1000,span={win:2.6,big:5,caught:3.2,lose:1.1}[mood];
  if(t>span){mood='';return}
  const out=Math.min(1,(span-t)*1.6),red=mood==='caught';
  if(mood==='lose'){wash.set(-.05,-.05,-.01).multiplyScalar(out);return}
  // One soft swell when the player asked for reduced motion; no strobing.
  const beat=calm?.6:red?.5+.5*Math.sin(t*7.5):.62+.38*Math.sin(t*(mood==='big'?9:6));
  lamps.forEach((l,i)=>{const a=calm?i*PI:t*(red?4.4:2.3)+i*PI;l.color.setHex(red?0xff1420:i?0xffb52e:0xff9a5c);l.position.set(look.x+Math.sin(a)*2.1,look.y+1.35,look.z+1+Math.cos(a)*1.1);l.intensity=(red?34:mood==='big'?13:6)*out*(.35+.65*beat)});
  if(red)wash.set(.36,0,.015).multiplyScalar(out*beat);else wash.set(.13,.075,.012).multiplyScalar(out*beat*(mood==='big'?1:.55));
  if(red||calm)return;
  paper.visible=true;const count=mood==='big'?C:70;paper.count=count;
  for(let i=0;i<count;i++){
   const [a,b,c,d,e]=seed[i],u=t-b*(mood==='big'?1.9:.35),side=i%2?1:-1;
   dummy.position.set(look.x+side*(1.9-u*(.7+a))+Math.sin(u*3+i)*.12,look.y-.4+u*(2.4+1.3*c)-1.25*u*u*(.75+d*.4),look.z+.5+(e-.5)*2.2);
   dummy.rotation.set(u*7*(a+.4)+i,u*5*(c+.3),u*4*d);dummy.scale.setScalar(u>0?1:0);dummy.updateMatrix();paper.setMatrixAt(i,dummy.matrix)
  }
  paper.instanceMatrix.needsUpdate=true
 }}
}
// Quality falls only when real frames are late, and never climbs back mid-night.
export function governor(){
 let last=0,avg=33,n=0,level=forced==='low'?2:0;
 return {get level(){return level},frame(now){
  const d=now-last;last=now;if(forced||d>400||d<=0)return false;
  avg+=(d-avg)*.06;if(++n<70||avg<53||level>=2)return false;
  level++;n=0;avg=33;return true
 }}
}
