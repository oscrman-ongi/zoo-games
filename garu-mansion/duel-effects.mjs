import {canChallenge} from './combat.mjs';
import {garuHeight,sameFloor} from './garu-floors.mjs';
import {contactDelay,contactFor,strikeStamp,strikeTime} from './duel-rhythm.mjs';
import {footPose} from './duel-footwork.mjs';
import {drawGaruEcho} from './rage-motion.mjs';
export {contactDelay};
// Presentation only. These short beats do not change hitboxes or move actors.
const beats={
 bind:{label:'鍔迫り合い',colour:0xffc895,rgb:'255 207 136',ttl:.31,force:.81,stop:.079},
 early:{label:'早い',colour:0xe6b779,rgb:'230 183 121',ttl:.38,force:.19,stop:0},
 parry:{label:'弾いた',colour:0xb9f4ff,rgb:'161 227 255',ttl:.44,force:.63,stop:.055},
 perfect:{label:'ジャスト弾き',colour:0xffd68b,rgb:'255 202 120',ttl:.59,force:1,stop:.085},
 counter:{label:'打ち返し',colour:0xffbd6a,rgb:'255 177 102',ttl:.46,force:.76,stop:.055},
 guardBreak:{label:'体勢を崩した',colour:0xffa765,rgb:'255 181 127',ttl:.70,force:1.1,stop:.085},
 wall:{label:'壁に激突！',colour:0xffbc77,rgb:'255 172 93',ttl:.54,force:1.28,stop:.092},
 hit:{label:'',colour:0xff7656,rgb:'255 125 104',ttl:.36,force:.77,stop:.030},
 miss:{label:'',colour:0xc7d9df,rgb:'194 223 230',ttl:.28,force:.23,stop:0},
 heavy:{label:'',colour:0xff7448,rgb:'255 142 105',ttl:.58,force:1.05,stop:.050},
 dodge:{label:'回避',colour:0xb8f2e8,rgb:'170 245 220',ttl:.41,force:.39,stop:0}
};
export function duelBeat(s){
 const beat=s.combat?.beat;
 const stamp=strikeStamp(beat);
 if(stamp==null||s.p?.hidden||s.p&&s.n&&!sameFloor(s))return null;
 const wall=beat.shove?.wall,kind=wall?'wall':beat.kind,def=beats[kind];
 const age=beat.age-(wall?.at??strikeTime(beat));
 if(!def||age<0||age>=def.ttl)return null;
 const contact=wall?null:contactFor(beat);
 const fx={...def,...beat,kind,age,stamp,index:contact?.index??0,life:Math.max(0,1-age/def.ttl)};
 if(wall){
  if(wall.who==='n')fx.label='壁に叩きつけた！';
  return fx;
 }
 if(contact)fx.ring=contact.index;
 if(beat.shove?.p>0){
  if(kind==='guardBreak')fx.label='弾き飛ばした！';
  if(kind==='counter')fx.label='互いに弾かれた！';
  if(kind==='hit')fx.label='吹き飛ばされた！';
 }
 if(s.weapon?.id==='saber'&&contactDelay(kind)){
  fx.colour=0x48efff;fx.rgb='94 243 255';
 }
 return fx;
}
export function duelCamera(shot,s){
 const e=duelBeat(s);
 if(!e||s.reduceMotion||e.age>.23||s.p.hidden||!sameFloor(s)||Math.hypot(s.p.x-s.n.x,s.p.z-s.n.z)>5.3)return shot;
 const a=e.age,k=e.force*Math.pow(Math.max(0,1-a/.23),2),side=e.index===1?-1:1;
 const impact=e.kind==='wall'&&e.shove.wall.who==='p'?Math.sin(Math.PI*a/.23):0;
 return {...shot,
  yaw:shot.yaw+Math.sin(a*69+.65)*.021*k*side,
  pitch:shot.pitch+Math.cos(a*74)*.033*k,
  y:shot.y+Math.sin(a*71)*.025*k-.09*impact};
}
export function duelStatus(c,rage,id){
 const stage=c?.stage||'idle',pattern=c?.pattern;
 const swing=pattern==='heavy'||pattern==='slow'||pattern==='overhead'||pattern==='vertical'||pattern==='slam'?'振り下ろし':
  pattern==='fast'||pattern==='quick'||pattern==='jab'?'速い横振り':pattern==='feint'?'フェイント':'横振り';
 const phase=stage==='special'?'special':stage==='parry'?'ready':stage==='opening'?'open':stage==='recover'||stage==='stagger'?'reset':'wait';
 const cues={special:'奥義！ 離れろ',bind:'切り返しが来る！',parry:pattern==='return'?'切り返しを弾け！':pattern==='slow'?'横にかわすか、弾く！':'弾くか、後退！',opening:c.perfect?'決めろ！':c.opening==='evade'?'空振り！ 反撃だ':'打ち返せ！',recover:'間合いを取れ',stagger:'体勢を崩した',idle:'ガルおじが構えた',windup:swing+'の構え'};
 const helps={special:'弾けない。範囲の外へ',bind:'次の一振りを弾けば大きな隙',parry:pattern==='return'?'弾き成功で必殺反撃':pattern==='slow'?'横移動で大きな隙を狙える':'引きつけて弾くと一発逆転',opening:'攻撃で反撃。離れて逃げてもいい',recover:'次の一撃に備えろ',stagger:'今のうちに離れろ',windup:canChallenge(c)?'仕掛けると速い切り返しが来る':'相手の動きを見よう',idle:'間合いに入ると打ち合いが始まる'};
 const title=id==='katana'?'日本刀':id==='longsword'?'西洋大剣':id==='saber'?'ライトセーバー':rage?'刀との剣戟':'クラブの剣戟';
 if(id==='katana'&&pattern!=='return')helps.parry='ジャスト弾きの受付が長い';
 if(id==='longsword'&&pattern!=='return')helps.parry='後退でかわすと必殺反撃';
 if(id==='saber'){
  helps.parry='弾いて反撃すれば一撃で崩せる';
  if(c.opening!=='evade')helps.opening='光刃で体勢を崩せ！';
 }
 if(stage==='bind')helps.bind='「弾く」の合図を待て';
 if(stage==='opening'&&c.opening!=='evade')helps.opening='もう一度タップで反撃。離れてもいい';
 if(rage&&c?.volley){
  const prefix='連撃 '+c.volley+'/3　';
  cues.windup=prefix+'構え';helps.windup='一振りずつ弾き切れ';
  cues.bind=prefix+'構え';
  cues.parry=prefix+'弾け！';
  helps.parry=c.volley===3?'最後の一振り。弾けば反撃できる':
   pattern==='slow'?'振り下ろし。今タップ！':pattern==='return'?'切り返し。今タップ！':'横振り。今タップ！';
  cues.opening='弾き切った！';
 }
 if(c?.footwork&&(stage==='bind'||stage==='windup')){
  const a=c.footwork;
  const step=a.kind==='flank'?(a.turn<0?'左へ回る':'右へ回る'):
    a.kind==='switch'?'切り返し':a.kind==='vault'?'跳び込み':'踏み込み';
  cues[stage]=(rage&&c.volley?'連撃 '+c.volley+'/3　':'')+step;
 }
 if(stage==='recover'&&c.beat?.shove){
  if(c.beat.kind==='counter'&&c.posture===1)helps.recover='もう一度弾いて反撃すれば崩せる';
  else helps.recover='離れた隙に逃げるか、踏み込め';
 }
 const raw=c?.posture??0,max=Math.max(1,c?.postureMax??2);
 const progress=Math.max(0,Math.min(1,c?.progress||0));
 return {stage,phase,cue:cues[stage]||cues.idle,help:helps[stage]||helps.idle,title,time:stage==='windup'?progress:1-progress,pressure:Math.min(1,Math.max(0,raw/max))};
}

const RAND=i=>Math.sin(i*17.63+2.61)*.5+.5;
const em=(c,a)=>[c>>16&255,c>>8&255,c&255].map(x=>x/255).concat(a);
// Two fading silhouettes sampled from the *real* curved path, not saved
// copies of the actor mesh. Thin ribbons follow the outside of each step.
export function drawDuelStep(m,s){
 const {n,p,combat:c}=s;
 if(s.reduceMotion||!c?.footwork||n.state!=='chase'||p.hidden||!sameFloor(s))return;
 const now=footPose(c);
 if(!now)return;
 const y=garuHeight(n),dt=c.stage==='bind'?.047:.064;
 const poses=[now,footPose(c,dt*.5),footPose(c,dt),footPose(c,dt*1.5),footPose(c,dt*2)];
 const dist=q=>Math.hypot(q.x-now.x,q.z-now.z,q.lift-now.lift);
 const fade=Math.min(1,dist(poses[4])*1.75);
 if(fade<.15)return;
 for(let j=2;j>=1;j--){
  const q=poses[2*j],life=Math.min(.81,dist(q)*1.19);
  if(life>.13)drawGaruEcho(m,q,y,{...q,roll:q.bank,tilt:0,lean:.25*q.kick},j,life);
 }
 const ink=em(n.rage?0xff6329:0xffb036,.59*fade),light=em(0xfff1bf,.84*fade);
 const point=(q,r,h)=>[q.x+r*Math.cos(q.yaw),y+h+.91*q.lift,q.z+r*Math.sin(q.yaw)];
 for(const side of [-1,1])for(let i=0;i<4;i++){
  const a=poses[i],b=poses[i+1];
  // A short hook at the outside edge keeps a head-on spring legible.
  const radius=j=>side*(.35+.138*j),height=j=>.79+side*.25+j*.066;
  const p0=point(a,radius(i),height(i)),p1=point(b,radius(i+1),height(i+1));
  for(const [w,color] of [[.021,light],[-.071,ink]]){
   m.quad(p0,p1,point(b,radius(i+1),height(i+1)+w*(3-i)/4),
    point(a,radius(i),height(i)+w*(4-i)/4),[0,1,0],color,1);
  }
 }
}
// Crossed slivers of light at the blade contact, not a screen overlay. The
// two strokes alternate orientation and taper away before the next impact.
function glint(m,x,y,z,right,e){
 const k=1-e.age/.102;
 if(k<=0)return;
 const at=(r,h)=>[x+right[0]*r,y+h,z+right[2]*r];
 const edge=em(e.colour,.71*k),core=em(0xfffff8,.97*k);
 const tilt=e.index===1?-.67:.53;
 for(let j=0;j<4;j++){
  const a=tilt+j*Math.PI/2,co=Math.cos(a),si=Math.sin(a);
  const reach=(j%2?.25:.47)*(.75+.25*e.force)*(.4+.6*k);
  for(const [w,col] of [[.047*k,edge],[.014*k,core]]){
   m.tri(at(-si*w,co*w),at(co*reach,si*reach),at(si*w,-co*w),[0,1,0],col,1);
  }
 }
}
function wallPlume(m,s,e){
 const {x,z,who}=e.shove.wall,a=s[who],level=garuHeight(s.n);
 const dx=a.x-x,dz=a.z-z,d=Math.hypot(dx,dz)||1,t=e.age,k=e.life;
 const vx=dx/d,vz=dz/d;
 if(!s.reduceMotion&&who==='n'&&t<.24){
  // A broken pressure ring runs along the surface behind Garu. Its centre
  // stays open so the fall, key and the first escape cue remain readable.
  const f=1-t/.24,r=.23+.84*(1-f*f);
  const point=(angle,radius)=>{
   const side=Math.sin(angle)*radius;
   return [x+vx*.145+vz*side,level+.97+Math.cos(angle)*radius,z+vz*.145-vx*side];
  };
  const tint=em(0xffdb91,.86*f),normal=[vx,0,vz];
  for(let j=0;j<17;j++){
   const a=j*Math.PI*2/17,b=a+.27;
   m.quad(point(a,r),point(b,r),point(b,r+.012),point(a,r+(.08+.14*RAND(j))*f),normal,tint,1);
  }
 }
 // Scatter out of the struck surface. A player-aligned slam happens
 // behind the camera: the bass thud and low camera dip do the work there.
 const count=s.reduceMotion?6:22;
 for(let j=0;j<count;j++){
  const angle=j*2.4,pace=RAND(j+12),u=t*(1.3+pace*3);
  const side=Math.sin(angle)*(.12+u),out=.09+u*(.21+.56*RAND(j));
  const h=Math.max(.05,1.05+Math.cos(angle)*(.07+u)+t*(1.16-6*t));
  const size=(.014+.043*pace)*k;
  m.diamond(x+vx*out+vz*side,level+h,z+vz*out-vx*side,size,size*1.7,
   em(j%3===0?0xffc564:0xffefd8,k*.9),angle+t*8,1);
 }
}
export function drawDuelBeat(m,s,contact){
 const e=duelBeat(s);
 if(!e||(e.kind==='miss'||e.kind==='early')||s.p.hidden||!sameFloor(s)||Math.hypot(s.p.x-s.n.x,s.p.z-s.n.z)>6)return;
 if(e.kind==='wall')return wallPlume(m,s,e);
 const {p,n}=s,heavy=e.kind==='heavy',body=e.kind==='hit'||e.kind==='counter'||e.kind==='guardBreak';
 const mix=heavy?.03:body?.26:.48;
 const point=['bind','parry','perfect','counter','guardBreak'].includes(e.kind)?contact:null;
 const level=garuHeight(n);
 const x=point?.[0]??e.x??n.x+(p.x-n.x)*mix,z=point?.[2]??e.z??n.z+(p.z-n.z)*mix,y=point?.[1]??e.y??level+(heavy?.105:body?.97:1.36),t=e.age,fade=e.life;
 const c=em(e.colour,.77*fade),hot=em(0xffffef,.87*fade);
 if(e.kind==='dodge'){
  for(let i=0;i<7;i++)m.diamond(x+(RAND(i)-.5)*(.4+t*1.4),y+.16+RAND(i+5)*.46,z+(RAND(i+15)-.5)*(.24+t),.025,.07,c,i,1);
  return;
 }
 const count=s.reduceMotion?8:heavy?26:e.kind==='perfect'||e.kind==='guardBreak'||e.ring===2?28:19;
 const fx=p.x-n.x,fz=p.z-n.z,dd=Math.hypot(fx,fz)||1;
 const right=[fz/dd,0,-fx/dd];
 if(!s.reduceMotion&&(e.ring!=null||e.kind==='guardBreak'))glint(m,x,y,z,right,e);
 for(let i=0;i<count;i++){
  const a=i*2.39996+RAND(i+1)*.50+e.index*1.65,k=RAND(i+40);
  const vx=Math.cos(a)*(.95+4.1*k),vz=Math.sin(a)*(.95+4.1*k),vy=(heavy?.30:-.38)+RAND(i+220)*3.28;
  const r=.022+t*(heavy?1.44:.74),px=x+vx*r,py=Math.max(level+.035,y+vy*r-t*t*(heavy?2.2:4.2)),pz=z+vz*r;
  const width=(.009+k*.015)*fade,tl=.014+.052*fade*k;
  const head=[px+width*right[0],py+width,pz+width*right[2]];
  const tail=[px-vx*tl,Math.max(level+.034,py-vy*tl),pz-vz*tl];
  const other=[px-width*right[0],py-width,pz-width*right[2]];
  m.tri(head,tail,other,[0,1,0],i%4===0?hot:c,1);
  if(i%6===0)m.diamond(px,py,pz,.028*fade,.039*fade,hot,a,1);
 }
 if(t<.14&&!heavy){
  const core=1-t/.14;
  m.diamond(x,y,z,.018+core*.078,.026+core*.096,em(0xffefc8,.60*core),0,1);
 }
 if(heavy||e.kind==='guardBreak'){
  const R=(heavy?.92:.35)+(heavy?4.0:1.6)*t,h=heavy?level+.049:y-.41;
  for(let i=0;i<32;i++){
   const a=i*Math.PI/16,b=a+Math.PI/16;
   const at=(ang,r)=>[x+Math.cos(ang)*r,h,z+Math.sin(ang)*r];
   m.quad(at(a,R),at(b,R),at(b,R+.12*fade),at(a,R+.12*fade),[0,1,0],em(e.colour,.58*fade),1);
  }
 }
}

export function drawEnemySwing(m,n,tip,stage,progress,pattern){
 if(!['parry','opening','recover','special'].includes(stage)||(stage==='recover'&&!n.rage))return;
 const special=stage==='special',start=special?.73:stage==='opening'?.0:.02;
 if(progress<start||stage==='opening'&&progress>.28||stage==='recover'&&progress>.23)return;
 const angle=Math.atan2(tip[0]-n.x,tip[2]-n.z),r=Math.max(.5,Math.hypot(tip[0]-n.x,tip[2]-n.z));
 const sweep=special?2.36:pattern==='return'?-.92:pattern==='slow'?.14:.92;
 const point=(u,width)=>[n.x+Math.sin(angle-u*sweep)*(r-width),tip[1]+u*(special?.51:pattern==='slow'?1.05:.27),n.z+Math.cos(angle-u*sweep)*(r-width)];
 for(let i=0;i<12;i++){
  const a=i/12,b=(i+1)/12,h=.14*(1-a)+.011;
  const colour=em(special?0xff764a:n.rage?0xe7fbff:0xf7d6a4,(1-a)*(special?.39:.32));
  m.quad(point(a,0),point(b,0),point(b,h),point(a,h),[0,1,0],colour,1);
 }
}
