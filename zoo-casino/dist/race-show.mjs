// The night show round the race course: fire along the rails, light running up
// the lanes, a wall of bulbs over the stand, sparks, camera flashes and the
// podium. All of it is decoration; nothing here knows a rule or an odds figure.
import {T,PI,vec,group,mesh,mat,light,box,ball,cyl,gold} from './sculpt.mjs';
import {noise,board} from './sets.mjs';
const {sin,exp,max,min,floor,ceil,abs}=Math,clamp=(v,a=0,b=1)=>min(b,max(a,v));
const glow={transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide};
const hash='float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}';
export function raceShow(scene,{half,length,colors,far,near}){
 const still=o=>{o.raycast=()=>{};o.castShadow=o.receiveShadow=false;o.frustumCulled=false;scene.add(o);return o},t0={value:0};
 // Flames: one draw call of upright cards that always face the lens.
 const J=30,STEP=2.7,WRAP=J/2*STEP,flame=new T.InstancedBufferGeometry(),sheet=new T.PlaneGeometry(1,1);sheet.translate(0,.5,0);flame.index=sheet.index;flame.setAttribute('position',sheet.attributes.position);flame.setAttribute('uv',sheet.attributes.uv);
 const place=new T.InstancedBufferAttribute(new Float32Array(J*4),4);flame.setAttribute('place',place);flame.instanceCount=J;
 const fire=still(new T.Mesh(flame,new T.ShaderMaterial({...glow,uniforms:{t:t0},vertexShader:'attribute vec4 place;varying vec2 u;varying float k,s;void main(){u=uv;k=place.w;s=place.x*3.7+place.z*1.3;vec4 p=viewMatrix*vec4(place.xyz,1.);k*=smoothstep(1.6,4.2,-p.z);vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz;p.xyz+=up*position.y*(.5+3.0*k)+vec3(position.x*(.75+.65*k),0.,0.);gl_Position=k<.02?vec4(2.,2.,2.,1.):projectionMatrix*p;}',
  fragmentShader:hash+'varying vec2 u;varying float k,s;uniform float t;void main(){vec2 p=u;float w=n(vec2(p.x*3.+s,p.y*3.2-t*5.5))*.65+n(vec2(p.x*7.+s,p.y*7.-t*9.))*.35;float x=abs(p.x-.5+(w-.5)*.55*p.y)*2.;float body=(1.-p.y)*1.25-x*(1.05+p.y)+(w-.5)*.9;float a=smoothstep(0.,.45,body)*smoothstep(0.,.06,p.y)*smoothstep(1.,.75,p.y);vec3 c=mix(vec3(1.5,.16,.02),vec3(2.4,.95,.14),smoothstep(.12,.6,body));c=mix(c,vec3(2.6,2.1,1.1),smoothstep(.62,1.15,body));gl_FragColor=vec4(c*a*min(1.,k*2.)*mix(1.,.62,smoothstep(.9,1.9,k)),1.);}'})));
 // Arrows of light run up the lanes, brighter with every furlong.
 const L={t:t0,power:{value:0},tone:{value:new T.Color(0x39d6ff)},tone2:{value:new T.Color(0xff3f9f)},run:{value:0},wide:{value:half},party:{value:0}};
 const lanes=still(new T.Mesh(new T.PlaneGeometry(half*2+.5,46,1,1),new T.ShaderMaterial({...glow,uniforms:L,vertexShader:'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'varying vec3 w;uniform float t,power,run,wide,party;uniform vec3 tone,tone2;vec3 hue(float x){return clamp(abs(fract(x+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}void main(){float l=(w.x+wide)/(wide*2.)*5.,f=abs(fract(l)-.5);float line=smoothstep(.455,.49,f);float z=w.z-run;float v=fract(z/3.2+f*.55);float arrow=smoothstep(.0,.05,v)*smoothstep(.2,.12,v)*smoothstep(.42,.36,f);float sweep=.35+.65*pow(.5+.5*sin(w.z*.42-t*7.),3.);vec3 a=mix(tone,tone2,.5+.5*sin(w.z*.16-t*1.7));a=mix(a,hue(w.z*.045-t*.7),party);float edge=smoothstep(23.,15.,abs(w.z-cameraPosition.z));gl_FragColor=vec4(a*(line*1.5*sweep+arrow*.62)*power*edge,1.);}'})));lanes.rotation.x=-PI/2;lanes.position.y=.034;
 // The bulb wall above the back row.
 const face=document.createElement('canvas');face.width=1024;face.height=96;const ink=face.getContext('2d'),words=new T.CanvasTexture(face);words.wrapS=T.RepeatWrapping;words.colorSpace=T.SRGBColorSpace;let said='';
 const W={t:t0,map:{value:words},run:{value:0},hot:{value:0}},WALL=52,TALL=2.05,REP=22;
 const wall=still(new T.Mesh(new T.PlaneGeometry(WALL,TALL),new T.ShaderMaterial({uniforms:W,vertexShader:'varying vec2 u;varying float z;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);z=p.z;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'varying vec2 u;varying float z;uniform float t,run,hot;uniform sampler2D map;vec3 hue(float x){return clamp(abs(fract(x+vec3(0.,.667,.333))*6.-3.)-1.,0.,1.);}void main(){vec2 g=vec2(z*13.,u.y*27.),q=(floor(g)+.5)/vec2(13.,27.);float d=smoothstep(.52,.3,length(fract(g)-.5));vec3 m=texture2D(map,vec2(q.x/'+REP+'.+run,q.y)).rgb;float wave=.5+.5*sin(q.x*.9-t*6.+sin(q.y*5.));vec3 back=mix(vec3(.05,.01,.12),mix(vec3(.5,.04,.12),hue(q.x*.05-t*.5)*.5,hot),wave*(.35+.4*hot));float bar=step(.92,q.y)+step(q.y,.08);gl_FragColor=vec4((m*1.55+back+bar*hue(q.x*.06-t*1.2)*1.2)*d+back*.25,1.);}'})));wall.rotation.y=-PI/2;wall.position.set(11.15,6.05,0);
 function say(text,color='#ffe14d'){if(text+color===said)return;said=text+color;ink.fillStyle='#000';ink.fillRect(0,0,1024,96);ink.fillStyle=color;ink.textBaseline='middle';ink.textAlign='center';let px=74;ink.font='900 '+px+'px "Hiragino Sans","Noto Sans CJK JP",sans-serif';const wide=ink.measureText(text).width;if(wide>980){px*=980/wide;ink.font='900 '+px+'px "Hiragino Sans","Noto Sans CJK JP",sans-serif'}ink.fillText(text,512,50);words.needsUpdate=true}
 // A tail of light behind every runner, in that runner's colour.
 const R=colors.length,tail=new T.PlaneGeometry(1,1);tail.translate(-.5,0,0);const tails=still(new T.InstancedMesh(tail,new T.ShaderMaterial({...glow,uniforms:{t:t0},vertexShader:'varying vec2 u;varying vec3 c;varying float s;void main(){u=uv;c=instanceColor;s=float(gl_InstanceID)*3.1;gl_Position=projectionMatrix*viewMatrix*instanceMatrix*vec4(position,1.);}',
  fragmentShader:hash+'varying vec2 u;varying vec3 c;varying float s;uniform float t;void main(){float f=u.x*u.x;float r=n(vec2(u.x*2.4+t*7.+s,u.y*9.+s));float e=smoothstep(0.,.22,u.y)*smoothstep(1.,.78,u.y);gl_FragColor=vec4(c*f*e*(.25+1.5*smoothstep(.45,.95,r)),1.);}'}),R*2)),tint=colors.map(c=>new T.Color(c)),C=new T.Color(),M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=vec(),K=vec();
 for(let i=0;i<R*2;i++){tails.setColorAt(i,tint[i%R]);tails.setMatrixAt(i,M.makeScale(0,0,0))}
 // Photographers in the stand.
 const F=110,spots=new Float32Array(F*3),seeds=new Float32Array(F);for(let i=0;i<F;i++){const r=floor(noise(i)*7);spots.set([4.75+r*.88,1.15+r*.6,(noise(i+300)-.5)*34],i*3);seeds[i]=noise(i+77)}
 const flashGeo=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(spots,3)).setAttribute('seed',new T.BufferAttribute(seeds,1)),press={t:t0,rate:{value:0}};
 const flashes=still(new T.Points(flashGeo,new T.ShaderMaterial({...glow,uniforms:press,vertexShader:'attribute float seed;uniform float t,rate;varying float k;void main(){vec4 p=modelViewMatrix*vec4(position,1.);float c=t*1.7+seed*9.;k=step(1.-rate,fract(sin(floor(c)*91.7+seed*517.)*4375.5))*smoothstep(.22,0.,fract(c));gl_PointSize=k>0.?520./-p.z:0.;gl_Position=projectionMatrix*p;}',fragmentShader:'varying float k;void main(){vec2 q=gl_PointCoord-.5;float r=length(q),s=max(0.,1.-abs(q.x)*24.)*max(0.,1.-abs(q.y)*2.)+max(0.,1.-abs(q.y)*24.)*max(0.,1.-abs(q.x)*2.);gl_FragColor=vec4(vec3(1.8,1.9,2.2)*k*(smoothstep(.2,0.,r)*1.6+s),1.);}'})));
 // Sparks: a ring of reusable bursts, thrown entirely by the vertex shader.
 const S=70,dir=new Float32Array(S*3),rnd=new Float32Array(S);for(let i=0;i<S;i++){const a=i*2.4,q=1-2*(i+.5)/S,s=Math.sqrt(1-q*q);dir.set([Math.cos(a)*s,abs(q)*1.25+.15,sin(a)*s],i*3);rnd[i]=noise(i+9)}
 const sparkGeo=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(dir,3)).setAttribute('r',new T.BufferAttribute(rnd,1)),sparks=Array.from({length:8},()=>{const u={age:{value:9},c:{value:new T.Color()},force:{value:1}},o=still(new T.Points(sparkGeo,new T.ShaderMaterial({...glow,uniforms:u,vertexShader:'attribute float r;uniform float age,force;varying float k;void main(){vec3 v=position*(1.6+3.4*r)*force;vec3 q=v*(1.-exp(-age*2.6))/2.6;q.y-=2.6*age*age;vec4 p=modelViewMatrix*vec4(q,1.);k=clamp(1.-age/(.7+.6*r),0.,1.);gl_PointSize=(30.+60.*r)*(.4+.6*k)*force/-p.z;gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c;varying float k;void main(){float d=smoothstep(.5,0.,length(gl_PointCoord-.5));gl_FragColor=vec4((c*1.5+vec3(1.)*d*k)*d*k,1.);}'})));o.visible=false;return {o,u,at:-9}});let turn=0;
 const burst=(t,x,y,z,color=0xffd45a,force=1)=>{const b=sparks[turn++%sparks.length];b.at=t;b.o.position.set(x,y,z);b.u.c.value.set(color);b.u.force.value=force};
 // The podium waits by the post; behind it a wheel of golden rays turns.
 const stand=group(scene,0,0,length),steps=[[0,.62,1],[-1.42,.4,2],[1.42,.24,3]];
 for(const [z,h,n] of steps){box(stand,mat([0,0xd8a83c,0xb9c0cc,0xb87a4c][n],.35,.35),-1.9,h/2,z,1.25,h,1.36,.05);box(stand,mat(0x7c1024,.6),-1.9,h+.012,z,1.12,.03,1.24);board(stand,String(n),-2.54,h/2,z,.42,min(.42,h*.9),{bg:'#fff6da',ink:'#7c1020',edge:''}).rotation.y=-PI/2}
 const rays=still(new T.Mesh(new T.CircleGeometry(6.4,48),new T.ShaderMaterial({...glow,uniforms:{t:t0},vertexShader:'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float t;void main(){float r=length(u)*2.,a=atan(u.y,u.x);float k=smoothstep(.1,.5,sin(a*14.+t*.9));gl_FragColor=vec4((vec3(1.15,.62,.12)*k+vec3(.5,.2,.05))*(1.-smoothstep(.15,1.,r))*.85,1.);}'})));rays.rotation.y=-PI/2;rays.position.set(1.9,1.9,length);
 const crown=group(scene);crown.scale.setScalar(1.45);cyl(crown,gold,0,.05,0,.17,.1,.18);for(let i=0;i<6;i++){const a=i*PI/3,o=mesh(crown,new T.ConeGeometry(.055,.17,8),gold,.15*Math.cos(a),.17,.15*sin(a));ball(crown,light([0xff5a7a,0x6fe3ff][i%2],1.6),.155*Math.cos(a),.27,.155*sin(a),.028)}
 stand.visible=rays.visible=crown.visible=false;
 let run=0,last=0;const wrap=(z,c,w)=>z+w*ceil((c-w/2-z)/w),salvo=[];
 return {say,burst,steps,crown,dispose(){words.dispose()},
  // A salvo lights every jet at once: from `at`, `sec` long, `k` tall.
  salvo(at,sec,k=1,ripple=0){salvo.push([at,sec,k,ripple]);if(salvo.length>5)salvo.shift()},
  tail(i,x,y,z,len,k){const tall=y>.4?1:1.25;tails.setMatrixAt(i,M.compose(P.set(x,.05,z-.1),Q.setFromEuler(E.set(PI/2,0,PI/2)),K.set(len>.05?len:0,.9,1)));tails.setMatrixAt(i+R,M.compose(P.set(x,y+.78,z-.1),Q.setFromEuler(E.set(0,-PI/2,0)),K.set(len>.05?len*.85:0,tall,1)));for(const j of [i,i+R])tails.setColorAt(j,C.copy(tint[i]).multiplyScalar(k));tails.instanceMatrix.needsUpdate=tails.instanceColor.needsUpdate=true},
  podium(on){stand.visible=rays.visible=on},
  // zc: the point the lens follows. lead: the leader's z, or null.
  tick(t,zc,{hot=0,power=.4,speed=0,lead=null,both=false,press:rate=0,party=0,quiet=false}){
   const dt=clamp(t-last,0,.1);last=t;t0.value=quiet?0:t%600;run+=dt*speed;L.run.value=run;L.power.value+=(power-L.power.value)*min(1,dt*5);L.party.value+=(party-L.party.value)*min(1,dt*4);L.tone.value.lerp(C.set(hot>.5?0xff7a1e:0x39d6ff),min(1,dt*4));lanes.position.z=wall.position.z=flashes.position.z=zc;
   // World z decides the letters, so keep the text still in the world and scroll it slowly.
   W.run.value=-t*(quiet?0:.035+.05*hot);W.hot.value=max(hot,party);press.rate.value=quiet?0:rate;
   for(let i=0;i<J;i++){const s=i%2,z=wrap((i>>1)*STEP,zc,WRAP);let k=0;
    for(const [at,sec,tall,ripple] of salvo){const u=t-at-ripple*abs(z-zc);if(u>0&&u<sec)k=max(k,tall*min(1,u*9)*min(1,(sec-u)*3.2))}
    if(lead!==null&&!quiet){k=max(k,(.32+.62*hot)*exp(-(((z-lead-.4)/1.7)**2)));if(hot>.2)k=max(k,.3*hot*(.6+.4*sin(t*5+i*1.9)))}
    if(!s&&!both)k=0;place.array.set([s?far:near,.0,z,quiet?min(k,.35):k*(.88+.12*sin(t*31+i*7))],i*4)}
   place.needsUpdate=true;
   for(const b of sparks){const u=t-b.at;b.o.visible=u>=0&&u<1.3;b.u.age.value=u}
  }}
}
