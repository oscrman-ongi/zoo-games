// The race as one continuous 3D shot, run behind the casino after dark. The
// sport itself lives in race-rules.mjs; here it gets a track, a camera and a
// commentator.
import {T,vec} from './sculpt.mjs';
import {smooth,bump,noise} from './sets.mjs';
import {LEN,SPREAD,laneX,scale,buildTrack} from './race-track.mjs';
import {clamp,fmt,signed,clock} from './rules.mjs';
import {RACE,runners,runnerInfo,courses,boasts,makeCard,makeRace,stepRace,cheer,jeer,pelt,oddsOf,won} from './race-rules.mjs';
import {$,chars} from './ui.mjs';
import {sound,raceBeat,duck} from './audio.mjs';
import {marquee,flare} from './glitz.mjs';
import {crown} from './bubble.mjs';
const {sin,cos,abs,max,min,exp,floor,PI}=Math;
const tint={ondas:'#d58f4f',arrow:'#59d9ae',garu:'#ff9a2e',kumo:'#7fc4ff',nu:'#e6b98a'},METRES=1200;
const titles=['ガルおじ記念','もくもくカップ','借金返済ステークス','近道厳禁杯','プリン特別','なめんな建設賞','論理破綻記念','灰皿ダービー'];
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const call={
 punch:e=>['suzuki','オンダス選手、'+chars[e.target]+'選手に殴りかかった！ レース中です！'],
 trip:()=>['arrow','うわあああ！ なんやなんや！？'],
 ashtray:e=>['garu',e.hit?'どけぇ！ '+chars[e.target]+'！ これでも食らえ！😡':'チッ、外したか！ 昭和なら当たってた！'],
 cheat:e=>e.caught?null:['nu','へへっ、近道や。誰も見てへん、見てへん'],
 foul:()=>['ina','論理破綻です！ 近道はコースではありません！ 失格！'],
 banana:e=>['suzuki',chars[e.id]+'選手、バナナの皮で転倒！ 誰ですか、食べたのは！'],
 chips:e=>['suzuki','空からチップが！ 先頭の'+chars[e.id]+'選手、拾っています！'],
 lecture:()=>['ina','物を投げた人！ いまから説明します！ 長いですよ！'],
 pour:()=>['suzuki','なんと、スタンドから投げ込まれた物で雲おじが激怒！ 雨です！'],
 spill:()=>['nu','あかん、隠しとった物が全部落ちてもうた！'],
 gust:()=>['kumo','もくもくーっ！ 風に乗るよー！']
};
const rages={storm:'ゴロゴロ……もう、怒ったよ！😡',hit:{kumo:'いま、ぶったね……！？ 😡',garu:'てめえ、誰に手ぇ出してんだ！😡'},passed:'俺を抜くんじゃねえ！！😡',pelted:'誰だァ！ 今投げたのは！！😡'};
const enter={ondas:'借金も敵も、殴って返す',arrow:'ビビったら負けや！',garu:'昭和の足腰、見せてやる',kumo:'もくもく、いくよ〜',nu:'近道は、任しとき'};
const cheers={best:'今だ！ 応援が届いた！',good:'応援が届いた！ ぐんと伸びる！',early:'早すぎた！ 張り切りすぎてバテそうだ'};
const jeers={slow:n=>n+'、ヤジに気を取られて失速！',trip:n=>n+'、びっくりして転んだ！',ignored:n=>n+'には、まったく効いていない',backfire:n=>'逆効果！ '+n+'が怒って加速した！'};
export function raceTrack(getWorld,bank){
 const el=document.createElement('section');el.id='race';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','動物レース');
 el.innerHTML='<div class="raceTop"><div class="raceFund"><img src="art/chip100.png" alt=""><b></b><span></span></div><em></em><button data-r="leave">フロアへ</button></div><div class="raceMap" hidden></div><div class="raceTags"></div><div class="racePhoto" hidden><i></i><b>写真判定</b></div><div class="raceRush"></div><div class="raceCut" hidden></div><i class="raceFlash"></i><div class="raceSay" hidden></div><b class="raceBig" hidden></b><div class="raceBar"></div>';
 $('game').insertBefore(el,$('toast'));
 const q=s=>el.querySelector(s),cam=new T.PerspectiveCamera(50,1,.1,80);
 let S=null,home=null,phase='',card=null,R=null,picks=[],seen=null,kind='win',stake=100,clockT=0,last=0,pile=0,sayEnd=0,phaseAt=0,shown={},from={},shot=null,eye=null,aimAt=null,wide=5.8,shake=0,thrown=null,peelAt=null,coins=-9,judge=-9,focus=null,focusEnd=0,outcome=null,done=null,bigEnd=0,wave=0,gallop=0,laneOf={},lastRace=[],title='',races=0,saidAt=0,saidLast='',yaw=0,photo=null,goalAt=0,run=0,roarAt=0,gustAt=-9,goneAt={},duel='',judging=true,lobbed=null,aiming=false,said={},toAir=vec(),introduced=false,intro=[],introAt=0,step=-1,cutEnd=0,cutAt=-9,ahead='',held=0,tilt=0,zoom=0,rush=-1,ranks='',hero=false,hotNow=0;const faces={},crest={...crown,garu:crown.garu-.06,kumo:crown.kumo-.1};
 el.addEventListener('click',e=>{e.stopPropagation();const b=e.target.closest('[data-r]');if(phase==='intro'&&clockT-phaseAt>.3){ready();return}if(!b&&phase==='card'&&!e.target.closest('.raceTop,.raceBar>div')){const id=touched(e.clientX,e.clientY);if(id)act('see',id);return}if(!b||b.disabled)return;act(...b.dataset.r.split(':'))});
 // Whoever stands under the finger, head to foot, with a little room around for a thumb.
 function touched(x,y){
  const box=$('view').getBoundingClientRect(),px=(m,h)=>{toAir.copy(m.root.position);toAir.y=max(0,toAir.y)+h;toAir.project(cam);return [box.left+(toAir.x+1)/2*box.width,box.top+(1-toAir.y)/2*box.height]};let best=null,near=1;
  for(const id of runners){const m=man(id),[cx,head]=px(m,m.top),[,foot]=px(m,0),tall=foot-head,far=abs(x-cx)/max(30,tall*.42);if(y>head-46&&y<foot+22&&far<near){near=far;best=id}}
  return best
 }
 function talk(name,text,ms=2600){const c=q('.raceSay');c.hidden=false;c.innerHTML='<b style="--tone:'+(tint[name]??'#ffe27a')+'">'+chars[name]+'</b>'+text;c.classList.remove('in');void c.offsetWidth;c.classList.add('in');sayEnd=performance.now()+ms}
 function big(text,ms=1100,cls=''){const b=q('.raceBig');b.className='raceBig '+cls;b.textContent=text;b.hidden=false;void b.offsetWidth;b.classList.add('in');bigEnd=performance.now()+ms}
 // A slanted band with a face on it, thrown across the empty turf.
 function cut(id,text,ms=1250,cls=''){
  if(goalAt&&cls!=='win')return;
  const c=q('.raceCut');c.className='raceCut '+cls;c.style.setProperty('--tone',tint[id]);c.innerHTML='<i></i>'+(faces[id]?'<img src="'+faces[id]+'" alt="">':'')+'<span><b>'+chars[id]+'</b><em>'+text+'</em></span>';c.hidden=false;void c.offsetWidth;c.classList.add('in');cutEnd=performance.now()+ms;cutAt=clockT
 }
 function flash(cls=''){if(calm())return;const f=q('.raceFlash');f.className='raceFlash';void f.offsetWidth;f.className='raceFlash in '+cls}
 // Each runner sits for a portrait once; the bands and the lists use it after.
 function portrait(id){
  const m=man(id),view=$('view'),hidden=[];if(!m||!view.width)return;const {scene}=S,sky=scene.background,p=m.root.position;
  for(const o of scene.children)if(o!==m.root&&!o.isLight&&o.visible){hidden.push(o);o.visible=false}
  const eyes=p.y+m.top*.66,lens=new T.PerspectiveCamera(24,(view.clientWidth||1)/(view.clientHeight||1),.1,40);lens.position.set(p.x-.55,eyes+.1,p.z+4.6);if(lens.aspect<1)lens.fov=360/PI*Math.atan(Math.tan(12*PI/180)/lens.aspect);lens.lookAt(p.x,eyes,p.z);lens.updateProjectionMatrix();lens.updateMatrixWorld();
  scene.background=new T.Color(tint[id]).multiplyScalar(.55);
  try{getWorld().project(scene,lens,true);const c=document.createElement('canvas'),s=min(view.width,view.height);c.width=c.height=160;c.getContext('2d').drawImage(view,(view.width-s)/2,(view.height-s)/2,s,s,0,0,160,160);faces[id]=c.toDataURL('image/jpeg',.86);el.style.setProperty('--face-'+id,'url('+faces[id]+')')}
  catch(error){faces[id]='';console.warn('portrait',error)}
  scene.background=sky;for(const o of hidden)o.visible=true
 }
 // The front never slides back, even when the one leading is sent off.
 const front=()=>run=max(run,...R.runners.filter(r=>!r.out).map(r=>shown[r.id]||0)),zOf=p=>{const L=min(1,front());return L*LEN+(p-L)*SPREAD};
 const pick=v=>v[floor(noise(clockT*7.3)*v.length)%v.length];
 // Whoever is where decides what there is to say; a line is used once a race.
 function commentary(sorted,lead){
  const t=clockT,left=lead>.86;if(t-saidAt<(left?1.7:2.5)||performance.now()<sayEnd-(left?1100:700))return;
  const run=sorted.filter(r=>!r.out),[a,b,c]=run,z=run.at(-1),N=r=>chars[r.id],gap=(a.p-b.p),mine=picks.map(p=>run.find(r=>r.id===p)).find(Boolean),lines=[];
  if(lead<.3)lines.push('まず飛び出したのは'+N(a)+'！ '+N(b)+'が続きます！',N(z)+'は後方からの競馬、いえ、動物レースです！','先頭は'+N(a)+'！ いい脚です！');
  else if(lead<.76){lines.push(gap<.03?N(a)+'と'+N(b)+'、並んだまま譲らない！':N(a)+'が単独先頭！ '+N(b)+'が追う！',N(z)+'は最後方！ ここから届くのか！','3番手は'+N(c)+'！ 内を突いてくる！');if(mine&&mine.rank>2)lines.push('おっと'+N(mine)+'、'+mine.rank+'番手！ 応援が欲しいところです！');if(mine===a)lines.push('お客様の'+N(mine)+'、先頭です！ このまま行けるか！')}
  else if(lead<.93)lines.push(N(a)+'先頭！ '+N(b)+'が来た、'+N(b)+'が来た！','外から'+N(c)+'！ すごい脚だ！',gap>.04?N(a)+'が突き放す！ 強い、強い！':N(b)+'が並びかける！ これは分からない！');
  else lines.push(gap<.03?N(a)+'か！ '+N(b)+'か！ '+N(a)+'か！ '+N(b)+'か！！':N(a)+'！ '+N(a)+'だ！ '+N(a)+'が抜けた！！');
  const free=lines.filter(l=>!said[l]);if(!free.length)return;const l=pick(free);said[l]=1;saidAt=t;talk('suzuki',l,2300)
 }
 const top=()=>{q('.raceFund b').textContent=fmt(bank.chips());q('.raceFund span').textContent=clock(bank.time());q('.raceTop em').innerHTML='<b>'+courses[card.course][0]+'</b>'+courses[card.course][1];q('[data-r=leave]').hidden=phase!=='card'};
 const small=o=>(o<10?o.toFixed(1):o)+'倍';
 function paddock(){
  const id=seen,n=kind==='pair'?2:1,ready=picks.length===n,odds=ready?oddsOf(card,picks):0,max=bank.chips();
  q('.raceBar').innerHTML='<div class="racePick">'+
   (id?'<p class="raceTalk" style="--tone:'+tint[id]+'"><b>'+chars[id]+'</b><i>'+runnerInfo[id][0]+'</i>「'+boasts[id][card.form[id]]+'」<small>'+runnerInfo[id][1]+'</small></p>':'<p class="raceTalk"><b>'+title+'</b>走者をタップすると、今日の様子が見られます。賭けるのは下のボタンで。<small>しぐさは正直です。セリフは、人によります。</small></p>')+
   '<div class="raceKinds" role="group" aria-label="賭け方"><button data-r="kind:win" aria-pressed="'+(kind==='win')+'">単勝<small>1着を当てる</small></button><button data-r="kind:pair" aria-pressed="'+(kind==='pair')+'">連勝<small>1着と2着、順番は自由</small></button></div>'+
   '<div class="raceCards">'+runners.map((r,i)=>'<button data-r="pick:'+r+'" class="'+(picks.includes(r)?'on':r===seen?'seen':'')+'" style="--tone:'+tint[r]+'"><i>'+(i+1)+'</i><span>'+chars[r]+'</span><b>'+(kind==='win'?small(card.win[r]):picks.length&&!picks.includes(r)&&picks.length<2?small(oddsOf(card,[picks[0],r])):picks.includes(r)?'◎':'―')+'</b></button>').join('')+'</div>'+
   '<div class="raceStake">'+RACE.stakes.map(v=>'<button data-r="stake:'+v+'" aria-pressed="'+(v===stake)+'" '+(v>max?'disabled':'')+'>'+v+'</button>').join('')+'<button class="go" data-r="start" '+(ready&&stake<=max?'':'disabled')+'>'+(ready?'<b>出走！</b><small>'+small(odds)+'　当たれば '+fmt(floor(stake*odds))+'</small>':'<b>'+(kind==='pair'?'2人選ぶ':'1人選ぶ')+'</b>')+'</button></div></div>'
 }
 function shoutBar(){
  if(goalAt){q('.raceBar').innerHTML='';return}
  const toss=R.thrown?'':aiming?'<div class="tossTo">'+[...runners,'ina'].map((id,i)=>{const r=R.runners.find(r=>r.id===id);return '<button data-r="pelt:'+id+'" style="--tone:'+(tint[id]||'#ffd34d')+'"'+(r&&(r.out||r.done)?' disabled':'')+'>'+chars[id]+'</button>'}).join('')+'</div>':'<button data-r="aim" class="toss"><b>物を投げる</b><small>相手しだいで何か起きる。10チップ</small></button>';
  q('.raceBar').innerHTML=R.used&&R.thrown?'':'<div class="raceShout">'+(R.used?'':'<button data-r="cheer" class="cheer"><b>応援する</b><small>'+picks.map(p=>chars[p]).join('と')+'を加速<br>早いとバテる</small></button><button data-r="jeer" class="jeer"><b>ヤジを飛ばす</b><small>先頭を妨害<br>見つかると罰金</small></button>')+toss+'</div>'
 }
 function result(){
  const {net,hit,fine,finished}=outcome;q('.raceBar').innerHTML='<div class="raceResult"><h2 class="'+(net>0?'good':'')+'">'+(hit?'的中！':'はずれ')+'<b>'+signed(net)+'</b></h2>'+(fine?'<p class="fine">罰金 '+fmt(fine)+' を引かれました</p>':'')+
   '<ol>'+R.order.map((id,i)=>{const r=R.runners.find(r=>r.id===id);return '<li class="'+(picks.includes(id)?'mine':'')+'" style="--tone:'+tint[id]+'">'+(faces[id]?'<img src="'+faces[id]+'" alt="">':'')+'<b>'+(r.out?'失格':i+1+'着')+'</b>'+chars[id]+'<small>'+runnerInfo[id][0]+'</small></li>'}).join('')+'</ol><div class="pair">'+
   (finished?'<button data-r="leave" class="go"><b>フロアに戻る</b></button>':'<button data-r="leave">フロアへ</button><button data-r="again" class="go"><b>次のレース</b></button>')+'</div></div>'
 }
 function set(next){phase=next;phaseAt=clockT;el.dataset.phase=next;q('.raceMap').hidden=next!=='run';top()}
 function release(){if(!S)return;S.show.dispose();S.scene.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine){o.geometry.dispose();for(const m of [o.material].flat())if(m.map?.isCanvasTexture)m.map.dispose()}if(o.isInstancedMesh)o.dispose();o.shadow?.dispose?.()});S=null}
 function fresh(){
  release();card=makeCard(Math.random,bank.weather());judging=bank.judge();lobbed=null;aiming=false;races++;title=titles[floor(Math.random()*titles.length)];photo=null;goalAt=run=roarAt=0;gustAt=-9;goneAt={};duel='';said={};delete el.dataset.photo;q('.racePhoto').hidden=true;q('.raceTags').innerHTML='';delete q('.raceTags').dataset.k;S=buildTrack(getWorld,card.course,tint);S.show.say('★ '+title+' ★');q('.raceMap').innerHTML='';ahead='';held=0;hero=false;ranks='';raceBeat(-1);duck(false);q('.raceCut').hidden=true;R=null;picks=[];seen=null;outcome=null;thrown=peelAt=focus=null;coins=judge=-9;eye=null;shown=Object.fromEntries(runners.map(r=>[r,0]));if(stake>bank.chips())stake=RACE.stakes.filter(v=>v<=bank.chips()).at(-1)??50;
  q('.raceSay').hidden=q('.raceBig').hidden=true;set('card');paddock();sound('hush');talk('suzuki',lastRace.length?'続いては、第'+races+'レース「'+title+'」！ コースは'+courses[card.course][0]+'です':'ようこそ、動物レースへ！ 実況は鈴木です。第1レースは「'+title+'」！',3800)
 }
 function act(op,v){
  if(op==='leave'){if(phase==='card'||phase==='result')close();return}
  if(phase==='card'){
   if(op==='kind'){kind=v;picks=picks.slice(-1);sound('tap')}
   if(op==='pick'){if(kind==='win')picks=[v];else picks=picks.includes(v)?picks.filter(p=>p!==v):[...picks,v].slice(-2);seen=v;sound('lift');if(card.form[v]===3)sound('ting')}
   // A look costs nothing and leaves the bet alone.
   if(op==='see'){seen=v;sound('lift');if(card.form[v]===3)sound('ting')}
   if(op==='stake'){stake=+v;sound('chip')}
   if(op==='start'){
    if(!bank.bet(stake))return;R=makeRace(Math.random,card.course,card.form);R.picks=[...picks];R.judgeOff=!judging;pile=0;intro=introduced?[...picks]:[...runners];introduced=true;step=-1;set('intro');duck(true);q('.raceSay').hidden=true;q('.raceBar').innerHTML='<p class="raceSkip">タップでとばす</p>';sound('gl-rise');return
   }
   paddock();return
  }
  if(phase==='run'&&(op==='cheer'||op==='jeer')&&!R.used){(op==='cheer'?cheer:jeer)(R);read();if(!goalAt)shoutBar();return}
  if(phase==='run'&&op==='aim'&&!R.thrown){aiming=!aiming;sound('tap');shoutBar();return}
  if(phase==='run'&&op==='pelt'&&!R.thrown&&!goalAt){if(!bank.toss())return;aiming=false;if(pelt(R,v)){lobbed={to:v,at:clockT,x:cam.position.x+1.2,y:cam.position.y-1,z:cam.position.z};sound('throw')}top();read();shoutBar();return}
  if(phase==='result'&&op==='again')fresh()
 }
 // Aim and width that hold every point given, seen from e; the leader's side gets the room.
 const seenBy=new T.PerspectiveCamera(50,1,.1,80),spot=vec();
 function frameAll(e,points,least,most,wideView,high=1.1){
  const zs=points.map(p=>p[2]),xs=points.map(p=>p[0]),c=[(min(...xs)+max(...xs))/2,high,(min(...zs)+max(...zs))/2];seenBy.position.set(...e);let w=least;
  for(let n=0;n<3;n++){seenBy.lookAt(...c);seenBy.updateMatrixWorld();let l=9,r=-9,tall=0;for(const p of points){spot.set(...p).applyMatrix4(seenBy.matrixWorldInverse);const u=spot.x/-spot.z;l=min(l,u);r=max(r,u);tall=max(tall,abs(spot.y/-spot.z))}
   const d=Math.hypot(e[0]-c[0],e[1]-c[1],e[2]-c[2]),m=(l+r)/2;w=clamp(max((r-l)*1.24,tall*2*wideView*1.5)*d,least,most);const z=seenBy.matrixWorld.elements;c[0]+=z[0]*m*d;c[2]+=z[2]*m*d}
  return [c,w]
 }
 // The call to the gate, once everyone has been shown off.
 function ready(){S.show.say('★ '+title+' ★');q('.raceCut').hidden=true;pile=0;set('count');q('.raceBar').innerHTML='';talk('suzuki',title+'、各走者、ゲートに入りました！',2300);big(title,1700,'title');sound('derby')}
 const man=id=>S.men[id],at=id=>{if(!R)return 0;const r=R.runners.find(r=>r.id===id);return r.out&&r.spot!=null?r.spot:zOf(shown[id])};
 function look(id,sec){focus=id;focusEnd=clockT+sec}
 function read(){
  for(const e of R.events.splice(0)){
   const c=call[e.type]?.(e);if(c&&!goalAt)talk(...c);
   switch(e.type){
    case 'punch':sound('punch');shake=1;zoom=1;flash();S.show.burst(clockT,laneOf[e.target],1.3,at(e.target),0xffffff,1.1);cut('ondas','まさかの場外乱闘！');look('ondas',1.2);from[e.target]={at:clockT,kind:'hit'};from.ondas={at:clockT,kind:'swing',to:e.target};break;
    case 'trip':sound('slam');look('arrow',1.2);from.arrow={at:clockT,kind:'fall',len:1.7};break;
    case 'banana':sound('throw');look(e.id,1.3);from[e.id]={at:clockT,kind:'fall',len:1.5};peelAt=[laneOf[e.id],at(e.id)+.35,clockT];break;
    case 'rage':sound('roar');shake=.6;zoom=1;S.show.salvo(clockT,.9,.7,.03);S.show.burst(clockT,laneOf[e.id],1.6,at(e.id),0xff4a2a,1.2);cut(e.id,'大激怒！！ 猛加速！');look(e.id,1.3);if(!goalAt){const x=rages[e.why];talk(e.id,typeof x==='string'?x:x[e.id])}break;
    case 'ashtray':sound('throw');thrown={from:'garu',to:e.target,at:clockT,hit:e.hit};if(e.hit)from[e.target]={at:clockT+.45,kind:'hit'};break;
    case 'cheat':sound('sleeve');if(!e.caught){cut('nu','こっそり近道！');look('nu',1.1);from.nu={at:clockT,kind:'jump'}}break;
    case 'foul':R.runners.find(r=>r.id==='nu').spot=zOf(shown.nu);sound('caught');judge=clockT;from.nu={at:clockT+.2,kind:'fall',len:99};big('失格！',1300,'bad');break;
    case 'chips':sound('sl-win');coins=clockT;break;
    case 'gust':sound('sweep');cut('kumo','追い風に乗った！');gustAt=clockT;look('kumo',1);break;
    case 'lecture':sound('caught');judge=clockT;break;
    case 'pour':S.pour();sound('steam');break;
    case 'spill':sound('sl-win');coins=clockT;look('nu',1.2);from.nu={at:clockT,kind:'fall',len:1.4};break;
    case 'pelt':if(e.seen)setTimeout(()=>{if(phase==='run'){judge=clockT;sound('caught');talk('ina','論理破綻です！ 競技場は、物を投げる場所ではありません！ 罰金！')}},900);break;
    case 'cheer':sound(e.timing==='early'?'fret':'sl-reach');wave=clockT;zoom=1;if(e.timing!=='early'){S.show.salvo(clockT,1,.9,.03);S.show.burst(clockT,laneOf[e.id],1.3,at(e.id),tint[e.id],1.3);cut(e.id,e.timing==='best'?'声援で、覚醒！！':'声援を受けて加速！')}big(e.timing==='best'?'いけーっ！':'がんばれーっ！',1200,e.timing==='early'?'bad':'good');talk('suzuki',cheers[e.timing]);look(e.id,1.3);from[e.id]={at:clockT,kind:'boost'};break;
    case 'jeer':sound('react');big('ヘタクソーッ！',1100,'bad');look(e.id,1.4);if(e.effect==='trip')from[e.id]={at:clockT,kind:'fall',len:1.9};if(e.effect==='backfire')from[e.id]=null;
     if(e.seen){judge=clockT+.5;setTimeout(()=>{if(phase==='run'){sound('caught');talk('ina','論理破綻です！ 声援とは、応援のことです！ 罰金！')}},700)}talk('suzuki',jeers[e.effect](chars[e.id]));break;
    case 'goal':sound(e.place===1?'race-goal':'ting');if(e.place===1){flash('gold');zoom=1;raceBeat(-1);S.show.salvo(clockT,2.6,1.15,.04);for(const x of [-1,1])S.show.burst(clockT,x*2.6,1.4,LEN,x<0?0xffe14d:0xff5a9a,1.8);S.show.burst(clockT,laneOf[e.id],1.5,LEN,0xffffff,1.4);wave=goalAt=clockT;q('.raceBar').innerHTML='';q('.raceCut').hidden=true;shake=1;big('ゴーール！！',1300,'good huge');const next=R.runners.filter(r=>!r.out&&r.id!==e.id&&!r.done).sort((a,b)=>b.p-a.p)[0],tie=R.order.length>1||next&&(1-next.p)*RACE.seconds<.34;
     S.show.say(tie?'写真判定！？':'1着 '+chars[e.id]+'！！',tie?'#ffffff':tint[e.id]);if(tie){photo={at:clockT+.95,t:clockT,z:Object.fromEntries(R.runners.map(r=>[r.id,r.out?at(r.id):LEN+(min(1,r.p)-1)*SPREAD]))};talk('suzuki','並んでゴールイン！ これは……写真判定です！',2600)}else talk('suzuki',chars[e.id]+'、1着でゴールイン！！',2400)}
   }
  }
 }
 function finish(){
  const hit=won(R,picks),gross=hit?floor(stake*oddsOf(card,picks)):0;outcome={...bank.settle(gross,Math.ceil(stake*R.fine)),hit};lastRace=[...R.order];
  set('result');duck(false);raceBeat(-1);q('.raceCut').hidden=q('.raceSay').hidden=true;S.show.salvo(clockT,hit?5:1.2,hit?1.1:.7,.03);S.show.podium(true);const w=R.order[0],mine=picks[0];sound(hit?'sl-jackpot':'sigh');if(hit){sound('coins-big');flash('gold')}result();
  const cry={ondas:'見たか。俺が一番だ！ ……あと、殴って悪かったな',arrow:'よっしゃー！ ワイの矢印が、ゴール指しとったやろ！',garu:'ガハハハ！ これが昭和の足腰だ！',kumo:'もくもく〜。いちばんだよ〜',nu:'まいど。ズル？ してへんしてへん'};
  talk(hit&&noise(clockT)>.5?'pero':w,hit&&noise(clockT)>.5?'おお、お見事。今夜は、いいプリンが買えますねえ':cry[w],5200)
 }
 function close(){
  if(!S)return;marquee();raceBeat(-1);duck(false);const f=done;release();home[0].insertBefore($('view'),home[1]);el.hidden=true;$('play').inert=$('overlay').inert=false;phase='';done=null;f?.()
 }
 // One pose for each runner, whatever the race is doing to them.
 function pose(id,i,t,dt,side){
  const m=man(id),r=R?.runners[i],sel=picks.includes(id),still=calm();let x=laneX(i),z=1.3,o={},sign='',heat=0,lift=0;
  const flown=id==='kumo'?.75:0;laneOf[id]=x;
  if(!r||phase==='count'||phase==='intro'){
   const f=card.form[id],me=seen===id;o.dy=flown+(id==='kumo'?.1*sin(t*2):0);
   if(phase==='count')o={...o,lean:.3,look:-.25,roll:.02*sin(t*23)};
   else if(f===0){o={...o,lean:.24+.04*sin(t*1.2),look:.3,roll:.03*sin(t*.8)};sign='sweat'}
   else if(f===2)o={...o,roll:.2*sin(t*2.6),twist:.25*sin(t*2.6),hop:.03*abs(sin(t*2.6))};
   else if(f===3){o={...o,hop:.3*abs(sin(t*6)),look:-.1,roll:.07*sin(t*6)};sign='note'}
   else o={...o,turn:.25*sin(t*.7+i)};
   if(phase==='intro'){const on=intro[step]===id,u=t-introAt;o=on?{dy:o.dy,hop:.34*bump(u,.02,.3)+.12*abs(sin(u*9))*(u>.3),twist:.5*(1-smooth(u,0,.24)),lean:.1,look:-.14,roll:.07*sin(u*9)}:o;sign=''}if(still)o.hop=0;z=phase==='card'?1.3+(me?.55:0):phase==='intro'?(intro[step]===id?2.1:.2):-.3;shown[id]=shown[id]||0
  }else{
   shown[id]+=(r.p-shown[id])*min(1,dt*(id==='nu'?5:14));if(r.done)goneAt[id]??=clockT;const after=r.done?min(11,(clockT-goneAt[id])*4.4):0;z=at(id)+after-.3*(1-smooth(t,phaseAt,phaseAt+.7));
   const w=after>=11?0:clamp(r.v,0,1.7),f=from[id],u=f?clockT-f.at:9,over=phase==='result';
   o={dy:flown,walk:id==='kumo'||w<.2?0:9+7*w,lean:.1+.13*w,look:-.08,hop:id==='kumo'?0:.1*w*abs(sin(t*(9+7*w)/2+i)),roll:.05*sin(t*8+i)*w};if(id==='kumo')o.dy+=.12*sin(t*5),o.roll=.12*sin(t*3.1);
   if(r.rage>0){heat=min(1,r.rage*1.5);o.roll+=.05*sin(t*41);o.lean+=.12;sign='bang'}
   if(r.fx.some(e=>e.name==='greed')){o.lean=.75;o.look=.2}
   if(r.fx.some(e=>e.name==='tired'))sign='sweat';
   if(f&&u>=0){
    if(f.kind==='fall'&&u<f.len){const k=smooth(u,0,.22)*(f.len>9?1:1-smooth(u,f.len-.4,f.len));o={dy:flown*(1-k)+.18*k,fall:id==='kumo'?.6*k:1.35*k,roll:.06*sin(t*20)*k,lean:0};sign='dizzy'}
    else if(f.kind==='hit'&&u<1.3){const k=bump(u,0,1.3);o={dy:flown,lean:-.5*k,yaw:1.4*k,hop:.35*bump(u,0,.4),roll:.3*k};sign='dizzy'}
    else if(f.kind==='swing'&&u<.9){const k=bump(u,0,.7),d=Math.sign(laneX(runners.indexOf(f.to))-x)||1;o.yaw=d*1.2*k;o.dx=d*.42*k;o.lean=.5*k}
    else if(f.kind==='jump'&&u<1.1){o.hop=1.35*bump(u,0,1.1);o.lean=.5;o.roll=.4*sin(u*9)}
    else if(f.kind==='boost'&&u<2.6){sign='burst';o.lean+=.12}
   }
   if(over){sign='';heat=0;const place=R.order.indexOf(id);const block=!r.out&&S.show.steps[place];x=block?-1.9:.1;z=LEN+(block?block[0]:[0,-2.6,2.6,-2.9,2.9][place]);lift=block?block[1]:0;if(r.out)o={dy:flown,lean:.35,look:.35};else if(place===0)o={dy:flown,hop:.34*abs(sin(t*6)),look:-.15,roll:.1*sin(t*6)};else if(place>2){o={dy:flown,lean:.3,look:.3};sign='sweat'}else o={dy:flown,roll:.05*sin(t*2)}}
   else if(after>=11)o={dy:flown,hop:R.order[0]===id?.25*abs(sin(t*6)):0,lean:.1}
  }
  if(photo?.on){z=photo.z[id];x=laneX(i);sign=''}
  o.dy=(o.dy||0)+lift;
  // Seen from the stands they run left to right, half turned to the lens.
  o.yaw=(o.yaw||0)+(phase==='result'?-1.35:phase==='card'?0:side);o.dx=(o.dx||0)+x-laneX(i);
  m.set(t,{...o,dz:(o.dz||0)+z});const trot=o.walk&&!r.done&&!still?1:0;m.dust.forEach((p,k)=>{const u=(t*2.6+k/5+i*.13)%1;p.visible=!!trot&&!photo?.on;if(!p.visible)return;p.position.set(x+.2*sin(k*9+i),.1+.42*u,z-.35-2.1*u);p.scale.setScalar(.3+1.15*u);p.material.opacity=.7*(1-u)*min(1,r.v)});m.top=(id==='kumo'?1.95:1.75)*(scale[id]>1?1:.95);m.shade.position.set(x,.03+lift*1.06,z);m.shade.scale.setScalar(1-.35*min(1,(o.hop||0)));m.halo.visible=sel;m.halo.position.set(x,.05+lift*1.06,z);m.halo.scale.setScalar(1+.06*sin(t*5));
  {const boost=r?.fx?.some(e=>e.name==='cheer'||e.name==='boost')||from[id]?.kind==='boost'&&t-from[id].at<3,on=trot||id==='kumo'&&phase==='run'&&!r?.done;S.show.tail(i,x,(o.dy||0)*.8,z,on&&!photo?.on&&!o.fall?(1.3+1.9*hotNow+(boost?2:0)+(heat?1.2:0))*min(1.2,r.v):0,.55+.55*hotNow+(boost?.9:0)+(sel?.25:0))}
  if(phase!=='card'&&phase!=='intro'&&phase!=='count'&&ahead===id){S.show.crown.visible=!photo?.on;S.show.crown.position.set(x,(crest[id]-.36)*m.k+(o.dy||0)+(o.hop||0)+.1*(o.lean||0),z+1.1*sin(o.lean||0));S.show.crown.rotation.set(0,t*1.5,0)}
  const k=.7*heat*(.85+.15*sin(t*18));for(const [mm,c] of m.skin)mm.color.setRGB(c.r*(1+.2*k),c.g*(1-k*.8),c.b*(1-k*.85));
  m.shout?.(heat>.05?heat*(.7+.3*abs(sin(t*11))):0);
  m.sign.root.rotation.y=phase==='card'||phase==='intro'||!side?0:-PI/2;m.sign.root.position.set(x-(side?.3:-.35),m.top+(o.hop||0),z+(side?.45:.25));sign?m.sign.show(sign,t%1000,1,cam):m.sign.root.visible=false
 }
 return {get active(){return !!S},close,
  open(then){
   const view=$('view');home=[view.parentNode,view.nextSibling];el.insertBefore(view,el.firstChild);el.hidden=false;$('play').inert=$('overlay').inert=true;done=then;clockT=0;last=performance.now();lastRace=[];fresh()
  },
  get debug(){return {R,card,phase,picks}},
  frame(now,force=0){
   if(!S||!force&&now-last<15)return;let dt=force||min(.1,(now-last)/1000);last=now;clockT+=dt;const t=clockT;
   if(!q('.raceSay').hidden&&now>sayEnd)q('.raceSay').hidden=true;if(!q('.raceBig').hidden&&now>bigEnd)q('.raceBig').hidden=true;if(!q('.raceCut').hidden&&now>cutEnd)q('.raceCut').hidden=true;
   if(phase==='card'){const id=runners.find(id=>faces[id]===undefined);if(id&&t>.12)portrait(id)}
   if(phase==='intro'){const each=intro.length>2?.74:1.15,n=floor((t-phaseAt-.12)/each);if(n>=intro.length)ready();else if(n>=0&&n!==step){step=n;introAt=t;const id=intro[n],i=runners.indexOf(id);cut(id,enter[id],each*1000+260,'intro');S.show.say((i+1)+'番 '+chars[id],tint[id]);sound('race-in');flash();shake=.45;zoom=1;S.show.salvo(t,.62,.85);S.show.burst(t,laneX(i)-.7,.5,1.2,tint[id],1.1);S.show.burst(t,laneX(i)+.7,.5,1.2,0xffe14d,1.1)}}
   if(phase==='count'){const n=3-floor((t-phaseAt-2.1)/.62);if(n<=3&&n>0&&pile!==n){pile=n;big(String(n),560,'num');sound('count');sound('race-in');S.show.salvo(t,.42,.45+.2*(3-n));zoom=.7}if(t-phaseAt>1.75)raceBeat(0);if(t-phaseAt>3.96){pile=0;from={};saidAt=t+.6;set('run');shoutBar();big('スタート！',900,'good huge');sound('gate');sound('race-fire');raceBeat(-1);flare('gold');flash();S.show.say('GO！ GO！ GO！');S.show.salvo(t,1.8,2.1);for(let i=0;i<5;i+=2)S.show.burst(t,laneX(i),.7,.5,[0xffe14d,0xff5a9a,0x4fd8ff][i/2],1.4);zoom=1;sound('roar');talk('suzuki','ゲートが開いた！ 一斉にスタートしました！',2100);wave=t;shake=1}}
   if(phase==='run'){
    const lead=max(...R.runners.map(r=>r.p)),slow=!calm()&&!R.order.length&&lead>.968?.34:1;if(slow<1&&!hero){hero=true;raceBeat(-1);sound('gl-rise');S.show.say('ゴール！？ ゴール！？','#ffffff')}if(!goalAt){if(slow===1)raceBeat(R.straight?2:1);else if(t-roarAt>.42){roarAt=t;sound('beat')}}pile+=dt*slow;
    while(pile>=RACE.step&&!R.over){pile-=RACE.step;stepRace(R)}read();if(!S)return;
    gallop+=dt*slow;if(!goalAt&&gallop>(R.straight?.15:.19)){gallop=0;sound('hoof')}
    if(!R.straight&&lead>.76){R.straight=true;big('最後の直線！',1400,'good huge');sound('derby-turn');sound('race-fire');wave=t;zoom=shake=1;flash('gold');S.show.say('LAST SPURT！！','#ff5a4a');S.show.salvo(t,1.9,1.6,.045)}
    if(R.straight&&!goalAt&&slow===1&&t-roarAt>1.1){roarAt=t;sound('crowd')}
    const sorted=[...R.runners].sort((a,b)=>a.rank-b.rank);
    // A new leader is announced once the lead is real, not on every nose.
    if(!goalAt&&lead>.045){const [a,b]=sorted;if(!ahead){ahead=a.id;S.show.say('先頭 '+chars[a.id],tint[a.id])}else if(a.id!==ahead&&!a.out&&(a.p-b.p>.007||R.runners.find(r=>r.id===ahead).out)){
      held=t;ahead=a.id;if(slow===1){if(t-cutAt>1.1)cut(a.id,R.straight?'差した！ 差した！！':chars[b.id]+'をかわして先頭！',1150,'pass');sound('race-pass');flash();zoom=1;S.show.burst(t,laneOf[a.id],1.4,at(a.id),tint[a.id],1.2);S.show.say('先頭 '+chars[a.id],tint[a.id])}}}
    else if(goalAt&&R.order[0]&&!(photo&&!photo.told))ahead=R.order[0];if(!goalAt)commentary(sorted,lead);const hush=photo&&!photo.told;
    {const map=q('.raceMap');if(!map.children.length)map.innerHTML='<div class="line"><u style="left:33.3%"></u><u style="left:66.6%"></u>'+R.runners.map(r=>'<i class="'+(picks.includes(r.id)?'mine':'')+'" style="--tone:'+tint[r.id]+';background-image:var(--face-'+r.id+')"></i>').join('')+'</div><section><strong></strong><ol></ol></section>';
     const dots=map.querySelectorAll('i');R.runners.forEach((r,i)=>{dots[i].style.left=clamp(r.p)*100+'%';dots[i].classList.toggle('gone',r.out);dots[i].classList.toggle('first',r.id===ahead)});
     const now=(goalAt?'ゴール':'残り<b>'+Math.ceil((1-lead)*METRES/10)*10+'</b>m')+(hush?'?':sorted.map(r=>r.id+r.out).join());if(now!==ranks){ranks=now;map.querySelector('section').className=R.straight?'hot':'';map.querySelector('strong').innerHTML=now.slice(0,now.indexOf(goalAt?'ル':'m')+1);
      map.querySelector('ol').innerHTML=hush?'<li>着順は写真判定中</li>':sorted.map(r=>'<li class="'+(picks.includes(r.id)?'mine':'')+'" style="--tone:'+tint[r.id]+'">'+(r.out?'<b>×</b>':'<b>'+r.rank+'</b>')+chars[r.id]+'</li>').join('')}}
    if(photo&&t>photo.at&&!photo.on){photo.on=true;el.dataset.photo='on';q('.racePhoto').hidden=false;q('.raceBig').hidden=true;sound('shutter');sound('roll')}
    if(photo?.on&&!photo.told&&t>photo.at+2.3&&R.order.length>1){photo.told=true;const [a,b]=R.order.map(id=>R.runners.find(r=>r.id===id)),d=b.done-a.done;big((d<.08?'ハナ差':d<.17?'アタマ差':'クビ差')+'で\n'+chars[a.id]+'！',1500,'good');sound('fanfare');flash('gold');S.show.say('1着 '+chars[a.id]+'！！',tint[a.id]);cut(a.id,'写真判定で、勝利！！',1700,'win');talk('suzuki','写真判定の結果、1着は'+chars[a.id]+'！！',2600)}
    if(R.over&&(photo?photo.told&&t>photo.at+3.9:t-goalAt>2.9)){delete el.dataset.photo;q('.racePhoto').hidden=true;finish();photo=null}
   }
   if(!S)return;
   const wideView=(v=>(v.clientWidth||1)/(v.clientHeight||1))($('view')),tall=wideView<1,me=phase==='card'?seen:picks.at(-1),mx=me?laneX(runners.indexOf(me)):0,gate=phase==='count'&&t-phaseAt>1.75,racing=phase==='run'||phase==='result';
   const lead=racing?front():0,L=min(lead,1)*LEN,won1=R?.order[0],hot=phase==='run'?smooth(lead,.76,.84):0,looking=focus&&t<focusEnd&&!R?.straight,
    // The stands' side carries the race; short cuts to the front and the back show the whole field.
    view=phase!=='run'?'':goalAt?!photo&&t-goalAt>1.15&&!man(won1)?.gone?'hero':'home':lead<.05&&t-phaseAt<1.5?'burst':lead>.768&&lead<.81?'spurt':lead>.905?'home':looking?'':lead>.25&&lead<.30?'pack':lead>.51&&lead<.565?'behind':'',front3=view==='burst'||view==='pack'||view==='spurt',pack=front3||view==='behind'||view==='hero';hotNow=hot;
   const st=photo?.on?photo.t:t;runners.forEach((id,i)=>pose(id,i,st,dt,phase==='card'||phase==='intro'||gate||pack?0:-.5));for(const k in S.men)if(k.startsWith('fan'))S.men[k].cheer(t,k.length);
   S.open(phase==='run'||phase==='result'?smooth(t,phaseAt,phaseAt+.13):phase==='card'||phase==='intro'?1:0);S.ribbon.visible=!goalAt;
   // Camera: the paddock, the gate, then the whole race from the stands' side.
   let e,c,w,ease=3,tag='chase';const mine=me&&phase==='run'?at(me):L,zc=phase==='result'?LEN:goalAt?LEN-.6:min(LEN-.6,max(1.6,L-(tall?1.05:2.6)-min(tall?.9-.35*hot:1.6,max(0,L-1-mine)*.4)));
   // In the paddock everyone stays in the picture, within reach of a finger.
   if(phase==='card'){const f=me&&tall?1:0;e=[mx*.2*f,1.5,tall?7.9:7.3];c=[mx*.1*f,tall?-.35:.35,1.3];w=(tall?6.3:12.5)-.25*f;if(!tall){e[0]+=2.7;c[0]+=2.7}}
   else if(phase==='intro'){const id=intro[max(0,step)],i=runners.indexOf(id),x=laneX(i),u=t-introAt,s=i%2?1:-1;tag='intro'+step;e=[x+s*(1.15-.35*u),.95+.1*u,5.2-.35*u];c=[x,tall?1.0:1.15,2.1];w=tall?2.9:5.6;ease=12}
   else if(phase==='count'){if(gate){tag='gate';e=[-.9,1.15,tall?7.4:5.2];c=[0,tall?.85:1.25,0];w=tall?5.9:9}else{tag='parade';const u=(t-phaseAt)/1.8;e=[-11+1.6*u,4.8-1.6*u,5.5-3*u];c=[.4,2.1,1.2];w=tall?8.4:15}}
   else if(phase==='run'){
    if(photo?.on){tag='photo';e=[-8,6.4,LEN-.05];c=[-.1,.95,LEN-.05];w=tall?5:10}
    else if(view==='hero'){const p=man(won1).root.position;tag='hero';e=[p.x*.45+(p.x>0?-.9:.9),.85,p.z+4.8];c=[p.x,tall?1.25:1.2,p.z];w=tall?4.3:8.6;ease=30}
    else if(view==='home'){
     // One steady shot from beyond the post: the line, the leaders, and the gap between them.
     const live=R.runners.filter(r=>!r.out).sort((a,b)=>a.rank-b.rank),near=live.filter((r,i)=>i<2||picks.includes(r.id)&&at(r.id)>LEN-24);tag='home';e=tall?[-9.2,6.3,LEN+9]:[-10.5,5,LEN+5.5];
     [c,w]=frameAll(e,[[-2.9,0,LEN],[2.9,1.2,LEN],...near.map(r=>[laneOf[r.id],1.2,min(LEN+.8,at(r.id))-.4])],tall?7.4:14,tall?17:26,wideView,tall?.7:1.5);ease=goalAt?3:5}
    else if(front3){const f=view==='burst'?1:0;tag=view;e=[f?-.5:view==='spurt'?-2.4:1.8,f?1.1:2.0,L+(tall?7.6:6)-f*.7];c=[0,tall?.75:1.3,L-1.8];w=tall?(f?6.4:7.2):13;ease=9}
    else if(view==='behind'){const z=min(...R.runners.filter(r=>!r.out).map(r=>at(r.id)));tag=view;e=[.9,tall?4.1:4.4,max(z,L-9)-(tall?5.4:6)];c=[-.1,tall?.5:.9,L-1];w=tall?7.6:14;ease=5}
    else if(looking){const z=at(focus),x=laneX(runners.indexOf(focus));tag=focus;e=[x-3.4,2.7,z+6.4];c=[x*.8,(tall?.75:1.25)+.5*max(0,man(focus).root.position.y-(focus==='kumo'?.75:0)),z-.3];w=tall?6.0:12;ease=9}
    else{
     // Far enough back for the field: the leader, the last within reach, and your own runner.
     const live=R.runners.filter(r=>!r.out),pts=live.filter(r=>at(r.id)>L-(picks.includes(r.id)?13:9.5)).map(r=>[laneOf[r.id],1.1,at(r.id)]);e=tall?[-10.4,5.7,L+4.6]:[-11,4.3,L+2.4];
     [c,w]=frameAll(e,[[0,1.1,L+1.6],...pts],tall?8.2:15,tall?13.5:24,wideView,tall?(R.used?.9:.5):.9);ease=4}
   }else{tag='winner';const u=min(1,(t-phaseAt)/5);e=[-8.4+.9*u,2.5,LEN+2.1-1.7*u];c=[-1.9,tall?.6+clamp((wideView-.52)*4,0,.42):1.2,LEN+(tall?0:2.1)];w=tall?4.9:9.4;ease=5}
   // A change of shot is a cut, so the lens never sweeps through the ground.
   if(!eye||phase!=='card'&&tag!==shot){if(tag==='hero')cut(won1,'堂々の1着！！',1900,'win');if(tag==='pack'||tag==='behind')S.show.salvo(t,1.9,1.75,.05);tilt=null;eye=vec(...e);aimAt=vec(...c);wide=w}shot=tag;
   const moving=phase==='run'&&!goalAt,k=1-exp(-dt*ease),kz=moving?1-exp(-dt*30):k;eye.x+=(e[0]-eye.x)*k;eye.y+=(e[1]-eye.y)*k;eye.z+=(e[2]-eye.z)*kz;aimAt.x+=(c[0]-aimAt.x)*k;aimAt.y+=(c[1]-aimAt.y)*k;aimAt.z+=(c[2]-aimAt.z)*kz;wide+=(w-wide)*k;shake*=exp(-dt*5);zoom*=exp(-dt*4.2);const lean=calm()?0:view==='burst'?.07:view==='spurt'?-.09:view==='pack'?.05:view==='behind'?-.04:view==='hero'?.05*sin(t*1.4):0;tilt=tilt===null?lean:tilt+(lean-tilt)*k;
   const s=calm()?0:shake*.12+(phase==='run'&&!photo?.on?.008+.026*hot:0);
   cam.position.set(eye.x+s*sin(t*71),eye.y+s*cos(t*83),eye.z);cam.lookAt(aimAt);cam.rotateZ(tilt);const d=cam.position.distanceTo(aimAt);cam.aspect=wideView;cam.fov=clamp(max(tall?30:20,360/PI*Math.atan(wide*(1-(calm()?0:(tag==='chase'||tag==='home'?.05:.1)*zoom))/2/d/cam.aspect)),20,80);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   marquee(photo?.on?'tense':phase==='result'?outcome?.hit?'win':'lose':phase==='card'?'idle':goalAt||hot>.5||phase==='count'?'hot':'idle');
   const mid=phase==='card'||phase==='intro'||gate?0:front3?L-3:view==='behind'?L+2:aimAt.z;
   // The judge rolls in along the near rail when logic breaks.
   // She keeps a corner of the picture, whichever way the lens looks, and turns to face it.
   const j=smooth(t,judge,judge+.35)*(1-smooth(t,judge+2.2,judge+2.7));let jx=3.95,jz=2.6,facing=-.12;
   if(racing&&j>0){spot.set(tall?1.7-1.2*j:-1.7+1.12*j,tall?-.3:-.42,.5).unproject(cam).sub(cam.position);const reach=min(9,cam.position.y/max(.05,-spot.y)*spot.length());spot.normalize().multiplyScalar(reach).add(cam.position);jx=clamp(spot.x,-8,2.8);jz=spot.z;facing=Math.atan2(cam.position.x-jx,cam.position.z-jz)}
   S.cart.visible=S.ina.root.visible=!racing||j>0&&!photo?.on;S.cart.position.set(jx,0,jz);S.cart.rotation.y=facing;S.card.position.set(.42,1.8,.3);S.card.rotation.y=PI/2;S.card.visible=j>.3;S.ina.set(t,{dx:jx,dy:.3,dz:jz,talk:j>.5,yaw:facing+PI/2-.35});
   if(thrown){const u=(t-thrown.at)/.5,a=vec(laneOf.garu,1.2,at('garu')+.4),b=vec(laneOf[thrown.to]+(thrown.hit?0:1),1.0,at(thrown.to));S.tray.visible=u<1.7;if(u<1)S.tray.position.lerpVectors(a,b,u).y+=.9*sin(PI*u);else S.tray.position.set(b.x+.6*(u-1),max(.06,1+.8*(u-1)-3.4*(u-1)**2),b.z);S.tray.rotation.set(t*13,0,t*9);if(u>=1&&!thrown.rang){thrown.rang=1;sound('glass');if(thrown.hit)shake=.7}if(u>1.7)thrown=null}
   {const u=lobbed?(t-lobbed.at)/.38:2;S.lob.visible=u<1;if(u<1){const a=S.men[lobbed.to]?.root.position??vec(-3,1,cam.position.z);S.lob.position.set(lobbed.x+(a.x-lobbed.x)*u,lobbed.y+(a.y+1-lobbed.y)*u+.8*sin(PI*u),lobbed.z+(a.z-lobbed.z)*u);S.lob.rotation.set(t*15,t*8,0)}}
   S.peel.visible=!!peelAt&&t-peelAt[2]<6;if(peelAt){const u=t-peelAt[2];S.peel.position.set(peelAt[0]+.7*smooth(u,0,.5),.6*bump(u,0,.5),peelAt[1]-.4*u*(u<1));S.peel.rotation.y=u<.6?u*14:8.4}
   const paid=phase==='result'&&outcome?.hit;S.purse.position.set(paid?-2.2:0,2.6,phase==='result'?LEN:L-.4);S.purse.rotation.y=-PI/2;S.rain(t-coins<6?t-coins:paid?(t-phaseAt)%7:-1,7,60);
   const quiet=calm();S.air(t,mid,{noiseUp:phase==='card'?.4:.65+.55*max(hot,exp(-max(0,t-wave)*.5)),speed:phase==='run'&&!goalAt?.35+.65*hot:0,wind:t-gustAt<2,show:phase==='card'?.35:phase!=='run'?1:max(.55,hot,view==='burst'||goalAt?1:0),surge:phase==='run'?.35+.65*hot:phase==='result'?.5:0,front:gate||phase==='intro'?-9:front3?L-24:view==='hero'?LEN-16:view==='behind'?L+30:null,party:goalAt&&!photo?.on?(phase==='result'?(t-phaseAt)%9:t-goalAt):-1,still:quiet});
   S.show.tick(t,mid,{hot:goalAt||phase==='result'?.6:hot,power:phase==='card'?.35:phase==='run'?.75+.75*hot:gate?1.5:.8,speed:phase==='run'&&!goalAt?3+5*hot:0,lead:phase==='run'&&!goalAt?L:null,both:pack||gate||phase==='intro',press:phase==='card'?.05:phase==='run'?.13+.3*max(hot,view==='burst'?1:0):phase==='result'?.4:.25,party:goalAt||phase==='result'?1:0,quiet});S.show.crown.visible&&=phase==='run'||phase==='result';if(!ahead)S.show.crown.visible=false;
   {const r=quiet?0:phase==='run'&&!photo?.on?view==='hero'?.35:view==='home'?.18:max(.5*hot,view==='burst'?.7:0,zoom>.45&&!goalAt?.4:0,.16*(lead>.05)):phase==='intro'?.5:0,v=Math.round(r*20)/20;if(v!==rush){rush=v;q('.raceRush').style.opacity=v}}
   S.rim.intensity=gate||pack||phase==='card'?.45:1.2;S.key.position.set(-6,9,mid+4);S.key.target.position.set(0,0,mid);S.key.target.updateMatrixWorld();
   // Numbers ride above the heads; whoever drops out of shot is kept at the edge.
   const tags=q('.raceTags'),paddocked=phase==='card',show=paddocked||phase==='run'&&!pack&&!goalAt&&!photo?.on,tagKey=paddocked+picks.join()+(paddocked?seen:'');tags.hidden=!show;if(show){if(tags.dataset.k!==tagKey){tags.dataset.k=tagKey;tags.innerHTML=runners.map((id,i)=>'<b class="'+((paddocked?seen===id:picks.includes(id))?'mine':'')+'" style="--tone:'+tint[id]+'">'+(i+1)+((paddocked?seen===id:picks.includes(id))?'<span>'+chars[id]+'</span>':'')+'</b>').join('')}
    runners.forEach((id,i)=>{const p=man(id).root.position;toAir.set(p.x,man(id).top+.35+(paddocked?0:max(0,p.y)),p.z).project(cam);const x=(toAir.x+1)*50,b=tags.children[i],rim=paddocked&&seen===id&&tall?.15:.035;b.style.left=clamp(x/100,rim,1-rim)*100+'%';b.style.top=(1-toAir.y)*50+'%';b.dataset.out=x<0?'left':x>100?'right':'';b.style.opacity=paddocked?x<0||x>100?0:1:R.runners[i].out?.35:1})}
   getWorld().project(S.scene,cam,true)
  }}
}
