// Garu behind the table: a short-fused owner of the old school. He laughs with
// his whole belly when the house wins, and reaches for the ashtray when it does
// not. All of it is theatre played on finished cards.
import {T,PI,TAU,vec,group,mat,light,box,ball,cyl,ring,gold,black,makeActor} from './sculpt.mjs';
import {marks,sleeved} from './seatmates.mjs';
import {soft} from './sets.mjs';
import {clamp} from './rules.mjs';
const {sin,cos,abs,max,min,exp}=Math;
const smooth=(t,a=0,b=1)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)},bump=(u,a,b)=>sin(PI*clamp((u-a)/(b-a)));
const lengths={laugh:3.4,gloat:3.2,smirk:2.2,ashtray:3.4,bonk:3.4,slam:3.2,shock:1.6,bust:1.7,push:2.4,tap:2.2,crack:1.8};
const LET=1.02,HIT=1.42; // the ashtray leaves his hand, and lands
// Garu's face is painted on, so a shout has to be painted too: the smirk takes
// the colour of the skin, and lips, tongue and teeth are laid along the head's
// own surface. Nothing stands off the face, from any side.
export function openMouth(actor){
 const skin=actor.head.children.find(o=>o.isMesh&&o.geometry.attributes.color),{position:P,color:C}=skin.geometry.attributes,drop=skin.position.y,still=C.array.slice(),shut=C.array.slice(),fur=[];
 let n=0;for(let i=0;i<P.count;i++)if(P.getZ(i)>.2&&P.getY(i)<1.0&&still[i*3]>.3){for(let c=0;c<3;c++)fur[c]=(fur[c]||0)+still[i*3+c];n++}
 for(let i=0;i<P.count;i++)if(P.getZ(i)>.25&&P.getY(i)<1.058&&still[i*3]<.3)for(let c=0;c<3;c++)shut[i*3+c]=fur[c]/n;
 const ray=new T.Raycaster(),front=new T.Mesh(new T.BufferGeometry().copy(skin.geometry),new T.MeshBasicMaterial({side:T.DoubleSide})),X=17,Y=17,x0=-.26,y0=.8,dx=.52/(X-1),dy=.32/(Y-1),depth=[];front.updateMatrixWorld();
 for(let j=0;j<Y;j++)for(let i=0;i<X;i++){ray.set(vec(x0+i*dx,y0+j*dy,3),vec(0,0,-1));depth.push(ray.intersectObject(front)[0]?.point.z??.2)}front.geometry.dispose();
 const surface=(x,y)=>{const u=clamp((x-x0)/dx,0,X-1.001),v=clamp((y-y0)/dy,0,Y-1.001),i=u|0,j=v|0,a=u-i,b=v-j,d=(p,q)=>depth[q*X+p];return (d(i,j)*(1-a)+d(i+1,j)*a)*(1-b)+(d(i,j+1)*(1-a)+d(i+1,j+1)*a)*b};
 const g=group(actor.head,0,drop,0),N=28,Q=4,index=[];for(let q=0;q<Q;q++)for(let i=0;i<N;i++){const a=q*(N+1)+i,b=a+N+1;index.push(a,b,a+1,b,b+1,a+1)}
 // Each patch is a fan of rings; shape(angle, open) gives its rim round a centre.
 const patch=(color,lift,shape)=>{const geo=new T.BufferGeometry(),at=new T.Float32BufferAttribute(new Float32Array((Q+1)*(N+1)*3),3);geo.setAttribute('position',at);geo.setIndex(index);const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.6,side:T.DoubleSide}));m.raycast=()=>{};m.frustumCulled=false;g.add(m);
  return k=>{for(let q=0;q<=Q;q++)for(let i=0;i<=N;i++){const [cx,cy,x,y]=shape(i/N*TAU,k),f=q/Q,px=cx+(x-cx)*f,py=cy+(y-cy)*f;at.setXYZ(q*(N+1)+i,px,py,surface(px,py)+lift)}at.needsUpdate=true;geo.computeVertexNormals()}};
 // A wide D: nearly flat along the top, its corners lifted like the smirk.
 const TOP=1.05,rim=(grow,w0,h0)=>(a,k)=>{const c=cos(a),s=sin(a),w=w0+grow,h=h0*k+.012,x=c*w,lift=.022*(x/w0)**2;return [0,TOP-h*.45,x,TOP+lift+(s>0?s*(.012+grow):s*(h+grow))]};
 const slab=(x1,x2,y1,y2)=>(a,k)=>{const cx=(x1+x2)/2,cy=(y1+y2)/2,c=cos(a),s=sin(a),m=max(abs(c),abs(s));return [cx,cy,cx+c/m*(x2-x1)/2,cy+s/m*(y2-y1)/2]};
 const layers=[patch(0x2a100a,.004,rim(.016,.165,.17)),patch(0x6d1018,.008,rim(0,.165,.17)),patch(0xe0596a,.012,(a,k)=>{const h=.17*k+.012,y=TOP-h*.72;return [0,y,.095*cos(a),y+h*.24*sin(a)]}),...[-1,1].map(s=>patch(0xfff8ea,.012,(a,k)=>slab(s*.031-.027,s*.031+.027,TOP-.012-.036*min(1,k*2),TOP-.004)(a,k)))];
 let was=-1;return open=>{const k=clamp(open,0,1.1),on=k>.04;g.visible=on;if(on!==was){was=on;C.array.set(on?shut:still);C.needsUpdate=true}if(on)for(const f of layers)f(k)}
}
export function boss(scene,calmGaru,rest){
 const wild=makeActor('garu',true),stage=group(scene),arms=sleeved(stage,wild,{shoulder:[.27,.77,.04],cloth:black,fur:mat(0xe2952c,.6),size:1.2,length:.36});
 scene.add(wild.root);wild.root.visible=stage.visible=false;
 const skin=[];wild.root.traverse(o=>{if(o.isMesh&&o.material.vertexColors&&!skin.includes(o.material))skin.push(o.material)});
 const white=new T.Color(0xffffff),hot=new T.Color(1,.33,.2);
 const mouth=openMouth(wild);
 const vein=group(wild.head,.34,.95,.42);vein.rotation.set(-.3,.45,0);for(let i=0;i<4;i++){const g=group(vein);g.rotation.z=i*PI/2+PI/4;for(const s of [-1,1])box(g,light(0xe3122f),s*.035,.075,0,.026,.08,.03,.01).rotation.z=s*-.25}
 const steam=group(scene),puffs=Array.from({length:14},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:soft(),transparent:true,depthWrite:false}));steam.add(o);return o}),mark=marks(scene);
 // The house ashtray: heavy cut glass, two stubs and a thread of smoke.
 const tray=group(scene),glass=mat(0x9fd3e6,.08,.25,{transparent:true,opacity:.82}),home=vec(rest[0],rest[1],rest[2]);
 cyl(tray,glass,0,.05,0,.25,.1,.29,8);cyl(tray,mat(0x4b4648,.9),0,.085,0,.2,.04,.22,24);ring(tray,mat(0xd9f3ff,.06,.3),0,.105,0,.26,.022,8);
 for(const [x,z,r] of [[-.06,.03,.5],[.07,-.04,-.9]]){const c=group(tray,x,.13,z,r);cyl(c,mat(0xfff3df,.8),0,0,0,.022,.15,.022,10).rotation.z=PI/2.4;cyl(c,mat(0xd98a3c,.8),.07,.03,0,.023,.05,.023,10).rotation.z=PI/2.4}
 const wisp=Array.from({length:6},()=>ball(scene,new T.MeshStandardMaterial({color:0xe9e4ee,roughness:1,transparent:true}),0,0,0,.04,.04,.04,10));
 tray.position.copy(home);
 let act='',at=0,idle=9,done=0,aim=null,from=null;
 function play(name,t,target=null){if(!lengths[name])return;act=name;at=t;done=0;aim=target;from=null;idle=t+lengths[name]+7}
 // hooks: hit(kind,power) for the table and the lens, land(where) for the ashtray.
 function pose(t,dt,{cam,playing=false,still=false,busy=false,asleep=false,voice=false,thump,land}){
  if(act&&t-at>=lengths[act])act='';
  if(!act&&playing&&!still&&!busy&&!asleep&&t>idle)play(sin(t*3)>0?'tap':'crack',t);
  if(!playing&&!act)idle=max(idle,t+7);
  const on=!!act;wild.root.visible=stage.visible=on;calmGaru.root.visible=!on;steam.visible=false;mark.root.visible=false;
  const flying=(act==='ashtray'||act==='bonk')&&t-at>.42;
  wisp.forEach((p,i)=>{const q=(t*.28+i/6)%1;p.visible=!flying;p.position.set(home.x+.05*sin(q*7+i),home.y+.16+.95*q,home.z);p.scale.setScalar(.018+.06*q);p.material.opacity=.38*(1-q)*smooth(q,0,.15)});
  if(!flying){tray.visible=true;tray.position.copy(home);tray.position.y+=.12*max(0,sin((t-thumped)*13))*exp(-(t-thumped)*5);tray.rotation.set(0,.3,0);tray.scale.setScalar(1)}
  if(!on)return;
  const u=t-at,len=lengths[act],k=smooth(u,0,.16)*(1-smooth(u,len-.4,len)),[x,y,z]=calmGaru.home,r=wild.root,b=wild.body,h=wild.head;
  const T1=sin(u*9),v={lean:0,yaw:0,roll:0,hop:0,sq:0,hx:0,hy:0,hz:0};let red=0,open=0,cross=0,sign='',hands=[[-.36,.62,.5],[.36,.62,.5]];
  const slam=(n,a,p)=>{if(u>=a&&done<=n){done=n+1;thumped=t;thump?.(p)}};
  switch(act){
   case 'laugh':v.lean=-.26*k;v.hop=.1*k*abs(sin(u*10));v.roll=.05*k*sin(u*10);v.hx=-.16*k;hands=[[-.52,.5,.28],[.52,.5,.28]];open=.75+.35*abs(sin(u*10));sign='note';break;
   case 'gloat':{const p=.5+.5*sin(u*6);v.lean=.12*k;v.yaw=.08*sin(u*3);v.hx=.06*k*sin(u*6);hands=[[-.52,.5,.28],[.4,.98+.1*p,.42]];open=.55+.45*abs(sin(u*8));break}
   case 'smirk':v.lean=.13*k;v.hop=.035*k*abs(sin(u*13));v.hz=.16*k;hands=[[-.2,.66,.46],[.2,.6,.5]];sign=u<1.6?'note':'';break;
   case 'ashtray':case 'bonk':{
    const grab=smooth(u,.1,.4),wind=smooth(u,.46,.84),fling=smooth(u,.88,LET+.04),after=smooth(u,1.5,1.9);red=smooth(u,0,.4);cross=1;
    v.lean=.2*grab*(1-wind)-.3*wind*(1-fling)+.42*fling*(1-after)+.08*after*k;v.yaw=-.42*wind*(1-fling)+.3*fling*(1-after);v.hop=.22*bump(u,.8,1.25)+(u>1.9?.05*abs(sin(u*16))*k:0);v.roll=u>1.9?.03*sin(u*43)*k:0;
    const low=[-.42,.42,.62],high=[-.5,1.42,-.05],out=[-.12,1.0,.75],mix=(a,b,q)=>a.map((n,i)=>n+(b[i]-n)*q);
    let hand=mix([-.36,.62,.5],low,grab);hand=mix(hand,high,wind);hand=mix(hand,out,fling);hand=mix(hand,[-.4,.75+.2*abs(sin(u*8)),.55],after);hands=[hand,mix([.36,.62,.5],[.45,.85+.15*sin(u*16)*after,.5],wind)];
    open=u>.7?.8+.3*abs(sin(u*12)):0;break}
   case 'slam':{const f=[.5,1.15,1.8],q=max(...f.map(a=>smooth(u,a-.4,a-.12)*(1-smooth(u,a-.09,a)))),down=max(...f.map(a=>bump(u,a-.04,a+.4)));red=1;cross=1;
    f.forEach((a,n)=>slam(n,a,n===2?1.5:1));v.lean=-.18*q+.24*down;v.hop=.16*q;v.roll=.025*sin(u*47)*k;hands=[-1,1].map(s=>[s*(.42+.08*q),.62+.85*q-.12*down,.5+.12*down]);open=.6+.4*max(q,abs(sin(u*11)));break}
   case 'shock':v.hop=.3*bump(u,0,.4);v.lean=-.22*k;v.sq=.1*bump(u,0,.35);hands=[[-.62,1.15,.2],[.62,1.15,.2]];open=1;sign='bang';break;
   case 'bust':v.lean=.12*k;v.hy=.35*k*sin(u*11);hands=[[-.36,1.2,.42],[.36,1.2,.42]];red=.6*k;cross=u>.5?1:0;open=.6;break;
   case 'push':v.yaw=.5*k;v.hx=.12*k;v.lean=-.06*k;hands=[[.16,.62,.5],[-.16,.55,.52]];sign='';red=.25*k;break;
   case 'tap':v.lean=.12*k;v.hz=.1*k;v.hx=.08*k*max(0,sin(u*11));hands=[[-.38,.52+.08*abs(sin(u*11)),.62],[.5,.5,.28]];cross=1;break;
   case 'crack':v.lean=.08*k;v.hz=.18*k*sin(u*3.2);hands=[[-.1,.72+.03*T1,.6],[.1,.72-.03*T1,.6]];cross=1
  }
  if(still){v.hop=v.roll=0}
  r.position.set(x,y+v.hop,z);r.rotation.set(0,v.yaw,0);r.scale.setScalar(calmGaru.root.scale.x);b.rotation.set(v.lean,0,v.roll);b.scale.set(1-v.sq*.5,1+v.sq,1-v.sq*.5);h.rotation.set(v.hx-.3*v.lean+(voice?.03*sin(t*19):0),v.hy,v.hz);
  r.updateMatrixWorld(true);arms.forEach((f,i)=>{const s=i?1:-1,q=hands[i],w=[s*.36,.62,.5];f(...q.map((n,j)=>w[j]+(n-w[j])*k))});
  for(const m of skin)m.color.copy(white).lerp(hot,.72*red*k*(.88+.12*sin(u*14)));
  mouth(open*smooth(k,.1,.5));vein.visible=cross>0&&k>.2;vein.scale.setScalar(1.35+.3*sin(u*15));
  const fume=red*k;steam.visible=fume>.3;puffs.forEach((p,i)=>{const s=i%2?1:-1,q=(u*1.3+i*.143)%1;p.position.copy(h.localToWorld(vec(s*(.45+.4*q),.62+.5*q,.05)));p.scale.setScalar(.22+.6*q);p.material.opacity=.8*(1-q)*fume});
  mark.root.position.copy(r.localToWorld(vec(.55,1.72,.3)));mark.root.scale.setScalar(1.3);if(sign)mark.show(sign,u,k);
  if(!flying)return;
  if(u<LET){arms[0].fist.updateMatrixWorld(true);tray.position.copy(arms[0].fist.localToWorld(vec(0,.02,.2)));tray.rotation.set(.4+u*2,0,.3);from=null}
  else{
   from??=tray.position.clone();const lens=act==='ashtray',goal=lens?cam.localToWorld(vec(.05,-.02,-.75)):aim??vec(2.1,1.6,-1.8),q=clamp((u-LET)/(HIT-LET));
   if(q<1){tray.position.lerpVectors(from,goal,q);tray.position.y+=(lens?.35:.8)*sin(PI*q);tray.rotation.set(u*17,u*5,u*11);tray.scale.setScalar(lens?1-.45*q:1)}
   else{
    if(!done){done=1;land?.(lens?'lens':'head')}
    const f=u-HIT;tray.scale.setScalar(lens?.55:1);tray.position.copy(goal);if(lens){tray.position.addScaledVector(vec(0,-1,0).applyQuaternion(cam.quaternion),max(0,f-.25)**2*2.6)}else{tray.position.x-=.9*f;tray.position.y+=2.6*f-4.2*f*f;tray.position.z+=.7*f}
    tray.rotation.set(1.2+f*(lens?.4:9),.4,.5+f*(lens?.3:7));tray.visible=f<(lens?1:.95)
   }
  }
 }
 let thumped=-9;
 return {play,pose,shake(t){thumped=t},wild,get act(){return act}}
}
