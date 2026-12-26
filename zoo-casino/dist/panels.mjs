import {temper} from './ruckus.mjs';
import {R,spots,gear,endNames,endQuotes,endingCond,endingHint,menu,where,clock,fmt,times,riskLabel,route,rank,suit} from './rules.mjs';
import {btn,icon,titleLabel,chars,zoneName,short} from './ui.mjs';
import {lines,epilogues} from './lines.mjs';
import {swipes,finger} from './easy-tools.mjs';
import {level} from './audio.mjs';
import {card} from './tables.mjs';
export const line=id=>'<div class="line"><b>'+lines[id][0]+'</b>'+lines[id][1]+'</div>';
const small=(s,cls='')=>'<p class="note '+cls+'">'+s+'</p>';
const badge=(v,cls='')=>'<span class="tag '+cls+'">'+v+'</span>';
const action=(a,label,note='',disabled=false,cls='')=>btn(a,'<span>'+label+(note?'<small>'+note+'</small>':'')+'</span>'+icon('arrow'),'row '+cls,disabled);
const pair=(no,yes,left='閉じる',right='決める')=>'<div class="pair">'+btn(no,left)+btn(yes,right,'primary')+'</div>';
const closeBtn=btn('dismiss',icon('x'),'close',false,'aria-label="閉じる"');
function pane(en,title,html,canClose=true,cls=''){
 return '<section class="panel '+cls+'" role="dialog" aria-label="'+title+'"><div class="pHead">'+titleLabel(en,title)+(canClose?closeBtn:'')+'</div><div class="body">'+html+'</div></section>'
}
function summary(g){
 const s=g.s;return '<div class="metrics">'+[[fmt(s.chips),'チップ'],[clock(s.time),'時刻'],[s.rounds,'勝負'],[s.finds+'/12','道具']].map(([v,l])=>'<div><b>'+v+'</b><small>'+l+'</small></div>').join('')+'</div>'
}
function notice(g){
 const s=g.s,n=s.notices[0],t=n.type;
 const title={loan:'オンダスの貸し付け',vip:'VIPルームが開いた',goal:'目標達成',legend:'伝説の夜',caught:'見つかった！',witness:'分け前の要求'}[t];
 let body=line(n.id);
 if(t==='caught'){
  const consequence=['道具没収 ・ この卓は30分間利用禁止 ・ 怒り＋1','賭け金 '+fmt(n.fee)+' と罰金 '+fmt(n.fine)+' を没収 ・ 怒り＋2','チップ '+fmt(n.fine)+' を没収 ・ 警戒30分 ・ 怒り＋3',n.smoke?'煙幕玉で回避 ・ 怒り＋3':'伝説級の発覚で即出禁'][n.level];
  body='<div class="incident">'+n.reason+'</div>'+body+small(consequence)+(s.end!==null?small('この夜はここまで','danger'):'')+btn('respond:1','確認','primary full');
 }else{
  if(t==='loan')body+=small('借りると ＋500。退店までに利息込みで600を返済。未返済のまま夜を終えると専用の結末へ。');
  if(t==='vip')body+=small('ルーレットは1か所2,000、合計4,000まで。ブラックジャックはどの卓でも全額賭けられます。');
  if(t==='goal'||t==='legend')body+=summary(g)+(s.debt?small('未返済のチップ '+s.debt+' があります','danger'):'');
  if(t==='witness')body+=small('渡さなければ怒り＋1');
  body+=pair('respond:0','respond:1',...({loan:['断る','500 借りる'],vip:['ここに残る','VIPへ'],goal:['続ける','帰る'],legend:['続ける','帰る'],witness:['断る',n.cost+' 渡す']})[t])
 }
 return pane(t==='caught'?'CAUGHT':'MIDNIGHT',title,body,false,t==='caught'?'caught':'')
}
function endDetail(n){
 return '<div class="endSeal">♠</div>'+small(endingCond[n],'endCondition')+(epilogues[n]?'<p class="epilogue">'+epilogues[n]+'</p>':'')+endQuotes[n].map(line).join('')
}
// Drinks still at work: a sign for the bar on top, and words for the list.
export function sips(g){
 const s=g.s;return [s.awake>0&&['☕','コーヒー 残り'+s.awake+'分'],s.sour>s.time&&['🍋','レモンサワー 残り'+(s.sour-s.time)+'分'],s.milk&&['🥛','ホットミルク 次の負けまで']].filter(Boolean)
}
function gearPanel(g){
 const s=g.s,ids=Object.keys(gear).filter(i=>s.bag[i]).sort((a,b)=>!!g.requirement(a)-!!g.requirement(b));
 const active=[s.tilt!==null?'傾斜 '+s.tilt+' 周辺':'',s.hot?'最高設定 残り'+s.hot+'回':'',s.wobble>s.time?'特製ドリンク 残り'+(s.wobble-s.time)+'分':'',...sips(g).map(([,t])=>t),s.marks.length?'蛍光印 '+s.marks.join('・'):'',...Object.keys(s.buff).filter(k=>gear[k]).map(k=>gear[k][0])].filter(Boolean);
 return pane('INVENTORY','道具　'+ids.length, (active.length?small('効果中　'+active.join(' ／ '),'activeFx'):'')+
  (!ids.length?small('移動した先で、光る物を直接タッチすると道具が見つかります。'):
  ids.map(id=>{
   const [label,kind,risk,desc]=gear[id],why=g.requirement(id);
   return action('tool:'+id,label+(s.bag[id]>1?' ×'+s.bag[id]:'')+' '+badge(id==='smoke'?'自動':riskLabel[risk],'lv'+risk),desc+'<br><em>'+(id==='smoke'?gear[id][4]:why||'今使える　'+gear[id][4])+'</em>',!!why,why?'unavailable':'')
  }).join('')))
}
function toolTask(g,id){
 const [label,,risk,,hint]=gear[id],dir=swipes[id];
 const prop='<span class="prop" id="token"></span>';
 const tap=(a,title,html,cls='')=>btn('apply:'+a,html,'bare touchItem '+cls,false,'aria-label="'+title+'"');
 let content='';
 if(dir){
  const end=id==='screw'?g.mostBet(true):id==='key'?'★':'';
  content='<div class="track '+dir+'"><i class="path"></i><span aria-hidden="true" class="goal">'+end+'</span>'+prop+finger+'</div>';
 }else if(id==='swap'){
  content='<div class="targets cards'+(g.hand.cards.length>=6?' many':'')+'">'+g.hand.cards.map((v,i)=>tap(i,'交換 '+rank(v)+suit(v),card(v),'chooseCard')).join('')+'</div>'+finger
 }else if(id==='magnet'){
  content='<div class="targets">'+['red','black'].filter(k=>g.on(k)).map(k=>tap(k,k==='red'?'赤':'黒',k==='red'?'赤':'黒','colour '+k)).join('')+'</div>'+finger
 }else if(id==='pen'){
  content=tap('go',hint,card(g.markTarget),'chooseCard')+finger
 }else{
  content=tap('go',hint,prop,'useProp')+finger
 }
 const pad='<div class="touchPad '+id+(dir?' slide':' press')+'" id="pad" '+(dir?'data-task="'+id+'"':'')+'>'+content+'</div>';
 return pane('危険度　'+riskLabel[risk],label,'<p aria-live="polite" class="instruction" id="taskHint">'+hint+'</p>'+pad,true,'skill')
}
export function panel(g,name,arg,record,pick,sound){
 const again=n=>n>7&&pick?btn('rematch',record.includes(Number(n))?'もう一度、対決する':'ガルおじに挑む','full'):'';
 const s=g.s;
 switch(name){
  case 'notice':return notice(g);
  case 'end':{
   const n=s.end;
   return pane('END　'+String(n+1).padStart(2,'0')+' / '+endNames.length,endNames[n],endDetail(n)+summary(g)+btn('title','タイトルへ','primary full'),false,'ending')
  }
  // He is waiting outside, whichever of the two big wins you left with.
  case 'duel':return pane('LAST DUEL','ガルおじとの最終対決','<div class="endSeal">♠</div>'+small('全額をかけた、1対1のポーカー','endCondition')+'<p class="epilogue">あなたの '+fmt(s.chips)+' と、ガルおじの '+fmt(s.chips)+'。相手のチップを全部奪ったほうの勝ちです。</p>'+small('断っても、いまのエンディングは記録に残ります。あとから「エンディング」の一覧で挑むこともできます。')+pair('refuse','face','帰る','受けて立つ'),false,'ending');
  case 'list':return pane('COLLECTION','エンディング　'+record.length+' / '+endNames.length,'<div class="collection">'+endNames.map((name,n)=>btn('detail:'+n,'<b>'+String(n+1).padStart(2,'0')+'</b><span>'+(record.includes(n)?name:'？？？')+'</span>'+icon(record.includes(n)?'arrow':'lock'),'row'+(record.includes(n)?'':' shut'))).join('')+'</div>'+small('「？？？」をタップすると、開放のヒントが見られます。'));
  case 'detail':if(!record.includes(Number(arg)))return pane('END　'+String(Number(arg)+1).padStart(2,'0'),'？？？','<div class="endSeal">？</div>'+small('開放のヒント','endCondition')+'<p class="epilogue">'+endingHint[arg]+'</p>'+again(arg)+btn('list','一覧に戻る','full'));
   return pane('END　'+String(Number(arg)+1).padStart(2,'0'),endNames[arg],endDetail(Number(arg))+btn('movie:'+arg,'ムービーを見る','primary full')+again(arg)+btn('list','一覧に戻る','full'));
  case 'help':return pane('HOW TO PLAY','遊び方',[
    ['21時から深夜1時まで','持ちチップは1,000。5,000に増やして帰れば大儲け。10,000を超えると伝説に。チップはゲーム内スコアです。'],
    ['移動と探索','行き先をタップして着席。背景をなぞって見回せます。着いたら光る物に直接タッチ。赤い光は発覚の危険があります。「フロア」で入口に戻れます。1か所3分、待機中も時間は進みます。'],
    ['ブラックジャック　5分','21を超えずにディーラーのガルおじより大きい点を目指します。50から手持ち全額まで。よそ見や居眠りが道具を使うチャンス。Aは1または11、絵札は10。チップを中央にドラッグして開始。山札をタップでヒット、手札を横に払ってスタンド、ダブルのチップを上へ押して倍賭け。ペアは分割できます。保険は相手の最初の2枚が21の時に3倍返し。'],
    ['ルーレット　8分','チップをドラッグするか、額を選んで盤面をタップ。赤黒などは2倍、下段は3倍、数字は36倍。0は数字一点のみ有効。1か所500まで。'],
    ['スロット　2分','右のレバーを下げ、各リールをタップして止めます。上・中・下の横3ラインで判定し、揃った段の配当を合算します。時々1コマ滑ります。7なら100倍、BARは50倍、ダイヤ20倍、ベル15倍、レモンとチェリー10倍。中央段はチェリー1個で半分、2個で賭け金が戻ります。'],
    ['動物レース　10分','フロアの「動物レース」から。走者をタップして様子を見て、50から500を賭けます。単勝は1着、連勝は1着と2着の組み合わせを当てます。しぐさは正直ですが、セリフは人によります。レース中に1回だけ、応援かヤジが使えます。応援は最後の直線がいちばん効き、早すぎるとバテます。ヤジは相手によって逆効果になり、審判に見つかると罰金です。途中で閉じたレースは中止になり、賭け金が戻ります。'],
    ['ポーカー　5分','フロアの「ポーカー」から。座るたびに、ちがう3人が相手です。遊び方は席で選べます。ファイブカードドローは手札5枚。1回だけ、いらないカードを好きな枚数交換します。テキサスホールデムは手札2枚。場に3枚、1枚、1枚と開くカードと合わせて、いちばん強い5枚を作ります。どちらも役が強い人の勝ちで、全員を降ろしても勝てます。1局1,000まで、VIPルームは5,000まで。しぐさとセリフに、強い手とブラフの癖が出ます。1局に1回、相手をじっと見るとしぐさの意味が分かります。手札ものぞけますが、配り役に見つかるとその局は没収、怒り＋1。交換や場のカードの前に降りると2分だけ進みます。'],
    ['道具と視線','ガルおじの視線を見て、光る物をタップするか、指の動きに合わせてひと払い。不在は安全で、ガン見はほぼ発覚。発覚で勝ち分が無効になり、怒り5か伝説級の発覚で出禁。煙幕玉だけは自動で発動します。'],
    ['会話といたずら','キャラをタッチして話します。オンダスに触れると取引もできます。長押しでチップやグラスを投げられます。遠くに投げるとガルおじがよそ見します。当てた相手によって起きることが違います。45秒以内に続けて当てると騒ぎが大きくなり、4つで大乱闘。45秒間は誰にも見られず、儲けは1.5倍（上乗せは500まで）です。勝負中も1回だけ投げられますが、必ず怒りが1つ増えます。オンダスに3回当てると、無事では済みません。'],
    ['記録','進行はこのブラウザに自動保存。メニューから一時中断や退店ができます。']
   ].map(([t,x])=>'<h3>'+t+'</h3>'+small(x)).join('')+btn('dismiss','閉じる','primary full'));
  case 'restart':return pane('NEW NIGHT','新しい夜を始めますか？',small('中断した夜の進行はリセットされます。エンディングの記録は残ります。')+pair('dismiss','fresh','戻る','始める'));
  case 'audio':return pane('SOUND','サウンド設定',
   [['music','BGM'],['sound','効果音']].map(([id,label])=>{
    const n=level(id);
    return '<div class="mixRow"><label for="'+id+'-gain">'+label+'</label><output id="'+id+'-amount">'+n+'%</output>'+
     btn('mute:'+id,n?'オン':'オフ','bare switch',false,'id="mute-'+id+'" aria-pressed="'+!!n+'" aria-label="'+label+'を切り替える"')+
     '<input type="range" min="0" max="100" value="'+n+'" data-mix="'+id+'" id="'+id+'-gain"></div>'
   }).join('')+btn('dismiss','決定','primary full'));
  case 'menu':return pane('PAUSE','メニュー',summary(g)+action('help','遊び方')+action('sound','サウンド設定','BGM　'+level('music')+'%　　効果音　'+level('sound')+'%')+action('title','中断してタイトルへ','この端末で続きから遊べます')+action('leave','退店して結果を見る',g.playing?'勝負を終えると退店できます':s.debt?'未返済　'+s.debt:'',g.playing)+btn('dismiss','ゲームに戻る','primary full'));
  case 'leave':return pane('CHECK OUT','今夜はここで帰りますか？',summary(g)+(s.debt?small('借りたチップが残っています。','danger'):'')+pair('dismiss','finish','まだ遊ぶ','帰る'));
  case 'owner':return pane('OWNER',g.seated?'ディーラーの視線':'ガルおじの巡回','<div class="ownerBox"><canvas id="profile" width="128" height="128"></canvas><div><strong id="state"></strong><p id="location"></p></div></div>'+small(g.seated?'全卓のディーラーはガルおじ。ブラックジャックでは時々居眠りします。':'バー → BJ卓 → ルーレット → スロット → 入口')+small('不在は安全。よそ見、横目、ガン見の順に発覚しやすくなります。怒り5で出禁。')+btn('dismiss','戻る','full primary'));
  case 'tools':return gearPanel(g);
  case 'tool':return toolTask(g,arg);
  case 'ondas':return pane('ONDAS','オンダス',line(s.lastLine)+
   action('decoy','オンダスに囮を頼む',g.price+' チップ ・ 14秒間引きつける',g.playing||s.chips<=g.price)+
   (s.debt?action('repay','オンダスに返す',s.debt+' チップ ・ 利息込み',g.playing||s.chips<s.debt):s.borrowed?'':action('borrow','オンダスから借りる','手持ちが100未満の時に500借りる。返済は600。',g.playing||s.chips>=100)));
  case 'arrow':return pane('BLACKJACK','矢印',line(s.lastLine)+action('bribe','矢印に賄賂を渡す','150 チップ ・ BJで配り直し',s.phase!=='play'||!s.bj||s.bj.bribe||s.chips<R.bribe));
  case 'bar':return pane('LOUNGE BAR','ドリンク注文',line(3)+Object.entries(menu).map(([id,[label,,desc]])=>{const why=g.drinkBlock(id);return action('sip:'+id,label+' '+badge(g.drinkPrice(id)+' チップ'),desc+(why?'<br><em>'+why+'</em>':''),!!why,why?'unavailable':'')}).join('')+
   action('drink:me','持ち帰りの水割り '+badge('50 チップ'),'「いたずら」で浴びせられる。所持 '+s.drinks+' 杯',s.chips<=50)+action('drink:ondas','オンダスにおごる '+badge('50 チップ'),'スロットで大当たりしやすくなり、騒ぎでガルおじの目がそれる。',s.drunk||s.chips<=50));
  case 'vip':return pane('VIP ROOM','専用の卓',line(137)+action('private:bj','ブラックジャック','上限なし')+action('private:rl','ルーレット','1か所 2,000、合計 4,000まで')+action('poker','ポーカー','1局 5,000まで'));
  case 'go':{
   const here=s.scene+(s.privateTable?'*':''),row=(id,key,label,desc)=>here===key?'':action(id,label,desc);
   return pane('MOVE','どこへ行く？',row('private:rl','rl*','VIP ルーレット','1か所 2,000、合計 4,000まで')+row('private:bj','bj*','VIP ブラックジャック','上限なし')+action('poker','VIP ポーカー','1局 5,000まで')+row('move:vip','vip','VIPルーム','部屋にもどる')+row('move:sl','sl','スロット','一般フロア')+row('move:bar','bar','バー','飲み物で一息')+row('move:hall','hall','フロア','ポーカー、動物レース、ほかの台、出口'))}
  case 'prank':return pane('AFTER HOURS','いたずら',small(g.playing?'この勝負で1回だけ投げられます。勝負中は必ず見つかり、怒り＋1。台が揺れると、勝負の流れも変わります。':'投げる物を選んでから相手を狙います。続けて4つ当てると、45秒間の大乱闘。誰にも見られず、儲けは1.5倍です。')+action('aim:chip','チップ','10 チップ',s.chips<=10)+action('aim:glass','空のグラス','残り '+s.glasses+' 個',!s.glasses)+action('aim:drink','ドリンクをかける','残り '+s.drinks+' 杯 ・ バーで注文',!s.drinks));
  case 'aim':return pane('TARGET','どこに投げる？',(g.playing?small({bj:'ガルおじに当てると、ひるんで伏せ札が見えます。',rl:'誰に当てても、玉の行き先が変わります。',sl:'誰に当てても、リールがそろいやすくなります。'}[s.scene]||''):'')+'<div class="charGrid temper">'+Object.entries(chars).map(([id,n])=>btn('target:'+id,'<b>'+n+'</b><small>'+temper[id]+'</small>')).join('')+'</div>'+action('target:far','人のいない遠くへ','ガルおじの注意をそらす'));
  default:return ''
 }
}
