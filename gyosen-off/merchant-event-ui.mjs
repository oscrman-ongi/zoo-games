const names={salvage:'沈没船の金庫',mirror:'真下の漁船',crab:'氷塊の暴れガニ'};
const labels={salvage:'廃船引き揚げ',mirror:'水中カメラ',crab:'氷の競り'};

const tones={
 salvage:{intro:[[1.3,'reelEngage'],[2.55,'deepPull'],[3.2,'splash'],[4.65,'crack'],[5.18,'tunaHull'],[6.3,'splash'],[8.4,'reelFree']],win:[[0,'reelEngage'],[1.7,'tunaHull'],[2.15,'land']],lose:[[0,'lineSnap'],[1.5,'gust'],[2.3,'splash']]},
 mirror:{intro:[[3.1,'underwater'],[6.0,'mirrorPing','suzuki'],[7.8,'splash'],[10.9,'underwater'],[12.5,'mirrorPing','ondas'],[14.5,'mirrorPing','arrow'],[15.7,'splash'],[18.7,'underwater'],[20.2,'mirrorDrone','nu'],[23.1,'splash'],[24.6,'mirrorPing']],win:[[.68,'throw'],[1.9,'splash'],[2.2,'mirrorPing']],lose:[[.68,'throw'],[1.9,'splash'],[2.2,'mirrorDrone']]},
 crab:{intro:[[1.42,'step'],[2.12,'step'],[4,'crack'],[5,'tunaHull'],[6.9,'reelEngage']],win:[[0,'reelEngage'],[1.16,'land'],[2.20,'splash']],lose:[[0,'lineSnap'],[2.20,'splash']]},
};
const cutLines=[
 [.5,'ヌートリア','甲板から、カメラを海に入れるで。'],
 [4.0,'ヌートリア','同じ船や。下にも人影が見えるで……。'],
 [6.21,'ヌートリア','……船長が消えた。','suzuki'],
 [8.15,'鈴木さん','俺ならここにいるぞ。何を見たんだ？','suzuki'],
 [13.05,'ヌートリア','オンダスの人影が消えた……。','ondas'],
 [16.0,'ヌートリア',e=>e.aboard?.ondas&&e.aboard?.arrow?'こっちには矢印もオンダスもおる。どうなっとんねん。':e.aboard?.ondas?'こっちのオンダスは消えとらん。':e.aboard?.arrow?'こっちの矢印は消えとらん。':'こっちの甲板は何も変わらへん。'],
 [20.45,'ヌートリア','待ってくれ。向こうのワイまで消えた……。','nu'],
 [24.1,'ヌートリア？','おーい。ワイのカメラ、返してや。'],
];
const salvageLines=[
 [1.08,'甲板','フックが海底で何かに掛かった。'],
 [3.55,'甲板','重すぎる。金庫だけじゃないぞ。'],
 [7.0,'甲板','廃船の古いロープがフックに絡んだ。横に引いて、ぴんと張ったら切れ！'],
];
const aboard=(e,id)=>!id||!e.aboard||e.aboard[id]===true;
const cutView=t=>t<3.1?'甲板 ｜ 肉眼':t<7.8?'海中 ｜ カメラ':t<10.9?'甲板 ｜ 肉眼':t<15.7?'海中 ｜ カメラ':t<18.7?'甲板 ｜ 肉眼':t<23.1?'海中 ｜ カメラ':'甲板 ｜ 肉眼';
export function createMerchantEventUI(F,{snd,fightShake,showLine,choice}){
 const get=id=>F.querySelector('#'+id),root=get('merchantEvent');
 const text=(id,value)=>{const label=get(id);if(label.textContent!==value)label.textContent=value;};
 for(const b of root.querySelectorAll('button')){
  b.addEventListener('click',()=>{const v=b.dataset.choice;choice(v==='left'?-1:v==='right'?1:v);});
 }
 let last=null,lastStage='',lastAge=-1,lastCue=0;
 function setHidden(id,v){const el=get(id);if(el.hidden!==v)el.hidden=v;}
 function step(e){
  root.hidden=!e;
  if(!e){last=null;lastStage='';F.removeAttribute('data-merchant-event');return;}
  F.dataset.merchantEvent=e.kind;
  if(last!==e||lastStage!==e.stage){lastCue=last===e?lastCue:e.cueSeq;lastAge=-1;lastStage=e.stage;last=e;}
  for(const [at,id,subject] of tones[e.kind][e.stage]??[])if(lastAge<at&&e.age>=at&&aboard(e,subject)){
   snd(id);if(['tunaHull','crack','lineSnap'].includes(id))fightShake(.18,[28,18,24]);
   if(id==='splash'&&e.stage!=='intro')fightShake(.13,[24,16]);
  }
  if(e.stage==='intro')for(const [at,speaker,line,subject] of e.kind==='mirror'?cutLines:e.kind==='salvage'?salvageLines:[]){
   if(lastAge<at&&e.age>=at&&aboard(e,subject))showLine(speaker,typeof line==='function'?line(e):line,2.62);
  }
  if(lastCue!==e.cueSeq){lastCue=e.cueSeq;
   if(e.cue==='impact'){snd('lineSnap');snd('tunaHull');fightShake(.3,[50,22,30]);}
   else if(e.cue==='salvageCut'){snd('lineSnap');snd('reelFree');fightShake(.20,[36,19]);}
   else if(e.cue==='tension')snd('fishDrag');
   else if(e.cue==='pull'){snd('reelEngage');fightShake(.12,[18]);}
  }
  lastAge=e.age;
  const play=e.stage==='play',crab=e.kind==='crab',mirror=e.kind==='mirror',salvage=e.kind==='salvage',out=e.stage==='win'||e.stage==='lose';
  text('merchantEventType',labels[e.kind]);text('merchantEventTitle',names[e.kind]);
  const compare=mirror&&e.stage==='intro';
  setHidden('merchantEventStatus',!compare&&(!play||mirror));
  if(compare)text('merchantEventStatus',cutView(e.age));
  root.dataset.compare=compare?(cutView(e.age).startsWith('海中')?'water':'deck'):'';
  setHidden('salvageControls',!salvage||!play);
  if(salvage&&play){
   const cut=get('salvageCut');
   cut.setAttribute('aria-disabled',String(!e.haulReady||!!e.impact));
   cut.classList.toggle('go',e.haulReady&&!e.impact);
   get('salvageLeft').classList.toggle('hint',e.haulSide===-1&&!e.impact);
   get('salvageRight').classList.toggle('hint',e.haulSide===1&&!e.impact);
   text('salvageCut',e.impact?'…':e.haulReady?'ロープを切る':e.haulTension>.15?'張っている…':'ロープが緩い');
   text('merchantEventStatus','絡まり '+Math.min(3,e.beat+1)+'/3 ｜ '+Math.ceil(e.remaining)+'秒');
  }
  if(play&&crab)text('merchantEventStatus',Math.ceil(e.remaining)+'秒'+(e.choice?'　・　巻き取り '+e.pulls+'/3':''));
  setHidden('mirrorChoices',!play||!mirror);
  setHidden('crabChoices',!play||!crab||!!e.choice);
  setHidden('crabPull',!play||!crab||!e.choice);
  if(crab){const b=get('crabPull');b.setAttribute('aria-disabled',String(!e.open));b.classList.toggle('go',e.open);text('crabPull',e.open?'今だ！ 引く':'糸が緩むのを待つ');}
  const banner=out?e.stage==='win'?{
   salvage:'金庫を回収　＋65,000,000円',mirror:'本物のヌーさんを救った',crab:e.choice==='fish'?'幻マグロを回収　＋54,000,000円':'矢印を救出した'
  }[e.kind]:{salvage:'曳航ロープが切れた',mirror:'残ったのは、偽物だった',crab:'カニは海へ逃げていった'}[e.kind]:'';
  const tip=out?(e.age>=((mirror||salvage)?2.2:1.6)?banner:''):!play?'':salvage?(e.impact?(e.impact.cut?'古いロープを切った':'ロープに引かれた！'):e.haulReady?'ピンと張った！ 今だ、切れ！':'古いロープが絡んだ。'+(e.haulSide<0?'左':'右')+'にスワイプして張ろう'):mirror?'本物は、レンズにヒビのあるカメラを持っている。偽物を海へ。':!e.choice?'助けるのは片方だけ。竿を掛ける先を選ぶ。':e.open?'下スワイプでも引ける': '張った糸をいなして、次の隙を待とう';
  setHidden('merchantEventTip',!tip);text('merchantEventTip',tip);
  root.dataset.stage=e.stage;
 }
 return {step,reset(){step(null);}};
}
