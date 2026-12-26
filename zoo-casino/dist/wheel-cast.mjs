import {T,PI,TAU,vec,group,ball,cyl,ring,mat,black,ivory,brass,gold,makeActor,setActor,rod} from './sculpt.mjs';
import {R,clamp,wheelMotion,toColor} from './rules.mjs';
import {brawls} from './brawls.mjs';
const {sin,cos,sqrt,abs,min,max}=Math;
export const smooth=(t,a=0,b=1)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)};
export const release=1.24,land=R.spinDuration;
const run=land-release,offset=.236,rim=.821;
const launch=vec(rim*sin(offset),.414,-rim*cos(offset));
const omega=2*(TAU*2+offset)/run;
const speed=vec(-rim*cos(offset)*omega,-.47,-rim*sin(offset)*omega);
const cocked=vec(.656,.603,-.838);
const throwCurve=new T.CubicBezierCurve3(cocked.clone(),cocked.clone().add(vec(.017,-.025,.009)),launch.clone().addScaledVector(speed,-.38/3),launch);
// One ball, one continuous centre line. The hand, flight and first lap share
// position and velocity at release. Only the existing spin determines the result.
export function toss(t){
 if(t<.86){
  const point=vec(.436,.849,-.79);
  point.y+=.063*sin(PI*clamp(t/.72));
  return point.lerp(cocked,smooth(t,.37,.86))
 }
 if(t<=release)return throwCurve.getPoint(clamp((t-.86)/.38));
 const fly=t-release,u=clamp(fly/run),phase=PI-offset+(TAU*2+offset)*u*(2-u);
 const drop=smooth(t,3.96,5.99),r=rim-.241*drop;
 const fall=.147-.47*fly-4.64*fly*fly;
 const bounce=fly<.134?max(0,fall):.023*abs(sin((fly-.134)*22))*Math.exp(-(fly-.134)*10);
 const hop=.035*abs(sin((t-4.61)*17))*smooth(t,4.61,4.8)*(1-smooth(t,4.93,land));
 const height=.267+bounce-.1*smooth(t,4,5.39)+hop;
 return vec(r*sin(phase),height,r*cos(phase))
}
export function spinAt(a,t){
 let current=a;
 if(a.redirect&&t/land<a.redirect.at)current={...a,target:a.originalTarget??a.target,redirect:null};
 return wheelMotion(current,a.start+min(t,land),t>=land).turn
}
const suede=mat(0xb21c32,.47,0,{side:T.DoubleSide}),seam=mat(0xeb6b49,.51),coat=mat(0x151321,.46);
const Y=vec(0,1,0);
// Two links of fixed length, reconstructed from the wrist and an outward
// elbow pole. Local Y along the arm keeps the cuff perpendicular to the sleeve.
function link(p,m,r,top=r){
 const g=cyl(p,m,0,0,0,r,1,top,20);
 return (a,b)=>{
  g.position.lerpVectors(a,b,.5);
  const axis=vec().subVectors(b,a);
  g.scale.y=axis.length();g.quaternion.setFromUnitVectors(Y,axis.normalize())
 }
}
function glove(scene,side){
 const root=group(scene),glove=group(root);glove.scale.x=side;
 const palm=ball(glove,suede,0,.071,-.147,.112,.07,.116);
 palm.rotation.x=.22;
 ball(glove,suede,0,.071,-.223,.082,.071,.092);
 // Four curled fingers, with the index finger rolling off the ivory ball last.
 const fingers=[];
 for(let j=0;j<4;j++){
  const x=-.073+j*.047,tip=group(glove,x,.093,-.122);
  const k=[1,.99,.85,.69][j];
  const a=group(tip),b=group(a,0,.008,.069*k);
  ball(a,suede,0,.004,.033*k,.028,.032,.057*k,16);
  ball(b,suede,0,0,.028*k,.026,.029,.049*k,16);
  fingers.push([tip,b]);
  if(j<3)rod(glove,seam,[x+.023,.136,-.178],[x+.023,.132,-.112],.002,6)
 }
 const thumb=group(glove,-.055,.048,-.12);
 ball(thumb,suede,-.023,-.036,.02,.045,.062,.047,16).rotation.z=-.5;
 const pad=group(thumb,-.017,-.062,.046);
 ball(pad,suede,.012,-.014,.027,.035,.038,.055,18).rotation.y=.42;
 return {root,pose(open){
  fingers.forEach(([a,b],j)=>{
   const spread=smooth(open,j===0?.16:0,j===0?1:.78);
   a.rotation.x=.12-.43*spread+.024*j;
   a.rotation.y=(j-1)*(.082+.213*spread);
   b.rotation.x=.33+.16*j-.44*spread
  });
  const loose=side<0?1:0;
  thumb.rotation.y=-.16-.54*open+.31*loose;thumb.rotation.x=.15+.25*open-.83*loose;
  pad.rotation.y=.2-.3*open+.36*loose
 }}
}
function arm(scene,side){
 const upper=link(scene,black,.128,.097),lower=link(scene,coat,.105,.081);
 const shoulder=ball(scene,black,0,0,0,.128,.13,.126),joint=ball(scene,black,0,0,0,.106);
 const cuff=group(scene),hand=glove(scene,side);
 cyl(cuff,ivory,0,-.063,0,.083,.068,.081,24);
 cyl(cuff,brass,0,-.098,0,.09,.015,.09,24);
 ring(cuff,gold,0,-.036,0,.083,.005,24);
 ball(cuff,gold,side*.078,-.064,.012,.016);
 const wrist=vec(),elbow=vec(),axis=vec(),pole=vec(),L=.438;
 return {hand,elbow,wrist,shoulder,L,pose(actor,target,rotation,open){
  const s=shoulder.position.copy(actor.body.localToWorld(vec(side*.266,.727-actor.neck,.097)));
  hand.root.position.copy(target);hand.root.rotation.copy(rotation);hand.pose(open);
  wrist.set(0,.069,-.237).applyQuaternion(hand.root.quaternion).add(target);
  axis.subVectors(wrist,s);
  const d=axis.length();axis.normalize();
  pole.set(side,-.68,-.14);pole.addScaledVector(axis,-axis.dot(pole)).normalize();
  elbow.copy(s).addScaledVector(axis,d*.5).addScaledVector(pole,sqrt(max(0,L*L-d*d*.25)));
  joint.position.copy(elbow);upper(s,elbow);lower(elbow,wrist.clone().lerp(elbow,.171));
  cuff.position.copy(wrist);cuff.quaternion.setFromUnitVectors(Y,vec().subVectors(wrist,elbow).normalize())
 }}
}
function dealer(scene){
 const a=setActor(scene,makeActor('garu',true),0,-.385,-1.725,0,1.17);
 const throwing=arm(scene,1),resting=arm(scene,-1);
 // Continue along the tangent, then circle the wrist back over the rail.
 const followCurve=new T.CubicBezierCurve3(launch.clone(),launch.clone().addScaledVector(speed,.068),vec(-.071,.459,-.792),vec(-.026,.514,-.789));
 return {a,throwing,resting,pose(t,orb,net){
  const swing=smooth(t,.42,1.27),returning=smooth(t,1.49,2.18);
  const tense=smooth(t,3.36,6.19),pay=smooth(t,land,land+.57);
  const nod=sin((t-land)*9)*pay*(1-smooth(t,land+.48,land+1.44));
  const tracking=1-smooth(t,land+.08,land+.8);
  a.body.rotation.z=-.049*sin(t*3.7)*(1-returning)+.023*pay;
  a.body.rotation.x=.048*swing-.05*returning+.027*tense-.018*pay;
  a.head.rotation.x=(.078+.17*swing+.026*tense)*tracking+.064*pay+.074*nod;
  a.head.rotation.y=.21*orb.x*tracking+.151*(1-returning)-.076*pay;
  a.head.rotation.z=.085*(1-swing)+.04*sin(t*2.8)+pay*(net>0?-.12:.09);
  const rotation=new T.Euler(.091*(1-returning),-.08-.31*swing+.39*returning,.22*(1-swing)-.29*min(swing,1-returning));
  const open=smooth(t,release-.067,release+.122);
  const p=t<=release?orb.clone():followCurve.getPoint(clamp((t-release)/.204));
  p.lerp(vec(.664,.373+.018*sin(t*3),-.981),returning);
  throwing.pose(a,p,rotation,open*(1-.76*returning));
  resting.pose(a,vec(-.663,.369+.014*cos(t*3.4),-.963),new T.Euler(.43,.49,-.62),.12)
 }}
}

function puff(scene,source){
 // Reuse the frozen meshes loaded by the room. Never re-fetch a model on spin.
 if(!source)return null;
 const a={root:group(scene),id:'kumo',neck:0};
 a.body=group(a.root);a.head=source.head.clone(true);
 a.body.add(a.head);a.head.rotation.set(0,0,0);
 a.orbits=a.head.children.map(o=>o.position.clone());
 return a
}
const seats={
 nu:[-1.49,-.54,-.881,.86,.808],
 kumo:[-1.338,.535,-2.208,.418,.629],
 arrow:[1.535,-.012,-2.412,-.427,.925],
 ondas:[1.593,-.597,-.904,-.806,.82]
};
export function reaction(d,t){
 const result=t>=land&&d.state.result;
 const net=result?result.net:0;
 return {net,paid:!!result,rival:!!result&&toColor(d.rl.target)===(d.rl.rival||'black'),straight:!!result&&d.rl.bets.some(b=>String(b.k)===String(d.rl.target))}
}
export function company(scene,cloud){
 const host=dealer(scene),guests={};
 for(const [id,p] of Object.entries(seats)){
  const actor=id==='kumo'?puff(scene,cloud):makeActor(id,true);
  if(!actor)continue;
  guests[id]=setActor(scene,actor,...p);
 }
 const scenes=guests.ondas&&guests.arrow?brawls(scene,guests):null;
 function perform(t,point,d,speaker){
  const {net,paid,rival,straight}=reaction(d,t),u=paid?max(0,t-land):0;
  const focus=smooth(t,.1,1.26)*(1-smooth(u,.06,.64));
  const lean=(.2+.8*smooth(t,2.79,land))*(1-smooth(u,.05,.51));
  const take=smooth(u,.08,.46),jump=(a,b)=>sin(PI*clamp((u-a)/(b-a)));
  const outcome=Math.sign(net),praise=max(0,outcome)*take;
  const follow=point.clone().multiplyScalar(.61);
  host.pose(t,point,net);
  let i=0;
  for(const [id,a] of Object.entries(guests)){
   const [x,y,z,yaw,size]=seats[id],r=a.root,b=a.body,h=a.head;
   const talk=speaker===id?.045*sin(t*23):0;
   const s=t*2.71+1.49*i++,breath=sin(s);
   r.position.set(x,y,z);r.rotation.set(0,yaw,0);r.scale.setScalar(size);for(const f of a.feet||[])f.rotation.set(0,0,0);
   const direction=Math.atan2(follow.x-x,follow.z-z);
   const turn=(direction-yaw)*focus;
   b.rotation.set(.04+.114*lean+talk+.012*breath,.16*turn,.013*breath);
   h.rotation.set(.089+.169*focus+.064*lean+talk,.61*turn+.046*breath,.017*cos(s));
   if(id==='ondas'){
    // This player backs his own colour, even if we both win.
    const pump=rival?jump(.36,1.32)+.61*jump(1.32,2.08):0;
    const groan=rival?0:take;
    r.position.y+=.185*pump-.045*groan;
    b.rotation.z+=.064*lean-.124*pump+.106*groan;
    h.rotation.x+=.361*groan-.15*pump;
    h.rotation.y+=.14*groan*sin(u*9)-.23*take;
    h.rotation.z-=.129*groan;
    a.bones.fist.rotation.x=-.18-.15*lean-.65*pump;
    a.bones.fist.rotation.z=-.22*pump
   }else if(id==='nu'){
    const cheer=praise*(.92+.29*sin(u*14)),flop=take*max(0,-outcome);
    r.position.y+=praise*(.131*jump(.48,1.11)+.069*jump(1.11,1.64))-.037*flop;
    b.rotation.z+=-.083*lean+.126*flop-.044*cheer;
    h.rotation.z+=.105*cos(s)-.19*flop+.069*cheer;
    h.rotation.x+=.2*flop+.08*sin(12*u)*praise;
    for(const sign of [-1,1]){
     const arm=sign===1?a.bones.left:a.bones.right;
     arm.rotation.order='YXZ';arm.rotation.y=-sign*(.93+.31*lean-.35*cheer);
     arm.rotation.z=sign*(.014+.54*lean+.91*cheer-.34*flop+.047*sin(t*4+sign))
    }
   }else if(id==='arrow'){
    // The V43 head is continuous with the torso; pivot the entire silhouette.
    r.rotation.y+=.56*turn;
    b.rotation.x+=.11*focus+.099*max(-outcome,0)*take+.063*sin(u*14)*praise;
    b.rotation.z+=.085*lean-.083*max(-outcome,0)*take+.093*praise*cos(u*11);
    r.position.y+=praise*(.189*jump(.4,1.05)+.147*jump(1.05,1.73));
    a.bones.hand.rotation.x=-.11*lean-.33*praise;
    a.bones.hand.rotation.z=(.37+.49*sin(u*12))*praise
   }else{
    const float=sin(s*1.33);
    r.position.y+=.089*float-.105*lean+take*outcome*.119+.092*jump(.48,1.42);
    r.rotation.z=.086*float+.17*take*outcome+sin(u*11)*praise*.087;
    h.rotation.y+=.024*sin(s*2.1);
    b.rotation.x-=.077;
    for(let j=4;j<a.orbits.length;j++){
     const node=a.head.children[j];
     node.position.copy(a.orbits[j]);
     if(j<=7)node.position.y=.055*sin(t*4.7+j*1.43)-take*max(-outcome,0)*.118;
     if(j>=10)node.position.y=.08*jump(.49,1.23)*(straight?1.72:1)
    }
   }
  }
  scenes?.perform(d,paid?t-land:-1)
 }
 return {host,guests,perform,waiter:scenes?.waiter}
}
