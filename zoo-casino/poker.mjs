// The poker table. poker-rules.mjs decides every card and chip; this file only
// stages it: four figures round an oval, cards that land hard, and a different
// finish for every kind of hand.
import {T,PI,TAU,vec,group,mesh,mat,box,ball,cyl,ring,brass,gold,leather,darkwood} from './sculpt.mjs';
import {print,stack} from './decor.mjs';
import {royal,lacquer} from './salon.mjs';
import {hallSet,smooth,bump,noise,troupe,board as plate} from './sets.mjs';
import {marks} from './seatmates.mjs';
import {openMouth,boss} from './boss.mjs';
import {glitz,marquee,flare} from './glitz.mjs';
import {shower} from './stage.mjs';
import {tile} from './live-bj.mjs';
import {shadows} from './world.mjs';
import {POKER,handNames,best,score as score5,category,hopes,oddsOf,discards,openHand,act as play,trade,deal,cardsOf,choose,finish,think,tellOf,truth,live,pot,owed,canRaise,raiseTo,draw3,dealerFor,high,suit,acts,newDuel,duelStep} from './poker-rules.mjs';
import {lines,tones,bearing,stare,verdict,pickLine} from './poker-folk.mjs';
import {clamp,fmt,signed,clock} from './rules.mjs';
import {$,chars} from './ui.mjs';
import {sound,duck} from './audio.mjs';
const {sin,cos,abs,min,max,exp,floor}=Math,calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOP=.8,FLAT=-PI/2;
// Places at the table: figure, cards, bet. The dealer stands between two of them.
const floorSpots=[{x:-2.12,z:-1.0,ry:.62,card:[-1.42,-.42],bet:[-.86,-.5]},{x:.82,z:-2.3,ry:-.12,card:[.74,-1.32],bet:[.42,-.86]},{x:2.12,z:-.82,ry:-.66,card:[1.46,-.3],bet:[.98,-.42]}],floorPost={x:-.8,z:-2.35,ry:.12},
 // The last duel: Garu straight ahead, Inarizushi dealing at the side.
 duelSpots=[{x:.12,z:-2.25,ry:0,card:[.12,-1.22],bet:[.7,-.82]}],duelPost={x:-1.95,z:-1.35,ry:.62};
const swap={strong:'bluff',bluff:'strong'};
// Which game was played last is remembered, like the volume is.
const STYLE='zoo-midnight:poker-style',remembered=()=>{try{return localStorage.getItem(STYLE)==='holdem'}catch{return false}};
const games=[['draw','ファイブカードドロー','手札5枚、1回交換'],['holdem','テキサスホールデム','手札2枚＋場の5枚']];
const manual={draw:'手札は5枚。いらないカードを1回だけ交換して、いちばん強い役を作った人の勝ち。相手を全員降ろしても勝ちです。何枚替えたか、どんな癖が出たかで、相手の手を読めます。',holdem:'手札は2枚。場には3枚、1枚、1枚とカードが開き、そのたびに賭けます。手札と場の合わせて7枚から、いちばん強い5枚を作った人の勝ち。相手を全員降ろしても勝ちです。'};
const streets=['','フロップ','ターン','リバー'];
const say={fold:'降りる',check:'チェック',call:'コール',bet:'ベット',raise:'レイズ',allin:'オールイン'};
const suits=['♠','♥','♣','♦'],short=id=>suits[suit(id)]+['A','2','3','4','5','6','7','8','9','10','J','Q','K'][id%13],red=id=>[1,3].includes(suit(id));
// How each hand comes together: when each of its five cards arrives, from
// where, and the moments the table shakes.
const L=[-4,.4],Rr=[4,.4],U=[0,3.6],finishes=[
 {in:[[.12,U],[.2,L],[.26,Rr],[.32,L],[.38,Rr]],hits:[.34],end:.55},
 {in:[[.12,L],[.12,Rr],[.5,U],[.57,U],[.64,U]],hits:[.34],end:.72,ram:[0,1]},
 {in:[[.1,L],[.1,Rr],[.46,L],[.46,Rr],[.78,U]],hits:[.32,.68],end:.95},
 {in:[[.1,U],[.34,U],[.58,U],[.86,L],[.86,Rr]],hits:[.32,.56,.8],end:1.05},
 {in:[[.1,U],[.25,U],[.4,U],[.55,U],[.7,U]],hits:[.32,.47,.62,.77,.92],end:1.15,wave:true},
 {in:[[.1,L],[.16,U],[.22,Rr],[.28,U],[.34,L]],hits:[.95],end:1.1,spin:true},
 {in:[[.1,L],[.16,L],[.22,L],[.5,Rr],[.56,Rr]],hits:[.44,.78,1.3],end:1.4,split:true},
 {in:[[.1,U],[.42,U],[.74,U],[1.06,U],[1.45,L]],hits:[.32,.64,.96,1.28],end:1.7},
 {in:[[.4,U],[.8,U],[1.2,U],[1.6,U],[2.1,U]],hits:[.62,1.02,1.42,1.82,2.32],end:2.55,dark:true,wave:true},
 {in:[[.4,U],[.85,U],[1.3,U],[1.75,U],[2.4,U]],hits:[.62,1.07,1.52,1.97,2.62],end:2.9,dark:true,wave:true}];
// Between the two of you the house stands aside: no rake, no clock, no cheating.
const duelBank=d=>{let paid=0;const room={get garu(){return d.him},set garu(n){d.him=n}};return {chips:()=>d.me,time:()=>240,anger:()=>0,vip:()=>false,room:()=>room,book:()=>({garu:{strong:true,bluff:true}}),
 open(){paid=0;return true},pay(n){d.me-=n;paid+=n;return true},settle(gross){d.me+=gross;return {net:gross-paid,finished:d.me<=0||d.him<=0}}}};
export function pokerTable(getWorld,house){
 let bank=house,duel=null,spots=floorSpots,post=floorPost;
 const el=document.createElement('section');el.id='poker';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','ポーカー');
 el.innerHTML='<div class="pokDark"></div><div class="pokTags"></div><div class="pokPick" hidden></div><div class="pokVs" hidden></div><div class="pokPot" hidden></div><div class="raceTop"><div class="raceFund"><img src="art/chip100.png" alt=""><b></b><span></span></div><em></em><button data-k="leave">席を立つ</button></div><div class="pokDuel" hidden><span><b>あなた</b><i></i></span><u><s></s></u><span><b>ガルおじ</b><i></i></span></div><div class="raceSay" hidden></div><b class="pokStamp" hidden></b><div class="pokWin" hidden><small></small><b></b><i></i></div><div class="raceBar"></div><div class="pokBook" hidden></div>';
 $('game').insertBefore(el,$('toast'));
 const q=s=>el.querySelector(s),cam=new T.PerspectiveCamera(46,1,.1,70);
 let S=null,home=null,done=null,phase='',vip=false,H=null,ids=[],host='',t=0,last=0,queue=[],hurry=1,serial=0,opened=0,wins=0;
 let holdem=remembered(),mine=[],theirs=[],commons=[],copies=[],allDrama=false,picks=[],show=null,paid=0,stamped=0,myCat=0,odds=null,lookUsed=false,peekUsed=false,picking='',moods=[],told=[],reds=[],eyeAt=null,aimAt=null,wide=5.4,shake=0,focus=-1,focusEnd=0,sayEnd=0,stampEnd=0,gaze={mode:'away',until:0},rain=-1,party='idle',partyEnd=0,outcome=null,dark=0,sumFrom=0,tally=null,busy=false,peeked={},potShown=0,thinking=-1,dealt=0,swayX=0,gazeTold='';
 const rules=()=>duel?{sb:duel.sb,bb:duel.bb,cap:duel.cap,rake:0,least:1}:POKER[vip?'vip':'floor'],tag=i=>q('.pokTags').children[i];
 const later=(dt,fn)=>{queue.push({at:t+dt,n:serial++,fn})};
 el.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-k]');if(b){if(!b.disabled)press(...b.dataset.k.split(':'));return}
  // A tap anywhere else hurries the others along until it is your turn again.
  if(phase==='play'&&!mineToPlay())hurry=2.6});
 const tall0=()=>$('view').clientWidth<$('view').clientHeight;
 const mineToPlay=()=>H?.phase==='bet'&&H.turn===0&&!busy;
 function talk(id,text,ms=2600){const c=q('.raceSay');c.hidden=false;c.innerHTML='<b style="--tone:'+(tones[id]??'#ffe27a')+'">'+chars[id]+'</b>'+text;c.classList.remove('in');void c.offsetWidth;c.classList.add('in');sayEnd=performance.now()+ms+text.length*28}
 function stamp(text,cls='',ms=950){const b=q('.pokStamp');b.className='pokStamp '+cls;b.style.setProperty('--len',[...text].length);b.textContent=text;b.hidden=false;void b.offsetWidth;b.classList.add('in');stampEnd=performance.now()+ms}
 function top(){q('.raceFund b').textContent=fmt(bank.chips());q('.raceFund span').textContent=clock(bank.time());q('.raceTop em').innerHTML='<b>'+(vip?'VIP ポーカー':'ポーカー')+'</b>上限 '+fmt(rules().cap);q('[data-k=leave]').hidden=phase==='play'||!!duel;if(duel)gauge()}
 function gauge(){const a=acts[duel.act],him=duel.him-(H&&phase==='play'?H.seats[1].paid:0),b=q('.pokDuel');q('.raceTop em').innerHTML='<b>最終対決</b>'+a.name+'　'+a.title;b.hidden=false;const [x,y]=b.querySelectorAll('i');x.textContent=fmt(duel.me);y.textContent=fmt(him);b.querySelector('s').style.width=100*duel.me/max(1,duel.me+him)+'%'}
 // ---- Cards -----------------------------------------------------------------
 function newCard(id){const c={t:tile(S.scene),id,p:{x:post.x+.3,y:TOP+.2,z:post.z+1.1,s:.42,rx:FLAT,ry:PI,rz:.4},path:[],glow:0};c.t.front(id);S.cards.push(c);place(c);return c}
 const place=c=>{const p=c.p;c.t.g.position.set(p.x,p.y,p.z);c.t.g.rotation.set(p.rx,p.ry,p.rz);c.t.g.scale.setScalar(p.s)};
 // to: any of x y z s rx ry rz. arc lifts the path; hit is what happens on landing.
 function move(c,delay,time,to,{arc=0,ease='out',hit=null,go=null}={}){c.path.push({at:t+delay,time,to,arc,ease,hit,go,from:null})}
 const curves={out:u=>1-(1-u)**3,in:u=>u*u*u,smooth:u=>u*u*(3-2*u),back:u=>1+2.2*(u-1)**3+1.2*(u-1)**2};
 function drive(c){
  while(c.path.length){
   const m=c.path[0];if(t<m.at)break;if(!m.from){m.from={...c.p};m.go?.()}
   const u=clamp((t-m.at)/m.time),k=curves[m.ease](u);for(const a in m.to)c.p[a]=m.from[a]+(m.to[a]-m.from[a])*k;const y=c.p.y;c.p.y+=m.arc*sin(PI*u);place(c);if(m.arc)c.p.y=m.to.y!==undefined?y:m.from.y;
   if(u<1)break;c.path.shift();m.hit?.()
  }
 }
 function wave(x,y,z,size=1,color=0xffd36a,flat=true){const w=S.waves.find(w=>w.at<0)??S.waves[0];Object.assign(w,{at:t,size});w.o.position.set(x,y,z);w.o.rotation.x=flat?PI/2:0;w.o.material.color.setHex(color)}
 function thud(name,k,x,z,color){sound(name);if(!calm())shake=max(shake,k);wave(x,TOP+.05,z,.9+k,color)}
 // Where your own five lie, best groups first, and how they settle there.
 const low0=()=>{const v=$('view');return v.clientHeight/v.clientWidth<1.75};
 const slot=k=>H?.board?tall0()?{x:(k-.5)*(low0()?.8:.9),y:TOP+.3+.012*k,z:low0()?1.95:2.2,s:low0()?.74:.84,rx:FLAT+.42,rz:(.5-k)*.07}:{x:(k-.5)*.8,y:TOP+.37,z:2.05,s:.74,rx:FLAT+.5,rz:(.5-k)*.06}:tall0()?{x:(k-2)*.785,y:TOP+.3+.012*k,z:1.72,s:.76,rx:FLAT+.42,rz:(2-k)*.018}:{x:(k-2)*.72,y:TOP+.36,z:1.7,s:.68,rx:FLAT+.5,rz:0};
 // A seat's hand as it counts: its own cards, and in hold'em the board as well.
 const all=i=>cardsOf(H,H.seats[i]),top5=i=>best(all(i)),blank=i=>H.board&&all(i).length<5&&!top5(i).cat,titled=i=>blank(i)?H.seats[i].cards.map(short).join(' '):top5(i).name;
 const tidy=()=>{const o=best(H.seats[0].cards).cards;mine.sort((a,b)=>o.indexOf(a.id)-o.indexOf(b.id))};
 const settleIn=(delay=0)=>mine.forEach((c,k)=>move(c,delay+k*.02,.2,{...slot(k),ry:0},{ease:'smooth'}));
 // A new card hangs in the air, turns, and is driven down.
 function land(c,k,at,hold,last){
  const p=slot(k);move(c,at,.2,{x:p.x,y:TOP+1.2,z:1.7,s:.98,rx:FLAT+.75,rz:0},{go:()=>sound('card')});move(c,at+.2+hold,.15,{ry:0},{ease:'smooth',go:()=>sound('turn')});
  move(c,at+.37+hold,.09,{...p},{ease:'in',hit:()=>thud(last?'slam-high':'slam',last?.6:.38,p.x,1.6)});return at+.46+hold
 }
 // The middle of the table in hold'em. High enough that the near edge, tipped down, stays clear of the felt and its gold line.
 const middle=i=>({x:(i-2)*.78,y:TOP+.15,z:.64,s:.74,rx:FLAT+.12,ry:0,rz:0});
 // A card for the middle hangs over its place, turns, and is driven down.
 function street(fresh,base){
  const first=commons.length,many=fresh.length>1;let end=0;
  fresh.forEach((id,j)=>{
   const c=newCard(id),i=first+j,p=middle(i),at=base+j*(many?.17:0),hold=allDrama?.75:many?.08:.3;commons.push(c);
   move(c,at,.24,{x:p.x,y:TOP+1.05,z:.75,s:.86,rx:FLAT+.62,rz:0},{go:()=>sound('card')});
   move(c,at+.24+hold,.17,{ry:0},{ease:'smooth',go:()=>sound('turn')});
   move(c,at+.24+hold+.21,.1,p,{ease:'in',hit:()=>thud(many?'slam':'slam-high',many?.35:.6,p.x,.5)});
   if(allDrama)for(const u of [.1,.42,.7])later(at+u,()=>sound('beat'));
   end=max(end,at+.24+hold+.31)
  });
  return end+.06
 }
 // The five cards of your best hand jump when it has just become a better one.
 function read(quiet){
  if(!H||H.seats[0].out)return;const b=top5(0),better=b.cat>myCat,near=[...mine,...commons];
  for(const c of near)c.glow=0;
  if(b.cat){const core=b.cards.slice(0,b.core);let j=0;for(const id of core){const c=near.find(c=>c.id===id);if(!c)continue;c.glow=1;if(better){const y=c.p.y;move(c,j*.045,.13,{y:y+.34},{ease:'out'});move(c,j*.045+.13,.1,{y},{ease:'in'})}j++}}
  if(better&&!quiet){later(.24,()=>{stamp(b.name+'！',(b.cat>3?'big':'')+(H.board?' above':''));thud(b.cat>3?'slam21':b.cat>1?'slam-high':'slam',.3+.12*b.cat,0,.5,b.cat>4?0xff7ad0:0xffd36a);if(b.cat>3){flare('gold');party='hot';partyEnd=t+1.2}})}
  myCat=b.cat
 }
 // ---- Chips -----------------------------------------------------------------
 function heap(amount,x,z,r=.115){
  const g=group(S.scene,x,TOP+.03,z),vs=[1000,500,100,50,10],cols=[];let rest=amount,n=0;for(const v of vs)while(rest>=v&&n<26){rest-=v;n++;const c=cols.find(c=>c.v===v&&c.n<9);c?c.n++:cols.push({v,n:1})}
  cols.forEach((c,i)=>stack(g,((i%3)-(min(cols.length,3)-1)/2)*r*2.1,0,floor(i/3)*r*2,c.n,c.v,r,true));g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g
 }
 function toss(i,amount){
  if(!amount)return;const [x,z]=i?spots[i-1].bet:[-.98,1.5],from=i?[spots[i-1].card[0],spots[i-1].card[1]-.2]:[-1.35,2.3],g=heap(amount,...from);S.fly.push({g,from:vec(from[0],TOP+.4,from[1]),to:vec(x+.1*(noise(serial)-.5),TOP+.03,z+.1*(noise(serial+4)-.5)),at:t,time:.24,arc:.35});serial++;
  sound(amount>=rules().bb*8?'chip':'chip');S.bets.push(g)
 }
 function gather(){if(!S.bets.length)return;for(const g of S.bets)S.fly.push({g,from:g.position.clone(),to:vec(0,TOP+.03,-.42),at:t,time:.26,arc:.1,gone:true});S.bets=[];sound('chip');later(.27,()=>{stacked()})}
 function stacked(){if(S.pile)lose(S.pile);S.pile=null;const n=H?pot(H):0;if(n)S.pile=heap(n,0,-.42,.13)}
 const lose=g=>{g.removeFromParent();g.traverse(o=>{if(o.isMesh)o.geometry?.dispose?.()})};
 // ---- Building the room --------------------------------------------------------
 function build(){
  const set=hallSet(),{scene}=set,cast=troupe(scene,getWorld);set.key.position.set(-2.4,8,5);set.key.target.position.set(0,.6,0);
  for(const o of scene.children)if(o.position.y>5&&!o.isLight)o.visible=false;
  const fx=glitz(scene,{x:0,y:3.0,z:-4.0,w:26,h:6.4,eye:[0,.12],head:5.8,reach:6,front:[0,.4,.4,5.4,4.6,3],vip});
  // An egg-shaped table, wide at your end.
  const oval=w=>{const s=new T.Shape(),n=64;for(let i=0;i<=n;i++){const a=i/n*TAU,c=cos(a),d=sin(a),k=1/(abs(c)**2.5+abs(d)**2.5)**.4,x=c*k*(2.28+w),y=d*k*(2.12+w)-.5;i?s.lineTo(x,y):s.moveTo(x,y)}return s},slab=(m,y,h,w)=>{const b=min(.04,h/3),g=new T.ExtrudeGeometry(oval(w-.05),{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:.05,bevelSegments:3}),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.16+.5,uv.getY(i)*.16+.5);const o=mesh(scene,g,m,0,y+b,0);o.rotation.x=FLAT;return o};
  slab(vip?lacquer:print('walnut',1,1,.29),TOP-.5,.34,.02);slab(leather,TOP-.17,.175,.07);slab(brass,TOP-.03,.047,-.18);slab(vip?royal:print('felt',4,3,.89),TOP-.03,.06,-.24);
  cyl(scene,darkwood,0,.2,.4,.7,.7,.5);
  const line=(w,tube,y,m)=>{const pts=oval(w).getPoints(80).slice(0,-1).map(p=>vec(p.x,TOP+y,-p.y));mesh(scene,new T.TubeGeometry(new T.CatmullRomCurve3(pts,true),140,tube,8,true),m)};line(-.5,.011,.034,gold);line(-.03,.12,.0,leather);line(-.17,.022,.045,gold);
  ring(scene,gold,0,TOP+.034,-.05,.95,.012,64);
  const men=[...ids,host].map((id,i)=>{const p=i<ids.length?spots[i]:post,big={kumo:1.0,ina:1.28,yoshio:1.2,pero:1.16}[id]??1.16,a=cast(id,p.x,p.z,p.ry,big,id==='kumo'?.72:.06);if(a.gone)return {...a,id};a.a.shade?.();a.id=id;a.p=p;a.sign=marks(scene);a.sign.root.scale.setScalar(1.05);a.sign.root.visible=false;if(id==='garu')a.shout=openMouth(a.a);
   a.skin=[];if(id!=='ina')a.root.traverse(o=>{if(o.isMesh&&o.material?.color&&!Array.isArray(o.material)){o.material=o.material.clone();a.skin.push([o.material,o.material.color.clone()])}});a.tall=id==='kumo'?2.1:1.78*big*(['ina','yoshio','pero'].includes(id)?1.08:.98);return a});
  const badge=plate(scene,'配り役',post.x,TOP+.16,post.z+.98,.62,.2,{glow:.5});badge.rotation.x=-.45;
  const button=group(scene);cyl(button,mat(0xfff4d8,.4),0,0,0,.13,.045,.13,28);const D=plate(button,'親',0,.026,0,.15,.15,{bg:'#fff4d8',ink:'#7a0a1e',edge:''});D.rotation.x=FLAT;button.visible=false;
  const spot=new T.PointLight(0xfff0d0,0,16,1.4);spot.position.set(0,5.4,6);scene.add(spot);
  const waves=Array.from({length:8},()=>{const o=new T.Mesh(new T.TorusGeometry(1,.03,8,56),new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending}));o.visible=false;scene.add(o);return {o,at:-1,size:1}});
  const halo=Array.from({length:12},()=>{const m=new T.Mesh(new T.PlaneGeometry(1.1,1.5),new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{k:{value:0},c:{value:new T.Color(0xffc93c)}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float k;uniform vec3 c;void main(){vec2 d=abs(u-.5)*2.;float e=max(d.x,d.y);gl_FragColor=vec4(c*1.5,k*smoothstep(1.,.86,e));}'}));m.visible=false;scene.add(m);return m});
  shadows(scene);const lamps=scene.children.filter(o=>o.isLight&&o!==spot).map(o=>[o,o.intensity]);
  // Suit signs that burst out when a flush lands.
  const pips=suits.map((s,i)=>{const c=document.createElement('canvas');c.width=c.height=96;const g=c.getContext('2d');g.font='84px serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=red(i*13)?'#ff4a62':'#d9e6ff';g.fillText(s,48,54);const x=new T.CanvasTexture(c);x.colorSpace=T.SRGBColorSpace;return x}),confetti=Array.from({length:44},()=>{const o=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false}));o.visible=false;scene.add(o);return o});
  const purse=group(scene,0,1.4,1.2);
  // Everyone who has not gone home comes to watch the last game.
  const fans=duel?[['pero',-2.35,-3.0,.35],['yoshio',-1.05,-3.35,.1],['ondas',1.35,-3.2,-.15],['arrow',2.3,-2.6,-.4]].map(([id,x,z,ry])=>{const a=cast(id,x,z,ry,1.05,.42);a.a?.shade?.();return a}):[];
  let owner=null;if(duel&&!men[0].gone){const p=men[0].p;owner=boss(scene,{root:men[0].root,home:[p.x,.06,p.z]},[1.15,TOP+.05,-1.15])}
  return {fans,owner,scene,fx,men,button,spot,lamps,waves,halo,pips,confetti,rain:shower(purse),cards:[],bets:[],fly:[],pile:null,burst:-9}
 }
 function release(){if(!S)return;for(const p of S.pips)p.dispose();S.scene.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine){o.geometry.dispose();for(const m of [o.material].flat())if(m.map?.isCanvasTexture)m.map.dispose()}if(o.isInstancedMesh)o.dispose();o.shadow?.dispose?.()});S=null}
 function tags(){
  q('.pokTags').innerHTML=ids.map((id,i)=>'<button data-k="who:'+(i+1)+'" style="--tone:'+tones[id]+'"><b>'+chars[id]+'</b><span></span><em></em><i></i></button>').join('')+'<button class="host" disabled><b>'+chars[host]+'</b><span></span></button>';purses()
 }
 function purses(){ids.forEach((id,i)=>{const s=H?.seats[i+1],n=s?bank.room()[id]-s.paid:bank.room()[id];tag(i).querySelector('span').textContent=fmt(n);tag(i).classList.toggle('out',!!s?.out)})}
 function call(i,text,cls=''){const b=tag(i)?.querySelector('i');if(!b)return;b.textContent=text;b.className='';void b.offsetWidth;b.className='in '+cls}
 function potBox(){const n=H?pot(H):0,b=q('.pokPot');b.hidden=!n||phase!=='play'||!!H&&H.phase==='draw'&&H.turn===0&&!busy;if(n!==potShown){potShown=n;b.innerHTML='<small>ポット</small>'+fmt(n);b.classList.remove('in');void b.offsetWidth;b.classList.add('in')}}
 // ---- Sitting down ------------------------------------------------------------
 function seat(first=true){
  if(duel){const news=first?(duelStep(duel),false):duelStep(duel);if(first){ids=['garu'];host='ina';release();S=build();tags()}clearTable();if(first)duelBar();else if(news)curtain();else begin();return}
  const room=bank.room();for(const id of Object.keys(lines))room[id]??=rules().purse;
  const gone=ids.filter(id=>room[id]<rules().bb*4),stay=ids.filter(id=>!gone.includes(id)),before=ids.join();ids=draw3(room,rules().bb*4,Math.random,first?[]:stay);
  if(first||ids.join()!==before){host=dealerFor(ids);release();S=build();tags()}
  clearTable();
  if(!ids.length){q('.raceBar').innerHTML='<div class="pokSit"><p>今夜は、もうポーカーの相手がいません。全員のチップを巻き上げました。</p><button data-k="leave" class="go"><b>席を立つ</b></button></div>';return}
  const newcomer=first?ids[floor(Math.random()*ids.length)]:ids.find(id=>!before.includes(id));sitBar(first);if(newcomer)later(.5,()=>talk(newcomer,lines[newcomer].hi,3000))
 }
 function clearTable(){H=null;queue=[];mine=[];picks=[];theirs=[];commons=[];copies=[];show=null;tally=null;phase='sit';hurry=1;party='idle';moods=[];told=[];reds=[0,0,0,0];thinking=-1;busy=false;delete el.dataset.open;q('.pokVs').hidden=q('.pokStamp').hidden=q('.pokWin').hidden=q('.pokPot').hidden=true;q('.pokDark').style.opacity=0;q('.pokDuel').hidden=true;top();purses()}
 function duelBar(){
  q('.raceBar').innerHTML='<div class="pokSit"><p><b>ガルおじとの最終対決</b>おたがいに '+fmt(duel.stake)+' を積んで、相手のチップを全部奪ったほうの勝ち。参加料は2局ごとに上がります。のぞき見はなし。頼れるのは、癖を読む目だけです。</p><div class="pair"><button data-k="book">役と癖</button><button data-k="deal" class="go"><b>勝負！</b><small>参加料 '+fmt(duel.bb)+'</small></button></div></div>';
  later(.4,()=>talk('garu','ディーラーとしてじゃねえ。一人の男として、あんたと打つ',3400));later(.9,()=>{stamp('最終対決','big',1700);sound('slam21');flare('red');shake=.7})
 }
 // He changes when he is cornered: first the temper, then the tells themselves.
 function curtain(){
  const a=acts[duel.act],last=duel.act===3;for(const c of S.cards)c.t.g.removeFromParent();S.cards=[];S.button.visible=false;q('.pokStamp').hidden=true;q('.raceBar').innerHTML='';busy=true;sound('hush');
  later(.35,()=>{S.owner?.play(last?'slam':'ashtray',t);sound('roar');talk('garu',last?'俺の癖を見てやがったな？ ……いいだろう。ここからは、全部逆だ！！':'なめやがって！！ 灰皿が飛ぶぞ！！ ……もう飛んでるがな！！',3600)});
  if(last)for(const u of [.5,1.15,1.8])later(.35+u,()=>{shake=.9;sound('slam-high');wave(0,TOP+.05,-1.2,1.6,0xff5a3a)});
  later(last?2.6:2.5,()=>{stamp(a.name+'　'+a.title,'bad',1550);flare('red');sound('gl-boom');shake=.8});later(last?4.6:4.3,()=>{busy=false;begin()})
 }
 function sitBar(intro){
  const r=rules(),short=bank.chips()<r.least,names=ids.map(id=>chars[id]).join('、');
  q('.raceBar').innerHTML='<div class="pokSit"><div class="pokGames" role="group" aria-label="ルール">'+games.map(([k,n,s])=>'<button data-k="game:'+k+'" aria-pressed="'+((k==='holdem')===holdem)+'"><b>'+n+'</b><small>'+s+'</small></button>').join('')+'</div><p><b>今夜の相手は、'+names+'</b>'+(intro?manual[holdem?'holdem':'draw']:'')+'</p><div class="pair"><button data-k="book">役と癖</button><button data-k="deal" class="go" '+(short?'disabled':'')+'><b>カードを配る</b><small>'+(short?'チップが足りません':holdem?'参加料は順番に '+r.sb+' か '+r.bb:'参加料 '+fmt(r.bb))+'</small></button></div></div>'
 }
 // A rival's five, fanned face down in front of them.
 const held=(i,k)=>{const p=spots[i-1];if(H.board)return {x:p.card[0]+(k-.5)*.3,y:TOP+.045+k*.012,z:p.card[1],s:.46,rz:(k-.5)*-.16+p.ry*.6,rx:FLAT,ry:PI};const a=(k-2)*-.13+p.ry*.5;return {x:p.card[0]+(k-2)*.15,y:TOP+.045+k*.008,z:p.card[1]+.02*abs(k-2),s:.42,rz:a,rx:FLAT,ry:PI}};
 const tidy0=()=>{const s=H.seats[0];s.cards=best(s.cards).cards},size=()=>H.board?2:5;
 function begin(){
  if(!bank.open())return;const room=bank.room(),r=rules();phase='play';hurry=1;opened++;paid=0;myCat=0;odds=null;lookUsed=peekUsed=false;picking='';moods=ids.map(()=>'');told=ids.map(()=>'');peeked={};outcome=null;dealt=0;focus=-1;
  delete el.dataset.open;q('.pokVs').hidden=true;for(const c of S.cards)c.t.g.removeFromParent();S.cards=[];mine=[];picks=[];theirs=[];commons=[];copies=[];allDrama=false;delete el.dataset.bare;for(const g of S.bets)lose(g);S.bets=[];if(S.pile)lose(S.pile);S.pile=null;show=null;S.burst=rain=-9;
  H=openHand([{id:'you',stack:bank.chips()},...ids.map(id=>({id,stack:room[id]}))],r,opened%(ids.length+1),Math.random,holdem&&!duel);if(duel)H.styles={garu:acts[duel.act].style};for(let i=0;i<ids.length;i++)call(i,'');
  const D=H.button,at=D?[spots[D-1].card[0]+(D===1?.5:-.5),spots[D-1].card[1]+.08]:[1.3,1.55];S.button.visible=true;S.button.position.set(at[0],TOP+.055,at[1]);
  pay();q('.raceBar').innerHTML='';top();sound('hush');busy=true;
  H.seats.forEach((s,i)=>{if(s.paid){later(.05,()=>toss(i,s.paid));if(i)call(i-1,'参加料 '+fmt(s.paid))}});q('.pokTags').querySelectorAll('em').forEach(e=>e.textContent='');
  // One card each a round, quick as the dealer's wrist.
  tidy0();const n=H.seats.length,N=size(),pace=H.board?.07:.034;for(let k=0;k<N;k++)for(let j=1;j<=n;j++){const i=(H.button+j)%n,c=newCard(H.seats[i].cards[k]),at=.15+(k*n+j-1)*pace;if(i){theirs[i]??=[];theirs[i].push(c);move(c,at,.18,held(i,k),{arc:.3,go:()=>k%2||sound('card')})}
   else{mine.push(c);move(c,at,.2,{x:slot(k).x,y:TOP+1.0,z:1.85,s:.86,rx:FLAT+.75,rz:0},{go:()=>sound('card')})}}
  const seen=.15+N*n*pace+.2;mine.forEach((c,k)=>{move(c,seen+k*.075,.14,{ry:0},{ease:'smooth',go:()=>sound('turn')});move(c,seen+k*.075+.15,.09,slot(k),{ease:'in',hit:()=>thud(k===N-1?'slam-high':'slam',k===N-1?.5:.25,c.p.x,1.6)})});
  later(seen+.72,()=>{busy=false;read();waitBar();next()});potBox();purses()
 }
 function pay(){const n=H.seats[0].paid-paid;if(n>0)bank.pay(n);paid=H.seats[0].paid;top()}
 // ---- Whose move ----------------------------------------------------------------
 function next(){
  if(!S||!H)return;potBox();purses();if(H.phase==='bet'){H.turn?other():yours();return}
  thinking=-1;if(H.phase==='deal'){
   const wait=S.bets.length?.3:.05;busy=true;gather();
   // Nobody can bet any more: the hands lie open before the rest is dealt.
   if(live(H).filter(s=>s.stack).length<2&&!allDrama){allDrama=true;el.dataset.bare='1';later(.1,()=>{stamp('勝負！！','big',900);sound('gl-rise');party='tense';partyEnd=1e9});let n=0;for(const s of live(H)){const i=H.seats.indexOf(s);if(i)bare(i,.5+.32*n++)}queue.push({at:t+1.3+.32*n,n:serial++,fn:run});return}
   later(wait,run);return
  }
  if(H.phase==='draw'){
   if(S.bets.length){busy=true;gather();for(let i=0;i<ids.length;i++)if(!H.seats[i+1].out&&H.seats[i+1].stack)call(i,'');later(.32,next);return}
   if(H.turn)swapOther();else swapMine();return
  }
  gather();later(.35,H.phase==='show'?showdown:quietEnd)
 }
 // ---- The board ----
 function run(){
  const fresh=deal(H);if(!fresh)return next();for(let i=0;i<ids.length;i++)if(!H.seats[i+1].out&&H.seats[i+1].stack)call(i,'');
  sound('hush');if(!allDrama)stamp(streets[H.street],'street',620);const end=street(fresh,allDrama?.05:.3);later(end,()=>{read();if(!allDrama)waitBar();later(allDrama?.75:.32,()=>{busy=false;next()})})
 }
 function bare(i,delay){const p=spots[i-1];theirs[i].forEach((c,j)=>{c.open=true;move(c,delay+j*.06,.12,{y:TOP+.42,ry:0},{ease:'smooth',go:()=>sound('turn')});move(c,delay+.13+j*.06,.09,{x:p.card[0]*(i===2?1:.94)+(j-.5)*.5,y:TOP+.16,z:p.card[1]+.05,s:.62,rx:FLAT+.2,rz:0},{ease:'in',hit:()=>j&&thud('slam',.35,p.card[0],p.card[1])})})}
 // ---- The draw --------------------------------------------------------------
 function drew(k,n){const e=tag(k)?.querySelector('em');if(e){e.textContent=n?n+'枚替えた':'交換なし';e.className='';void e.offsetWidth;e.className='in'+(n?'':' zero')}}
 function swapOther(){
  const i=H.turn,k=i-1;thinking=k;busy=true;later(.32+.2*Math.random(),()=>{
   thinking=-1;const at=trade(H,choose(H,i))??[];drew(k,at.length);call(k,'');sound(at.length?'card':'slam');if(!at.length){focus=k;focusEnd=t+.7}
   at.forEach((p,j)=>{const old=theirs[i][p],c=newCard(H.seats[i].cards[p]);move(old,j*.04,.18,trash(j+i),{arc:.2});theirs[i][p]=c;move(c,.16+j*.05,.18,held(i,p),{arc:.25,go:()=>sound('card')})});
   later(at.length?.34+at.length*.05:.62,next)
  })
 }
 const trash=j=>({x:post.x+.62,y:TOP+.05+.006*j,z:post.z+1.35,rz:2+j,s:.34,ry:PI,rx:FLAT});
 function swapMine(){hurry=1;busy=false;focus=-1;potBox();thinking=-1;picks=[];sound('ting');drawBar();q('.pokPick').hidden=false;q('.pokPick').innerHTML=mine.map((c,k)=>'<button data-k="pick:'+k+'" aria-pressed="false" aria-label="'+short(c.id)+'を替える"><b>替える</b></button>').join('')}
 function drawBar(){
  const s=H.seats[0],n=picks.length,hint=discards(mine.map(c=>c.id)),hope=hopes(s.cards);
  q('.raceBar').innerHTML='<div class="pokPlay">'+holding(s)+'<span class="tip">替えるカードをタップ</span>'+(hope?'<em>'+hope+'</em>':'')+'</div><div class="pokDraw"><button data-k="advise"><b>おすすめ</b><small>'+(hint.length?hint.length+'枚を替える':'このまま勝負')+'</small></button><button data-k="swap" class="go"><b>'+(n?n+'枚 交換する':'交換しない')+'</b><small>交換は1回だけ</small></button></div></div>'
 }
 function lift(){mine.forEach((c,k)=>{const on=picks.includes(k),p=slot(k);c.glow=0;c.path=[];move(c,0,.1,{...p,y:p.y+(on?.3:0),z:p.z-(on?.24:0),ry:0},{ease:'out'});q('.pokPick').children[k]?.setAttribute('aria-pressed',on)});drawBar()}
 // Your own new cards are the heart of it: thrown away together, then turned
 // one at a time, the last one slowest.
 function swapNow(){
  const s=H.seats[0],where=picks.map(k=>s.cards.indexOf(mine[k].id)),slots=[...picks].sort((a,b)=>a-b);q('.pokPick').hidden=true;q('.raceBar').innerHTML='';busy=true;potBox();for(const c of mine)c.glow=0;
  const done=trade(H,where);if(!done)return;const n=slots.length;if(!n){stamp('交換なし！','',750);sound('slam');shake=.4;settleIn();waitBar();later(.5,next);return}
  slots.forEach((k,j)=>move(mine[k],j*.05,.2,trash(j),{arc:.4,go:()=>sound('card')}));const kept=mine.filter((_,k)=>!slots.includes(k)),fresh=s.cards.filter(id=>!kept.some(c=>c.id===id));
  // Kept cards close up on the left; the new ones land beside them.
  mine=[...kept];mine.forEach((c,k)=>move(c,.12,.16,{...slot(k),ry:0},{ease:'smooth'}));
  const near=category(score5(s.cards))>3;let at=.34;fresh.forEach((id,j)=>{const c=newCard(id),last=j===n-1,hold=last?(near?.75:n===1?.5:.28):.08;mine.push(c);if(last&&(near||n===1)){later(at+.15,()=>sound('beat'));later(at+.45,()=>sound('beat'))}at=land(c,kept.length+j,at,hold,last)-(last?0:.12)});
  later(at+.12,()=>{read();later(myCat?.55:.2,()=>{tidy();settleIn();waitBar();if(myCat>3){party='hot';partyEnd=t+1.4}later(.3,next)})})
 }
 function other(){
  const i=H.turn,s=H.seats[i],k=i-1,d=think(H,i),big=owed(H,s)>H.bb*5||d.type==='raise';thinking=k;busy=true;
  later((.34+.3*Math.random()+(big?.35:0)),()=>{
   thinking=-1;const kind=play(H,d.type,d.to);if(!kind){play(H,'call')}
   const e=H.events.at(-1),id=ids[k],L=lines[id],loud=kind==='raise'||kind==='bet'||kind==='allin',seen=kind==='fold'?'':tellOf(d.mood),tell=duel?.act===3?swap[seen]??seen:seen;
   call(k,say[kind]+(kind==='fold'||kind==='check'?'':' '+fmt(e.to)),kind==='fold'?'cold':loud?'hot':'');toss(i,e.paid);
   if(kind==='fold'){moods[k]='';theirs[i].forEach((c,j)=>move(c,j*.02,.22,trash(j+i),{arc:.25}));sound('card');if(Math.random()<.3)talk(id,L.fold,1300);queue.push({at:t+.24,n:serial++,fn:next});purses();return}
   moods[k]=tell;told[k]={tell:seen,true:d.mood};
   let hold=.3;const word=tell==='even'?(Math.random()<(loud?.6:.16)?pickLine(L.even,serial*7):''):kind==='check'&&Math.random()<.55?'':pickLine(L[tell],serial*3+opened);
   if(word){talk(id,word,1700);hold=loud?1.0:.75;if(word.length>30)hold+=.5;sound(tell==='bluff'&&['ondas','garu'].includes(id)?'slam':'tap')}
   if(loud){focus=k;focusEnd=t+hold+.35;if(kind==='allin'){stamp('オールイン！！','bad',1100);sound('slam21');flare('red');shake=.8;party='hot';partyEnd=t+1.6;hold+=.5}else if(tell==='bluff'&&['ondas','garu'].includes(id))shake=.45}
   purses();potBox();later(hold,next)
  })
 }
 function yours(){
  hurry=1;busy=false;thinking=-1;const s=H.seats[0];odds=oddsOf(H,s,420,Math.random);sound('ting');bar()
 }
 function waitBar(){const s=H?.seats[0];if(!s||s.out||phase!=='play')return;q('.raceBar').innerHTML='<div class="pokPlay wait">'+holding(s)+'</div></div>'}
 const eyes=()=>gaze.mode==='look'?'見られている':gaze.mode==='warn'?'視線がもどる！':'今なら見ていない';
 const holding=()=>'<div class="pokHand"><b>'+titled(0)+'</b>';
 function bar(){
  if(!mineToPlay())return;const s=H.seats[0],due=owed(H,s),fair=1/live(H).length,star=clamp(Math.round(1+4*clamp((odds/fair-.6)/1.1)),1,5),hope=H.board?hopes(s.cards,H.board):H.street?'':hopes(s.cards),up=canRaise(H,s),opts=up?[['小',.5],['大',1],['オールイン',Infinity]].map(([n,p])=>[n,raiseTo(H,s,p)]):[],verb=H.cur?'レイズ':'ベット';
  const list=opts.filter(([,to],i)=>i===2||to<opts[2][1]);
  if(picking){q('.raceBar').innerHTML='<div class="pokPlay"><p class="ask">'+(picking==='look'?'だれの様子を見る？':'だれの手札をのぞく？')+'</p><div class="pokWho">'+live(H).slice(1).map(o=>{const i=H.seats.indexOf(o);return '<button data-k="who:'+i+'" style="--tone:'+tones[o.id]+'"><b>'+chars[o.id]+'</b></button>'}).join('')+'<button data-k="back">やめる</button></div></div>';return}
  q('.raceBar').innerHTML='<div class="pokPlay">'+holding(s)+'<span aria-label="勝ち目 5段階で'+star+'">勝ち目<i>'+'★'.repeat(star)+'<u>'+'★'.repeat(5-star)+'</u></i></span>'+(hope?'<em>'+hope+'</em>':'')+'</div>'+
   '<div class="pokTools'+(duel?' two':'')+'"><button data-k="look" '+(lookUsed?'disabled':'')+'><b>じっと見る</b><small>'+(lookUsed?'もう見た':'1局に1回')+'</small></button>'+(duel?'':'<button data-k="peek" class="peek" data-eye="'+gaze.mode+'" '+(peekUsed?'disabled':'')+'><b>手札をのぞく</b><small>'+(peekUsed?'もうやった':eyes())+'</small></button>')+'<button data-k="book"><b>役と癖</b><small>メモ</small></button></div>'+
   '<div class="pokMain"><button data-k="fold" class="fold"><b>降りる</b></button><button data-k="call" class="go"><b>'+(due?due===s.stack?'オールインで受ける':'コール':'チェック')+'</b><small>'+(due?fmt(due)+' を出して続ける':'出さずに続ける')+'</small></button></div>'+
   (up?'<div class="pokUp" style="--n:'+list.length+'">'+list.map(([n,to])=>'<button data-k="up:'+to+'" class="'+(n==='オールイン'?'all':'')+'"><b>'+(n==='オールイン'?n:verb+' '+n)+'</b><small>'+fmt(to-s.bet)+' を出す</small></button>').join('')+'</div>':'')+'</div>'
 }
 function press(op,v){
  if(op==='book'){book();return}if(op==='shut'){q('.pokBook').hidden=true;sound('tap');return}
  if(op==='leave'){if(phase!=='play')close();return}
  if(op==='yield'&&duel&&phase==='result'){const b=q('[data-k=yield]');if(b.dataset.sure){duel.me=0;close()}else{b.dataset.sure=1;b.textContent='本当に降参？';sound('warn')}return}
  if(op==='game'&&phase==='sit'){holdem=v==='holdem';try{localStorage.setItem(STYLE,v)}catch{}sound('deal');sitBar(true);return}
  if(op==='rules'&&phase==='result'){sound('tap');seat(false);for(const c of S.cards)c.t.g.removeFromParent();S.cards=[];tags();if(ids.length)sitBar(true);return}
  if(op==='deal'&&phase==='sit'){begin();return}
  if(op==='again'&&phase==='result'){if(duel){sound('tap');seat(false);return}const before=ids.join();seat(false);if(ids.length&&ids.join()===before&&bank.chips()>=rules().least)begin();return}
  if(H?.phase==='draw'&&H.turn===0&&!busy){
   if(op==='pick'){const k=+v;picks=picks.includes(k)?picks.filter(x=>x!==k):[...picks,k];sound('lift');lift()}
   if(op==='advise'){picks=discards(mine.map(c=>c.id));sound('tap');lift()}
   if(op==='swap')swapNow();return
  }
  if(!mineToPlay())return;
  if(op==='back'){picking='';bar();return}
  if(op==='look'||op==='peek'){const on=live(H).slice(1);if(op==='look'&&lookUsed||op==='peek'&&peekUsed)return;sound('tap');if(on.length===1){(op==='look'?study:peep)(H.seats.indexOf(on[0]));return}picking=op;bar();return}
  if(op==='who'){const i=+v;if(!picking||H.seats[i].out)return;const f=picking;picking='';(f==='look'?study:peep)(i);return}
  const s=H.seats[0];picking='';
  if(op==='fold'){play(H,'fold');busy=true;q('.raceBar').innerHTML='';[...mine,...commons].forEach(c=>c.glow=0);mine.forEach((c,j)=>move(c,j*.03,.24,trash(j),{arc:.4}));sound('card');stamp('降りた','cold',800);later(.45,passed);return}
  let kind;if(op==='call')kind=play(H,'call');if(op==='up'){const to=+v;kind=play(H,'raise',to)}if(!kind)return;
  const e=H.events.at(-1);pay();toss(0,e.paid);q('.raceBar').innerHTML='';if(kind==='allin'){stamp('オールイン！！','big',1100);sound('slam21');flare('gold');shake=.9;party='hot';partyEnd=t+1.4}else if(kind==='raise'||kind==='bet'){stamp(say[kind]+' '+fmt(e.to),'',700);sound('slam');shake=.35}else sound(kind==='check'?'tap':'chip');
  busy=true;waitBar();potBox();later(kind==='allin'?.8:.22,next)
 }
 // ---- Reading people ---------------------------------------------------------------
 function study(i){
  lookUsed=true;busy=true;const k=i-1,id=ids[k],tr=truth(H,i),kind=tr;moods[k]=tr==='strong'?'strong':tr==='weak'?'bluff':'even';if(duel?.act===3)moods[k]=swap[moods[k]]??moods[k];focus=k;focusEnd=t+2.5;q('.raceBar').innerHTML='<div class="pokPlay"><p class="ask">……じっ</p></div>';sound('hush');later(.35,()=>sound('beat'));later(.8,()=>sound('beat'));
  later(1.0,()=>{call(k,{strong:'強そう',weak:'弱そう',even:'五分五分'}[kind],kind==='strong'?'hot':'cold');note((duel?.act===3&&{strong:'真っ赤な顔の奥で、目だけが笑っている',weak:'優しい声なのに、灰皿を持つ手が震えている'}[kind]||stare[kind][id])+'。'+verdict[kind]+'。',id,3000);sound('ting')});later(2.5,()=>{busy=false;if(H?.phase==='bet')bar()})
 }
 function note(text,id,ms=2600){const c=q('.raceSay');c.hidden=false;c.innerHTML='<b style="--tone:'+tones[id]+'">'+chars[id]+'の様子</b>'+text;c.classList.remove('in');void c.offsetWidth;c.classList.add('in');sayEnd=performance.now()+ms}
 function peep(i){
  peekUsed=true;busy=true;const k=i-1,id=ids[k],seen=gaze.mode==='look';q('.raceBar').innerHTML='';focus=k;focusEnd=t+1.6;
  if(seen){
   sound('caught');flare('red');shake=.9;stamp('見つかった！','bad',1300);moods[ids.length]='bluff';talk(host,host==='garu'?'今、のぞいたな！！ この局は没収だ！！':host==='ina'?'のぞきました！ のぞいたので失格！ 完璧な論理です！':host==='suzuki'?'おっと、のぞき見です！ この局は失格となります！':'お客さん、それはあきませんわ。失格でっせ',2600);
   const ok=bank.caught();if(!ok){later(1.8,()=>close());return}
   later(1.3,()=>{play(H,'fold');mine.forEach((c,j)=>{c.glow=0;move(c,j*.03,.24,trash(j),{arc:.4})});passed()});return
  }
  const c=theirs[i][floor(Math.random()*size())],was={...c.p};sound('lift');move(c,.15,.24,{x:was.x*.72,y:TOP+.95,z:was.z+.75,s:.8,rx:-.55,rz:0},{});move(c,.42,.16,{ry:0},{ease:'smooth',go:()=>sound('turn')});move(c,1.35,.14,{ry:PI},{ease:'smooth'});move(c,1.5,.16,was,{ease:'in',hit:()=>sound('card')});
  later(.6,()=>{peeked[i]=c.id;stamp(short(c.id)+' が見えた','low '+(red(c.id)?'red':''),1100);call(k,short(c.id)+' を持っている')});later(1.75,()=>{busy=false;bar()})
 }
 function learn(k,cards){
  const x=told[k];if(!x||!cards||x.tell==='even')return '';const real=x.true==='strong'?'strong':x.true==='bluff'?'bluff':'';if(real!==x.tell)return '';
  const B=bank.book();B[ids[k]]??={};if(B[ids[k]][real])return '';B[ids[k]][real]=true;return lines[ids[k]][real+'Note']
 }
 function book(){
  const B=bank.book(),b=q('.pokBook');sound('tap');b.hidden=false;
  const ex=[[0,1,2,3,4].map(i=>9+i).map(i=>i%13),[4,5,6,7,8].map(i=>13+i),[8,21,34,47,3],[12,25,38,5,18],[1,4,7,9,11].map(i=>13+i),[4,18,32,46,8],[7,20,33,11,1],[10,23,3,16,0],[0,13,5,34,48],[0,24,34,45,2]];
  b.innerHTML='<div><h2>役と癖</h2><h3>相手の癖</h3><p>'+(duel?.act===3?'最終幕のガルおじは、癖を逆にしています。下のメモの反対だと思ってください。':'手札を見て確かめた癖だけ、ここに残ります。たまに、わざと逆を見せてくることもあります。')+'</p><ul>'+ids.map(id=>'<li style="--tone:'+tones[id]+'"><b>'+chars[id]+'</b><span>'+['strong','bluff'].map(m=>B[id]?.[m]?lines[id][m+'Note']:m==='strong'?'強い手のとき：？？？':'ブラフのとき：？？？').join('<br>')+'</span></li>').join('')+'</ul><h3>役の強さ（上ほど強い）</h3><ol>'+[...handNames].reverse().map((n,i)=>'<li><b>'+n+'</b><span>'+ex[i].map(c=>'<i class="'+(red(c)?'r':'')+'">'+short(c)+'</i>').join('')+'</span></li>').join('')+'</ol><button data-k="shut" class="go"><b>閉じる</b></button></div>'
 }
 // ---- Endings --------------------------------------------------------------------
 // You are out: the rest is played at once, and whoever took it shows.
 function passed(){
  H.seats[0].out=true;const early=!H.street;let guard=0;while(H.phase!=='won'&&H.phase!=='show'&&guard++<90){if(H.phase==='deal'){deal(H);continue}if(H.phase==='draw'){const i=H.turn,at=trade(H,choose(H,i))??[];at.forEach(p=>{const c=theirs[i][p];c.id=H.seats[i].cards[p];c.t.front(c.id)});drew(i-1,at.length);continue}const k=H.turn-1,d=think(H),kind=play(H,d.type,d.to)||play(H,'call');if(kind!=='fold')told[k]={tell:tellOf(d.mood),true:d.mood};else call(k,say.fold,'cold')}
  for(let i=1;i<H.seats.length;i++)if(H.seats[i].out)theirs[i].forEach((c,j)=>move(c,0,.2,trash(j+i)));
  gather();if(H.board)H.board.slice(commons.length).forEach((id,j)=>{const c=newCard(id);commons.push(c);move(c,.05+j*.06,.18,middle(commons.length-1),{arc:.3,hit:()=>sound('card')})});
  const f=finish(H),w=f.winners[0];later(H.board?.75:.55,()=>{q('.pokPot').hidden=true;compare();
   for(const i of live(H).map(s=>H.seats.indexOf(s)))flip(i,0,f);const bluff=told[w-1]?.true==='bluff'&&!f.shown;
   later(.4,()=>{if(bluff){stamp('ブラフだった！','bad',1300);sound('sigh')}talk(ids[w-1],lines[ids[w-1]].win,2400);moods[w-1]='won';settle(f,{early,text:bluff?chars[ids[w-1]]+'は、'+titled(w)+'で押していました':blank(w)?chars[ids[w-1]]+'の勝ち':chars[ids[w-1]]+'の'+titled(w)})})
  })
 }
 // Everyone's five, laid open where they sit, each with its name under it.
 const lay=(i,j,core=5)=>{const [x,z,p,s]=i?duel?[0,-.95,.66,.64]:[[-1.22,.1],[.22,-1.16],[1.22,.1]][i-1].concat(.47,.5):[0,1.8,.7,.7];return {x:x+(j-2)*p,y:TOP+.2+j*.008,z:z-(j<core?.07:0),s,rx:FLAT+.12,ry:0,rz:0}},from5=i=>(5-row(i).length)/2;
 // In hold'em several seats may count the same card of the board, so each gets its own copy of it.
 function row(i){
  const own=i?theirs[i]:mine;return top5(i).cards.map(id=>{let c=own.find(c=>c.id===id)??copies[i]?.find(c=>c.id===id);if(c)return c;
   const from=commons.find(c=>c.id===id);c=newCard(id);Object.assign(c.p,from.p,{y:from.p.y+.004*(i+1),ry:0});place(c);(copies[i]??=[]).push(c);return c})
 }
 // A card in the hand that is not among the five steps back.
 const spare=(i,at=0)=>{const five=row(i);(i?theirs[i]:mine).filter(c=>!five.includes(c)).forEach(c=>{const p=lay(i,2);c.glow=0;move(c,at,.2,{x:p.x,y:TOP+.05,z:p.z-.12,s:.2,ry:0,rx:FLAT})})};
 function compare(){const b=q('.pokVs');el.dataset.open='1';delete el.dataset.bare;b.hidden=false;b.innerHTML=H.seats.map((s,i)=>'<div class="'+(s.out?'out in':'')+'" style="--tone:'+(i?tones[ids[i-1]]:'#ffe27a')+'"><b>'+(i?chars[ids[i-1]]:'あなた')+'</b><i>'+(s.out?'降りた':'')+'</i>'+(H.board&&!s.out?'<small></small>':'')+'<u></u></div>').join('');H.seats.forEach((s,i)=>s.out||row(i));commons.forEach((c,j)=>{c.glow=0;move(c,0,.24,trash(j),{ease:'smooth'})})}
 const chips=l=>l.map(id=>'<s class="'+(red(id)?'r':'')+'">'+short(id)+'</s>').join('');
 function label(d,i){d.querySelector('i').textContent=blank(i)?'':top5(i).name;const own=d.querySelector('small');if(own)own.innerHTML='手札'+chips(H.seats[i].cards)}
 function named(i){const d=q('.pokVs').children[i];label(d,i);d.classList.remove('in');void d.offsetWidth;d.classList.add('in')}
 function layMine(at=0){const n=top5(0).core,k=from5(0);spare(0,at);row(0).forEach((c,j)=>move(c,at+j*.02,.22,lay(0,j+k,n+k)));later(at+.2,()=>named(0))}
 // Back from the finish to the seats, with who took what.
 function verdictRow(){
  const f=outcome.f;show=null;dark=0;q('.pokStamp').hidden=true;focus=-1;if(!el.dataset.open)compare();
  H.seats.forEach((s,i)=>{const net=f.pays[i]-s.paid,d=q('.pokVs').children[i],won=f.winners.includes(i),pool=i?theirs[i]:mine;
   if(!s.out&&(f.shown||pool[0].open||!i)){const n=top5(i).core,k=from5(i);spare(i);row(i).forEach((c,j)=>{c.path=[];c.glow=won&&j<n?1:0;move(c,.02*j,.24,lay(i,j+k,n+k))});label(d,i)}
   d.classList.add('in');d.classList.toggle('won',won);d.querySelector('u').textContent=(won?f.winners.length>1?'山分け ':'勝ち ':'')+signed(net)})
  sound('slam')
 }
 // Two hands of the same name: say what settled it.
 function why(f){
  const w=f.winners[0],b=top5(w),ranks=x=>x.cards.slice(0,x.core).map(high).join();if(!f.shown||f.winners.length>1)return '';
  const same=H.seats.map((s,i)=>s.out||i===w?null:top5(i)).filter(x=>x?.cat===b.cat);if(!same.length)return '';
  return b.name+'どうしは、'+(b.core<5&&same.some(x=>ranks(x)===ranks(b))?'残りのカードが強いほうが勝ち':b.core<5?'役の数字が強いほうが勝ち':'数字が強いほうが勝ち')
 }
 function flip(i,delay,f){
  const p=spots[i-1],b=top5(i),X=lay(i,2).x,k=from5(i),five=row(i);theirs[i].forEach(c=>c.open=true);later(delay,()=>spare(i));five.forEach((c,j)=>{move(c,delay+j*.045,.11,{y:TOP+.42,ry:0},{ease:'smooth',go:()=>j%2||sound('turn')});move(c,delay+.12+j*.045,.08,lay(i,j+k,b.core+k),{ease:'in',hit:()=>j===five.length-1&&thud('slam',.4,X,p.card[1])})});
  later(delay+.3,()=>named(i))
 }
 function quietEnd(){
  q('.raceBar').innerHTML='';  const f=finish(H),w=f.winners[0];if(w){const id=ids[w-1];moods[w-1]='won';talk(id,lines[id].win,2200);settle(f,{text:chars[id]+'以外、全員が降りました'});return}
  const bluff=(H.board?!top5(0).cat||oddsOf(H,H.seats[0],300,Math.random)*live(H).length<.9:category(score5(H.seats[0].cards))===0)&&H.events.some(e=>e.i===0&&['bet','raise','allin'].includes(e.kind));mine.forEach((c,j)=>move(c,j*.05,.2,{y:TOP+.6,s:1.02},{ease:'out'}));
  sound('gl-boom');flare('gold');party='win';partyEnd=t+2.2;stamp(bluff?'ブラフ成功！！':'全員降りた！','big',1500);sound('coins');ids.forEach((_,k)=>moods[k]='lost');later(.5,()=>{const k=floor(Math.random()*ids.length);talk(ids[k],lines[ids[k]].lose,2200)});settle(f,{text:bluff?'弱い手で、全員を降ろしました':'相手を全員降ろしました'})
 }
 function showdown(){
  const f=finish(H),on=live(H).map(s=>H.seats.indexOf(s)),others=on.filter(Boolean);busy=true;party='tense';partyEnd=1e9;for(const c of [...mine,...commons])c.glow=0;focus=-1;q('.pokPot').hidden=true;q('.raceBar').innerHTML='';compare();layMine(.1);let at=.1;
  // Weaker hands first, so that the last one turned decides it.
  others.sort((a,b)=>f.values[a]-f.values[b]);const last=!allDrama&&on.some(i=>!H.seats[i].stack);stamp(allDrama?'結果は……':'勝負！！','big',650);sound('slam');at=.5;if(last){sound('gl-rise');at=.8;for(const u of [.1,.4,.7])later(u,()=>sound('beat'))}for(const i of others){flip(i,at,f);at+=last?.75:.5}at+=.85;
  later(at,()=>assemble(f))
 }
 // The winning five fly out of the table and come together over it.
 function assemble(f){
  const w=f.winners.includes(0)?0:f.winners[0],b=top5(w),F=finishes[b.cat],still=calm(),Z=2.55,Y=TOP+.62,W=.92;q('.raceBar').innerHTML='';q('.pokPot').hidden=true;party=F.dark?'tense':'hot';hurry=1;
  show={cat:b.cat,at:t,F,cards:row(w),core:b.core,me:w===0&&f.winners.length===1,w};
  for(const c of S.cards)if(!show.cards.includes(c))move(c,0,.2,{y:TOP+.02});if(F.dark)dark=1;
  
  show.cards.forEach((c,j)=>{
   const [at,from]=F.in[j],x=(j-2)*W,side=F.split?(j<3?-.32:.32):0,kick=j>=b.core,face={rx:-.42,ry:0,rz:0};c.path=[];
   // First out of the way, then in from its side.
   move(c,0,.1,{y:c.p.y+.5,rx:-.6},{ease:'out'});
   if(still){move(c,.1,.3,{x,y:Y,z:Z,s:.94,...face});return}
   if(F.spin){const a=j/5*TAU;move(c,at,.2,{x:1.5*cos(a),y:Y+.5+.9*sin(a),z:Z,s:.8,rx:-.42,rz:a},{ease:'out',go:()=>sound('card')});move(c,at+.22,.62-at*.6,{rz:a+TAU*1.5,x:1.0*cos(a+2.5),y:Y+.4+.6*sin(a+2.5)},{ease:'smooth'});move(c,.86,.1,{x,y:Y,z:Z,s:.94,rz:TAU*2,rx:-.42},{ease:'in'});return}
   move(c,at-.0,.09,{x:x*.6+from[0]*.62,y:Y+from[1],z:Z+(from[1]>1?1.0:0),s:1.25,...face,rz:from[0]*.09},{ease:'out',go:()=>sound('card')});
   move(c,at+.12,.1,{x:x+side,y:Y,z:Z,s:kick?.8:.9,rx:-.42,rz:0},{ease:'in'});if(F.split)move(c,1.05,.1,{x:x+side*3.2},{ease:'out'}),move(c,1.2,.1,{x},{ease:'in'})
  });
  if(still){later(.5,()=>crown(f,b));return}
  F.hits.forEach((h,n)=>later(h,()=>{const lastHit=n===F.hits.length-1,p=(n+1)/F.hits.length;sound(F.dark?lastHit?'slam21':'beat':lastHit?'slam-high':'slam');if(F.dark)sound('slam');shake=max(shake,.35+.12*b.cat*p);const c=show?.cards[F.wave?n:min(4,n*2)];wave(c&&F.wave?c.p.x:0,Y,Z-.1,.8+.16*b.cat,b.cat>4?0xff8ad8:0xffd36a,false);if(c)c.glow=1;
   if(F.wave&&!lastHit)stamp(String(n+1),'tick',240)}));
  later(F.end-.2,()=>{if(b.cat===4&&show)show.cards.forEach((c,j)=>{move(c,j*.035,.08,{y:Y+.3},{ease:'out'});move(c,j*.035+.08,.08,{y:Y},{ease:'in'})})});
  if(b.cat>5)later(max(0,F.end-1.0),()=>sound('gl-rise'));later(F.end,()=>crown(f,b))
 }
 // The name of the hand lands last, and the whole room answers.
 function crown(f,b){
  const me=f.winners.includes(0),split=f.winners.length>1,w=show.w,c=b.cat;dark=0;show.named=t;show.cards.forEach((x,j)=>x.glow=j<b.core?1:.25);
  stamp(b.name+(c>3?'！！':'！'),'name '+(me?'':'bad ')+(c>7?'hue':c>3?'big':''),2300);shake=max(shake,calm()?0:.4+.1*c);sound(c>3?'gl-boom':'slam21');if(c>7)sound('sl-jackpot');wave(0,TOP+1,2.2,1.6+.25*c,me?0xffe27a:0xff6a5a,false);
  if(c===5){S.burst=t;S.pips.kind=suit(b.cards[0])}
  if(me){flare(c>6?'rainbow':'gold');party=c>5?'jack':'win';partyEnd=t+(c>5?7:3.4);sound(c>3?'coins-big':'coins');sound('crowd');rain=t;ids.forEach((_,k)=>moods[k]='lost')}else{flare('red');party='lose';partyEnd=t+2.5;sound('lose');moods[w-1]='won'}
  const caught=me&&!split&&told.some((x,k)=>x&&x.true==='bluff'&&!H.seats[k+1].out);
  const voice=me?ids.findIndex((_,k)=>!H.seats[k+1].out):w-1,id=ids[max(0,voice)];later(.7,()=>talk(id,me?lines[id].lose:lines[id].win,2400));if(caught)later(1.25,()=>{stamp('ブラフを見破った！','big',1300);sound('gl-fever')});
  const his=!me?top5(w).name:'';
  later(caught?.9:0,()=>settle(f,{text:split&&me?b.name+'で引き分け。ポットを分けました':me?'あなたの'+b.name+'で勝ち':chars[ids[w-1]]+'の'+his+(H.seats[0].out?'':'に、あなたの'+top5(0).name+'で負け'),wait:1.5+(c>5?1.4:c>3?.5:0),big:c>5?1.6:c>3?1.1:.6,who:split&&me?'山分け':me?'獲得':chars[ids[w-1]]+'の勝ち'}))
 }
 function settle(f,{text='',early=false,wait=.9,big=.5,who=f.winners[0]?chars[ids[f.winners[0]-1]]+'の勝ち':'獲得'}={}){
  const room=bank.room();ids.forEach((id,k)=>{room[id]+=f.pays[k+1]-H.seats[k+1].paid});const r=bank.settle(f.pays[0],early),notes=[];
  ids.forEach((id,k)=>{if(theirs[k+1]?.[0].open){const n=learn(k,true);if(n)notes.push([id,n])}});
  outcome={f,net:r.net,text:text+(why(f)?'<small>'+why(f)+'</small>':''),notes,finished:r.finished,rake:f.rake,back:f.pays[0]};
  // The pot slides across to whoever took it.
  const w=f.winners[0],to=w?[spots[w-1].card[0]*.95,spots[w-1].card[1]-.55]:[0,1.15];later(.15,()=>{if(S.pile){S.fly.push({g:S.pile,from:S.pile.position.clone(),to:vec(to[0],TOP+.03,to[1]),at:t,time:.36,arc:.2});sound('chip')}});
  later(wait,()=>{phase='result';tally=null;verdictRow();q('.pokWin').hidden=true;top();result();purses();q('.pokPot').hidden=true});sumFrom=t+.15;q('.pokWin small').textContent=who;tally={net:r.net,time:big,step:-1,landed:false}
 }
 function result(){
  const {net,text,notes,finished}=outcome;if(duel){const won=finished&&duel.him<=0;if(finished){stamp('決着！！',won?'big':'bad',2200);sound(won?'gl-fever':'sigh');shake=.6}
   q('.raceBar').innerHTML='<div class="raceResult pokResult"><h2 class="'+(net>0?'good':'')+'">'+(net>0?'勝ち':H.seats[0].out?'降りた':net<0?'負け':'引き分け')+'<b>'+signed(net)+'</b></h2><p>'+(finished?won?'ガルおじのチップを、すべて奪いました':'チップを、すべて失いました':text)+'</p><div class="pair">'+(finished?'<button data-k="leave" class="go"><b>結末へ</b></button>':'<button data-k="yield">降参する</button><button data-k="again" class="go"><b>次の勝負</b></button>')+'</div></div>';return}
  const split=!duel&&outcome.f.winners.length>1&&outcome.f.winners.includes(0),broke=!finished&&bank.chips()<rules().least,bust=ids.filter(id=>bank.room()[id]<rules().bb*4);if(net>0)wins++;
  q('.raceBar').innerHTML='<div class="raceResult pokResult"><h2 class="'+(net>0?'good':'')+'">'+(split?'山分け':net>0?'勝ち':H.seats[0].out?'降りた':net<0?'負け':'引き分け')+'<b>'+signed(net)+'</b></h2><p>'+text+'</p>'+(H.board?.length?'<p class="board">手札'+chips(H.seats[0].cards)+'<em>場</em>'+chips(H.board)+'</p>':'')+notes.map(([id,n])=>'<p class="learned" style="--tone:'+tones[id]+'"><b>癖を見つけた</b>'+chars[id]+'：'+n+'</p>').join('')+bust.map(id=>'<p class="learned" style="--tone:'+tones[id]+'"><b>'+chars[id]+'、退席</b>'+lines[id].bust+'</p>').join('')+
   '<div class="pair'+(finished||broke?'':' three')+'">'+(finished||broke?'<button data-k="leave" class="go"><b>席を立つ</b></button>':'<button data-k="leave">席を立つ</button><button data-k="rules">ルール変更</button><button data-k="again" class="go"><b>'+(bust.length?'新しい相手を呼ぶ':'次の勝負')+'</b></button>')+'</div></div>'
 }
 function close(){if(!S)return;marquee();duck(false);const f=done,won=duel?duel.him<=0:null;duel=null;q('.pokDuel').hidden=true;delete el.dataset.duel;release();H=null;queue=[];home[0].insertBefore($('view'),home[1]);el.hidden=true;q('.pokBook').hidden=true;$('play').inert=$('overlay').inert=false;phase='';done=null;ids=[];f?.(won)}
 // ---- Every frame ------------------------------------------------------------------
 const P=vec();
 function people(dt){
  S.owner?.pose(t,dt,{cam,still:calm(),thump(){shake=max(shake,.7)},land(){shake=1.1;sound('glass');flare('red')}});
  S.fans.forEach((m,k)=>{if(m.gone)return;const w=moods[0]==='lost',l=moods[0]==='won',a=t*5.6+k*1.3;m.set(t,w?{hop:.22*abs(sin(a)),roll:.09*sin(a),look:-.1}:l?{lean:.2,look:.3}:{lean:.08+.05*sin(t*1.3+k),look:.08,hop:party==='tense'?.03*abs(sin(t*7+k)):0})});
  S.men.forEach((m,k)=>{
   if(!m.set)return;const isHost=k===ids.length,id=m.id,s=H?.seats[k+1],mood=moods[k]||'',st=calm()?.35:1;let o={},sign='',heat=0,grey=0;
   if(isHost){
    // The dealer's eyes: away over the shoulder, a warning, then straight at you.
    const g=gaze.mode,turn=g==='away'?.95:g==='warn'?.4:0;m.turned=(m.turned??0)+(turn-(m.turned??0))*(1-exp(-dt*9));o={turn:m.turned,twist:m.turned*.35,look:g==='look'?.1:-.04,lean:g==='look'?.09:0};if(dealt>t)o.lean=.2;
    if(g==='look'&&phase==='play'&&!peekUsed)sign='';if(moods[k]==='bluff'){sign='bang';heat=1;o={lean:.3,roll:.04*sin(t*40)}}
   }else if(mood==='won'){o={hop:.2*abs(sin(t*6)),look:-.12,roll:.07*sin(t*6)};sign='note'}
   else if(mood==='lost'){o={lean:.12,look:.06,roll:.05*sin(t*19),dx:.02*sin(t*31)};sign='sweat'}
   else if(s?.out){o={lean:-.08,look:.12,turn:-.35*Math.sign(m.p.x)}}
   else if(mood==='strong'||mood==='bluff'){const b=bearing(id,mood,t);o={...b.o};sign=b.sign;heat=b.heat||0;grey=b.grey||0;if(b.talky)o.talk=true}
   else if(thinking===k)o={look:.3,lean:.12,tilt:.1*sin(t*3)};
   for(const a of ['roll','dx','hop'])if(o[a])o[a]*=st;if(id==='kumo'&&o.look>0)o.look*=.3;
   if(!q('.raceSay').hidden&&q('.raceSay b')?.textContent===chars[id])o.talk=true;
   if(id==='ina')m.a.feel?.(mood==='lost'?'cross':mood==='won'?'glad':mood==='strong'?'proud':'',200);else if(['yoshio','pero'].includes(id))m.a.feel?.(mood==='won'||mood==='strong'?'glad':'',200);
   m.set(t,o);reds[k]=(reds[k]||0)+(heat-(reds[k]||0))*(1-exp(-dt*7));const r=reds[k]*.7*(.88+.12*sin(t*17));m.grey=(m.grey||0)+(grey-(m.grey||0))*(1-exp(-dt*5));
   for(const [mm,c] of m.skin)mm.color.setRGB(c.r*(1+.2*r)*(1-.4*m.grey),c.g*(1-r*.8)*(1-.36*m.grey),c.b*(1-r*.85)*(1-.25*m.grey));m.shout?.(reds[k]>.06?reds[k]*(.6+.4*abs(sin(t*11))):0);
   m.sign.root.position.set(m.p.x+.42*(m.p.x>0?-1:1),m.tall+.02,m.p.z+.4);sign?m.sign.show(sign,t%1000,1,cam):m.sign.root.visible=false
  })
 }
 function watch(){
  if(t<gaze.until)return;if(gaze.mode==='away')gaze={mode:'warn',until:t+.75};else if(gaze.mode==='warn')gaze={mode:'look',until:t+2.2+1.8*Math.random()+.35*bank.anger()};else gaze={mode:'away',until:t+2.3+1.6*Math.random()}
  const b=q('[data-k=peek]');if(b&&!peekUsed){b.dataset.eye=gaze.mode;b.querySelector('small').textContent=eyes()}const h=q('.pokTags .host span');if(h){h.textContent=gaze.mode==='look'?'見張り中':gaze.mode==='warn'?'！':'よそ見';h.dataset.eye=gaze.mode}
 }
 return {get active(){return !!S},close,
  get debug(){return {duel,H,phase,ids,host,show,moods,told,gaze,cam,S,busy,get t(){return t},press,act:play,force(h){H.seats[0].cards=[...h.mine];if(!H.board)tidy0();mine.forEach((c,i)=>{c.id=H.seats[0].cards[i];c.t.front(c.id)});h.them?.forEach((two,k)=>{H.seats[k+1].cards=[...two];theirs[k+1].forEach((c,i)=>{c.id=two[i];c.t.front(c.id)})});if(h.deck)H.deck.push(...[...h.deck].reverse())}}},
  // stake: what each side puts down for the last duel; nothing for a normal seat.
  open(then,stake=0){
   duel=stake?newDuel(stake):null;bank=duel?duelBank(duel):house;spots=duel?duelSpots:floorSpots;post=duel?duelPost:floorPost;if(duel)el.dataset.duel='on';
   const view=$('view');home=[view.parentNode,view.nextSibling];el.insertBefore(view,el.firstChild);el.hidden=false;$('play').inert=$('overlay').inert=true;done=then;vip=bank.vip();t=0;last=performance.now();ids=[];eyeAt=null;gaze=duel?{mode:'look',until:1e9}:{mode:'away',until:3};marquee('idle');seat(true)
  },
  frame(now,force=0){
   if(!S||!force&&now-last<15)return;const real=force||min(.1,(now-last)/1000);last=now;const dt=real*(show?1:hurry);t+=dt;
   if(!q('.raceSay').hidden&&now>sayEnd)q('.raceSay').hidden=true;if(!q('.pokStamp').hidden&&now>stampEnd)q('.pokStamp').hidden=true;
   for(let n=0;n<40;n++){let k=-1;queue.forEach((e,i)=>{if(e.at<=t&&(k<0||e.at<queue[k].at||e.at===queue[k].at&&e.n<queue[k].n))k=i});if(k<0)break;const [e]=queue.splice(k,1);e.fn();if(!S)return}
   // Your winnings climb, coin by coin, and land with a thump.
   if(tally&&t>=sumFrom){const u=clamp((t-sumFrom)/tally.time),b=q('.pokWin'),n=Math.round(tally.net*(1-(1-u)**2));if(b.hidden){b.hidden=false;b.className='pokWin '+(tally.net>0?'good':'bad');b.classList.add('in')}q('.pokWin b').textContent=signed(tally.net>0?n:tally.net);const k=floor(u*9);if(tally.net>0&&k!==tally.step&&u<1){tally.step=k;sound('sl-coin'+min(8,k))}if(u>=1&&!tally.landed){tally.landed=true;if(tally.net>0){b.classList.add('land');sound('slam-high')}}}
   watch();for(const c of S.cards)drive(c);
   S.fly=S.fly.filter(f=>{const u=clamp((t-f.at)/f.time),k=u*u*(3-2*u);f.g.position.lerpVectors(f.from,f.to,k);f.g.position.y+=f.arc*sin(PI*u);if(u<1)return true;if(f.gone)lose(f.g);return false});
   for(const w of S.waves){const u=(t-w.at)/.5;w.o.visible=w.at>=0&&u<1;if(!w.o.visible){w.at=-1;continue}w.o.scale.setScalar(w.size*(.25+1.5*smooth(u)));w.o.material.opacity=.85*(1-u)**2}
   people(dt);
   // A gold edge behind every card that counts.
   let g=0;for(const c of S.cards)if(c.glow&&g<S.halo.length){const h=S.halo[g++],p=c.t.g;h.visible=true;h.position.copy(p.position);h.quaternion.copy(p.quaternion);h.scale.copy(p.scale);h.position.add(P.set(0,0,-.02).applyQuaternion(p.quaternion));h.material.uniforms.k.value=c.glow*(.72+.28*sin(t*7));h.material.uniforms.c.value.setHex(show&&show.cat>4?0xff9adf:0xffc93c)}for(;g<S.halo.length;g++)S.halo[g].visible=false;
   if(t>partyEnd&&party!=='idle')party='idle';const air=duel&&party==='idle'?duel.act>2?'hot':'tense':party;marquee(air);S.fx.tick(t,air,air==='win'?.75:duel&&party==='idle'?.6:1);
   const dim=duel&&party!=='win'&&party!=='jack'?max(dark,.42):dark,dk=S.dk=(S.dk||0)+(dim-(S.dk||0))*(1-exp(-dt*(dark?7:16)));for(const [l,v] of S.lamps)l.intensity=v*(1-.86*dk);S.lit=(S.lit||0)+((show?1:0)-(S.lit||0))*(1-exp(-dt*9));S.spot.intensity=62*dk+34*S.lit*(1-dk);q('.pokDark').style.opacity=dk;
   S.confetti.forEach((o,i)=>{const u=(t-S.burst)/1.5;o.visible=u>=0&&u<1;if(!o.visible)return;o.material.map=S.pips[S.pips.kind||0];const a=i*2.4,r=(1.2+2.6*noise(i))*(1-exp(-u*3.4));o.position.set(cos(a)*r,TOP+1.1+sin(a)*r*.8-.9*u*u,2.3+.6*noise(i+9));o.scale.setScalar(.2+.28*noise(i+3));o.material.opacity=1-u**3});
   S.rain(rain>0&&t-rain<4.5?t-rain:-1,5,84);
   // Camera
   const v=$('view'),asp=(v.clientWidth||1)/(v.clientHeight||1),tall=asp<1,f=focus>=0&&t<focusEnd&&!show?S.men[focus]:null;let e,c,w,ease=4;
   if(show){const u=min(1,(t-show.at)/2.4);e=[0,3.5-.1*u,8.6-.4*u];c=[0,tall?1.5:1.2,1.2];w=tall?8.05:13;ease=7}
   else if(f){e=[f.p.x*.35,2.35,4.6];c=[f.p.x*.8,tall?1.05:1.2,f.p.z+.3];w=tall?3.6:7.2;ease=8}
   else if(phase==='sit'){e=[.25*sin(t*.3),2.7,7.8];c=[0,tall?.55:1.0,-.6];w=tall?5.5:11.5}
   else if(el.dataset.open){const low=tall&&v.clientHeight/v.clientWidth<1.75;e=[0,9.3,tall?4.1:3.8];c=[0,.1,tall?low?1.15:1.1:.72];w=tall?low?6.2:5.6:13.4;ease=6}
   else{const low=tall&&v.clientHeight/v.clientWidth<1.75;e=[0,tall?7.0:5.3,tall?6.0:6.4];c=[0,tall?low?.42:.1:.78,tall?low?.6:.72:0];w=tall?low?5.85:5.3:12.6}
   if(!tall){c[0]+=2.05;e[0]+=2.05}
   if(!eyeAt){eyeAt=vec(...e);aimAt=vec(...c);wide=w}const k=1-exp(-real*ease);eyeAt.lerp(P.set(...e),k);aimAt.lerp(P.set(...c),k);wide+=(w-wide)*k;shake*=exp(-real*8);const sh=calm()?0:shake*.13;
   cam.position.set(eyeAt.x+sh*sin(t*71),eyeAt.y+sh*cos(t*83),eyeAt.z);cam.lookAt(aimAt);const d=cam.position.distanceTo(aimAt);cam.aspect=asp;cam.fov=clamp(360/PI*Math.atan(wide/2/d/asp),20,74);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   const box=q('.pokTags');box.hidden=!!show||!!el.dataset.open;if(!box.hidden)[...box.children].forEach((b,i)=>{const m=S.men[i];if(!m?.p)return;P.set(m.p.x,i===ids.length?TOP+.02:.92,m.p.z+(i===ids.length?.9:H?.board&&i!==1?.12:.62)).project(cam);b.style.left=clamp((P.x+1)/2,tall?.115:.05,tall?.885:.95)*100+'%';b.style.top=(1-P.y)*50+'%'});
   const vs=q('.pokVs');if(!vs.hidden){vs.style.visibility=show?'hidden':'';[...vs.children].forEach((d,i)=>{const o=lay(i,2);P.set(o.x,TOP+.2,o.z+(H?.seats[i].out?0:o.s*.76)).project(cam);d.style.left=(P.x+1)*50+'%';d.style.top=(1-P.y)*50+'%';
    // Under a tall result the name of your own hand would only be half seen; the result says it too.
    if(!i){const r=phase==='result'&&tall?q('.pokResult'):null;d.style.opacity=r&&d.offsetTop+d.offsetHeight>r.offsetTop+q('.raceBar').offsetTop?0:''}})}
   const pk=q('.pokPick');if(!pk.hidden)[...pk.children].forEach((b,k)=>{const c=mine[k];if(!c)return;const p=c.t.g,at=(x,y)=>P.set(x,y,0).applyQuaternion(p.quaternion).multiplyScalar(p.scale.x).add(p.position).project(cam),a=at(-.5,.7),x0=a.x,y0=a.y,z=at(.5,-.7);b.style.left=(x0+1)*50+'%';b.style.top=(1-y0)*50+'%';b.style.width=(z.x-x0)*50+'%';b.style.height=(y0-z.y)*50+'%'});
   const pb=q('.pokPot');if(!pb.hidden){P.set(0,TOP,duel?.2:H?.board?allDrama?tall?3.3:3:-.6:.06).project(cam);pb.style.left=(P.x+1)*50+'%';pb.style.top=(1-P.y)*50+'%'}
   getWorld().project(S.scene,cam,true)
  }}
}
