// The slot machine as one continuous 3D shot: seen head on, with a
// camera that chases the lever, each stop and the pay-out. The engine alone
// decides where the reels stop; this file only stages it.
import {T,PI,TAU,vec,group,mesh,mat,light,box,plane,ball,cyl,ring,rod,brass,gold,black,leather,darkwood,bulb,makeActor} from './sculpt.mjs';
import {print,sign,machine,drape,column,lamp,chandelier} from './decor.mjs';
import {shower,seven} from './stage.mjs';
import {shadows} from './world.mjs';
import {R,spots,symbols,fmt,signed,clamp} from './rules.mjs';
import {$,btn,icon} from './ui.mjs';
import {sound} from './audio.mjs';
import {crown} from './bubble.mjs';
import {makeGuest} from './guests.mjs';
import {reachRows} from './juice.mjs';
import {glitz,marquee,flare} from './glitz.mjs';
const {sin,cos,min,max,abs,exp}=Math,ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const CELL=.46,WIDE=.5,GAPX=.545,FACE=.56,MID=2.02;
const shots={ // eye, target, width kept in view, roll, spring. All face the machine head on.
 idle:[[0,2.3,5.6],[0,1.95,.1],2.75,0,2.6],
 lever:[[.95,1.75,3.7],[.3,1.98,.3],2.75,-.05,7],
 spin:[[0,1.7,4.3],[0,2.06,.35],2.3,0,3.1],
 reach:[[0,1.6,3.1],[0,2.04,.45],1.78,.03,2.6],
 win:[[0,1.1,6.8],[.1,2.2,0],4.35,0,5.2],
 jackpot:[[0,.8,7.1],[.05,2.35,0],4.6,0,3.4],
 lose:[[0,2.1,5.2],[0,1.98,.1],2.65,0,3.2]
};
export function buildSlots(pack){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.1,50),back=group(scene);
 scene.background=new T.Color(0x16060f);scene.fog=new T.FogExp2(0x260a18,.03);
 const key=new T.DirectionalLight(0xfff0dc,1.75),rim=new T.DirectionalLight(0xff7fb0,1.5),glow=new T.PointLight(0xffb52e,5,9,1.5),left=new T.PointLight(0x4fd8ff,5,8,1.7);
 key.position.set(-3.4,7,5.5);key.target.position.set(0,1.4,0);rim.position.set(4,4,-5);glow.position.set(.2,2.2,2.2);left.position.set(-3,1.6,1.6);
 key.castShadow=true;key.shadow.mapSize.set(1536,1536);key.shadow.radius=3;key.shadow.normalBias=.03;key.shadow.bias=-.0004;Object.assign(key.shadow.camera,{left:-4,right:4,top:4,bottom:-4,near:1,far:18});
 scene.add(key,key.target,rim,glow,left,new T.HemisphereLight(0xffeee4,0x642a3e,.6));
 // Lamps share three materials, so a whole run of bulbs can chase at no cost.
 const lamps=[0,1,2].map(()=>new T.MeshBasicMaterial({color:0xffffff})),shell=mat(0x9c1230,.2,.3),dark=mat(0x170d1b,.24,.35),cream=mat(0xfff1d2,.4);
 const cab=group(scene),still=group(cab);
 box(still,darkwood,0,.15,0,2.5,.3,1.25,.07);box(still,brass,0,.3,0,2.52,.045,1.27);
 box(still,dark,0,.72,-.04,2.32,.86,1.1,.09);box(still,print('walnut',1,1,.29),0,.72,.5,1.9,.6,.07,.03);
 for(let i=-1;i<=1;i++)box(still,i?brass:gold,0,.72+i*.17,.55,1.5,.028,.03);
 box(still,brass,0,1.18,.4,2.44,.12,.82,.05);box(still,dark,0,1.245,.44,2.3,.05,.72,.02);
 box(still,shell,0,2.05,-.12,2.36,1.72,1.02,.13);box(still,gold,0,MID,.4,1.99,1.66,.1,.05);box(still,dark,0,MID,.425,1.86,1.53,.1,.04);
 for(const s of [-1,1]){
  box(still,brass,s*1.105,2.05,.36,.09,1.72,.16,.03);box(still,dark,s*(GAPX/2),MID,.5,.026,1.42,.09);box(still,gold,s*(GAPX/2),MID,.548,.01,1.42,.01);
  for(let i=0;i<12;i++)ball(still,lamps[i%3],s*1.105,1.27+i*.142,.455,.036,.036,.032,10);
  for(let r=-1;r<=1;r++){const a=mesh(still,new T.ConeGeometry(.05,.1,4),lamps[(r+4)%3],s*.9,MID-r*CELL,.51);a.rotation.z=s*PI/2}
 }
 for(let i=0;i<13;i++)for(const s of [-1,1])ball(still,lamps[(i+(s>0?1:0))%3],(i-6)*.147,MID+s*.8,.47,.031,.031,.028,10);
 // Crown with the sign, a fan of bulbs and a coin tray that really pours.
 box(still,shell,0,3.16,-.1,2.2,.62,.8,.16);sign(still,'machine',0,3.17,.37,1.86,.41);
 for(let i=-7;i<=7;i++)ball(still,lamps[(i+9)%3],i*.142,3.62-.021*i*i+.1,.08,.045,.045,.042,10);
 for(let i=-6;i<=6;i++)rod(still,i%2?brass:gold,[i*.09,3.42,-.08],[i*.2,3.78-.018*i*i,-.08],.018,8,.034);
 box(still,brass,0,.985,.78,1.3,.08,.36,.03);box(still,black,0,1.03,.78,1.16,.04,.26,.01);
 for(let i=0;i<16;i++){const c=cyl(still,gold,-.5+(i*.37)%1,1.055+.012*(i%3),.7+(i*.13)%.18,.055,.016,.055,16);c.rotation.set(.3*sin(i),i,.3*cos(i*2))}
 const strips=[],glowCells=[],flashes=[];
 for(let i=0;i<3;i++){
  const geo=new T.PlaneGeometry(WIDE,CELL*3,1,24),{uv,position}=geo.attributes,offs=[];
  for(let k=0;k<uv.count;k++){const h=uv.getY(k)-.5;position.setZ(k,-h*h*.36);offs.push(h*3)}
  geo.computeVertexNormals();const m=mesh(cab,geo,print('band',1,1,.32,.31),(i-1)*GAPX,MID,FACE);m.userData.reel=i;strips.push({m,uv,offs});
  const add=(w,h,c)=>{const o=mesh(cab,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:c,transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false}),(i-1)*GAPX,MID,FACE+.03);o.raycast=()=>{};o.castShadow=false;return o};
  flashes.push(add(WIDE,CELL*3,0xfff0c0));glowCells.push([0,1,2].map(r=>{const o=add(WIDE*1.02,CELL*.98,0xffb020);o.position.y=MID+(1-r)*CELL;return o}))
 }
 const beams=[0,1,2].map(r=>{const o=mesh(cab,new T.PlaneGeometry(1.75,.05),new T.MeshBasicMaterial({color:new T.Color(0xffd860).multiplyScalar(2.6),transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,depthTest:false}),0,MID+(1-r)*CELL,FACE+.07);o.raycast=()=>{};return o});
 const buttons=[0,1,2].map(i=>{const g=group(cab,(i-1)*.5,1.285,.62);cyl(g,brass,0,0,0,.15,.05,.15,28);const m=new T.MeshStandardMaterial({color:0xff3b3b,emissive:0xff1a1a,emissiveIntensity:.2,roughness:.25});const cap=cyl(g,m,0,.045,0,.118,.07,.112,28);return {m,cap}});
 const arm=group(cab,1.24,1.5,.14);cyl(still,brass,1.21,1.5,.14,.15,.14,.15,26).rotation.z=PI/2;rod(arm,brass,[0,0,0],[.1,1.02,.1],.036,14);const knob=ball(arm,mat(0xe0112f,.16,.1),.1,1.1,.1,.155);
 // Ondas's machine, the aisle and the room behind.
 const side=machine(back,3.0,-.2,-.42,2,true);side.scale.setScalar(1.32);
 const other=machine(back,-4.2,-1.2,.6,0);other.scale.setScalar(1.32);
 const rivals=[0,1,2].map(i=>{const geo=new T.PlaneGeometry(.3,.4,1,10),{uv}=geo.attributes,offs=[];for(let k=0;k<uv.count;k++)offs.push((uv.getY(k)-.5)*3);const m=mesh(group(side),geo,print('band',1,1,.32,.31),(i-1)*.311,1.59,.47);return {m,uv,offs}});
 plane(back,print('carpet',2,6,.93),0,0,0,18,14,true);
 drape(back,0,-3.6,16,7.5,mat(0x5e0b2c,.8));
 for(const x of [-3.9,1.55,4.6])column(back,x,-2.9);for(const x of [-3.9,1.55,4.6])lamp(back,x,2.6,-2.35);
 chandelier(back,-1.2,4.9,-1.6,.62);
 for(let i=-15;i<=15;i++)ball(back,bulb,i*.42,4.25+.3*cos(i*.6),-3.2,.05,.05,.05,8);
 for(const [x,z] of [[1.98,.75],[-1.78,.1]]){cyl(back,brass,x,.3,z,.07,.6,.07,14);cyl(back,leather,x,.62,z,.42,.14,.42,28);cyl(back,brass,x,.03,z,.38,.06,.38,28)}
 const cast=Object.fromEntries(['garu','ondas','arrow','nu'].map(id=>[id,makeActor(id,id==='garu')]));
 const pero=makeGuest('pero');if(pero)cast.pero=pero;
 for(const [id,x,y,z,ry,k] of [...(pero?[['pero',-2.55,0,-.2,.6,1.0]]:[]),['garu',-1.78,.69,.1,.42,1.2],['ondas',1.98,.69,.75,-.75,1.0],['nu',-3.3,0,-1.3,.55,1.05],['arrow',2.95,0,-.1,-.75,1.0]]){const a=cast[id];scene.add(a.root);a.root.position.set(x,y,z);a.root.rotation.y=ry;a.root.scale.setScalar(k);a.home=[x,y,z,ry]}
 shadows(scene);
 if(pack){pack(still);cab.remove(...cab.children.filter(o=>o===still));cab.add(still);const hold=rivals.map(r=>r.m.parent);hold.forEach(h=>side.remove(h));pack(back);const g=group(scene);g.position.copy(side.position);g.rotation.copy(side.rotation);g.scale.copy(side.scale);hold.forEach(h=>g.add(h))}
 // Coins burst out of the tray towards the lens.
 const disc=group();cyl(disc,gold,0,0,0,.085,.02,.085,18);cyl(disc,light(0xffd86b),0,0,0,.06,.023,.06,18);
 const coins=Array.from({length:70},(_,i)=>{const c=disc.clone();c.traverse(o=>{o.raycast=()=>{}});c.visible=false;scene.add(c);return c});
 const purse=group(scene,0,2.2,1.4);purse.scale.setScalar(.36);const rain=shower(purse);
 const one=seven(),sevens=group(scene);for(let i=0;i<3;i++){const s=i?one.clone():one;s.scale.setScalar(.46);sevens.add(s)}sevens.visible=false;
 const fx=glitz(scene,{x:.1,y:2.75,z:-3.32,w:30,h:5.5,eye:[0,-.02],head:5.2,reach:6.4,front:[0,0,1.3,4.6,4.8,2.4],unit:1});
 return {fx,scene,cam,cab,strips,flashes,glowCells,beams,buttons,arm,knob,lamps,rivals,cast,coins,rain,sevens,glow,left,key}
}
const s0=g=>g.s.result?.net||0;
export function liveSlots(getWorld,perform){
 let set,on=false,clock=0,last=0,shot='idle',eye=null,shift=0,shiftFrom=0,script=null,model=null,uiKey='',pulled=-9,lockAt=[-9,-9,-9],from=[0,0,0],shown=[5,0,4],stops=[null,null,null],jolt=null,kick=0,reach=null,aloneTill=-9,reachAt=0,beat=0,flash=0,wonAt=-9,win=null,run=0,runAt=0,counted=0,lastCount=0,phase='',lapse=-9;
 const ui=document.createElement('div');ui.className='liveUI slotUI';ui.hidden=true;$('play').insertBefore(ui,$('nav'));
 ui.innerHTML='<div class="edge"></div><div class="rush"></div><b class="stare" hidden>じーっ…</b><div class="slams"></div><div class="verdict" hidden></div><div class="liveTop"></div><div class="liveBar"></div>';
 const q=s=>ui.querySelector(s),world=()=>getWorld(),pace=()=>script?script.rate:1,v=vec();
 const seen=(x,y,z)=>{v.set(x,y,z).project(set.cam);return [(1+v.x)*$('view').clientWidth/2,(1-v.y)*$('view').clientHeight/2,v.z]};
 const sprite=n=>'<i class="sym" style="background-position:0 '+symbols.indexOf(n)*100/11+'%"></i>';
 function shout(text,cls=''){const e=document.createElement('div');e.className='shout '+cls;e.innerHTML='<em>'+text+'</em>';e.style.setProperty('--rate',pace());q('.slams').append(e);setTimeout(()=>e.remove(),1250)}
 function sparks(x,y,n,cls='',spread=1){
  if(calm())return;const e=document.createElement('div');e.className='spark '+cls;e.style.cssText='left:'+x+'px;top:'+y+'px;--rate:1';
  e.innerHTML='<u></u><s></s>'+Array.from({length:n},(_,i)=>{const a=i*TAU/n+.2*sin(i*9),r=(60+50*abs(sin(i*5.3)))*spread;return '<i style="--x:'+(cos(a)*r).toFixed()+'px;--y:'+(sin(a)*r).toFixed()+'px;--a:'+(a*180/PI+90).toFixed()+'deg"></i>'}).join('');
  q('.slams').append(e);setTimeout(()=>e.remove(),900)
 }
 function bar(g){
  const s=g.s,a=s.sl,spin=s.phase==='spin',done=s.phase==='result',hot=s.hot||a?.hot;
  const left=[...spots.sl,...spots.hall.filter(x=>x[0]==='coat')].some(([id])=>!s.searched.includes(id)),buff=s.buff.thread?'糸付きコイン':s.buff.prism||a?.prism?'虹のコイン':s.buff.fake?'偽チップ':hot?'最高設定':'';
  const top=g.playing||script?'':btn('look',icon('eye')+'まわりを見る'+(left?'<i>✦</i>':''),'lookBtn');
  let html='';
  if(script)html='<div class="liveHint">'+(script.net>0?'タップで早送り':'')+'</div>';
  else if(spin)html='<div class="liveHint">'+(buff?'<b>'+buff+'</b>　':'')+'リールか、ボタンをタップして止める　<span class="left"></span></div><div class="stops">'+[0,1,2].map(i=>btn('stop:'+i,'<b>STOP</b>','stopBtn'+(a.stops[i]!==null?' held':''),a.stops[i]!==null,'aria-label="リール '+(i+1)+' を止める"')).join('')+'</div>';
  else if(done)html='<div class="liveRow">'+btn('next','賭けを変える')+btn('again','もう一度 <b>'+g.stake+'</b>','primary big',s.chips<g.stake)+'</div>';
  else html='<div class="odds">'+[['seven',100],['bar',50],['gem',20],['bell',15],['lemon',10],['cherry',10]].map(([n,x])=>'<span>'+sprite(n)+'×'+x+'</span>').join('')+'</div><div class="liveRow bets">'+R.slotBets.map(n=>btn('chip:'+n,String(n),g.stake===n?'selected':'',false,'aria-label="賭け金 '+n+'"')).join('')+btn('pull',(buff?'<small>'+buff+'</small>':'')+'回す','primary big')+'</div>';
  if(html+top!==uiKey){uiKey=html+top;q('.liveBar').innerHTML=html;q('.liveTop').innerHTML=top}
 }
 function hold(i,to){lockAt[i]=clock;from[i]=shown[i];stops[i]=to}
 // Read the engine's reels and answer each change once.
 function follow(g,fresh){
  const s=g.s,a=s.sl;
  if(!a){stops=[null,null,null];reach=null;phase=s.phase;return}
  if(s.phase==='spin'&&phase!=='spin'&&!fresh){pulled=clock;stops=[null,null,null];reach=null;win=null;lapse=clock;jolt={at:clock+.2,power:.8}}
  for(const i of a.seq)if(stops[i]===null){
   const n=stops.filter(x=>x!==null).length;hold(i,a.stops[i]);if(fresh){lockAt[i]=-9;continue}
   flash=.55+.2*n;kick=1+.35*n;jolt={at:clock,power:.7+.35*n};const [x,y]=seen((i-1)*GAPX,MID,FACE);sparks(x,y,12+4*n,'',.9+.2*n)
  }
  const r=s.phase==='spin'?reachRows(a.stops):null;
  if(r&&!reach){reachAt=clock;beat=clock+.35;if(!fresh){shout(r.tier===2?'７ チャンス！':'リーチ！',r.tier===2?'hot':'');flare(r.tier===2?'rainbow':'red');sound('gl-rise');sound(r.tier===2?'sl-reach7':'sl-reach')}}
  reach=r;phase=s.phase
 }
 function verdict(g){
  const el=q('.verdict'),r=g.s.result;
  if(!r||!g.s.sl||script&&!script.told||!(r.net>0||r.gross)){el.hidden=true;return}
  const jack=r.label==='JACKPOT',times=r.gross/r.stake,title=jack?'JACKPOT!!':r.net<=0?'CHERRY':times>=40?'SUPER WIN':times>=15?'BIG WIN':'WIN';
  const n=script?counted:r.gross;
  if(el.dataset.t!==title||el.hidden){el.dataset.t=title;el.className='verdict slotWin win in '+(jack?'natural jack':times>=15?'natural':'');el.innerHTML='<i></i><b>'+title+'</b><span></span>';el.hidden=false}
  el.lastChild.innerHTML='<small>払戻し</small> <strong>'+fmt(n)+'</strong>'+(script?'':'<small>　収支 '+signed(r.net)+'</small>')
 }
 function sync(g){
  if(!on)return;model=g;if(!script){follow(g,false);const r=g.s.result;shot=g.playing?'spin':r&&r.net>0?(r.label==='JACKPOT'?'jackpot':'win'):r?'lose':'idle';if(!r)win=null}
  verdict(g);bar(g)
 }
 function reveal(g,done){
  model=g;follow(g,false);const r=g.s.result,times=r.gross/r.stake,jack=r.label==='JACKPOT',rows=r.wins.map((w,i)=>w?i:-1).filter(i=>i>=0);
  const near=!rows.length&&r.grid.some(row=>row.filter(v=>v==='seven').length===2);
  $('words').hidden=true;script={start:clock,hit:clock+(r.gross?.5:.3),end:clock+(jack?.62:r.net>0?times>=15?3.3:2.3:r.gross?1.3:near?.95:.5),net:r.net,gross:r.gross,jack,times,rows,near,done,rate:1,told:false};counted=0;uiKey='';q('.verdict').hidden=true;bar(g)
 }
 function strike(){
  const p=script,r=model.s.result;p.told=true;
  if(p.gross){
   win={rows:p.rows,grid:r.grid,jack:p.jack,times:p.times};wonAt=clock;flash=p.jack?1.6:1.1;kick=2;jolt={at:clock,power:p.jack?2.6:p.times>=15?1.8:1.1};
   if(p.net>0){shot=p.jack?'jackpot':'win';if(!p.jack){flare('gold');sound('gl-boom');if(p.times>=10)sound('gl-fever');sound(p.times>=15?'coins-big':'coins')}}sound(p.jack?'':p.net<=0?'sl-small':p.times>=15?'sl-big':'sl-win');
   for(const row of p.rows){const [x,y]=seen(0,MID+(1-row)*CELL,FACE);sparks(x,y,24,'best',1.7)}
  }else{shot='lose';if(p.near){shout('おしい！','cool');sound('sl-near')}else sound('miss')}
 }
 function finish(){const p=script;script=null;const g=model;counted=p.gross;p.done();if(on){uiKey='';verdict(g);bar(g)}}
 // Between wins Garu spies on you from the edge of the picture. How far he
 // leans in is his gaze: gone, back turned, one eye round the edge, or staring.
 const poses=[[-.62,-1.5,0],[-.2,-1.25,-.04],[.02,.62,-.2],[.14,.2,-.2]];
 function shade(a,yes){if(a.shade!==yes){a.shade=yes;a.root.traverse(m=>{if(m.isMesh)m.castShadow=yes})}}
 function stand(a){const r=a.root;if(a.spying){a.spying=false;if(a.bones.sleeves)a.bones.sleeves.visible=true;r.rotation.set(0,a.home[3],0);r.position.set(...a.home.slice(0,3));r.scale.setScalar(1.2)}shade(a,true);q('.stare').hidden=true}
 // Nobody spies on a reach: he stays away until its last reel has settled.
 function hush(){if(reach)aloneTill=clock+2.2;return clock<aloneTill}
 function peek(g,a,dt,talk){
  const cam=set.cam,r=a.root,n=hush()?0:g.gaze,goal=poses[n],now=a.peek??=goal.slice(),k=1-exp(-dt*(n===3?11:6));shade(a,false);a.spying=true;if(a.bones.sleeves)a.bones.sleeves.visible=false;
  goal.forEach((v,i)=>now[i]+=(v-now[i])*k);
  // Sized against the frame, so every camera move keeps him at the same edge.
  const D=2.3,high=D*Math.tan(cam.fov*PI/360),unit=min(high*cam.aspect,high*.62),x=now[0]+(g.warning&&!hush()?.05+.035*sin(clock*17):0),el=$('view'),W=el.clientWidth;
  const off=(cam.view?.fullWidth??W)/W,ndc=-1+x*unit/(high*cam.aspect)*off;
  // On a tall screen he crouches beside the tray, clear of the reels.
  const H=el.clientHeight,low=cam.aspect>1.4?.52*H:min(seen(-.8,MID-.72,FACE)[1]+.115*H,.7*H);a.low=(a.low??low)+(low-(a.low??low))*min(1,dt*8);
  v.set(ndc,1-2*a.low/H,.5).unproject(cam).sub(cam.position);const ahead=cam.getWorldDirection(vec());v.multiplyScalar(D/v.dot(ahead)).add(cam.position);
  r.scale.setScalar(.76*unit);r.position.set(0,0,0);r.quaternion.copy(cam.quaternion);r.rotateZ(now[2]+.02*sin(clock*1.7));r.rotateY(now[1]+(g.warning?.3*sin(clock*5):0));
  const head=vec(0,1.28,0).multiplyScalar(r.scale.x).applyQuaternion(r.quaternion);r.position.copy(v).sub(head);
  a.body.rotation.set(talk,0,0);a.head.rotation.set(n===3?.05*sin(clock*2.2):.03*sin(clock*1.5),n===2?-.25+.1*sin(clock*1.3):0,n===3?.05*sin(clock*3):0);
  const e=q('.stare');e.hidden=n!==3||!!script;if(!e.hidden){const at=seen(v.x,v.y,v.z);e.style.transform='translate('+(at[0]+unit/high*H*.2).toFixed()+'px,'+(at[1]-6).toFixed()+'px) rotate(-8deg)'}
 }
 function act(g,dt,now){
  const t=clock,s=g.s,voice=world()?.voice(),since=clock-wonAt,net=win&&since<6?s.result?.net||0:0,luck=!!s.result?.rivalWin&&!script;
  for(const [id,a] of Object.entries(set.cast)){
   const o=id==='ondas',joy=o&&luck,talk=voice===id?.05*sin(now/90):0,big=net>0&&since<4.5,hop=big||joy?abs(sin(t*(o?7:9)+(o?.7:0))):0,tense=reach?1:0;
   if(id==='garu'&&!big){peek(g,a,dt,talk);continue}
   if(id==='garu')stand(a);
   a.root.position.y=a.home[1]+(o?.2:.1)*hop+.012*sin(t*2+a.home[0]);
   a.body.rotation.x=talk+.02*sin(t*1.8+a.home[0])+.09*tense+(big&&!o?-.14:0);a.body.rotation.z=big?(o?.12*sin(t*7):.09*sin(t*22)):.015*sin(t*1.3);
   a.head.rotation.x=big?(o?-.2:.1+.1*sin(t*18)):.04*sin(t*1.5)+.08*tense;a.head.rotation.z=big&&o?.12*sin(t*7+.5):0;
   if(a.guest){if(big&&!a.cheer)a.feel('glad',3500);a.cheer=big;a.pose(now,{talk:voice===id})}
   if(o)a.root.rotation.y=a.home[3]+((big||reach?-.35:.55)-(a.turn||0))*0+(a.turn=(a.turn||0)+(((big||reach)?-.25:.9)-(a.turn||0))*min(1,dt*5));
   else if(id==='garu')a.root.rotation.y=a.home[3];
  }
 }
 function reels(g,dt){
  const spin=g.s.phase==='spin',a=g.s.sl;
  for(let i=0;i<3;i++){
   let pos;
   if(stops[i]===null){pos=g.reel(i);if(spin&&clock-pulled<.42)pos=(shown[i]-dt*(clock-pulled<.14?-3:9)+12)%12}
   else{const e=clock-lockAt[i],d=((stops[i]-from[i])%12+18)%12-6;pos=e>.42?stops[i]:from[i]+d*min(1,e/.06)+(e>.06?-.2*exp(-(e-.06)*15)*cos((e-.06)*46):0)}
   shown[i]=(pos%12+12)%12;
   const {uv,offs}=set.strips[i];for(let j=0;j<uv.count;j++)uv.setY(j,1-(pos+.5-offs[j])/12);uv.needsUpdate=true;
   const lit=max(0,1-(clock-lockAt[i])/.3);set.flashes[i].material.opacity=lit*lit*.3+(reach?.reel===i?.09+.08*sin(clock*14):0);
   const m=set.buttons[i];m.m.emissiveIntensity=spin&&stops[i]===null?1.2+.7*sin(clock*9+i):.12;m.cap.position.y=stops[i]!==null&&clock-lockAt[i]<.18?.015:.045;
   for(let r=0;r<3;r++){
    const c=set.glowCells[i][r],won=win&&win.rows.includes(r)&&(win.grid[r].every(x=>x===win.grid[r][0])||win.grid[r][i]==='cherry'),pair=reach&&reach.reel!==i&&reach.rows.some(o=>o.row===r);
    c.material.opacity=won&&!(win.jack&&clock-wonAt>.7)?.13+.1*sin(clock*11-i*.7):pair?.09+.07*sin(clock*9):0;c.scale.setScalar(won?1+.05*sin(clock*11-i*.7):1)
   }
  }
  set.beams.forEach((b,r)=>{const live=!(win?.jack&&clock-wonAt>.7)&&win?.rows.includes(r)&&win.grid[r].every(x=>x===win.grid[r][0]),k=ease((clock-wonAt)/.22);b.material.opacity=live?.75*(.7+.3*sin(clock*16)):reach?.rows.some(o=>o.row===r)?.32+.2*sin(clock*12):0;b.scale.x=live?k:1});
  const n=(a?.rival?.length&&!spin)?a.rival:null;set.rivals.forEach(({uv,offs},i)=>{const p=n?n[i]:12-(clock*5.16+i*3.75)%12;for(let j=0;j<uv.count;j++)uv.setY(j,1-(p+.5-offs[j])/12);uv.needsUpdate=true});
  const e=clock-pulled,down=e<.16?ease(e/.16):e<.26?1:exp(-(e-.26)*7)*cos((e-.26)*13);set.arm.rotation.x=1.25*(e<3?down:0)
 }
 const hue=new T.Color();
 function lights(g){
  const spin=g.s.phase==='spin',party=win&&clock-wonAt<6,rate=party?14:reach?18:spin?11:3.5,step=Math.floor(clock*rate)%3;
  set.lamps.forEach((m,i)=>{
   if(party&&win.jack||reach?.tier===2)hue.setHSL((clock*.9+i/3)%1,1,.6);else hue.setHex(reach?[0xff2a3c,0xffd24a,0xff2a3c][i]:party?[0xffe27a,0xffa51f,0xfff6d0][i]:[0xffd27a,0xff5a9e,0x6fe7ff][i]);
   m.color.copy(hue).multiplyScalar(i===step?3.4:.5)
  });
  set.glow.intensity=(reach?2.2:win?.jack?1.2:5)+(party?3*(.5+.5*sin(clock*12)):0)+flash*6;set.glow.color.setHex(reach?0xff5a3a:0xffb52e);set.left.intensity=reach?1:5;set.key.intensity=reach?1.05:1.75
 }
 function pour(){
  const e=clock-wonAt,n=win&&model.s.result?.net>0?win.jack?70:win.times>=15?54:26:0;
  set.coins.forEach((c,i)=>{
   const u=e-.05-i*(win?.jack?.045:.03),go=i<n&&u>0&&u<1.5;c.visible=go;if(!go)return;
   const a=sin(i*12.9),b=abs(sin(i*78.2)),x=a*(.5+1.7*u),y=1.1+(2.5+1.5*b)*u-3.7*u*u,z=.8+(1.1+1.9*b)*u;
   c.position.set(x,max(.04,y),z);c.rotation.set(u*9+i,u*7,u*5+i);c.scale.setScalar(1+.5*b)
  });
  set.rain(n&&win.times>=15&&!calm()?e-.35:-1,8.5,win?.jack?84:50);
  set.sevens.visible=!!win?.jack&&e<7;if(set.sevens.visible)set.sevens.children.forEach((s,i)=>{const k=ease((e-.15-i*.16)/.5);s.position.set((i-1)*1.0,MID+.15+1.5*(1-k)+.05*sin(clock*4+i),1.15+2.4*(1-k)+.1*sin(clock*3+i));s.rotation.set(-.1,-PI*1.5*(1-k)+.22*sin(clock*2.4+i)-.18,(1-i)*.07);s.scale.setScalar(.46*k+.001)})
 }
 function camera(dt,w,h){
  let name=shot;if(clock-pulled<.38)name='lever';else if(reach&&model.s.phase==='spin')name='reach';
  const s=shots[name],goal=[...s[0],...s[1],s[2],s[3]],cam=set.cam,quiet=calm();
  if(name==='reach'){goal[3]+=(reach.reel-1)*GAPX*.7;const c=min(1,(clock-reachAt)/6);goal[6]*=1-.16*c;goal[0]+=.16*sin((clock-reachAt)*.7)}
  if(name==='spin'){goal[0]+=.14*sin((clock-pulled)*.55);goal[1]+=.16*sin((clock-pulled)*.8);const n=stops.filter(x=>x!==null).length;goal[6]*=1-.05*n;goal[2]-=.18*n}
  if(name==='jackpot')goal[0]=1.1*sin((clock-wonAt)*.55);if(name==='win')goal[0]+=.5*sin((clock-wonAt)*.5);
  const soft=eye&&!quiet?1-exp(-dt*s[4]):1;eye??=goal.slice();for(let i=0;i<8;i++)eye[i]+=(goal[i]-eye[i])*soft;
  kick*=exp(-dt*9);flash*=exp(-dt*7);
  const j=jolt&&clock>=jolt.at&&clock-jolt.at<.4&&!quiet?.045*jolt.power*(1-(clock-jolt.at)/.4)**2:0;
  cam.position.set(eye[0]+shift+(quiet?0:.05*sin(clock*.6))+j*sin(clock*88),eye[1]+(quiet?0:.03*sin(clock*.83))+j*cos(clock*73),eye[2]);cam.lookAt(eye[3],eye[4],eye[5]);cam.rotateZ((quiet?0:eye[7])+j*.35*sin(clock*61));
  const d=Math.hypot(eye[0]-eye[3],eye[1]-eye[4],eye[2]-eye[5]);cam.aspect=w/h;
  const need=max(eye[6],eye[6]*1.02*cam.aspect*.92);cam.fov=clamp(360/PI*Math.atan(need/2/d/cam.aspect),16,80)*(1-(quiet?0:.055*min(kick,2.4)));
  // Controls sit below on a tall screen and to the right on a wide one.
  const cover=q('.liveBar').offsetHeight/h;if(cam.aspect>1.4)cam.setViewOffset(w*.68,h,0,0,w,h);else cam.setViewOffset(w,h*(1-cover*.7),0,0,w,h);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 return {
  get on(){return on},get revealing(){return !!script},busy:false,scene:'sl',
  open(g){
   if(world().cpu)return false;set??=buildSlots(world().pack);
   if(!on){on=true;ui.hidden=false;$('play').classList.add('livefilm');eye=null;shift=shiftFrom=0;last=performance.now();uiKey='';stops=[null,null,null];pulled=lapse=wonAt=-9;win=null;script=null;reach=null;model=g;phase='';follow(g,true);sync(g)}return true
  },
  close(){if(!on)return;on=false;script=null;q('.slams').innerHTML='';q('.verdict').hidden=true;marquee();ui.hidden=true;$('play').classList.remove('livefilm')},
  sync,reveal,hurry(){if(script)script.rate=4},pan(dx,first){if(first)shiftFrom=shift;shift=clamp(shiftFrom-dx*.006,-1,1)},unpan(){shift=shiftFrom},face(){shift=shiftFrom=0},get turned(){return abs(shift)>.05},
  // The table's own sounds are replaced by fuller ones that climb with each stop.
  cue(name){return name==='pull'?'sl-pull':/^stop\d$/.test(name)?'sl-stop'+max(1,model?.s.sl?.seq.length||1):['win','jackpot','lose'].includes(name)?'':name},
  tick(){run++;if(clock-lapse>.4&&!script)sound('sl-run'+(run%16)+(stops.filter(x=>x!==null).length))},
  hit(x,y){
   const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),set.cam);
   if(ray.intersectObject(set.arm,true).length)return {lever:true};
   const r=ray.intersectObjects(set.strips.map(s=>s.m))[0];if(r)return {reel:r.object.userData.reel};
   for(const [id,a] of Object.entries(set.cast))if(ray.intersectObject(a.root,true).length)return {person:id};return null
  },
  anchor(id){const a=set?.cast[id];if(!a)return null;v.set(0,crown[id],0);a.root.localToWorld(v);return seen(v.x,v.y,v.z)
  },
  // The reels must stay readable, whoever is talking.
  keep(){
   const a=seen(-.86,MID+.74,FACE),b=seen(.86,MID-.74,FACE);const list=[[a[0],a[1],b[0],b[1]]],g=set.cast.garu;
   if(g.spying&&!hush()&&model.gaze>1){const f=this.anchor('garu');list.push([0,f[1]-10,$('view').clientWidth*.22,f[1]+$('view').clientHeight*.16])}return list
  },
  feel(id,m,ms){set?.cast[id]?.feel?.(m,ms)},
  draw(g,now,force=false){
   if(!on||!force&&now-last<(g.s.phase==='spin'?14:28))return;const dt=clamp((now-last)/1000,0,.1);last=now;model=g;
   // A hair of slow motion as the winning line lights up.
   clock+=dt*pace()*(win&&clock-wonAt<.12&&script?.45:1);
   if(script){
    if(!script.told&&clock>=script.hit)strike();
    if(script.gross&&script.told){const k=clamp((clock-script.hit-.35)/max(.3,script.end-script.hit-.9));counted=Math.round(script.gross*(1-(1-k)**2));verdict(g);if(k>0&&k<1&&clock-lastCount>.07){lastCount=clock;sound('sl-coin'+Math.floor(k*9))}}
    if(clock>=script.end)finish()
   }
   if(!on)return;
   if(reach&&clock>=beat){beat+=max(.24,.62-.035*(clock-reachAt)*2);sound('beat');kick=max(kick,.5)}
   reels(g,dt);const paid=win&&s0(g)>0&&clock-wonAt<9,mode=reach?reach.tier===2?'hot':'tense':paid?win.jack||win.times>=40?'jack':'win':script?.told&&!script.gross?'lose':g.s.phase==='spin'||g.rioting?'hot':'idle';set.fx.tick(clock,mode,paid?1:mode==='hot'&&!reach?.5:1);marquee(mode);const el=$('view');camera(dt,el.clientWidth||1,el.clientHeight||1);act(g,dt,now);lights(g);pour();
   q('.edge').style.opacity=reach?.55+.35*sin(clock*9):0;q('.rush').style.opacity=reach?reach.tier===2?.85:.5:win&&clock-wonAt<2?.75*(1-(clock-wonAt)/2):clock-pulled<.6?.5*(1-(clock-pulled)/.6):0;q('.rush').classList.toggle('gold',!!win);
   const c=q('.left');if(c&&g.s.sl)c.textContent=Math.ceil(clamp(R.slotDuration-g.s.age+g.s.sl.start,0,15))+'秒';
   world().project(set.scene,set.cam,true);world().portrait(g)
  }
 }
}
