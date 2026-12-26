// The two regulars who play beside you. Whatever they do is theatre: they read
// the finished cards and never touch the game.
import {T,PI,TAU,vec,group,mat,light,box,ball,cyl,ring,rod,polygon,brass,gold,ivory} from './sculpt.mjs';
import {clamp} from './rules.mjs';
const {sin,cos,abs,max,min,sqrt,exp}=Math;
const smooth=(t,a=0,b=1)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)},bump=(u,a,b)=>sin(PI*clamp((u-a)/(b-a)));
const Y=vec(0,1,0),flat=c=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide,toneMapped:false});
export const seats={ondas:[-2.12,-.98,-1.85,.62,1.22],arrow:[2.12,-.86,-1.85,-.62,1.26]};
// How long each act runs, in seconds.
const acts={
 ondas:{peek:1.5,drum:2.6,watch:2,point:1.7,laugh:2.2,wow:1.7,groan:1.5,bust:2.4,yes:1.8,win:3.4,boast:3.4,rage:3.8,slump:3.6,push:2.4},
 arrow:{peek:1.6,cards:2.6,nod:1.4,think:2.6,shock:2,wow:1.7,groan:1.5,bust:2.6,yes:1.8,win:3.4,dance:3.6,faint:3.8,slump:3.6,sorry:3.2,push:2.4}
};
function limb(p,m,r,top=r){
 const g=cyl(p,m,0,0,0,r,1,top,18),v=vec();
 return (a,b)=>{g.position.lerpVectors(a,b,.5);v.subVectors(b,a);g.scale.y=max(.001,v.length());g.quaternion.setFromUnitVectors(Y,v.normalize())}
}
export function marks(p){
 // Signs that pop up over a head, as in a comic.
 const root=group(p),gild=flat(0xffc52e),ink=flat(0x5a1508),blue=flat(0x7fd0ff),pink=flat(0xff5a76),set={};
 const bang=set.bang=group(root);for(const [m,g,z] of [[ink,.035,0],[gild,0,.03]]){polygon(bang,m,[[-.075-g,.5+g,z],[.075+g,.5+g,z],[.035+g,.13-g,z],[-.035-g,.13-g,z]]);const d=ball(bang,m,0,.02,z,.055+g,.055+g,.01,16);d.position.z=z}
 const sweat=set.sweat=group(root);for(const [x,y,s] of [[0,0,1],[.17,.14,.7]]){const d=group(sweat,x,y,0);d.scale.setScalar(s);ball(d,blue,0,0,0,.075,.075,.04,14);polygon(d,blue,[[-.068,.03,0],[.068,.03,0],[0,.2,0]])}
 const note=set.note=group(root);ball(note,pink,-.09,0,0,.085,.065,.03,16).rotation.z=.4;box(note,pink,-.02,.2,0,.03,.4,.02);polygon(note,pink,[[-.035,.4,0],[.15,.27,0],[.15,.19,0],[-.035,.3,0]]);
 const star=(q,r)=>{const v=[[0,0,0]];for(let i=0;i<=10;i++){const a=i*PI/5,d=(i%2?.45:1)*r;v.push([sin(a)*d,cos(a)*d,0])}return polygon(q,gild,v)};
 const dizzy=set.dizzy=group(root);for(let i=0;i<5;i++)star(group(dizzy),.095);
 const burst=set.burst=group(root);for(let i=0;i<9;i++){const g=group(burst);i%3===1?ball(g,pink,0,0,0,.035,.035,.035,10):star(g,.07)}
 return {root,set,show(name,u,k,cam){
  root.visible=k>.01;if(!root.visible)return;for(const [n,o] of Object.entries(set))o.visible=n===name;
  const o=set[name];o.position.set(0,0,0);o.rotation.set(0,0,0);o.scale.setScalar(k);
  if(name==='dizzy')o.children.forEach((s,i)=>{const a=u*4.6+i*TAU/5;s.position.set(cos(a)*.5,-.12+.05*sin(u*7+i),sin(a)*.25);s.rotation.z=u*3+i});
  else if(name==='burst')o.children.forEach((s,i)=>{const a=-.9+i*1.8/8,q=(u*1.1+i*.37)%1;s.position.set(sin(a)*(.35+.75*q),-.35+cos(a)*(.3+.75*q)-.5*q*q,0);s.rotation.z=u*4+i;s.scale.setScalar(1.25*sin(PI*q))});
  else if(name==='note'){o.position.set(.12*sin(u*4),.1*abs(sin(u*5)),0);o.rotation.z=.3*sin(u*4)}
  else if(name==='sweat')o.position.y=-.1*((u*1.3)%1);
  else o.rotation.z=.12*sin(u*26)*exp(-u*3)
 }}
}
// A pair of jointed arms for a figure whose own are moulded. Give each fist a
// place in the figure's space; it stops where the elbow locks.
export function sleeved(p,actor,{shoulder:[sx,sy,sz],cloth,fur,size=1,length:L=.3}){
 return [-1,1].map(side=>{
  const g=group(p),k=size,upper=limb(g,cloth,.12*k,.108*k),lower=limb(g,cloth,.108*k,.092*k),cap=ball(g,cloth,0,0,0,.124*k),joint=ball(g,cloth,0,0,0,.104*k),cuff=cyl(g,ivory,0,0,0,.092*k,.048*k,.092*k,20),fist=group(g);fist.scale.setScalar(k);
  ball(fist,fur,0,0,0,.12,.11,.12);for(let i=0;i<4;i++)ball(fist,fur,(i-1.5)*.052,.023,.086,.035,.052,.052,12);ball(fist,fur,-side*.094,-.01,.036,.042,.046,.062,12);
  const a=vec(),e=vec(),n=vec(),pole=vec(),put=(x,y,z)=>{
   const to=actor.body.localToWorld(vec(x,y-actor.neck,z));a.copy(actor.body.localToWorld(vec(side*sx,sy-actor.neck,sz)));cap.position.copy(a);
   n.subVectors(to,a);const d=min(n.length(),2*L*.995);n.normalize();to.copy(a).addScaledVector(n,d);fist.position.copy(to);pole.set(side*.6,-1,0);pole.addScaledVector(n,-pole.dot(n)).normalize();
   e.copy(a).addScaledVector(n,d/2).addScaledVector(pole,sqrt(max(0,L*L-d*d/4)));
   joint.position.copy(e);upper(a,e);const w=vec().copy(to).addScaledVector(vec().subVectors(to,e).normalize(),-.096*k);lower(e,w);
   cuff.position.copy(w);cuff.quaternion.setFromUnitVectors(Y,vec().subVectors(w,e).normalize());fist.lookAt(vec().copy(to).multiplyScalar(2).sub(e))
  };
  put.fist=fist;return put
 })
}
export function seatmates(scene,cast,vip){
 const {ondas,arrow}=cast,seat=vip?mat(0x1c2d6b,.7):mat(0x7c0d28,.7),dark=mat(0x2a120e,.6),mates={};
 for(const [id,[x,y,z,ry,k]] of Object.entries(seats)){
  const a=cast[id];scene.add(a.root);a.root.scale.setScalar(k);a.home=[x,y,z,ry];
  // The stool each of them sits on.
  cyl(scene,brass,x,-1.68,z,.07,1.05,.07,18);cyl(scene,brass,x,-2.17,z,.5,.06,.44,36);cyl(scene,seat,x,y-.09,z,.6,.18,.58,40);ring(scene,gold,x,y-.16,z,.6,.02,48);
  mates[id]={a,act:'',at:0,idle:4+(id==='arrow'?2.5:0),turn:0,mark:marks(scene),v:{}}
 }
 // Ondas's sleeves are moulded in one pose; these take over when he gestures.
 const reach=group(scene),arms=sleeved(reach,ondas,{shoulder:[.42,.83,.12],cloth:mat(0x3d4d78,.6),fur:mat(0xb87240,.6),size:1.25,length:.36});
 const cross=group(ondas.head);
 for(const s of [-1,1]){const b=box(cross,dark,s*.25,.5,.6,.25,.065,.05,.02);b.rotation.set(-.12,s*.2,s*.42)}
 const vein=group(cross,.42,.78,.46);vein.rotation.set(-.25,.5,0);for(let i=0;i<4;i++){const g=group(vein);g.rotation.z=i*PI/2+PI/4;for(const s of [-1,1])box(g,light(0xe3122f),s*.035,.075,0,.026,.08,.03,.01).rotation.z=s*-.25}
 const steam=group(scene),puffs=Array.from({length:12},()=>ball(steam,new T.MeshStandardMaterial({color:0xffffff,roughness:.9,transparent:true}),0,0,0,.12,.12,.12,14));
 scene.traverse(o=>{if(o.parent===reach||o.parent===steam)o.raycast=()=>{}});
 const sleeves=on=>{reach.visible=on;for(const k of ['fist','right','left'])if(ondas.bones[k])ondas.bones[k].visible=!on};
 function play(id,name,t,force=false){
  const m=mates[id],run=acts[id][name];if(!run||!force&&m.act&&t-m.at<min(.9,acts[id][m.act]*.5))return false;
  m.act=name;m.at=t;m.idle=t+run+3+4*abs(sin(t*3.7+(id==='arrow'?1:0)));m.slammed=0;return true
 }
 // Pose for one moment. tense: 0..1 while the dealer's cards turn over.
 function pose(t,dt,{tense=0,talk='',drunk=false,playing=false,still=false,slam}={}){
  sleeves(false);cross.visible=steam.visible=false;
  for(const [id,m] of Object.entries(mates)){
   const {a}=m,[x,y,z,ry]=a.home,s=id==='ondas'?1:-1,r=a.root,b=a.body,h=a.head;
   if(m.act&&t-m.at>=acts[id][m.act])m.act='';
   if(!m.act&&!still&&t>m.idle&&!tense)play(id,id==='ondas'?(playing?['drum','watch','point']:['drum','watch'])[Math.floor(t)%(playing?3:2)]:(playing?['cards','think','nod']:['think','nod'])[Math.floor(t)%(playing?3:2)],t,true);
   const n=m.act,u=t-m.at,len=acts[id][n]||1,k=n?smooth(u,0,.22)*(1-smooth(u,len-.4,len)):0;
   // v: yaw towards you, lean over the table, bend, roll, hop, head pitch and yaw, squash.
   const v={yaw:0,lean:.02*sin(t*1.9+s),roll:.018*sin(t*1.4+s)+(drunk&&id==='ondas'?.09*sin(t*2.4):0),hop:0,back:0,hx:.05,hy:.1*sin(t*.8+s),hz:0,sq:.008*sin(t*2.2+s)};let mark='',hands=null,anger=0;
   if(tense){v.lean+=.17*tense;v.hx+=.1*tense;v.roll+=.012*sin(t*31+s)*tense;v.yaw-=.15*s*tense;mark='sweat'}
   if(talk===id)v.lean+=.05*sin(t*22);
   const T1=sin(u*9),beat=abs(sin(u*6.5));
   switch(n){
    case 'peek':v.lean+=.24*k;v.hx+=.22*k;v.hy+=.25*s*k*sin(u*3.4);break;
    case 'drum':{const d=abs(sin(u*11));hands=[[-.4,.72+.07*d,.6],[.4,.72+.07*(1-d),.6]];v.lean+=.1*k;v.hy-=.35*s*k;v.hz+=.08*k*sin(u*5.5);break}
    case 'watch':v.yaw-=.75*s*k;v.hx+=.12*k;v.lean+=.1*k;break;
    case 'point':v.yaw-=.35*s*k;v.lean+=.12*k;hands=[[-.38,.8,.5],[.12+.02*T1,.98+.05*T1,.78]];mark='bang';break;
    case 'laugh':v.back-=.16*k;v.hop+=.07*k*abs(sin(u*12));v.yaw-=.5*s*k;v.roll+=.05*k*sin(u*12);hands=[[-.2,.62+.04*T1,.6],[.2,.62-.04*T1,.6]];mark='note';break;
    case 'wow':v.hop+=.42*bump(u,.02,.5)+.12*bump(u,.5,.8);v.back-=.12*k;v.sq+=.13*bump(u,0,.42);hands=[[-.62,1.35,.25],[.62,1.35,.25]];mark='bang';break;
    case 'groan':v.back-=.1*k;v.hz+=.2*s*k;v.hx-=.08*k;v.hy+=.2*k*sin(u*7);mark='sweat';break;
    case 'bust':if(id==='ondas'){v.back-=.28*smooth(u,0,.2)*(1-smooth(u,.2,.4));v.lean+=.3*smooth(u,.25,.4)*(1-smooth(u,1.8,2.4));const f=smooth(u,.25,.4);hands=[[-.4,1.5-.85*f,.35+.3*f],[.4,1.5-.85*f,.35+.3*f]];anger=k;if(u>.4&&!m.slammed){m.slammed=1;slam?.(id,1)}}
     else{v.hop+=.3*bump(u,0,.4);v.roll+=(u<1.5?.17*sin(u*17):0)*k;v.back-=.2*k;v.sq-=.1*k*bump(u,.4,1);mark=u<.5?'bang':'dizzy'}break;
    case 'yes':v.hop+=.25*bump(u,.05,.45);v.lean-=.1*k;hands=[[-.4,.8,.5],[.5,.75+.75*smooth(u,.05,.25)-.16*abs(sin(u*8))*k,.42]];mark='burst';break;
    case 'win':v.hop+=.36*k*beat;v.yaw-=.45*s*k;v.roll+=.11*k*T1;v.sq+=.08*k*(beat-.4);v.hx-=.16*k;hands=[[-.6,1.38+.12*T1,.22],[.6,1.38-.12*T1,.22]];mark='burst';break;
    case 'boast':v.yaw-=.55*s*k;v.back-=.17*k;v.hx-=.1*k;v.hop+=.05*k*beat;hands=[[-.5,.62,.3],[.12,.85+.1*abs(sin(u*7)),.62]];mark='note';break;
    case 'rage':{const f=(u*1.55)%1,down=smooth(f,.42,.56)*(1-smooth(f,.8,1));anger=k;v.lean+=(.1+.2*down)*k;v.roll+=.03*sin(u*41)*k;v.hop+=.06*(1-down)*k;v.hx+=.08*k;
     const side=Math.floor(u*1.55)%2;hands=[0,1].map(i=>[(i?1:-1)*.42,i===side?1.45-.8*down:.75,i===side?.35+.3*down:.55]);const hit=Math.floor(u*1.55-.5)+1;if(hit>m.slammed&&u<len-.5){m.slammed=hit;slam?.(id,.6)}break}
    case 'slump':v.lean+=.5*k;v.hx+=.34*k;v.sq-=.06*k;v.roll+=.05*k*sin(u*2.4);hands=[[-.36,1.12,.62],[.36,1.12,.62]];mark='sweat';break;
    case 'push':v.hz+=.24*s*k*sin(u*3);v.hop+=.05*k*beat;hands=[[-.72,.88,.42],[.72,.88,.42]];break;
    case 'cards':v.yaw+=.62*k;v.lean+=.27*k;v.roll-=.12*k;v.hx+=.12*k;break;
    case 'nod':v.lean+=.13*k*abs(sin(u*6));v.yaw+=.4*k;break;
    case 'think':v.roll+=.15*k*sin(u*1.7);v.back-=.05*k;mark=u>.3?'sweat':'';break;
    case 'shock':v.hop+=.34*bump(u,0,.4);v.back-=.26*k;v.yaw+=.45*k;v.roll+=.05*k*sin(u*34);v.sq+=.12*bump(u,0,.35)-.05*k;mark='bang';break;
    case 'dance':v.yaw+=.4*k+smooth(u,.5,1.5)*TAU*(u<1.55?1:0);v.hop+=.24*k*beat;v.roll+=.24*k*sin(u*6.5);v.sq+=.07*k*cos(u*13);mark='note';break;
    case 'faint':{const f=smooth(u,.35,.75)*(1-smooth(u,2.9,3.5));v.hop+=.22*bump(u,0,.35);v.back-=.62*f;v.roll-=.22*f+.03*sin(u*9)*f;mark=u<.5?'bang':'dizzy';break}
    case 'sorry':v.yaw+=.6*k;v.lean+=.32*k*abs(sin(u*2.6));v.hx+=.1*k;mark='sweat';break
   }
   const soft=1-exp(-dt*16);for(const [q,w] of Object.entries(v)){const o=m.v[q]??w;m.v[q]=still||abs(w-o)>3?w:o+(w-o)*soft}const o=m.v;
   r.position.set(x,y+max(0,o.hop),z);r.rotation.set(0,ry+o.yaw,0);
   // He tips from the stool, so the feet stay under him.
   const pitch=o.lean+o.back;r.rotateX(pitch*.45);b.rotation.set(pitch*.55,0,o.roll);h.rotation.set(id==='ondas'?o.hx-.35*pitch:0,id==='ondas'?o.hy:0,id==='ondas'?o.hz:0);
   if(id==='arrow'){r.rotation.y+=.6*o.hy;b.rotation.x+=o.hx*.5;b.rotation.z+=o.hz;const w=n==='win'||n==='yes'||n==='dance'||n==='wow';if(a.bones.hand)a.bones.hand.rotation.set(w?-.9*k:0,0,(w?.5*sin(u*13):.05*sin(t*2))*(w?k:1))}
   b.scale.set(1-o.sq*.5,1+o.sq,1-o.sq*.5);
   for(const [i,f] of (a.feet||[]).entries())f.rotation.x=(n==='win'||n==='dance'?.5*sin(u*13+i*PI):.12*sin(t*2+i*PI))*(n?k:1);
   r.updateMatrixWorld(true);
   if(id==='ondas'){
    if(hands&&k>.05){sleeves(true);arms.forEach((f,i)=>{const s=i?1:-1,[X,Yy,Z]=hands[i],q=k;f(s*.38+(X-s*.38)*q,.8+(Yy-.8)*q,.5+(Z-.5)*q)})}
    if(anger>.05){cross.visible=true;vein.scale.setScalar(1.25+.25*sin(u*15));cross.scale.setScalar(1);steam.visible=true;puffs.forEach((p,i)=>{const s=i%2?1:-1,q=(u*1.3+i*.17)%1;const w=h.localToWorld(vec(s*(.5+.5*q),.72+.45*q,0));p.position.copy(w);p.scale.setScalar(.05+.15*q);p.material.opacity=.85*(1-q)*anger})}
   }
   const top=(id==='ondas'?2.02:1.86);m.mark.root.position.copy(r.localToWorld(vec(0,top,.2)));m.mark.root.scale.setScalar(1.15);
   m.mark.show(mark,u,mark?(n?k:tense)*(mark==='bang'?smooth(u,0,.1)*1.25:1):0)
  }
 }
 pose(0,1,{still:true});
 return {play,pose,busy:id=>!!mates[id].act}
}
