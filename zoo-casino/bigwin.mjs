// The two hands everyone waits for, triple seven and a natural 21, get a stage
// of their own: the house goes dark, the winning pieces come together under one
// lamp, and then the whole casino erupts. The payout is already settled.
import {T,PI,TAU,vec,group,mesh,mat,light,ring,ball,gold} from './sculpt.mjs';
import {hallSet,smooth,bump,noise,troupe} from './sets.mjs';
import {marks} from './seatmates.mjs';
import {openMouth} from './boss.mjs';
import {glitz,marquee,flare} from './glitz.mjs';
import {seven} from './stage.mjs';
import {tile} from './live-bj.mjs';
import {shadows} from './world.mjs';
import {clamp,fmt} from './rules.mjs';
import {$,chars} from './ui.mjs';
import {sound,hushCoins,duck} from './audio.mjs';
const {sin,cos,abs,max,min,exp,floor,sqrt}=Math,calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const tint={ondas:'#ffb98f',arrow:'#8ce7c8',garu:'#ffab4a',ina:'#ffd34d',yoshio:'#9fd98a'};
// boom: the moment the lights come back. count: how long the total climbs.
const acts={
 jack:{boom:3.0,count:3.6,time:9.6,title:'JACKPOT!!',mood:'jack',
  cue:[[.35,'beat'],[.8,'slam'],[1.25,'slam'],[1.7,'slam-high'],[1.95,'gl-rise'],[2.1,'beat'],[2.4,'beat'],[2.65,'beat'],[2.85,'beat'],[3.0,'gl-boom'],[3.02,'sl-jackpot'],[3.1,'coins-jack'],[3.3,'crowd'],[4.6,'gl-fever'],[6.4,'crowd']],
  talk:[[3.7,'ondas','うおおお！！ ７７７だ！！ ジャックポットだぞ！！'],[5.2,'garu','やめろォ！ 店がつぶれる！！😡'],[7.0,'ina','確率的にはほぼありえません！ でも、おめでとうございます！！']]},
 natural:{boom:2.7,count:1.7,time:7.8,title:'BLACKJACK!!',mood:'win',
  cue:[[.35,'beat'],[.5,'card'],[.95,'card'],[1.35,'gl-rise'],[1.5,'beat'],[1.8,'beat'],[2.1,'beat'],[2.4,'throw'],[2.7,'gl-boom'],[2.72,'natural'],[2.8,'coins-big'],[3.0,'crowd'],[3.7,'gl-fever']],
  talk:[[3.3,'arrow','ブラックジャックや！！ 配当は特別の2.5倍やで！！'],[5.3,'garu','一発で21だと……！？ ふざけんな！！😡']]}
};
const crew=[['garu',0,1.0,0,1.0],['ondas',-1.35,.35,.25,1.05],['arrow',1.35,.35,-.25,1.05],['nu',-2.35,-.55,.4,1],['yoshio',2.35,-.55,-.4,1.1],['ina',-.72,-1.0,0,1.15],['pero',.75,-1.0,0,1.05],['kumo',-1.75,-1.8,0,1,1.5],['suzuki',1.75,-1.8,0,1.1]];
let pool;
const halo=()=>{if(!pool){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);for(let i=0;i<=12;i++)r.addColorStop(i/12,'rgba(255,255,255,'+(1-i/12)**2.6+')');g.fillStyle=r;g.fillRect(0,0,128,128);pool=new T.CanvasTexture(c)}return pool};
export function bigWin(getWorld){
 const el=document.createElement('section');el.id='bigwin';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','大当たり');
 el.innerHTML='<div class="bigDark"></div><div class="bigFlash"></div><div class="bigNum" hidden><b>11</b><b>10</b><b>21</b></div><div class="raceSay" hidden></div><b class="bigTitle" hidden></b><div class="bigSum" hidden><small>獲得</small><b></b></div>';$('game').append(el);
 const q=s=>el.querySelector(s),cam=new T.PerspectiveCamera(50,1,.1,60);
 let S=null,home=null,act=null,kind='',win=0,t=0,last=0,cued=0,spoken=0,shake=0,ticked=-1,landed=false,done=null;
 el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();tap()});el.addEventListener('click',e=>e.stopPropagation());
 // The dark and the first moments of the party always play; after that a tap
 // fills in the total, and another leaves. Hurried thumbs must not lose it.
 function tap(){
  if(!S||t<act.boom+1.6)return;const full=act.boom+.5+act.count;if(t<full)t=full;else if(t>full+.8)t=max(t,act.time-.1)
 }
 function build(cards){
  const set=hallSet(),{scene}=set,room=[...scene.children].filter(o=>!o.isLight&&o.position.y<5),cast=troupe(scene,getWorld),m={},signs={};set.key.position.set(-3,7,6);
  // The chandelier would hang right in front of the winning pieces.
  for(const o of scene.children)if(o.position.y>5&&!o.isLight)o.visible=false;
  const lamps=scene.children.filter(o=>o.isLight).map(o=>[o,o.intensity]);
  const before=scene.children.length,fx=glitz(scene,{x:0,y:2.7,z:-4.0,w:26,h:5.6,eye:[0,.1],head:5.4,reach:6,front:[0,0,.6,5.6,4.8,3]}),stage=scene.children.slice(before);
  for(const [id,x,z,ry,k,y] of crew){const a=cast(id,x,z,ry,k,y||0);m[id]=a;signs[id]=marks(scene);signs[id].root.scale.setScalar(1.25);signs[id].root.visible=false;if(id==='garu'&&!a.gone)a.mouth=openMouth(a.a)}
  shadows(scene);m.ina?.a?.shade?.();
  // One lamp on the winning pieces while the house is dark.
  const spot=new T.PointLight(0xfff0d0,0,14,1.4);spot.position.set(0,3.4,2.6);scene.add(spot);
  const hero=group(scene),parts=[];
  if(kind==='jack'){const one=seven();for(let i=0;i<3;i++){const g=group(hero);g.add(i?one.clone():one);parts.push(g)}}
  else for(const n of cards){const c=tile(hero);c.front(n);parts.push(c.g)}
  const glow=new T.Sprite(new T.SpriteMaterial({map:halo(),color:0xffa040,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));scene.add(glow);
  const waves=[0,1,2].map(i=>{const o=new T.Mesh(new T.TorusGeometry(1,.035,8,64),new T.MeshBasicMaterial({color:i%2?0xffffff:0xffd36a,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));scene.add(o);return o});
  // Coins in the air, and the drift they pile up into.
  const disc=new T.CylinderGeometry(.15,.15,.034,14),many=(n,cast)=>{const o=new T.InstancedMesh(disc,gold,n);o.frustumCulled=false;o.castShadow=cast;o.count=0;scene.add(o);return o},air=many(kind==='jack'?300:210,false),bed=many(kind==='jack'?620:1,false);
  const drift=mesh(scene,new T.SphereGeometry(1,40,16),mat(0x8a5410,.5,.4),0,-9,0);drift.castShadow=false;drift.visible=false;
  const flock=kind==='natural'?Array.from({length:22},(_,i)=>{const c=tile(scene);c.front((i*17+5)%52);c.g.visible=false;c.g.traverse(o=>{o.castShadow=false});return c.g}):[];
  return {scene,room,stage,lamps,fx,m,signs,spot,parts,glow,waves,air,bed,drift,flock}
 }
 function release(){if(!S)return;S.scene.traverse(o=>{if(o.isMesh||o.isPoints)o.geometry.dispose();for(const m of o.isMesh?[o.material].flat():[])if(m.map?.isCanvasTexture)m.map.dispose();if(o.isInstancedMesh)o.dispose();o.shadow?.dispose?.()});S=null}
 const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),V=vec(),K=vec(1,1,1);
 const put=(o,i,x,y,z,a,b,c,s=1)=>o.setMatrixAt(i,M.compose(V.set(x,y,z),Q.setFromEuler(E.set(a,b,c)),K.setScalar(s)));
 const depth=(x,z,level)=>level*max(0,1-(x*x/22+(z-.4)**2/16));
 function coins(u){
  const rich=kind==='jack',{air,bed,drift}=S,n=air.instanceMatrix.count;air.count=u>0?n:0;
  // A burst from the middle first, then a downpour until the end.
  if(u>0)for(let i=0;i<n;i++){
   const a=i*2.4,r=noise(i),first=i%3===0,d=rich?1.15:1.5,v=u-(first?0:.25+noise(i+9)*d),lap=v<0?-1:floor(v/d),w=v<0?0:v-lap*d;let x,y,z,s=v<0?0:1;
   if(first&&lap===0){x=cos(a)*(1+3.2*r)*w;y=1.7+(3.2+2.6*noise(i+3))*w-5.2*w*w;z=.4+sin(a)*(1+2.6*r)*w+1.6*w}
   else{const j=i+lap*31;x=(noise(j)-.5)*7;y=6.4-(4.8+1.6*noise(j+5))*w;z=-2+5.4*noise(j+11)}
   if(y<depth(x,z,S.level))s=0;put(air,i,x,y,z,w*9+i,w*6,i,s)
  }
  air.instanceMatrix.needsUpdate=true;
  if(!rich)return;
  const k=smooth(u,.35,5.2);S.level=1.05*k;drift.visible=k>0;drift.position.set(0,-.03,.4);drift.scale.set(4.7,max(.001,S.level*.98),4);
  const N=bed.instanceMatrix.count;bed.count=k>0?N:0;for(let i=0;i<N;i++){const a=i*2.39996,q=sqrt((i+.5)/N),x=cos(a)*q*4.7,z=.4+sin(a)*q*4,h=depth(x,z,S.level),j=.02*sin(t*13+i);put(bed,i,x,h+.02+(noise(i)-.3)*.06+j*(k<1),z,(noise(i+1)-.5)*1.1,a,(noise(i+2)-.5)*1.1,k>noise(i+7)*.4?1:0)}
  bed.instanceMatrix.needsUpdate=true
 }
 function hero(){
  const B=act.boom,u=t-B,{parts}=S;
  if(kind==='jack')parts.forEach((g,i)=>{
   const at=.8+i*.45,k=clamp((t-at+.24)/.24),fuse=smooth(t,1.9,B),up=smooth(u,0,.5);g.visible=t>at-.24;
   g.position.set((i-1)*(1.42-.16*up),1.5+(S.tall?2.6:1.75)*up+(1-k)*.4+.07*sin(t*3+i)*up,-1.2*up+5*(1-k)**2);const tremble=fuse*(1-up)*.035;g.position.x+=tremble*sin(t*83+i);g.position.y+=tremble*cos(t*71+i*2);
   g.scale.setScalar((.72+.3*bump(t,at,at+.3)+.1*fuse*(1-up))*(1+.12*up));g.rotation.set(0,u>0?.4*sin(u*2.2+i*.5)+(1-smooth(u,0,.7))*TAU*(i%2?1:-1):-.12+.12*i,0)
  });
  else parts.forEach((g,i)=>{
   const s=i?1:-1,at=.5+i*.45,k=smooth(t,at,at+.5),pull=smooth(t,1.5,2.35),dash=clamp((t-2.42)/(B-2.42))**3,up=smooth(u,0,.45);g.visible=t>at;
   const x=s*((3.6*(1-k)+.72*k+.75*pull)*(1-dash)+.34*dash+.16*up),shiver=.03*pull*(1-dash);
   g.position.set(x+shiver*sin(t*87+i),1.5+(S.tall?2.7:1.75)*up+.05*sin(t*2.4+i*2)*(1-pull)+shiver*cos(t*77),(i?.03:0)-1.2*up);g.scale.setScalar(1.15+.35*bump(u,-.02,.5));
   g.rotation.set(0,(1-k)*PI*3*s+(u>0?s*.18+.16*sin(u*2):0)+(u>0?(1-smooth(u,0,.6))*TAU*s:0),-s*(.05+.3*pull*(1-dash)+.09*up))
  });
  const fuse=smooth(t,kind==='jack'?1.8:1.4,B);S.glow.position.set(0,u>0?(S.tall?4.1:3.2):1.5,u>0?-2.2:-.9);S.glow.scale.setScalar(u>0?8:4+6*fuse+.3*sin(t*24)*fuse);S.glow.material.opacity=u>0?.35:.25+.6*fuse;
  S.waves.forEach((o,i)=>{const w=(u-i*.13)/.9;o.visible=w>0&&w<1;if(!o.visible)return;o.position.set(0,1.5,.3);o.scale.setScalar(.4+7*(1-(1-w)**2.4));o.material.opacity=(1-w)**1.5;o.rotation.z=i});
  S.flock.forEach((g,i)=>{const v=u-noise(i)*.12,a=i*2.4;g.visible=v>0&&v<3.6;if(!g.visible)return;const r=.7+2.2*noise(i+4),d=1-exp(-v*2.6);g.position.set(cos(a)*r*1.35*d+.2*sin(v*3+i),1.6+(sin(a)*1.5+1.2)*d-.42*v*v,.3+2.2*d*noise(i+8));g.scale.setScalar(.42);g.rotation.set(v*(3+3*noise(i)),v*(2+4*noise(i+2)),v*2+i)})
 }
 function crowd(u){
  const rich=kind==='jack',{m,signs}=S;
  crew.forEach(([id,x,z],i)=>{
   const a=m[id],s=signs[id];if(a.gone)return;a.root.visible=u>0;s.root.visible=false;if(u<=0)return;
   const lift=rich?depth(x,z,S.level)*.82:0,wild=rich?1:.72,p=u*(6.2+.5*(i%3))+i*1.9;let sign='';
   if(id==='garu'){// The one man in the house who isn't celebrating.
    const fall=smooth(u,.5,1);a.set(t,{dy:lift,lean:.35*fall+.12*sin(u*17)*(u<3),roll:.1*sin(u*21),look:-.25+.3*abs(sin(u*8)),turn:.5*sin(u*9),yaw:.35*sin(u*3),hop:.12*abs(sin(u*11))});a.mouth?.(.55+.45*abs(sin(t*12)));sign=u%2<1?'bang':'sweat'
   }else a.set(t,{dy:lift,hop:(id==='kumo'?.25:.75)*wild*abs(sin(p))*smooth(u,0,.3),roll:.2*wild*sin(p),look:-.22,yaw:(id==='arrow'&&rich||id==='yoshio')?(u*5)%TAU:.4*sin(p*.5),lean:.16*sin(p*2),talk:true,dx:id==='kumo'?.6*sin(u*2):.12*sin(p*.7)});
   if(!sign)sign=['burst','note','','burst','bang'][(i+floor(u*.9))%5];
   if(sign){s.root.position.copy(a.root.position).add(vec(.42,(id==='kumo'?1.75:1.72)*a.k,.3));s.show(sign,(u+i)%4,1,cam)}
  })
 }
 // Eleven and ten close in with their cards and meet as twenty-one.
 function sums(){
  const el=q('.bigNum');if(kind!=='natural')return;const u=t-act.boom,pull=smooth(t,1.5,2.35),dash=clamp((t-2.42)/(act.boom-2.42))**3,W=$('view').clientWidth,w=min(W,520);el.hidden=t<.9||u>1.5;
  [...el.children].forEach((b,i)=>{if(i<2){const s=i?1:-1,k=smooth(t,.95+.35*i,1.2+.35*i);b.hidden=u>=0||t<.95+.35*i;b.style.transform='translate(-50%,-50%) translateX('+(s*w*(.2+.12*pull)*(1-dash)).toFixed(1)+'px) scale('+(k*(1+.35*pull)+.02*pull*sin(t*70)).toFixed(3)+')'}
   else{b.hidden=u<0;b.style.transform='translate(-50%,-50%) scale('+(1+1.6*exp(-max(0,u)*7)+.9*smooth(u,1.05,1.5)).toFixed(3)+')';b.style.opacity=1-smooth(u,1.05,1.5)}})
 }
 function finish(){hushCoins();duck(false);release();home[0].insertBefore($('view'),home[1]);el.hidden=true;marquee();const f=done;done=null;f?.()}
 return {get active(){return !!S},get debug(){return {t,act}},tap,
  // cards: the ace and its partner, for a natural.
  open(which,net,then,cards=[0,12],pure=true){
   kind=which;act={...acts[kind]};if(kind==='natural'){if(cards[0]%13)cards=[...cards].reverse();if(!pure)act.talk=[[3.3,'arrow','ブラックジャックや！！ ようそろえたな、あんた！！'],[5.3,'garu','おい……なんでそこにAがある！？😡']]}win=net;done=then;const view=$('view');home=[view.parentNode,view.nextSibling];el.insertBefore(view,el.firstChild);el.hidden=false;el.className=kind;marquee();duck(true);q('.bigNum').hidden=true;
   S=build(cards);S.level=0;t=0;last=performance.now();cued=spoken=shake=0;ticked=-1;landed=false;q('.raceSay').hidden=q('.bigTitle').hidden=q('.bigSum').hidden=true
  },
  frame(now,force=0){
   if(!S||!force&&now-last<15)return;const dt=force||min(.1,(now-last)/1000);last=now;t+=dt;S.tall=$('view').clientWidth<$('view').clientHeight;const B=act.boom,u=t-B;
   while(act.cue[cued]&&t>=act.cue[cued][0]){const n=act.cue[cued++][1];sound(n);if(n.startsWith('slam'))shake=.9;if(n==='gl-boom')shake=2.4}
   while(act.talk[spoken]&&t>=act.talk[spoken][0]){const [,who,text]=act.talk[spoken++],c=q('.raceSay');c.hidden=false;c.innerHTML='<b style="--tone:'+tint[who]+'">'+chars[who]+'</b>'+text;c.classList.remove('in');void c.offsetWidth;c.classList.add('in')}
   const lit=u>=0;for(const o of [...S.room,...S.stage])o.visible=lit;for(const [o,k] of S.lamps)o.intensity=lit?k:k*.12;
   S.scene.background.setHex(lit?0x1c0812:0x020104);S.spot.intensity=lit?0:26*smooth(t,.3,.9)*(1+.5*smooth(t,1.9,B));
   if(lit&&q('.bigTitle').hidden){const b=q('.bigTitle');b.textContent=act.title;b.hidden=false;q('.bigSum').hidden=false}
   coins(u);hero();crowd(u);sums();
   if(lit){S.fx.tick(t,act.mood,1);marquee(act.mood)}else marquee();
   if(lit&&u-dt<0)flare(kind==='jack'?'rainbow':'gold');q('.bigFlash').style.opacity=lit?(calm()?.35:.9)*exp(-u*4.5):0;q('.bigDark').style.opacity=lit?0:1;
   // The total climbs, then lands with a thump of its own.
   if(lit){const k=clamp((u-.5)/act.count),n=Math.round(win*(1-(1-k)**2.2)),b=q('.bigSum b');b.textContent='＋'+fmt(k<1?n:win);q('.bigSum').style.setProperty('--k',k);const step=floor(k*24);if(step!==ticked&&k>0&&k<1){ticked=step;sound('sl-coin'+min(8,floor(k*9)))}if(k===1&&!landed){landed=true;q('.bigSum').classList.remove('land');void q('.bigSum').offsetWidth;q('.bigSum').classList.add('land');sound('slam21');shake=max(shake,1.2);flare('gold')}}else q('.bigSum').classList.remove('land');
   const v=$('view'),W=v.clientWidth||1,H=v.clientHeight||1,tall=W<H,quiet=calm();shake*=exp(-dt*5);const s=quiet?0:shake*.1,back=smooth(u,-.02,.55);
   const near=(kind==='jack'?4.9:4.4)*(1-.12*smooth(t,.4,B)),wide=(tall?5.5:12)*(1-.06*smooth(u,.6,6)),width=lit?near*.8+(wide-near*.8)*back:tall?near:near*2.1;
   const e=[(lit&&!quiet?.55*sin(u*.7):0)+s*sin(t*71),(lit?1.35+.5*back:1.5)+s*cos(t*83),7],c=[0,lit?(tall?2.3:2.35):1.5,0];
   cam.position.set(...e);cam.lookAt(...c);cam.rotateZ(quiet?0:s*.25*sin(t*61)+(lit?.025*sin(u*1.7):0));cam.aspect=W/H;cam.fov=clamp(max(lit?34:24,360/PI*Math.atan(width/2/Math.hypot(e[0],e[1]-c[1],e[2])/cam.aspect)),16,84);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   getWorld().project(S.scene,cam,true);if(t>=act.time)finish()
  }}
}
