// 漁船オフ | offshore set. All art generated locally, static props batched by vessel.
import {applyBuyerVessel,createBuyerTravel} from "./buyer-vessel.mjs?v=26";
import {DECK_SECTIONS,deckWidth} from "./deck-targets.mjs";
import {createSwellClock,createSwellCrest} from "./ambient-swell.mjs";
import {seaHeight,seaHeightGLSL,breakerGLSL} from "./sea-state.mjs";
import {createKrakenHelm,krakenLaneX,krakenWater} from "./kraken-helm.mjs?v=21";
import {createKrakenStrikes} from "./kraken-strikes.mjs?v=26";
import {flareCorsairPose,battleCorsairPose,corsairAttitude} from "./pirate-travel.mjs?v=41";
import {createPirateRig} from "./pirate-rig.mjs?v=42";
export function createWorld(T){
 const scene=new T.Scene(),boat=new T.Group(),pirate=new T.Group(),tentacles=new T.Group();
 scene.add(boat,pirate,tentacles);
 let sinking=0,software=false,lastCombat=null,lastWorldTime=-1;
 function setSoftware(value){software=!!value;}
 function setSinking(p){sinking=Math.max(0,Math.min(1,Number(p)||0))}
 const pi=Math.PI,tau=2*pi,S=Math.sin,C=Math.cos,V=(...a)=>new T.Vector3(...a),clamp=x=>Math.min(1,Math.max(0,x));
 let seed=16429;function rand(){return (seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296}
 const hemi=new T.HemisphereLight(0xd7eeff,0x9fb6bc,1.72),key=new T.DirectionalLight(0xffedce,2.1);
 key.position.set(-44,49,-25);scene.add(hemi,key);scene.fog=new T.FogExp2(0xb8e9ec,.0062);
 const noiseData=new Uint8Array(256*256*4);
 for(let i=0;i<noiseData.length;i++) noiseData[i]=rand()*256;
 const tex=new T.DataTexture(noiseData,256,256,T.RGBAFormat);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.minFilter=T.LinearMipMapLinearFilter||T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 // xyz is the flare head. The sign of w selects the light colour.
 const signal=scene.userData.signal=new T.Vector4(0,0,0,0);
 const un={signal:{value:signal},time:{value:0},storm:{value:.8},lightning:{value:0},night:{value:0},pirateWake:{value:new T.Vector3(0,0,0)},noiseMap:{value:tex},swell:{value:new T.Vector4()},shipWake:{value:new T.Vector4()}};
 const shader=(geometry,vert,frag)=>{let m=new T.Mesh(geometry,new T.ShaderMaterial({uniforms:un,vertexShader:vert,fragmentShader:frag,side:T.DoubleSide}));scene.add(m);return m};
 const swellClock=createSwellClock(),swellCrest=createSwellCrest(T,scene),krakenHelm=createKrakenHelm();
 const common=`
  uniform float time,storm,lightning,night;
  uniform sampler2D noiseMap;
  varying vec3 P;
  const vec3 sun=vec3(-.497,.273,-.824);
  float wNoise(vec2 p){return texture2D(noiseMap,p/256.).r;}
  float billow(vec2 p){return wNoise(p)*.52+wNoise(p*2.24)*.27+wNoise(p*5.5)*.14+wNoise(p*11.5)*.07;}
  vec3 horizon(){return mix(vec3(.37,.44,.49),vec3(.17,.224,.28),storm)+lightning*.12;}
 `;
 const sky=shader(new T.SphereGeometry(220,52,24),`
  varying vec3 P;
  void main(){P=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position.z=gl_Position.w;}
 `,common+`
  void main(){
   vec3 d=normalize(P);float h=max(d.y,0.0),sunDot=max(dot(d,sun),0.);
   vec3 base=mix(horizon(),mix(vec3(.08,.13,.18),vec3(.012,.028,.05),storm),1.-exp(-h*3.55));
   vec2 p=d.xz*3.3/(h+.063)+vec2(.15,-.2)*time;
   float n=billow(p+billow(p*.11)*5.3),density=smoothstep(.27,.67,n);
   vec3 cloud=mix(vec3(.104,.139,.162),vec3(.026,.038,.059),smoothstep(.48,.83,n));
   vec3 col=mix(base,cloud,density*smoothstep(.006,.127,h));
   float breakLight=exp(-pow((d.y-.14)*3.7,2.0))*(.13+pow(sunDot,8.)*.87)*(.40-.25*storm);
   col+=vec3(.46,.45,.39)*breakLight+vec3(.56,.69,1.)*lightning*(.14+n*.4);
   col=mix(col,col*vec3(.076,.16,.32)+vec3(.002,.006,.017),night);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`);
 sky.renderOrder=8;sky.material.depthWrite=false;sky.material.side=T.BackSide;
 const sheet=new T.PlaneGeometry(2,2,160,160);sheet.rotateX(-pi/2);
 const pts=sheet.getAttribute('position');for(let i=0;i<pts.count;i++){let spread=x=>x*(19+184*x*x);pts.setXYZ(i,spread(pts.getX(i)),0,spread(pts.getZ(i)))}
 const ocean=shader(sheet,`
  uniform float time,storm,lightning;
  uniform vec4 swell;
  varying vec3 P;
  ${seaHeightGLSL}
  ${breakerGLSL}
  void main(){
   vec2 w=position.xz;
   P=vec3(w.x,seaHeightAt(w,time,storm)+breakerAt(w,swell),w.y);
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
  }`,common+`
  uniform vec3 pirateWake;
  uniform vec4 signal;
  uniform vec4 shipWake;
  uniform vec4 swell;
  ${breakerGLSL}
  void main(){
   vec2 p=P.xz-vec2(0.,time*12.);
   float dist=length(P.xz);
   vec2 ripple=(texture2D(noiseMap,p*vec2(1.45,4.1)/256.).rg-.5)*.35+(texture2D(noiseMap,(p*vec2(5.,15.)+time*1.6)/256.).rg-.5)*.21;
   vec3 facetN=normalize(cross(dFdx(P),dFdy(P)));facetN*=sign(facetN.y);
   vec3 N=normalize(facetN+vec3(ripple.x*.78,0.,ripple.y*.78));
   vec3 view=normalize(cameraPosition-P);float fr=pow(1.-clamp(dot(view,N),0.,1.),3.);
   vec3 r=reflect(-view,N);
   vec3 water=mix(vec3(.009,.041,.075),vec3(.017,.19,.219),.34+.28*sin(p.x*.093+p.y*.137)+.32*P.y+.32*wNoise(p*.46));
   water=mix(water,vec3(.008,.033,.053),.62*storm);
   vec3 col=mix(water,mix(horizon(),vec3(.038,.073,.102),smoothstep(.0,.44,r.y)),fr*.72);
   col+=vec3(.64,.72,.85)*pow(max(dot(r,sun),0.),32.)*(.16+lightning*.78);
   vec2 delta=P.xz-shipWake.xy;
   float hsin=sin(shipWake.z),hcos=cos(shipWake.z);
   vec2 wakeLocal=vec2(hcos*delta.x-hsin*delta.y,hsin*delta.x+hcos*delta.y);
   float z=wakeLocal.y+8.2;
   // The stern trail bends back into the world heading as its bubbles age.
   float wx=abs(wakeLocal.x+.34*shipWake.w*hsin*max(0.,wakeLocal.y-4.));
   float w=abs(wx-(1.55+min(max(z,0.),5.)*.263+max(z-5.,0.)*.22));
   float foam=exp(-w*.98)*smoothstep(.2,3.,z)+.75*exp(-wx*.27)*(1.-smoothstep(4.,13.,abs(z-17.)));
   vec2 pp=P.xz-pirateWake.xy;
   foam+=pirateWake.z*exp(-length(pp*vec2(.18,.28)))*.66;
   float n=billow(p*vec2(2.75,1.23)+sin(p.yx*.72)*.43);
   float rise=smoothstep(-.37,.37,P.y);
   float crest=smoothstep(.62-.05*storm,.87,n)*rise*(.53+storm*.32);
   crest+=.15*smoothstep(.54,.84,wNoise(p*vec2(6.5,1.7))) * rise;
   // Broken foam rides the same curved front as the broader swell below.
   float front=P.z-breakerCenter(P.xz,swell);
   float bubble=billow(vec2(P.x*1.48-time*.85,front*3.1-time*1.58));
   float thin=exp(-abs(front-.23)*(2.72+1.8*(1.-bubble)));
   float spill=exp(-abs(front-.91)*1.2)*smoothstep(.72,.91,bubble)*.38;
   crest+=(thin*.92*smoothstep(.46,.74,bubble)+spill)*smoothstep(.21,1.45,swell.z)*(1.-smoothstep(7.5,17.3,abs(P.x)));
   col=mix(col,mix(vec3(.78,.977,1.),vec3(.47,.61,.68),storm),clamp(crest+smoothstep(.66,1.04,n+foam*.78),0.,1.));
   col=mix(col,horizon(),smoothstep(15.,145.,dist)*.985);
   if(abs(signal.w)>.001){
    // The long reflection follows the bearing, broken up by actual swell
    // normals, so a moving wave lights up instead of a stationary decal.
    vec2 toLight=signal.xz-cameraPosition.xz;
    vec2 axis=toLight/max(.001,length(toLight)),q=P.xz-cameraPosition.xz;
    float along=dot(axis,q);
    float side=dot(q,vec2(-axis.y,axis.x))/(.46+max(0.,along)*.108);
    float glint=pow(max(0.,dot(r,normalize(signal.xyz-P))),18.);
    float streak=exp(-side*side)*smoothstep(0.,2.,along)*(1.-smoothstep(14.,48.,along));
    vec3 tint=signal.w<0.?vec3(.44,.18,1.):vec3(1.,.134,.018);
    col+=tint*abs(signal.w)*streak*(.17+glint*2.4+.46*smoothstep(.07,.20,ripple.y));
   }
   col=mix(col,col*vec3(.076,.16,.32)+vec3(.002,.006,.017),night);
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`);
 ocean.frustumCulled=false;
 // Merge the solid geometry, preserving per-vertex color, smooth and hard normals.
 const colors=new Map(),up=V(0,1,0),boxG=new T.BoxGeometry(),ballG=new T.SphereGeometry(1,9,6),pipeG=new T.CylinderGeometry(1,1,1,8);
 function batch(){
  const a=[],b=[],c=[],ids=[],pt=V(),norm=V(),m=new T.Matrix4(),nor=new T.Matrix3();
  function color(h){if(!colors.has(h))colors.set(h,new T.Color(h));return colors.get(h)}
  function add(g,h,x,y,z,w=1,u=1,d=1,q=new T.Quaternion()){
    const offset=a.length/3,cc=color(h);m.compose(V(x,y,z),q,V(w,u,d));nor.getNormalMatrix(m);
    let {position:p,normal:n}=g.attributes;
    for(let i=0;i<p.count;i++){pt.fromBufferAttribute(p,i).applyMatrix4(m);norm.fromBufferAttribute(n,i).applyNormalMatrix(nor);a.push(pt.x,pt.y,pt.z);b.push(norm.x,norm.y,norm.z);c.push(cc.r,cc.g,cc.b)}
    if(g.index)for(let i=0;i<g.index.count;i++)ids.push(offset+g.index.getX(i));else for(let i=0;i<p.count;i++)ids.push(offset+i)
  }
  function rod(h,r,A,B){let p=V(...A),f=V(...B).sub(p),l=f.length();if(!l)return; p.addScaledVector(f,.5);add(pipeG,h,p.x,p.y,p.z,r,l,r,new T.Quaternion().setFromUnitVectors(up,f.normalize()))}
  function tri(h,A,B,D){
   const o=a.length/3,cc=color(h),v=V(...B).sub(V(...A)).cross(V(...D).sub(V(...A))).normalize();ids.push(o,o+1,o+2);a.push(...A,...B,...D);for(let i=0;i<3;i++){b.push(v.x,v.y,v.z);c.push(cc.r,cc.g,cc.b)}
  }
  function quad(h,A,B,D,E){tri(h,A,B,D);tri(h,D,E,A)}
  function done(parent){
   let g=new T.BufferGeometry();for(const [k,x] of [['position',a],['normal',b],['color',c]])g.setAttribute(k,new T.Float32BufferAttribute(x,3));g.setIndex(ids);
   let mesh=new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));parent.add(mesh);return mesh
  }
  return {add,box:(...v)=>add(boxG,...v),ball:(...v)=>add(ballG,...v),rod,quad,tri,done}
 }
 const B=batch(),{rod,ball,box,quad}=B,iv=0xf5f0dc,navy=0x173652,red=0xed4a23,mint=0x2a9494,metal=0xbac9cb,black=0x122536,wood=0xa56838;
 const sections=DECK_SECTIONS,width=deckWidth;
 for(let j=0;j<66;j++){
  let z=-7.94+j*.228,Z=z+.225,w=width(z),W=width(Z);
  quad([0xab825d,0xae8666,0xba9271,0xa77b5a][j%4],[-w,0,z],[-W,0,Z],[W,0,Z],[w,0,z]);
  for(let k=0;k<4;k++){let x=rand()*(w*1.75)-w*.88;let zz=z+.038+k*.045;quad(0x956a49,[x,.002,zz],[x,.002,zz+.004],[x+.13,.002,zz+.004],[x+.1,.002,zz])}
  if(j%3==0)for(let side of [-1,1])ball(black,side*(w-.25),.002,z+.06,.018,.006,.018)
 }
 box(navy,0,-.09,.45,4.99,.14,13);
 function rail(x,z,X,Z){
   const face=(h,y,Y,k,K)=>quad(h,[x*k,y,z],[X*k,y,Z],[X*K,Y,Z],[x*K,Y,z]);
   face(navy,-1.46,-.42,.83,1);face(red,-.42,-.32,1,1);face(iv,-.32,.25,1,1);
   rod(mint,.072,[x,.23,z],[X,.23,Z]);rod(iv,.048,[x,.79,z],[X,.79,Z]);rod(metal,.021,[x,.5,z],[X,.5,Z]);rod(metal,.037,[x,.2,z],[x,.78,z]);rod(navy,.052,[x,.21,z],[x,.32,z])
 }
 for(const s of [-1,1]){
  for(let j=1;j<sections.length;j++){const [z,x]=sections[j-1],[Z,X]=sections[j];rail(x*s,z,X*s,Z)}
  rail(s*2.57,7.16,0,7.16);
  for(const z of [-5.49,-3.2,-.7,1.63,4.67,6.5]){
   box(0x935834,2.51*s,.012,z,.25,.024,.68);for(let j=0;j<6;j++)box(navy,2.51*s,.027,z-.25+j*.094,.16,.012,.032);
  }
  for(const z of [-6.4,1.2,5.8]){
   let x=(width(z)-.15)*s;box(black,x,.06,z,.26,.09,.45);rod(metal,.065,[x,.1,z],[x,.26,z]);rod(metal,.05,[x,.26,z-.22],[x,.26,z+.22]);
  }
  for(let j=0;j<6;j++){let z=-5.7+2.17*j;box(0xdab275,2.26*s,.004,z,.052,.008,1.9)}
 }
 // Equipment hatches, ice chests and landing net.
 for(const [x,z,w,d] of [[0,-4.19,1.8,1.83],[-.24,-.83,1.5,1.91],[.1,6.21,1.68,1.15]]){
  box(0x734422,x,.007,z,w+.1,.016,d+.1);box(0xd8b181,x,.02,z,w,.023,d);
  for(let i=-3;i<=3;i++)box(0xbd905c,x+i*w/8,.035,z,w/8-.009,.012,d-.09);
  for(const s of [-1,1])box(black,x+w*.29*s,.047,z+d*.48,.18,.013,.035);box(metal,x,.049,z-d*.364,.28,.02,.08)
 }
 function chest(x,z,w,d,y,h){box(black,x,.025,z,w+.07,.049,d+.07);box(h,x,y*.5,z,w,y,d);box(iv,x,y,z,w+.04,.075,d+.04);for(let s of [-1,1])box(navy,x+w*.31*s,y-.062,z+d*.5,.066,.14,.047)}
 chest(-2.29,-3.55,.84,1.23,.49,0x1880ab);chest(2.16,-2.18,.86,1.08,.46,red);chest(2.33,1.39,.77,1.52,.7,0x399b9c);
 box(wood,2.27,.77,1.33,.8,1.1/15,.91);
 for(let j=0;j<3;j++){let z=1.02+j*.26;ball(0x9fbfc2,2.2,.853,z,.247,.064,.075);ball(navy,2.05,.893,z+.024,.024,.017,.024);B.tri(mint,[2.38,.84,z],[2.58,.84,z-.09],[2.58,.84,z+.09])}
 for(let j=0;j<6;j++){B.add(new T.TorusGeometry(.39-.02*j,.034,6,24),0xe1bf83,-1.12,.044+j*.039,-5.99,1,1,1,new T.Quaternion().setFromAxisAngle(V(1,0,0),pi/2))}
 // Wheelhouse: open central door on the foredeck, cabinets along its walls.
 const aft=5.18,fore=3.01,bodyMid=4.10;
 box(navy,0,.047,bodyMid,2.25,.09,2.20);
 box(0x675442,0,.104,bodyMid,2.09,.026,2.12);
 for(let i=0;i<11;i++)box(0x82705b,0,.121,3.13+i*.18,1.98,.009,.075);
 box(navy,0,.55,aft,2.34,1.10,.16);box(iv,0,1.22,aft,2.34,.28,.17);
 box(0x296483,0,1.87,aft,2.20,.87,.14);box(iv,0,1.86,aft,.075,1.08,.17);
 for(const side of [-1,1]){
  box(navy,side*1.113,.30,bodyMid,.106,.62,2.35);
  box(iv,side*1.113,.93,bodyMid,.112,.67,2.35);
  box(mint,side*1.123,1.19,bodyMid,.135,.12,2.38);
  box(iv,side*.84,.67,fore,.66,1.36,.13);
  box(navy,side*.84,.33,fore-.02,.66,.64,.15);
  box(0x286476,side*.84,1.83,fore,.61,.95,.11);
  box(iv,side*.515,1.06,fore,.09,2.13,.15);
  for(const z of [3.56,4.66]){
   box(0x315a66,side*1.118,1.87,z,.089,.92,.99);
   box(0x518b90,side*1.173,2.16,z,.012,.045,.93);
  }
  for(const z of [3.06,4.11,5.17])box(iv,side*1.117,1.83,z,.139,1.1,.08);
  rod(iv,.045,[side*1.3,.02,2.75],[side*1.3,2.39,2.75]);
  rod(iv,.045,[side*1.3,.02,5.49],[side*1.3,2.39,5.49]);
  ball(side===1?0x15d3b8:red,side*1.23,2.65,3.12,.09,.12,.09);
  box(0x263c40,side*.85,.33,4.49,.31,.53,1.18);
  box(0x634e3c,side*.82,.598,4.49,.47,.087,1.26);
  box(0xc4a16a,side*.62,.64,4.47,.026,.047,1.24);
 }
 box(iv,0,2.26,fore,2.35,.34,.17);
 box(mint,0,2.091,fore-.027,1.08,.12,.19);
 box(0xdeb981,0,.07,fore-.03,.98,.14,.23);
 // Chart bench and amber interior lamps visible from the passage.
 box(0x533d2e,0,.78,4.97,1.18,.10,.37);
 box(0xdcd1a7,-.13,.836,4.95,.48,.015,.24);
 for(const side of [-1,1]){
  box(0x1c3334,side*.557,1.92,3.09,.12,.15,.14);
  box(0xffc477,side*.557,1.92,3.01,.07,.077,.043);
 }
 box(mint,0,2.413,4.13,2.82,.12,2.99);box(iv,0,2.528,4.13,2.9,.13,3.04);box(navy,0,2.733,4.52,.9,.26,.56);
 rod(iv,.096,[0,2.74,4.5],[0,4.89,4.5]);rod(iv,.075,[-1,3.6,4.5],[1,3.6,4.5]);rod(iv,.24,[0,3.,4.5],[0,3.27,4.5]);
 for(let s of [-1,1])rod(black,.012,[s,3.59,4.5],[s*1.23,4.64,4.5]);
 ball(red,0,4.98,4.5,.13,.13,.13);B.tri(red,[0,4.84,4.5],[0,4.35,4.5],[.89,4.48,5.07]);
 for(let i=0;i<8;i++)B.add(new T.TorusGeometry(.35,.079,8,6,tau/8),i%2?iv:red,.58,.75,5.36,1,1,1,new T.Quaternion().setFromAxisAngle(V(0,0,1),i*tau/8));
 // Warm occlusion and cast shadows baked onto the deck.
 function shade(x,z,w,d,y,s=.53){
  let X=x+w,D=z+d,G=0x805031;
  quad(G,[x,y,z],[x,y,D],[X,y,D],[X,y,z]);
  quad(G,[X,y,z],[X,y,D],[X+s,y,D+s*.57],[X+s,y,z+s*.57]);
  quad(G,[x,y,D],[x+s,y,D+s*.57],[X+s,y,D+s*.57],[X,y,D]);
 }
 shade(-2.73,-4.18,.89,1.27,.005,.39);shade(1.71,-2.76,.9,1.14,.005,.25);shade(1.92,.606,.79,1.59,.005,.13);
 shade(-1.19,2.93,2.39,2.39,.006,1.28);
 for(let j=3;j<10;j++){
  let z=sections[j][0];quad(0x966039,[-2.89,.009,z],[-2.89,.009,z+.065],[-2.22,.009,z+.45],[-2.22,.009,z+.39]);
  quad(0x966039,[-2.24,.009,z+.39],[-2.24,.009,z+2.09],[-2.19,.009,z+2.09],[-2.19,.009,z+.39])
 }
 const deckHull=B.done(boat);deckHull.userData.signalDeck=true;
 const split=[];
 for(const sign of [1,-1]){
   const b=new T.BufferGeometry(),d=deckHull.geometry,idx=d.index.array,p=d.attributes.position,ind=[];
   for(const name in d.attributes)b.setAttribute(name,d.attributes[name]);
   for(let j=0;j<idx.length;j+=3)if(sign*(p.getZ(idx[j])+p.getZ(idx[j+1])+p.getZ(idx[j+2]))>=0)ind.push(idx[j],idx[j+1],idx[j+2]);
   b.setIndex(ind);const m=new T.Mesh(b,deckHull.material);m.visible=false;boat.add(m);split.push(m);
 }
 // Sheet of aerated water that washes over the forward two thirds of the deck.
 const wash=new T.Mesh(new T.PlaneGeometry(5.7,13.8),new T.ShaderMaterial({
  uniforms:un,transparent:true,depthWrite:false,
  vertexShader:`varying vec2 U;void main(){U=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 U;uniform float time,storm;uniform vec4 swell;uniform sampler2D noiseMap;
   void main(){
    float x=(U.x-.5)*2.,z=U.y;
    float f=fract(time*.32),t=z+sin(x*2.)*.085-f*1.42+.21;
    float fizz=texture2D(noiseMap,vec2(x*.061+time*.062,z*.14-time*.23)).r;
    float froth=exp(-abs(t)*11.)*smoothstep(.27,.8,fizz);
    float wet=smoothstep(-.44,.0,t)*(1.-smoothstep(.04,.08,t));
    float h=1.-smoothstep(.28,.75,z);
    float g=abs(x)-smoothstep(-.055,.22,1.-z)*.83;
    float alpha=(.43*froth+.18*wet)*(.38+storm*.63)*smoothstep(-.1,.04,h)*(1.-smoothstep(0.,.09,g));
    gl_FragColor=vec4(mix(vec3(.1,.22,.25),vec3(.76,.91,1.),froth),alpha);
    #include <colorspace_fragment>
   }`
 }));
 wash.rotation.x=-pi/2;wash.position.set(0,.015,-.36);boat.add(wash);
 // Volcanic islands and the cape's beacon.
 const I=batch();
 for(let k=0;k<8;k++){
   const a=[-.62,.63,1.52,1.93,2.97,3.64,4.65,5.23][k];
   let x=S(a)*107,z=-C(a)*107;
   for(let i=0;i<7;i++){
    let p=(i-3)*4.6,q=x+C(a)*p,f=z+S(a)*p,r=5+rand()*6,h=2+rand()*8;
    if(k===0&&i===3){q=x;f=z;h=10;I.rod(iv,1,[x,8,z],[x,15,z]);I.rod(red,1.06,[x,11,z],[x,13,z]);I.rod(navy,1.47,[x,15,z],[x,15.6,z]);I.rod(iv,.87,[x,15.5,z],[x,16.9,z]);I.add(new T.ConeGeometry(1.6,1.45,8),red,x,17.5,z)}
    // Broken cliff profile — no visible rows of primitives on the horizon.
    let flank=rand()*2-1;
    const crag=(j,y,width)=>[q+C(j*pi/5)*r*width+flank*1.3*y,y*h-1.8,f+S(j*pi/5)*r*.86*width];
    for(let j=0;j<10;j++){
      const rise=.62+.18*S(j*23.3+i);
      I.quad(j%2?0x4a6871:0x3e606a,crag(j,0,1.24),crag(j,rise,.72),crag(j+1,.6,.71),crag(j+1,0,1.24));
      I.tri(0x29495b,crag(j,0,1.24),crag(j,1,.34),crag(j+1,0,1.24));
      I.tri(j%2?0x206251:0x24735c,crag(j,.54,.83),crag(0,1.21,.27),crag(j+1,.54,.83));
      let [xx,yy,zz]=crag(j,.79+rand()*.19,.42);
      I.add(new T.ConeGeometry(.81+rand()*.7,1.14+rand()*1.96,5),0x19534c,xx,yy-.26,zz);
    }
   }
 }
 I.done(scene);
 // Corsair: gilded shearwork, a full plank hull, three wind-filled gaff sails.
 const P=batch(),gold=0xc18d48,wine=0x912a3b,trim=0x4e392c;
 P.box(0x65442d,0,1.53,0,10.2,.29,3.44);
 for(let side of [-1,1]){
   const v=(x,y,p=0)=>[x,y+.81*Math.pow(x/6.6,6),side*(2.18*Math.sqrt(Math.max(.0001,1-Math.pow(x/6.54,4)))+Math.min(y-1.55,0)*.34+p)];
   for(let i=0;i<22;i++){
    let x=-6.53+i*13.06/22,X=-6.53+(i+1)*13.06/22;
    for(let [a,b,h] of [[-1.8,-1.16,0x35262a],[-1.16,-.45,0x45332d],[-.45,-.24,wine],[-.24,.02,0x40262c],[.027,.303,0x574036],[.31,.57,0x49312a],[.577,.902,0x553a32],[.909,1.09,trim],[1.09,1.155,gold],[1.155,1.51,0x32232c],[1.512,1.75,gold]]) P.quad(h,v(x,a),v(X,a),v(X,b),v(x,b));
    if(i>2&&i<20&&i%2===1){
     let pos=v(x,.69,.024),xx=pos[0],yy=pos[1],zz=pos[2],sg=side;
     P.box(black,xx,yy,zz,.54,.35,.09);P.box(gold,xx,yy+.194,zz+sg*.054,.63,.066,.06);
     P.box(trim,xx,yy-.191,zz+sg*.054,.63,.078,.07);P.rod(0x2e3039,.096,[xx,yy,zz],[xx,yy-.035,zz+sg*.42]);P.rod(0x54525b,.111,[xx,yy-.025,zz+sg*.37],[xx,yy-.036,zz+sg*.44]);
    }
    if(i%2===0){let [p,h,q]=v(x,1.68);P.rod(gold,.043,[p,h,q],[p,h+.40,q])}
    P.rod(trim,.061,v(x,2.07),v(X,2.07));
    P.quad(0x62412b,v(x,1.64),v(X,1.64),[X,v(X,1.64)[1],0],[x,v(x,1.64)[1],0]);
   }
   for(let i=0;i<6;i++){
    const x=-5.94+i*.39,y=1.78+(5-i)*.027;
    P.box(0x3f3439,x,y,side*1.2,.295,.47,.073);
    P.box(0xf1b45a,x,y+.02,side*1.259,.182,.267,.058);
    P.box(trim,x,y+.015,side*1.296,.016,.30,.018);P.box(trim,x,y+.02,side*1.295,.207,.026,.02);
   }
   for(let x of [-4.6,4.48]){
    let o=x>0?1:-1;P.rod(gold,.041,[x,4.8,-.46],[x-o*2.08,2.12,side*1.33]);
    P.rod(0xb69470,.023,[x,4.25,-.46],[x+o*1.03,2.56,side*1.53]);
    P.rod(wood,.091,[x,1.73,-.52],[x,5.15,-.52]);
    for(let j=0;j<10;j++){
     const l=(v,k)=>[x+o*(2.0-v*1.75)*k,2.67+v*2.01,-.51+side*.88*S(pi*v)*k];
     P.quad(j%2?0x832938:0x702c3b,l(j/10,0),l(j/10,1),l((j+1)/10,1),l((j+1)/10,0))
    }
   }
 }
 for(let i=0;i<8;i++){
  let x=-5.85+i*.23;P.box(trim,x,2.04+i*.015,0,.235,.16,2.11);
 }
 P.box(0x604128,-4.95,1.93,0,2.8,.49,2.59);
 for(let side of [-1,1]){
  P.rod(0x544b40,.062,[side*5.25,2.18,0],[side*7.04,3.47,0]);
  P.rod(gold,.05,[side*6.3,2.91,0],[side*7.04,3.47,0]);
  for(let h=1;h<6;h++){let y=1.9+h*.54;P.rod(0x865e40,.026,[h*.163*side,y,1.85-.175*h],[h*.163*side+.37,y,1.85-.175*h])}
 }
 P.rod(wood,.2,[0,1.65,-.99],[0,9.51,-.99]);P.rod(gold,.11,[-4.08,7.82,-1],[4.08,7.82,-1]);
 P.rod(trim,.07,[-3.3,3.81,-.28],[3.3,3.81,-.28]);P.rod(0xcb9e71,.029,[-6.99,3.46,0],[0,9.13,-.99]);P.rod(0xcb9e71,.029,[6.99,3.46,0],[0,9.13,-.99]);
 const sail=batch();
 for(let i=0;i<26;i++){
  const v=(a,b)=>{let x=(a-13)/13,t=b/15;return [x*(3.48+.43*t),3.61+4.14*t+.29*x*x*(1-t),-1+1.26*S(pi*t)+.11*C(x*13+t*3)+.08*C(x*28+t*6)]};
  for(let j=0;j<15;j++){
   const a=v(i,j),b=v(i+1,j),d=v(i+1,j+1),e=v(i,j+1);
   let cloth=(i===0||i===25||j===0||j===14)?gold:[0x7a2130,0x89222f,0x8b2537,0x993244,0x951d31][(i+(j%2?1:0))%5];
   sail.quad(cloth,a,b,d,e);
   if(j===0||j===14)sail.rod(0xae743a,.027,j===0?a:d,j===0?b:e);
  }
 }
 const emblem=new T.Shape();
 emblem.moveTo(-.47,5.46);emblem.bezierCurveTo(-1.23,5.57,-.89,6.46,0,6.46);emblem.bezierCurveTo(.89,6.46,1.23,5.57,.47,5.46);emblem.lineTo(.43,4.99);emblem.lineTo(-.43,4.99);emblem.closePath();
 for(const x of [-.32,.32]){let eye=new T.Path();eye.absellipse(x,5.85,.213,.189,0,tau,true);emblem.holes.push(eye)}
 let nose=new T.Path();nose.moveTo(-.097,5.51);nose.lineTo(.097,5.51);nose.lineTo(0,5.75);nose.closePath();emblem.holes.push(nose);
 function sailOver(x,y){
   let t=(y-3.61)/4.14,u=x/3.65;
   for(let j=0;j<3;j++) {u=x/(3.48+.43*t);t=(y-3.61-.29*u*u)/(4.14-.29*u*u)}
   return [x,y,-1+1.26*S(pi*t)+.11*C(u*13+t*3)+.08*C(u*28+t*6)+.12]
 }
 const logo=new T.ShapeGeometry(emblem,20);
 function skin(g,h){
   let ps=g.getAttribute('position'),ids=g.index;
   // Subdivide each logo face so it hugs the billowing sail without clipping.
   function f(a,b,c,n){if(n===0){sail.tri(h,sailOver(...a),sailOver(...b),sailOver(...c));return;}
    const m=(x,z)=>[(x[0]+z[0])/2,(x[1]+z[1])/2],d=m(a,b),e=m(b,c),f0=m(a,c);
    f(a,d,f0,n-1);f(d,b,e,n-1);f(e,c,f0,n-1);f(d,e,f0,n-1)
   }
   for(let i=0;i<ids.count;i+=3){let v=j=>[ps.getX(ids.getX(i+j)),ps.getY(ids.getX(i+j))];f(v(0),v(1),v(2),2)}
 }
 for(const sign of [-1,1]){
   let bone=new T.Shape();
   let p=(x,y)=>[x*sign,y],g=[p(-1.61,4.87),p(1.77,6.81),p(1.62,7.01),p(-1.77,5.07)];
   bone.moveTo(...g[0]);for(let k=1;k<4;k++)bone.lineTo(...g[k]);bone.closePath();skin(new T.ShapeGeometry(bone),0xeece9e);
   for(let [x,y] of [p(-1.70,4.97),p(1.70,6.91)]){
    let a=new T.Shape();a.absellipse(x,y,.22,.192,0,tau);skin(new T.ShapeGeometry(a,10),0xeece9e)
   }
 }
 skin(logo,0xe8d1a6);
 P.rod(gold,.09,[0,9.05,-.99],[0,9.60,-.99]);
 P.tri(black,[0,9.49,-.99],[0,8.45,-.99],[2.8,9.06,-.65]);
 P.tri(wine,[.03,9.44,-.98],[.03,9.21,-.98],[2.76,9.06,-.64]);
 for(const x of [-4.78,4.65]){
  P.rod(trim,.073,[x,2.1,1.55],[x,2.67,1.55]);P.rod(gold,.144,[x,2.67,1.55],[x,2.75,1.55]);
  P.rod(0xffbb5f,.112,[x,2.75,1.55],[x,3.05,1.55]);P.add(new T.ConeGeometry(.2,.24,6),gold,x,3.13,1.55)
 }
 P.done(pirate);
 const raidRig=createPirateRig(T,{boat,pirate,batch,mainSail:sail.done(pirate)});
 // Supply boat: green cargo hull, warm deck lights and stacked crates.
 const buyer=new T.Group(),buyerParts=[new T.Group(),new T.Group(),new T.Group()];
 buyer.name='Supply vessel • North Sea trader';buyer.visible=false;scene.add(buyer);
 buyer.add(...buyerParts);
 const white=0xd5d8c6,jade=0x326f6b,electric=0x8ad0bc,pilot=0x91a8a3,whiteD=0xa6bbb0;
 const H=batch(),A=batch(),J=batch();const sides=[A,J];
 const ring=(x,y,sign)=>[
  x,y+.58*Math.pow(Math.abs(x)/6.06,5),
  sign*(Math.max(.10,1.51*Math.sqrt(Math.max(.01,1-Math.pow(Math.abs(x)/6.1,4))))*(1+.085*y))
 ];
 for(const sign of [-1,1]){
  const G=sides[sign===1?0:1],material=[0x341e23,0x572732,0xa05543,jade,whiteD,white,0x416965];
  const ys=[-1.74,-1.17,-.72,-.43,.17,.59,.84,1.10];
  for(let i=0;i<24;i++){
   const a=-6.04+i*.501,b=a+.501;
   for(let j=0;j<7;j++)G.quad(material[j],ring(a,ys[j],sign),ring(b,ys[j],sign),ring(b,ys[j+1],sign),ring(a,ys[j+1],sign));
  }
  for(let i=0;i<8;i++){
   const x=-5.1+i*1.43,z=sign*1.55;
   G.rod(whiteD,.035,[x,.93,z],[x,1.61,z]);G.rod(0x385957,.027,[x,.99,z],[x+.11,.42,z]);
   if(i%2===0){G.ball(0x25383c,x,.65,z+.25*sign,.38,.39,.08);G.ball(0x687976,x,.65,z+.28*sign,.2,.22,.072);}
  }
  G.rod(white,.043,[-5.13,1.62,sign*1.55],[4.96,1.62,sign*1.55]);
  G.rod(whiteD,.032,[-5.13,1.34,sign*1.55],[4.96,1.34,sign*1.55]);
  const z=sign*1.64;
  G.box(jade,.45,.40,z,3.85,.58,.044);
  const y=.41;
  G.tri(electric,[-.65,y,z+sign*.04],[.12,y+.21,z+sign*.04],[.55,y,z+sign*.04]);
  G.tri(electric,[-.65,y,z+sign*.04],[.12,y-.20,z+sign*.04],[.55,y,z+sign*.04]);
  G.tri(electric,[-.97,y+.18,z+sign*.04],[-.50,y,z+sign*.04],[-.97,y-.18,z+sign*.04]);
  G.rod(electric,.032,[.66,y,z+sign*.04],[1.78,y,z+sign*.04]);
  G.rod(electric,.027,[.60,y-.112,z+sign*.04],[1.35,y-.112,z+sign*.04]);
 }
 H.box(0x616b60,0,.88,0,10.6,.31,2.85);
 H.box(0x839686,-2.75,1.79,-.18,2.66,1.77,2.32);
 H.box(white,-2.74,2.62,-.18,2.82,.21,2.51);
 H.box(jade,-2.7,2.81,-.18,2.56,.15,2.29);
 for(const z of [-1.38,1.01]){
  for(let i=0;i<3;i++){
   H.box(0x275763,-3.60+i*.8,2.17,z,.65,.61,.045);
   H.box(0x7aa49e,-3.60+i*.8,2.43,z+Math.sign(z)*.029,.55,.042,.018);
  }
  H.box(whiteD,-3.33,1.42,z-.021,.65,1.13,.072);
  H.box(0x4c776f,-3.25,1.51,z+Math.sign(z)*.038,.47,.69,.033);
 }
 H.box(0x2a6170,-4.106,2.2,-.139,.035,.57,1.96);
 H.rod(white,.079,[-2.71,2.8,-.58],[-2.71,4.83,-.58]);
 H.rod(0x8aa19e,.05,[-3.57,3.4,-.58],[-1.92,3.4,-.58]);
 H.ball(0xebd299,-2.71,4.31,-.57,.17,.24,.16);
 H.ball(0xd77b57,-3.59,3.46,-.56,.15,.14,.15);H.ball(0x87c9a8,-1.90,3.46,-.56,.15,.14,.15);
 // Refrigerated cargo, cream hoist and stacked vented fish totes.
 H.box(0x7eac9c,1.05,1.66,-.20,3.15,1.38,2.21);
 H.box(white,1.05,2.40,-.20,3.26,.16,2.30);
 for(let j=0;j<13;j++){
  const x=-.35+j*.232;
  H.box(jade,x,1.72,.94,.058,1.09,.096);
  H.box(pilot,x,1.79,-1.34,.037,.85,.072);
 }
 for(let row=0;row<2;row++)for(let i=0;i<3;i++){
  const x=3.24+i*.45,z=.52-row*.78;
  H.box(i===1?0x788e6c:0x60887c,x,1.20,z,.41,.56,.66);
  H.box(whiteD,x,1.49,z,.43,.064,.705);
 }
 H.rod(white,.11,[2.82,1.1,-.91],[2.82,3.62,-.91]);
 H.rod(whiteD,.10,[2.82,3.62,-.91],[4.71,3.50,.56]);
 H.rod(jade,.070,[2.79,2.46,-.9],[3.98,3.55,.01]);
 H.rod(0x97a985,.023,[4.7,3.51,.56],[4.7,2.51,.56]);
 H.ball(0xc5a774,4.7,2.49,.56,.096,.12,.10);
 // Lamps face the adjacent fishing deck so the moored boat reads through rain.
 for(const x of [-4.68,-.31,2.52,4.66])for(const sign of [-1,1]){
  H.box(0x263c37,x,1.50,sign*1.49,.26,.22,.17);
  H.box(0xffd48d,x,1.54,sign*1.595,.19,.16,.055);
  H.box(0xffebba,x,1.55,sign*1.628,.13,.09,.013);
 }
 H.done(buyerParts[0]);A.done(buyerParts[1]);J.done(buyerParts[2]);
 const buyerTravel=createBuyerTravel();
 // Kraken: tapered spirals with inset sucker rims. Reuse the same geometry.
 const K=batch(),limbs=[];
 const nodes=Array.from({length:21},(_,i)=>{let t=i/20;return [S(t*6.35)*1.32+.69*t,12.3*t,.46*C(5.5*t)]});
 const rings=nodes.map(([x,y,z],j)=>Array.from({length:12},(_,i)=>{let r=1.64-j*.078;return [x+r*S(tau*i/12),y,z+r*C(tau*i/12)]}));
 for(let j=0;j<20;j++){
  for(let i=0;i<12;i++)K.quad(i===0||i===11?0xfc8c7b:(i===1||i===10?0xf35664:0x952550),rings[j][i],rings[j][(i+1)%12],rings[j+1][(i+1)%12],rings[j+1][i]);
  if(j<17)for(let side of [-1,1]){let [x,y,z]=rings[j][0],r=(1-j/20)*.29;x+=side*(1-j/20)*.43;K.ball(0xffce99,x,y,z-.04,r,r,.106);K.ball(0xa63451,x,y,z+.042,r*.61,r*.61,.066)}
 }
 let base=K.done(tentacles);for(let i=0;i<9;i++){let arm=i?base.clone():base;tentacles.add(arm);limbs.push(arm)}
 const strikeArms=createKrakenStrikes(T,{scene,boat});
 // Salt spray, fast near field.
 const sprayG=new T.BufferGeometry(),sprayA=new T.BufferAttribute(new Float32Array(380*3),3);sprayG.setAttribute('position',sprayA);
 const spray=new T.Points(sprayG,new T.PointsMaterial({color:0xdfffff,size:.073,opacity:.68,transparent:true,depthWrite:false}));spray.frustumCulled=false;scene.add(spray);
 const gulls=[];
 for(let i=0;i<5;i++){
  let g=new T.Group(),G=batch();G.ball(iv,0,0,0,.36,.117,.16);
  for(let s of [-1,1]){G.tri(iv,[.22,0,0],[-.26,0,0],[-.03,.18,s*.72]);G.tri(navy,[-.04,.175,s*.7],[-.25,.05,s*1.21],[.16,.1,s*.43])}G.done(g);scene.add(g);gulls.push(g)
 }
 // Wind-driven sheets of rain; streak coverage scales with perspective.
 const rn=522,rainG=new T.BufferGeometry(),rainA=new T.BufferAttribute(new Float32Array(rn*3),3);
 rainG.setAttribute('position',rainA);
 const rain=new T.Points(rainG,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:un,
  vertexShader:`varying float F;void main(){vec4 Q=modelViewMatrix*vec4(position,1.);F=1.-smoothstep(2.,38.,-Q.z);gl_PointSize=clamp(160./max(1.,-Q.z),4.,30.);gl_Position=projectionMatrix*Q;}`,
  fragmentShader:`varying float F;void main(){vec2 p=gl_PointCoord-.5;float a=(1.-smoothstep(.022,.075,abs(p.x+.46*p.y)))*sin((p.y+.5)*3.14159);gl_FragColor=vec4(.82,.92,1.,F*a*.46);}`
 }));rain.frustumCulled=false;scene.add(rain);
 // Reusable translucent smoke/salt column sprites and the torn free cabin debris.
 const sn=80,smokeG=new T.BufferGeometry(),smokeA=new T.BufferAttribute(new Float32Array(sn*3),3),smokeF=new T.BufferAttribute(new Float32Array(sn),1);
 smokeG.setAttribute('position',smokeA);smokeG.setAttribute('age',smokeF);
 const smokeU={...un,smokeColor:{value:new T.Color(0x39404b)},smokeAlpha:{value:0}};
 const smoke=new T.Points(smokeG,new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:smokeU,
  vertexShader:`attribute float age;varying float A;void main(){A=age;vec4 V=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp((216.+500.*age)/max(-V.z,1.),2.,112.);gl_Position=projectionMatrix*V;}`,
  fragmentShader:`uniform float smokeAlpha;uniform vec3 smokeColor;varying float A;void main(){float R=length(gl_PointCoord-.5);float F=(1.-smoothstep(.1,.49,R))*(1.-A)*smokeAlpha;gl_FragColor=vec4(smokeColor,F);
  #include <colorspace_fragment>
  }`
 }));smoke.frustumCulled=false;scene.add(smoke);
 const pieces=new T.Group(),debris=[];
 for(let i=0;i<14;i++){let q=new T.Mesh(boxG,new T.MeshLambertMaterial({color:[0xae8666,iv,mint,0x986240,navy][i%5]}));pieces.add(q);debris.push(q)}
 scene.add(pieces);
 const fogBlue=new T.Color(0x90a4b1),fogGray=new T.Color(0x657b8c),fogNight=new T.Color(0x121e35);
 function update(t,s,dt,boarding=0,thump=0,thumpSide=1,playActive=true){
  const id=s.end?.id,kr=s.phase==='kraken'||id==='sunk'||sinking>0,raid=s.phase==='pirate'||id==='boarded',intro=s.phase==='pirateIntro',approach=s.phase==='pirateWait',defeat=clamp((s.pirateDefeat||0)/4.4);
  if(t<lastWorldTime-.001){lastCombat=null;strikeArms.reset();}lastWorldTime=t;
  const board=id==='boarded';
  const storm=kr?1:board?.99:s.phase==='kite'?.94:intro?.97:raid?.94:.81;
  let k=un.storm.value+=(storm-un.storm.value)*(1-Math.exp(-3.1*(dt||.016)));un.time.value=t%2048;
  const big=swellClock(t,s.phase,playActive&&!s.end&&!kr,dt),helm=krakenHelm.step(s,t,dt);
  const activeHelm=helm?.active?helm:null,wave=activeHelm?.wave||big;
  un.swell.value.set(wave.z,wave.skew,wave.amplitude,activeHelm?.splash??big.splash);
  swellCrest.step(t,k,wave,software);

  let strike=0;
  if(kr||intro){
   const a=intro?Math.min(Math.abs((s.phaseTime||0)-.78),Math.abs((s.phaseTime||0)-2.03)):(t+1.12)%6.87;
   strike=Math.exp(-a*18)*.92+Math.exp(-Math.abs(a-.159)*37)*.6;
  }else{
   const a=(t+1.12)%14.72;
   strike=Math.exp(-a*10.2)*.48+Math.exp(-Math.abs(a-.227)*48)*.15;
  }
  if(board){
   const flash=(when,width)=>Math.exp(-((boarding-when)**2)/width);
   strike=Math.max(strike,.72*flash(.18,.005)+.38*flash(.31,.004)+.29*flash(2.71,.015));
  }
  un.lightning.value=strike;
  scene.fog.color.copy(fogBlue).lerp(fogGray,k);scene.fog.density=.005+.008*k;hemi.intensity=1.57-.31*k+strike*.81;key.intensity=1.36-.57*k+strike*2.1;
  // Keep lamps and danger markings readable; only daylight and sky wash away.
  const cold=s.coldstore,nightTarget=s.phase==='coldstore'?(cold?.stage==='escaped'?.14:1):id==='coldstore'?1:0;
  if(t===0)un.night.value=0;
  const night=un.night.value+=(nightTarget-un.night.value)*(1-Math.exp(-3.0*(dt||.016)));
  scene.userData.night=night;scene.fog.color.lerp(fogNight,night*.94);
  hemi.intensity*=1-.64*night;key.intensity*=1-.88*night;
  const wreck=clamp((sinking-.29)/.71),impact=clamp((sinking-.17)/.18),torn=clamp((sinking-.27)/.53);
  const headingMix=helm?(activeHelm?1:1-clamp((sinking-.22)/.55)):0;
  boat.position.x=(helm?.x||0)*headingMix;boat.position.z=(helm?.z||0)*headingMix;
  boat.rotation.y=(helm?.yaw||0)*headingMix;un.shipWake.value.set(boat.position.x,boat.position.z,boat.rotation.y,activeHelm?1:0);
  boat.rotation.z=(.02*S(1.58*t)+.012*S(3.53*t))*(1+1.55*k)-.48*impact-.62*wreck;
  boat.rotation.x=.019*S(1.92*t)*(1+k)+.28*impact+.39*wreck;boat.position.y=.13*S(1.59*t)+.042*S(3.9*t)-.48*impact-7.9*wreck*wreck;
  // Coherent local heave/slope underneath the small mechanical shudder.
  if(activeHelm){
   // Bank and lift are driven by the exact sea under the hull; the small
   // carrier motion remains only as wind/engine chatter.
   boat.rotation.z=.22*boat.rotation.z+helm.roll;
   boat.rotation.x=.27*boat.rotation.x+helm.pitch;
   boat.position.y=.24*boat.position.y+helm.y;
  }else if(!id){
   const h=(x,z)=>seaHeight(x,z,t,k);
   boat.rotation.z+=big.roll+(h(1.9,0)-h(-1.9,0))*.092;
   boat.rotation.x+=big.pitch+(h(0,-2.55)-h(0,2.55))*.073;
   boat.position.y+=big.heave+(h(0,0)+.94)*.38;
  }
  if(thump>0){
   const r=1-thump, sway=S(r*9.0+.61)*thump;
   boat.rotation.z+=thumpSide*.232*sway;boat.rotation.x-=.10*sway;
   boat.position.y-=.24*thump*Math.max(0,S(r*12+.68));
  }
  deckHull.visible=wreck<=.001;wash.visible=wreck<=.02;pieces.visible=wreck>.001&&wreck<.96;
  for(let i=0;i<2;i++){const h=split[i],d=i?1:-1;h.visible=wreck>.001;h.rotation.z=d*.64*torn;h.rotation.x=d*.24*torn;h.position.set(d*torn*.48,-.42*torn,d*torn*.53)}
  if(pieces.visible)for(let i=0;i<debris.length;i++){
   let o=debris[i],g=i*2.396,f=clamp(wreck*1.2+i*.008),rad=(2+i*.26)*f;
   o.position.set(Math.cos(g)*rad+Math.sin(t*2+i)*.1,.02+5*f*(1-f)-4*f*f,Math.sin(g)*rad*1.8);
   o.rotation.set(t*1.8+i,t*.8+i,t*.51+i);o.scale.set(.14+(i%4)*.22,.035+(i%2)*.034,.24+(i%4)*.34)
  }
  const al=clamp((s.phaseTime||0)/4.8),a=1-Math.pow(1-al,1.9),dec=1-defeat,d2=dec*dec;
  pirate.visible=raid||intro||approach||defeat>0;
  pirate.position.set((s.pirateX||0)*8+(approach?(-18+18*a):defeat?-11*d2:0),.26*S(2.5*t)-(defeat?3.9*d2:0),approach?(-122+a*103):defeat?(-19-d2*30):-19);
  pirate.rotation.z=.056*S(2.21*t)+(defeat?.56*dec:0);
  pirate.rotation.y=.10*C(t*2)+(approach?-.68*(1-a):defeat?-.47*dec:0);
  pirate.rotation.x=.029*S(t*1.7)-(defeat?.18*dec:0);
  if(intro||s.phase==='pirate'){
   const p=corsairAttitude(intro?flareCorsairPose(s.phaseTime,s.pirateIntroDuration):battleCorsairPose(s),t,k);
   pirate.position.set(p.x,p.y,p.z);pirate.rotation.set(p.pitch,p.yaw,p.roll,'YXZ');
   if(!intro)lastCombat=p;
  }
  if(defeat>0&&lastCombat){
   const p=lastCombat;pirate.position.set(p.x-11*d2,p.y-3.9*d2,p.z-30*d2);
   pirate.rotation.set(p.pitch-.18*dec,p.yaw-.47*dec,p.roll+.56*dec,'YXZ');
  }
  if(board){
   const u=clamp(boarding/1.24),m=u*u*(3-2*u);
   const p=lastCombat||{x:(s.pirateX||0)*8,y:.26*S(2.5*t),z:-19};
   pirate.position.set(p.x*(1-m)+5.9*m,p.y*(1-m)+.117*S(2.5*t)*m,p.z*(1-m)-2.7*m);
   pirate.rotation.set((p.pitch??pirate.rotation.x)*(1-.35*m),
    (p.yaw??pirate.rotation.y)*(1-m)+(.085*C(t*2)-Math.PI*.5)*m,
    (p.roll??pirate.rotation.z)*(1-m)+.029*S(2.21*t)*m,'YXZ');
   const hit=Math.exp(-Math.max(0,boarding-.87)*8)*clamp((boarding-.87)*22);
   boat.rotation.z+=.058*hit;boat.position.y-=.19*hit;
  }
  raidRig.step(s);
  const market=buyerTravel.step(s,t,dt);
  applyBuyerVessel(buyer,market,t);
  const wake=buyer.visible&&!pirate.visible?buyer:pirate;
  un.pirateWake.value.set(wake.position.x,wake.position.z,wake===buyer?.74:pirate.visible?(defeat?defeat:.82):0);
  const vapor=kr&&sinking>.18?clamp(1.2-1.4*sinking):defeat;
  smoke.visible=vapor>.005;
  smokeU.smokeAlpha.value=vapor*(kr?.52:.72);
  if(smoke.visible)for(let i=0;i<sn;i++){
   let f=(t*(1+i%3*.07)+i*.618)%1,near=kr&&sinking>0;
   if(i===0)smokeU.smokeColor.value.set(near?0xcde7ed:0x303541);
   smokeA.setXYZ(i,(near?0:pirate.position.x)+(i%11/11-.5)*(.9+5*f)-6*f*f, (near?-.9:pirate.position.y+1.2)+f*(near?3.9:7.2)+(i%13)*.024,(near?-3.6:pirate.position.z)+.053*(i%11)-2.8*f*f+(i%4-2)*1.28*f);
   smokeF.setX(i,f)
  }
  if(smoke.visible)smokeA.needsUpdate=smokeF.needsUpdate=true;
  tentacles.visible=kr;
  if(kr)for(let i=0;i<limbs.length;i++){
   let q=limbs[i],f=1-clamp((s.hazardETA||0)/(s.hazardPeriod||2.8)),side=i%2?1:-1;
   q.visible=true;
   if(!i && sinking>=.11){
    // One huge arm rolls over the deck and drives it under.
    q.position.set(boat.position.x+2.2+2.8*impact,-2.1-5.9*wreck,boat.position.z-4.25+4.72*impact);
    q.rotation.set(-.38-.24*impact,.40,1.73*impact-.43);
    q.scale.set(1.50,1.36,1.50)
   }
   else if(!i||(i===1&&s.hazardSecond!=null)){
    q.visible=false; // the articulating gameplay arms are rendered below
    const lane=i?s.hazardSecond:s.hazard,x=krakenLaneX(lane),z=-36+31.6*f;
    const y=activeHelm?krakenWater(x,z,t,activeHelm.wave)+.94:0;
    q.position.set(x,y-9+7.97*clamp(4*f),z);q.rotation.set(.14*S(5*t)-.21*clamp((f-.76)*4),0,.041*S(7*t));q.scale.set(1.36,1.24,1.36);
   }
   else {
    // Keep the distant encircling arms beyond the navigable water. Dive
    // beneath the surface before recycling astern, never across a real gap.
    const pass=((s.progress||0)*5.6+i*.38197)%1,reach=clamp(Math.min(pass,1-pass)*6.7);
    q.position.set(side*(16.2+i*1.50),-14.2+reach*(10.4+S(2*t+i)*2.18),-51+pass*48);
    q.rotation.set(.28*S(2*t+i),.6*S(t*2+i),side*(.18+.19*S(3*t+i)));
    q.scale.setScalar(.87+i*.04);
    q.visible=reach>.1;
   }
  }
  const krakenImpact=strikeArms.update(s,t,{sinking});
  const steamCos=C(boat.rotation.y),steamSin=S(boat.rotation.y);
  for(let i=0;i<sprayA.count;i++){
   let f=(t*(1.26+(i%5)*.053)+i*.61803)%1,side=i%2?1:-1,bow=i%3===0,gust=1+.65*S(t*1.92+i*.45);
   if(activeHelm){
    const edge=side*((bow?.6:2.56)+f*(1+(i%17)*.32)),deckZ=(bow?-7.25:-7.1+i%14)+12.25*f;
    const localY=-.68+4*f*(1-f)*(.43+(i%23)*.053)*(2.21+activeHelm.splash*.89)*gust+.40*boat.position.y;
    sprayA.setXYZ(i,boat.position.x+steamCos*edge+steamSin*deckZ,localY,boat.position.z+steamCos*deckZ-steamSin*edge);
   }else if(i<96&&big.splash>.12){
    const age=clamp((big.age+.13)*.76+(i%6)*.051),r=(i%19)/19;
    const x=-big.from*(2.7-6.75*age)+(r-.5)*1.67,z=-7.54+8.25*age+(i%13)*.14;
    const y=-.31+big.splash*(.38+3.55*4*age*(1-age)*(.39+.57*(i%7)/6));
    sprayA.setXYZ(i,x,y,z);
   }else sprayA.setXYZ(i,side*((bow?.5:2.44)+f*(.66+(i%17)*.245))-.5*f*f,-.79+4*f*(1-f)*(.48+(i%23)*.055)*(1+.83*k)*gust,(bow?-8.25:-7.65+i%14)+10.5*f)
  }
  for(let i=0;i<rn;i++){
   let f=((i*.46667+t*(.54+(i%17)*.027))%1+1)%1,x=54*((i*.3399)%1-.5),z=58*((i*.25931)%1-.5);
   rainA.setXYZ(i,x-8*f,8.3-f*10.1,z+5*f)
  }
  rainA.needsUpdate=sprayA.needsUpdate=true;
  gulls.forEach((a,i)=>{a.visible=k<.7;let f=t*.15+i*.096;a.position.set(-24+30*S(f)+i*2.5,8+i+.49*S(t+i),-36+9*C(f)+i);a.rotation.z=.1*S(4*t+i);a.rotation.y=f*.76;a.rotation.x=.24*S(5*t+i)});
  return {krakenImpact,swellImpact:big.cue,swellSide:big.from,krakenSlam:!!activeHelm?.slam,krakenSlamSide:activeHelm?.slamSide??0,krakenSlamStrength:activeHelm?.slamStrength??0};
 }
 update(0,{phase:'deck'},.016,0,0,1,false);return {scene,boat,pirate,buyer,tentacles,update,setSinking,setSoftware,raidRig}
}
