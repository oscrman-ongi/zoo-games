// Secondary dialogue. Never changes gameplay state or replaces core instructions.
const NAMES={suzuki:'鈴木さん',ondas:'オンダス',nu:'ヌートリア',arrow:'矢印',garu:'ガルおじ'};
const BANKS={
  deck:[
    ['nu','ワイのカメラ、防水ケースに入れといて正解やったわ。'],
    ['suzuki','俺の帽子、飛びそうで飛ばないだろ。顎ひもが仕事してる。'],
    ['ondas','水揚げゼロで朝礼は終われん。返事より先に竿を出せ！'],
    ['arrow','一億なあ。ワシ、一億どころか一回もウキ見えてへんで。'],
    ['nu','小魚はワイに任せてな。マグロは一緒に写真撮ろか。'],
    ['suzuki','あの波を越えたら少し穏やかだ。俺はそう信じたい。'],
    ['arrow','船速落とさんの？　魚より先にワシが酔うわ。'],
    ['ondas','報告は結論からだ。で、何キロ釣った？'],
    ['nu','ええ光や。この波しぶき、写真にすると綺麗なんよ。'],
    ['suzuki','俺が前見る。お前らは釣りしてろ。俺の帽子は誰か見ててくれ。']
  ],
  cast:[
    ['arrow','結構飛んだやん。あれ、ウキもう見失ったわ。'],
    ['nu','竿先のちょんちょん、よう見ときや。底の魚も気づいとるで。'],
    ['suzuki','いいところに落ちた。俺も少しだけ手を緩めるぞ。'],
    ['ondas','アタリ待ちは休憩じゃない。竿先から目を離すな。']
  ],
  bite:[
    ['nu','来た来た！　逃す前に合わせや！'],
    ['arrow','沈んだで！　寝てる場合ちゃう！'],
    ['ondas','アタリだ！　迷うな、今合わせろ！']
  ],
  reel:[
    ['nu','慌てんで。走ってる間は巻かんでええ。止まったら一気にや。'],
    ['suzuki','そいつはでかい。俺が船の向きだけ保っておく。'],
    ['ondas','竿がしなってからが仕事だ。船べりまで寄せろ！'],
    ['arrow','竿よう曲がっとる。ワシより重そうや。たぶん。'],
    ['nu','巻く前に一枚……あかん、まず竿を持っとき。'],
    ['suzuki','波のてっぺんで力むなよ。そのまま、落ち着いて。']
  ],
  ready:[
    ['arrow','もう見えとる！　今ならいけるで！'],
    ['ondas','詰めが甘いと全部パーだ。網に収まるまで気を抜くな！'],
    ['suzuki','船べりまで来たぞ。網を入れる！']
  ],
  strained:[
    ['nu','糸が鳴っとる！　いったん指を離すんや。'],
    ['suzuki','無理に巻くな！　船底に入った時だけ、竿を横に振れ。']
  ],
  catch:[
    ['nu','顔上げて！　マグロのほうがカメラ目線やんか。'],
    ['ondas','よし、次の朝礼に出せる数字だ。次もこの調子で釣ってみろ！'],
    ['suzuki','見たか今の。俺はもう帰って自慢していいと思う。'],
    ['arrow','いくらになる？　ちゃう、今のは独り言や。'],
    ['nu','ええマグロや。ワイのまな板からはみ出すで。'],
    ['ondas','記念写真は一枚だ。二枚目の時間で次の竿を出せ！']
  ],
  crewCatch:[
    ['suzuki','釣果に入れたぞ。誰が釣っても、取り分は全員で割るからな。'],
    ['arrow','小さいからって侮るなよ。ゼロより大きいねん。'],
    ['ondas','小魚も帳簿には載る。だが今日の目標はマグロだ！'],
    ['nu','ワイのまな板は任せて。そっちは竿から手を離さんでええよ。']
  ],
  miss:[
    ['nu','気にせんでええよ。ワイもシャッター切るの遅れたし。次や。'],
    ['arrow','惜しっ！　今の魚には逃げ足があったな。足ないけど。'],
    ['ondas','逃がした魚は売上に入らん。反省は一言、次の竿を出せ！'],
    ['suzuki','竿が残ってりゃまだやれる。俺は魚のいるとこ走るよ。']
  ],
  dry:[
    ['ondas','この水揚げゼロ、報告書にどう書く気だ。海のせいにするなよ。'],
    ['suzuki','帽子の手入れが二周終わったぞ。そろそろ釣れないか。'],
    ['nu','ワイ、小魚さばく係なんやけど。まな板が一番ヒマや。'],
    ['arrow','金の話ばっかしてたら、海の方が黙り込んどるやん。']
  ],
  angry:[
    ['suzuki','俺の船だぞ。ケンカで時間を潰すのだけはやめてくれ。'],
    ['arrow','全員、さっきから一言も喋らへん。こういう沈黙が一番イヤやねん。'],
    ['ondas','黙ってりゃ魚が来るとでも思ってんのか。手を動かせ！']
  ],
  warnings:[
    ['nu','ワイ見てへんけど、あの顔は冗談で済む顔ちゃうで。'],
    ['suzuki','次は俺も止めきれんぞ。竿持って持ち場に戻れ。']
  ],
  kite:[
    ['arrow','うわっ、船ちっさ！　ワシ高いとこあかんねんて！'],
    ['nu','ワイこれ撮ったらあかんやつ？　あかんよな？'],
    ['suzuki','俺、漁船の上で凧を見たのは初めてだぞ。'],
    ['arrow','ワシにリールの音聞かせんといてくれ！　心臓に悪いねん！']
  ],
  arrowSky:[
    ['ondas','矢印！　空に上がるなら、せめて魚の群れを見つけてこい！'],
    ['nu','……写真は撮ったで。本人が戻ったら見せたる。'],
    ['suzuki','皆、水平線じゃなくて空を見ろ。俺も何言ってるか分からん。']
  ],
  arrowSea:[
    ['suzuki','……浮き輪探してくれ。俺は向こうを見とく。'],
    ['nu','ワイの写真、絶対あいつに見せられへんな。'],
    ['ondas','そこに浮き輪がある。取り分の計算より先にそっちだ！']
  ],
  exit:[
    ['suzuki','甲板の手すりから離れろ！　まだ海は荒れてんだぞ！'],
    ['nu','ワイのカメラはええ！　まず周り見いや！'],
    ['arrow','ええ加減にせえや！　漁に来たんちゃうんか！'],
    ['ondas','おい、朝礼で決めた持ち場に戻れ！　取っ組み合いは仕事じゃない！']
  ],
  brawl:[
    ['suzuki','俺の船で、勝手に決勝戦始めるな！'],
    ['ondas','今の肘、誰だ！　前に出ろ、話はそれからだ！'],
    ['nu','カメラ置いた！　もう知らんで！'],
    ['arrow','うるさいわ！　手すりに寄せんなや！'],
    ['suzuki','誰だ今、俺の帽子踏んだの！'],
    ['ondas','俺の話の途中で手を出すな！　順番に来い！'],
    ['nu','ワイに魚のときだけ優しくせえってか！']
  ],
  flare:[
    ['nu','水平線の向こう、今なんか光らへんかった？'],
    ['suzuki','俺が出した信号に、あんな返事は来ない。船影を探せ。'],
    ['ondas','あの船、こっちに向かってるぞ。ぼさっとするな、船首を見張れ！'],
    ['arrow','船長、あの船の旗、なんであんな黒いんや？']
  ],
  pirate:[
    ['suzuki','船首じゃない、右舷だ！　寄せられるな！'],
    ['garu','その魚箱ごと、ワシのもんや😡 逃がさんでぇ💢'],
    ['ondas','あのサーベルは飾りじゃない。腰が引けてるぞ、砲座につけ！'],
    ['nu','ワイのカメラは金目の物に入れんといてくれ！'],
    ['arrow','要求聞く前に旗見た時点で、分かってたやろこれ！'],
    ['garu','昭和の海やったらとっくに降参しとるわ😡 しぶとい奴らやで💢'],
    ['suzuki','あいつ、俺の進路に合わせてくる。離れてるうちに頼むぞ。'],
    ['garu','まだ抵抗する気かい💢 こっちの帽子が曲がってもうたやないか😡']
  ],
  piratePressure:[
    ['garu','こいつら……ワシの船に傷つけてタダで済む思うなよ😡💢'],
    ['suzuki','押し返してるぞ！　海賊船のほうが傾いてきた。']
  ],
  pirateExit:[
    ['nu','あの帽子だけ見えとるわ。……あ、帽子も沈んだ。'],
    ['ondas','全員いるな。点呼は終わりだ、持ち場に戻れ！'],
    ['suzuki','俺の船を守ってくれて助かった。波が収まったら漁に戻るぞ。'],
    ['arrow','命の取り分は減らんで良かったわ、ほんまに。']
  ],
  pirateResume:[
    ['nu','ワイのまな板、まだここやで。次はマグロ乗せよな。'],
    ['ondas','海賊は帰った。ひとり一億の目標は、まだ帰ってないぞ。']
  ],
  kraken:[
    ['nu','今見えたん、島やなくて足なんか……？'],
    ['ondas','足の本数なんか数えるな！　抜けられる水面だけ見ろ！'],
    ['arrow','足ばっかりや！　本体はどんだけでかいねん！'],
    ['suzuki','水柱が立つ前に沈むところを見ろ。泡のない側だ！'],
    ['nu','ワイのカメラのことはええ！　前だけ見とき！'],
    ['suzuki','波を越えた！　もう一枚、その先が抜け道だ！']
  ],
  krakenCrash:[
    ['ondas','浸水してるぞ！　次の水柱をよけろ、そこで踏ん張れ！'],
    ['nu','大丈夫や、まだ浮いてる！　空いてる方や！'],
    ['arrow','おおい、床が斜めやで！　これ元に戻るんか！？']
  ],
  krakenLast:[
    ['suzuki','波の向こうに朝日が見えた。あとひと踏ん張りだ！'],
    ['nu','もうちょい。何かにしがみついて、前見とき！']
  ]
};

const quiet={deck:10, cast:1.25, bite:2.75, reel:3.75, kite:2.25, brawl:3.6,
  pirateWait:2.45, pirate:4.2, pirateExit:2.4, kraken:3.4};
const phaseCue={cast:'cast',bite:'bite',reel:'reel',kite:'kite',brawl:'brawl',
  pirateWait:'flare',pirate:'pirate',pirateExit:'pirateExit',kraken:'kraken'};
const cuePhases={ready:['reel'],strained:['reel'],warnings:['deck'],
  catch:['deck','cast','reel'],crewCatch:['deck','cast','reel'],
  arrowSea:['deck','cast'],arrowSky:['deck','cast'],miss:['deck','cast'],
  exit:['brawl'],piratePressure:['pirate'],pirateResume:['deck','cast'],
  krakenCrash:['kraken'],krakenLast:['kraken'],dry:['deck','cast'],angry:['deck']};
const idleBank={deck:'deck',reel:'reel',kite:'kite',brawl:'brawl',pirate:'pirate',kraken:'kraken'};
const available=(s,id)=>id==='garu' ? s.phase==='pirate' || s.phase==='pirateExit' : s.crew?.[id]?.active&&!(id==='suzuki'&&s.suzukiKnocked)&&!(s.deckPropEvent?.kind==='tv'&&id==='ondas')&&!(s.deckPropEvent?.kind==='camera'&&id==='nu');

export function createBanter() {
  let last, now, due, plans, rounds, lastId, lastText, quietUntil, coreAt;
  function reset() {
    last=null; now=0; due=Infinity; plans=[]; rounds={};
    lastId=lastText=null; quietUntil=coreAt=0;
  }
  function queue(s, name, rank, delay, window = 4) {
    if(plans.some(e=>e.name===name))return;
    plans.push({name, rank, due:now+delay, expires:now+delay+window,
      phases:cuePhases[name]??[s.phase]});
  }
  function emit(s,name) {
    const bank=BANKS[name], start=rounds[name]??0;
    const byOrder=bank.map((_,i)=>(i+start)%bank.length)
      .filter(i=>available(s,bank[i][0]) && bank[i][1]!==lastText);
    if(!byOrder.length)return null;
    const pick=byOrder.find(i=>bank[i][0]!==lastId)??byOrder[0];
    const [id,text]=bank[pick];
    rounds[name]=(pick+1)%bank.length;lastId=id;lastText=text;
    const ttl=Math.min(4.6,Math.max(2.1,1.28+text.length*.036));
    quietUntil=now+ttl+.5;
    return {id,speaker:NAMES[id],text,ttl};
  }
  function step(s,dt=0) {
    if(!s)return null;
    if(last && s.time<last.time-.1)reset();
    now+=Number.isFinite(dt)?Math.max(0,dt):0;
    if(s.phase==='ending'||s.end){plans=[];return null}
    const prev=last, phase=s.phase, count=s.count, seq=s.event?.seq;
    const ledger=s.ledger?.length??0;
    const hits=s.ondasHits??0;
    last={phase,count,seq,ledger,hits, time:s.time, mood:s.mood, landable:s.landable,tension:s.tension,
      shipHP:s.shipHP,pirateHP:s.pirateHP,progress:s.progress,kiteOutcome:s.kiteOutcome};
    if(!prev || seq!==prev.seq) coreAt=now;
    if(!prev || phase!==prev.phase){
      const delay=quiet[phase]??10;
      due=now+delay;
      // A line planned for a previous phase is discarded unless the same
      // circumstance still applies to the new phase.
      plans=plans.filter(e=>e.phases.includes(phase));
      const kind=phaseCue[phase];
      if(kind)queue(s,kind,45,delay,phase==='cast'||phase==='bite' ? .7 : 3.1);
      if(prev?.phase==='pirateExit'&&phase==='deck')queue(s,'pirateResume',65,2.6);
    }
    if(prev){
      if(ledger>prev.ledger) {
        const recent=s.ledger[ledger-1];
        if(recent.special!=='pirate-loss')queue(s,recent.who==='player'?'catch':'crewCatch',recent.who==='player'?77:40,1.65,4);
      }
      if(s.kiteOutcome&&s.kiteOutcome!==prev.kiteOutcome)queue(s,s.kiteOutcome==='sky'?'arrowSky':'arrowSea',86,1.75);
      if(count<prev.count&&phase==='brawl')queue(s,'exit',80,1.3,3);
      if(phase==='deck'&&prev.phase==='reel'&&ledger===prev.ledger)queue(s,'miss',72,1.9);
      if(phase==='deck'&&prev.phase==='bite')queue(s,'miss',72,1.9);
      if(s.mood>=.52&&prev.mood<.52)queue(s,'dry',44,1.85,5);
      if(s.mood>=1&&prev.mood<1)queue(s,'angry',64,1.8,7);
      if(hits>prev.hits)queue(s,'warnings',82,1.75,3);
      if(s.landable&&!prev.landable)queue(s,'ready',87,1.45,2);
      if(s.tension>=.71&&prev.tension<.71)queue(s,'strained',78,.55,1.1);
      if(s.shipHP<prev.shipHP&&phase==='kraken')queue(s,'krakenCrash',95,1.3);
      if(s.progress>=.8&&prev.progress<.8&&phase==='kraken')queue(s,'krakenLast',77,.8);
      if(s.pirateHP<45&&prev.pirateHP>=45&&phase==='pirate')queue(s,'piratePressure',81,.85);
    }
    plans=plans.filter(e=>e.expires>=now&&e.phases.includes(phase));
    // Core actions (including quick button presses and hit alerts) have first priority.
    // Fishing windows are short, so only brief extra dialogue can follow.
    const buffer=phase==='cast'||phase==='bite' ? .95 : 1.35;
    if(now<coreAt+buffer||now<quietUntil)return null;
    const next=plans.filter(e=>e.due<=now).sort((a,b)=>b.rank-a.rank||a.due-b.due)[0];
    if(next){
      plans=plans.filter(e=>e!==next);
      const line=emit(s,next.name);
      if(line){due=now+(phase==='deck'?10:4.3);return line}
    }
    if(now<due || !idleBank[phase])return null;
    due=now+(phase==='deck'?10:4.3);
    return emit(s,phase==='deck'&&s.mood>.75?'angry':phase==='deck'&&s.mood>.52?'dry':idleBank[phase]);
  }
  reset();
  return {reset,step};
}
