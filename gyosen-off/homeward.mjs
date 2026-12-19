export const returnSwitch=Object.freeze({x:.22,y:1.12,z:4.77});
export const harborDuration=5.5;
const outcome={
 full:['全員で帰ろう','借金完済。船長が全員そろったのを確かめる。埠頭で肩の力が抜けたそのとき、オンダスが言った。「明日も出るぞ」'],
 bonus:['生還者ボーナス','借金完済。取り分は予定より多かった。港についても、人数分より多く並べた席は誰も片づけなかった。'],
 escape:['逃げるが勝ち','船は港に着いた。「もう二度と乗らん」と口にした瞬間、ポケットのスマホに返済通知が来た。'],
 empty:['釣果ゼロ、全員無事','網は空っぽ。船長は全員の顔を見渡して、ひと言。「何しに来たんだ、俺たち」'],
 mirror:['帰港したのは誰？','「ほな、記念に一枚」'],
};
const entries={
 kraken:'クラーケン突破',pirate:'海賊船を撃退',salvage:'廃船の金庫を回収',wreckLost:'廃船が霧へ消えた',
 coldstore:'オンダスの深夜の帰還から生還',mirrorSaved:'本物のヌーさんを救出',mirrorLost:'水中カメラに残った姿',crabArrow:'矢印をカニから救出',crabFish:'カニから幻マグロを回収',crabLost:'カニに戦利品を持っていかれた',
 kite:'矢印が船を離脱',tv:'小型テレビ騒動',camera:'カメラが沖へ流された',captain:'船長が船を離脱',
};
const stories={
 kraken:'港に着いても、船底を叩く音を誰も確認しにいかなかった。',
 pirate:'港の見張り台に、海賊旗が一本だけ届けられた。',
 salvage:'回収した金庫は、鍵のないまま港の倉庫へ運ばれた。',
 coldstore:'手すりに残った濡れた手形は、港に着いても乾かなかった。',
 mirrorSaved:'ヌーさんは帰港してからも、水面にカメラを向けなかった。',
};
export function mayReturn(s){
 return !s.end&&['deck','cast','bite'].includes(s.phase)&&!s.deckPropEvent&&!(s.suzukiExile>0);
}
export function computeHome(s){
 const crewIds=['player',...Object.keys(s.crew).filter(k=>s.crew[k].active)];
 const crew=crewIds.length,paid=s.debt===0,keys=s.voyageEvents??[];
 const route=keys.includes('mirrorLost')?'mirror':paid?(crew===5?'full':'bonus'):
                s.landingSeq===0&&s.pool===0&&crew===5&&keys.length===0?'empty':'escape';
 const [title,text]=outcome[route];
 return {route,title,text,crew,crewIds,paid,share:s.share,debt:s.debt,pool:s.pool,spent:s.shopSpent,
  log:keys.map(k=>entries[k]).filter(Boolean),epilogue:Object.keys(stories).filter(k=>keys.includes(k)).map(k=>stories[k]),
  mirrorSide:route==='mirror'?s.mirrorSide:null,recorded:crew+(route==='mirror'?1:0)};
}
