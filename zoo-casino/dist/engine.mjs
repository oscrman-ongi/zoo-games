import {R,gear,spots,where,route,order,outside,toColor,mult,hits,total,value,bj,rank,fmt,symbols,slotLines,wheelLabel,caughtText,wheelMotion,menu,clamp} from './rules.mjs';
import {POKER} from './poker-rules.mjs';
// An ace still counted as 11: such a hand cannot bust on the next card.
const soft=cards=>cards.some(c=>c%13===0)&&cards.reduce((n,c)=>n+value(c),0)+10===total(cards);
const near=(i,c)=>(i+c+37)%37,allNumbers=Array.from({length:37},(_,i)=>i);
const initial=()=>({scene:'hall',phase:'ready',chips:R.initial,anger:0,time:0,age:0,clockSeconds:0,entry:true,goal:false,vip:false,privateTable:false,
 bag:{},searched:[],stash:{},banned:{},watchUntil:0,wobble:0,awayUntil:0,distract:0,alarmUntil:0,
 patrol:{idx:0,last:4,at:0,next:6,mode:1},shuffles:0,shoe:[],marks:[],prepared:{},debt:0,loanOffer:false,borrowed:false,decoys:0,
 bj:null,rl:null,sl:null,round:null,result:null,bets:[],chosen:{bj:100,rl:50,sl:30},buff:{},tilt:null,hot:0,
 glasses:1,drinks:0,drunk:false,ondHits:0,streak:0,end:null,rounds:0,peak:R.initial,finds:0,
 lastLine:0,hits:0,notices:[],warning:false,finalWarning:false});
// Pranks: how long a disturbance lasts in seconds, what it costs and pays.
export const PRANK=Object.freeze({gap:45,need:4,riot:45,pay:.5,cap:500,brawl:13,lecture:24,purse:300,dodge:100,fine:50,force:{chip:1,glass:1.35,drink:1.7}});
export class Game {
 constructor(random=Math.random,saved=null){
  this.rand=random;this.s=saved||initial();this.events=[];
  if(!saved){this.distribute();this.shuffle()}
 }
 pick(list){return list[Math.floor(this.rand()*list.length)]}
 send(type,data={}){this.events.push({type,...data})}
 flush(){const x=this.events;this.events=[];return x}
 line(id,duration=4.5){if(!Number.isInteger(id))return;this.s.lastLine=id;this.send('line',{id,duration})}
 hint(text){this.send('hint',{text});return false}
 sound(name){this.send('sound',{name})}
 ask(type,data={}){this.s.notices.push({type,...data})}
 get playing(){return !!this.s.round}
 get busy(){return this.s.end!==null||this.playing||!!this.s.notices.length}
 get stake(){return this.s.chosen[this.s.scene]||0}
 get sum(){return this.s.bets.reduce((v,b)=>v+b.amount,0)}
 get highest(){return this.mostBet()}
 mostBet(single=false){const keys=[...new Set(this.s.bets.map(o=>o.k))].filter(k=>!single||!(k in outside));return keys.sort((a,b)=>this.on(b)-this.on(a))[0]}
 // The private table takes four times as much, on the whole layout and on each spot.
 get spotLimit(){return R.perSpot[+this.s.privateTable]}
 get limit(){return this.s.scene==='bj'?this.s.chips:this.s.scene==='rl'?R.rlMax[+this.s.privateTable]:50}
 get seated(){return ['bj','rl','sl'].includes(this.s.scene)}
 get owner(){return this.seated?this.s.scene:route[this.s.patrol.idx]}
 get asleep(){return this.s.scene==='bj'&&this.s.patrol.mode===0&&!this.distracted&&this.s.age>=this.s.alarmUntil}
 get lookingAway(){return this.seated&&this.gaze===0&&!this.asleep}
 get rioting(){return this.s.riot>this.s.age}
 get lectured(){return this.s.lecture>this.s.age}
 get distracted(){return this.rioting||this.s.age<this.s.distract||!this.seated&&this.s.age<this.s.awayUntil}
 get gaze(){
  const s=this.s;let risk=s.patrol.mode;
  if(s.alarmUntil>s.age)return 3;
  if(this.distracted)return 0;
  // Nobody walks out on one of Inarizushi's lectures, not even the owner.
  if(this.lectured)risk=Math.min(1,risk);
  if(this.owner===s.scene||s.scene==='vip'&&this.owner==='sl'||s.scene==='wc'&&this.owner==='bar')return risk;
  if(s.scene==='hall'&&this.owner==='bj')return risk>=2?2:1;
  if(s.scene==='wc'||s.scene==='vip'||this.owner==='hall'&&s.scene==='bar'||this.owner==='bar'&&s.scene==='sl'||s.time<s.wobble)return 0;
  return 1
 }
 get warning(){const p=this.s.patrol;if(this.lectured)return false;if(this.seated)return !this.distracted&&this.s.age>p.next-1.15&&this.gaze<2;
 return !this.distracted&&this.s.age>p.next-1.5&&(route[(p.idx+1)%route.length]===this.s.scene||this.s.scene==='hall')&&this.gaze<3}
 get locked(){return this.ban(this.s.scene)>0}
 ban(loc){return Math.max(0,(this.s.banned[loc]||0)-Math.floor(this.s.time))}
 distribute(){
  const s=this.s,put=(k,pool)=>{const empty=pool.filter(i=>!(i in s.stash));if(empty.length)s.stash[this.pick(empty)]=k};
  put('key',['coat']);put('drink',['counter']);put('thread',['slot','coin']);put('prism',['slot','coin','edge','lobby']);
  put('mirror',['chair','rail']);put('pen',['shoe','chair']);put('swap',['tank','door']);
  put('screw',['base']);put('magnet',['rim','tray']);put('remote',['seat','desk','lobby']);
  put('fake',['rug','bench','cloth','shelf','sink']);put('smoke',['sink','bench','tank','shelf','rail','door']);
  for(const [id] of Object.values(spots).flat())if(!s.stash[id])s.stash[id]=this.pick([10,20,30,50,20])
 }
 shuffle(){
  const s=this.s;s.shoe=Array.from({length:104},(_,i)=>i);s.shuffles++;
  for(let i=103;i>0;i--){let j=Math.floor(this.rand()*(i+1));[s.shoe[i],s.shoe[j]]=[s.shoe[j],s.shoe[i]]}
 }
 draw(){if(!this.s.shoe.length)this.shuffle();return this.s.shoe.pop()}
 get markTarget(){
  const a=this.s.bj;if(!a)return null;
  return [...a.hands.flatMap(h=>h.cards),...a.dealer.slice(0,a.peek?2:1),...a.rival].find(c=>c%13>=10&&!this.s.marks.includes(rank(c)))??null;
 }
 topHint(){const r=rank(this.s.shoe.at(-1));return this.s.marks.includes(r)?r:null}
 patrol(dt){
  const s=this.s,was=this.gaze,prev=this.warning,p=s.patrol;
  s.age+=dt;if(s.riot&&s.age>=s.riot)this.calmDown();
  if(s.age>=p.next&&this.seated){
   const hot=s.time<s.watchUntil,drunk=s.time<s.wobble;
   const tight=clamp(.48+.084*s.anger+(hot?.23:0)-(drunk?.36:0),.08,.95);
   p.at=s.age;
   if(p.mode<2){
    p.mode=this.rand()<tight?3:2;p.next=s.age+3.2+this.rand()*3.3+s.anger*.44
   }else{
    p.mode=s.scene==='bj'&&this.rand()<(drunk?.65:.33)?0:1;
    p.next=s.age+(p.mode===0?5.7:3.4)+this.rand()*1.95+(drunk?2:0)
   }
  }else if(s.age>=p.next){
   p.last=p.idx;p.idx=(p.idx+1)%route.length;p.at=s.age;
   const hot=s.time<s.watchUntil,drunk=s.time<s.wobble;
   const chance=clamp(.38+.105*s.anger+(hot?.29:0)-(drunk?.69:0),.06,.95);
   p.mode=this.rand()<chance?3:this.rand()<.75?2:1;
   p.next=s.age+3.2+this.rand()*4.2+(p.mode===3?1.3+s.anger*.54:0);
   if(p.idx===0&&this.rand()<.48)s.awayUntil=s.age+3.1;
  }
  if(prev!==this.warning||was!==this.gaze)this.send('look',{gaze:this.gaze,warning:this.warning,prev:was})
 }
 tick(dt){
  const s=this.s;if(s.end!==null||s.notices.length)return;
  this.patrol(dt);s.clockSeconds+=dt;
  if(s.clockSeconds>=R.idle){
   const d=Math.floor(s.clockSeconds/R.idle);s.clockSeconds-=d*R.idle;this.advance(d);
   if(s.time===R.night&&s.round?.game==='bj'){
    if(s.phase==='insurance')this.insure(false);if(s.round)this.finishBJ()
   }
   if(!this.playing&&s.time>=R.night)this.check()
  }
  if(s.round&&s.scene==='sl'&&s.age-s.sl.start>=R.slotDuration)for(let i=0;i<3&&s.round;i++)if(s.sl.stops[i]===null)this.stop(i);
  if(s.round&&s.scene==='rl'&&s.age-s.rl.start>=R.spinDuration)this.finishWheel()
 }
 advance(minutes){
  // Wide awake, two minutes pass like one.
  const s=this.s;if(s.awake>0){const all=minutes+(s.spare??0);minutes=Math.floor(all/2);s.spare=all%2;s.awake=Math.max(0,s.awake-minutes)}
  s.time=Math.min(R.night,s.time+minutes);this.send('clock');
  if(s.time>=R.night-30&&s.time<R.night&&!s.warning){s.warning=true;this.line(this.pick([36,37,71,72,73]));this.sound('clock');this.hint('閉店まであと'+(R.night-s.time)+'分')}
  if(s.time>=R.night-5&&s.time<R.night&&!s.finalWarning){s.finalWarning=true;this.line(142)}
 }
 check(){
  const s=this.s;if(s.end!==null||s.round)return;
  s.peak=Math.max(s.peak,s.chips);
  if(s.anger>=5)return this.end(5);
  if(s.time>=R.night)return this.close();
  if(s.chips<=0&&s.borrowed)return this.end(s.debt?7:4);
  if(s.chips<=0||s.chips<100&&!s.loanOffer&&!s.borrowed){
   s.loanOffer=true;if(!s.notices.some(x=>x.type==='loan'))this.ask('loan',{id:s.chips===0?38:75});return;
  }
  if(!s.vip&&s.chips>R.vip){s.vip=true;if(s.chips<R.goal)this.ask('vip',{id:34})}
  if(!s.goal&&s.chips>=R.goal){s.goal=true;this.ask('goal',{id:35})}
  else if(s.chips>R.legend&&!s.legendOffered){s.legendOffered=true;this.ask('legend',{id:144})}
 }
 close(){
  const s=this.s;if(this.playing||s.end!==null)return;
  return this.end(s.debt?7:s.chips>R.legend?0:s.chips>=R.goal?1:s.chips>=1000?2:s.chips===0?4:3)
 }
 end(n){
  const s=this.s;if(s.end!==null)return;
  s.end=n;s.round=null;s.phase='end';s.entry=false;s.notices=s.notices.filter(x=>x.type==='caught');this.send('ending',{n});return true
 }
 move(loc,privateTable=false){
  const s=this.s;
  if(this.busy)return this.hint('この勝負を終えてから移動できます');
  if(!(loc in where))return false;
  if(!s.vip&&(loc==='vip'||privateTable)){this.line(41);return this.hint('VIPはチップ2,500超で開放')}
  if(this.ban(loc))return this.hint(where[loc]+'はあと'+this.ban(loc)+'分利用禁止');
  if(s.scene===loc&&s.privateTable===privateTable)return false;
  s.prepared[s.scene]=s.buff;s.entry=false;s.scene=loc;s.privateTable=privateTable;s.phase='ready';s.bets=[];s.result=s.bj=s.rl=s.sl=null;
  s.buff=s.prepared[loc]||{};delete s.prepared[loc];const p=s.patrol;p.at=s.age;p.next=s.age+4+this.rand()*2.5;p.mode=this.seated?2:1;
  if(loc==='bj'&&s.chosen.bj>s.chips)s.chosen.bj=Math.max(50,Math.floor(s.chips/50)*50);
  if(loc==='rl'){const c=s.chosen;if(privateTable)c.rl=Math.max(50,c.rl);else c.rl=Math.min(500,c.rl);if(c.rl>s.chips)c.rl=privateTable&&s.chips>=50?50:10}
  if(loc==='sl'&&s.chosen.sl>s.chips)s.chosen.sl=10;
  this.send('move',{loc});this.sound('travel');
  this.line(({hall:this.pick([42,43,44,45,7,1,2,180,181,190,191]),bj:this.meet(),rl:13,sl:18,bar:this.pick([3,192]),wc:45,vip:137})[loc]);
  if(loc==='vip')this.send('later',{id:this.pick([138,139])});return true;
 }
 // The dealer explains the premises once; after that she offers to repeat them.
 meet(){const s=this.s;if(s.met)return 160;s.met=true;return 159}
 choose(v){
  const s=this.s;if(this.playing||this.locked)return false;
  if(s.scene==='bj'&&(!(v>=50&&v<=this.limit)||!Number.isSafeInteger(v)))return this.hint('上限は'+fmt(this.limit));
  if(s.scene==='sl'&&!R.slotBets.includes(v))return false;
  if(s.scene==='rl'&&!(s.privateTable?[50,100,500,1000]:[10,50,100,500]).includes(v))return false;
  if(v>s.chips&&!s.buff.fake&&!s.buff.thread)return this.hint('チップが足りません');
  s.chosen[s.scene]=v;this.sound('chip');return true;
 }
 prepare(kind,amount){
  const s=this.s;if(this.busy||kind!==s.scene||this.locked||s.time>=R.night)return false;
  const free=s.buff.fake||kind==='sl'&&s.buff.thread;
  if((!free||kind==='bj')&&amount>s.chips)return this.hint('チップが足りません');
  if(amount<1||kind==='bj'&&(!Number.isSafeInteger(amount)||amount<50))return false;
  s.round={game:kind,stake:amount,paid:free?0:amount,free:!!free,start:s.chips,witness:!!s.buff.trick&&this.rand()<.22};
  s.chips-=s.round.paid;s.result=null;s.phase='play';s.entry=false;return true;
 }
 pay(cost){if(this.s.chips<cost)return false;this.s.chips-=cost;if(this.s.round)this.s.round.paid+=cost;return true}
 settle(gross,label,quote=null,extra={}){
  const s=this.s,r=s.round;if(!r)return false;
  // The glass at your elbow has the last word.
  const before=gross-r.paid;let tip=0,drink='';
  if(before>0&&s.sour>s.time){tip=Math.min(300,Math.ceil(before*.1));drink='sour'}
  else if(before<0&&s.milk){tip=Math.min(300,Math.floor(-before/2));drink='milk';s.milk=false}
  gross+=tip;
  if(tip){extra={...extra,tip};this.hint((drink==='sour'?'レモンサワーの勢いで ＋':'ホットミルクのおかげで ＋')+fmt(tip))}
  // While the whole house is fighting, nobody counts the pay-out twice.
  if(this.rioting&&before>0){const extraPay=Math.min(PRANK.cap,Math.floor(before*PRANK.pay));gross+=extraPay;extra={...extra,riot:extraPay};this.hint('大乱闘のどさくさで ＋'+fmt(extraPay))}
  const net=gross-r.paid;s.chips+=gross;s.result={label,net,gross,paid:r.paid,stake:r.stake,free:r.free,...extra};
  s.streak=net>0?Math.max(1,s.streak+1):net<0?Math.min(-1,s.streak-1):0;
  s.rounds++;s.phase='result';s.round=null;s.buff={};s.bets=[];
  this.send('result',{net,gross,label});this.sound(net>=1000?'jackpot':net>0?'win':net<0?'lose':'push');
  if(quote!=null)this.line(quote);else if(r.witness&&net>0)this.line(113);else if(Math.abs(s.streak)>=3)this.line(s.streak>0?77:76);
  this.advance(R.minutes[r.game]);this.atone();this.check();
  if(s.end===null&&!s.notices.length&&r.witness&&net>0)this.ask('witness',{id:31,cost:Math.min(100,Math.ceil(net/5))});
  return true;
 }
 // The race runs on its own track; the house only holds the stake.
 get raceBlock(){const s=this.s;return s.scene!=='hall'||this.busy?'今は出走できません':s.chips<50?'レースは50チップから賭けられます':''}
 raceBet(amount){
  const s=this.s;if(this.raceBlock||!Number.isSafeInteger(amount)||amount<50||amount>s.chips)return false;
  s.round={game:'race',stake:amount,paid:amount,free:false,start:s.chips,witness:false};s.chips-=amount;s.entry=false;return true
 }
 raceSettle(gross,fine=0){
  const s=this.s;if(s.round?.game!=='race')return false;const due=Math.min(fine,s.chips+gross);
  this.settle(gross-due,'動物レース');const net=s.result.net;s.result=null;if(s.end===null)s.phase='ready';return {net,fine:due}
 }
 // Poker runs at its own table too. The house holds what you have put in, and
 // remembers for the night what each regular still has in the wallet.
 pokerBlock(vip=this.s.scene==='vip'){const s=this.s,need=POKER[vip?'vip':'floor'].least;return s.scene!==(vip?'vip':'hall')||this.busy?'今は卓につけません':s.chips<need?'ポーカーは'+fmt(need)+'チップから座れます':''}
 get pokerRoom(){const s=this.s,k=s.scene==='vip'?'vip':'floor';s.poker??={floor:{},vip:{},book:{},hands:0};return s.poker[k]}
 pokerOpen(){
  const s=this.s;if(this.pokerBlock())return false;s.round={game:'poker',stake:0,paid:0,free:false,start:s.chips,witness:false};s.entry=false;return true
 }
 pokerPay(amount){const s=this.s;if(s.round?.game!=='poker'||!Number.isSafeInteger(amount)||amount<0||!this.pay(amount))return false;s.round.stake+=amount;return true}
 pokerSettle(gross,early=false){
  const s=this.s;if(s.round?.game!=='poker')return false;if(early)s.round.game='fold';
  this.settle(gross,'ポーカー');const net=s.result.net;s.result=null;if(s.end===null)s.phase='ready';return {net}
 }
 // Peeking while the dealer looks costs the hand and some goodwill.
 pokerCaught(){this.s.hits++;this.addAnger(1);return this.s.end===null}
 // A race or a hand cut short by closing the page is called off.
 raceVoid(){const s=this.s;if(!['race','poker','fold'].includes(s.round?.game))return;s.chips+=s.round.paid;s.round=null;s.phase='ready'}
 ready(){const s=this.s;if(s.phase==='result'){if(s.scene==='bj'&&s.chosen.bj>s.chips)s.chosen.bj=Math.max(50,s.chips);s.phase='ready';s.result=s.bj=s.rl=s.sl=null;return true}return false}

 borrow(){
  const s=this.s;if(s.borrowed||s.chips>=100||this.playing)return false;
  s.borrowed=true;s.loanOffer=true;s.chips+=R.loan;s.debt=R.repay;this.sound('chip');this.line(38);return true
 }
 repay(){
  const s=this.s;if(!s.debt||this.playing)return false;
  if(s.chips<s.debt)return this.hint('返済には'+s.debt+'が必要です');
  this.pay(s.debt);s.debt=0;this.line(134);this.sound('chip');this.check();return true
 }
 respond(ans){
  const s=this.s,n=s.notices.shift();if(!n)return;
  switch(n.type){
   case 'loan':if(ans)this.borrow();else if(!s.chips)this.end(4);break;
   case 'vip':if(ans)this.move('vip');break;
   case 'goal':case 'legend':
    if(ans){this.line(141);this.close()}else{this.line(140);if(s.chips>R.legend)s.legendOffered=true}break;
   case 'caught':if(s.end!==null)break;if(this.locked)this.move('hall');this.check();break;
   case 'witness':if(ans){this.pay(n.cost);this.sound('chip')}else this.addAnger(1);this.check();break;
  }
 }
 addAnger(amount){
  const s=this.s;s.anger=Math.min(5,s.anger+amount);
  if(s.anger>=5){this.end(5);return}
  this.send('later',{id:124+s.anger})
 }
 get price(){return R.decoy+50*this.s.decoys}
 distract(cost=true){
  const s=this.s;
  if(cost){
   if(this.playing||s.chips<=this.price)return this.hint('手持ちチップを残してください');
   this.pay(this.price);s.decoys++;this.line(s.decoys>1?133:132);this.sound('chip')
  }
  s.distract=s.age+(cost?R.decoySeconds:8);this.send('look',{gaze:this.gaze});return true
 }
 drinkPrice(id){return menu[id][1]+(id==='sake'?60*(this.s.sakes??0):0)}
 // Why a drink cannot be ordered now, or '' when it can.
 drinkBlock(id){
  const s=this.s;if(id==='coffee'&&s.awake>0||id==='sour'&&s.sour>s.time||id==='milk'&&s.milk)return '効果が続いています';
  if(id==='sake'&&!s.anger)return 'ガルおじは怒っていません';return s.chips<=this.drinkPrice(id)?'チップが足りません':''
 }
 sip(id){
  const s=this.s;if(this.busy||s.scene!=='bar'||!menu[id])return false;const why=this.drinkBlock(id);if(why)return this.hint(why);
  this.pay(this.drinkPrice(id));this.sound('drink');
  if(id==='coffee')s.awake=30;else if(id==='sour')s.sour=s.time+40;else if(id==='milk')s.milk=true;else{s.sakes=(s.sakes??0)+1;s.anger--}
  this.line({coffee:205,sour:206,milk:207,sake:208}[id]);this.send('sip',{id});return true
 }
 orderDrink(forRival=false){
  const s=this.s;if(this.busy||s.scene!=='bar'||s.chips<=50)return this.hint('チップが足りません');
  this.pay(50);if(forRival)s.drunk=true;else s.drinks++;
  this.line(forRival?47:91);this.sound('drink');return true
 }
 // Why nothing can be thrown now, or '' when it can. One throw a round.
 get prankBlock(){
  const s=this.s,r=s.round;if(s.end!==null||s.notices.length)return '今は投げられません';
  if(!r)return '';if(r.thrown)return '1回の勝負で投げられるのは1回だけです';
  if(r.game==='rl'&&s.age-s.rl.start>R.spinDuration-2.2)return 'もう玉が落ちます';
  return r.game==='bj'&&s.phase!=='play'?'自分の番に投げられます':''
 }
 prank(target,thing,power){
  const s=this.s,why=this.prankBlock;if(why)return this.hint(why);
  if(thing==='chip'){if(s.chips<=10)return this.hint('チップが足りません');s.chips-=10}
  if(thing==='glass'){if(!s.glasses)return this.hint('空のグラスがありません');s.glasses--}
  if(thing==='drink'){if(!s.drinks)return this.hint('バーで注文できます');s.drinks--;s.glasses++}
  const hit=target!=='far'&&power>=.25,playing=!!s.round;if(playing)s.round.thrown=true;
  this.send('throw',{target:hit?target:'far',power,thing});
  if(!hit){this.distract(false);this.hint('音の方を見ている！');return true}
  // Seen is seen: a throw in the middle of a round always is.
  const seen=!this.rioting&&(playing||target==='garu'||this.gaze>1||this.gaze===1&&this.rand()<.35),out=this.stir(target,PRANK.force[thing]);
  if(playing)out.table=this.jog(target);
  if(target==='ondas')s.ondHits++;
  if(this.rioting){if(++s.riotHits>3)this.scorn(1)}
  else{
   s.chaos=(s.age-(s.stirred??-99)<PRANK.gap?s.chaos||0:0)+(target==='yoshio'?2:target==='pero'?-9:1);s.chaos=Math.max(0,s.chaos);s.stirred=s.age;
   if(s.chaos>=PRANK.need){s.riot=s.age+PRANK.riot;s.riotHits=0;s.chaos=0;s.riots=(s.riots||0)+1;out.riot=true}
  }
  if(seen&&target!=='pero')this.scorn(1);out.seen=seen;out.chaos=s.chaos;out.last=s.ondHits;
  if(s.ondHits>=3)s.doom=6;if(!playing&&!out.play)this.atone();
  this.send('ruckus',{target,thing,...out});return true
 }
 // Each of them takes it in their own way.
 stir(id,k){
  const s=this.s;let gain=0,text='',item=null,play='';
  switch(id){
   case 'ondas':s.distract=Math.max(s.distract,s.age+PRANK.brawl*k);text='ガルおじが止めに行った！ '+Math.round(PRANK.brawl*k)+'秒間は見られない';break;
   case 'arrow':{s.purse??=PRANK.purse;gain=Math.min(s.purse,Math.round((40+50*this.rand())*k/10)*10);s.purse-=gain;play=gain?'pick':'';text=gain?'':'もう落とすチップがないようだ';break}
   case 'kumo':s.storm=k>1.5||this.rand()<.4?'mud':'rain';text='大雨だ！ 次の動物レースは'+(s.storm==='mud'?'ぬかるみ':'雨')+'になる';break;
   case 'ina':s.lecture=s.age+PRANK.lecture*k;s.judgeOff=true;text='説教が始まった！ '+Math.round(PRANK.lecture*k)+'秒間は見張りが甘く、次のレースは審判が不在';break;
   case 'garu':play='dodge';gain=PRANK.dodge;break;
   case 'nu':{
    const at=Object.keys(s.stash).find(p=>typeof s.stash[p]==='string'&&!s.searched.includes(p)&&!s.bag[s.stash[p]]&&s.stash[p]!=='key');
    if(at&&!s.nuDropped){s.nuDropped=true;item=s.stash[at];s.searched.push(at);s.bag[item]=item==='pen'?3:1;s.finds++;text='隠していた「'+gear[item][0]+'」を落とした！'}
    else text='もう何も隠していないようだ';break}
   case 'suzuki':s.drinks++;s.distract=Math.max(s.distract,s.age+6*k);text='お詫びのドリンクを1杯もらった';break;
   case 'yoshio':text='大声で人が集まった！ 騒ぎが一気に大きくなる';break;
   case 'pero':if(s.anger>0&&!s.soothed){s.soothed=true;s.anger--;text='場がなごんだ。ガルおじの怒りが1つ減った'}else text='場がなごんだ。騒ぎがおさまった';break
  }
  return {text,gain,item,play}
 }
 // A knock in the middle of a round moves the game itself.
 jog(id){
  const s=this.s;
  if(s.scene==='bj'&&s.bj){if(id!=='garu'||s.bj.peek)return '';s.bj.peek=true;return 'ひるんだ拍子に、伏せ札が見えた！'}
  if(s.scene==='sl'&&s.sl){s.sl.hot=true;return '台が揺れて、リールがそろいやすくなった！'}
  if(s.scene==='rl'&&s.rl&&!s.rl.redirect){
   const a=s.rl,m=wheelMotion(a,s.age),i=order.indexOf(a.target),beside=[-3,-2,-1,1,2,3].map(d=>order[near(i,d)]),good=beside.filter(n=>hits(this.highest,n));
   a.originalTarget=a.target;a.redirect={turn:m.turn,at:m.t};a.target=good.length&&this.rand()<.5?this.pick(good):this.pick(beside);return '台が揺れて、玉の行き先が変わった！'
  }
  return ''
 }
 // What came of the moment that was in the player's own hands.
 prankPlay(play,score,gain){
  const s=this.s;let text='';
  if(play==='pick'){const n=Math.round(gain*clamp(score)/10)*10;s.chips+=n;text=n?'チップを '+n+' 拾った！':'ひとつも拾えなかった';if(n)this.sound('chip')}
  if(play==='dodge'){if(score>=1){s.chips+=gain;text='よけた！ 度胸を認めて '+gain+' チップくれた'}else{const n=Math.min(PRANK.fine,s.chips);s.chips-=n;text='灰皿が当たった！ 罰金 '+n}}
  this.hint(text);if(!s.round){this.atone();this.check()}return text
 }
 // Anger earned in the middle of a round is settled once the round is.
 scorn(n){this.s.owed=(this.s.owed||0)+n}
 atone(){
  const s=this.s;if(s.end!==null||s.round)return;if(s.doom!==undefined&&s.doom!==null){const n=s.doom;s.doom=null;this.end(n);return}
  const n=s.owed||0;s.owed=0;if(n)this.addAnger(n)
 }
 calmDown(){const s=this.s;s.riot=0;this.scorn(1);this.hint('大乱闘がおさまった。ガルおじはカンカンだ');if(!s.round)this.atone()}
 chance(level,skill=.6,extra=0){
  const look=this.gaze;
  if(!look)return 0;
  if(look===3)return Math.min(1,.989-.035*skill+extra);
  const exposure=(R.risks[level]*(look===2?2:1)+extra)*(skill>.91?.65:skill>.61?.92:skill>.25?1.18:1.48);
  return clamp(exposure*(this.s.time<this.s.wobble?.52:1))
 }
 caughtNow(id,level,skill=.6,extra=0){
  if(this.rand()>=this.chance(level,skill,extra))return false;
  const s=this.s,r=s.round;let fine=0,fee=0,smoke=false;
  delete s.bag[id];s.hits++;
  if(r){if(level!==1)s.chips+=r.paid;else fee=r.paid;this.advance(R.minutes[r.game])}
  s.round=s.bj=s.rl=s.sl=s.result=null;s.phase='ready';
  if(level===0)s.banned[s.scene]=s.time+R.ban;
  if(level===1){
   if(!r&&['bj','rl','sl'].includes(s.scene)){fee=Math.min(s.chips,s.scene==='rl'?this.sum:this.stake);s.chips-=fee}
   fine=Math.min(200,s.chips);s.chips-=fine
  }
  if(level===2){s.watchUntil=s.time+30;fine=Math.ceil(s.chips*.3);s.chips-=fine}
  if(level===3&&s.bag.smoke){smoke=true;delete s.bag.smoke}
  s.bets=[];s.buff={};this.send('caught',{id,level,smoke});this.sound(id==='prism'||id==='remote'?'error':'caught');
  this.ask('caught',{id:27+level,level,key:id,fine,fee,smoke,reason:caughtText[id]});
  if(level===3&&!smoke)this.end(5);else this.addAnger(Math.min(3,level+1));
  return true
 }
 search(id){
  const s=this.s,spot=spots[id==='coat'?'hall':s.scene].find(x=>x[0]===id);
  if(!spot||this.busy)return false;
  if(s.searched.includes(id)){this.line(this.pick([49,50]));return false}
  s.searched.push(id);s.entry=false;this.send('search',{id});this.advance(R.minutes.search);
  if(spot[2]&&this.caughtNow(id,spot[2],.58,id==='coat'&&this.gaze>=2?.25:0))return false;
  const item=s.stash[id];if(typeof item==='number'){s.chips+=item;this.line(this.pick([53,48,112]));this.sound('chip')}
  else{s.bag[item]=item==='pen'?3:1;s.finds++;this.line(gear[item][6]);this.sound('find')}
  this.send('find',{item});this.check();return true
 }
 requirement(id){
  const s=this.s,d=gear[id];if(!d||!s.bag[id])return '所持していません';
  if(id==='smoke')return '伝説級の発覚で自動使用';
  if(d[1]!=='all'&&d[1]!==s.scene)return where[d[1]]+'で使用';
  if(this.locked||s.notices.length||s.end!==null)return '今は使えません';
  if(id==='drink')return this.playing?'勝負の合間に使用':'';
  if(!['sl','rl','bj'].includes(s.scene))return '卓に着いてから使用';
  if(d[1]==='bj'){
   if(s.phase!=='play')return 'カードが配られた後に使用';
   if(id==='pen'&&this.markTarget===null)return '印のない絵札が必要です';
   if(id==='mirror'&&s.bj.peek)return '伏せ札は見えています';
   return ''
  }
  if(id==='remote')return s.phase==='spin'&&s.age-s.rl.start<R.spinDuration-1.2?'':'ボールの回転中に使用';
  if(s.phase!=='ready')return '次の勝負を始める前に使用';
  if(id==='thread'||id==='fake'){
   if(s.buff.fake||s.buff.thread)return 'すでに無料です';
   if(s.scene==='rl'&&!this.sum)return '先にチップを置こう'
  }
  if(id==='magnet'&&!this.on('red')&&!this.on('black'))return '赤か黒に賭けてから使用';
  if(id==='screw'&&this.mostBet(true)==null)return '一点賭けの後に使用';
  return ''
 }
 use(id,skill,data={}){
  const reason=this.requirement(id);if(reason)return this.hint(reason);
  const s=this.s;let risk=gear[id][2],extra=0;
  if(id==='prism'&&this.rand()<.23||id==='remote'&&data.over){
   s.alarmUntil=s.age+3.2;this.line(id==='prism'?21:59);this.sound('error');this.send('look',{gaze:3});extra=.18
  }
  if(id==='key'&&this.owner===s.scene&&!this.distracted)extra=.49;
  const ok=skill>=(id==='thread'||id==='swap'?.37:.21);if(id==='swap'&&!ok)extra=.34;
  if(this.caughtNow(id,risk,skill,extra))return false;
  if(id!=='thread'||!ok)if(--s.bag[id]===0)delete s.bag[id];
  if(!ok){this.sound('lose');return this.hint(gear[id][0]+'を落とした…')}
  let message='成功！ '+gear[id][0];
  switch(id){
   case 'thread':case 'fake':case 'prism':s.buff[id]=true;break;
   case 'key':s.hot=7;break;
   case 'pen':{const r=rank(this.markTarget);s.marks.push(r);message=r+' に印を付けた';break}
   case 'mirror':s.bj.peek=true ;break;
   case 'swap':{
    const hand=this.hand.cards,j=clamp(data.index||0,0,hand.length-1);
    let best=0,choice=hand[j];
    for(let i=0;i<52;i++){if(hand[j]%52===i)continue;const copy=hand.slice();copy[j]=i;const v=total(copy);if(v<=21&&v>best){best=v;choice=i}}
    hand[j]=choice;s.bj.changed=true;break
   }
   case 'magnet':s.buff.magnet=data.key==='black'&&this.on('black')?'black':this.on('red')?'red':'black';break;
   case 'screw':s.tilt=Number(this.mostBet(true));message='今夜は '+s.tilt+' の周辺が有利';break;
   case 'remote':{
    const a=s.rl,motion=wheelMotion(a,s.age),candidates=allNumbers.filter(n=>hits(this.highest,n)),main=this.pick(candidates);
    a.originalTarget=a.target;a.redirect={turn:motion.turn,at:motion.t};a.target=this.rand()<.83*skill?main:order[near(order.indexOf(main),this.pick([-2,-1,1,2]))];a.field=true;break
   }
   case 'drink':s.wobble=s.time+R.drunk;s.distract=s.age+11;this.line(136);break;
  }
  if(id!=='drink'){
   if(s.round)s.round.witness ||= this.rand()<.22;else s.buff.trick=true;
   this.line(this.pick(s.scene==='sl'?[22,62,63,105]:s.scene==='rl'?[17,59,60,115]:[173,62,63,116,117]))
  }
  this.sound('find');this.hint(message);
  if(id==='swap'&&total(this.hand.cards)===21)this.next();
  return true
 }

 get hand(){const a=this.s.bj;return a?.hands[a.active]}
 get canDouble(){const h=this.hand;return this.s.phase==='play'&&!!h&&h.cards.length===2&&this.s.chips>=h.bet}
 get canSplit(){return this.canDouble&&this.s.bj.hands.length===1&&value(this.hand.cards[0])===value(this.hand.cards[1])}
 deal(){
  const s=this.s,bet=this.stake;if(!this.prepare('bj',bet))return false;
  if(104-s.shoe.length>=R.cut){this.shuffle();this.hint('2デッキをシャッフルしました')}
  const a=s.bj={hands:[{cards:[],bet}],dealer:[],rival:[],guest:[],active:0,insurance:0,peek:false,bribe:false};
  for(let i=0;i<2;i++){this.hand.cards.push(this.draw());a.rival.push(this.draw());a.guest.push(this.draw());a.dealer.push(this.draw())}
  this.sound('deal');
  if(value(a.dealer[0])===1){s.phase='insurance';this.line(161)}
  else if(bj(this.hand.cards)||bj(a.dealer))this.finishBJ();
  else if(bj(a.rival))this.line(89);
  else if(total(this.hand.cards)===16)this.line(162);
  else{const id=this.pick([10,8,4,201]);this.line(id);if(id===10)this.send('later',{id:172})}
  return true
 }
 insure(take){
  const s=this.s,a=s.bj;if(!a||s.phase!=='insurance')return false;
  if(take){const cost=Math.floor(this.hand.bet/2);if(!this.pay(cost))return this.hint('チップが足りません');a.insurance=cost;this.sound('chip')}
  s.phase='play';if(bj(a.dealer)||bj(this.hand.cards))this.finishBJ();else this.line(202);return true
 }
 hit(){
  if(!this.hand||this.s.phase!=='play')return false;
  const h=this.hand,rash=total(h.cards)>=17&&!soft(h.cards);this.sound('card');h.cards.push(this.draw());if(rash)h.flaw=163;
  if(total(h.cards)>=21)this.next();else if(rash)this.line(163);else if(this.topHint())this.line(92);return true
 }
 stand(){if(this.s.phase!=='play'||!this.hand)return false;if(total(this.hand.cards)<=11)this.hand.flaw=164;this.sound('card');this.next();return true}
 next(){
  const a=this.s.bj;if(!a||!this.playing)return;
  if(a.active+1<a.hands.length){a.active++;this.hint('次の手札へ');if(total(this.hand.cards)===21)this.finishBJ()}
  else this.finishBJ()
 }
 split(){
  if(!this.canSplit)return false;
  const h=this.hand;this.pay(h.bet);const c=h.cards.pop();
  h.cards.push(this.draw());this.s.bj.hands.push({cards:[c,this.draw()],bet:h.bet});
  this.line(171);this.sound('deal');if(total(h.cards)===21)this.next();return true
 }
 double(){
  if(!this.canDouble)return false;
  const h=this.hand;this.pay(h.bet);h.bet*=2;this.line(203);h.cards.push(this.draw());this.sound('deal');this.next();return true
 }
 bribe(){
  const s=this.s,a=s.bj;if(!a||s.phase!=='play'||a.bribe)return false;
  if(!this.pay(R.bribe))return this.hint('チップが足りません');
  a.bribe=true;this.hand.cards=[this.draw(),this.draw()];this.line(131);this.sound('deal');
  if(total(this.hand.cards)===21)this.next();return true
 }
 finishBJ(){
  const s=this.s,a=s.bj;if(!s.round||!a)return false;
  const dealerNatural=bj(a.dealer);
  if(!dealerNatural){while(total(a.rival)<(s.drunk?19:17))a.rival.push(this.draw());while(a.guest&&total(a.guest)<18)a.guest.push(this.draw());while(total(a.dealer)<17)a.dealer.push(this.draw())}
  const dealer=total(a.dealer);
  let gross=dealerNatural?3*a.insurance:0,quote=null;
  for(const h of a.hands){
   const t=total(h.cards),natural=a.hands.length===1&&bj(h.cards)&&!a.changed&&!a.bribe;
   const factor=t>21?0:dealerNatural?+natural:natural?2.5:dealer>21||t>dealer?2:t===dealer?1:0;
   gross+=h.bet*factor;h.name=t>21?'バースト':natural&&!dealerNatural?'ブラックジャック':factor===1?'引き分け':factor?'勝ち':'負け';
   if(t>21)quote=this.pick([165,168]);else if(factor===2.5)quote=170
  }
  // Bad reasoning is answered before the result is, even when it paid off.
  const flaw=a.hands.find(h=>h.flaw);if(flaw)quote=flaw.flaw;
  if(quote===null){const net=gross-s.round.paid;quote=net>=300?this.pick([204,11,209,211]):net>0?dealer>21?this.pick([167,214]):this.pick([166,11,209,210]):net<0?this.beside(a):169}
  return this.settle(Math.floor(gross),a.hands.map(h=>h.name).join(' / '),quote)
 }
 // Losing alone or in company: a neighbour's own hand decides who speaks up.
 beside(a){const d=total(a.dealer),r=total(a.rival),y=total(a.guest??[]);if(r>21)return 88;if(y>21)return 199;if(y>d||d>21)return this.pick([200,168]);return this.pick([168,212,213])}
 on(k){return this.s.bets.reduce((n,b)=>b.k===String(k)?n+b.amount:n,0)}
 place(key,amount=this.stake){
  const s=this.s,k=String(key);
  if(s.scene!=='rl'||this.busy||s.phase!=='ready'||this.locked||!(Object.hasOwn(outside,k)||allNumbers.includes(Number(k)))||amount<10||amount%10)return false;
  if(this.on(k)+amount>this.spotLimit)return this.hint('1か所の上限は'+fmt(this.spotLimit));
  if(this.sum+amount>this.limit)return this.hint('合計の上限は'+fmt(this.limit));
  if(!s.buff.fake&&this.sum+amount>s.chips)return this.hint('チップが足りません');
  s.bets.push({k,amount});this.sound('chip');
  if(k==='black'||k==='red')this.line(k==='black'?15:14);
  return true
 }
 undo(){const s=this.s;if(!s.bets.length||this.playing)return false;s.bets.pop();this.sound('chip');return true}
 spin(){
  const s=this.s;if(!this.sum)return this.hint('先にチップを置こう');if(!this.prepare('rl',this.sum))return false;
  let target=this.pick(order);
  if(s.tilt!==null&&this.rand()<.65)target=order[near(order.indexOf(s.tilt),this.pick([-1,0,1]))];
  if(s.buff.magnet&&this.rand()<.58)target=this.pick(order.filter(n=>toColor(n)===s.buff.magnet));
  s.rl={start:s.age,target,rival:this.on('black')>this.on('red')&&this.rand()>.36?'red':'black',bets:[...s.bets]};
  s.phase='spin';this.line(this.pick([16,98]));this.sound('wheel');return true
 }
 finishWheel(){
  const s=this.s,a=s.rl;if(!s.round||!a)return false;
  const n=a.target,w=a.bets.filter(b=>hits(b.k,n)),gross=w.reduce((v,b)=>v+b.amount*mult(b.k),0),c=toColor(n);
  const quote=n===0&&!gross?95:c==='red'?93:c==='black'&&a.rival==='black'?94:gross?117:97;
  return this.settle(gross,({green:'緑',red:'赤',black:'黒'})[c]+' '+n,quote,{wins:w.map(x=>wheelLabel(x.k))})
 }
 pull(){
  const s=this.s;if(!this.prepare('sl',this.stake))return false;
  s.sl={start:s.age,phase:[0,1,2].map(()=>this.rand()*12),stops:[null,null,null],hot:s.hot>0,prism:!!s.buff.prism,slipped:[],seq:[],rival:[]};
  if(s.hot>0)s.hot--;s.phase='spin';this.sound('pull');this.line(this.pick([19,103,46,192]));return true
 }
 // The symbols run from top to bottom, so the place on the strip counts down.
 reel(i){const s=this.s,a=s.sl;return a?(a.stops[i]??((a.phase[i]-(s.age-a.start)*1000/R.step[i])%12+12)%12):[5,0,4][i]}
 stop(i){
  const s=this.s,a=s.sl;
  if(!a||!s.round||s.phase!=='spin'||a.stops[i]!==null)return false;
  let idx=Math.round(this.reel(i))%12;
  if(a.prism&&this.rand()<.88)idx=0;
  else if(a.hot&&a.seq.length&&this.rand()<.48)idx=a.stops[a.seq[0]];
  else if(!a.prism&&!a.hot&&this.rand()<R.slip){idx=(idx+11)%12;a.slipped.push(i)}
  a.stops[i]=idx;a.seq.push(i);this.sound('stop'+i);
  if(a.seq.length<3)return true;
  const {grid,wins,gross}=slotLines(a.stops,s.round.stake),row=grid[1],triples=grid.filter(r=>r.every(x=>x===r[0]));
  const triple=triples.length>0;
  a.rival=this.rand()<(s.drunk?.045:.018)?[0,0,0]:[0,1,2].map(()=>Math.floor(this.rand()*12));
  const jackpot=triples.some(r=>r[0]==='seven'),rivalWin=a.rival.every(v=>!v);
  if(rivalWin)s.distract=s.age+7;
  const label=jackpot?'JACKPOT':triple?triples.length+'ライン揃い':gross?'チェリー':'はずれ';
  return this.settle(gross,label,jackpot?100:rivalWin?20:triple?this.pick([104,198,193]):gross?101:a.slipped.length?this.pick([102,194]):null,{row,rivalWin,grid,wins})
 }
}
