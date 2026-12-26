import {endings} from './endings.mjs';
import {raceTrack} from './race.mjs';
import {pokerTable} from './poker.mjs';
import {ruckus} from './ruckus.mjs';
import {bigWin} from './bigwin.mjs';
import {marquee} from './glitz.mjs';
import {R,toColor,where,times,fmt,clock,gear,spots,endNames,clamp,bj} from './rules.mjs';
import {Game} from './engine.mjs';
import {createWorld} from './world.mjs';
import {lines} from './lines.mjs';
import {$,btn,coin,icon,chars,who,moveName,short} from './ui.mjs';
import {drawTable,animateTable,slotMovie} from './tables.mjs';
import {panel,sips} from './panels.mjs';
import {tapChoice,finger} from './easy-tools.mjs';
import {gestures} from './gestures.mjs';
import {sound,unlock,audioOn,level,setLevel,startMusic,duck,focusAudio,stockEffects} from './audio.mjs';
addEventListener('load',()=>setTimeout(stockEffects,300));

import {film} from './cinema.mjs';
import {cutIns,decorate,incident,useTrick} from './tricks.mjs';
import {juice} from './juice.mjs';
const tricks=cutIns();
const feel=juice(()=>world);
import {liveTable} from './live-bj.mjs';
import {liveSlots} from './live-sl.mjs';
import {renew,place,phrases,pin} from './bubble.mjs';
// Blackjack and the slots run inside the film unless the player is looking round the room or aiming.
const films={bj:liveTable(()=>world),sl:liveSlots(()=>world)};let live=films.bj,around=false,held=[];
// Private tables and the lounge itself live in the VIP suite.
const zone=()=>g.s.scene==='vip'?'vip-room':g.s.privateTable?'vip-'+g.s.scene:g.s.scene;
const paint=(now,force=false)=>live.on?live.draw(g,now,force):world.draw(g,now,force);
function seatLive(){
 const want=active&&!!world&&!world.cpu&&!!films[g.s.scene]&&!around&&(!aim||g.playing),next=films[g.s.scene]??live;
 if(live.on&&next!==live)live.close();live=next;
 if(want===live.on)return;
 if(want){live.open(g);$('table').hidden=true;$('table').innerHTML='';$('play').classList.add('seated')}else{live.close();feel.reset();world.move(zone(),true)}
}
function afterReveal(net){
 // Triple seven and a natural 21 stop everything for a show of their own.
 const s=g.s,ace=s.bj?.hands.find(h=>bj(h.cards)),kind=!(net>0)?'':s.scene==='sl'&&s.result?.label==='JACKPOT'?'jack':s.scene==='bj'&&ace?'natural':'';
 if(!kind||world.cpu){settled(net);return}
 $('words').hidden=true;$('toast').hidden=true;tricks.stop();gest.restart();const start=performance.now();
 jubilee.open(kind,net,()=>{last=performance.now();talkEnd+=last-start;speechEnd+=last-start;settled(net)},ace?.cards,ace?.name==='ブラックジャック')
}
function settled(net){
 const events=held;held=[];processEvents(events);celebrate(net);update()
}
$('remoteFilm').insertAdjacentHTML('beforeend',finger);
let cinema,filmStart,failedFilm=false;
function playFilm(demo=false){
 const s=g.s;
 if(!demo&&s.scene==='sl'&&!slotMovie(s))return;
 if(live.on||failedFilm||cinema?.active||!['rl','bj','sl'].includes(s.scene))return;
 if(g.playing&&s.scene!=='rl'||!demo&&!s[s.scene])return;
 try{
  gest.restart();feel.clear();
  cinema??=film(world);filmStart=performance.now();
  cinema.start(g.s,demo);duck(true);last=performance.now()
 }catch(error){filmError(error)}
}
function filmError(error){
 console.error(error);failedFilm=true;cinema?.stop();duck(false);hint('演出を再生できませんでした')
}
function cut(skip=false){
 tricks.stop();
 if(skip&&cinema.live&&g.playing){
  g.tick(Math.max(0,R.spinDuration-(g.s.age-g.s.rl.start))+.001);
  processEvents(g.flush())
 }
 gest.restart();
 const duration=performance.now()-filmStart;
 cinema.stop();duck(false);last=performance.now();talkEnd+=duration;
 if(later)later.at+=duration;
 update();world.draw(g,last,true);
 if(awaiting!==null&&!g.playing){celebrate(awaiting);awaiting=null}
}
const prefix='zoo-midnight-v1:';
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(prefix+key))??fallback}catch{return fallback}};
const save=(key,val)=>{try{localStorage.setItem(prefix+key,JSON.stringify(val))}catch{}};
const trouble=ruckus(()=>world);let brewing=null,lobOpen=false;
const jubilee=bigWin(()=>world);
const races=raceTrack(()=>world,{
 weather(){const w=g.s.storm;g.s.storm=null;return w},judge(){const off=!!g.s.judgeOff;g.s.judgeOff=false;return !off},toss(){if(g.s.chips<10)return false;g.s.chips-=10;return true},chips:()=>g.s.chips,time:()=>g.s.time,
 bet(n){const ok=g.raceBet(n);g.flush();persist();return ok},
 settle(gross,fine){const r=g.raceSettle(gross,fine);for(const e of g.flush())if(e.type==='hint')hint(e.text);else if(e.type==='later')later={id:e.id,at:performance.now()+3600};persist();return {...r,finished:g.s.end!==null||g.s.notices.length>0||g.s.chips<50}}});
const cards=pokerTable(()=>world,{
 chips:()=>g.s.chips,time:()=>g.s.time,anger:()=>g.s.anger,vip:()=>g.s.scene==='vip',room:()=>g.pokerRoom,book:()=>g.s.poker.book,
 open:()=>g.pokerOpen(),pay(n){const ok=g.pokerPay(n);persist();return ok},caught(){const ok=g.pokerCaught();persist();return ok},
 settle(gross,early){const r=g.pokerSettle(gross,early);for(const e of g.flush())if(e.type==='hint')hint(e.text);else if(e.type==='later')later={id:e.id,at:performance.now()+3600};persist();return {...r,finished:g.s.end!==null||g.s.notices.length>0}}});
const movies=endings(()=>world);let epilogue=null;
let g=new Game(),active=false,world,loading,screen='',arg='',throwType='',aim='',last=0,nextSave=0,record=read('record',[]);
let talkEnd=0,toastEnd=0,actionEnd=0,later=null,transition=0;
let shownChips=null,purse=0,awaiting=null;
let lastHUD='',lastNav='',mode='',lastSlot=-1;
const stateKey=()=>g.s.scene+'|'+g.s.phase+'|'+g.s.end+'|'+g.s.notices[0]?.type;
const paused=()=>['audio','menu','help','leave','notice','end','restart','list','detail','duel'].includes(screen);
const dismiss=()=>{tricks.stop();screen=arg='';$('overlay').hidden=true;$('overlay').innerHTML='';gest.restart()};
function persist(){
 if(!active)return;
 if(g.s.end!==null){if(!record.includes(g.s.end)){record.push(g.s.end);save('record',record)}save('night',null)}
 else save('night',g.s)
}
function home(){
 persist();active=false;held=[];live.close();dismiss();aim='';$('play').hidden=true;$('welcome').hidden=false;$('words').hidden=true;$('toast').hidden=true;
 $('moment').innerHTML='';$('play').classList.remove('aiming');later=null;
 const has=!!read('night',null);$('enter').textContent=has?'つづきから':'入店する';$('enter').disabled=false;
 $('record').textContent='エンディング '+record.length+'/'+endNames.length;
 $('sound').innerHTML=icon(audioOn()?'sound':'mute');$('sound').setAttribute('aria-label','サウンド設定');
 let start=$('new');if(!start){$('entry').insertAdjacentHTML('beforeend','<button id="new" data-a="restart" class="newgame">新しい夜を始める</button>');start=$('new')}start.hidden=!has
}
function prepareWorld(){
 if(!loading)loading=createWorld($('view'),$('face')).then(x=>world=x).catch(e=>{console.error(e);loading=null;return null});
 return loading
}
let entering=0;
function openRace(){
 if(entering)return;
 const why=g.raceBlock||(world?.cpu?'この端末ではレースを表示できません':'');if(why){hint(why);return}
 dismiss();$('words').hidden=true;$('toast').hidden=true;around=false;world.roam(false);sound('travel');
 const go=()=>{entering=0;$('play').classList.remove('entering');if(!active||races.active)return;if(screen){world.move(zone(),true);return}races.open(()=>{last=performance.now();world.move(zone(),true);update()})};
 // From the floor, walk through the opening first.
 if(g.s.scene!=='hall'||matchMedia('(prefers-reduced-motion: reduce)').matches){go();return}
 places();$('play').classList.add('entering');world.enter();transition=performance.now()+1080;entering=setTimeout(go,1080)
}
function openPoker(){
 if(g.seated)g.move('vip');const why=g.pokerBlock()||(world?.cpu?'この端末ではポーカーを表示できません':'');if(why){hint(why);return}
 g.flush();live.close();dismiss();$('words').hidden=true;$('toast').hidden=true;around=false;world.roam(false);sound('travel');cards.open(()=>{last=performance.now();world.move(zone(),true);update()})
}
// A big winner is stopped at the door. The stake is remembered, so the duel can
// be taken up later from the list, even if this page is closed.
function challenge(){
 save('duel',g.s.chips);screen='end';
 if(movies.able())movies.start(g.s.end?10:11,false,()=>{last=performance.now();show('duel')});else show('duel')
}
async function face(again){
 const stake=again?read('duel',0):g.s.chips;if(!stake||cards.active||movies.active)return;
 if(again){hint('対決の準備をしています…');startMusic()}
 if(!await prepareWorld()||world.cpu){hint('この端末では対決を表示できません');return}
 dismiss();screen='end';$('words').hidden=$('toast').hidden=true;sound('travel');
 cards.open(won=>{
  const n=won?8:9;last=performance.now();if(!record.includes(n)){record.push(n);save('record',record)}
  if(!again){g.s.end=epilogue=n;g.s.chips=won?stake*2:0;persist()}
  const then=()=>{last=performance.now();show(again?'detail':'end',String(n))};movies.able()?movies.start(n,again,then):then()
 },stake)
}
// Films already earned can be watched again from the list.
async function watchEnding(n){
 if(!record.includes(n)||movies.active)return;
 hint('ムービーを準備しています…');startMusic();
 if(!await prepareWorld()||world.cpu){hint('この端末ではムービーを再生できません');return}
 $('toast').hidden=true;movies.start(n,true,()=>{last=performance.now();show('detail',String(n))})
}
async function enter(fresh=false){
 const b=$('enter');if(b.disabled)return;
 b.disabled=true;dismiss();b.textContent='開店準備中…';startMusic();sound('open');
 if(!await prepareWorld()){b.textContent='もう一度読み込む';b.disabled=false;hint('3Dモデルを読み込めません。再読み込みしてください');return}
 const data=fresh?null:read('night',null);
 g=new Game(Math.random,data);g.raceVoid();active=true;epilogue=null;around=false;world?.roam(false);held=[];live.close();shownChips=null;awaiting=null;feel.reset();last=performance.now();nextSave=last+2650;actionEnd=0;lastNav=lastHUD=mode='';
 $('play').hidden=false;$('welcome').hidden=true;$('moment').innerHTML='';$('words').hidden=true;
 world.move(zone(),true);
 if(!data)g.line(record.length?158:0,record.length?4.2:7.4);else if(!g.s.notices.length)g.line(g.s.lastLine,3.7);
 if(g.s.scene==='rl'&&g.playing)playFilm();
 update();if(!cinema?.active)paint(performance.now(),true);persist()
}
function show(name,value=''){
 tricks.stop();
 screen=name;arg=value;const overlay=$('overlay');
 overlay.className=['tools','tool','ondas','arrow','owner','prank','aim','vip','go','bar'].includes(name)?'live':['end','notice','leave','restart','detail','audio','duel'].includes(name)?'center':'';
 overlay.hidden=false;gest.restart();
 overlay.innerHTML=panel(g,name,value,record,read('duel',0),audioOn());updateOwner();
 decorate(name,value);
 if(name==='notice'){
  const caught=incident(g.s.notices[0]);
  if(caught){
   overlay.classList.add('caseNotice');
   const strip=document.createElement('canvas');strip.className='caseArt';strip.setAttribute('aria-hidden','true');
   overlay.querySelector('.pHead').replaceWith(strip);tricks.play(caught,strip)
  }
 }
 if(name==='notice'||name==='end'){$('words').hidden=true;$('toast').hidden=true}
}
function updateOwner(){
 if(!$('profile'))return;
 const p=$('profile');p.getContext('2d').drawImage($('face'),0,0,128,128);
 $('state').textContent=(g.asleep?'居眠り':times[g.gaze])+(g.warning?g.asleep?'　起きそう…':'　振り向く…':'');
 $('location').textContent=(g.distracted?'注意がそれている':where[g.owner])+'　怒り '+g.s.anger+'/5'
}
function hint(text,ms=2180){
 const el=$('toast');el.textContent=text;el.hidden=false;toastEnd=performance.now()+ms;$('play').classList.add('hasToast');if(!$('words').hidden)talkEnd+=ms
}
const tones={nu:'#ffcf82',ondas:'#ffb98f',kumo:'#a9e0ff',arrow:'#8ce7c8',suzuki:'#ffe27a',garu:'#ffab4a',ina:'#ffd34d',yoshio:'#9fd98a',pero:'#ff9d8f'};let talker='';
function placeWords(){const el=$('words');if(!el.hidden&&live.on&&live.scene==='bj'){pin(el,live.anchor(talker));return}if(!el.hidden&&world)place(el,$('view'),(live.on?live:world).anchor(talker),live.on?live.keep():g?.s.scene==='hall'?crowd():[])}
// On the floor the tables and the people round them stay in view.
function crowd(){const v=$('view'),w=v.clientWidth,h=v.clientHeight;return w<h?[[0,h*.37,w,h*.66]]:[[w*.28,h*.36,w*.72,h*.75]]}
// Some people cannot say it in one breath: a long speech turns its own pages.
const moods={163:'cross',164:'cross',172:'cross',177:'cross',178:'cross',165:'proud',168:'proud',166:'glad',167:'glad',169:'glad',170:'glad',171:'glad',193:'glad',187:'glad'};
let page=null,speechEnd=0;
const breath=text=>Math.max(2.3,1.1+text.length*.075);
function turnPage(seconds){
 const {name,leaves,at}=page,n=leaves.length,now=performance.now();
 if(n>1)seconds=breath(leaves[at]);
 $('words').innerHTML='<b>'+name+(n>1?'<i>'+(at+1)+' / '+n+'</i>':'')+'</b>'+phrases(leaves[at]).join('<wbr>');
 talkEnd=now+seconds*1000;speechEnd=talkEnd+leaves.slice(at+1).reduce((v,t)=>v+breath(t)*1000,0);return seconds
}
function nextPage(){
 if(!page||$('words').hidden||page.at+1>=page.leaves.length)return false;
 page.at++;const s=turnPage(),el=$('words');renew();el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');placeWords();world?.speak(talker,Math.min(3000,s*650));return true
}
// A lecture gives way when Garu is about to look.
const quiet=()=>$('words').hidden||page?.leaves.length>1&&page.at>0;
function say(id,seconds=4.5){
 const el=$('words'),[name,text]=lines[id];
 const leaves=text.split('／');page={name,leaves,at:0};seconds=turnPage(seconds);el.hidden=false;talker=who[name];renew();
 el.style.setProperty('--tone',tones[talker]??'#ffd873');el.classList.remove('pop');void el.offsetWidth;el.classList.add('pop');placeWords();
 const cue=moods[id];if(cue)for(const w of [world,live])w?.feel?.(who[name],cue,speechEnd-performance.now());
 world?.speak(who[name],Math.min(3000,seconds*650))
}
// The balance rolls to its new value, and winnings fly there as chips.
function money(to){
 const from=shownChips??to,el=$('balance'),id=++purse,box=el.parentElement;shownChips=to;
 if(from===to||matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=fmt(to);return}
 const start=performance.now(),span=Math.min(1100,320+Math.abs(to-from)*.6);
 box.classList.remove('gain','loss');void box.offsetWidth;box.classList.add(to>from?'gain':'loss');
 const step=()=>{if(id!==purse)return;const k=clamp((performance.now()-start)/span),v=1-(1-k)**3;el.textContent=fmt(Math.round(from+(to-from)*v));if(k<1)requestAnimationFrame(step)};step()
}
function celebrate(net){
 if(!net)return;
 world.mood(net>=1000?'big':net>0?'win':'lose');
 if(net<=0||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 const to=$('balance').previousElementSibling.getBoundingClientRect(),host=$('game'),n=Math.min(16,5+Math.floor(Math.log2(1+net/25)*2)),w=innerWidth,h=innerHeight;
 // A decision card already states the total, so keep the big figure off it.
 if(!g.s.notices.length&&g.s.end===null){const tag=document.createElement('div');tag.className='gainTag';tag.textContent='+'+fmt(net);host.append(tag);setTimeout(()=>tag.remove(),1700)}
 for(let i=0;i<n;i++){
  const c=document.createElement('img');c.src='art/chip'+(net>=1000?1000:net>=300?500:[100,50,10][i%3])+'.png';c.className='flyChip';c.alt='';host.append(c);
  const x=w*(.5+(Math.random()-.5)*.5),y=h*(.6+Math.random()*.12),tx=to.left+to.width/2,ty=to.top+to.height/2;
  const at=(a,b,s,r)=>'translate('+a+'px,'+b+'px) translate(-50%,-50%) scale('+s+') rotate('+r+'deg)';
  const run=c.animate([{transform:at(x,y+40,.2,0),opacity:0},{transform:at(x+(x-w/2)*.5,y-h*.13,1.05,170),opacity:1,offset:.34,easing:'cubic-bezier(.6,0,.8,.4)'},{transform:at(tx,ty,.42,560),opacity:1}],{duration:880,delay:i*46,fill:'both',easing:'cubic-bezier(.2,.8,.4,1)'});
  run.onfinish=run.oncancel=()=>c.remove()
 }
}
function hud(){
 const s=g.s,look=g.gaze,watched=g.warning;
 const key=[s.chips,s.goal,s.debt,s.time,look,g.owner,watched,g.asleep,s.anger,s.distract>s.age,s.watchUntil>s.time,s.wobble>s.time,s.entry,s.awake>0,s.sour>s.time,s.milk,g.rioting,g.lectured,s.chaos&&s.age-s.stirred<45].join();
 if(key!==lastHUD){
  lastHUD=key;const goal=s.goal?10000:5000;
  money(s.chips);$('goal').textContent=s.debt?'借り '+s.debt:(s.goal?'伝説 ':'目標 ')+fmt(goal);
  $('progress').style.width=100*clamp(s.chips/goal)+'%';
  $('time').innerHTML=icon('clock')+clock(s.time);$('time').classList.toggle('late',s.time>=210);
  $('watch').dataset.gaze=look;$('gaze').textContent=g.asleep?'居眠り':g.lookingAway?'よそ見':times[look];$('place').className=watched?'alert':'';
  $('place').textContent=watched?g.asleep?'起きそう…':'振り向く…':g.asleep?'Zzz':g.seated?'ディーラー':g.rioting?'大乱闘':g.lectured?'説教中':s.distract>s.age?'注意散漫':s.chaos&&s.age-s.stirred<45?'騒ぎ '+s.chaos+'/4':s.wobble>s.time?'酔い':look===0?'奥へ':short[g.owner]+(s.watchUntil>s.time?' ！':'');
  let sip=$('sips');if(!sip){sip=document.createElement('span');sip.id='sips';$('place').after(sip)}sip.innerHTML=sips(g).map(([i,t])=>'<i role="img" aria-label="'+t+'">'+i+'</i>').join('');
  $('heat').innerHTML=Array.from({length:5},(_,i)=>'<i class="'+(i<s.anger?'lit':'')+'"></i>').join('');
  $('heat').setAttribute('aria-label',s.anger+' / 5')
 }
 const count=Object.keys(s.bag).length,suite=s.scene==='vip'||s.privateTable,nKey=[s.scene,suite,count,screen,g.playing,g.playing&&g.prankBlock].join();
 if(nKey!==lastNav){
  lastNav=nKey;$('nav').innerHTML=Object.entries(moveName).map(([k,name])=>[k,k==='hall'&&suite?'移動':name]).map(([k,label])=>btn(k,icon(k)+label+(k==='tools'&&count?'<span class="count">'+count+'</span>':''),k===screen||k==='hall'&&(s.scene==='hall'||screen==='go')?'focus':'',g.playing&&(k==='hall'||k==='prank'&&!!g.prankBlock),'aria-label="'+label+'"')).join('')
 }
}
function places(){
 $('play').classList.toggle('looking',around);$('play').classList.toggle('onFloor',g.s.scene==='hall');
 const s=g.s;let html='';
 if(s.scene==='hall'){
  const pins=[['wc',17,32],['bar',45,36],['vip',81,32],['rl',14,47],['sl',86,43],['bj',50,62]];
  html=pins.map(([key,x,y])=>{
   const locked=key==='vip'&&!s.vip,glints=spots[key].some(([i])=>!s.searched.includes(i)&&typeof s.stash[i]==='string');
   const txt=(locked?icon('lock'):'')+'<span>'+where[key]+'</span>';
   return btn('move:'+key,txt,'marker '+(key==='bj'?'featured ':'')+(locked?'locked ':glints?'sparkle ':''),false,'style="--x:'+x+'%;--y:'+y+'%"')
  }).join('')+btn('race','<span>動物レース</span>','marker raceMark',false,'style="--x:84%;--y:77%"')+btn('leave','<span>出口</span>','marker exitMark',false,'style="--x:50%;--y:85%"')+btn('poker','<span>ポーカー</span>','marker pokerMark',false,'style="--x:17%;--y:71%"')+'<div class="floor-tip">行き先をタップ　・　ドラッグで見回す</div>'
 }else if(s.scene==='vip')html='<div class="roomact suite">'+btn('private:rl','<b>ルーレット</b><small>1か所 2,000・合計 4,000</small>','primary')+btn('poker','<b>ポーカー</b><small>1局 5,000まで</small>','primary')+btn('private:bj','<b>ブラックジャック</b><small>上限なし</small>','primary')+'</div>';
 // Looking round clears the screen: only the way back and a hint remain.
 if(around){$('places').innerHTML='<div class="backSeat">'+btn('seat',(g.seated?'席に戻る ':'もどる ')+icon('arrow'),'primary')+'</div><div class="directHint">ドラッグで見渡す・光る物やキャラをタッチ</div>';return}
 if(!world?.cpu&&!g.playing&&!films[s.scene])html+='<div class="lookFree">'+btn('look',icon('eye')+'まわりを見る','lookBtn')+'</div>';
 if(s.scene!=='hall'&&!g.playing)html+='<div class="directHint">光る物やキャラをタッチ</div>';
  if(s.scene==='rl'&&s.recent?.length&&!g.playing)html+='<div class="recent" aria-label="これまでの出目"><small>出目</small>'+s.recent.map(n=>'<i class="'+toColor(n)+'">'+n+'</i>').join('')+'</div>';
  $('places').innerHTML=html
}
function burst(bad=false){const f=$('flash');f.className='';void f.offsetWidth;f.className=bad?'redBurst':'burst'}
function found(item){
 const isChips=typeof item==='number';
 $('moment').innerHTML='<div class="found">'+(isChips?coin(50):'<img src="art/paw.svg" alt="">')+'<b>'+(isChips?'チップ ＋'+item:gear[item][0])+'</b><span>'+(isChips?'見つけた！':'「道具」に追加')+' ・ 3分経過</span></div>';
 actionEnd=performance.now()+2530
}
function processEvents(events){
 for(const ev of events){
  // Words that would give the verdict away wait for the cards.
  if(live.revealing&&['line','later','hint','ending'].includes(ev.type)){held.push(ev);continue}
  if(live.revealing&&ev.type==='sound')continue;
  switch(ev.type){
   case 'sound':
    if(ev.name==='wheel'&&g.s.rl)playFilm();
    if(live.on&&live.cue){const name=live.cue(ev.name);if(name)sound(name);break}
    if(!cinema?.active||ev.name==='error'){
     const pickup=ev.name==='find'&&events.some(e=>e.type==='find');
     sound(pickup?'pickup':ev.name==='lose'&&g.s.scene==='sl'&&g.s.phase==='result'?'miss':ev.name)
    }break;
   case 'move':around=false;world.roam(false);if(['sl','bj','rl'].includes(ev.loc))sound('seat');tricks.stop();world.move(zone());$('moment').innerHTML='';lastSlot=-1;later=null;transition=performance.now()+560;if(world.touring){transition+=4300;$('play').classList.add('guided')}break;
   case 'line':say(ev.id,ev.duration);break;
   case 'later':later={id:ev.id,at:Math.max(performance.now()+3600,speechEnd+250)};break;
   case 'hint':hint(ev.text);break;
   case 'look':
    if(ev.warning){sound('warn');if(quiet()&&!screen)say(23,1.65)}
    else if(ev.gaze===3){sound('warn');if(quiet()&&!screen)say(g.pick([25,54,56]),2.1)}
    else if(!g.seated&&ev.prev>=2&&ev.gaze<2&&!screen&&$('words').hidden)say(g.pick(ev.gaze?[24,55]:[57,58]),2.6);
    break;
   case 'search':sound('shuffle');break;
   case 'find':found(ev.item);break;
   case 'result':
    if(g.s.scene==='rl')g.s.recent=[g.s.rl.target,...(g.s.recent||[])].slice(0,9);
    if(live.on&&live.scene===g.s.scene&&g.s[live.scene]){if(screen&&screen!=='notice')dismiss();live.reveal(g,()=>afterReveal(ev.net));break}
    if(g.s.scene==='sl'&&!slotMovie(g.s)){celebrate(ev.net);break}
    awaiting=ev.net;
    if(g.s.scene==='bj'||g.s.scene==='sl')playFilm();
    if(!cinema?.active){burst(ev.net<0);celebrate(ev.net);awaiting=null}break;
   case 'caught':if(cinema?.live){cinema.stop();duck(false);gest.restart()}burst(true);world.mood('caught');$('moment').innerHTML='';break;
   case 'throw':sound('throw');if(aim)world.throwItem(ev);break;
   case 'ruckus':brewing=ev;break;
   case 'ending':sound(ev.n<2?'jackpot':ev.n>=4?'caught':'push');break
  }
 }
}
function update(redraw=true){
 if(!active||movies.active||races.active||cards.active||trouble.active||jubilee.active)return;
 processEvents(g.flush());
 if(brewing&&!aim){unleash();return}
 if(cinema?.active||live.revealing){persist();return}
 const s=g.s;seatLive();
 if(s.notices.length&&screen!=='notice')show('notice');
 else if(!s.notices.length&&s.end!==null&&screen!=='end'&&screen!=='duel'&&!aim){persist();if(epilogue===s.end)show('end');else if(!movies.able()){epilogue=s.end;s.end<2&&world&&!world.cpu?challenge():show('end')}else{epilogue=s.end;const n=s.end;screen='end';live.close();$('words').hidden=true;movies.start(n,false,()=>{last=performance.now();n<2?challenge():show('end')})}}
 else if(screen==='tool'&&g.requirement(arg)){dismiss();if(!s.notices.length&&s.end===null)hint('使えるタイミングが終わりました')}
 if(redraw||mode!==stateKey()){
  mode=stateKey();if(live.on)live.sync(g);else{drawTable(g);feel.after(g)}places();persist()
 }
 hud()
}
function beginAim(target){
 aim=target;dismiss();if(around){around=false;world.roam(false)}seatLive();$('play').classList.add('aiming');$('words').hidden=true;
 world.move(zone(),false,target==='far'?'':target);actionEnd=0;
 $('moment').innerHTML='<div class="cross">＋</div><div class="throwArea"><p>'+(chars[target]||'遠く')+'　・　長押しして離す</p><div id="powerTrack"><div id="power"></div></div><div class="pair">'+btn('cancelAim','やめる')+btn('fire',throwType==='drink'?'ドリンクをかける':throwType==='glass'?'グラスを投げる':'チップを投げる','aimCast',false,'data-throw="1"')+'</div></div>'
}
function cancelAim(){
 aim='';$('play').classList.remove('aiming');$('moment').innerHTML='';world.move(zone());update()
}
// The prank has landed: stop the clock and show what it stirs up.
function unleash(){
 const ev=brewing;brewing=null;lobOpen=false;tricks.stop();$('words').hidden=true;$('toast').hidden=true;gest.restart();const start=performance.now();
 const after=score=>{
  last=performance.now();talkEnd+=last-start;speechEnd+=last-start;if(later)later.at+=last-start;
  if(ev.play)g.prankPlay(ev.play,score,ev.gain);else hint(ev.table||ev.text,3200);
  if(ev.target==='ondas'&&ev.last===2&&g.s.end===null)hint('オンダスが本気でにらんでいる。次は無事では済まない',3400);
  update();if(!cinema?.active)paint(last,true)
 };
 if(world.cpu){after(ev.play==='dodge'?+(Math.random()<.5):.6);return}
 trouble.open(ev,after)
}
function throwIt(power){
 if(!aim||aim==='flying')return;
 g.prank(aim,throwType,power);$('moment').innerHTML='';aim='flying';update();
 setTimeout(()=>{if(aim==='flying')cancelAim()},1090)
}
function speak(id){
 const options={arrow:[4,46,8,13,18,90],ondas:[1,5,47,19],garu:[2,26,138],suzuki:[3,40,41],nu:[6,42,43,97,139],kumo:[7,44,45],ina:[174,175,176,159],yoshio:[179,180,181,182,183,184,185],pero:[190,191,192,195]};
 const s=g.s;
 if(s.scene==='rl'){
  options.arrow=[4,13];options.ondas=[1,5,47];options.nu=[6,42,97];
  if(s.rl?.field)options.kumo=[17,60]
 }
 if(id==='suzuki'&&s.scene==='bar'){g.line(3);show('bar');return}
 g.line(g.pick(options[id]));
 if(id==='ondas'&&!g.playing){show('ondas');return}
 if(id==='arrow'&&s.bj&&s.phase==='play'){show('arrow');return}
}
function perform(a){
 if(cinema?.active){
  if(a==='cut')cut(true);
  else if(a==='pulse'&&cinema.live&&!$('remoteFilm').hidden){
   const data=tapChoice(g,'remote');
   if(data)applyTool('remote',.88,data)
  }
  return
 }
 if(!a||aim==='flying'||entering)return;
 unlock();
 // A choice made before the drawn card can be read only speeds that card up.
 if(live.revealing||live.busy&&['hit','stand','double','split'].includes(a.split(':')[0])){live.hurry();return}
 const [op,value]=a.split(':'),s=g.s;
 if(!['stop','chip','bet','hit','pull','spin','deal','again','enter','silence','backdrop','mute'].includes(op))sound('tap');
 if(screen==='notice'&&op!=='respond')return;
 if(tricks.visible)tricks.stop();
 if(op==='sound'){startMusic();show('audio');return}
 if(op==='mute'&&screen==='audio'){
  setLevel(value);refreshMix(value);
  if(value==='sound')sound('chip');
  return
 }
 if(op==='silence'){$('words').hidden=true;return}
 if(op==='dismiss'||op==='backdrop'){
  if(['end','notice'].includes(screen))return;
  if((screen==='help'||screen==='audio')&&active){show('menu');return}
  dismiss();hud();return
 }
 if(op==='title'){home();return}
 if(op==='enter'||op==='fresh'){enter(op==='fresh');return}
 if(['list','detail','restart','help'].includes(op)){show(op,value);return}
 if(op==='face'||op==='rematch'){face(op==='rematch');return}
 if(op==='refuse'){show('end');return}
 if(op==='movie'){watchEnding(+value);return}
 if(!active)return;
 if(op==='race'){openRace();return}
 if(op==='poker'){openPoker();return}
 if(op==='film'){playFilm(s.phase!=='result');return}
 if(op==='respond'){dismiss();g.respond(value==='1');update();return}
 if(op==='finish'){dismiss();g.close();update();return}
 if(['owner','menu','leave','tools','bar','vip','prank'].includes(op)){show(op,value);hud();return}
 if(op==='tool'){
  const why=g.requirement(value);if(why){hint(why);return}
  show('tool',value);return
 }
 if(op==='apply'&&screen==='tool'){
  const data=tapChoice(g,arg,value);
  if(data)applyTool(arg,.88,data);
  return
 }
 if(op==='aim'){throwType=value;show('aim');return}
 if(op==='target'){if(g.playing){dismiss();g.prank(value,throwType||'chip',.8);update();return}beginAim(value);return}
 if(op==='cancelAim'){cancelAim();return}
 if(op==='fire'){hint('長押しで力をためよう');return}
 if(screen)dismiss();
 // From the suite, one menu reaches every table, private or not.
 if(op==='hall'&&!g.playing&&(s.scene==='vip'||s.privateTable)){show('go');hud();return}
 if(op==='hall'&&s.scene==='hall'){hint('行きたい場所をタップ');return}
 switch(op){
  case 'hall':g.move('hall');break;
  case 'move':case 'private':g.move(value,op==='private');break;
  case 'speak':speak(value);break;
  case 'all':g.choose(s.chips);break;
  case 'decoy':g.distract();break;
  case 'sip':if(g.sip(value))hint({coffee:'時計の進みが半分になった',sour:'勝つと儲けが1割増える',milk:'次の負けは半分だけ戻る',sake:'ガルおじの怒りが1つ減った'}[value]);break;
  case 'drink':if(g.orderDrink(value==='ondas'))hint(value==='ondas'?'オンダスに一杯おごった':'ドリンクを受け取った');break;
  case 'chip':g.choose(Number(value));break;
  case 'less':g.choose(Math.max(50,g.stake-50));break;
  case 'more':g.choose(Math.min(s.chips,g.stake+50));break;
  case 'insure':case 'skip':g.insure(op==='insure');break;
  case 'bet':g.place(value);break;
  case 'stop':g.stop(Number(value));break;
  case 'next':g.ready();break;
  case 'again':if(g.ready())s.scene==='sl'?g.pull():g.deal();break;
  case 'look':if(!g.playing){around=true;world.roam(true)}break;
  case 'front':(live.on?live:world).face();break;
  case 'seat':around=false;world.roam(false);break;
  case 'pull':
   if(s.scene==='sl'&&s.phase==='result'&&!slotMovie(s)&&!g.busy)g.ready();
   if(s.phase==='ready')g.pull();
   break;
  case 'borrow':case 'repay':case 'bribe':case 'deal':case 'hit':case 'stand':case 'split':case 'double':case 'undo':case 'spin':g[op]();break;
 }
 update()
}
function applyTool(id,skill,data={}){
 dismiss();
 const cue=useTrick(g,id,skill,data);
 update();
 if(cue&&!screen){
  if(id==='remote')$('remoteFilm').hidden=true;
  tricks.play(cue)
 }
}
function pullLever(){if(g.s.phase==='ready')perform('pull');else if(g.s.phase==='result')perform('again')}
const gest=gestures({
 perform,hint,game:()=>g,throwIt,
 touch(x,y){
  if(world?.touring){world.skip();return}
  if(screen||aim||!active||performance.now()<transition)return;
  if(live.on){
   if(live.revealing||live.busy){live.hurry();return}
   const at=live.hit(x,y);
   if(at?.shoe&&g.s.phase==='play')perform('hit');
   else if(at&&'reel' in at&&g.s.phase==='spin')perform('stop:'+at.reel);
   else if(at?.lever||at&&'reel' in at&&g.s.phase==='ready')pullLever();
   else if(at?.person){sound('greet');speak(at.person);update(false)}
   return
  }
  const hit=world.hit(x,y),vip=!hit&&world.tableAt(x,y);
  if(vip){perform(vip==='poker'||vip==='race'?vip:'private:'+vip);return}
  if(hit?.person){sound('greet');speak(hit.person);update(false)}
  else if(hit?.object){g.search(hit.object);update()}
 },
 pan:(dx,dy,first)=>{if(live.on)live.pan(dx,first);else if(!screen&&!aim)world?.pan(dx,dy,first)},
 flick:(dx,dy)=>{if(around){world.release();return}
  if(live.on&&live.scene==='sl'&&!live.revealing&&!screen&&dy>55&&dy>Math.abs(dx)){live.unpan();pullLever();return}
  if(live.on&&!live.revealing&&!screen&&g.s.phase==='play'&&Math.abs(dx)>70&&Math.abs(dx)>1.6*Math.abs(dy)){live.unpan();perform('stand')}},
 drop(value,spot){if(g.choose(value)){if(spot==='deal')g.deal();else g.place(spot,value)}update()},
 use:applyTool
});
function tick(now){
 requestAnimationFrame(tick);
 if(!$('toast').hidden&&now>toastEnd)$('toast').hidden=true;
 if($('toast').hidden&&$('play').classList.contains('hasToast'))$('play').classList.remove('hasToast');
 // Choosing whom to hit holds the ball in the air.
 if(lobOpen&&!lob.hidden){last=now;rowdy();return}
 if(jubilee.active){if(!document.hidden)jubilee.frame(now);last=performance.now();return}
 if(trouble.active){if(!document.hidden)trouble.frame(now);last=performance.now();return}
 if(movies.active||races.active||cards.active){if(!document.hidden)(cards.active?cards:races.active?races:movies).frame(now);return}
 if(!active||document.hidden)return;
 tricks.tick(now);rowdy();
 const dt=clamp((now-last)/1000,0,.32);last=now;
 if(cinema?.active){
  try{
   if(cinema.live&&g.playing){
    g.tick(dt);gest.update(now);
    if(g.events.length)update(false);
    if(now>nextSave){persist();nextSave=now+3000}
   }
   if(cinema.active&&!cinema.tick(dt,g))cut()
  }catch(error){filmError(error);update()}
  return
 }
 if(live.revealing){live.draw(g,now);placeWords();feel.tick(now);if(now>nextSave){persist();nextSave=now+3000}return}
 if(now>talkEnd&&!nextPage())$('words').hidden=true;
 if(actionEnd&&now>actionEnd&&!aim){$('moment').innerHTML='';actionEnd=0}
 if(later&&now>later.at){if(!screen)say(later.id,3.8);later=null}
 if(!paused()&&now>=transition){
  g.tick(dt);if(g.events.length||g.s.end!==null&&screen!=='end')update(false);
  if(cinema?.active)return;
  if(screen==='tool'&&g.requirement(arg))update(false);
  if(g.playing){
   animateTable(g);
   if(g.s.sl&&Math.floor(g.s.age*6)!==lastSlot){lastSlot=Math.floor(g.s.age*6);if(live.on&&live.tick)live.tick();else sound('tick')}
  }
 }
 if(transition>now&&$('play').classList.contains('guided')&&!world.touring)transition=now;
 if(!world?.touring)$('play').classList.remove('guided');
 gest.update(now);feel.tick(now);
 if(!paused()||aim||screen==='notice'){paint(now);placeWords();bearings()}if(screen==='owner')updateOwner();
 if(now>nextSave){persist();nextSave=now+3000}
}
$('table').addEventListener('input',ev=>{
 if(ev.target.id!=='wager'||!active||g.playing)return;
 const n=Number(ev.target.value);if(n<50||n>g.s.chips)return;
 g.s.chosen.bj=n;$('table').querySelector('.betRing b').textContent=fmt(n);
 for(const b of $('table').querySelectorAll('[data-chip]'))b.classList.toggle('selected',+b.dataset.chip===n);
 $('table').querySelector('[data-a="less"]').disabled=n<=50;
 $('table').querySelector('[data-a="more"]').disabled=n>=g.s.chips
});
// During a riot a banner counts it down, and a round of roulette offers a throw.
const banner=document.createElement('div'),lob=document.createElement('div');banner.id='rowdy';lob.id='lob';banner.hidden=lob.hidden=true;$('play').append(banner);$('game').append(lob);
function rowdy(){
 const riot=g.rioting,text=riot?'大乱闘！ 配当1.5倍　残り '+Math.ceil(g.s.riot-g.s.age)+'秒':'';banner.hidden=!riot;if(banner.textContent!==text)banner.textContent=text;
 if(!live.on&&!cinema?.active)marquee(riot?'jack':'');
 const show=!!cinema?.active&&!!cinema.live&&g.playing&&!g.prankBlock&&g.s.chips>=10;lob.hidden=!show;const key=show?String(lobOpen):'';
 if(lob.dataset.k!==key){lob.dataset.k=key;lob.innerHTML=show?'<button data-l="open">いたずら</button><div '+(lobOpen?'':'hidden')+'>'+Object.entries(chars).map(([id,n])=>'<button data-l="'+id+'">'+n+'</button>').join('')+'</div>':''}
}
lob.addEventListener('pointerdown',e=>e.stopPropagation());
lob.addEventListener('click',e=>{e.stopPropagation();const id=e.target.closest('[data-l]')?.dataset.l;if(!id)return;unlock();if(id==='open'){lobOpen=!lobOpen;sound('tap');return}lobOpen=false;g.prank(id,'chip',.8);processEvents(g.flush());if(brewing)unleash()});
// Turned away from the front, one button faces it again, and the signs on the
// floor stay over the places they name.
const frontBtn=document.createElement('div');frontBtn.id='front';frontBtn.hidden=true;frontBtn.innerHTML=btn('front','正面を見る');$('play').append(frontBtn);let drifted=false;
function bearings(){
 if(!around&&!live.on&&g.s.scene==='hall'&&world&&!world.cpu)for(const [k,c] of [['poker','.pokerMark'],['race','.raceMark']]){
  const pin=$('places').querySelector(c);if(!pin)continue;const a=$('places').getBoundingClientRect(),b=$('view').getBoundingClientRect(),[x,y,off]=world.beside(k),w=pin.offsetWidth/2+8;
  pin.style.setProperty('--x',clamp(x*b.width+b.left-a.left,w,a.width-w).toFixed(1)+'px');pin.style.setProperty('--y',(y*b.height+b.top-a.top).toFixed(1)+'px');pin.dataset.off=off
 }
 const turned=!around&&!aim&&!!(live.on?live:world)?.turned;frontBtn.hidden=!turned||live.revealing;
 const floor=turned&&!live.on&&g.s.scene==='hall';if(!floor&&!drifted)return;drifted=floor;const a=$('places').getBoundingClientRect(),b=$('view').getBoundingClientRect();
 for(const pin of $('places').querySelectorAll('.marker:not(.exitMark,.raceMark,.pokerMark)')){
  pin.style.translate=pin.style.visibility='';if(!floor)continue;const x=pin.offsetLeft,y=pin.offsetTop;
  const to=world.drift((x+a.left-b.left)/b.width,(y+a.top-b.top)/b.height);if(!to){pin.style.visibility='hidden';continue}
  pin.style.translate=(to[0]*b.width+b.left-a.left-x).toFixed(1)+'px '+(to[1]*b.height+b.top-a.top-y).toFixed(1)+'px'
 }
}
$('menu').innerHTML=icon('menu');
function refreshMix(id){
 const n=level(id),b=$('mute-'+id);
 b.textContent=n?'オン':'オフ';b.setAttribute('aria-pressed',String(n>0));
 $(id+'-gain').value=n;$(id+'-amount').textContent=n+'%';
 $('sound').innerHTML=icon(audioOn()?'sound':'mute')
}
$('overlay').addEventListener('input',e=>{
 const id=e.target.dataset.mix;
 if(id){setLevel(id,+e.target.value);refreshMix(id)}
});
$('overlay').addEventListener('change',e=>{if(e.target.dataset.mix==='sound')sound('chip')});
document.addEventListener('visibilitychange',()=>{focusAudio(!document.hidden);if(document.hidden)persist();last=performance.now()});
window.addEventListener('pagehide',()=>{persist();focusAudio(false)});
window.addEventListener('pageshow',()=>{focusAudio(!document.hidden);last=performance.now()});
home();requestAnimationFrame(tick);
setTimeout(prepareWorld,320);
