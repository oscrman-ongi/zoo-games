// What happens when a prank lands: a few seconds of 3D trouble, with the
// player's own hands in two of them. The engine has already decided the
// outcome; only the dodge and the picking up are played here.
import {T,PI,TAU,vec,group,mat,light,box,cyl,ball,ring,gold,ivory,black,leather} from './sculpt.mjs';
import {hallSet,rainfall,soft,smooth,bump,noise,troupe} from './sets.mjs';
import {marks} from './seatmates.mjs';
import {openMouth} from './boss.mjs';
import {glitz,marquee,flare} from './glitz.mjs';
import {shadows} from './world.mjs';
import {clamp} from './rules.mjs';
import {$,chars} from './ui.mjs';
import {sound} from './audio.mjs';
const {sin,cos,abs,max,min,exp,floor}=Math,calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const tint={ondas:'#ffb98f',arrow:'#8ce7c8',garu:'#ffab4a',kumo:'#a9e0ff',nu:'#ffcf82',ina:'#ffd34d',yoshio:'#9fd98a',pero:'#ff9d8f',suzuki:'#ffe27a'};
const LAND=.42;
// who stands where: id, x, z, facing, size. `talk` is [from, who, line], `cue` is [at, sound].
const scenes={
 ondas:{time:4.2,cast:[['ondas',-.75,0,.5,1.05],['yoshio',.75,0,-.5,1.1],['garu',4.6,-.8,-1.2,1.1],['nu',-2.3,-1.3,.6,1]],
  talk:[[.5,'ondas','……誰だ、今投げたのは。お前か！'],[1.35,'yoshio','ちゃうちゃう！ 俺ちゃうって！ だれか助けろや！'],[2.7,'garu','コラァ！ 店の中で殴るんじゃねえ！😡']],
  cue:[[LAND,'ting'],[.95,'ondas-up'],[1.35,'punch'],[1.7,'punch'],[2.05,'punch'],[2.4,'punch'],[2.7,'roar'],[2.75,'punch'],[3.1,'slam']],
  act(m,t){const hits=[1.35,1.7,2.05,2.4,2.75,3.1],h=max(0,...hits.map(a=>bump(t,a-.14,a+.2)*(t>a-.14&&t<a+.2))),angry=smooth(t,.5,.9),run=smooth(t,1.9,3.0),fight=t>1.1;
   m.ondas.set(t,{lean:-.3*bump(t,LAND,.75)+.12*angry+.4*h,roll:.05*sin(t*34)*angry*(1-h),dx:.35*smooth(t,1,1.3)+.25*h,yaw:.6*angry,hop:.12*abs(sin(t*9))*fight,talk:t>.5&&t<1.3});m.sign('ondas',t>.5&&t<1.3?'bang':'',t-.5);
   m.yoshio.set(t,{lean:-.55*h,roll:.22*sin(t*21)*fight,hop:.3*h,yaw:-.5*h,dx:.22*h+.12*smooth(t,1.3,3),look:-.2*h,talk:t>1.35&&t<2.6});m.sign('yoshio',fight?'dizzy':'',t);
   m.garu.set(t,{dx:-3.1*run,walk:run>0&&run<1?13:0,lean:.28*run,yaw:-.2+.5*run,hop:.1*abs(sin(t*10))*(run>0),talk:t>2.7});m.shout(t>2.65?.6+.4*abs(sin(t*13)):0);m.nu.set(t,{hop:.2*abs(sin(t*8)),look:-.1});m.dust(t,1.2,[0,.55,.35],1)}},
 arrow:{time:5.4,cast:[['arrow',0,0,0,1.15],['nu',-2.0,-1.1,.5,1],['pero',1.95,-1.0,-.5,1.05]],
  talk:[[.45,'arrow','うわあああ！ なんやなんや！？'],[1.5,'arrow','ワイのチップが！ 見んといて！ 拾わんといて！']],cue:[[LAND,'ting'],[.5,'arrow'],[.95,'slam'],[1.0,'sl-win']],
  act(m,t){const fall=smooth(t,.7,1.0);m.arrow.set(t,{hop:.75*bump(t,LAND,.95),fall:-1.25*fall,dy:.2*fall,roll:.1*sin(t*22)*(t<3),dz:-.5*fall,look:-.2});m.sign('arrow',t>LAND&&t<1?'bang':fall?'dizzy':'',t);m.nu.set(t,{lean:.25*smooth(t,1.2,1.6),look:.2});m.pero.set(t,{lean:.2*smooth(t,1.3,1.8)});m.scatter(t-.95)}},
 kumo:{time:3.9,cast:[['kumo',0,0,0,1.0,.55],['pero',-1.6,.2,.4,1.05],['suzuki',1.7,-.1,-.4,1.1]],
  talk:[[.6,'kumo','いま……ぶつけたね？ もう、怒ったよ！😡'],[2.2,'pero','わっ、店の中なのに雨だ。プリンが濡れます']],cue:[[LAND,'ting'],[.7,'kumo'],[1.4,'steam'],[1.75,'bust'],[1.8,'sweep']],
  act(m,t){const a=smooth(t,.55,1.4);m.kumo.set(t,{dy:.1*sin(t*2)+.5*a,roll:.06*sin(t*31)*a,lean:-.3*bump(t,LAND,.8)});m.redden('kumo',a);m.sign('kumo',a>.3&&t<2.4?'bang':'',t-.8);m.rain(t>1.7);m.pero.set(t,{hop:t>1.9?.18*abs(sin(t*9)):0,roll:t>1.9?.1*sin(t*9):0,look:-.25*a});m.suzuki.set(t,{lean:.35*smooth(t,1.8,2.2),look:.25});m.sign('pero',t>1.9?'sweat':'',t)}},
 ina:{time:4.4,cast:[['ina',0,.2,0,1.2],['garu',-1.7,.5,.9,1.05],['suzuki',1.75,.4,-.9,1.1]],
  talk:[[.55,'ina','待ってください。なぜ投げたのか、根拠を3つ述べてください！'],[1.7,'ina','まず前提がおかしいです。次に定義が曖昧です。さらに因果が逆です！'],[3.0,'garu','……長えな。いつ終わるんだ、これ']],cue:[[LAND,'ting'],[.55,'caught'],[1.7,'react'],[3,'nu']],
  act(m,t){const nod=smooth(t,1.6,2.6);m.ina.set(t,{hop:.18*bump(t,LAND,.8)+.07*abs(sin(t*7))*(t>.6),talk:t>.55&&t<3,lean:.1*sin(t*5)*(t>.6)});m.sign('ina',t>.5&&t<1.5?'bang':'',t);m.garu.set(t,{lean:.24*nod+.06*sin(t*2.2)*nod,look:.45*nod});m.suzuki.set(t,{lean:.2*nod,look:.4*nod+.1*sin(t*2)*nod});m.sign('garu',nod>.7?'sweat':'',t)}},
 garu:{time:5.0,cast:[['garu',0,0,0,1.25],['arrow',-2.0,-1.3,.5,1],['yoshio',2.0,-1.3,-.5,1.05]],
  talk:[[.55,'garu','俺に投げるとは、いい度胸だ……😡'],[1.5,'garu','昭和の灰皿を、食らえ！！']],cue:[[LAND,'ting'],[.6,'roar'],[1.5,'gl-rise'],[2.25,'throw']],
  act(m,t){const a=smooth(t,.5,1.2),wind=smooth(t,1.4,2.0)*(1-smooth(t,2.2,2.32)),toss=bump(t,2.2,2.7);m.garu.set(t,{lean:-.3*bump(t,LAND,.75)-.35*wind+.55*toss,roll:.05*sin(t*37)*a*(t<2.2),yaw:-.5*wind+.3*toss,hop:.22*wind,look:-.1*wind,talk:t<1.4&&t>.6});m.redden('garu',a*(1-.5*smooth(t,3,4)));m.shout(t>.6&&t<2.7?.5+.5*abs(sin(t*12)):0);m.sign('garu',a>.4&&t<2.2?'bang':'',t-.7);for(const id of ['arrow','yoshio']){m[id].set(t,{hop:.2*abs(sin(t*8)),look:-.1,roll:.06*sin(t*11)});m.sign(id,t>1.2?'sweat':'',t)}m.tray(t)}},
 nu:{time:3.7,cast:[['nu',0,0,0,1.2],['garu',2.3,-1.4,-.9,1.05]],
  talk:[[.5,'nu','ひゃっ！？ な、なにも隠してへんで！'],[1.9,'nu','……あ、落ちてもうた。見んかったことにしてや']],cue:[[LAND,'ting'],[.5,'nu'],[1.1,'ting'],[1.35,'pickup']],
  act(m,t){m.nu.set(t,{hop:.9*bump(t,LAND,1.05),roll:.12*sin(t*24)*(t<1.4),look:.35*smooth(t,1.5,1.9),twist:.3*sin(t*3)*(t>1.6)});m.sign('nu',t<1.4&&t>LAND?'bang':t>1.7?'sweat':'',t);m.garu.set(t,{turn:.3*sin(t)});m.loot(t-.85)}},
 suzuki:{time:3.7,cast:[['suzuki',0,0,0,1.25],['garu',-2.3,-1.0,.8,1.05],['pero',2.0,-1.0,-.5,1.05]],
  talk:[[.6,'suzuki','おっと……！ お盆が……！'],[1.9,'suzuki','失礼いたしました。お詫びに一杯、お持ちします']],cue:[[LAND,'ting'],[.95,'glass'],[1.05,'glass'],[1.1,'slam'],[2,'greet']],
  act(m,t){const sway=bump(t,LAND,1.3),bow=smooth(t,1.8,2.2)*(1-smooth(t,3.0,3.4));m.suzuki.set(t,{roll:.45*sin(t*9)*sway,lean:.7*bow-.2*sway,hop:.2*sway,look:.2*bow});m.sign('suzuki',t>LAND&&t<1.5?'sweat':'',t);m.garu.set(t,{lean:.3*smooth(t,1.1,1.4),look:.2,yaw:.3});m.pero.set(t,{hop:.2*bump(t,1,1.4)});m.serve(t)}},
 yoshio:{time:3.8,cast:[['yoshio',0,.2,0,1.25],['nu',-3.6,-1,.9,1],['arrow',3.6,-1,-.9,1],['pero',-3.2,.5,1.0,1.05],['ondas',3.3,.6,-1.0,1]],
  talk:[[.5,'yoshio','なめんな！！'],[1.4,'yoshio','だれか助けろや！！ 200人切りの俺に、何すんねん！']],cue:[[LAND,'ting'],[.5,'punch'],[.55,'roar'],[1.4,'roar'],[2.2,'hush']],
  act(m,t){const r=smooth(t,1.1,2.3);m.yoshio.set(t,{hop:.3*abs(sin(t*7.5))*(t>.5),roll:.14*sin(t*15)*(t>.5),look:-.25,talk:t>.5&&t<3});m.sign('yoshio',t>.5?'bang':'',t%1.2);[['nu',1.9],['pero',1.6],['arrow',-1.9],['ondas',-1.6]].forEach(([id,d])=>m[id].set(t,{dx:d*r,walk:r>0&&r<1?12:0,lean:.2*r,hop:r===1?.1*abs(sin(t*8)):0}))}},
 pero:{time:3.6,cast:[['pero',0,.2,0,1.25],['garu',-1.9,-.5,.7,1.05],['ondas',1.9,-.5,-.7,1]],
  talk:[[.55,'pero','あれ、落としましたよ。はい、どうぞ'],[1.9,'garu','……ったく、怒る気が失せちまった']],cue:[[LAND,'ting'],[.7,'chip'],[1.5,'resolve'],[2,'greet']],
  act(m,t){const k=smooth(t,1.4,2);m.pero.set(t,{hop:.2*bump(t,LAND,.8),lean:.25*bump(t,.6,1.6),tilt:.12*sin(t*2)});m.sign('pero',t>1.3?'note':'',t);m.garu.set(t,{roll:.05*sin(t*2)*k,look:-.05+.1*k});m.ondas.set(t,{roll:.06*sin(t*2.4)*k,hop:.05*abs(sin(t*2.4))*k})}}
};
// Everybody at once: a ball of dust with friends flying in and out of it.
const RIOT={time:5.4,cast:[['ondas',-1.1,.3,.8,1.05],['yoshio',.3,.5,-.5,1.1],['garu',1.3,.1,-.9,1.15],['arrow',-.3,-.8,.3,1.05],['nu',-2.1,-.6,.9,1],['kumo',1.9,-1.0,-.5,.95,.7],['suzuki',2.4,.5,-1,1.05],['pero',-2.6,.6,1,1.05],['ina',.3,-1.7,0,1.15,.4]],
 talk:[[.5,'garu','てめえら、いい加減にしろ！！😡'],[1.7,'ina','全員、論理破綻です！！ 説明してください！！'],[3.0,'yoshio','だれか助けろや！！！']],cue:[[.05,'gl-boom'],[.3,'roar'],[.6,'punch'],[.95,'glass'],[1.2,'punch'],[1.5,'punch'],[1.8,'gl-fever'],[2.1,'glass'],[2.4,'punch'],[2.8,'roar'],[3.1,'punch'],[3.5,'glass'],[3.9,'punch'],[4.3,'slam']],
 act(m,t){this.cast.forEach(([id,x,z],i)=>{const p=t*(2.1+.35*(i%3))+i*2.2,leap=max(0,sin(p)),into=.5+.5*sin(p*.5),a=m[id];if(id==='ina'){a.set(t,{hop:.25*abs(sin(t*6)),talk:true,yaw:.4*sin(t*4)});return}
  a.set(t,{dx:-x*.55*into+.25*sin(p*1.7),dz:-z*.4*into+.2*cos(p*1.3),hop:1.15*leap*leap,roll:.6*sin(p*1.4),lean:.45*sin(p*1.9),yaw:1.3*sin(p),tip:leap>.5?.4*sin(p*2):0});m.sign(id,['bang','dizzy','burst','sweat'][(i+floor(t*1.1))%4],t+i)});
  m.shout(.5+.5*abs(sin(t*11)));m.redden('garu',.9);m.redden('kumo',.9);m.dust(t,0,[0,.6,.6],2.3);m.debris(t)}};
// One line on what each of them does, for the menus.
export const temper={ondas:'殴り合いになり、ガルおじが止めに行く',arrow:'驚いてチップを落とす',garu:'灰皿が飛んでくる。よければ賞金',kumo:'大雨で、次のレースがぬかるむ',nu:'隠していた道具を落とす',suzuki:'お詫びの一杯をくれる',ina:'説教が始まり、見張りが甘くなる',yoshio:'大声で、騒ぎが2つ進む',pero:'場がなごみ、騒ぎがおさまる'};
export function ruckus(getWorld){
 const el=document.createElement('section');el.id='ruckus';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','いたずら');
 el.innerHTML='<div class="raceSay" hidden></div><b class="raceBig" hidden></b><div class="crack" hidden></div><div class="ruckAct" hidden><b></b><i><u></u></i></div><div class="ruckNote" hidden></div>';$('game').append(el);
 const q=s=>el.querySelector(s),cam=new T.PerspectiveCamera(50,1,.1,60);
 let S=null,home=null,ev=null,part=null,t=0,last=0,spoken=0,cued=0,done=null,queue=[],taps=0,dodge=0,shake=0,score=0,note='';
 const big=(text,cls='',ms=1100)=>{const b=q('.raceBig');b.className='raceBig '+cls;b.textContent=text;b.hidden=false;void b.offsetWidth;b.classList.add('in');clearTimeout(big.t);big.t=setTimeout(()=>b.hidden=true,ms)};
 const say=(who,text)=>{const c=q('.raceSay');c.hidden=false;c.innerHTML='<b style="--tone:'+tint[who]+'">'+chars[who]+'</b>'+text;c.classList.remove('in');void c.offsetWidth;c.classList.add('in')};
 el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();tap()});el.addEventListener('click',e=>e.stopPropagation());
 function tap(){
  if(!S||part.end)return;
  if(ev?.play==='pick'&&part.kind==='arrow'&&t>1.3&&t<4.9){taps++;sound('sl-coin'+min(8,taps));S.grab=taps;return}
  if(ev?.play==='dodge'&&part.kind==='garu'&&t>1.5&&t<3){if(!dodge)dodge=t;return}
  if(t>1.2&&!ev?.play)t=max(t,part.time-.25)
 }
 function build(plan){
  const set=hallSet(),{scene}=set,cast=troupe(scene,getWorld),m={},signs={},skins={};set.key.position.set(-3,7,6);
  const fx=glitz(scene,{x:0,y:2.7,z:-4.0,w:26,h:5.6,eye:[0,-.05],head:5.4,reach:6,front:[0,0,.6,5.6,4.6,3]});
  for(const [id,x,z,ry,k,y] of plan.cast){const a=cast(id,x,z,ry,k,y||0);m[id]=a;signs[id]=marks(scene);signs[id].root.scale.setScalar(1.25);signs[id].root.visible=false;if(id==='garu'&&!a.gone)a.mouth=openMouth(a.a)}
  shadows(scene);for(const id of ['garu','kumo'])if(m[id]&&!m[id].gone){skins[id]=[];m[id].root.traverse(o=>{if(!o.isMesh||!o.material?.color)return;const c=o.material.clone();c.onBeforeCompile=o.material.onBeforeCompile;o.material=c;skins[id].push([c,c.color.clone()])})}
  m.ina?.a?.shade?.();
  const thing=group(scene);if(ev.thing==='chip'){cyl(thing,mat(0xc0143c,.3),0,0,0,.13,.045);cyl(thing,gold,0,0,0,.08,.05)}else{cyl(thing,mat(0xd5f3ef,.1,.4,{transparent:true,opacity:.75}),0,0,0,.09,.28,.12);if(ev.thing==='drink')cyl(thing,mat(0xff9a3a,.2),0,-.03,0,.08,.18,.1)}
  const puffs=Array.from({length:26},(_,i)=>{const o=new T.Sprite(new T.SpriteMaterial({map:soft(),color:0xf3dcc0,transparent:true,depthWrite:false}));o.visible=false;scene.add(o);return o});
  const chips=Array.from({length:14},(_,i)=>{const g=group(scene);cyl(g,mat([0xc0143c,0x1c5fae,0x1d7a4a,0x222222][i%4],.3),0,0,0,.15,.05);cyl(g,ivory,0,0,0,.09,.055);g.visible=false;return g});
  const tray=group(scene);cyl(tray,mat(0x9fd3e6,.08,.25,{transparent:true,opacity:.9}),0,0,0,.3,.12,.35,8);ring(tray,ivory,0,.07,0,.26,.025,8);tray.visible=false;
  const plate=group(scene);cyl(plate,mat(0xd9d9e6,.2,.7),0,0,0,.42,.03,.42);const glasses=[0,1,2].map(i=>{const g=group(scene);cyl(g,mat([0xffb84a,0x9fe0ff,0xff8a9a][i],.12,.3,{transparent:true,opacity:.85}),0,0,0,.07,.24,.1);return g});plate.visible=false;glasses.forEach(g=>g.visible=false);
  const prize=group(scene);box(prize,mat(0x8c1020,.4),0,.16,0,.46,.32,.34,.04);box(prize,gold,0,.16,0,.09,.34,.36);box(prize,gold,0,.16,0,.48,.34,.08);const shine=ring(prize,light(0xffe08a),0,.02,0,.42,.025,36);prize.visible=false;
  const pour=rainfall(scene,200);const wet=scene.children.at(-1);wet.visible=false;
  Object.assign(m,{sign(id,name,u){const a=m[id],s=signs[id];if(!name||a.gone){s.root.visible=false;return}s.root.position.copy(a.root.position).add(vec(.42,(id==='kumo'?1.75:1.72)*a.k,.3));s.show(name,((u%4)+4)%4,1,cam)},
   shout(k){m.garu?.mouth?.(k)},redden(id,k){for(const [c,o] of skins[id]||[])c.color.setRGB(o.r*(1+.2*k),o.g*(1-.62*k),o.b*(1-.68*k))},
   dust(t,from,[x,y,z],r){puffs.forEach((p,i)=>{const u=(t*1.3+i*.137)%1,on=t>from;p.visible=on;if(!on)return;const a=i*2.4;p.position.set(x+cos(a)*r*(.35+.65*u),y+.75*abs(sin(a*1.7))*u*r*.6,z+sin(a)*r*.4+.3);p.scale.setScalar((.35+.9*u)*(.6+r*.25));p.material.opacity=.8*(1-u)*min(1,(t-from)*3)})},
   scatter(u){chips.forEach((c,i)=>{const got=i<(S?.grab||0)*2;c.visible=u>0&&!(got&&u>9);if(u<=0)return;const a=i*2.4+.4,r=.45+1.15*noise(i),k=clamp(u/.55),x=cos(a)*r,z=.75+.55*sin(a)*r;if(got){c.at??=u;const g=clamp((u-c.at)/.35);c.position.set(x*(1-g),.05+g*1.4,z+g*3.4);c.rotation.set(g*9,g*7,0);c.visible=g<1;return}c.position.set(x*k,.04+1.5*k*(1-k)*2,z*k);c.rotation.set((1-k)*9,i,(1-k)*7);c.scale.setScalar(1+.08*sin(t*9+i))})},
   rain(on){wet.visible=on;if(on)pour(t)},
   tray(t){const u=(t-2.3)/.62,away=dodge&&S.safe,hand=m.garu.root.localToWorld(vec(.75,1.0,.3));tray.visible=t>1.4&&u<1.5;if(u<=0){tray.position.copy(hand);tray.rotation.set(t*2,0,.4);return}const to=cam.position.clone().add(vec(away?1.1:0,away?.1:-.05,away?1:-.55));tray.position.lerpVectors(hand,to,u);tray.position.y+=.5*sin(PI*min(1,u));tray.rotation.set(t*17,t*4,t*11)},
   serve(t){plate.visible=true;const k=smooth(t,.7,1.05),h=m.suzuki.root.localToWorld(vec(.62,.95,.35)),back=t>2.4;plate.position.set(h.x+.25*k,back?h.y:h.y*(1-k)+.03,h.z+.4*k);plate.rotation.set(back?0:.2*sin(t*20)*(t>LAND&&k<1),0,back?0:.35*bump(t,LAND,1));glasses.forEach((g,i)=>{g.visible=back?i===0:true;const f=smooth(t,.6+.08*i,1.0+.08*i);if(back)g.position.set(h.x,h.y+.13,h.z);else{g.position.set(h.x+(i-1)*.2+f*(i-1)*.6,(h.y+.13)*(1-f*f)+.08,h.z+.7*f);g.rotation.set(f*1.5,0,f*(i-1)*1.4)}if(back)g.rotation.set(0,0,0)})},
   loot(u){prize.visible=!!ev.item&&u>0;if(u<=0)return;const k=clamp(u/.6);prize.position.set(.95*k,1.0*(1-k*k)+.5*sin(PI*k)+(u>.6?.05*abs(sin(t*5)):0),.75*k);prize.rotation.set((1-k)*4,t*1.4,(1-k)*3);shine.scale.setScalar(1+.2*sin(t*6))},
   debris(t){chips.forEach((c,i)=>{c.visible=true;const u=(t*.55+i*.17)%1,a=i*2.4;c.position.set(cos(a)*(.4+2.6*u),.5+4.4*u*(1-u)+.4*noise(i),.5+sin(a)*1.2*u+u);c.rotation.set(t*8+i,t*5,i)});glasses.forEach((g,i)=>{g.visible=true;const u=(t*.5+i*.33)%1;g.position.set(-2.4+4.8*(i%2?u:1-u),.7+3.6*u*(1-u),.6-.4*i);g.rotation.set(t*9,0,t*7)});tray.visible=true;const u=(t*.6)%1;tray.position.set(2.6-5.4*u,.9+3.2*u*(1-u),1.1);tray.rotation.set(t*15,0,t*8)}});
  return {scene,key:set.key,m,thing,fx}
 }
 function release(){if(!S)return;S.scene.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine||o.isSprite){if(!o.isSprite)o.geometry.dispose();for(const m of [o.material].flat())if(m.map?.isCanvasTexture&&!o.isSprite)m.map.dispose()}if(o.isInstancedMesh)o.dispose();o.shadow?.dispose?.()});S=null}
 function begin(kind){part=kind==='riot'?{kind,...RIOT}:{kind,...scenes[kind]};part.act=(kind==='riot'?RIOT:scenes[kind]).act;release();S=build(part);t=0;last=performance.now();spoken=cued=taps=0;dodge=0;score=0;q('.raceSay').hidden=q('.raceBig').hidden=q('.ruckAct').hidden=q('.ruckNote').hidden=q('.crack').hidden=true;
  if(kind==='riot'){flare('rainbow');big('大乱闘！！','good riot',1700)}}
 function finish(){
  if(queue.length){begin(queue.shift());return}
  release();home[0].insertBefore($('view'),home[1]);el.hidden=true;marquee();const f=done;done=null;f?.(score)
 }
 // A tap that comes in time leans you out of the way; too early or never, and it hits.
 function judge(){
  if(part.kind==='garu'&&ev.play==='dodge'){
   const a=q('.ruckAct'),from=2.32,to=2.98;if(t>1.5&&t<to&&!dodge){a.hidden=false;a.className='ruckAct '+(t>from?'now':'');a.firstChild.textContent=t>from?'今だ！ タップ！':'まだ……よく見て';a.querySelector('u').style.width=clamp((t-1.5)/(to-1.5))*100+'%'}else a.hidden=true;
   if(S.safe===undefined&&(dodge||t>=to)){S.safe=!!dodge&&dodge>=from;S.at=t;if(S.safe)big('よけた！！','good');else if(dodge)big('早すぎた！','bad')}
   if(S.safe!==undefined&&!S.done&&t>=to-.02){S.done=true;score=S.safe?1:0;if(S.safe){sound('sweep');sound('glass');flare('gold');note='度胸を認めて ＋'+ev.gain}else{sound('glass');sound('punch');shake=1.6;q('.crack').hidden=false;big('直撃！','bad');flare('red');note='罰金を取られた'}}
  }
  if(part.kind==='arrow'&&ev.play==='pick'){const a=q('.ruckAct');a.hidden=t<1.3||t>4.9;a.className='ruckAct now';a.firstChild.textContent=taps>=7?'全部拾った！':'連打で拾え！';a.querySelector('u').style.width=clamp((4.9-t)/3.6)*100+'%';score=clamp(taps/7);note='拾ったチップ ＋'+Math.round(ev.gain*score/10)*10;if(taps>=7&&t<4.3)t=4.3}
 }
 return {get active(){return !!S},get debug(){return {t,part}},tap,
  open(e,then){
   ev=e;done=then;queue=e.riot?['riot']:[];note='';const view=$('view');home=[view.parentNode,view.nextSibling];el.insertBefore(view,el.firstChild);el.hidden=false;begin(e.target)
  },
  frame(now,force=0){
   if(!S||!force&&now-last<15)return;const dt=force||min(.1,(now-last)/1000);last=now;t+=dt*(part.kind==='garu'&&ev.play&&t>2.3&&t<2.98&&!dodge?.55:1);
   while(part.talk[spoken]&&t>=part.talk[spoken][0]){const [,who,text]=part.talk[spoken++];say(who,text)}
   while(part.cue[cued]&&t>=part.cue[cued][0]){const n=part.cue[cued++][1];sound(n);if(['punch','slam','bust','gl-boom'].includes(n))shake=max(shake,n==='punch'?.55:1)}
   judge();if(!S)return;const riot=part.kind==='riot',first=part.cast[0];part.act(S.m,t);
   if(!riot){const a=S.m[first[0]],u=clamp(t/LAND),to=a.root.position.clone().add(vec(0,1.25*a.k,.3));S.thing.visible=t<LAND+.55;if(u<1){S.thing.position.lerpVectors(vec(.7,1.1,5.4),to,u);S.thing.position.y+=.5*sin(PI*u)}else{const v=t-LAND;S.thing.position.set(to.x+1.6*v,to.y+1.8*v-6*v*v,to.z+1.2*v)}S.thing.rotation.set(t*14,t*9,0)}else S.thing.visible=false;
   const tail=part.time-(riot?1.5:1.25),n=q('.ruckNote'),words=[riot?'配当1.5倍！ 45秒間、誰にも見られない':note||ev.text,!riot&&ev.table,!riot&&!ev.riot&&ev.chaos>0?'騒ぎ '+ev.chaos+' / 4　続けて当てると大乱闘':''].filter(Boolean);if(t>tail&&n.hidden){n.hidden=false;n.innerHTML=words.map((w,i)=>i?'<small>'+w+'</small>':'<b>'+w+'</b>').join('')}else if(!n.hidden&&n.firstChild&&n.firstChild.textContent!==words[0])n.firstChild.textContent=words[0];
   const mood=riot?'jack':part.kind==='garu'?t<3.1?'tense':S.safe?'win':'lose':part.kind==='pero'?'idle':t>.5?'hot':'idle';S.fx.tick(t,mood,riot?1:.6);marquee(mood);
   const v=$('view'),W=v.clientWidth||1,H=v.clientHeight||1,tall=W<H,quiet=calm();shake*=exp(-dt*6);const s=quiet?0:shake*.11,lean=part.kind==='garu'&&S.safe?bump(t,S.at,S.at+.9):0,push=1-.1*smooth(t,.3,part.time);
   const width=(riot?tall?5.2:9.5:tall?part.kind==='ondas'||part.kind==='yoshio'?4.4:3.7:8)*push,e=[.35*sin(t*(riot?.9:.4))-1.0*lean+s*sin(t*71),(riot?2.0:1.6)-.35*lean+s*cos(t*83),riot?7.2:5.6],c=[.0-.5*lean,riot?1.25:tall?1.05:1.0,0];
   cam.position.set(...e);cam.lookAt(...c);cam.rotateZ((quiet?0:riot?.05*sin(t*2.3):0)+.16*lean);cam.aspect=W/H;if(H>W*1.3)cam.setViewOffset(W,H,0,-.055*H,W,H);else cam.clearViewOffset();cam.fov=clamp(max(28,360/PI*Math.atan(width*(H>W&&!riot?.86:1)/2/Math.hypot(e[0]-c[0],e[1]-c[1],e[2])/cam.aspect)),20,80);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   getWorld().project(S.scene,cam,true);if(t>=part.time)finish()
  }}
}
