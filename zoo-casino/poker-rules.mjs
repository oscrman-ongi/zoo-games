// Two games for four at one table. Five-card draw: bet, change cards once, bet
// again; h.board is null. Texas hold'em: two cards each, five in the middle, four
// rounds of betting. Nothing here waits: a hand moves only when act(), trade() or
// deal() is called, so the table film and the tests share one game.
const {floor,min,max,abs}=Math;
export const POKER={floor:{sb:10,bb:20,cap:1000,purse:1500,least:100},vip:{sb:50,bb:100,cap:5000,purse:7500,least:500},raises:3,rake:.05};
export const handNames=['ハイカード','ワンペア','ツーペア','スリーカード','ストレート','フラッシュ','フルハウス','フォーカード','ストレートフラッシュ','ロイヤルフラッシュ'];
export const folk=['arrow','ondas','garu','nu','suzuki','kumo','ina','yoshio','pero'];
// tight: how good a hand must look. fire: how readily they raise with one.
// bluff: how often they raise with nothing. scare: how much a big bet moves them.
export const styles={
 arrow:{tight:-.03,fire:.4,bluff:.1,scare:1.35},ondas:{tight:-.05,fire:.75,bluff:.3,scare:.55},garu:{tight:.01,fire:.7,bluff:.24,scare:.7},
 nu:{tight:.02,fire:.55,bluff:.3,scare:.95},suzuki:{tight:.04,fire:.55,bluff:.12,scare:1.1},kumo:{tight:-.06,fire:.3,bluff:.08,scare:.8},
 ina:{tight:.05,fire:.65,bluff:.13,scare:1},yoshio:{tight:-.05,fire:.6,bluff:.27,scare:.75},pero:{tight:0,fire:.45,bluff:.17,scare:1.05}
};
export const high=id=>id%13===0?14:id%13+1,suit=id=>floor(id%52/13);
const run=mask=>{if(mask&1<<14)mask|=2;for(let h=14;h>4;h--)if((mask>>h-4&31)===31)return h;return 0};
// One number for five to seven cards; the bigger one wins, equal ones share.
const cnt=new Uint8Array(15),sm=new Uint16Array(4),sc=new Uint8Array(4);
export function score(cards){
 cnt.fill(0);sm.fill(0);sc.fill(0);let mask=0;
 for(const c of cards){const h=high(c),s=suit(c);cnt[h]++;sm[s]|=1<<h;sc[s]++;mask|=1<<h}
 let f=-1;for(let s=0;s<4;s++)if(sc[s]>4)f=s;
 const pack=(cat,...k)=>{let v=cat;for(let i=0;i<5;i++)v=v*16+(k[i]||0);return v};
 if(f>=0){const h=run(sm[f]);if(h)return pack(h===14?9:8,h)}
 let four=0,three=0,more=0,p1=0,p2=0;
 for(let h=14;h>1;h--){const n=cnt[h];if(n===4)four=four||h;else if(n===3){if(!three)three=h;else more=more||h}else if(n===2){if(!p1)p1=h;else p2=p2||h}}
 const rest=(n,...skip)=>{const r=[];for(let h=14;h>1&&r.length<n;h--)if(cnt[h]&&!skip.includes(h))r.push(h);return r};
 if(four)return pack(7,four,...rest(1,four));
 if(three&&(more||p1))return pack(6,three,max(more,p1));
 if(f>=0){const r=[];for(let h=14;h>1&&r.length<5;h--)if(sm[f]>>h&1)r.push(h);return pack(5,...r)}
 const s=run(mask);if(s)return pack(4,s);
 if(three)return pack(3,three,...rest(2,three));
 if(p2)return pack(2,p1,p2,...rest(1,p1,p2));
 if(p1)return pack(1,p1,...rest(3,p1));
 return pack(0,...rest(5))
}
export const category=v=>floor(v/16**5);
// The five cards that count, laid out the way the hand is read aloud.
export function best(cards){
 let top=-1,five=[...cards];
 if(cards.length>5)for(let i=0;i<cards.length;i++)for(let j=cards.length===7?i+1:i;j<cards.length;j++){const c=cards.filter((_,k)=>k!==i&&k!==j),v=score(c);if(v>top){top=v;five=c}}
 const v=score(five),cat=category(v),n=h=>five.filter(c=>high(c)===h).length,low=(cat===4||cat>7)&&floor(v/16**4)%16===5;
 five.sort((a,b)=>cat===4||cat>7?(low&&high(a)===14?1:high(a))-(low&&high(b)===14?1:high(b)):n(high(b))-n(high(a))||high(b)-high(a));
 const core=[0,2,4,3,5,5,5,4,5,5][cat];return {cards:five,cat,name:handNames[cat],core:core||1,score:v}
}
// What is still one card away, before the draw or with cards to come.
export function hopes(hole,board=null){
 if(board&&(board.length<3||board.length>4))return '';const cards=[...hole,...(board??[])];
 if(category(score(cards))>3)return '';if([0,1,2,3].some(s=>cards.filter(c=>suit(c)===s).length===4&&hole.some(c=>suit(c)===s)))return 'あと1枚でフラッシュ';
 let m=0;for(const c of cards)m|=1<<high(c);let outs=0;for(let h=2;h<15;h++)if(!(m>>h&1)&&run(m|1<<h))outs++;return outs?'あと1枚でストレート':''
}
// Which cards a sensible player throws away: places in the hand, none to all but one.
const seen=new Uint8Array(15),same=new Uint8Array(4);
export function discards(cards){
 seen.fill(0);same.fill(0);let mask=0,most=0,pairs=0;for(const c of cards){const h=high(c);seen[h]++;same[suit(c)]++;mask|=1<<h}
 for(let h=2;h<15;h++){most=max(most,seen[h]);if(seen[h]===2)pairs++}
 const all=[0,1,2,3,4],flush=same.indexOf(5)>=0;if(flush||run(mask)||most===3&&pairs)return [];
 if(most===4||pairs===2||most===3)return all.filter(i=>seen[high(cards[i])]===1);
 const four=same.indexOf(4);if(four>=0&&most<2)return all.filter(i=>suit(cards[i])!==four);
 if(most===2)return all.filter(i=>seen[high(cards[i])]===1);
 // Four in a row with both ends open is worth one card.
 for(let lo=2;lo<=10;lo++)if((mask>>lo&15)===15)return all.filter(i=>high(cards[i])<lo||high(cards[i])>lo+3);
 const by=[...all].sort((a,b)=>high(cards[b])-high(cards[a])),keep=high(cards[by[1]])>11?2:high(cards[by[0]])>10?1:2;return by.slice(keep).sort()
}
// How often these cards win against the others. rivals: what each one drew, or
// null before the draw. Only what this seat can see goes in; how many cards a
// rival changed narrows down what they are likely to hold.
export function chance(cards,rivals,drawn,rand=Math.random,runs=140){
 const deck=[];for(let i=0;i<52;i++)if(!cards.includes(i))deck.push(i);
 let top=0,won=0;const next=()=>{const j=top+floor(rand()*(deck.length-top)),x=deck[top];deck[top]=deck[j];deck[j]=x;return deck[top++]},mine=[...cards],drop=drawn?[]:discards(cards),his=[0,0,0,0,0];
 for(let r=0;r<runs;r++){
  top=0;if(!drawn)for(const i of drop)mine[i]=next();const v=score(mine);let share=1;
  for(const took of rivals){
   if(!share)break;
   // No cards at all: a finished hand, or somebody hoping you think so.
   if(took===0){let w=0;if(rand()<.5){const x=rand();w=((x<.6?4:x<.85?5:6)*16+6+floor(rand()*9))*16**4}else{for(let i=0;i<5;i++)his[i]=next();w=score(his)}if(w>v)share=0;else if(w===v)share/=2;continue}
   let out,start=top;for(let k=0;k<9;k++){top=start;for(let i=0;i<5;i++)his[i]=next();out=discards(his);if(took===null||out.length===took||took===4&&out.length===3)break}
   for(const i of out)his[i]=next();const w=score(his);if(w>v)share=0;else if(w===v)share/=2
  }
  won+=share
 }
 return won/runs
}
// The same question in hold'em: these two and the board against n unknown hands.
export function chanceOn(hole,board,n,rand=Math.random,runs=140){
 const deck=[];for(let i=0;i<52;i++)if(!hole.includes(i)&&!board.includes(i))deck.push(i);
 const need=5-board.length,take=need+n*2,b=2+board.length,mine=[...hole,...board,0,0,0,0,0].slice(0,7),his=[...mine];let won=0;
 for(let r=0;r<runs;r++){
  for(let i=0;i<take;i++){const j=i+floor(rand()*(deck.length-i)),x=deck[i];deck[i]=deck[j];deck[j]=x}
  for(let i=0;i<need;i++)mine[b+i]=his[b+i]=deck[i];
  const v=score(mine);let share=1;for(let k=0;k<n&&share;k++){his[0]=deck[need+k*2];his[1]=deck[need+k*2+1];const w=score(his);if(w>v)share=0;else if(w===v)share/=2}
  won+=share
 }
 return won/runs
}
// Everything a seat may count towards its hand.
export const cardsOf=(h,s)=>h.board?[...s.cards,...h.board]:s.cards;
export const rivalsOf=(h,s)=>live(h).filter(o=>o!==s).map(o=>o.took);
export const oddsOf=(h,s,runs=140,rand=h.rand)=>h.board?chanceOn(s.cards,h.board,live(h).length-1,rand,runs):chance(s.cards,rivalsOf(h,s),s.took!==null,rand,runs);
export function openHand(seats,{sb,bb,cap,rake=POKER.rake},button=0,rand=Math.random,holdem=false){
 const deck=Array.from({length:52},(_,i)=>i);for(let i=51;i>0;i--){const j=floor(rand()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]]}
 const n=seats.length,h={sb,bb,rake,deck,board:holdem?[]:null,street:0,raises:0,button,events:[],rand,phase:'bet',cur:0,step:bb,turn:button,
  seats:seats.map(s=>({id:s.id,stack:min(s.stack,cap),paid:0,bet:0,cards:[],took:null,out:false,acted:false,plan:'',last:''}))};
 for(let r=0;r<(holdem?2:5);r++)for(let i=1;i<=n;i++)h.seats[(button+i)%n].cards.push(deck.pop());
 // Hold'em: the two on the dealer's left pay blind; between two, the dealer pays the small one.
 if(holdem){const a=n===2?button:(button+1)%n,b=(a+1)%n;put(h,h.seats[a],sb);put(h,h.seats[b],bb);h.cur=bb;h.turn=b;pass(h);return h}
 // Draw: everyone pays the same to be dealt in.
 for(const s of h.seats){put(h,s,bb);s.bet=0}pass(h);return h
}
const put=(h,s,n)=>{n=min(n,s.stack);s.stack-=n;s.bet+=n;s.paid+=n;return n};
export const live=h=>h.seats.filter(s=>!s.out),pot=h=>h.seats.reduce((t,s)=>t+s.paid,0);
export const owed=(h,s)=>min(s.stack,max(0,h.cur-s.bet));
// Raising stops after three a street, and when nobody is left to answer.
export function canRaise(h,s){return h.phase==='bet'&&s.stack>h.cur-s.bet&&h.raises<POKER.raises&&live(h).some(o=>o!==s&&o.stack>0&&o.bet+o.stack>h.cur)}
export function raiseTo(h,s,part){
 const reach=max(...live(h).filter(o=>o!==s).map(o=>o.bet+o.stack)),most=min(s.bet+s.stack,reach),want=part===Infinity?most:h.cur+max(h.step,floor((pot(h)+owed(h,s))*part/h.sb)*h.sb);
 return min(most,want)
}
function pass(h){
 const on=live(h);if(on.length===1){h.phase='won';return}
 if(on.every(s=>!s.stack||s.acted&&s.bet===h.cur)||on.filter(s=>s.stack).length===1&&on.every(s=>!s.stack||s.bet>=h.cur)){if(h.board){h.phase=h.board.length===5?'show':'deal';return}h.phase=h.street?'show':'draw';if(!h.street){h.turn=h.button;nextDraw(h)}return}
 do h.turn=(h.turn+1)%h.seats.length;while(h.seats[h.turn].out||!h.seats[h.turn].stack)
}
export function act(h,type,to=0){
 if(h.phase!=='bet')return false;const s=h.seats[h.turn],i=h.turn,due=owed(h,s);let kind=type,paid=0;
 if(type==='fold')s.out=true;
 else if(type==='call'){paid=put(h,s,due);kind=!due?'check':s.stack?'call':'allin'}
 else if(type==='raise'){
  if(!canRaise(h,s)||to<=h.cur||to>s.bet+s.stack)return false;const was=h.cur;paid=put(h,s,to-s.bet);h.step=max(h.step,h.cur=s.bet);h.step=max(h.bb,h.cur-was);h.raises++;for(const o of h.seats)o.acted=false;kind=s.stack?was?'raise':'bet':'allin'
 }else return false;
 s.acted=true;s.last=kind;h.events.push({i,id:s.id,kind,paid,to:s.bet,due});pass(h);return kind
}
// Turn over the next cards in the middle. When nobody can bet any more it stays on 'deal'.
export function deal(h){
 if(h.phase!=='deal')return null;const fresh=[];for(let i=h.board.length?1:3;i;i--)fresh.push(h.deck.pop());h.board.push(...fresh);
 h.street++;h.raises=0;h.cur=0;h.step=h.bb;for(const s of h.seats){s.bet=0;s.acted=false;s.plan=''}
 if(live(h).filter(s=>s.stack).length<2)h.phase=h.board.length===5?'show':'deal';else{h.phase='bet';h.turn=h.button;pass(h)}return fresh
}
// The draw goes round once, from the dealer's left. idx: places to change.
function nextDraw(h){
 for(let k=1;k<=h.seats.length;k++){const i=(h.turn+k)%h.seats.length,s=h.seats[i];if(!s.out&&s.took===null){h.turn=i;return}}
 h.street=1;h.raises=0;h.cur=0;h.step=h.bb;for(const s of h.seats){s.bet=0;s.acted=false;if(s.plan!=='bluff')s.plan=''}
 if(live(h).filter(s=>s.stack).length<2)h.phase='show';else{h.phase='bet';h.turn=h.button;pass(h)}
}
export function trade(h,idx=[]){
 if(h.phase!=='draw')return null;const s=h.seats[h.turn],at=[...new Set(idx)].filter(i=>i>=0&&i<5);for(const i of at)s.cards[i]=h.deck.pop();s.took=at.length;h.events.push({i:h.turn,id:s.id,kind:'draw',took:s.took});nextDraw(h);return at
}
// Nothing in hand and a mind to pretend: they ask for no cards, or just one.
export function choose(h,i=h.turn){
 const s=h.seats[i],st=h.styles?.[s.id]??styles[s.id],out=discards(s.cards);if(category(score(s.cards))===0&&out.length>1&&(s.plan==='bluff'||h.rand()<st.bluff*.2)){s.plan='bluff';return h.rand()<.4?[]:[out[0]]}return out
}
// Who gets what: unanswered chips go home, side pots go to those who paid in.
export function finish(h){
 if(h.phase!=='won'&&h.phase!=='show')return null;const seats=h.seats,back=seats.map(()=>0),pays=seats.map(()=>0),left=seats.map(s=>s.paid),on=live(h),values=seats.map(s=>s.out||h.phase==='won'?-1:score(cardsOf(h,s)));
 const sort=[...left].sort((a,b)=>b-a),lead=left.indexOf(sort[0]);if(sort[0]>sort[1]){back[lead]=sort[0]-sort[1];left[lead]=sort[1]}
 let rake=0,main=null;const total=left.reduce((a,b)=>a+b,0);
 while(left.some(n=>n)){
  const level=min(...left.filter(n=>n)),paid=left.map((n,i)=>n?i:-1).filter(i=>i>=0),part=paid.filter(i=>!seats[i].out);let sum=level*paid.length;for(const i of paid)left[i]-=level;
  if(h.street){const r=floor(sum*h.rake);rake+=r;sum-=r}
  const who=part.length?part:on.map(s=>seats.indexOf(s)),top=max(...who.map(i=>values[i])),win=who.filter(i=>values[i]===top);main??=win;
  win.forEach((i,k)=>pays[i]+=floor(sum/win.length)+(k<sum%win.length?1:0))
 }
 h.phase='end';return {pays:pays.map((n,i)=>n+back[i]),back,rake,total,winners:main??[lead],shown:on.length>1,values}
}
// ---- How the others play ---------------------------------------------------
// How each game leans: doubt before anything is known, how rare an early bluff
// is, from which street all the chips may go in, and what a call must promise.
const temper={draw:{doubt:.7,early:.15,shove:1,last:1,first:.8,mid:.86,cheap:2,floor:.8},holdem:{doubt:.55,early:.12,shove:2,last:3,first:.72,mid:.72,cheap:1,floor:.6}};
// mood: strong | even | bluff | weak, the truth a tell may or may not betray.
export function think(h,i=h.turn){
 const G=temper[h.board?'holdem':'draw'],s=h.seats[i],st=h.styles?.[s.id]??styles[s.id],n=live(h).length-1,due=owed(h,s),p=pot(h),e=oddsOf(h,s,120),fair=1/(n+1),push=due?min(1.4,due/max(1,p-due)):0;
 // A raise says something about the other hand; big ones say more.
 const doubt=(h.street?1:G.doubt)*st.scare*(.045*min(3,h.raises)+.15*push),eff=e-doubt-st.tight*.5,odds=due/(p+due),edge=(eff-fair)/(1-fair);
 const mood=e>fair+(1-fair)*.42?'strong':e<fair*.86?'weak':'even',r=h.rand();
 if(!s.plan)s.plan=e<.5&&h.rand()<st.bluff*(n===1?2.1:n===2?1.5:1)*(h.street?1:G.early)?'bluff':'play';
 if(canRaise(h,s)){
  if(edge>(h.street?.4:.24)&&r<st.fire*(edge>.62?1.25:.9)*(h.street?1:.38)){const all=edge>.6&&h.rand()<(h.street>=G.shove?.1+.2*st.fire:.02);return {type:'raise',to:raiseTo(h,s,all?Infinity:h.board&&!h.street?.4:edge>.6?.75:.4),mood}}
  if(s.plan==='bluff'&&h.raises<2&&push<.9&&due<s.stack*.35){const all=h.street===G.last&&h.rand()<.22*st.fire;s.bluffed=true;return {type:'raise',to:raiseTo(h,s,all?Infinity:h.rand()<.4?.75:.4),mood:'bluff'}}
 }
 if(!due)return {type:'call',mood:s.bluffed&&mood==='weak'?'bluff':mood};
 if(eff>odds*(h.street===G.last?.86:h.street?G.mid:G.first)||due<=h.bb*G.cheap&&!h.street&&e>fair*G.floor)return {type:'call',mood};
 return {type:'fold',mood}
}
// What the table sees. Mostly honest, now and then nothing, rarely a feint.
export function tellOf(mood,rand=Math.random){
 const true_=mood==='strong'?'strong':mood==='bluff'?'bluff':'even';if(true_==='even')return 'even';
 const r=rand();return r<.82?true_:r<.93?'even':true_==='strong'?'bluff':'strong'
}
export const truth=(h,i)=>{const s=h.seats[i],e=oddsOf(h,s,300,Math.random),fair=1/live(h).length;return e>fair+(1-fair)*.42?'strong':e<fair*.86?'weak':'even'};
// Three of whoever still has chips; the rest of the house watches or deals.
export function draw3(purse,least,rand=Math.random,keep=[]){
 const free=folk.filter(id=>!keep.includes(id)&&(purse[id]??Infinity)>=least),out=[...keep];while(out.length<3&&free.length)out.push(free.splice(floor(rand()*free.length),1)[0]);return out
}
export const dealerFor=ids=>['garu','ina','suzuki','nu'].find(id=>!ids.includes(id));
// ---- The last duel ---------------------------------------------------------
// Both put down the same stake. No hand may cost more than two fifths of it
// until the final act; the blinds climb so that the night does end.
export const acts=[,{name:'第一幕',title:'昭和の余裕',style:{tight:-.1,fire:1.2,bluff:.2,scare:.2}},{name:'第二幕',title:'昭和の怒り',style:{tight:-.14,fire:1.3,bluff:.3,scare:.1}},{name:'最終幕',title:'昭和の意地',style:{tight:-.1,fire:1.3,bluff:.26,scare:.2}}];
export function duelStep(d){
 const his=d.him/(d.me+d.him),want=his<=.2||d.hand>=7?3:his<=.42||d.hand>=4?2:1,was=d.act;d.act=max(d.act,min(d.act+1,want));
 d.bb=max(20,Math.round(d.stake*.05*1.5**floor(d.hand/2)/20)*20);d.sb=d.bb/2;d.cap=d.act===3?1e9:max(d.bb*4,Math.round(d.stake*.4/10)*10);d.hand++;return d.act!==was
}
export const newDuel=stake=>({stake,me:stake,him:stake,act:1,hand:0,bb:20,sb:10,cap:0});
