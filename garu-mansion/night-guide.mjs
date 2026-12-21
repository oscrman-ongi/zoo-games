// Compact copy for the existing controls. The bottom strip has one job at
// a time: advise a route, offer the choice, count down, or direct the exit.
import {
 PAIR_BONUS,MAIN_VALUE,ANNEX_VALUE,RING_EVERY,
 bellCount,displayState,hushed,man,paired,quote,shortRoute,shortZone,showcaseIds
} from './showcase.mjs';

const maxMask=(1<<showcaseIds.length)-1;
export function readAlbum(value){
 const mask=Number(value);
 return Number.isInteger(mask)&&mask>=0&&mask<=maxMask?mask:0;
}
function stamp(prize){
 const i=showcaseIds.indexOf(prize?.i);
 return i<0?0:1<<i;
}
export const albumCount=album=>showcaseIds.reduce((n,_,i)=>n+((album>>i)&1),0);
export const collected=(s,album)=>s.phase==='win'?album|stamp(s.night?.taken?.prize):album;
export const albumLabel=album=>'目玉収集 '+albumCount(album)+' / '+showcaseIds.length;

export function intro(s){
 const a=s.night;
 return {
  choice:'本館 '+man(MAIN_VALUE)+'　／　東別棟 '+man(ANNEX_VALUE),
  lead:'◇ 「'+a.pair.name+'」が先なら＋'+man(PAIR_BONUS)+'（'+shortRoute(a)+'側）'
 };
}
export function mapGuide(s,album){
 const a=s.night;
 const progress=albumLabel(album);
 if(a.taken){
  return {
   progress,
   pair:'★ '+a.taken.prize.name+'　'+man(a.taken.value)+(a.taken.bonus?'（◇込み）':''),
   home:'鈴を止めた回数 '+s.bells.muted+'　／　鳴った回数 '+s.bells.rang,
   east:s.bells.left?'足を止めるか隠れると鈴は鳴らない':'鈴はもう鳴らない',
   note:'入口から脱出すればコレクションに追加'
  };
 }
 const lead=paired(s)?'◇ 先取り成功　★の査定＋'+man(PAIR_BONUS):
  '◇ '+shortRoute(a)+' → '+shortZone(a.pair)+'「'+a.pair.name+'」';
 const offer=(label,o)=>'★ '+label+'・'+shortZone(o)+'　'+man(quote(s,o))+'　鈴'+bellCount(s,o)+'回'+(album&stamp(o)?' ✓':'');
 return {
  progress,pair:lead,home:offer('本館',a.main),east:offer('別棟',a.annex),
  note:'★は1点。開けると音が響く'
 };
}
export function nightStatus(s,escapable,outside,rank){
 const a=s.night,b=s.bells;
 if(!a)return null;
 if(outside)return {text:s.key?'◆ 玄関の鍵あり　侵入すると出口が封鎖':'地図で入口を選ぶ　◆は玄関の鍵',cue:'pair'};
 if(!s.roomKey&&s.n.state==='stun')return {text:'ガルおじをタップして私室の鍵を奪う',cue:'star'};
 if(b&&(b.left||s.time<b.showUntil)){
  const quiet=hushed(s);
  if(s.time<b.showUntil)return {text:b.feedback+(b.left?' ・ 残り'+b.left+'回':' ・ 終了'),cue:b.feedback==='鈴を止めた'?'safe':'alarm'};
  const coach=quiet?(s.p.hidden?'収納なら鳴らない':'そのままなら鳴らない'):'止まるか隠れると鳴らない';
  return {text:'鈴 '+b.until.toFixed(1)+'秒　'+coach,cue:quiet?'safe':'alarm',fraction:b.until/RING_EVERY};
 }
 if(!s.roomKey)return {text:s.n.rearm>0?'私室の鍵が必要　もう一度気絶させよう':'背後から気絶させて私室の鍵を奪う',cue:'pair'};
 if(!s.roomOpen)return {text:'私室の鍵あり　1階・北の奥庭の先へ',cue:'star'};
 if(!s.unlocked)return {text:'私室の奥の ■ で封鎖を解除',cue:'alarm'};
 if(escapable)return {text:rank+' 到達　玄関・西窓・通気口から脱出',cue:'safe'};
 if(a.taken)return null;
 if(!paired(s))return {text:'◇ '+shortZone(a.pair)+'の品を先に取ると★＋'+man(PAIR_BONUS),cue:'pair'};
 return {text:'★ 本館 '+man(quote(s,a.main))+' / 別棟 '+man(quote(s,a.annex)),cue:'star'};
}
export function resultGuide(s,oldAlbum){
 const taken=s.night?.taken;
 if(!taken)return '★ '+albumLabel(oldAlbum);
 const kept=s.phase==='win',album=collected(s,oldAlbum);
 const tag=!kept?'未回収':oldAlbum===album?'収集済み':'初入手';
 const bell=s.bells?.muted?' ・ 鈴を'+s.bells.muted+'回止めた':'';
 return '★ '+tag+'「'+taken.prize.name+'」 '+albumCount(album)+'/'+showcaseIds.length+bell;
}

// Silhouettes remain distinct with colour perception reduced. Draw over the
// base map, under the player, never reveal an out-of-view enemy or hidden loot.
export function drawSpecials(g,s,x0,y0,k){
 const a=s.night;
 if(!a)return;
 const x=o=>x0+o.x*k,y=o=>y0+o.z*k;
 for(const o of [a.pair,a.main,a.annex]){
  if(!!s.p.upper!==!!o.upper)continue;
  const state=displayState(s,o);
  if(state==='normal'||state==='empty')continue;
  const pair=state==='pair',steps=pair?4:10;
  g.beginPath();
  for(let i=0;i<=steps;i++){
   const ang=i*Math.PI*2/steps,r=pair?5.3:i%2?3.1:6.8;
   const u=x(o)+Math.sin(ang)*r,v=y(o)-Math.cos(ang)*r;
   if(i===0)g.moveTo(u,v);else g.lineTo(u,v);
  }
  g.strokeStyle='#081e28';g.lineWidth=2.45;g.stroke();
  g.fillStyle=pair?'#7fffe8':'#ffdc74';g.fill();
 }
 const b=s.bells;
 if(b?.echo&&!!s.p.upper===!!b.echo.upper&&b.echoUntil>s.time){
  g.strokeStyle='#ff8e84';g.lineWidth=1.4;
  g.beginPath();g.arc(x(b.echo),y(b.echo),6.5,0,2*Math.PI);g.stroke();
 }
}
