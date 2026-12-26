// Blackjack played inside the film: one continuous 3D shot from the first chip
// to the verdict. The engine decides everything; this file only stages it.
import {crown} from './bubble.mjs';
import {T,PI,TAU,vec,group,mesh,mat,box,plane,ball,cyl,ring,brass,gold,ivory,leather,darkwood,bulb,makeActor} from './sculpt.mjs';
import {print,stack,drape,column,lamp,medallion,chandelier} from './decor.mjs';
import {windowWall,royal,lacquer} from './salon.mjs';
import {makeGuest} from './guests.mjs';
import {seatmates} from './seatmates.mjs';
import {boss} from './boss.mjs';
import {glitz,marquee,flare} from './glitz.mjs';
import {shower} from './stage.mjs';
import {shadows} from './world.mjs';
import {R,spots,total,value,fmt,signed,clamp,bj} from './rules.mjs';
import {$,btn,coin,icon} from './ui.mjs';
import {sound} from './audio.mjs';
const {sin,cos,min,max,exp}=Math,ease=t=>{t=clamp(t);return t*t*(3-2*t)};
const calm=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const FLIGHT=.42,GAP=.13;
// A drawn card hovers face down, turns over, then drops as its total is stamped.
const HOVER=.44,TURN=.8,DROP=1,SHOW=1.1,span=c=>c.drama?SHOW:FLIGHT;
// Its number then lifts off the card and rams the running total HIT seconds later.
const HIT=.62;
// The players on either side of you: small cards, no drama.
const ORDER=['p0','rival','guest','dealer'],MATE={rival:'ondas',guest:'arrow'},aside=row=>row==='rival'||row==='guest';
const shots={ // eye, target, width that must stay in view
 bet:[[0,5.1,7.3],[0,.45,-.75],5.45],play:[[0,5.9,7.3],[0,.42,-.3],5.3],
 draw:[[0,4.9,6.3],[0,.25,.35],4.5],hole:[[.2,4.5,6.0],[0,.4,-.95],4.75],win:[[0,5.3,7.7],[0,.5,-.8],5.7],lose:[[-.3,4.7,7.1],[0,.75,-1.2],5.45]
};
// The printed layout redrawn in the suite's midnight blue.
const tinted=()=>{const m=print('baize',1,1,.89).clone();m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','#include <map_fragment>\n float lum=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)),warm=smoothstep(.02,.16,diffuseColor.r-diffuseColor.b*.6);diffuseColor.rgb=mix(vec3(.018,.05,.24)*(.55+lum*2.2),diffuseColor.rgb*1.15,warm);')};return m};
// Half the table's edge, front to back, mirrored; grow moves the edge outwards.
function outline(grow){
 const w=grow,s=new T.Shape(),front=-3.15-w,end=3.3+w;
 s.moveTo(-4.3-w,front);s.lineTo(4.3+w,front);s.quadraticCurveTo(4.75+w,front,4.7+w,front+.6);
 s.bezierCurveTo(4.6+w,.1,1.42+w,-.3+w,1.32+w,1.35);s.lineTo(1.32+w,end-.5);s.quadraticCurveTo(1.32+w,end,.82+w,end);
 s.lineTo(-.82-w,end);s.quadraticCurveTo(-1.32-w,end,-1.32-w,end-.5);s.lineTo(-1.32-w,1.35);
 s.bezierCurveTo(-1.42-w,-.3+w,-4.6-w,.1,-4.7-w,front+.6);s.quadraticCurveTo(-4.75-w,front,-4.3-w,front);return s
}
function slab(p,m,y,h,grow){
 const g=new T.ExtrudeGeometry(outline(grow-.04),{depth:h-.08,bevelEnabled:true,bevelThickness:.04,bevelSize:.04,bevelSegments:3,curveSegments:24}),uv=g.attributes.uv;
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.11+.5,uv.getY(i)*.16+.5);
 const o=mesh(p,g,m,0,y+.04,0);o.rotation.x=-PI/2;return o
}
// Keep the part of a ring of points inside |x|<w and between two depths.
function clip(points,w,hi,lo){
 let out=points.map(p=>[p.x,p.y]);
 for(const [i,limit,sign] of [[0,w,1],[0,-w,-1],[1,-lo,1],[1,-hi,-1]]){
  const src=out;out=[];const inside=p=>sign*(p[i]-limit)<=0;
  src.forEach((p,j)=>{const q=src[(j+1)%src.length];if(inside(p))out.push(p);if(inside(p)!==inside(q)){const k=(limit-p[i])/(q[i]-p[i]);out.push([p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k])}})
 }
 return out
}
export function buildTable(pack,vip=false){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.4,45),back=group(scene);
 scene.background=new T.Color(vip?0x070b20:0x1c0812);scene.fog=new T.FogExp2(vip?0x0c1230:0x2a0c16,vip?.012:.022);
 const key=new T.DirectionalLight(0xfff2dd,2.05),rim=new T.DirectionalLight(0xffb866,1.7),pool=new T.PointLight(0xffdca0,16,9,1.8),glow=new T.PointLight(0xffb52e,0,12,1.5);
 key.position.set(-2.6,8.5,4.4);key.target.position.set(0,0,-1);rim.position.set(3,4,-6);pool.position.set(0,3.5,-.2);glow.position.set(0,2.2,1);
 key.castShadow=true;key.shadow.mapSize.set(1536,1536);key.shadow.radius=3;key.shadow.normalBias=.03;key.shadow.bias=-.0004;
 Object.assign(key.shadow.camera,{left:-5,right:5,top:5,bottom:-5,near:1,far:20});
 scene.add(key,key.target,rim,pool,glow,new T.HemisphereLight(0xfff1e6,0x6d2c3c,.72));
 // Table: a wide end for you, a narrow one for the dealer, and a bay cut into
 // each side where a neighbour pulls up a stool. Padded rail, gold line, felt.
 const walnut=print('walnut',1,1,.29),cloth=vip?royal:print('felt',4,3,.89);
 slab(back,walnut,-.67,.5,0);slab(back,vip?lacquer:leather,-.27,.28,.05);slab(back,brass,-.025,.05,-.19);slab(back,cloth,-.04,.07,-.26);
 const lay=outline(-.3).getPoints(24),art=new T.ShapeGeometry(new T.Shape(clip(lay,1.95,1,-1.7).map(p=>new T.Vector2(...p)))),uv=art.attributes.uv,at=art.attributes.position;
 for(let i=0;i<uv.count;i++)uv.setXY(i,.5+at.getX(i)/3.9,.5+(at.getY(i)-.35)/2.7);
 const sheet=mesh(back,art,vip?tinted():print('baize',1,1,.89),0,.034,0);sheet.rotation.x=-PI/2;
 box(back,vip?royal:print('carpet',2,6,.93),0,-2.25,-1,16,.1,12);
 ring(back,gold,0,.036,.62,.62,.014,60);
 // Shoe, discard tray and the house bank.
 const shoe=group(back,.95,.03,-2.4,-.25);shoe.scale.setScalar(.62);
 box(shoe,mat(0x1a0d16,.22,.25),0,.27,0,.86,.54,1.2,.07);box(shoe,brass,0,.55,0,.8,.03,1.1,.012);box(shoe,ivory,0,.2,.62,.62,.03,.12);
 for(let i=0;i<6;i++)stack(back,-1.02+i*.32,.03,-2.65,4+(i*5)%5,[1000,500,100,50,10,100][i],.165,true);
 // Theatre behind the dealer.
 if(vip){
  windowWall(back,0,-6.1,10.5,6.2,-1.4,5);for(const s of [-1,1]){drape(back,s*5.1,-5.7,3.2,8,royal);back.children.at(-1).position.y=-2}
  chandelier(back,-2.6,4.35,-3.9,.5,true);chandelier(back,2.6,4.35,-3.9,.5,true);
 }else{drape(back,0,-5.6,15,8,mat(0x7c0d28,.78));back.children.at(-1).position.y=-2}
 for(const s of [-1,1]){const c=group(back,0,-2.2,0);column(c,s*2.95,-4.9);lamp(back,s*2.95,2.25,-4.3)}
 if(!vip)medallion(back,0,2.95,-5.75);
 for(let i=-13;i<=13;i++)ball(back,bulb,i*.36,3.95+.26*cos(i*.62),-4.7,.05,.05,.05,10);
 const cast={garu:makeActor('garu'),ondas:makeActor('ondas',true),arrow:makeActor('arrow',true)},ina=makeGuest('ina');
 if(ina)cast.ina=ina;
 // Garu deals. Ondas and Arrow sit at the sides, and Inarizushi only stands by.
 for(const [id,x,y,z,ry,k] of [['garu',.2,-1.8,-3.7,0,1.98],...(ina?[['ina',-1.5,-1.12,-4.85,.14,2.1]]:[])]){
  const a=cast[id];scene.add(a.root);a.root.position.set(x,y,z);a.root.rotation.y=ry;a.root.scale.setScalar(k);a.home=[x,y,z,ry]
 }
 // Each neighbour's bet, and what the house adds when it wins.
 const mates=seatmates(scene,cast,vip),owner=boss(scene,cast.garu,[-.98,.035,-2.02]);
 const wagers=Object.fromEntries([['rival',-1.12,500],['guest',1.12,100]].map(([k,x,v])=>{const g=group(scene,x,.03,-.36);stack(g,0,0,0,4,v,.17,true);const won=group(g,.4*-Math.sign(x),0,0);stack(won,0,0,0,4,v,.17,true);return [k,{g,won}]}));
 shadows(scene);ina?.shade();ina?.pose(0);if(pack)pack(back);
 const purse=group(scene,0,1.7,.4);purse.scale.setScalar(.42);const rain=shower(purse);
 const fx=glitz(scene,{x:0,y:1.6,z:-5.42,w:34,h:7.2,eye:[0,.06],head:5.4,reach:7.4,front:[0,-.2,-.6,7,5.4,4.5],unit:1.35,vip});
 return {fx,scene,cam,cast,mates,owner,wagers,shoe:vec(.95,.45,-2.0),rain,glow,key}
}
// White faces would bloom under the lamps, so this pack is printed on softer stock.
const paper=()=>{const m=print('pack',1,1,.62);m.color.setHex(0xdcd8d0);return m},stock=mat(0xd6cdb8,.6);
export function tile(scene){
 const g=group(scene);box(g,stock,0,0,0,1,1.4,.026,.012);const art=paper(),face=(sign)=>{
  const geo=new T.PlaneGeometry(.985,1.385),o=mesh(g,geo,art,0,0,sign*.0165);if(sign<0)o.rotation.y=PI;
  return n=>{const uv=geo.attributes.uv,col=n<0?13:n%13,row=n<0?0:Math.floor(n%52/13);for(let i=0;i<4;i++)uv.setXY(i,(col+(i%2?.989:.011))/14,1-(row+(i<2?.01:.99))/4);uv.needsUpdate=true}};
 const front=face(1);face(-1)(-1);g.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true});
 return {g,front}
}
const natural=g=>g.s.bj.hands.some(h=>bj(h.cards));
export function liveTable(getWorld,perform){
 const sets={};let theme='',set,on=false,cards=[],spare=[],clock=0,last=0,shot='bet',eye=null,pile=null,prize=null,script=null,swayX=0,swayFrom=0,model=null,talk=0,tense=0,rage=0,struck='arrow',uiKey='',jolt=null,crash=null,boost=1,flights=[],plaques={},shownBet=-1,lastRound=-1,best=-9,round=null;
 const ui=document.createElement('div');ui.className='liveUI';ui.hidden=true;$('play').insertBefore(ui,$('nav'));
 ui.innerHTML='<div class="tags">'+['dealer','rival','guest','p0','p1'].map(k=>'<div class="plate '+(aside(k)?'mini':k==='dealer'?'house':'mine')+'" data-tag="'+k+'" hidden><u></u><div class="tot"><b></b><em></em></div><s><i></i></s><q></q></div>').join('')+'<span data-tag="shoe"></span></div><div class="edge"></div><div class="slams"></div><div class="verdict" hidden></div><div class="liveTop"></div><div class="liveBar"></div>';
 const q=s=>ui.querySelector(s),tags=Object.fromEntries([...ui.querySelectorAll('[data-tag]')].map(e=>[e.dataset.tag,e]));
 const world=()=>getWorld(),pace=()=>script?script.rate:boost;
 function spot(row,i,n,split){
  if(row==='dealer'){const s=.74,gap=min(.8,1.8/max(1,n-1));return {x:-.12+(i-(n-1)/2)*gap,z:-1.32,s}}
  if(aside(row)){const s=.46,gap=min(.34,1.0/max(1,n-1));return {x:(row==='rival'?-1.86:1.86)+(i-(n-1)/2)*gap,z:-.36,s}}
  const s=split?.7:.98,wide=split?1.35:2.9,gap=min(s*1.05,wide/max(1,n-1)),cx=split?(row==='p0'?-1.12:1.12):0;
  return {x:cx+(i-(n-1)/2)*gap,z:1.42,s}
 }
 function place(c,n,split){const p=spot(c.row,c.i,n,split);c.to={x:p.x,y:.05+.7*p.s*sin(.52)+c.i*.012,z:p.z+c.i*.012,s:p.s}}
 function take(id){const t=spare.pop()||tile(set.scene);t.g.visible=true;t.front(id);return t}
 function discard(c){c.gone=clock}
 function rows(a){return {dealer:a.dealer,rival:a.rival,guest:a.guest??[],...Object.fromEntries(a.hands.map((h,i)=>['p'+i,h.cards]))}}
 // Match the engine's hands with cards already on the felt; only new ones fly.
 function lay(g,at){
  const a=g.s.bj;
  // A new round starts on a bare table, even when it follows the last at once:
  // with two decks, the same card may well come round again.
  if(a&&a!==round){round=a;crash=null;for(const c of cards)if(!c.gone)discard(c);if(prize){drop(prize.g);prize=null;shownBet=-1}}
  const used=new Set(),next=[],opening=!cards.some(c=>!c.gone&&c.row==='p0');let newest=at;
  if(a)for(const [row,ids] of Object.entries(rows(a)))ids.forEach((id,i)=>{
   let c=cards.find(c=>!c.gone&&!used.has(c)&&c.id===id&&(c.row===row||c.row[0]==='p'&&row[0]==='p'));
   if(!c&&a.changed&&row[0]==='p'){c=cards.find(c=>!c.gone&&!used.has(c)&&c.row===row&&c.i===i&&!ids.includes(c.id));if(c){c.id=id;c.t.front(id);c.spin=clock}}
   if(!c){
    c={id,t:take(id),born:0,x:set.shoe.x,y:set.shoe.y,z:set.shoe.z,s:.6,roll:-.4,fresh:true};
    c.turn=row==='dealer'&&i===1?1:0
   }
   c.row=row;c.i=i;used.add(c);next.push(c);place(c,ids.length,a.hands.length===2)
  });
  for(const c of cards)if(!used.has(c)&&!c.gone)discard(c);
  const fresh=next.filter(c=>c.fresh);
  for(const c of fresh){c.drama=!opening&&!aside(c.row);c.tell=opening&&c.row==='p0'&&c.i===1}
  if(opening)fresh.sort((a,b)=>a.i-b.i||ORDER.indexOf(a.row)-ORDER.indexOf(b.row));
  fresh.forEach((c,k)=>{c.born=at+k*(c.drama?.62:GAP);delete c.fresh;c.heard=false;newest=max(newest,c.born+span(c))});
  cards=[...cards.filter(c=>c.gone),...next];return newest
 }
 // Each room keeps its own table: leave nothing lying on the one behind you.
 function clear(){for(const t of [...cards.map(c=>c.t),...spare])t.g.removeFromParent();for(const p of [pile,prize])if(p)drop(p.g);spare=[];cards=[];pile=prize=null}
 function settle(){for(const c of cards){if(c.gone)continue;c.born=-9;c.heard=c.counted=true;Object.assign(c,c.to,{roll:0});c.turn=0;c.holeOpen=true}}
 function chips(amount){
  const g=group(set.scene);let rest=amount,made=0;const cols=[];
  for(const v of [1000,500,100,50,10])while(rest>=v&&made<14){rest-=v;made++;const k=cols.findIndex(c=>c.v===v&&c.n<7);if(k<0)cols.push({v,n:1});else cols[k].n++}
  if(!cols.length&&amount)cols.push({v:10,n:1});
  cols.forEach((c,i)=>{const r=.23,x=(i%3-min(2,cols.length-1)/2)*.49,z=Math.floor(i/3)*-.45;stack(g,x,0,z,c.n,c.v,r,true)});
  g.traverse(o=>{if(o.isMesh)o.castShadow=true});return g
 }
 function drop(g){g.traverse(o=>{if(o.geometry?.type==='CircleGeometry')o.geometry.dispose()});g.removeFromParent()}
 function setPile(amount){
  if(amount===shownBet)return;shownBet=amount;if(pile)drop(pile.g);pile=amount?{g:chips(amount),at:clock,x:0,z:.62,fall:1.1}:null
 }
 function bar(g){
  const s=g.s,a=s.bj,bottom=q('.liveBar'),top=q('.liveTop');
  const left=[...spots.bj,...spots.hall.filter(x=>x[0]==='coat')].some(([id])=>!s.searched.includes(id));
  top.innerHTML=g.playing||script?'':btn('look',icon('eye')+'まわりを見る'+(left?'<i>✦</i>':''),'lookBtn');
  let html='';
  if(script)html='<div class="liveHint">タップで早送り</div>';
  else if(!a){
   const free=s.buff.fake;
   html='<div class="liveBet">'+btn('less','−','disk',g.stake<=50,'aria-label="50減らす"')+[50,100,500,1000].map(v=>btn('chip:'+v,coin(v),'chip '+(v===g.stake?'selected':''),false,'data-chip="'+v+'" aria-label="'+v+' チップ"')).join('')+btn('more','＋','disk',g.stake>=g.limit,'aria-label="50増やす"')+'</div>'+
    '<div class="liveRow">'+btn('all','全額','',g.limit<50)+btn('deal',(free?'偽チップ ':'')+'<b>'+fmt(g.stake)+'</b> で勝負','primary big')+'</div>'
  }else if(s.phase==='insurance'){
   const cost=Math.floor(g.hand.bet/2);
   html='<div class="liveHint">ガルおじがA。保険をかける？</div><div class="liveRow">'+btn('skip','かけない')+btn('insure','保険 '+fmt(cost),'primary',s.chips<cost)+'</div>'
  }else if(g.playing)html='<div class="liveRow play">'+btn('stand','スタンド')+btn('double','ダブル','',!g.canDouble)+(g.canSplit?btn('split','分ける'):'')+btn('hit','ヒット','primary')+'</div>';
  else html='<div class="liveRow">'+btn('next','賭けを変える')+btn('again','もう一度 <b>'+fmt(min(s.chosen.bj,max(50,s.chips)))+'</b>','primary big',s.chips<50&&!s.buff.fake)+'</div>';
  if(html!==uiKey){uiKey=html;bottom.innerHTML=html;ui.style.setProperty('--bar',bottom.offsetHeight+'px')}
 }
 function verdict(g,animate){
  const el=q('.verdict'),r=g.s.result;
  if(!r||!g.s.bj||script){el.hidden=true;return}
  const names=g.s.bj.hands.map(h=>h.name),natural=r.net>0&&g.s.bj.hands.some(h=>bj(h.cards));
  const title=natural?'BLACKJACK!':r.net>0?'YOU WIN':r.net===0?'PUSH':'DEALER WINS';
  el.className='verdict '+(r.net>0?'win':r.net<0?'lose':'even')+(natural?' natural':'')+(animate?' in':'');
  el.innerHTML='<i></i><b>'+title+'</b><span>'+(names.length>1?names.join(' / ')+'　':total(g.s.bj.dealer)>21&&r.net>0?'親バースト　':'')+signed(r.net)+'</span>';el.hidden=false
 }
 // Called after every engine change while the film table is showing.
 function sync(g){
  if(!on)return;const s=g.s;model=g;
  if(!script){
   if(!s.bj){for(const c of cards)if(!c.gone)discard(c);if(prize){drop(prize.g);prize=null;shownBet=-1}setPile(g.stake);shot='bet'}
   else{
    const live=g.playing,first=!cards.some(c=>!c.gone);
    lay(g,clock);if(!live){settle();shot=s.result?.net>0?'win':'lose'}else shot='play';
    const bet=s.bj.hands.reduce((v,h)=>v+h.bet,0);if(live||first)setPile(bet)
   }
   verdict(g,false)
  }
  bar(g)
 }
 // The round is over in the engine; tell it card by card before the total moves.
 function reveal(g,done){
  model=g;const a=g.s.bj,bust=a.hands.every(h=>total(h.cards)>21);
  const had=new Set(cards.filter(c=>!c.gone));lay(g,clock);
  const extra=cards.filter(c=>!c.gone&&c.row==='dealer'&&c.i>1),others=cards.filter(c=>!c.gone&&!extra.includes(c)&&!had.has(c));
  const own=others.filter(c=>!aside(c.row)||c.i<2),rival=others.filter(c=>aside(c.row)&&c.i>1);
  // Let the player's own card land and be read before anyone else moves.
  let t=clock;for(const c of own){c.born=t;t+=c.drama?.62:GAP}
  const mine=cards.filter(c=>!c.gone&&!aside(c.row)&&!extra.includes(c)),drew=mine.some(c=>(c.drama||c.tell)&&clock<c.born+span(c)+HIT+.5);
  for(const c of mine)t=max(t,c.born+span(c)+(c.drama||c.tell?HIT:0));
  if(drew)t+=bust?1.75:1;
  rival.forEach((c,k)=>{c.born=t+k*.3;t+=.05});
  const flip=t+(rival.length?rival.length*.3:0)+(bust?.45:.8);
  extra.forEach((c,k)=>{c.born=flip+1.75+k*2.35});
  const house=total(a.dealer)>21,end=(extra.length?extra.at(-1).born+SHOW:flip+.3)+HIT+(house?1.75:1.1);
  setPile(a.hands.reduce((v,h)=>v+h.bet,0));
  script={start:clock,flip,end,bust,net:g.s.result.net,natural:a.hands.some(h=>bj(h.cards)),done,turned:false,beat:flip-.72,rate:1,open:t,drew};
  q('.verdict').hidden=true;uiKey='';bar(g)
 }
 function finish(){
  const p=script;script=null;settle();lastRound=clock;shot=p.net>0?'win':p.net<0?'lose':'play';
  if(p.net>0&&pile)prize={g:chips(p.net),at:clock,win:true};
  // A winning natural plays on its own stage, so the table keeps quiet here.
  const own=p.natural&&p.net>0;if(p.net>0&&!own){flare('gold');sound('gl-boom');if(p.net>=500){sound('gl-fever');sound('coins-big')}}
  if(!own)sound(p.net>0?'win':p.net<0?'lose':'push');
  set.cast.ina?.feel(p.net>0?'glad':'',2400);if(p.net>0)sound('chip');const g=model;p.done();if(on&&g.s.result)afterwards(p.net);
  if(on&&g.s.bj&&g.s.result){uiKey='';verdict(g,true);bar(g)}
 }
 const v=vec();
 const mood=n=>n>21?'bust':n===21?'best':n>16?'high':n>11?'risk':'low';
 const viewTop=()=>$('view').getBoundingClientRect().top-ui.getBoundingClientRect().top;
 function screen(x,y,z){v.set(x,y,z).project(set.cam);return [(1+v.x)*ui.clientWidth/2,(1-v.y)*$('view').clientHeight/2+viewTop()]}
 function stamp(row,text,cls){
  const p=plaques[row],w=ui.clientWidth,e=document.createElement('div'),house=row==='dealer',at=spot(row,0,1,model?.s.bj?.hands.length===2);
  const [x,y]=house?[w*.5,p.y]:screen(at.x,.4,at.z);
  e.className='stamp '+cls+(house?' house':'');e.style.left=clamp(x,w*.3,w*.7)+'px';e.style.top=y+'px';e.style.setProperty('--rate',pace());e.innerHTML='<em>'+text+'</em>';
  q('.slams').append(e);setTimeout(()=>e.remove(),1500/pace())
 }
 // A card's own number peels away, hangs for a beat, then dives at the total.
 function lift(c){
  const e=document.createElement('div');e.className='digit'+(c.row==='dealer'?' house':'');e.innerHTML='<i></i><i></i><i></i><b></b>';q('.slams').append(e);
  const before=total(tally(c.row).map(o=>o.id)),after=total([...tally(c.row),c].map(o=>o.id));
  const n=c.id%13===0&&(after-before===11||!before)?11:value(c.id);e.querySelectorAll('i,b').forEach(o=>o.textContent=n);
  flights.push({c,e,at:clock,past:[]});sound('lift')
 }
 function fly(){
  for(const f of [...flights]){
   const p=plaques[f.c.row],k=clamp((clock-f.at)/HIT);if(f.c.gone||!p){f.e.remove();flights.splice(flights.indexOf(f),1);continue}
   const [cx,cy]=screen(f.c.x,f.c.y+.1,f.c.z),pop=ease(k/.3),dash=clamp((k-.46)/.54)**2.4,back=sin(PI*clamp((k-.28)/.3))*20;
   const dx=p.x-cx,dy=p.y-cy,d=Math.hypot(dx,dy)||1,hy=cy-34*pop;
   const x=cx+dx*dash-dx/d*back,y=hy+(p.y-hy)*dash-dy/d*back*.6,size=(.3+1.05*pop)*(1-.3*dash);
   f.past.unshift([x,y,size]);f.past.length=min(f.past.length,7);
   const put=(el,[a,b,z],o)=>{el.style.transform='translate('+a.toFixed(1)+'px,'+b.toFixed(1)+'px) translate(-50%,-50%) scale('+z.toFixed(3)+')';el.style.opacity=o};
   put(f.e.lastChild,f.past[0],1);[...f.e.children].slice(0,3).forEach((el,i)=>put(el,f.past[min(f.past.length-1,2*i+2)],dash>0?.42-.12*i:0));
   p.brace=max(p.brace||0,dash);f.dir=[dx/d,dy/d];
   if(k>=1){flights.splice(flights.indexOf(f),1);f.e.remove();f.c.counted=true;ram(f)}
  }
 }
 function ram({c,dir}){
  // Read the total now: an earlier card may have landed while this one flew.
  const row=c.row,after=total(tally(row).map(o=>o.id)),before=total(tally(row).filter(o=>o!==c).map(o=>o.id)),n=c.id%13===0&&(after-before===11||!before)?11:value(c.id),p=plaques[row],soft=before&&after!==before+n,rate=pace();
  Object.assign(p,{hit:clock,from:before,dir,sum:before?before+' ＋ '+n+(soft?'<small>　（Aは1で数える）</small>':''):'',power:after>=21?1.25:1});
  const e=document.createElement('div');e.className='spark '+mood(after)+(row==='dealer'?' house':'');e.style.left=p.x+'px';e.style.top=p.y+'px';e.style.setProperty('--rate',rate);
  e.innerHTML='<u></u><s></s>'+Array.from({length:18},(_,i)=>{const a=i*TAU/18+.17*sin(i*9),r=62+44*Math.abs(sin(i*5.3));return '<i style="--x:'+(cos(a)*r).toFixed()+'px;--y:'+(sin(a)*r*.75).toFixed()+'px;--a:'+(a*180/PI+90).toFixed()+'deg"></i>'}).join('');
  q('.slams').append(e);setTimeout(()=>e.remove(),900/rate);
  if(row[0]==='p')follow(after);jolt={at:clock,power:after>21?1.1:after===21?.9:.55};sound(after===21?'slam21':after>16&&after<22?'slam-high':'slam');
  if(after>21)crash={at:clock+.55,row};else if(after===21&&!aside(row)&&!(cards.filter(o=>o.row===row&&!o.gone).length===2))setTimeout(()=>{if(on){stamp(row,'21!','best');flare('gold');sound('gl-rise');best=clock}},260/rate)
 }
 function smash(){
  const {row}=crash;crash=null;jolt={at:clock,power:2.2};sound('bust');stamp(row,'BUST!','bust');flare(row==='dealer'?'gold':'red');if(row==='dealer')set.owner.play('bust',clock);plaques[row].broke=clock;
  for(const c of cards)if(!c.gone&&c.row===row){c.y+=.42;c.tip=(c.i%2?-1:1)*(.07+.05*((c.i*7)%3))}
 }
 // Own cards still on their way: the next choice waits until they can be read.
 const busy=()=>cards.some(c=>!c.gone&&!c.counted&&c.row[0]==='p')||flights.some(f=>f.c.row[0]==='p');
 const tally=row=>cards.filter(c=>!c.gone&&c.counted&&c.row===row);
 // The neighbours follow their own cards, then yours.
 function beside(c,n){
  if(!c.i)return;const id=MATE[c.row],big=model.s.bj.hands[0].bet>=1000;
  set.mates.play(id,n>21?'bust':n===21?'yes':c.i>1?'groan':big?(id==='arrow'?'shock':'watch'):'peek',clock,n>=21)
 }
 function follow(n){
  const {play}=set.mates;if(n>21){play('arrow','shock',clock,true);play('ondas','laugh',clock+.15,true);set.owner.play('smirk',clock)}
  else if(n===21){play('arrow','wow',clock,true);play('ondas','wow',clock+.12,true);set.owner.play('shock',clock)}
  else{play('arrow',n>16?'nod':'think',clock);play('ondas',n>16?'groan':'watch',clock)}
 }
 // Everyone's cards are on the table: win or lose, with you or without you.
 function afterwards(net){
  const own=neighbours(model),odd=(model.s.rounds??0)%2,{play}=set.mates,{rival:o,guest:a}=own;
  play('ondas',o>0?net<0?'boast':'win':o<0?odd?'slump':'rage':'push',clock+.15,true);
  // The house wins and he roars with laughter; it loses and something flies.
  const n=(rage+=net>0?1:0);if(net>0){const how=net>=500||n%3===1?'ashtray':n%3===2?'slam':'bonk',head=crownOf(a>=0?'arrow':'ondas');set.owner.play(how,clock+.25,head);if(how==='bonk')struck=a>=0?'arrow':'ondas'}
  else set.owner.play(net<0?model.s.rounds%2?'laugh':'gloat':'push',clock+.1);
  play('arrow',a>0?net<0?'sorry':odd?'win':'dance':a<0?odd?'faint':'slump':'push',clock+.05,true)
 }
 const crownOf=id=>{const a=set.cast[id];return a.root.localToWorld(vec(0,1.72,.2))};
 // The ashtray arrives: on the lens, or on somebody's head.
 function ashes(where){
  sound('glass');sound('punch');jolt={at:clock,power:where==='lens'?1.9:.8};
  if(where==='head'){set.mates.play(struck,struck==='arrow'?'faint':'rage',clock,true);return}
  const e=document.createElement('div');e.className='smash';e.innerHTML='<svg viewBox="-100 -100 200 200">'+Array.from({length:15},(_,i)=>{const a=i*TAU/15+.13*sin(i*7),p=[14,34+9*sin(i*3),64+14*sin(i*5),130].map((d,j)=>{const w=a+.13*sin(i*4+j*2.3);return (cos(w)*d).toFixed(1)+','+(sin(w)*d).toFixed(1)});return '<path d="M0,0L'+p.join('L')+'"/>'}).join('')+[22,46,76].map((d,k)=>'<path d="M'+Array.from({length:15},(_,i)=>{const a=i*TAU/15+.13*sin(i*7),w=d+6*sin(i*9+k*4);return (cos(a)*w).toFixed(1)+','+(sin(a)*w).toFixed(1)}).join('L')+'Z"/>').join('')+'</svg>';q('.slams').append(e);setTimeout(()=>e.remove(),1500)
 }
 // Decide when each card starts to count towards the total under it.
 function count(){
  for(const c of cards){
   if(c.gone||c.counted||c.flown)continue;
   const hole=c.row==='dealer'&&c.i===1;
   if(hole){if(!c.holeOpen&&!model.s.bj?.peek)continue;c.seen??=clock;if(clock<c.seen+.3)continue}
   else if(clock<c.born+(c.drama||c.tell?span(c):FLIGHT*.8))continue;
   if((c.drama||c.tell||hole)&&!calm()){c.flown=true;lift(c)}else{c.counted=true;const n=total(tally(c.row).map(o=>o.id));if(aside(c.row))beside(c,n);else if(n>21)crash={at:clock+.3,row:c.row}}
  }
 }
 function pin(tag,x,y,z,text,cls=''){
  const el=tags[tag];if(!text){el.hidden=true;return}
  v.set(x,y,z).project(set.cam);const w=ui.clientWidth,h=$('view').clientHeight,off=$('view').getBoundingClientRect().top-ui.getBoundingClientRect().top;
  el.hidden=false;if(el.dataset.v!==text+cls){el.dataset.v=text+cls;el.className=cls;el.innerHTML=text}
  el.style.transform='translate('+clamp((1+v.x)*w/2,el.offsetWidth/2+6,w-el.offsetWidth/2-6).toFixed(1)+'px,'+min((1-v.y)*h/2+off,q('.liveBar').offsetTop-14).toFixed(1)+'px) translate(-50%,-50%)'
 }
 function plaque(row,g){
  const el=tags[row],a=g.s.bj,p=plaques[row]??={},list=a?tally(row):[],mini=aside(row),house=row==='dealer',split=a?.hands.length===2;
  if(!list.length||mini&&shot==='hole'){el.hidden=true;if(!list.length)delete plaques[row];if(!flights.some(f=>f.c.row===row))return;plaques[row]=p}else el.hidden=false;
  const n=total(list.map(c=>c.id)),all=cards.filter(c=>!c.gone&&c.row===row);
  const age=clock-(p.hit??-9),roll=p.hit>0&&age<.24?Math.round(p.from+(n-p.from)*clamp(age/.24)):n;
  // The plate swells to meet the blow, rings with it, then settles back.
  if(p.n!==undefined&&p.n!==n&&!(age<.3)){p.hit=clock;p.from=p.n;p.power=.5;p.sum='';p.dir=[0,1]}p.n=n;
  const hold=age<9?1-ease((age-.95)/.35):0,ring=age<1?exp(-age*7)*cos(age*34):0,power=(p.power||1)*(house?.62:.8);
  const grow=calm()?1:1+power*hold+.22*power*ring+.18*(p.brace||0)*(1-hold),shove=age<.6?16*exp(-age*9)*cos(age*26):0;p.brace=0;
  const first=spot(row,0,1,split),[x0,y0]=house?screen(-.12,.05,first.z+(ui.clientWidth>ui.clientHeight?.2:.66)):screen(mini?(row==='rival'?-1.86:1.86):first.x,.05,first.z+(mini?.52:1.02));
  const hw=el.offsetWidth/2*grow+5,hh=el.offsetHeight/2*grow,w=ui.clientWidth;
  p.x=clamp(x0,min(hw,w/2),max(w-hw,w/2));p.y=min(y0,q('.liveBar').offsetTop-hh-4);
  const kind=mood(n),hid=house&&all.some(c=>c.i===1&&!c.counted),live=split&&row==='p'+a.active&&g.playing&&!script;
  const key=[roll,kind,hid,live,split,hold>.02&&p.sum].join('|');
  if(p.key!==key){
   p.key=key;const [name,score,bar,sum]=el.children;
   name.textContent={dealer:'ガルおじ',rival:'オンダス',guest:'矢印'}[row]??(split?'手札 '+(+row[1]+1):'あなた');
   score.children[0].textContent=roll;score.children[1].textContent=hid?'＋?':'';bar.firstChild.style.width=min(100,n/21*100)+'%';sum.innerHTML=hold>.02?p.sum||'':'';
   el.className='plate '+(mini?'mini ':house?'house ':'mine ')+kind+(live?' active':'')
  }
  const rattle=p.broke&&clock-p.broke<.5?(1-(clock-p.broke)/.5)*7*sin(clock*80):0;
  el.classList.toggle('hot',hold>.02);el.style.transform='translate('+(p.x+(p.dir?.[0]||0)*shove+rattle).toFixed(1)+'px,'+(p.y+(p.dir?.[1]||0)*shove).toFixed(1)+'px) translate(-50%,-50%) scale('+grow.toFixed(3)+')'
 }
 function labels(g){
  for(const row of ['dealer','rival','guest','p0','p1'])plaque(row,g);
  const hint=g.playing&&!script?g.topHint():null;pin('shoe',1.05,.8,-2.2,hint?'次は <b>'+hint+'</b>':'','small best')
 }
 // How the players beside you did, once every card is on the table.
 function neighbours(g){
  const a=g.s.bj;if(!a||script||g.playing||!g.s.result)return {};const d=total(a.dealer);
  return Object.fromEntries(['rival','guest'].map(k=>{const n=total(a[k]??[]);return [k,!n?0:n>21?-1:d>21?1:Math.sign(n-d)]}))
 }
 function act(g,dt,now){
  const {cast}=set,s=g.s,t=clock,voice=world()?.voice(),net=script||!s.result||!s.bj?0:s.result.net,since=clock-lastRound;
  const garu=cast.garu,look=script?0:[-1.72,-1.07,-.36,0][g.gaze];
  garu.root.rotation.y+=(((g.asleep&&!script)?.05:look)-garu.root.rotation.y)*min(1,dt*6);
  const deal=cards.some(c=>!c.gone&&clock>c.born-.1&&clock<c.born+.3)?1:0;talk+=(deal-talk)*min(1,dt*10);
  garu.body.rotation.x=.02*sin(t*2)+.14*talk+(g.asleep&&!script?.15:0);garu.body.rotation.z=.05*talk*sin(t*9);
  garu.head.rotation.x=g.asleep&&!script?.34+.07*sin(t*2.6):script&&!script.turned?.2:net>0?.17:net<0?-.13:.03*sin(t*1.7);
  garu.head.rotation.z=g.asleep&&!script?.16:net<0?.1*sin(t*3):0;
  const own=neighbours(g);
  for(const [k,{g:pot,won}] of Object.entries(set.wagers)){pot.visible=!(own[k]<0);won.visible=own[k]>0;pot.position.y=.03+.16*max(0,sin((clock-(set.thump??-9))*13))*exp(-(clock-(set.thump??-9))*5)}
  const wait=script&&clock>script.flip-.6?1:0;tense+=(wait-tense)*min(1,dt*6);
  set.mates.pose(t,dt,{tense:tense<.02?0:tense,talk:voice,drunk:s.drunk,playing:g.playing&&!script,still:calm(),slam(id,power){set.thump=clock;if(!calm()){jolt={at:clock,power:power*.6};sound('punch')}}});
  garu.root.position.y=garu.home[1];if(voice==='garu')garu.body.rotation.x+=.05*sin(now/90);
  set.owner.pose(t,dt,{cam:set.cam,playing:g.playing&&!script,still:calm(),busy:busy()||!!script,asleep:g.asleep||g.gaze===0,voice:voice==='garu',land:ashes,thump(power){set.thump=clock;jolt={at:clock,power};sound('slam-high')}});
  const ina=cast.ina;if(ina){ina.root.position.y=ina.home[1]+.012*sin(t*2);ina.head.rotation.set(script&&!script.turned?.2:.03*sin(t*1.7),.07*sin(t*.7),0);ina.pose(now,{talk:voice==='ina'})}
 }
 // A fist on the table makes every card jump.
 const hopped=c=>{const u=clock-(set.thump??-9);return u<.8&&!c.gone?.22*max(0,sin(u*(12+c.x)))*exp(-u*4.5):0};
 function move(dt){
  const soft=k=>1-exp(-dt*k);
  for(const c of [...cards]){
   const {g}=c.t;
   if(c.gone){const k=clamp((clock-c.gone)/.34);c.x-=dt*9*k;c.y+=dt*1.4*(1-k);c.roll+=dt*3;if(k>=1){g.visible=false;spare.push(c.t);cards.splice(cards.indexOf(c),1);continue}}
   else if(c.drama&&clock<c.born+SHOW){
    const e=clock-c.born;g.visible=e>0;if(e<=0)continue;
    if(!c.heard){c.heard=true;sound('card')}
    c.from??={x:c.x,y:c.y,z:c.z,s:c.s};
    const f=ease(e/HOVER),d=ease((e-DROP)/(SHOW-DROP)),wait=clamp((e-HOVER)/(TURN-HOVER))*(1-clamp((e-TURN)/.1)),up=.62+.12*ease((e-HOVER)/.5);
    if(wait>0&&!c.held){c.held=true;sound('beat')}
    c.x=c.from.x+(c.to.x-c.from.x)*f+.012*wait*sin(e*70);c.z=c.from.z+(c.to.z+.12*(1-d)-c.from.z)*f;
    c.y=c.from.y+(c.to.y+up*(1-d)-c.from.y)*f+sin(f*PI)*.5;c.s=c.from.s+(c.to.s*(1.16-.16*d)-c.from.s)*f;
    c.roll=(1-f)*-.7+.03*wait*sin(e*46);c.air=1-ease((e-TURN)/(DROP-TURN))
   }else{
    const k=clamp((clock-c.born)/FLIGHT);g.visible=k>0;if(!k)continue;
    if(!c.heard){c.heard=true;sound('card')}
    if(k<1){const e=ease(k);c.from??={x:c.x,y:c.y,z:c.z,s:c.s};c.x=c.from.x+(c.to.x-c.from.x)*e;c.z=c.from.z+(c.to.z-c.from.z)*e;c.s=c.from.s+(c.to.s-c.from.s)*e;c.y=c.from.y+(c.to.y-c.from.y)*e+sin(k*PI)*.95;c.roll=(1-e)*-.7;c.air=1-ease((k-.25)/.6)}
    else{const m=soft(13);for(const p of ['x','y','z','s'])c[p]+=(c.to[p]-c[p])*m;c.roll+=((c.i-1)*-.02+(c.tip||0)-c.roll)*m;c.air=0}
   }
   const hole=c.row==='dealer'&&c.i===1&&!c.holeOpen,peek=hole&&model?.s.bj?.peek;
   c.turn+=((hole&&!peek?1:0)-c.turn)*soft(script?11:9);
   const swap=c.spin?clamp((clock-c.spin)/.5):1;const lift=c.row==='dealer'&&c.i===1?sin(clamp(c.turn)*PI)*.75:0;
   g.position.set(c.x,c.y+(hopped(c))+lift+sin(swap*PI)*.6,c.z);g.scale.setScalar(c.s*(1+lift*.18));
   g.rotation.set(-PI/2+.52+lift*.35,0,c.roll);g.rotateY(PI*max(c.turn,c.air||0)+(swap<1?TAU*swap:0))
  }
  if(pile){
   const k=clamp((clock-pile.at)/.26),lose=lastRound>0&&!script&&model?.s.result?.net<0&&model.s.bj,tx=model?.s.bj?2.0:0,tz=.62,m=soft(lose?4:8);
   if(lose){pile.x+=(0-pile.x)*m;pile.z+=(-2.7-pile.z)*m}else{pile.x+=(tx-pile.x)*m;pile.z+=(tz-pile.z)*m}
   pile.g.position.set(pile.x,.035+(1-ease(k))*pile.fall,pile.z);pile.g.visible=!(lose&&pile.z<-2.5)
  }
  if(prize){const e=ease((clock-prize.at)/.7);prize.g.position.set(.75*e,.035+sin(e*PI)*.7,-2.5+2.25*e)}
 }
 function camera(dt,w,h){
  if(script)shot=clock>script.open?'hole':script.drew?'draw':'play';
  const near=!script&&shot==='play'&&cards.some(c=>!c.gone&&c.drama&&c.row[0]==='p'&&clock<c.born+SHOW+HIT+.7);
  const [p,c,width]=shots[near?'draw':shot],soft=eye&&!calm()?1-exp(-dt*(shot==='hole'?3.4:4.2)):1,cam=set.cam;
  const goal=[...p,...c,width];eye??=goal.slice();for(let i=0;i<7;i++)eye[i]+=(goal[i]-eye[i])*soft;
  const sway=calm()?0:1,knock=jolt&&clock-jolt.at<.34?.06*jolt.power*(1-(clock-jolt.at)/.34):0;
  cam.position.set(eye[0]+.1*sin(clock*.5)*sway+swayX+knock*sin(clock*90)*sway,eye[1]+.05*sin(clock*.7)*sway+knock*cos(clock*74)*sway,eye[2]);cam.lookAt(eye[3],eye[4],eye[5]);
  const dist=Math.hypot(eye[0]-eye[3],eye[1]-eye[4],eye[2]-eye[5]);cam.aspect=w/h;
  cam.fov=clamp(max(38,360/PI*Math.atan(eye[6]/2/dist/cam.aspect)),20,74);
  // The controls cover the foot of the picture, so aim the shot above them.
  const cover=q('.liveBar').offsetHeight/h;cam.setViewOffset(w,h*(1-cover*.46),0,0,w,h);cam.updateProjectionMatrix();cam.updateMatrixWorld()
 }
 return {
  anchor(id){
   const a=set?.cast[id];if(!a)return null;const [x,y]=(v.set(0,crown[id],0),a.root.localToWorld(v),screen(v.x,v.y,v.z)),z=v.z;
   if(id!=='ina')return [x,y-viewTop(),z];
   // Tall ears: her face sits well below the top of her head.
   v.set(0,1.42,0);a.root.localToWorld(v);return [x,y-viewTop(),z,screen(v.x,v.y,v.z)[1]-viewTop()]
  },
  // Both hands, dealer and player.
  keep(){
   const y=viewTop(),box=(x,z0,z1)=>{const a=screen(-x,.1,z0),b=screen(x,.1,z1);return [a[0],a[1]-y,b[0],b[1]-y]};const f=this.anchor('garu'),W=ui.clientWidth,H=$('view').clientHeight,u=min(W,H*.62),face=[f[0]-u*.18,f[1]-2,f[0]+u*.18,f[1]+u*.44];const beside=['ondas','arrow'].map(id=>{const [x,y]=this.anchor(id),w=u*.13;return [x-w,y+6,x+w,y+w*2.1]});return cards.length?[face,...beside,box(1.1,-1.9,-.8),box(1.5,.7,2.2)]:[face,...beside]
  },
  get on(){return on},get revealing(){return !!script},scene:'bj',
  open(g){
   if(world().cpu)return false;const kind=g.s.privateTable?'vip':'hall';
   if(kind!==theme){clear();theme=kind;set=sets[kind]??=buildTable(world().pack,kind==='vip');shownBet=-1}
   if(!on){on=true;flights=[];plaques={};ui.hidden=false;$('play').classList.add('livebj','livefilm');eye=null;last=performance.now();uiKey='';clear();crash=null;round=null;shownBet=-1;lastRound=-1;swayX=swayFrom=0;sync(g);if(g.s.bj)for(const c of cards)if(g.playing){c.born=-9;c.heard=true;c.counted=!(c.row==='dealer'&&c.i===1);Object.assign(c,c.to,{roll:0})}}
   return true
  },
  close(){if(!on)return;on=false;script=null;jolt=crash=null;flights=[];plaques={};q('.slams').innerHTML='';marquee();ui.hidden=true;$('play').classList.remove('livebj','livefilm')},
  sync,reveal,feel(id,m,ms){set?.cast[id]?.feel?.(m,ms)},
  get busy(){return on&&!script&&busy()},
  hurry(){if(script)script.rate=4;else boost=4},
  pan(dx,first){if(first)swayFrom=swayX;swayX=clamp(swayFrom-dx*.004,-.9,.9)},unpan(){swayX=swayFrom},face(){swayX=swayFrom=0},get turned(){return Math.abs(swayX)>.05},
  hit(x,y){
   const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),set.cam);
   v.copy(set.shoe).project(set.cam);const w=$('view').clientWidth,h=$('view').clientHeight;
   if(Math.hypot(((1+v.x)/2-x)*w,((1-v.y)/2-y)*h)<44)return {shoe:true};
   for(const [id,a] of Object.entries(set.cast))if(ray.intersectObject(a.root,true).length)return {person:id};return null
  },
  draw(g,now,force=false){
   if(!force&&now-last<28)return;const dt=clamp((now-last)/1000,0,.1);last=now;model=g;
   clock+=dt*pace();if(boost>1&&!busy())boost=1;
   if(script){
    if(!script.turned&&clock>=script.beat){script.beat+=.36;if(clock<script.flip-.05)sound('beat')}
    if(!script.turned&&clock>=script.flip){script.turned=true;for(const c of cards)if(c.row==='dealer'&&c.i===1)c.holeOpen=true;sound('turn')}
    if(clock>=script.end)finish()
   }
   if(!on)return;
   if(g.s.bj)count();
   if(crash&&clock>=crash.at)smash();
   move(dt);const el=$('view');camera(dt,el.clientWidth||1,el.clientHeight||1);act(g,dt,now);
   const net=!script&&g.s.bj&&g.s.result?g.s.result.net:0,since=clock-lastRound,joy=net>0&&lastRound>0;
   set.rain(joy&&!calm()?since:-1,7.5,net>=500?84:48);set.glow.intensity=joy?11*max(0,1-since/3)*(.7+.3*sin(since*7)):0;
   const mode=script?clock>script.open?'tense':'hot':joy&&since<7?natural(g)?'jack':'win':net<0&&since<4?'lose':clock-best<2.4||cards.some(c=>!c.gone&&c.drama&&clock<c.born+SHOW)||g.rioting?'hot':'idle';set.fx.tick(clock,mode,mode==='hot'?.7:mode==='tense'?.8:1);marquee(mode);
   q('.edge').style.opacity=script?clamp((clock-script.open)/.5)*(script.turned?.45:.65+.35*sin(clock*8.7)):net<0?.5*max(0,1-since/2.5):0;
   world().portrait(g);world().project(set.scene,set.cam,true);labels(g);fly()
  }
 }
}
