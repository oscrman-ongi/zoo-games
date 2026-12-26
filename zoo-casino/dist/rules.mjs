// Chips are local fictional scores.
export const R=Object.freeze({
 open:1260,night:240,goal:5000,legend:10000,vip:2500,initial:1000,
 minutes:{bj:5,rl:8,sl:2,race:10,poker:5,fold:2,search:3},idle:4.5,rlMax:[1000,4000],perSpot:[500,2000],slotBets:[10,30,50],
 cut:73,slip:.105,step:[185,184,187],slotDuration:14.2,spinDuration:6.2,
 loan:500,repay:600,decoy:100,bribe:150,decoySeconds:14,risks:[0,.05,.15,.3],ban:30,drunk:43
});
export const where={hall:'フロア',bj:'ブラックジャック',rl:'ルーレット',sl:'スロット',bar:'バー',wc:'お手洗い',vip:'VIPルーム'};
export const times=['不在','よそ見','横目','ガン見'],riskLabel=['小','中','大','伝説'],route=['bar','bj','rl','sl','hall'];
export const symbols=['seven','lemon','bell','bar','cherry','gem','bell','lemon','cherry','bar','gem','cherry'];
export const pays={seven:100,bar:50,bell:15,lemon:10,cherry:10,gem:20};
export const spots={
 hall:[['rug','絨毯の縁'],['bench','入口のベンチ'],['coat','ガルおじの上着',3]],
 bj:[['chair','椅子の裏'],['shoe','卓の下'],['rail','ひじ掛け']],
 rl:[['base','卓の脚'],['rim','盤の下'],['tray','チップ置き場']],
 sl:[['slot','台の下'],['coin','受け皿'],['edge','隣の台の隙間']],
 bar:[['counter','カウンター裏',2],['shelf','ボトルの棚'],['cloth','コースター']],
 wc:[['tank','タンク裏'],['sink','洗面台'],['door','扉の隙間']],
 vip:[['seat','ソファの隙間'],['lobby','飾り棚'],['desk','サイドテーブル']]
};
export const gear={
 thread:['糸付きコイン','sl',0,'次の1回が無料。成功すれば繰り返し使える。','上にスワイプ','↑',106],
 prism:['ハックコイン','sl',1,'次の1回が当たりやすくなる。音に注意。','虹のコインをタップ','◉',107],
 key:['設定キー','sl',3,'最高設定が7回続く。近くにいると危険。','右にスワイプ','⚿',108],
 pen:['蛍光マーキングペン','bj',0,'印をつけた絵札が山札の上に来ると光る。','絵札をタップ','✎',53],
 mirror:['ミラー付きチップ','bj',1,'ディーラーの伏せ札が映る。','鏡をタップ','◒',109],
 swap:['仕込みカード','bj',3,'手札1枚を交換して21に近づける。','交換する札をタップ','♠',110],
 magnet:['磁石チップ','rl',0,'賭けた色に玉を引き寄せる。','引き寄せたい色をタップ','◍',48],
 remote:['電磁石リモコン','rl',2,'回転中に一度だけ、最大の賭け先に玉を誘導。','タップで玉を誘導','ϟ',112],
 screw:['傾斜ネジ','rl',3,'一番多く賭けた数字の周りに一晩中傾く。','左にスワイプ','✣',48],
 fake:['偽チップ','all',1,'次の基本の賭けが無料。勝つと本物になる。','チップをタップ','◆',111],
 drink:['特製ドリンク','all',2,'43分間、ガルおじの警戒がゆるむ。','右にスワイプ','♧',111],
 smoke:['煙幕玉','all',0,'伝説級の発覚を一度だけ回避。怒りは3増える。','操作不要・自動発動','☁',48]
};
// What the bar serves, and why anyone would order it.
export const menu={
 coffee:['ブラックコーヒー',60,'目がさえて、時計の進みが30分間、半分になる。'],
 sour:['レモンサワー',80,'40分間、勝つと儲けが1割増える。1回300まで。'],
 milk:['ホットミルク',60,'次に負けた時、負け分の半分が戻る。300まで。'],
 sake:['熱燗をガルおじに',120,'機嫌が直って、怒りが1つ減る。頼むたびに値上がり。']
};
export const caughtText={thread:'糸がキラリと光った',prism:'投入口からエラー音が響いた',key:'黄金の鍵が赤く光った',pen:'印がシャンデリアに照らされた',mirror:'鏡にガルおじの目が映った',swap:'同じ札が2枚並んだ',magnet:'球がチップにくっついた',remote:'盤面が大きく唸った',screw:'テーブルが傾いて球が転がった',fake:'かじったチップはチョコだった',drink:'特製ドリンクが泡を吹いた',coat:'ポケットに手を伸ばした瞬間に気づかれた',counter:'カウンター裏でボトルを鳴らした'};
export const endNames=['伝説','大儲け','ちょい勝ち','負け越し','破産','出禁','オンダスブチギレ','借金地獄','夜明けの勝負師','昭和の意地'];
export const endQuotes=[[144,145],[146,147],[148,149],[150,151],[152,153],[154,155],[156,157],[134,153],[215,216],[217,218]];
// Shown for endings not reached yet: a nudge, not the answer in numbers.
export const endingHint=['目標のさらに倍を稼いで、堂々と帰る','目標のチップを貯めて帰る','入店した時より減らさずに、ほどほどで帰る','入店した時より減ったまま、とぼとぼ帰る','チップを使い切って、誰にも頼らない','ガルおじを本気で怒らせる。大きなイカサマは特に危ない','オンダスにしつこく物を投げつける','オンダスに借りたまま、夜を終える','目標のチップを持って店を出ると、呼び止める者がいる。その勝負に勝つ','目標のチップを持って店を出ると、呼び止める者がいる。その勝負に負ける'];
export const endingCond=['10,000を超えて退店','5,000以上で退店','1,000〜4,999で退店','1〜999で退店','手持ちが尽きた','怒りが最大、または伝説級で発覚','オンダスへのいたずら3回','借りたチップが残った','ガルおじとの最終対決に勝利','ガルおじとの最終対決に敗北'];
export const redNumbers=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
export const order=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
export const outside={red:'赤',black:'黒',even:'偶数',odd:'奇数',low:'1–18',high:'19–36',d1:'1–12',d2:'13–24',d3:'25–36'};
export const toColor=n=>n===0?'green':redNumbers.includes(n)?'red':'black';
export const wheelLabel=k=>outside[k]??String(k),mult=k=>k in outside?k[0]==='d'?3:2:36;
export function hits(k,n){
 if(!(k in outside))return Number(k)===n;
 if(n===0)return false;
 if(k==='red'||k==='black')return k===toColor(n);
 if(k==='odd'||k==='even')return n%2===(k==='odd'?1:0);
 if(k==='low'||k==='high')return k==='low'?n<=18:n>=19;
 return parseInt(k.slice(1))===Math.ceil(n/12);
}
export const ranks=['A','2','3','4','5','6','7','8','9','10','J','Q','K'],suits=['♠','♥','♣','♦'];
export const rank=c=>ranks[c%13],suit=c=>suits[Math.floor(c%52/13)],value=c=>Math.min(c%13+1,10);
export function total(cards){let n=cards.reduce((v,c)=>v+value(c),0);return n<=11&&cards.some(c=>c%13===0)?n+10:n}
export const bj=cards=>cards.length===2&&total(cards)===21;
export function payout(row,wager){
 const [a,b,c]=row;if(a===b&&b===c)return pays[a]*wager;
 const cherries=row.filter(x=>x==='cherry').length;return cherries>=2?wager:cherries?wager/2:0;
}
// One wager covers all three horizontal rows. Only the middle row pays single cherries.
export function slotLines(stops,wager){
 const grid=[-1,0,1].map(delta=>stops.map(n=>symbols[(n+delta+symbols.length)%symbols.length]));
 const wins=grid.map((row,i)=>i===1||row.every(v=>v===row[0])?payout(row,wager):0);
 return {grid,wins,gross:wins.reduce((a,b)=>a+b,0)}
}
export const clock=min=>[Math.floor((R.open+min)/60)%24,Math.floor(min)%60].map(n=>String(n).padStart(2,'0')).join(':');
export const fmt=n=>n.toLocaleString('ja-JP'),signed=n=>(n>0?'+':'')+fmt(n);
export const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(h,v));
export function wheelMotion(a,age,done=false){
 const t=done?1:clamp((age-a.start)/R.spinDuration),easing=x=>x*(2-x),n=order.indexOf(a.target)*360/37;
 const shift=a.redirect,u=shift?clamp((t-shift.at)/(1-shift.at)):t,start=shift?.turn??0;
 const distance=shift?(360-((start+n)%360))+(shift.at<.53?360:0):1080+(360-n)%360;
 return {turn:start+distance*easing(u),ball:-1440*easing(t),t,drop:clamp((t-.65)/.34),bounce:Math.sin(t*133)*(t>.73&&t<1?(1-t)*9:0)}
}
