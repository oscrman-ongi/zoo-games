import {ease,mix,pulse,sin,cos,PI,print,line,gradient} from './dock-art.mjs?v=36';
import {castIds} from './dock-cast.mjs?v=36';
import {exitStory,crateStory,makeHand} from './dock-props.mjs?v=36';

function settlement(A,root,cast){
 const {group,mat,box,flat,card,cyl,orb,soft,glow,grain,decal,batch}=A;
 const steel=mat(0x254650,'metal'),gold=mat(0xcfa263,'metal'),wood=grain(0,0x9e623b);
 const desk=group(root,'Dock • settlement counter',0,0,-.61),stand=group(desk,'Dock • fixed guide');
 box(stand,wood,0,.468,0,1.54,.936,1.04,.018);
 box(stand,grain(1,0xc48253),0,.975,0,1.73,.08,1.16,.018);
 box(stand,gold,0,.927,.532,1.58,.036,.035);
 const sign=decal('settlement',512,144,(c,w,h)=>{
  c.fillStyle='#173e49';c.fillRect(0,0,w,h);c.strokeStyle='#e5b681';c.lineWidth=6;c.strokeRect(7,7,w-14,h-14);
  print(c,'精　算　所',256,77,84,'#fff2c9');
 });
 card(stand,sign,0,.6,.522,1.09,.306);
 soft(desk,0,.003,0,3.45,2.22,.88);
 for(const x of [-.329,.329]){
  cyl(stand,steel,x,1.044,-.219,.053,.058);cyl(stand,gold,x,1.277,-.219,.029,.413);
  cyl(stand,steel,x,1.481,-.219,.051,.093);
 }
 box(stand,steel,0,1.478,-.209,.765,.092,.14,.016);
 box(stand,steel,0,1.478,-.079,.158,.105,.302,.019);
 cyl(stand,gold,0,1.51,-.035,.079,.117);
 const stamp=group(desk,'Dock • guided stamp',0,1.33,-.035);
 // The stem still crosses the top bearing at maximum travel.
 const stem=cyl(stamp,steel,0,.229,0,.036,.468);
 cyl(stamp,gold,0,.469,0,.047,.018);
 box(stamp,0xad392b,0,-.043,0,.274,.075,.158,.013);
 box(stamp,mat(0x692b2b,'glaze'),0,-.09,0,.257,.022,.149,.006);
 box(stamp,gold,0,-.013,0,.268,.011,.15);
 const bill=group(desk,'Dock • receipt',0,0,-.035);
 box(bill,0xe8dfc7,0,1.02,0,.57,.01,.459);
 const receipt=(paid)=>decal('receipt'+paid,640,516,(c,w,h)=>{
  c.fillStyle='#fbefd1';c.fillRect(0,0,w,h);
  c.strokeStyle='#b19b75';c.lineWidth=3;c.strokeRect(18,18,w-36,h-36);
  print(c,'北海漁協　返済明細',320,70,39,'#354641');
  line(c,[[41,113],[599,113]],'#a99172',3);
  print(c,'借 入 金',58,153,26,'#52615a','left');print(c,'100,000,000 円',577,153,28,'#203d43','right');
  line(c,[[41,353],[599,353]],'#a99172',3);
  print(c,'残　高',58,409,36,'#243644','left');print(c,paid?'0 円':'— 円',578,408,52,'#182d32','right');
  if(paid){
   c.save();c.translate(320,255);c.rotate(-.055);c.strokeStyle='#c22f1b';c.lineWidth=9;
   c.strokeRect(-132,-66,264,132);print(c,'完済',0,5,104,'#c0281f');c.restore();
  }
 });
 const blank=receipt(false),paid=receipt(true);
 const paper=flat(bill,blank,0,1.0255,0,.57,.459);paper.name='Dock • paid ink';
 const display=group(desk,'Dock • balance screen',-.578,1.208,.073);
 display.rotation.set(-.37,.15,0,'YXZ');
 box(stand,steel,-.578,1.034,.102,.392,.038,.149,.011);
 soft(desk,-.578,1.0158,.11,.81,.35,.61);
 box(display,steel,0,0,0,.423,.35,.063,.021);
 const amount=done=>decal('balance'+done,384,304,(c,w,h)=>{
  c.fillStyle=done?'#164640':'#412b2b';c.fillRect(0,0,w,h);
  print(c,'借金残高',w/2,70,51,done?'#c1f2cb':'#ffc27d');
  print(c,done?'0 円':'精算中',w/2,190,96,done?'#61ffbe':'#ffcf97');
 },'light');
 const off=amount(false),on=amount(true),screen=card(display,off,0,0,.0325,.385,.304);
 const green=mat(0x79ffad,'light'),amber=mat(0xff8f43,'light');
 cyl(stand,steel,.572,1.105,-.009,.093,.18);
 const lamp=orb(desk,amber,.572,1.202,-.009,.081,.086,.081);
 const halo=glow(desk,.572,1.225,.084,.53);
 soft(desk,.572,1.0158,-.009,.398,.36,.65);
 for(const side of [-1,1])soft(desk,.329*side,1.0158,-.219,.225,.18,.58);
 for(const x of [-.72,.72])for(const z of [-.46,.46])cyl(stand,gold,x,1.018,z,.017,.006);
 batch(stand);
 function step(home,t,i,shot){
  // The pad stops on the sheet at 1.0255 m. The bill cannot advance until
  // the guide has raised the pad completely out of its path.
  const hit=pulse(3.14,3.53,3.74,4.06,t);
  stamp.position.y=1.33-(1.33-1.1265)*hit;
  paper.material=t>=3.53?paid:blank;
  bill.position.z=-.035+.372*ease(4.08,4.58,t);
  lamp.material=t>=4.08?green:amber;halo.material.color.copy(lamp.material.color);
  screen.material=t>=4.08?on:off;
  const relief=ease(5.13,5.86,t),stare=ease(7.53,8.44,t),dip=pulse(7.04,7.33,7.42,7.85,t);
  const count=-.88*pulse(0,.48,.73,1.6,t)+.46*pulse(.81,1.6,1.88,2.57,t);
  cast.suzuki.pose({x:-.954,z:-2.22,yaw:.37,look:count-.24*relief+.84*stare,nod:.27-.24*Math.abs(count)-.34*relief+.08*stare+.19*ease(8.42,9.63,t),tilt:.094*stare});
  cast.ondas.pose({x:1.04,z:-2.32,yaw:mix(-.48,-.12,ease(5.91,6.58,t)),look:.09-.055*relief-.19*stare,nod:.21*(1-relief)+.152*dip,
   stride:.32,walk:ease(6.59,7.09,t)});
  cast.nu.pose({x:-2.54,z:-.79,yaw:1.02,look:.17-.59*relief+.89*stare,nod:.31-.44*relief+.05*stare,reach:.23*relief-.24*stare});
  cast.arrow.pose({x:2.64,z:-.69,yaw:-1.27+.63*relief-1.01*stare,nod:.33-.42*relief,tilt:-.061*stare});
  if(i===0){
   const k=ease(0,2.81,t);
   shot(1.29-.95*k,2.91-.48*k,6.53-.43*k,0,.993,-1.12,37.4);
  }else if(i===1){
   const k=ease(3.9,5.14,t);
   shot(.43-.21*k,2.18+.29*k,.54-.16*k,-.055,1.188-.155*k,-.60+.289*k,42-7*k);
  }else if(i===2){
   const k=ease(5.16,7.65,t);
   shot(.42+.18*k,2.19-.19*k,2.15-.49*k,.92+.12*k,1.38,-2.04,27.9);
  }else{
   const k=ease(7.96,9.71,t);
   shot(-.38+.18*k,2.27-.19*k,5.98+.46*k,.08,1.02,-1.41,37.5);
  }
 }
 return {step,stamp,stem,paper,bill,obstacles:[{x:0,z:-.61,w:1.73,d:1.16}]};
}

const places=[['player','あなた'],['suzuki','鈴木'],['ondas','オンダス'],['nu','ヌーさん'],['arrow','矢印']];
function dining(A,root,cast){
 const {group,box,cyl,mat,lathe,ring,card,flat,decal,soft,grain,fade,texture,batch}=A;
 const table=group(root,'Dock • crew table',0,0,-.49),frame=group(table,'Dock • joinery'),seats=[];
 const wood=grain(2,0xb07549),edge=grain(3,0x6b3f2e),blue=mat(0x204e61,'glaze'),cream=mat(0xf6eacb,'glaze');
 const top=.88,saucerH=.024,cupH=.177;
 const slab=box(table,wood,0,top-.058,0,4.16,.116,1.04,.016);slab.name='Dock • table top';
 for(const x of [-1.72,1.72])for(const z of [-.38,.38]){
  box(frame,edge,x,.382,z,.11,.764,.11);
  soft(table,x,.002,z,.65,.45,.64);
 }
 box(frame,edge,0,.694,0,3.58,.14,.76);
 soft(table,0,.003,0,6.33,2.82,.62);batch(frame);
 const steamMap=texture('steam',64,192,(c,w,h)=>{
  for(let j=0;j<h;j++){
   const x=32+sin(j*.052)*9,a=Math.max(0,sin(PI*j/h))*.12;
   for(let k=1;k<=6;k++){c.fillStyle='rgba(255,255,248,'+a+')';c.fillRect(x-k*1.7,j,k*3.4,1);}
  }
 });
 const envelope=decal('envelope',240,366,(c,w,h)=>{
  c.fillStyle='#edcc94';c.fillRect(0,0,w,h);
  c.fillStyle='#d9ae72';c.fillRect(0,0,w,41);
  line(c,[[0,0],[28,41],[212,41],[240,0]],'#af8658',2);
  print(c,'大',120,111,58,'#a53e29');print(c,'漁',120,174,58,'#a53e29');
  c.fillStyle='#b83225';c.fillRect(0,248,w,7);c.fillRect(0,261,w,3);
 });
 const tea=mat(0x995623,'glaze');
 const empty=mat(0x476e71,'glaze');
 const obstacles=[{x:0,z:-.49,w:4.16,d:1.04}];
 for(const [j,[id,name]] of places.entries()){
  const x=(j-2)*.79,chair=group(table,'Dock • chair '+id,x,0,-.86);
  box(chair,edge,0,.473,0,.55,.075,.49,.019);
  for(const sx of [-.211,.211]){
   box(chair,edge,sx,.558,-.197,.06,1.116,.062);
   box(chair,edge,sx,.224,.184,.06,.448,.065);
   box(chair,edge,sx,.214,0,.05,.04,.408);
  }
  box(chair,wood,0,.981,-.197,.52,.239,.056,.018);batch(chair);
  soft(chair,0,.003,0,1.19,.88,.58);
  const spot=group(table,'Dock • place '+id,x,top,0);
  const placemat=decal('mat'+name,448,344,(c,w,h)=>{
   c.fillStyle='#cfb788';c.fillRect(0,0,w,h);
   c.strokeStyle='#865a41';c.lineWidth=4;c.strokeRect(8,8,w-16,h-16);
   c.fillStyle='#254456';c.fillRect(124,260,200,72);
   print(c,name,224,297,38,'#fff4cf','center',183);
  });
  const matTop=flat(spot,placemat,0,.001,0,.68,.56);
  const pack=box(spot,0xbc874c,-.177,.013,-.041,.21,.024,.31,.005);
  flat(spot,envelope,-.177,.0255,-.041,.209,.307);
  const dish=group(spot,'Dock • dish '+id,.135,.001,-.049);
  soft(dish,0,.0004,0,.494,.473,.69);
  const saucer=lathe(dish,cream,0,0,0,[[0,0],[.132,0],[.159,.019],[.159,.03],[.146,.03],[.11,saucerH],[0,saucerH]]);
  const cup=lathe(dish,cream,0,saucerH,0,[[0,0],[.071,0],[.073,.013],[.086,.032],[.101,.161],[.103,.172],[.101,cupH],[.091,cupH],[.083,.029],[0,.029]],36);
  const band=ring(dish,blue,0,saucerH+.145,0,.0995,.0045);band.rotation.x=PI/2;
  ring(dish,blue,0,saucerH+.132,0,.098,.0026).rotation.x=PI/2;
  const fill=cyl(dish,tea,0,saucerH+.138,0,.089,.006);
  ring(dish,blue,0,.0308,0,.15,.003).rotation.x=PI/2;
  const steam=card(dish,fade(0xfff7d4,.47,steamMap),0,.346,0,.133,.329);
  saucer.name='Dock • saucer '+id;cup.name='Dock • cup '+id;fill.name='Dock • tea '+id;
  seats.push({x,id,chair,spot,matTop,dish,saucer,cup,fill,steam,pack});
  obstacles.push({x,z:-1.454,w:.59,d:.784});
 }
 const hand=makeHand(A,root),shade=soft(table,0,top+.0263,0,.37,.48,.47);
 shade.material=shade.material.clone();
 function step(home,t,i,shot){
  const live=home.crewIds??['player',...castIds];
  const absent=seats.filter(s=>!live.includes(s.id));
  const focus=absent[0]??seats[2],tx=focus.x;
  for(const [j,s] of seats.entries()){
   const vacant=absent.includes(s);
   s.chair.position.z=vacant?-1.111:-.841;s.chair.rotation.y=vacant?.119:0;
   s.cup.material=vacant?empty:cream;s.steam.visible=!vacant;
   s.steam.position.x=.016*sin(t*2+j);s.steam.rotation.z=.1*sin(t*3+j);
   s.steam.material.opacity=.44+.12*sin(t*4+j);s.fill.visible=!vacant;
  }
  const active=castIds.filter(id=>live.includes(id));
  const marks=[[tx>0?-2.59:2.59,-2.72],[tx>0?2.59:-2.59,-2.72],[tx>0?-1.01:1.01,-3.28],[tx>0?1.01:-1.01,-3.28]];
  active.forEach((id,j)=>{
   // Arrow extends much farther to the right than the body pivot. Allow
   // space for the tip as the cast turns towards the first vacant seat.
   const [base,depth]=marks[j],wide=id==='arrow'&&base>0;
   const x=wide?(j===2?-.81:2.09):base,z=wide&&j!==2?-3.14:depth;
   const aim=Math.atan2(tx-x,-.49-z),turn=ease(6.47+j*.21,7.2+j*.2,t);
   const nod=.26*ease(.6,2.43,t)-.24*turn+.13*ease(8.43,9.77,t);
   cast[id].pose({x,z,yaw:aim*.58,look:aim*(.45-.88*turn),nod,tilt:sin(t*1.4+j)*.009});
  });
  // A hand comes to collect the unopened share, hesitates above it and
  // retreats at the cut. It stays on the envelope side of the saucer.
  const reach=pulse(3.49,4.43,5.09,6.14,t);
  hand.root.visible=i===1&&reach>.001;
  shade.visible=hand.root.visible&&reach>.87;
  shade.position.x=tx-.168;
  shade.position.z=.121+1.708*(1-reach);
  shade.material.opacity=.38*ease(.87,1,reach);
  if(hand.root.visible){
   hand.set([tx-.181+.025*(1-reach),1.16-.244*reach,1.36-1.708*reach],[tx-1.32,1.48,1.39],0);
  }
  if(i===0){
   const k=ease(0,3.06,t);
   shot(-1.43+1.13*k,2.12+.18*k,5.63-1.28*k,0,.987,-1.29,37);
  }else if(i===1){
   const k=ease(3.05,6.25,t);
   shot(tx+.17-.19*k,1.97-.236*k,.799-.123*k,tx,.934,-.66,38.5);
  }else{
   const k=ease(6.25,10.25,t);
   shot(.52+.31*k,1.47+.67*k,3.66+1.61*k,tx*.21,1.164-.26*k,-1.98,38.5);
  }
 }
 return {step,slab,seats,hand,obstacles};
}
export function makeStory(A,root,route,cast){
 return ({full:settlement,bonus:dining,empty:crateStory,escape:exitStory})[route](A,root,cast);
}
