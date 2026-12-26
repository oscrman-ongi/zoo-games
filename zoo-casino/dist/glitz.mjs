// Stage lighting shared by the three tables: an LED wall, moving heads,
// fireworks, confetti and a frame of running bulbs. A game only names the mood;
// everything here is decoration and never touches a rule or a result.
import {T,PI,TAU} from './sculpt.mjs';
import {clamp} from './rules.mjs';
import {noise} from './sets.mjs';
import {$} from './ui.mjs';
const {sin,cos,exp,max,min}=Math,calm=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const keys=['idle','tense','hot','win','jack','lose'];
const paint={idle:[0xff4f9a,0x5ab8ff,0xffc04a],tense:[0xff2038,0xff5a20,0xff2038],hot:[0xffd23a,0xff4a7a,0x4fe0ff],win:[0xffd45a,0xffffff,0xff9a2e],jack:[0xff4a4a,0x4aff9a,0x5a8cff],lose:[0x3a5cc0,0x40408a,0x3a5cc0]};
const wall=`varying vec2 u;uniform float t,asp,vip;uniform vec2 eye;uniform float idle,tense,hot,win,jack,lose;
 float h1(float n){return fract(sin(n*91.7)*4375.5);}
 vec3 hue(float x){return clamp(abs(fract(x+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}
 void main(){vec2 p=(u-.5)*vec2(asp,1.);float N=46.;vec2 g=(floor(p*N)+.5)/N,q=g-eye;float dotk=smoothstep(.5,.24,length(fract(p*N)-.5));
  float r=length(q),a=atan(q.y,q.x);vec3 c=vec3(0.);
  float w=.5+.5*sin(g.x*5.+t*.9+2.*sin(g.y*4.+t*.6));
  c+=idle*(1.-vip)*(mix(vec3(.55,.04,.3),vec3(.08,.16,.62),w)*.5+vec3(.9,.5,.12)*step(g.y+.5,.10+.16*h1(floor(g.x*12.)+floor(t*5.)*7.))*.55);
  float ring=step(.35,sin(r*26.+t*13.));c+=tense*mix(vec3(.12,0.,.03),vec3(1.1,.06,.1),ring)*(.55+.45*sin(t*9.));
  c+=hot*(.35+.75*step(.2,sin(r*22.-t*15.)))*hue(r*.7-t*.6);
  float ray=smoothstep(-.1,.25,sin(a*14.+t*2.2));c+=win*(mix(vec3(.62,.05,.12),vec3(1.35,.82,.2),ray)*(1.15-.5*r)+vec3(1.,.9,.6)*step(.93,h1(dot(floor(g*N),vec2(1.,57.))+floor(t*7.)))*.9);
  c+=jack*(.3+1.05*ray)*hue(a/6.283*2.+r*.8-t*.8)*1.15;
  c+=lose*vec3(.05,.1,.34)*(.5+.5*step(.72,h1(floor(g.x*N)*3.1+1.))*step(.5,fract(g.y*1.6+t*.35+h1(floor(g.x*N)))));
  float edge=smoothstep(0.,.06,u.y)*smoothstep(0.,.05,1.-u.y),power=clamp(max(max(c.r,c.g),c.b),0.,1.);
  gl_FragColor=vec4(c*dotk*edge+c*.16,mix(1.,power*edge,vip));}`;
export function glitz(scene,{x=0,y=2,z=-4,w=12,h=6,eye=[0,0],head=y+h*.55,reach=7,front=[x,y-h*.5,z*.4,w*.45,h*1.1,3],unit=1,vip=false}){
 const root=new T.Group();scene.add(root);const still=o=>{o.raycast=()=>{};o.castShadow=o.receiveShadow=false;o.frustumCulled=false;root.add(o);return o};
 const U={t:{value:0},asp:{value:w/h},vip:{value:+vip},eye:{value:new T.Vector2(...eye)}};for(const k of keys)U[k]={value:0};
 const screen=still(new T.Mesh(new T.PlaneGeometry(w,h),new T.ShaderMaterial({uniforms:U,transparent:vip,depthWrite:!vip,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:wall})));screen.position.set(x,y,z);
 // Moving heads: soft cones that fade towards the floor.
 const N=8,heads=Array.from({length:N},(_,i)=>{const m=new T.ShaderMaterial({uniforms:{k:{value:0},c:{value:new T.Color()}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,
   vertexShader:'varying vec2 q;varying vec3 n,e;void main(){q=uv;vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
   fragmentShader:'varying vec2 q;varying vec3 n,e;uniform float k;uniform vec3 c;void main(){gl_FragColor=vec4(c*k*pow(abs(dot(normalize(n),normalize(e))),1.8)*pow(q.y,1.25),1.);}'});
  const geo=new T.CylinderGeometry(.05*unit,.62*unit,reach,20,1,true);geo.translate(0,-reach/2,0);const o=still(new T.Mesh(geo,m));o.position.set(x+(i-(N-1)/2)*min(w,17)*.105,head,z+.35*unit);return {o,m}});
 const B=7,P=54,shells=Array.from({length:B},(_,i)=>{const pos=new Float32Array(P*3),g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(pos,3));const m=new T.PointsMaterial({color:0xffffff,size:.085*unit,transparent:true,fog:false,depthWrite:false,blending:T.AdditiveBlending}),o=still(new T.Points(g,m));o.visible=false;return {o,m,g,pos}});
 const C=170,paper=still(new T.InstancedMesh(new T.PlaneGeometry(.075*unit,.12*unit),new T.MeshBasicMaterial({side:T.DoubleSide}),C)),tint=new T.Color();for(let i=0;i<C;i++)paper.setColorAt(i,tint.setHSL(noise(i),.95,.6));paper.visible=false;
 const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=new T.Vector3(),K=new T.Vector3(1,1,1);let mode='idle',since=0,last=null,shot=0;
 return {get mode(){return mode},get age(){return since},tick(t,next='idle',power=1){
  let dt=last===null?0:t-last;if(dt<0||dt>1){dt=0;for(const k of keys)U[k].value=+(k===next)}last=t;if(next!==mode){mode=next;since=0;shot++}else since+=dt;
  const quiet=calm(),clock=quiet?0:t,party=mode==='win'||mode==='jack';U.t.value=clock%600;const fade=1-exp(-dt*(party?14:5));for(const k of keys)U[k].value+=((k===mode?k==='idle'?.75:power:0)-U[k].value)*fade;
  const speed={idle:.5,tense:1.2,hot:3,win:2.4,jack:3.4,lose:.3}[mode],cols=paint[mode],beam={idle:.10,tense:.24,hot:.34,win:.3,jack:.42,lose:.07}[mode];
  heads.forEach(({o,m},i)=>{const s=i%2?1:-1;o.rotation.set((mode==='tense'?-.5:-.32)+.2*sin(clock*speed*.8+i*1.3),0,(mode==='tense'?-(i-(N-1)/2)*.13:.42*s*sin(clock*speed+i*.9)));mode==='jack'&&!quiet?tint.setHSL((clock*.7+i/N)%1,1,.6):tint.setHex(cols[i%3]);m.uniforms.c.value.lerp(tint,min(1,fade*1.4+.02));m.uniforms.k.value+=(beam*(party&&!quiet?.7+.3*sin(t*16+i*2):1)*power-m.uniforms.k.value)*min(1,fade*1.6+.02)});
  shells.forEach((b,i)=>{const gap=mode==='jack'?1.9:2.8,at=since-i*(mode==='jack'?.27:.4)-.08,go=party&&!quiet&&at>0&&i<(power>=1?B:3)&&since<(mode==='jack'?8:4.6);b.o.visible=false;if(!go)return;const u=at%gap,lap=(at/gap|0)+shot*3;if(u>1.7)return;b.o.visible=true;
   const cx=x+(noise(i*7+lap)-.5)*min(w,17)*.62,cy=y+h*(.02+.4*noise(i*3+lap*5)),cz=z+.7*unit,r=unit*(1.0+.7*noise(i+lap))*(1-exp(-u*3.2));for(let j=0;j<P;j++){const a=j*2.4,q=1-2*(j+.5)/P,s=Math.sqrt(1-q*q);b.pos[j*3]=cx+cos(a)*s*r;b.pos[j*3+1]=cy+q*r-.42*unit*u*u;b.pos[j*3+2]=cz+sin(a)*s*r*.5}b.g.attributes.position.needsUpdate=true;b.m.color.setHSL(noise(i*5+lap),1,.62).multiplyScalar(2.1);b.m.opacity=1-clamp((u-.6)/1.1)});
  const fall=mode==='jack'?9:5;paper.visible=party&&!quiet&&since<fall;if(paper.visible){const [fx,fy,fz,fw,fh,fd]=front,n=power>=1?C:C*.5|0;for(let i=0;i<C;i++){const v=(.42+.3*noise(i+30))*fh*.42,d=since-noise(i+70)*1.8,yy=fh-d*v,on=i<n&&d>0&&yy>0;K.setScalar(on?1:0);paper.setMatrixAt(i,M.compose(V.set(fx+(noise(i)-.5)*fw+.15*unit*sin(t*2+i),fy+yy,fz+(noise(i+50)-.5)*fd),Q.setFromEuler(E.set(t*3*v+i,t*2+i,i)),K))}paper.instanceMatrix.needsUpdate=true}
 }}
}
// Bulbs run round the edge of the screen, faster as the stakes rise.
let frame,shown='',at='';
export function marquee(mode=''){
 if(!mode&&!shown)return;
 const v=mode&&$('view').getBoundingClientRect(),o=mode&&$('game').getBoundingClientRect(),place=mode?Math.round(Math.max(v.top,!$('hud')||!$('play').contains($('view'))?0:$('hud').getBoundingClientRect().bottom)-o.top)+'px '+Math.round(o.right-v.right)+'px '+Math.round(o.bottom-v.bottom)+'px '+Math.round(v.left-o.left)+'px':'';
 if(mode===shown&&place===at)return;shown=mode;at=place;if(!frame){frame=document.createElement('div');frame.id='marquee';frame.innerHTML='<i></i><i></i><i></i><i></i><b></b>';$('game').append(frame)}
 frame.style.inset=place;frame.className=mode;frame.hidden=!mode
}
// One bright frame when something lands. Kept soft and single: it never strobes.
export function flare(kind='gold'){if(calm()||!frame)return;const b=frame.lastChild;b.className='';void b.offsetWidth;b.className=kind}
