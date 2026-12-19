const entries=[
 ['home-full','全員で帰ろう','帰港','全員そろったまま、借金を完済できる取り分で帰港。'],
 ['home-bonus','生還者ボーナス','帰港','仲間が減った航海で、借金を完済できる取り分で帰港。'],
 ['home-escape','逃げるが勝ち','帰港','一匹釣ったら、借金が残っているうちに帰港。'],
 ['home-empty','釣果ゼロ、全員無事','帰港','出港したら、釣りも寄り道もせず全員で帰港。'],
 ['home-mirror','帰港したのは誰？','帰港','ヌーさんがいるうちに商船の水中カメラを試す。救出に失敗したら帰港。'],
 ['exile','島流し','操業打ち切り','オンダスの警告は二度まで。三度目も手を出すと？'],
 ['boarded','海賊の逆襲','操業打ち切り','船室の信号弾で海賊船を呼ぶ。撃退が間に合わなければ……。'],
 ['sunk','深海の藻屑','操業打ち切り','船室の燃料缶を使ってから釣る。触手に船が耐えきれないと？'],
 ['coldstore','深夜の帰還','操業打ち切り','小型テレビをオンダスに渡す。しばらく待って、追いかけてくる相手に捕まると？']
];
export const endingEntries=Object.freeze(entries.map(Object.freeze));
export function endingIndexRows(record){
 return endingEntries.map(([id,title,category,hint])=>record.has(id)
  ? {known:true,title,detail:category+'・発見済み'}
  : {known:false,title:'？？？',detail:'ヒント：'+hint});
}
export const endingStorageKey='gyosen-off:ending-record:v1';
const valid=new Set(entries.map(e=>e[0]));
export function createEndingRecord(storage){
 let seen=new Set();
 try{
  const saved=JSON.parse(storage()?.getItem(endingStorageKey)??'[]');
  if(Array.isArray(saved))seen=new Set(saved.filter(id=>valid.has(id)));
 }catch{}
 return {
  has:id=>seen.has(id),
  get count(){return seen.size;},
  record(id){
   if(!valid.has(id)||seen.has(id))return false;
   seen.add(id);
   try{storage()?.setItem(endingStorageKey,JSON.stringify([...seen]));}catch{}
   return true;
  }
 };
}
