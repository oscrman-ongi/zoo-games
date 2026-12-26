// The animal race: five runners, one track, and no sense of fair play. This
// file is the whole sport and nothing but the sport; race.mjs only films it.
import {clamp} from './rules.mjs';
// One dial for the balance: how much of a race is luck, the rest being what a
// careful look at the paddock can tell. 1 is a pure lottery, 0 is a solved sum.
export const LUCK=.6;
export const RACE=Object.freeze({minutes:10,seconds:27,stakes:[50,100,300,500],keep:.8,edgeCap:[1.3,30],fine:.3,seen:.4,early:.5,late:.72,step:.1});
export const runners=['ondas','arrow','garu','kumo','nu'];
export const runnerInfo={
 ondas:['先行','スタートは最速。ただし、隣を走る相手に殴りかかって失速する。'],
 arrow:['安定','ずっと安定して速い。ただし、近くで騒ぎが起きるとビビって転ぶ。'],
 garu:['追い込み','出遅れる。抜かれると怒って急加速し、前の相手に灰皿を投げる。'],
 kumo:['大穴','ふわふわ遅い。真っ赤に怒ると、一気にまくる。'],
 nu:['ズル','近道を狙う。うまくいけば上位、審判に見つかると失格。']
};
export const courses={
 fine:['晴れ','みんな実力どおりに走れる'],
 rain:['雨','雲おじが元気。矢印は転びやすい'],
 wind:['強い追い風','軽い雲おじと矢印に有利'],
 mud:['ぬかるみ','力のあるオンダスとガルおじに有利']
};
const ground={fine:{},rain:{kumo:1.02,arrow:.985},wind:{kumo:1.025,arrow:1.02,garu:.985},mud:{ondas:1.03,garu:1.03,arrow:.98,nu:.985}};
// How a runner feels today: 0 off colour, 1 usual, 2 good, 3 flying.
export const forms=['不調','ふつう','好調','絶好調'];
const formPace=[-.036,0,.024,.048];
// Words at the paddock. What they do with their bodies is always honest; what
// they say depends on who is talking.
export const boasts={
 ondas:['絶好調だ。……腰？ 痛くねぇよ','今日も俺が一番だ。いつも通りな','体が軽ぃ。誰か殴りてぇ気分だ','隣のレーンのやつ、先に謝っとくぜ'],
 arrow:['あかん、昨日たこ焼き食いすぎた……','まあ、ぼちぼちやな','今日は足が勝手に動きよるで','ワイの矢印、ゴールしか向いてへん！'],
 garu:['ゲホッ……昨日は飲みすぎた','フン、いつも通りだ','若いもんにはまだ負けんぞ','昭和の走りを見せてやる！ どけ！'],
 kumo:['もくもく……今日は湿気が足りないよ','もくもく。ふつうだよ','もくもく！ いい風が来てる','ゴロゴロ……今日はなんだか、怒りっぽいよ'],
 // Take these the other way round.
 nu:['今日は負ける気せえへんわ。全部賭けとき','まあ、そこそこ走れるやろ','あー、足が重いわあ。やめとき','あかん、もう歩けへん。誰も賭けんといて']
};
const base={ondas:.993,arrow:1.053,garu:1.0,kumo:.905,nu:.972};
export function seeded(n){let a=n>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296}}
const pickForm=r=>{const x=r();return x<.24?0:x<.6?1:x<.86?2:3};
export function makeRace(rand,course,form){
 return {rand,course,t:0,over:false,order:[],events:[],used:'',fine:0,bump:.38+.3*rand(),bumped:false,picks:[],
  runners:runners.map((id,lane)=>({id,lane,p:0,v:0,form:form?.[id]??pickForm(rand),luck:(rand()+rand()+rand()-1.5)*.15*LUCK,wob:0,fx:[],stun:0,out:false,done:0,rage:0,rages:0,punch:0,fell:0,cut:.36+.3*rand(),willCut:rand()<.6,fury:rand()<.22?.55+.22*rand():9,rank:lane+1}))}
}
const fx=(r,k,time,name)=>r.fx.push({k,left:time,name});
export function stepRace(R,dt=RACE.step){
 if(R.over)return;
 const {rand}=R,all=R.runners,live=all.filter(r=>!r.out&&!r.done),say=(type,id,more={})=>R.events.push({type,id,t:R.t,...more});
 R.t+=dt;const lead=Math.max(...live.map(r=>r.p),0),was=all.map(r=>r.rank);
 const fright=(near,except)=>{const a=all.find(r=>r.id==='arrow');if(a.out||a.done||a===except||a.stun>0||a.fell||Math.abs(a.p-near)>.09)return;if(rand()<(R.course==='rain'?.3:.17)){a.fell=1;a.stun=1.7;say('trip','arrow')}};
 const enrage=(r,why)=>{r.rage=r.id==='kumo'?5.2:3.4;r.rages++;say('rage',r.id,{why});fright(r.p,r)};
 for(const r of live){
  r.wob+=(-r.wob*.7+(rand()-.5)*1.9)*dt*LUCK;r.stun=Math.max(0,r.stun-dt);r.rage=Math.max(0,r.rage-dt);r.punch=Math.max(0,r.punch-dt);
  let k=base[r.id]*(ground[R.course][r.id]??1)*(1+formPace[r.form]*(1-LUCK)*1.35+r.luck+r.wob*.16);
  const p=r.p;
  if(r.id==='ondas')k*=p<.26?1.2:p<.7?.985:.955;
  if(r.id==='garu')k*=p<.24?.86:1.0;
  if(r.id==='nu')k*=p<.3?.97:1;
  for(const f of r.fx)k*=f.k,f.left-=dt;r.fx=r.fx.filter(f=>f.left>0);
  if(r.rage>0)k*=r.id==='kumo'?1.62:1.36;
  // The last straight pulls the field together: anyone can still come.
  if(p>.78)k*=1+Math.min(.16,(lead-p)*1.1)+(rand()-.5)*.5*LUCK*dt;
  if(r.stun>0)k*=.12;
  r.v+=(k-r.v)*Math.min(1,dt*(r.stun>0?9:3.2));r.p+=r.v*dt/RACE.seconds;
  // Tempers and tricks.
  if(r.id==='kumo'&&p>r.fury&&!r.rages)enrage(r,'storm');
  if(r.id==='ondas'&&!r.punch&&p>.28&&p<.86&&r.stun<=0){
   const foe=live.find(o=>o!==r&&!o.done&&Math.abs(o.p-r.p)<.022&&o.stun<=0);
   if(foe&&rand()<.3*dt*2.2){r.punch=6;fx(r,.5,1.5,'brawl');foe.stun=1.15;say('punch','ondas',{target:foe.id});fright(r.p,foe);if(foe.id==='garu'&&foe.rages<2)enrage(foe,'hit');if(foe.id==='kumo'&&!foe.rages)enrage(foe,'hit')}
  }
  if(r.id==='nu'&&r.willCut&&p>r.cut){
   r.willCut=false;const caught=rand()<.36&&!R.judgeOff;say('cheat','nu',{caught});
   if(caught){r.out=true;r.rank=5;say('foul','nu')}else r.p+=.085
  }
 }
 // One accident a race, and nobody can say to whom.
 if(!R.bumped&&lead>R.bump){
  R.bumped=true;const kind=['banana','chips','gust'][Math.floor(rand()*3)],field=all.filter(r=>!r.out&&!r.done);
  if(kind==='banana'){const v=field[Math.floor(rand()*field.length)];v.stun=1.5;say('banana',v.id)}
  else if(kind==='chips'){const v=[...field].sort((a,b)=>b.p-a.p).slice(0,2);for(const o of v)fx(o,.62,2.1,'greed');say('chips',v[0].id,{also:v[1]?.id})}
  else{for(const o of field)fx(o,o.id==='kumo'?1.75:o.id==='arrow'?1.12:.93,2,'gust');say('gust','kumo')}
 }
 for(const r of all)if(!r.out&&!r.done&&r.p>=1){r.done=R.t-(r.p-1)*RACE.seconds;r.p=1;R.order.push(r.id);say('goal',r.id,{place:R.order.length})}
 const sorted=[...all].sort((a,b)=>(a.out-b.out)||((a.done||1e9)-(b.done||1e9))||b.p-a.p);sorted.forEach((r,i)=>r.rank=i+1);
 // Being passed is an insult Garu does not take.
 const g=all.find(r=>r.id==='garu');
 if(!g.out&&!g.done&&g.p>.3&&g.rank>was[g.lane]&&g.rages<2&&g.rage<=0&&rand()<.6){
  enrage(g,'passed');const front=all.filter(r=>!r.out&&!r.done&&r!==g&&r.p>g.p).sort((a,b)=>a.p-b.p)[0];
  if(front){const hit=rand()<.6;if(hit)front.stun=Math.max(front.stun,1.2);say('ashtray','garu',{target:front.id,hit});fright(front.p,front)}
 }
 if(R.order.length>=3||all.every(r=>r.out||r.done)){R.over=true;for(const r of sorted)if(!R.order.includes(r.id)&&!r.out)R.order.push(r.id);for(const r of sorted)if(r.out)R.order.push(r.id)}
}
// One shout a race. A cheer too early burns the legs; the last straight is best.
export function cheer(R){
 if(R.used||R.over)return false;R.used='cheer';
 const mine=R.runners.filter(r=>R.picks.includes(r.id)&&!r.out&&!r.done),two=R.picks.length>1,lead=Math.max(...R.runners.map(r=>r.p));let timing='good';
 for(const r of mine){
  const k=two?.5:1;
  if(r.p<RACE.early){timing='early';fx(r,1+.2*k,2.4,'cheer');fx(r,1-.09*k,9,'tired')}
  else{const best=r.p>=RACE.late;timing=best?'best':'good';fx(r,1+(best?.13:.08)*k,3,'cheer')}
 }
 R.events.push({type:'cheer',id:mine[0]?.id??R.picks[0],timing,t:R.t,lead});return timing
}
// A jeer at the best-placed rival. Tempers differ, and so do the results.
export function jeer(R){
 if(R.used||R.over)return false;
 const foe=R.runners.filter(r=>!R.picks.includes(r.id)&&!r.out&&!r.done).sort((a,b)=>b.p-a.p)[0];if(!foe)return false;R.used='jeer';
 let effect='slow';
 if(foe.id==='kumo'||foe.id==='garu'){effect='backfire';foe.rage=foe.id==='kumo'?4:2.6;foe.rages++}
 else if(foe.id==='nu'&&R.rand()<.5)effect='ignored';
 else if(foe.id==='arrow'){foe.stun=1.9;effect='trip'}
 else fx(foe,.45,2.3,'jeered');
 const seen=R.rand()<RACE.seen&&!R.judgeOff;if(seen)R.fine+=RACE.fine;
 R.events.push({type:'jeer',id:foe.id,effect,seen,t:R.t});return effect
}
// Something thrown from the stands. Everyone reacts the way they do indoors.
export function pelt(R,id){
 if(R.thrown||R.over)return false;R.thrown=id;const live=R.runners.filter(r=>!r.out&&!r.done),r=live.find(r=>r.id===id),say=(type,who,more={})=>R.events.push({type,id:who,t:R.t,...more});
 if(id==='ina'){R.judgeOff=true;say('lecture','ina');return 'ina'}
 if(!r)return false;
 const rivals=live.filter(o=>o!==r).sort((a,b)=>Math.abs(a.p-r.p)-Math.abs(b.p-r.p)),ahead=live.filter(o=>o!==r&&o.p>=r.p).sort((a,b)=>a.p-b.p)[0]??rivals[0];
 if(id==='ondas'){fx(r,.6,1.3,'brawl');if(rivals[0]){rivals[0].stun=1.3;say('punch','ondas',{target:rivals[0].id})}}
 if(id==='arrow'){r.stun=1.9;r.fell=1;say('trip','arrow')}
 if(id==='garu'){r.rage=3;r.rages++;say('rage','garu',{why:'pelted'});if(ahead){ahead.stun=Math.max(ahead.stun,1.2);say('ashtray','garu',{target:ahead.id,hit:true})}}
 if(id==='kumo'){r.rage=4.6;r.rages++;say('rage','kumo',{why:'storm'});if(R.course!=='mud')R.course='rain';say('pour','kumo')}
 if(id==='nu'){r.stun=1.5;r.willCut=false;say('spill','nu')}
 const seen=!R.judgeOff&&R.rand()<RACE.seen;if(seen)R.fine+=RACE.fine;say('pelt',id,{seen});return id
}
const pairKey=(a,b)=>[a,b].sort().join('+');
export {pairKey};
export function pairs(){const v=[];for(let i=0;i<5;i++)for(let j=i+1;j<5;j++)v.push(pairKey(runners[i],runners[j]));return v}
const memo={};
// The house knows the runners and the weather, but not how they slept.
export function chances(course,n=700){
 if(memo[course])return memo[course];
 const rand=seeded(90210+course.length*77),win=Object.fromEntries(runners.map(r=>[r,0])),pair=Object.fromEntries(pairs().map(k=>[k,0]));
 for(let i=0;i<n;i++){const R=makeRace(rand,course);while(!R.over)stepRace(R);win[R.order[0]]++;pair[pairKey(R.order[0],R.order[1])]++}
 for(const k in win)win[k]=(win[k]+n*.004)/n;for(const k in pair)pair[k]=(pair[k]+n*.004)/n;
 return memo[course]={win,pair}
}
export function makeCard(rand,weather){
 const roll=Object.keys(courses)[Math.floor(rand()*4)],course=weather||roll,form=Object.fromEntries(runners.map(r=>[r,pickForm(rand)])),c=chances(course),price=p=>{const crowd=Math.exp((rand()-.5)*.24),v=clamp(RACE.keep/p*crowd,...RACE.edgeCap);return v<10?Math.round(v*10)/10:Math.round(v)};
 return {course,form,win:Object.fromEntries(runners.map(r=>[r,price(c.win[r])])),pair:Object.fromEntries(pairs().map(k=>[k,price(c.pair[k])]))}
}
export const oddsOf=(card,picks)=>picks.length===2?card.pair[pairKey(...picks)]:card.win[picks[0]];
export const won=(R,picks)=>picks.length===2?pairKey(R.order[0],R.order[1])===pairKey(...picks):R.order[0]===picks[0];
