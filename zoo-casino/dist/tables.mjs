import {R,where,rank,suit,total,fmt,signed,toColor,wheelLabel,wheelMotion,symbols,clamp} from './rules.mjs';
import {$,btn,icon,zoneName,coin} from './ui.mjs';
const each=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
// The pay table and Ondas's row show the same drawn symbols as the reels.
const sprite=n=>'<i class="sym" style="background-position:0 '+symbols.indexOf(n)*100/11+'%"></i>';
const tNames={seven:'7',gem:'ダイヤ',bell:'ベル',cherry:'チェリー',lemon:'レモン',bar:'BAR'};
export function card(id,i=0,concealed=false,extra=''){
 const c=concealed?13:id%13,r=concealed?0:Math.floor(id%52/13);
 return '<span class="poker '+extra+'" role="img" aria-label="'+(concealed?'伏せ札':rank(id)+suit(id))+'" style="background-position:'+c*100/13+'% '+r*100/3+'%;--idx:'+i+'"></span>'
}
const rack=(g,values)=>'<div class="rack">'+values.map(v=>btn('chip:'+v,coin(v),'chip '+(v===g.stake?'selected':''),false,'aria-label="'+v+' チップ" data-chip="'+v+'"')).join('')+'</div>';
const roundTitle=(g,hint,override='')=>'<div class="roundHead"><b>'+(g.s.privateTable?'VIP · ':'')+(override||zoneName[g.s.scene])+'</b><span>'+hint+'</span></div>';
const next=(g)=>'<div class="bill"><div><span>'+g.s.result.label+'</span> <b class="'+(g.s.result.net>0?'positive':'')+'">'+signed(g.s.result.net)+'</b></div>'+btn('next','次の勝負 '+icon('arrow'),'primary')+'</div>';
const hand=(cards,name,cls='',hide=false,note='')=>{
 const shown=hide?cards.slice(0,1):cards;
 return '<div class="hand '+cls+'"><div class="handScore">'+name+' <b>'+total(shown)+(hide?' + ?':'')+'</b>'+(note?' <small>'+note+'</small>':'')+'</div><div class="fan" style="--n:'+cards.length+'">'+cards.map((c,i)=>card(c,i,hide&&i===1)).join('')+'</div></div>'
};
function caption(g,title){
 const ready=g.s.phase==='ready',done=g.s.phase==='result';
 return title+(!ready&&!done?'':btn('film','<span aria-hidden="true">▶</span> '+(done?'再生':'試写'),'filmBtn',false,'aria-label="'+(done?'勝負を再生':'演出を試写')+'"'))
}
function blackJack(g){
 const s=g.s,a=s.bj,done=s.phase==='result',insurance=s.phase==='insurance',playing=g.playing,max=g.limit;
 const top=roundTitle(g,a?'残り '+s.shoe.length+' 枚　'+(s.buff.fake?'偽チップ':'賭け '+fmt(a.hands.reduce((v,h)=>v+h.bet,0))):'50〜上限なし　5分',caption(g,'BLACKJACK'));
 const shoe=btn('hit',card(0,0,true)+'<span>'+(g.topHint()?'次は '+g.topHint():'ヒット')+'</span>','shoe '+(g.topHint()?'glow':''),!playing||insurance,'aria-label="山札を引く"');
 if(!a){
  const amount=Math.max(50,Math.min(g.stake,max));
  return top+'<div class="bjWait"><div class="feltPrint"><small>♠　<span>♥</span>　♣　<span>♦</span></small><strong>BLACKJACK</strong><em>PAYS 3 TO 2</em></div><div class="betZone">'+
   btn('deal','<small>'+(s.buff.fake?'偽チップ':'賭ける')+'</small><b>'+fmt(g.stake)+'</b>','betRing',false,'data-drop="deal"')+
   '</div>'+shoe+'<div class="wager"><input type="range" aria-label="賭け金" id="wager" min="50" max="'+Math.max(50,max)+'" value="'+amount+'" step="1">'+btn('all','全額','all',max<50)+'</div><div class="prompt">チップを円にドラッグするか、賭けるをタップ</div></div>'+
   '<div class="bjRack">'+btn('less','−','smallDisk',g.stake<=50,'aria-label="50減らす"')+rack(g,[50,100,500,1000])+btn('more','＋','smallDisk',g.stake>=max,'aria-label="50増やす"')+'</div>'
 }
 const dealer=hand(a.dealer,'ガルおじ','dealer',!done&&!a.peek,a.peek&&!done?'鏡':'');
 const rival=hand(a.rival,'オンダス','rival');
 const player=a.hands.map((h,i)=>hand(h.cards,a.hands.length===1?'自分':'手札 '+(i+1),(i===a.active&&playing?'active ':'')+(a.hands.length===2?'half ':''),false,a.hands.length>1?h.name||'':'' )).join('');
 let bottom=done?next(g):insurance?'<div class="insurance"><span>保険をかける？</span>'+btn('skip','パス')+btn('insure','保険 '+Math.floor(g.hand.bet/2),'primary',s.chips<Math.floor(g.hand.bet/2))+'</div>':
  '<div class="act">'+btn('stand','スタンド','stand')+btn('double',coin(100)+'ダブル','double',!g.canDouble,'data-double="yes"')+(g.canSplit?btn('split','分ける',''):btn('hit','ヒット','primary'))+'</div>';
 return top+'<div class="dealrow">'+rival+dealer+(done?'<div class="dealerFinal">'+(a.insurance?'保険<br>'+a.insurance:'')+'</div>':shoe)+'</div>'+
  '<div class="sweep" data-swipe="stand">'+player+'</div>'+
  (!done&&!insurance?'<div class="prompt">札を横に払うとスタンド'+(g.canDouble?' ・ チップを上へ押すとダブル':'')+'</div>':'')+bottom
}
function roulette(g){
 const s=g.s,a=s.rl,done=s.phase==='result';
 if(!a){
  function spot(k,label,cls){
   const n=g.on(k);
   return btn('bet:'+k,'<span>'+label+'</span>'+(n?'<b>'+n+'</b>':''),'spot '+cls+(n?' placed':''),false,'data-bet="'+k+'" aria-label="'+label+(n?' に '+n:'')+'"')
  }
  const outside=['red','black','even','odd','low','high'];
  return roundTitle(g,'合計 '+fmt(g.sum)+' / '+fmt(g.limit)+'　'+'8分',caption(g,'ROULETTE'))+
   '<div class="layout">'+spot(0,'0','zero')+'<div class="grid36">'+each(36,i=>spot(i+1,i+1,toColor(i+1)))+'</div>'+
   '<div class="grid6">'+outside.map(k=>spot(k,wheelLabel(k),k)).join('')+'</div><div class="dozens">'+each(3,i=>spot('d'+(i+1),wheelLabel('d'+(i+1)),'dozen'))+'</div></div>'+
   '<div class="rouletteRack">'+rack(g,s.privateTable?[50,100,500,1000]:[10,50,100,500])+btn('undo',icon('undo'),'undo',!g.sum,'aria-label="一つ戻す"')+btn('spin','回す','primary',!g.sum)+'</div>'+
   '<div class="prompt">'+(s.tilt!==null?'傾斜 '+s.tilt+' 周辺　':s.buff.fake?'偽チップ　':s.buff.magnet?'磁石 '+wheelLabel(s.buff.magnet)+'　':s.privateTable?'1か所 '+fmt(g.spotLimit)+'まで　':'ドラッグで配置　')+'外枠 2倍 ・ 下段 3倍 ・ 数字 36倍</div>'
 }
 const summary=a.bets.map(b=>wheelLabel(b.k)+'×'+b.amount).join('　');
 return roundTitle(g,done?'払戻し '+fmt(s.result.gross):'賭け '+fmt(g.sum)+'　受付終了',caption(g,'ROULETTE'))+
  '<div class="wheelArea"><canvas id="wheel" aria-label="3Dルーレット"></canvas><div class="wheelNote">'+(a.field?'誘導中　':'')+'オンダス '+wheelLabel(a.rival)+'</div></div>'+
  '<div class="betLog">'+summary+'</div>'+(done?next(g):'<div class="rotation"><i id="remaining"></i>'+(s.bag.remote?btn('tool:remote','電磁石リモコン','primary'):'ボールが回転中')+'</div>')
}
// Losses, refunds and empty free spins settle directly on the reels.
export const slotMovie=s=>!!s.result?.grid&&s.result.net>0;
function slots(g){
 const s=g.s,a=s.sl,done=s.phase==='result',spin=s.phase==='spin',hot=s.hot||a?.hot;
 const status=s.buff.thread?'糸付きコイン':s.buff.prism||a?.prism?'虹のコイン':s.buff.fake?'偽チップ':hot?'最高設定 ×'+s.hot:'横3ライン　2分';
 const quick=done&&!slotMovie(s);
 const film=spin||quick?'':btn('film','<span aria-hidden="true">▶</span> '+(done?'もう一度見る':'大当たり演出'),'filmBtn');
 return roundTitle(g,status, 'SLOTS'+film)+
  '<div class="slotBody '+(!quick&&(a?.prism||s.buff.prism)?'rainbow':'')+'"><div class="bronze"><div class="jackTitle"><i></i>JACKPOT<i></i></div>'+
  '<div class="windows"><div class="slotGlass">'+each(3,i=>{
   const stop=spin&&a.stops[i]!==null;
   const row=done&&s.result.grid?.[1];
   const cherry=row&&row[i]==='cherry'&&s.result.wins[1]&&!row.every(v=>v==='cherry');
   return btn('stop:'+i,'<span class="strip" id="strip'+i+'"></span><i></i>','reel '+(stop?'stopped':cherry?'cherryPaid':''),!spin||stop,'aria-label="リール '+(i+1)+(stop||done?' '+tNames[symbols[a.stops[i]]]:' を止める')+'"')
  })+'<div class="lines" aria-hidden="true">'+each(3,j=>{
   const row=done&&s.result.grid?.[j];
   const triple=row&&s.result.wins[j]&&row.every(v=>v===row[0]);
   return '<div class="payline'+(triple?' paid':'')+'"></div>'
  })+'</div></div></div>'+
  '<div class="pays">'+[['seven',100],['bar',50],['gem',20],['bell',15],['lemon',10],['cherry',10]].map(([n,x])=>'<span>'+sprite(n)+'<b>×'+x+'</b></span>').join('')+'</div></div>'+
  btn('pull','<div class="pin"><i id="knob"></i></div><b>↓</b>','lever',s.phase!=='ready'&&!quick,'data-lever="pull" aria-label="レバーを引く"')+'</div>'+
  '<div class="prompt">'+(quick&&!s.result.rivalWin?'レバーで再挑戦　・　同じ賭け金 '+g.stake:spin?'リールをタップして止める 　'+(3-a.seq.length)+'つ残り':done?'オンダス　'+a.rival.map(v=>sprite(symbols[v])).join('')+(s.result.rivalWin?'　大当たり！':''):'賭け金を選んで、右のレバーを下へ引く')+'</div>'+
  (done?next(g):'<div class="stakes"><b>BET</b>'+R.slotBets.map(n=>btn('chip:'+n,String(n),g.stake===n?'selected':'',spin)).join('')+(spin?'<span id="counter"></span>':'<span>1 回</span>')+'</div>')
}
export function drawTable(g){
 const loc=g.s.scene,t=$('table'),table={bj:blackJack,rl:roulette,sl:slots}[loc];
 t.hidden=!table;$('play').classList.toggle('seated',!!table);
 if(!table){t.innerHTML='';return}
 t.className=loc+(g.s.privateTable?' vip':'');t.innerHTML='<div class="desk">'+table(g)+'</div>';animateTable(g)
}
export function animateTable(g){
 const s=g.s;
 if(s.scene==='sl'){
  for(let i=0;i<3;i++){
   const strip=$('strip'+i);if(!strip)continue;
   const pos=g.reel(i);strip.style.transform='translate3d(0,'+((-11-pos)*100/36)+'%,0)'
  }
  if(s.sl&&$('counter'))$('counter').textContent=Math.ceil(clamp(R.slotDuration-s.age+s.sl.start,0,15))+'秒'
 }
 if(s.scene==='rl'&&s.rl&&$('remaining'))$('remaining').style.transform='scaleX('+(1-wheelMotion(s.rl,s.age).t)+')'
}
