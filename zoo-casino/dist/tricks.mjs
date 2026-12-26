import {gear,rank,suit,clamp} from './rules.mjs';
import {T,makeActor} from './sculpt.mjs';
import {hallRaster} from './cpu.mjs';
import {sound} from './audio.mjs';
import {at,path,grad,disc,arc,type,gleam,glow,drawBadge,drawAction,ease} from './trick-art.mjs';

const {sin,cos,min,max,PI}=Math;
const cardName=n=>rank(n)+suit(n);
const evidence=new WeakMap();
// Observe one use only. The engine owns all tool consumption, timing, RNG,
// penalties and rewards. Never copy a hidden card into a failed cut-in.
export function useTrick(g,id,skill,data={}){
 const s=g.s;
 if(g.requirement(id)){g.use(id,skill,data);return null}
 const index=data.index??0,hand=id==='swap'?g.hand.cards:null;
 const before=hand?.[index],mark=id==='pen'?g.markTarget:null,hits=s.hits;
 const ok=g.use(id,skill,data);
 if(s.hits!==hits){
  const n=s.notices.find(v=>v.type==='caught'&&v.key===id);
  if(n)evidence.set(n,{old:before,card:mark,black:data.key==='black'});
  return null
 }
 if(!ok)return {id,mode:'miss',detail:'道具を落とした'};
 const cue={id,mode:'ok'};
 switch(id){
  case 'thread':cue.detail='次の1回が無料';break;
  case 'prism':cue.detail='次の1回が有利に';break;
  case 'key':cue.detail='最高設定　'+s.hot+'回';break;
  case 'pen':cue.card=mark;cue.detail=rank(mark)+' に蛍光の印';break;
  case 'mirror':cue.card=s.bj.dealer[1];cue.detail='伏せ札は '+cardName(cue.card);break;
  case 'swap':cue.old=before;cue.card=hand[index];cue.detail=cardName(before)+'  →  '+cardName(cue.card);break;
  case 'magnet':cue.black=s.buff.magnet==='black';cue.detail=(cue.black?'黒':'赤')+'に引き寄せる';break;
  case 'remote':cue.detail='ボールを誘導中';break;
  case 'screw':cue.detail=s.tilt+' 番周辺に傾いた';break;
  case 'fake':cue.detail='次の基本の賭けが無料';break;
  case 'drink':cue.detail='ガルおじがほろ酔い';break
 }
 return cue
}
export function incident(n){
 if(n?.type!=='caught')return null;
 if(!gear[n.key])return n.smoke?{id:'smoke',mode:'smoke'}:null;
 return {id:n.key,mode:'caught',smoke:n.smoke,...evidence.get(n)}
}
const palettes={
 ok:['#031723','#007b66','#85ffdb','#ffd277'],
 caught:['#270318','#d00d28','#ff7a63','#ffe2b2'],
 miss:['#2e101e','#ad5015','#ffba55','#fff0bb'],
 smoke:['#140d39','#7349bb','#d6c8ff','#fff3ae']
};
// Separate view of the original V43 mesh. It never changes the live
// owner's pose or the gaze portrait in the game HUD.
function reaction(){
 const img=document.createElement('canvas');img.width=img.height=192;
 const raster=hallRaster(T,img.getContext('2d')),scene=new T.Scene();
 const actor=makeActor('garu',false,true),cam=new T.PerspectiveCamera(30,1,.02,8);
 scene.add(actor.root);cam.position.set(0,1.275,2.64);cam.lookAt(0,1.275,0);
 let prev=-1;
 return t=>{
  const frame=Math.round(clamp(t/.78)*18);
  if(frame!==prev){
   prev=frame;const q=ease(frame/10);
   actor.root.rotation.y=-1.16*(1-q);
   actor.head.rotation.x=.09*q+.15*sin(PI*q);
   actor.head.rotation.z=.21*(1-q)-.08*sin(frame*PI/18);
   actor.body.rotation.x=.085*q;
   raster.render(scene,cam,192,192)
  }
  return img
 }
}
function medal(c,mode,t,color){
 const k=ease((t-.24)/.24);
 at(c,0,0,(1-k)*-.7,.5+.5*k+.11*sin(k*PI),()=>{
  const gold=grad(c,-16,-29,16,27,'#f9a846','#fff2b4','#ae5c1d','#ffe98f','#ef9d42');
  disc(c,0,0,26,gold,'#321720',2);disc(c,0,0,22,palettes[mode][0],pearl,1);
  disc(c,0,0,19,null,color,.8);
  if(mode==='miss')path(c,'M-8 -8 L8 8 M-8 8 L8 -8',null,color,4.5);
  else if(mode==='smoke')path(c,'M-10 8 C-20 5 -15 -5 -9 -5 C-9 -17 9 -17 9 -5 C17 -5 20 7 10 8Z',color);
  else path(c,'M-11 0 L-3 8 L11 -9',null,color,4.5);
  gleam(c,16,-18,6+4*cos(10*t),'#ffffe1')
 })
}
const pearl='#fff4c8';
export function paintStrip(c,d,t,actor=null){
 const w=100*c.canvas.width/c.canvas.height,k=c.canvas.height/100;
 c.setTransform(k,0,0,k,0,0);
 const {id,mode}=d,[dark,lit,bright,gold]=palettes[mode],caught=mode==='caught';
 const x=w*.255,m=w*.592,rx=w*.888;
 c.lineJoin='round';c.lineCap='round';
 c.fillStyle=grad(c,0,0,w,61,dark,lit,dark,dark,lit);c.fillRect(0,0,w,100);
 const strength=ease(t/.27),bang=sin(PI*clamp((t-.27)/.49));
 // Speed lines and the two bevelled fields behind the prop and the reaction.
 c.save();c.translate(x,50);
 for(let j=0;j<38;j++){
  const a=2*PI*j/38;
  at(c,0,0,a,1,()=>{
   const r=16+16*(.5+.5*sin(7*j+t*8));
   c.fillStyle=j%3===0?'#ffefab32':'#fffcdf14';c.beginPath();c.moveTo(r,0);c.lineTo(140,-7);c.lineTo(140,5);c.fill()
  })
 }
 c.restore();glow(c,x,46,79,bright+'80');
 const bevel=w*.05;
 function stripe(a,b,y,z,col){
  c.beginPath();c.moveTo(a,y);c.lineTo(b,y);c.lineTo(b-bevel,z);c.lineTo(a-bevel,z);c.closePath();c.fillStyle=col;c.fill()
 }
 stripe(w*.441,w*.819,0,100,gold);stripe(w*.446,w*.813,0,100,grad(c,0,0,0,100,dark,mode==='ok'?'#092f31':dark,'#180c20'));
 stripe(w*.825,w*.832,0,100,bright);
 c.save();c.beginPath();c.moveTo(0,0);c.lineTo(w*.444,0);c.lineTo(w*.394,100);c.lineTo(0,100);c.clip();
 at(c,x-33*(1-strength),48+18*(1-strength),-.23*(1-strength),min(1.13,w/314),()=>drawAction(c,d,t,actor));
 for(let j=0;j<12;j++){
  const a=j*2.399+sin(3*t)*.1,r=35+(j*11)%22+t*5;
  gleam(c,x+cos(a)*r,50+sin(a)*r,1.5+3*sin(t*8+j)**2,j%2?gold:pearl)
 }
 c.restore();
 c.save();c.beginPath();c.moveTo(w*.817,0);c.lineTo(w,0);c.lineTo(w,100);c.lineTo(w*.767,100);c.closePath();c.clip();
 glow(c,rx,53,63,bright+'ac');
 if(caught&&actor){
  const size=(83+strength*18+13*bang)*min(1,w/330);
  c.drawImage(actor,rx-size/2+bang*2*sin(53*t),55-size*.5,size,size);
  at(c,w-11,20,.21,1,()=>{c.shadowColor='#5d001b';c.shadowBlur=4;type(c,'!',0,2,28,pearl,18,'serif')});
  if(bang>0)gleam(c,rx-12,49,14*bang,'white')
 }else at(c,rx,50,0,min(1.1,w/338),()=>medal(c,mode,t,bright));
 c.restore();
 const textWidth=w*.325;
 const label=mode==='caught'?'発覚！':mode==='miss'?'失敗':mode==='smoke'?'自動発動':'成功！';
 const detail=caught?'ガルおじに見つかった':mode==='smoke'?'煙にまぎれた':d.detail;
 type(c,gear[id][0],m+4,20,14.4,pearl,w*.305);
 const impact=ease((t-.12)/.26);
 at(c,m,49,-.047,.78+.22*impact+.14*sin(PI*impact),()=>{
  c.shadowColor='#1c001a';c.shadowBlur=4;
  const size=mode==='smoke'?23:28;
  type(c,label,0,2,size,lit,textWidth);
  type(c,label,0,0,size,grad(c,0,-13,0,14,'#ffffff',pearl,bright),textWidth)
 });
 type(c,detail,m-2,80,12.6,mode==='caught'?'#ffd7cd':bright,w*.314);
 for(const y of [1,98]){
  c.fillStyle=grad(c,0,0,w,0,'#aa5924',pearl,gold,'#98562c',gold,pearl);c.fillRect(0,y,w,1.7)
 }
 if(bang>0)gleam(c,w*.42,45,bang*10,pearl)
}
function badge(id){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=108;
 canvas.setAttribute('aria-hidden','true');canvas.className='gearBadge';
 const c=canvas.getContext('2d');c.translate(54,54);c.scale(1.22,1.22);drawBadge(c,id);
 return canvas
}
export function decorate(panel,id){
 if(panel==='tools'){
  for(const row of document.querySelectorAll('#overlay button[data-a^="tool:"]')){
   row.prepend(badge(row.dataset.a.slice(5)));row.classList.add('withProp')
  }
 }else if(panel==='tool'){
  const token=document.getElementById('token');
  if(token){token.replaceChildren(badge(id))}
 }
}

export function cutIns(){
 const el=id=>document.getElementById(id),view=el('trickStrip'),movie=el('show');
 let cue,canvas,start,last,garu,reduced,held,still,impact;
 const stop=()=>{
  cue=null;view.hidden=true;
  movie.classList.remove('withTrick');el('play').classList.remove('withTrick')
 };
 function startCue(data,target=view){
  stop();if(!data||!target)return;
  cue=data;canvas=target;canvas.hidden=false;start=performance.now();last=-1;held=target!==view;still=impact=false;
  reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(held){
   target.removeAttribute('aria-hidden');target.setAttribute('role','img');
   target.setAttribute('aria-label',gear[data.id][0]+(data.mode==='caught'?'　発覚':'')+(data.smoke||data.mode==='smoke'?'　煙幕玉が自動発動':''))
  }else{
   el('play').classList.add('withTrick');
   el('toast').hidden=true;
   view.setAttribute('aria-label',gear[data.id][0]+'　'+(data.mode==='ok'?'成功　':'失敗　')+data.detail)
  }
  sound('prop-'+data.id);
  tick(start)
 }
 function tick(now){
  if(!cue||still)return;
  const time=max(0,(now-start)/1000),onFilm=!held&&!movie.hidden;
  if(!held&&(time>=(onFilm?(reduced?.77:1.14):1.62)||onFilm&&movie.dataset.game==='sl'||onFilm&&!el('remoteFilm').hidden)){
   stop();return
  }
  if(!canvas.isConnected){stop();return}
  if(!held){
   movie.classList.toggle('withTrick',onFilm);
   view.classList.toggle('inFilm',onFilm);
   view.classList.toggle('atTable',el('play').classList.contains('seated'))
  }
  const next=cue.smoke&&time>=.94;
  const d=next?{id:'smoke',mode:'smoke'}:cue,t=next?time-.94:time;
  if(next&&!impact){impact=true;sound('prop-smoke')}
  if(t-last<.032&&t>=last)return;
  last=t;
  const width=canvas.clientWidth,height=canvas.clientHeight;if(!width||!height)return;
  const r=min(devicePixelRatio||1,2.5,1280/width);
  const W=Math.round(width*r),H=Math.round(height*r);
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H}
  const second=reduced?.73:min(t,1.06);
  const portrait=d.mode==='caught'?(garu??=reaction())(second):null;
  paintStrip(canvas.getContext('2d'),d,second,portrait);
  const fade=1-ease((time-(onFilm?.99:1.4))/(onFilm?.15:.22));
  canvas.style.opacity=held||reduced?'1':String(fade);
  if(held&&(next||!cue.smoke)&&(reduced||t>=1.06))still=true
 }
 window.addEventListener('resize',()=>{still=false;last=-1});
 return {play:startCue,tick,stop,get visible(){return !!cue&&!held}}
}
