// The nine regulars at the poker table: what they say, how they sit when they
// hold something and when they hold nothing, and the note that gives them away.
const {sin,abs,floor}=Math;
export const tones={arrow:'#8ce7c8',ondas:'#ffb98f',garu:'#ffab4a',nu:'#d9b48a',suzuki:'#a9c8ff',kumo:'#dfe6f5',ina:'#ffd34d',yoshio:'#9fd98a',pero:'#f0b7d0'};
export const lines={
 arrow:{hi:'ポーカーか！ ワイの矢印は、勝つほうを指すんやで',strong:['……ま、まあ、ぼちぼちやな','お、おう。ちょっと乗っとこかな'],bluff:['よ、余裕や！ ワイ、めっちゃ余裕やで！','ふ、震えてへん！ これは武者震いや！'],even:['ついていくで','どないしよかな……ほな、いこか'],fold:'あかん、降りるわ',win:'よっしゃー！ 矢印の言うとおりや！',lose:'なんでやねーん！',bust:'すっからかんや……。帰るわ',
  strongNote:'強い手だと、足が勝手に跳ねる',bluffNote:'ブラフだと「余裕」と言いながら震える'},
 ondas:{hi:'ポーカーか。顔に出るやつから負けるんだぜ',strong:['…………','……ああ'],bluff:['オラァ！ 来いよ！ 降りるなら今のうちだぞ！！','俺の手はヤバいぞ！ マジでヤバいからな！！'],even:['付き合ってやるよ','まあ、見ててやる'],fold:'チッ、降りだ',win:'見たか。これがオンダスだ',lose:'クソッ、もう1回だ！',bust:'……金、貸してくれ。冗談だ。帰る',
  strongNote:'強い手だと、急に黙りこむ',bluffNote:'ブラフだと、怒鳴って前に乗り出す'},
 garu:{hi:'昭和のポーカーを教えてやる。灰皿は手元に置いておけ',strong:['ふふん。若いの、無理はするなよ？ 今日は冷えるしな','まあまあ、ゆっくりやろうじゃないか。茶でも飲むか？'],bluff:['なんだその目は！！ 俺が嘘をつく顔に見えるか！！','昭和の男は引かん！！ 引かんと言ったら引かん！！'],even:['ふん。受けて立つ','まだまだ、これからだ'],fold:'……今日のところは勘弁してやる',win:'ガハハハ！ 年季が違うわ！',lose:'なにィ！？ もう一度めくってみろ！！',bust:'財布が空だ……。母ちゃんには言うなよ',
  strongNote:'強い手だと、気味が悪いほど優しくなる',bluffNote:'ブラフだと、赤くなって怒鳴る'},
 nu:{hi:'まいど。ええカード、そろえてまっせ。……冗談ですわ',strong:['お客さん、降りたほうがお得でっせ。いや、親切で言うてますねん','悪いこと言わん、やめときなはれ'],bluff:['これはええ手でっせ！ ほんまでっせ！ 今だけでっせ！','いやあ、強い強い。誰も後ろにおらへんよな？'],even:['ほな、お付き合いしまひょ','ぼちぼち、いきまひょか'],fold:'損切りも商売のうちや',win:'まいどおおきに！',lose:'仕入れ、間違えたわ……',bust:'本日、閉店ですわ',
  strongNote:'強い手だと、親切に「降りろ」とすすめる',bluffNote:'ブラフだと、きょろきょろ後ろを見る'},
 suzuki:{hi:'本日はプレイヤーとして失礼します。実況は、我慢します',strong:['レイズいたします。以上です','こちらでお願いいたします'],bluff:['さあ鈴木、ここで出た！ 勝負の一手！ 会場がどよめいております！！','おっと鈴木、自信満々だ！ これは強い、強いに違いない！！'],even:['では、続けます','お付き合いいたします'],fold:'失礼します。降ります',win:'鈴木、勝ちました！ 勝ってしまいました！！',lose:'おおっと鈴木、敗れました……',bust:'お給料日まで、失礼いたします',
  strongNote:'強い手だと、背すじを伸ばして事務的に話す',bluffNote:'ブラフだと、自分を実況しはじめる'},
 kumo:{hi:'もくもく〜。トランプ、しめらせたらごめんね〜',strong:['ふわ〜。いいきぶん〜','もくもく〜。おそらがたかいね〜'],bluff:['……はれだよ〜。あめじゃ、ないよ〜','ぽつぽつ……。な、なんでもないよ〜'],even:['もくもく〜。いくよ〜','かぜまかせ〜'],fold:'おりるね〜。しとしと……',win:'もくもく〜！ かっちゃった〜',lose:'ざあざあ……',bust:'すっかり、からっと、はれちゃった〜',
  strongNote:'強い手だと、うれしくて高く浮く',bluffNote:'ブラフだと、沈んで汗みたいな雨がふる'},
 ina:{hi:'ポーカーは確率と論理のゲームです。感情の入る余地はありません！',strong:['レイズです。','乗ります。根拠はあります。'],bluff:['強い人は賭けます。私は賭けました。ゆえに私は強い！ ……あれ、逆は真とは限らない？ いえ、今回だけは真です！','私は一度もブラフをしたことがありません。前回のブラフも、完璧でした。つまり今回も本物です！','負ける確率は0％です。残りの30％は、えーと、誤差です！ したがって私の勝ちが導かれます！'],even:['期待値は、ほぼ釣り合っています','続行が妥当と判断します'],fold:'期待値がマイナスです。降ります',win:'証明終了です！！',lose:'その結論は、確率的に納得できません！！',bust:'資金がゼロなので、参加の前提が成り立ちません……',
  strongNote:'強い手だと、短く言い切る',bluffNote:'ブラフだと説明が長くなり、話のつじつまが合わなくなる'},
 yoshio:{hi:'なめんな！ ポーカーも女も、俺は200人切りだ！',strong:['この手は基礎がしっかりしてるな。柱も太い。いい建物だ','見ろよ、この天井の梁。……ああ、レイズだ'],bluff:['なめんな！！ 俺は200人切りだぞ！！','余裕だよ余裕！ ……だれか助けろや！'],even:['しょうがねえ、付き合うか','まあ、もう一声だな'],fold:'……今日は見逃してやる',win:'なめんな！ これが俺の実力だ！',lose:'だれか助けろや！！',bust:'また負けた……。だれか、助けろや……',
  strongNote:'強い手だと、落ち着いて建物の話をする',bluffNote:'ブラフだと、「なめんな！」と200人切りの自慢が出る'},
 pero:{hi:'どうも。普通のおじさんです。お手やわらかに',strong:['帰りに、プリンを買おうと思いましてね。2個','いやあ、今夜はいい夜ですねえ'],bluff:['ふ、普通です。普通の手ですよ。ええ、普通です','あの、これは、その、普通に強いといいますか……'],even:['では、もう少しだけ','はい、普通に続けます'],fold:'無理はしません。降ります',win:'おお、勝ってしまいました。プリンです',lose:'まあ、普通ですねえ……',bust:'今夜は、プリンなしですね……',
  strongNote:'強い手だと、うれしそうにプリンの話をする',bluffNote:'ブラフだと、「普通」を何度も言って汗をふく'}
};
// Posture. Returns the figure's moves, a sign over the head and how red it is.
export function bearing(id,mood,t){
 if(mood==='strong')return ({
  arrow:{o:{hop:.11*abs(sin(t*9)),roll:.05*sin(t*9)},sign:''},ondas:{o:{lean:-.13,look:.14},sign:''},garu:{o:{lean:-.1,roll:.1*sin(t*1.8),tilt:.16*sin(t*1.8)},sign:'note'},
  nu:{o:{lean:.2,look:-.06,tilt:.1},sign:''},suzuki:{o:{lean:-.11,look:-.12},sign:''},kumo:{o:{dy:.34+.06*sin(t*2.2),roll:.08*sin(t*1.7)},sign:'note'},
  ina:{o:{look:-.08,lean:-.06},sign:''},yoshio:{o:{look:-.34,turn:.5*sin(t*.8)},sign:''},pero:{o:{roll:.13*sin(t*2.6),tilt:.1*sin(t*2.6)},sign:'note'}})[id];
 if(mood==='bluff')return ({
  arrow:{o:{dx:.028*sin(t*47),roll:.04*sin(t*39)},sign:'sweat'},ondas:{o:{lean:.3+.12*abs(sin(t*7)),look:-.1,roll:.05*sin(t*14)},sign:'bang',heat:.35},garu:{o:{lean:.24,roll:.035*sin(t*31),look:-.05},sign:'bang',heat:1},
  nu:{o:{turn:.95*sin(t*3.1),twist:.35*sin(t*3.1)},sign:'sweat'},suzuki:{o:{lean:.2,roll:.13*sin(t*8),turn:.3*sin(t*5),hop:.05*abs(sin(t*8))},sign:'bang'},kumo:{o:{dy:-.17+.02*sin(t*3),lean:.12},sign:'sweat',grey:1},
  ina:{o:{lean:.13,roll:.05*sin(t*6),tilt:.08*sin(t*4)},sign:'sweat',talky:true},yoshio:{o:{lean:.22,roll:.12*sin(t*10),look:-.12},sign:'sweat',heat:.3},pero:{o:{look:.32,dx:.014*sin(t*33),turn:.2*sin(t*2)},sign:'sweat'}})[id];
 return {o:{},sign:''}
}
// What a hard look tells you. This never lies.
export const stare={
 strong:{arrow:'足もとが小刻みに跳ねている',ondas:'息ひとつ乱れていない',garu:'口もとがゆるんでいる',nu:'こちらを心配そうに見ている',suzuki:'背すじがぴんと伸びている',kumo:'いつもより高く浮いている',ina:'しっぽがゆったり揺れている',yoshio:'天井の梁をうっとり眺めている',pero:'プリンの顔をしている'},
 weak:{arrow:'矢印の先まで震えている',ondas:'声が大きいわりに、目が泳いでいる',garu:'額に青すじ。灰皿を持つ手が震えている',nu:'出口の場所を確かめている',suzuki:'小声で自分を実況している',kumo:'足もとに水たまりができている',ina:'説明の前提が、さっきと変わっている',yoshio:'「助けろや」と口が動いている',pero:'ハンカチがびしょびしょだ'},
 even:{arrow:'首をひねっている',ondas:'カードをもう一度見た',garu:'あごをさすっている',nu:'そろばんをはじいている',suzuki:'まばたきが少し多い',kumo:'ふわふわしている',ina:'計算の途中のようだ',yoshio:'腕を組んで考えている',pero:'普通だ'}
};
export const verdict={strong:'かなり強そうだ',weak:'強い手ではない',even:'五分五分といったところ'};
export const pickLine=(list,seed)=>list[floor(abs(seed))%list.length];
