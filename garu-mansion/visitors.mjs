// The two vignettes are ordinary world actors, not cutscenes. Nothing here
// advances the objective, spends loot, moves the player or fakes a chase.
// Garu follows the same swept path as a patrol; a real chase always wins.
const ids=['ondas','arrow'];
// Simulation seconds, not wall time: a pause or reload never consumes the
// quiet opening. A v0.25 call already in progress keeps its original timing.
const arrival={ondas:33,arrow:50};
// He moves from garden to porch first. The house chime and the uninvited
// salesman's entry are independent of where the owner happens to be.
const KNOCK_WAIT=.78,RUMMAGE=3.65;
// Each short path includes room for the owner to approach from either
// side. Index zero is the original west-lounge route for existing saves.
export const rivalRooms=Object.freeze([
 ['西の客間',18.40,27.69,-.27],['東のサロン',38.35,27.58,-.22],
 ['宝物庫',39.95,10.67,-.10],['西の画廊',16.80,10.98,-.12],
 ['別棟の展示ホール',65.35,5.50,.14],['西館の大書庫',-17.5,1.5,-.06]
].map(([name,x,z,dz])=>Object.freeze({name,x,z,dz})));
export function rollRival(previous,random){
 const spots=rivalRooms.map((_,i)=>i).filter(i=>i!==previous);
 return spots[Math.min(spots.length-1,Math.floor(random()*spots.length))];
}
const rivalNoise=g=>rivalRooms[g.spot].name+'で物音。もう一人の泥棒、矢印だ。';
const present=(s,g)=>s.time>=arrival[g.id]||g.called||s.visitors.current===g.id;
// Stage the face-to-face exchange just inside the foyer, visible from
// behind the right-hand closet door when the player leans left.
const welcome={x:29.28,z:27.61},entry={x:30.50,z:25.09};
const porch={x:30.16,z:34.25},desk={x:29.22,z:25.54};
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
const clamp=x=>Math.min(1,Math.max(0,x));
const CUT=1.44, END=.53;
const BARGAIN=3.04, EVADE=3.62, MISS=1.37;
function ramp(t,a,b){
 const u=clamp((t-a)/(b-a));return u*u*(3-2*u);
}
// Both paths return to their original marks; a checkpoint only needs the
// stage and its age. The thief dodges the first swing, changes direction,
// then tries to double back. His whole lane is clear in all six rooms.
const sidestep=t=>-1.32*ramp(t,.92,1.40)+2.38*ramp(t,1.85,2.63)-1.06*ramp(t,2.90,3.42);
const retreat=t=>ramp(t,.10,.55)-ramp(t,1.34,2.05);
const freshGuest=id=>({id,state:'walk',age:0,slide:0,called:false,reverse:false});
function pose(g,state){
 if(g.state!==state){g.state=state;g.age=0;}
}
function place(g){
 const f=g.slide;
 if(g.id==='ondas'){
  // The foyer is on the far side of the portal's solid reveal. A visitor
  // crosses that short span out of sight; neither player shutter is altered.
  if(f<=1){
   g.x=30.78+(porch.x-30.78)*f;g.z=35.05+(porch.z-35.05)*f;
   const turn=clamp(g.age*1.35);
   const pivot=clamp((g.age-.49)/.63);
   g.yaw=g.state==='greet'?-2.71+2.30*pivot*pivot*(3-2*pivot):
    -.66-(f<1?0:2.08*turn*turn*(3-2*turn));
  }else{
   g.x=f<1.51?porch.x-1.07*(f-1)/.51:29.09+(desk.x-29.09)*(f-1.51)/.49;
   g.z=porch.z+(desk.z-porch.z)*(f-1);
   if(g.state==='defy'){
    const step=retreat(g.age);
    g.x-=.34*step;g.z+=.54*step;
   }
   g.yaw=f<1.51?-.247:f<2?.032:bearing(g,entry);
  }
 }else{
  const zone=rivalRooms[g.spot];
  g.x=zone.x+1.40*f;g.z=zone.z+zone.dz*f;
  if(g.state==='defy')g.z+=sidestep(g.age);
  g.yaw=g.state==='walk'?Math.atan2(1.40,-zone.dz)-(g.reverse?Math.PI:0):g.reverse?.23:-.65;
 }
}
export function startVisitors(s){
 const v=s.visitors={current:null,cool:0,elapsed:0,rang:false,reply:null,ondas:freshGuest('ondas'),arrow:freshGuest('arrow')};
 v.arrow.spot=s.rivalSpot??0;place(v.ondas);place(v.arrow);
}
function freeToRespond(s){
 const n=s.n;
 return n.state==='patrol'&&!n.transition&&!n.landing&&!n.lureTarget&&!s.combat?.engaged;
}
function available(s){return !s.n.upper&&freeToRespond(s);}
function release(v,delay){
 v.current=null;v.elapsed=0;v.cool=delay;
}
function interrupted(v){
 const g=v[v.current];
 // An interruption pauses the second chance in place. The next approach
 // resumes that beat, not another doorbell, pitch or free dodge.
 if(g.state==='caught'){
  // A chase cancels the windup. Resume just before it once back in
  // range, without making the guest perform a second escape or pitch.
  pose(g,'defy');g.age=g.id==='ondas'?BARGAIN:EVADE;
 }else if(g.state!=='down'&&g.state!=='defy'){
  if(g.id==='arrow')pose(g,'snoop');
  else if(g.slide===2)pose(g,'wait');
  place(g);
 }
 release(v,2.8);
}
export function tickVisitors(s,dt,tell){
 const v=s.visitors;
 if(!v||dt<=0)return;
 v.cool=Math.max(0,v.cool-dt);
 if(v.current&&!available(s))interrupted(v);
 for(const id of ids){
  const g=v[id];
  if(!present(s,g)||g.state==='defy')continue;
  const step=g.called||v.current===id?dt:Math.min(dt,s.time-arrival[id]);
  g.age=Math.min(90,g.age+step);
  if(g.state==='down'||g.state==='caught'||g.state==='pitch')continue;
  if(id==='ondas'){
   if(g.slide<1){
    g.slide=Math.min(1,g.slide+step/1.30);
    if(g.slide===1)pose(g,'wait');
   }
   if(g.slide>=1&&!v.rang){
    v.rang=true;
    s.sound.push('visitorChime');
    if(!s.combat?.engaged&&s.n.state!=='chase'&&s.n.state!=='stun')
     tell(s,'ピンポーン！ 玄関に訪問営業のオンダス。',2.9);
   }
   // The intercom belongs to the house, not the player's entry trigger.
   // A late v0.28 save can be parked on the porch with its bell already
   // spent. Answer once and continue, without unlocking the player portal.
   if((g.slide===1||s.entered&&g.state==='wait'&&g.slide===2)&&!v.reply&&
      g.age>=.60&&s.n.state==='patrol'&&!s.combat?.engaged&&!pursuingLead(s)){
    v.reply=s.entered?'hall':'porch';
    s.sound.push('visitorAnswer');
    tell(s,'ガルおじ「はい、なんや？😡」',1.15);
    if(v.reply==='porch')pose(g,'greet');
   }
   if(g.state==='greet'&&g.age>=1.16){
    tell(s,'オンダス「営業です！ 電気代が一生タダに！」',2.27);
    pose(g,'walk');
   }else if(g.slide===1&&s.entered&&g.state==='wait'&&g.age>=KNOCK_WAIT)pose(g,'walk');
   if(g.slide>=1&&g.state==='walk'){
    g.slide=Math.min(2,g.slide+step/(v.reply==='porch'?2.32:3.14));
    if(g.slide===2)pose(g,'wait');
   }
  }else if(v.current!=='arrow'){
   // An old garden save can wake with both cues overdue. Let the
   // intercom exchange finish before a second cue takes over the HUD.
   if(!g.called&&s.time>=arrival.arrow+RUMMAGE&&
      !(v.reply==='porch'&&v.ondas.state!=='down')){
    // One clattering display is heard even when Garu is upstairs.
    g.called=true;s.sound.push('visitorJingle');
    // A stair crossing may delay Garu, but not the player's room cue.
    if(!v.current&&s.n.state==='patrol'&&!s.combat?.engaged)tell(s,rivalNoise(g),2.55);
   }
   if(g.state==='walk'){
    g.slide=clamp(g.slide+(g.reverse?-1:1)*step/1.84);
    if(g.slide===(g.reverse?0:1)){g.reverse=!g.reverse;pose(g,'snoop');}
   }else if(g.age>=3.8)pose(g,'walk');
  }
  place(g);
 }
}
export function visitorActions(s,tap,visible){
 const {p,visitors:v}=s;
 if(!v||p.hidden||p.upper||p.transition||s.doorImpact||s.phase!=='play'||s.unlocked||v.current)return [];
 const g=s.entered?v.arrow:v.ondas;
 if(!present(s,g)||g.called||g.state==='down'||g.state==='caught'||distance(p,g)>(tap?3.35:2.38)||
    !visible(s,p,g)||!tap&&Math.cos(p.yaw-bearing(p,g))<.66)return [];
 return [{id:'visitor',i:g.id,o:g,name:s.entered?'ライバルの矢印を驚かす':v.rang?'オンダスに声をかける':'訪問営業のオンダスに呼び鈴を頼む'}];
}
export function signalVisitor(s,c,tap,tell,visible){
 const a=visitorActions(s,tap,visible)[0];
 if(!a||a.o!==c.o||a.i!==c.i)return false;
 a.o.called=true;
 if(c.i==='ondas'){
  tell(s,'オンダス「ごめんくださーい！」 入るなら別の入口へ。',3.1);
 }else{
  s.sound.push('visitorJingle');tell(s,'矢印「うわっ！ お前も泥棒かよ！」',2.1);
 }
 return true;
}
function spottedRival(s,visible){
 const a=s.visitors.arrow,n=s.n;
 if(!present(s,a)||a.state==='down'||n.upper||n.transition||n.landing)return false;
 const d=distance(n,a);
 return d<10.7&&(d<3.2||Math.cos(n.yaw-bearing(n,a))>.25)&&visible(s,n,a);
}
function pursuingLead(s){
 // While the owner is actively searching for his stolen key, do not
 // erase its clue or the player's chime/lure by substituting a guest.
 return s.bells?.left||s.roomKey&&s.n.rage&&s.n.rearm>0;
}
function busy(s){
 // Keep the initial sweep and active evidence checks intact. A guest
 // still appears and rings even during a late entry.
 if(!s.entered)return !s.visitors.reply&&!s.visitors.ondas.called;
 return pursuingLead(s)||(!s.visitors.ondas.called||s.visitors.reply==='porch')&&s.time-s.enteredAt<17;
}
function pending(v){
 // No player proximity tests: these are events in the house, not triggers
 // attached to the player's view or their chosen floor.
 if(v.rang&&v.ondas.state!=='down')return v.ondas;
 if(v.arrow.called&&v.arrow.state!=='down')return v.arrow;
 return null;
}
export function visitPatrol(s,dt,travel,tell,visible,descend){
 const v=s.visitors,n=s.n;
 if(!v||dt<=0)return false;
 // Footsteps and sightings can still have broken the conversation this tick.
 if(v.current&&!available(s))interrupted(v);
 const answering=v.reply==='porch'&&v.ondas.state!=='down';
 const sight=!answering&&v.current!=='arrow'&&!pursuingLead(s)&&spottedRival(s,visible);
 // An actual thief in front of the owner beats a routine noise check.
 // Never cancel a player hunt, a lure, a closet search or an active duel.
 if(sight&&n.state==='inspect'&&n.inspect==null&&!n.target?.ring&&!n.lureTarget&&!s.combat?.engaged)
  Object.assign(n,{state:'patrol',target:null,hold:0,clock:0});
 if(!freeToRespond(s))return false;
 if(sight&&v.current==='ondas'&&!['pitch','defy','caught','down'].includes(v.ondas.state))
  release(v,0);
 if(!v.current){
  if(!sight&&(v.cool>0||busy(s)))return false;
  const g=sight?v.arrow:pending(v);if(!g)return false;
  // With the player outside, keep the full upstairs patrol. The
  // owner will still investigate the rival once back on the ground.
  if(n.upper)return g.id==='arrow'&&!s.entered?false:descend(s,dt);
  v.current=g.id;v.elapsed=0;
  if(g.id==='arrow'){
   if(!g.called){
    s.sound.push('visitorJingle');
    tell(s,rivalNoise(g),2.4);
   }
   if(g.state!=='defy'){g.reverse=n.x<g.x;pose(g,'snoop');}
  }
  g.called=true;
 }
 const g=v[v.current],sale=g.id==='ondas';
 v.elapsed+=dt;
 if(g.state==='down'){
  if(g.age<END)return true;
  release(v,2.8);return false;
 }
 // The far wings are more than 28 seconds from the door at walking
 // speed. Do not cancel a healthy approach on a full-map crossing.
 if(v.elapsed>60){interrupted(v);return false;}
 // Stand beside the display, rather than inside it, even on approach
 // from the opposite side after the owner has finished greeting Ondas.
 const to=sale?(g.slide<=(v.reply==='porch'?1.51:1)?welcome:entry):{x:g.x+(g.reverse?-1.56:1.56),z:g.z+.06};
 // Older saves may be a few centimetres off the new meeting mark.
 // A conversation already in reach must not restart its speech or swing.
 const defying=g.state==='defy';
 const facing=(defying||g.state==='pitch'||g.state==='caught')&&
  distance(n,g)<=(defying&&!sale&&g.age<EVADE?3.1:1.98)&&visible(s,n,g);
 if(!facing&&(distance(n,to)>.012||!visible(s,n,to))){
  if(g.state==='pitch'||g.state==='caught')pose(g,sale?'wait':'snoop');
  if(!travel(s,to,dt,distance(n,to)>7?3.52:2.55,0,.011))return true;
  // The path planner can also return 'arrived' if a route failed. Do
  // not deliver a line or a hit from the wrong side of a wall.
  if(distance(n,to)>.28||!visible(s,n,to)){
   interrupted(v);v.cool=8;return false;
  }
 }
 if(defying){
  // No advancing the escape clock while Garu is still coming back from
  // a player chase. A miss, unlike the final contact, never emits sparks.
  const prev=g.age;
  g.age=Math.min(sale?BARGAIN:EVADE,g.age+dt);place(g);
  if(sale){
   if(prev<1.23&&g.age>=1.23)tell(s,'オンダス「待って！ 今なら半額にします！」',1.81);
   n.yaw=bearing(n,g);
  }else{
   if(prev<MISS&&g.age>=MISS){
    s.sound.push('swing');tell(s,'矢印「おっと！ こっちだよ！」',2);
   }
   // Commit to the first mark. Then pursue on foot using the real swept
   // path, never dragging the owner through the player or a wall.
   if(g.age<.92)n.yaw=bearing(n,g);
   else if(g.age>=1.56){
    travel(s,{x:to.x,z:g.z+.06},dt,2.8,0,.012);
    n.yaw=bearing(n,g);
   }
  }
  g.yaw=bearing(g,n);
  if(g.age<(sale?BARGAIN:EVADE))return true;
  if(distance(n,g)>1.98||!visible(s,n,g)){
   interrupted(v);return false;
  }
  pose(g,'caught');
  tell(s,sale?'ガルおじ「半額でもいらんわ！💢」':'ガルおじ「逃がすかい！💢」',CUT+.01);
  return true;
 }
 n.yaw=bearing(n,g);
 if(sale&&g.slide<2)return true;
 if(!visible(s,n,g)||distance(n,g)>1.98){interrupted(v);return false;}
 g.yaw=bearing(g,n);
 if(g.state!=='caught'){
  if(sale){
   if(g.state!=='pitch'){
    const greeted=v.reply==='porch'&&g.age<1.5;
    pose(g,'pitch');
    if(greeted){
     // The first line was already offered at the intercom. Continue
     // with the vase instead of repeating it when they meet in person.
     g.age=2.6;tell(s,'オンダス「この壺を300万円で買うだけで…」',2.4);
    }else tell(s,'オンダス「電気代が一生タダになるお話です！」',2.56);
    return true;
   }
   if(g.age>=2.6&&g.age-dt<2.6)tell(s,'オンダス「この壺を300万円で買うだけで…」',2.4);
   if(g.age<5.1)return true;
  }
  pose(g,'defy');
  tell(s,sale?'ガルおじ「それ、詐欺やないかい！😡💢」':'ガルおじ「こら矢印！ 何盗んどんねん！💢」',sale?1.24:MISS+.01);
 }else if(g.age>=CUT){
  pose(g,'down');s.sound.push('visitorSlash');
  if(sale){
   s.sound.push('visitorScream');
   tell(s,'オンダス「ぎょええええええええええええ」',2.45);
  }else tell(s,'矢印「先、逃げとけ……」',2.15);
 }
 return true;
}
export function visitorStatus(s){
 const v=s.visitors;
 if(v?.ondas.state==='greet'&&freeToRespond(s))return '玄関に応答中';
 if(s.n.upper&&v&&(s.entered||v.ondas.state!=='down')&&freeToRespond(s)&&!v.cool&&!busy(s)&&pending(v))return '1階へ移動中';
 if(!v?.current||!available(s))return '';
 const g=v[v.current];
 if(g.state==='defy')return g.id==='ondas'?'値引き交渉中':'矢印を追跡中';
 if(g.state==='caught')return 'ブチ切れ 💢';
 if(g.state==='down')return 'よそ見中';
 return g.id==='ondas'?g.state==='pitch'?'商談中':'玄関へ移動中':'矢印を追跡中';
}
// Borrow only the rig's pose track. These are draw-time values, never a
// combat beat: the player's equipment, collision, health and camera stay live.
export function visitorSwing(s){
 const v=s.visitors;
 if(!v?.current||!available(s))return null;
 const g=v[v.current];
 const miss=g.id==='arrow'&&g.state==='defy'&&distance(g,s.n)<=3.1;
 if(!miss&&g.state!=='caught'&&g.state!=='down')return null;
 const t=miss?g.age-MISS:g.state==='down'?g.age:g.age-CUT;
 if(t<-.72||t>=END)return null;
 const stage=t<-.16?'windup':t<0?'parry':'recover';
 const progress=clamp(t<-.16?(t+.72)/.56:t<0?(t+.16)/.16:t/END);
 return {p:s.p,n:{...s.n,rage:true,braced:true},
  combat:{engaged:true,pattern:'heavy',stage,progress,beat:!miss&&t>=0?{age:t}:null}};
}
function cutFlash(m,g,eye){
 const k=clamp(g.age/.36),a=Math.sin(g.yaw),c=Math.cos(g.yaw);
 // Anchor at contact, turn the fleeting spark fan towards the actual
 // camera so the flash also reads in profile through a closet slit.
 const x=g.x+.53*a,z=g.z-.53*c,angle=Math.atan2(eye.x-x,z-eye.z);
 const u=Math.cos(angle),v=Math.sin(angle);
 const point=(h,y,f)=>[x+u*h+f*v,y,z+v*h-f*u];
 const half=.60+Math.sin(k*Math.PI)*.63;
 const p=point(-half,1.23-half*.48,.32),q=point(half,1.23+half*.48,.32);
 m.rod(p,q,.048*(1-k),0xfff4cd,1);
 m.rod(point(-half*.58,1.11-half*.29,.31),point(half*.75,1.11+half*.41,.31),.018*(1-k),0x8aeaff,1);
 for(let i=0;i<9;i++){
  const u=i*2.4,r=(.18+.63*k)*(1+.21*Math.sin(3*i));
  m.diamond(...point(r*Math.cos(u),1.12+r*Math.sin(u)-.42*k*k,.27+.16*Math.cos(i)),.047*(1-k),.104*(1-k),i%2?0xffb349:0xc8fbff,u,1);
 }
}
export function drawVisitors(m,s,t,visible,drawGuest,eye=s.p){
 const v=s.visitors;
 if(!v||s.phase==='ready')return;
 for(const id of ids){
  const g=v[id];
  // The gate is a closed portal between the two draw spaces. Avoid
  // transforming several thousand concealed vertices every phone frame.
  if(!present(s,g))continue;
  if(id==='arrow'&&!s.entered||id==='ondas'&&s.entered&&g.slide<=1)continue;
  if(g.state==='down'&&g.age>5.4||id==='ondas'&&g.z<33.4&&g.z>29.61||
     distance(s.p,g)>25||!visible(g,2))continue;
  if(g.state==='defy'){
   // Borrow the guest rig's existing poses. Keep the vase in hand as
   // the salesman leans in; lift the rival's feet but not his shadow.
   const a=g.age,live=v.current===id&&!s.reduceMotion&&distance(g,s.n)<=3.1;
   if(id==='ondas'){
    const offer=ramp(a,1.23,1.64)-ramp(a,2.65,BARGAIN);
    drawGuest(m,{...g,state:offer>0?'pitch':'caught',age:2.6+a,offer:live?offer:0},live?t:0,eye);
   }else{
    const dz=sidestep(a+.01)-sidestep(a-.01);
    const stride=live&&Math.abs(dz)>.001;
    const hop=live&&a>.92&&a<1.40?.32*Math.sin(Math.PI*(a-.92)/.48):0;
    drawGuest(m,stride?{...g,state:'walk',yaw:dz<0?0:Math.PI,hop}:{...g,state:'caught'},live?t*1.8:0,eye);
   }
  }else drawGuest(m,g,s.reduceMotion?0:t,eye);
  if(g.state==='down'&&g.age<.36&&!s.reduceMotion)cutFlash(m,g,eye);
 }
}
// Compact whitelisted save: positions are rebuilt from the path, rather
// than trusting arbitrary coordinates or actor IDs from a browser save.
export function packVisitors(s){
 const v=s.visitors;if(!v)return null;
 const pack=g=>[g.state,g.age,g.slide,g.called,g.reverse];
 return {current:v.current,cool:v.cool,elapsed:v.elapsed,rang:v.rang,reply:v.reply,spot:v.arrow.spot,ondas:pack(v.ondas),arrow:pack(v.arrow)};
}
export function restoreVisitors(s,d){
 startVisitors(s);
 if(d==null)return;
 const v=s.visitors;
 const range=(n,max)=>Number.isFinite(n)&&n>=0&&n<=max;
 const valid=(row,sale)=>Array.isArray(row)&&row.length===5&&
  (sale?['walk','wait','greet','pitch','defy','caught','down']:['walk','snoop','defy','caught','down']).includes(row[0])&&
  range(row[1],row[0]==='defy'?(sale?BARGAIN:EVADE):90)&&range(row[2],sale?2:1)&&typeof row[3]==='boolean'&&typeof row[4]==='boolean'&&
  (!sale||row[0]==='walk'||row[2]===2||row[2]===1&&(row[0]==='wait'||row[0]==='greet'));
 if(!valid(d.ondas,true)||!valid(d.arrow,false)||!range(d.cool,10)||!range(d.elapsed,61)||
    d.current!==null&&!ids.includes(d.current))return;
 // v0.25–27 rang only on a manual call or a successful patrol
 // assignment. An older visitor waiting unheard gets his doorbell back.
 const rang=typeof d.rang==='boolean'?d.rang:d.ondas[3]||d.current==='ondas'||d.ondas[2]>1;
 const reply=d.reply==='porch'||d.reply==='hall'?d.reply:null;
 Object.assign(v,{current:d.current,cool:d.cool,elapsed:d.elapsed,rang,reply});
 // Never accept arbitrary coordinates or roll again on a page reload.
 v.arrow.spot=Number.isInteger(d.spot)&&rivalRooms[d.spot]?d.spot:0;
 for(const id of ids){
  const [state,age,slide,called,reverse]=d[id],g=v[id];
  Object.assign(g,{state,age,slide,called,reverse});place(g);
  if(state==='defy'||state==='caught'||state==='pitch'||state==='down')g.yaw=bearing(g,s.n);
 }
 if(v.current&&!available(s))interrupted(v);
}
