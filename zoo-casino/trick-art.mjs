// Original cut-in artwork. Coordinates are local to each moving prop.
// The fingers behind the prop and the thumb in front share a grip pivot.
import {rank,suit,clamp} from './rules.mjs';
const {sin,cos,PI,abs,min,max}=Math, TAU=PI*2;
const ink='#291425',pearl='#fff5ce',mint='#91ffdd',hot='#ff4d45';
export const ease=t=>(t=clamp(t),t*t*(3-2*t));
export function at(c,x,y,a,s,draw){
 c.save();c.translate(x,y);if(a)c.rotate(a);if(s!==1)c.scale(s,s);draw();c.restore()
}
export function grad(c,x,y,X,Y,...col){
 const g=c.createLinearGradient(x,y,X,Y);col.forEach((v,i)=>g.addColorStop(i/(col.length-1),v));return g
}
const gilt=(c,r)=>grad(c,-r,-r,r*.65,r,'#ffecae','#ef9c2b','#fff9c2','#ecab35','#aa4c18','#ffda6b');
function fill(c,color,line,w=1.5){
 if(color){c.fillStyle=color;c.fill()}
 if(line){c.lineWidth=w;c.strokeStyle=line;c.stroke()}
}
export function path(c,d,color,line,w){
 const p=new Path2D(d);
 if(color){c.fillStyle=color;c.fill(p)}
 if(line){c.strokeStyle=line;c.lineWidth=w??1.5;c.stroke(p)}
}
export function disc(c,x,y,r,color,line,w,ry=r){
 c.beginPath();c.ellipse(x,y,r,ry,0,0,TAU);fill(c,color,line,w)
}
function rect(c,x,y,w,h,r,col,edge,width){
 c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);fill(c,col,edge,width)
}
export function arc(c,x,y,r,a,b,line,w){
 c.beginPath();c.arc(x,y,r,a,b);fill(c,null,line,w)
}
export function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r)
}
export function gleam(c,x,y,r,col=pearl){
 if(r<=0)return;
 at(c,x,y,0,r,()=>path(c,'M0 -1 Q.08 -.09 .8 0 Q.08 .09 0 1 Q-.08 .09 -.8 0 Q-.08 -.09 0 -1',col))
}
function star(c,x,y,r,col,line){
 c.beginPath();
 for(let i=0;i<10;i++){const a=PI*i/5,R=i%2?r*.48:r;c.lineTo(x+R*sin(a),y-R*cos(a))}
 c.closePath();fill(c,col,line,1.3)
}
export function type(c,text,x,y,size,col,width,font='sans-serif'){
 c.font='900 '+size+'px '+font;c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(text,x,y,width)
}
const glove=(c,l=-20)=>grad(c,l,-24,l+14,22,'#fffae5','#fffffb','#e5e4f0','#928cb7');
function palm(c,open){
 // White evening glove, navy sleeve, cuff stud and flexing index finger.
 path(c,'M-131 74 L-53 -5 L-31 26 L-89 103Z',grad(c,-70,13,-52,49,'#766987','#302441','#100e20'),ink,2);
 path(c,'M-66 8 L-45 -9 L-21 23 L-44 42Z',glove(c,-51),ink,1.7);
 path(c,'M-59 3 L-38 36',null,'#bd8e52',2.2);
 disc(c,-47,28,4.7,gilt(c,14),ink,1);disc(c,-47,28,2.1,'#1a6a66');
 path(c,'M-49 -1 Q-35 -22 -22 -22 C-10 -26 7 -21 10 -10 L6 12 Q0 22 -15 24 Q-27 27 -36 20 Z',glove(c),ink,1.7);
 at(c,-23,-15,-.4*open,1,()=>{
  path(c,'M-10 -3 Q-5 -10 10 -11 L25 -10 Q36 -10 37 -3 Q38 3 30 4 L16 4 L7 10',glove(c,3),ink,1.6);
  path(c,'M19 -9 Q22 -7 21 -4',null,'#a4a0bc',1)
 });
 for(let j=0;j<3;j++){
  at(c,-3-j*7.3,4+j*5.7,.48+.16*j+.25*open,1-.065*j,()=>{
   path(c,'M-7 -7 Q-4 -14 5 -11 Q12 -7 10 3 Q9 13 2 12 Q-6 12 -7 4Z',glove(c,-7),'#665473',1.3);
   path(c,'M-5 4 Q-3 1 1 2',null,'#afa4c2',1)
  })
 }
 path(c,'M-38 -2 Q-33 1 -31 7 M-35 -6 Q-32 -5 -29 0',null,'#9488ae',1.45)
}
function thumb(c,open){
 at(c,-27,6,.49*open,1,()=>{
  path(c,'M-9 0 Q-6 -8 2 -10 L19 -17 Q25 -21 33 -19 Q40 -15 37 -8 Q35 -3 28 -2 L19 4 Q12 13 -3 12',grad(c,14,-15,22,10,'#ffffff','#f5f2fa','#a099bb'),ink,1.75);
  path(c,'M17 -14 Q21 -13 22 -8 M-2 4 Q6 3 11 0',null,'#aa9cb8',1.1)
 })
}
function held(c,x,y,a,draw,open=0,dx=-16,dy=15,tilt=-.32){
 at(c,x,y,a,1,()=>{
  at(c,dx,dy,tilt,1,()=>palm(c,open));draw();
  at(c,dx,dy,tilt,1,()=>thumb(c,open))
 })
}
function coin(c,style='gold',t=0){
 const rainbow=style==='prism',chip=style==='red'||style==='black',choc=style==='choc';
 const face=rainbow?grad(c,-24,-26,23,26,'#ff4e64','#ffb735','#fff079','#4ef5be','#2cb8fc','#a877f8','#ff7dc6'):chip?style==='red'?'#b0162e':'#231931':choc?'#6a2d22':gilt(c,28);
 disc(c,0,4,29,choc?'#3f1715':'#a05c26',ink,2);
 disc(c,0,0,29,face,choc?'#381118':'#ffdf84',1.75);
 if(choc){
  c.save();disc(c,0,0,26);c.clip();
  for(let y=-26;y<26;y+=14)for(let x=-26;x<26;x+=14)rect(c,x,y,12,12,2,grad(c,x,y,x+8,y+11,'#e39a65','#994526','#5d221b'),'#572019',.65);
  c.restore();return
 }
 for(let j=0;j<12;j++)arc(c,0,0,26,j*PI/6+.04,j*PI/6+.25,chip?'#ffedbd':'#fff2a2',4.8);
 disc(c,0,0,21,null,chip?'#ffde81':'#995218',1.6);
 disc(c,0,0,19,null,'#fff8c8',1);
 if(rainbow){star(c,0,0,17,'#fff9d9','#8a4166');gleam(c,14,-15,6+3*cos(t*20),'white')}
 else{
  path(c,'M0 -14 L11 0 L0 14 L-11 0Z',chip?pearl:'#91421d');
  path(c,'M0 -11 L0 0 L-8 0Z',chip?'#deb154':'#ffc158')
 }
}
function card(c,id,edge='#f8dda1'){
 rect(c,-22,-30,44,62,4,'#a5847c',ink,2);
 rect(c,-22,-32,44,62,4,'#fff9e6',edge,1.4);
 if(id==null){
  rect(c,-19,-29,38,56,2,'#8a1231');
  for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++)gleam(c,j*11,i*11,2.8,'#ffdf8b');
  return
 }
 const red=[1,2].includes(Math.floor(id%52/13)),color=red?'#ba1330':'#221329';
 type(c,rank(id),-12,-21,16,color,17,'Georgia,serif');
 type(c,suit(id),1,4,31,color,29,'serif');
 at(c,14,21,PI,1,()=>type(c,rank(id),0,0,10,color,12,'serif'))
}
function key(c){
 const g=gilt(c,26);
 path(c,'M-12 -6 L37 -6 L37 8 L30 8 L30 3 L24 3 L24 11 L17 11 L17 3 L-12 3Z',g,ink);
 rect(c,-12,-5,47,2,1,'#fff4a6');
 disc(c,-19,0,17,g,ink,1.7);disc(c,-19,0,12,'#4e1638','#fff0a8',1.6);
 star(c,-19,0,10,'#ffb74a');gleam(c,-23,-7,5,'white')
}
function pen(c){
 const g=grad(c,-7,0,7,0,'#075447','#97ff80','#f9ff9f','#38be67','#045553');
 rect(c,-7,-35,14,54,4,g,ink);
 rect(c,-8,-31,16,6,1,gilt(c,9),ink,1);
 rect(c,-7,-20,14,24,1,'#12303b');gleam(c,0,-8,5,'#a3ff6d');
 path(c,'M-6 18H6L4 28L-4 28Z',gilt(c,10),ink);
 path(c,'M-4 27 L4 27 L2 34 L-4 36Z','#c8ff4a','#3f7922',.9)
}
function magnet(c){
 path(c,'M-24 -22 V6 A24 24 0 0 0 24 6 V-22 H9 V6 A9 9 0 0 1 -9 6 V-22Z',grad(c,-24,0,24,0,'#7b092b','#ff3646','#e40f2b','#940e32'),ink,2);
 path(c,'M-20 -19 V5 Q-20 21 -6 24',null,'#ff998b',2);
 for(const x of [-24,9])rect(c,x,-24,15,13,1,grad(c,x,0,x+15,0,'#827fa0','#fffdeb','#a6bbc8'),ink,1.3)
}
function orb(c,x,y,r=8){
 const g=c.createRadialGradient(x-r*.4,y-r*.4,0,x,y,r);g.addColorStop(0,'white');g.addColorStop(.6,'#fff7d3');g.addColorStop(1,'#d9ad7f');disc(c,x,y,r,g,ink,1.1)
}
function remote(c,press=0,bad=false){
 const lit=bad?hot:mint;
 rect(c,-19,-32,38,68,8,'#1d152a',ink,2);
 rect(c,-19,-34,38,64,8,grad(c,-22,-25,22,28,'#594c76','#322545','#131328'),gilt(c,26),2);
 rect(c,-13,-27,26,18,4,'#10152d','#88709e',1);
 path(c,'M4 -25 L-6 -17 L0 -17 L-3 -11 L7 -19 L1 -19 Z',lit);
 disc(c,0,9,12,'#7b192b','#ffdb84',1.3);disc(c,0,4+4*press,11,grad(c,0,-7,0,18,'#ff8684','#fb1d3d','#9b0b26'),'#ffc2aa',1);
 glow(c,0,-17,22,lit+'66')
}
function screw(c){
 const g=gilt(c,19);
 path(c,'M-9 -12 L9 -12 L8 25 L0 36 L-8 25Z',g,ink,1.75);
 for(let y=-9;y<25;y+=6)rect(c,-10,y,20,3.8,2,g,'#96561d',1);
 rect(c,-20,-24,40,15,5,g,ink);
 disc(c,0,-24,20,g,ink,1.2,9);path(c,'M-10 -27L10 -21',null,'#733c26',4)
}
function drink(c,t){
 const water=grad(c,-30,-10,23,16,'#ff9cbc','#ff2763','#ca1246');
 path(c,'M0 4 V29 M-15 31 Q0 26 15 31Z',null,'#e1ffff',3.5);
 path(c,'M-29 -21 H29 L0 9Z','#97dafa66','#ecffff',2.5);
 path(c,'M-23 -15 Q-10 -19 0 -15 T23 -15 L0 7Z',water);
 disc(c,19,-20,11,'#ffbb31','#fff29a',2);for(let j=0;j<6;j++){c.beginPath();c.moveTo(19,-20);c.lineTo(19+10*cos(j*PI/3),-20+10*sin(j*PI/3));fill(c,null,'#fff9c1',1)}
 path(c,'M-11 -14 Q-16 -29 -27 -33',null,'#92e39b',2);disc(c,-11,-14,6,'#d81642','#7f1228',.9);
 disc(c,-13,-16,1.7,'#fff');path(c,'M-19 -18L-5 -3',null,'#fff6fd',1.8);
 for(let j=0;j<4;j++)disc(c,7*sin(j*7),-9-((j*9+t*22)%29),1+j*.31,'#ffe1db')
}
function smoke(c){
 path(c,'M4 -19 Q18 -36 23 -27 T34 -32',null,'#ffda92',3);gleam(c,33,-32,9,'#fe7961');
 rect(c,-3,-30,16,13,3,gilt(c,13),ink);
 const g=c.createRadialGradient(-10,-10,1,0,2,28);g.addColorStop(0,'#cedaff');g.addColorStop(.41,'#9267df');g.addColorStop(1,'#3b1c68');
 disc(c,0,3,27,g,ink,2);disc(c,0,2,24,null,'#d3acff',1);
 path(c,'M-26 0 Q0 9 26 0 L26 8 Q0 17 -26 8Z',gilt(c,21));
 star(c,0,4,12,pearl,'#b78127')
}

function mirror(c,face,actor){
 disc(c,0,4,31,'#83532a',ink,2);
 disc(c,0,0,31,gilt(c,26),ink,2);
 disc(c,0,0,26,grad(c,-15,-25,23,23,'#6d8ea5','#e0fcfc','#77bbd9','#384574'),'#955635',1.7);
 c.save();disc(c,0,0,25);c.clip();
 if(actor)c.drawImage(actor,-46,-47,92,92);
 else if(face!=null)at(c,0,0,.08,.75,()=>card(c,face));
 path(c,'M-28 4 L6 -28 L16 -28 L-28 14 Z M-28 18 L19 -28 L22 -28 L-28 21Z','#ffffff99');
 c.restore();arc(c,0,0,28,3.26,5,pearl,2);gleam(c,21,-20,7,'white')
}
function bite(c){
 c.save();c.beginPath();c.rect(-40,-40,80,80);
 c.moveTo(2,-35);c.bezierCurveTo(-1,-20,8,-15,14,-16);c.bezierCurveTo(10,-6,24,1,29,-6);c.lineTo(38,-4);c.lineTo(38,-35);c.closePath();
 c.clip('evenodd');coin(c,'choc');c.restore()
}
function sparks(c,x,y,t,col,n=10,range=33){
 if(t<=0||t>=1)return;
 for(let j=0;j<n;j++){
  const a=j*2.39996,dist=(1-(1-t)**2)*range*(.59+.39*(j%5)/4);
  gleam(c,x+dist*cos(a),y+dist*sin(a)+11*t*t,(3+j%6)*sin(t*PI),j%2?col:pearl)
 }
}
function mist(c,t,foam=false){
 for(let j=0;j<22;j++){
  const age=clamp((t-(j%7)*.047)*1.38);
  if(!age)continue;
  const x=cos(j*5.5)*(foam?23:61)*age, y=-age*(28+(j*7)%45), r=(3+age*(foam?9:23))*(.64+.37*(j%4)/3);
  c.save();c.globalAlpha*=(foam?1:.71)*(1-age*.8);
  disc(c,x,y,r,foam?'#ffe4df':'#c2aaff',foam?'#fffde2':'#f3e4ff',1.2);arc(c,x,y,r*.72,3.6,4.9,'#fff9ff',1.6);
  c.restore()
 }
}
function lightning(c,x,y,a,s){
 at(c,x,y,a,s,()=>path(c,'M0 0 L4 -20 L9 -12 L18 -29 L14 -4 L9 -10Z','#fff2a4','#fb5935',1.4))
}
function slot(c,color){
 rect(c,-40,15,80,19,6,grad(c,0,14,0,33,'#ffd784','#703325','#eaa15e'),ink,1.8);
 rect(c,-35,19,70,8,4,'#140d26','#f5cb83',.9);
 glow(c,0,19,36,color+'75')
}
function beam(c,a,col){
 at(c,0,0,a,1,()=>path(c,'M-5 -76 H5 L28 6 H-29Z',grad(c,0,-72,0,5,col+'02',col+'8d')))
}
// The shapes in the inventory use the same drawings as the action sequence.
export function drawBadge(c,id){
 c.lineCap='round';c.lineJoin='round';
 switch(id){
  case 'thread':path(c,'M13 -24 Q42 -55 35 8 T10 27',null,'#fee8ad',3);coin(c);break;
  case 'prism':coin(c,'prism');break;
  case 'key':at(c,0,0,-.69,1,()=>key(c));break;
  case 'pen':at(c,0,0,.63,1,()=>pen(c));break;
  case 'mirror':mirror(c);break;
  case 'swap':at(c,-8,-2,-.23,.88,()=>card(c));at(c,9,1,.17,.89,()=>card(c,0));break;
  case 'magnet':at(c,0,2,.59,1,()=>magnet(c));break;
  case 'remote':at(c,0,0,-.2,1,()=>remote(c));break;
  case 'screw':at(c,0,0,.55,1,()=>screw(c));break;
  case 'fake':at(c,-11,-5,-.3,.8,()=>coin(c,'choc'));at(c,11,7,.2,.74,()=>coin(c));break;
  case 'drink':drink(c,0);break;
  case 'smoke':smoke(c);break
 }
}
export function drawAction(c,d,t,actor){
 c.lineCap='round';c.lineJoin='round';
 const {id,mode,card:face,old}=d, caught=mode==='caught',miss=mode==='miss';
 const accent=caught?hot:miss?'#ffb24f':mint;
 const q=ease((t-.08)/.45),impact=clamp((t-.42)/.54);
 const snap=sin(PI*impact),w=2.1*sin(t*6),drop=miss?ease((t-.34)/.42):0;
 const retreat=miss?ease((t-.28)/.44):0;
 if(miss){
  const bounce=sin(PI*clamp((t-.76)/.26));
  at(c,-49*retreat,13+9*retreat,-.32,1,()=>{palm(c,1);thumb(c,1)});
  at(c,2+12*drop,w*(1-drop)+21*drop*drop-10*bounce,-.34-4.95*drop-.41*bounce,.86,()=>drawBadge(c,id));
  sparks(c,0,22,impact,accent);return
 }
 const shake=caught?4.8*snap*sin(65*t):0;
 c.translate(shake,0);
 switch(id){
  case 'thread':{
   const tug=ease((t-.29)/.25),y=-11+39*ease(t/.32)-39*tug;
   const x=-8+16*tug;
   slot(c,accent);
   path(c,'M-85 -39 Q-47 '+(-53+47*tug)+' '+x+' '+(y-18),null,caught?'#ffefc5':'#ffed9e',1.8);
   held(c,x,y,-.36+.66*tug,()=>coin(c),.7*(1-tug));
   gleam(c,-33,-29,5+12*snap,caught?hot:pearl);
   if(caught)beam(c,-.56,'#fffabe');
   break
  }
  case 'prism':{
   const fall=ease((t-.12)/.4),y=-16+28*fall;
   for(let j=0;j<5;j++){
    const col=['#f33d80','#ffca54','#72ffd7','#50aaff','#b178ff'][j];
    rect(c,-17+7*j,-54,7,64,3,grad(c,0,-54,0,y,col+'00',col+'b0'))
   }
   held(c,-8,0,-.19,()=>{},fall,-23,17+4*w);
   at(c,0,y-14*snap,.06+.6*t,.94,()=>coin(c,'prism',t));
   slot(c,accent);
   if(caught){lightning(c,22,-6,.33,1);lightning(c,-18,-9,-1,1.1)}
   else sparks(c,0,10,impact,accent,14,49);
   break
  }
  case 'key':{
   disc(c,30,1,23,'#501d45',gilt(c,19),3);
   star(c,30,1,18,caught?'#fd332d':'#fff2a7');
   held(c,-39+35*q,w,-.4*(1-q)+.14*snap,()=>key(c),0,-23,12);
   glow(c,27,0,25+snap*14,accent+'b8');
   sparks(c,26,0,impact,accent);
   if(caught)lightning(c,29,-13,-.4,1);
   break
  }
  case 'pen':{
   const v=q*4,j=min(3,Math.floor(v)),p=v-j,pts=[[-17,26],[-17,-25],[17,-25],[17,26],[-17,26]];
   const x=pts[j][0]*(1-p)+pts[j+1][0]*p,y=pts[j][1]*(1-p)+pts[j+1][1]*p;
   at(c,9,0,.07,1,()=>{
    card(c,face);c.beginPath();for(let i=0;i<=j;i++)c.lineTo(...pts[i]);c.lineTo(x,y);
    c.shadowColor=caught?'#f50033':'#65ff00';c.shadowBlur=5;fill(c,null,caught?hot:'#6cff11',3);c.shadowBlur=0;
    if(caught)beam(c,.35,'#fffeda');
    held(c,x-26,y-10,-1.15,()=>at(c,0,0,0,.79,()=>pen(c)),0,-9,-1,.77);
    gleam(c,x,y,7+snap*5,'#bfff62')
   });
   break
  }
  case 'mirror':{
   held(c,0,w,.78*(1-q)-.09,()=>{
    c.save();c.scale(.43+.57*q,1);
    mirror(c,q>.59&&!caught?face:null,caught&&q>.59?actor:null);
    glow(c,18,-16,15,accent+'90');c.restore()
   },0,-18,20);
   gleam(c,28-56*q,-15+22*q,3+14*sin(q*PI),'#fff');
   break
  }
  case 'swap':{
   const f=ease((t-.1)/.39);
   at(c,12+13*f,-7+5*f,.3*f,.95,()=>card(c,old));
   held(c,-25+16*f,66*(1-f)+w,-.24+.13*f,()=>card(c,caught?old:face,caught?hot:mint));
   if(caught)type(c,'×2',25,-25,19,pearl,32);
   else sparks(c,-6,0,impact,accent,10,57);
   break
  }
  case 'magnet':{
   const v=ease((t-.17)/.41),k=d.black?'black':'red';
   at(c,13,15,.1,.85,()=>coin(c,k));
   held(c,-19+14*q,-4,1.01+.24*q,()=>at(c,0,0,0,.82,()=>magnet(c)),0,-7,21,-1.2);
   for(let i=0;i<2;i++)arc(c,5,-13,21+((t*42+10*i)%19),-.95,.03,accent,1.5);
   orb(c,62-39*v,-23+12*v-6*sin(v*PI),9);
   if(caught)lightning(c,20,-21,-.4,.85);
   break
  }
  case 'remote':{
   const press=ease(t/.34)*(1-ease((t-.46)/.41));
   for(let i=0;i<4;i++){
    const wave=(t*1.86+i/4)%1;
    c.save();c.globalAlpha*=1-wave;arc(c,4,-12,21+38*wave,-.93,.55,accent,3);c.restore()
   }
   held(c,0,2+press*4,.21+.09*press,()=>remote(c,press,caught),.42*(1-press),-15+9*press,18,.1);
   if(caught){lightning(c,23,3,.77,1.2);lightning(c,18,-19,.13,1)}
   break
  }
  case 'screw':{
   const tilt=(caught?.42:.17)*q;
   at(c,0,24,tilt,1,()=>{
    rect(c,-51,-4,101,15,6,'#662820',gilt(c,25),2);
    for(let i=0;i<10;i++)rect(c,-47+i*9.4,-3,9,10,1,i%2?'#bd1238':'#201222',pearl,.6);
    orb(c,-32+q*(caught?92:67),-11,7)
   });
   held(c,-5,-14+3*w*.32,-.21-.48*sin(q*PI),()=>at(c,0,0,0,.8,()=>screw(c)),0,-8,2);
   arc(c,-6,-14,25,PI,PI+4*q,accent,2.1);
   gleam(c,-6+25*cos(PI+4*q),-14+25*sin(PI+4*q),6,pearl);
   break
  }
  case 'fake':{
   held(c,0,w,.08,()=>{
    c.save();c.scale(.08+.92*abs(cos(PI*q)),1);
    if(q<.5)coin(c,'choc');else if(caught)bite(c);else coin(c);
    c.restore()
   });
   if(caught)for(let j=0;j<7;j++)at(c,21+impact*(15+14*sin(j*8)),-19+impact*impact*42+12*cos(j*3),j+t*8,1,()=>rect(c,-3,-3,6,6,1,'#b66737',ink,.7));
   else gleam(c,27,-20,8+snap*8);
   break
  }
  case 'drink':{
   held(c,-14+q*20+(1-q)*14*sin(t*31),4-6*q,.42*sin(t*31)*(1-q)-.15*q,()=>drink(c,t),0,-10,29,-.28);
   if(caught)at(c,8,-15,0,1,()=>mist(c,impact*.84,true));
   else for(let j=0;j<6;j++)gleam(c,16+cos(j*3+t*3)*19,-12-((t*24+j*7)%32),2+j%4);
   break
  }
  case 'smoke':{
   held(c,-8+q*14,5-16*sin(PI*q),q*.43,()=>smoke(c),q);
   at(c,7,47,0,1,()=>mist(c,clamp((t-.2)/.8)));
   break
  }
 }
 if(caught)for(const s of [-1,1])gleam(c,s*28,-9+13*s,10*snap,'#ffe68f')
}
