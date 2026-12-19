import {ease,mix,pulse,sin,cos,PI,print,line,gradient} from './dock-art.mjs?v=36';

export function makeHand(A,root,side=1){
 const {T,group,mat,orb,cyl,between}=A;
 const rig=group(root,'Dock • gloved hand'),palm=group(rig,'Dock • grip');
 const rubber=mat(0x263943,'glaze'),light=mat(0x3f555e),rain=mat(0xd98a24,'glaze');
 const sleeve=cyl(rig,rain,0,0,0,.107,1),cuff=cyl(rig,0x1e3340,0,0,0,.089,1),stripe=cyl(rig,0xeed88e,0,0,0,.112,1);
 orb(palm,rubber,0,.079,.052,.092,.051,.085);
 orb(palm,light,0,.102,.058,.081,.032,.069);
 orb(palm,rubber,-.079*side,.046,.067,.033,.033,.073).rotation.y=-.39*side;
 const fingers=[];
 for(let j=0;j<4;j++){
  const x=-.055+.037*j;
  orb(palm,rubber,x,.056,-.012,.019,.021,.052).rotation.x=-.27;
  const pivot=group(palm,'Dock • knuckle '+j,x,.042,-.054);
  orb(pivot,rubber,0,0,-.028,.017,.018,.044);
  const tip=group(pivot,'Dock • fingertip '+j,0,0,-.064);
  orb(tip,rubber,0,0,-.021,.016,.017,.036);
  fingers.push({pivot,tip});
 }
 const a=new T.Vector3(),b=new T.Vector3(),axis=new T.Vector3(),joint=new T.Vector3(),p=new T.Vector3();
 function set(target,anchor,closed=0){
  palm.position.fromArray(target);
  for(const {pivot,tip} of fingers){pivot.rotation.x=-1.51*closed;tip.rotation.x=-1.39*closed;}
  a.set(0,.082,.099).applyQuaternion(palm.quaternion).add(palm.position);
  b.fromArray(anchor);axis.subVectors(b,a).normalize();
  joint.copy(a).addScaledVector(axis,.106);
  between(cuff,a,joint,.079);between(sleeve,joint,b,.11);
  between(stripe,p.copy(joint).addScaledVector(axis,.036),a.copy(joint).addScaledVector(axis,.064),.112);
 }
 rig.visible=false;
 return {root:rig,palm,sleeve,cuff,set};
}

function handset(A,parent){
 const {group,box,orb,cyl,card,mat,decal,rail,batch}=A;
 const phone=group(parent,'Dock • player handset'),base=group(phone,'Dock • case'),glove=group(phone,'Dock • phone grip');
 const graphite=mat(0x182633,'metal'),silver=mat(0x8496a1,'metal'),rubber=mat(0x293f49,'glaze');
 box(base,graphite,0,0,0,.185,.347,.019,.009);
 box(base,silver,-.093,.044,0,.004,.041,.008,.001);
 box(base,silver,-.093,-.011,0,.004,.041,.008,.001);
 const asleep=mat(0x0e1d26,'glaze'),display=card(phone,asleep,0,0,.0097,.17,.325);
 box(base,graphite,0,.152,.0102,.047,.009,.0008);
 box(base,mat(0xd6d7be,'light'),0,-.154,.0103,.06,.002,.0006);
 // The supporting palm is behind the case. The thumb rests outside the
 // display, against the right edge. The sleeve continues past the frame.
 orb(glove,rubber,.092,-.098,-.061,.065,.088,.051);
 orb(glove,rubber,.127,-.043,.002,.031,.077,.03).rotation.z=.05;
 orb(glove,0x425e65,.113,.006,.013,.015,.039,.014).rotation.z=.19;
 for(let j=0;j<4;j++){
  const y=.047-j*.046;
  orb(glove,rubber,-.024,y,-.04,.094,.021,.029);
  orb(glove,rubber,-.108,y,-.018,.012,.019,.023);
 }
 rail(glove,0x1f3845,[.105,-.105,-.082],[.167,-.226,-.063],.053);
 const forearm=[.162,-.213,-.064],end=[.419,-.703,.152];
 rail(glove,mat(0xd98926,'glaze'),forearm,end,.079);
 const point=t=>forearm.map((v,i)=>mix(v,end[i],t));
 rail(glove,0xf6de9f,point(.063),point(.098),.08);
 batch(base);batch(glove);
 let value=null,screen;
 function step(home,t){
  if(value!==home.debt){
   if(screen)A.release(screen);
   value=home.debt;
   screen=decal('phone '+value,384,736,(c,w,h)=>{
    gradient(c,w,h,[[0,'#19323d'],[.55,'#35575b'],[1,'#0b2536']]);
    print(c,'北海信用金庫',192,105,29,'#c2e1d7');
    c.fillStyle='#fff5de';c.fillRect(17,163,350,406);
    c.fillStyle='#bd4728';c.fillRect(17,163,350,84);
    print(c,'返済期限のお知らせ',192,206,33,'#fff6d6');
    print(c,'借金残高',192,332,31,'#6b5b4e');
    print(c,Number(value??0).toLocaleString('ja-JP')+'円',192,400,47,'#3a2722','center',315);
    line(c,[[52,471],[332,471]],'#ccb895',3);
    print(c,'お支払いはお早めに',192,517,23,'#76583e');
   },'light');
  }
  const u=ease(3.04,3.74,t)-ease(5.73,6.27,t),buzz=pulse(3.88,3.91,4.13,4.25,t);
  phone.position.set(.076-.068*u+.012*sin(t*74)*buzz,.866+.559*u,.18);
  phone.rotation.set(-.273,.023+.017*sin(t*3),-.064+.025*sin(83*t)*buzz,'YXZ');
  display.material=t<3.88?asleep:screen;
 }
 return {phone,step,display,glove};
}
export function exitStory(A,root){
 const {group,mat,box,card,flat,rail,cyl,grain,glow,decal,soft,batch}=A;
 const frame=group(root,'Dock • gate'),steel=mat(0x213c4d,'metal'),timber=grain(2,0x935635);
 const brass=mat(0xd7ac69,'metal'),nightWood=grain(0,0x543929);
 const obstacles=[];
 for(const s of [-1,1]){
  const x=s*2.12;
  box(frame,timber,x,1.364,-3.06,.262,2.728,.31);
  box(frame,steel,x,.244,-3.06,.294,.488,.34);
  box(frame,steel,x,2.36,-3.06,.32,.22,.38);
  box(frame,steel,x,1.86,-2.893,.156,.515,.068);
  box(frame,mat(0xfad27f,'light'),x,1.86,-2.842,.116,.414,.052);
  for(const height of [1.65,1.86,2.07])box(frame,brass,x,height,-2.811,.149,.019,.013);
  for(const y of [.092,.421,2.34])for(const dx of [-.086,.086])
   cyl(frame,brass,x+dx,y,y<1?-2.886:-2.863,.015,.014).rotation.x=PI*.5;
  soft(root,x,.0027,-3.06,.86,.87,.64);
  glow(root,x,1.86,-2.79,.964,0xffbf52,.56);
  obstacles.push({x,z:-3.06,w:.32,d:.38});
 }
 box(frame,timber,0,2.702,-3.06,5.55,.394,.422);
 box(frame,steel,0,2.953,-3.06,5.79,.13,.814);
 box(frame,nightWood,0,2.509,-3.064,5.655,.059,.47);
 for(const x of [-2.55,-1.77,-1.49,1.49,1.77,2.55])box(frame,brass,x,2.717,-2.847,.023,.3,.012);
 const plaque=decal('gate',672,128,(c,w,h)=>{
  c.fillStyle='#164240';c.fillRect(0,0,w,h);c.strokeStyle='#e8cb92';c.lineWidth=4;c.strokeRect(7,7,w-14,h-14);
  print(c,'北 海 港　  出 口',w/2,h*.55,73,'#f4e6c9');
 });
 card(frame,plaque,0,2.712,-2.846,1.94,.37);
 for(const x of [-1.23,1.23])for(let j=0;j<9;j++)flat(frame,mat(0xe2b766,'paint'),x,.002,j*.942-4.19,.052,.53);
 batch(frame);
 // The exit leads up the island street. The POV stops on paving and
 // looks back through the gate to the original trawler.
 const street=group(root,'Dock • island lane'),stone=mat(0x56636a);
 const paver=decal('salt worn granite',768,100,(c,w,h)=>{
  gradient(c,w,h,[[0,'#655f5a'],[.12,'#97938d'],[.94,'#b8b1a3'],[1,'#ddd2b5']]);
  for(let x=0;x<w;x+=128)line(c,[[x,0],[x,h]],'#514b4baa',2);
  for(let j=0;j<2400;j++){
   const x=(j*317)%w,y=(j*j*3.19+j*.47)%h;
   c.fillStyle=j%4?'#4046491c':'#fff1c434';c.fillRect(x,y,1+j%5,1+j%3);
  }
 },'paint');
 const screen=decal('island windows',288,224,(c,w,h)=>{
  gradient(c,w,h,[[0,'#c2683e'],[.58,'#ffcb79'],[1,'#ffe5a6']]);
  for(let x=0;x<=w;x+=48){c.fillStyle='#2c3440';c.fillRect(x-3,0,6,h);}
  for(let y=0;y<=h;y+=56){c.fillStyle='#57362b';c.fillRect(0,y-2,w,4);}
  c.strokeStyle='#232631';c.lineWidth=16;c.strokeRect(0,0,w,h);
 },'light');
 const rises=j=>.015+.113*j,stepAt=j=>-5.785-j*.57;
 box(street,stone,0,-.26,-11.75,10.2,.52,12.5);
 for(let j=0;j<18;j++){
  const z=stepAt(j),y=rises(j);
  box(street,j%2?0x676861:0x74736f,0,y/2,z,4.38,y,.57);
  flat(street,paver,0,y+.001,z,4.38,.568);
  box(street,0xbcb5a0,0,y-.009,z+.286,4.38,.018,.009);
  for(const side of [-1,1]){
   box(street,0xb3ad94,side*2.284,y*.5+.062,z,.188,y+.124,.57);
   if(j%3===0||j===17){
    cyl(street,steel,side*1.71,y+.44,z,.026,.88);
    cyl(street,brass,side*1.71,y+.039,z,.054,.073);
   }
  }
 }
 for(const s of [-1,1]){
  rail(street,timber,[s*1.71,rises(0)+.886,stepAt(0)],[s*1.71,rises(17)+.886,stepAt(17)],.047);
  rail(street,steel,[s*1.71,rises(0)+.41,stepAt(0)],[s*1.71,rises(17)+.41,stepAt(17)],.017);
 }
 for(const side of [-1,1])for(let j=0;j<4;j++){
  const x=side*3.47,z=-7.11-j*2.18,y=.39*j;
  const siding=grain(j,[0x9c7c5b,0x935948,0x57716b,0x987855][j]);
  box(street,stone,x,(y+.3)*.5,z,2.12,y+.3,2.08);
  box(street,siding,x,y+1.56,z,2.12,2.52,2.08);
  box(street,steel,x,y+2.921,z,2.56,.2,2.164);
  for(let k=0;k<3;k++)box(street,nightWood,side*2.391,y+1.498,z-.98+.98*k,.072,2.569,.061);
  card(street,screen,side*2.368,y+1.68,z,1.83,.994).rotation.y=-side*PI/2;
  box(street,nightWood,side*2.321,y+1.136,z,.192,.1,1.93);
  box(street,nightWood,side*2.298,y+2.321,z,.266,.101,2.119).rotation.z=-side*.18;
  box(street,steel,x,y+1.07,z+1.05,.81,1.55,.029);
  card(street,screen,x,y+1.36,z+1.067,.68,.788);
  if(j%2===0){
   const word=(side===1?['食堂','民宿']:['売店','網元'])[j/2];
   const sign=decal('island '+word,112,284,(c,w,h)=>{
    c.fillStyle=side>0?'#912d24':'#173c52';c.fillRect(0,0,w,h);
    c.strokeStyle='#f8d899';c.lineWidth=4;c.strokeRect(7,7,w-14,h-14);
    print(c,word[0],56,87,72,'#fff0cb');print(c,word[1],56,191,72,'#fff0cb');
   },'light');
   box(street,steel,side*2.103,y+2.528,z+.891,.614,.052,.054);
   box(street,nightWood,side*2.051,y+2.007,z+.891,.401,1.018,.076);
   card(street,sign,side*2.051,y+2.007,z+.932,.382,.979);
  }
 }
 box(street,stone,0,rises(17)/2,-16.88,7.9,rises(17),2.24);
 for(let j=0;j<2;j++){
  const x=j?-2.08:2.08;
  box(street,steel,x,1.266,-6.414,.081,2.282,.081);
  box(street,mat(0xffdc93,'light'),x,2.404,-6.414,.21,.359,.21);
  box(street,steel,x,2.632,-6.414,.306,.099,.306);
  glow(root,x,2.4,-6.25,1.251,0xffbc60,.56);
 }
 batch(street);
 const device=handset(A,root);
 function step(home,t,i,shot){
  const walk=ease(0,3,t),go=ease(6.35,8.19,t),glance=ease(8.23,10.2,t);
  device.phone.visible=i===1;
  if(i===0)shot(.044*sin(6*t),1.53+.032*sin(12*t),mix(4.18,.86,walk),0,1.73,-3.1,45);
  else if(i===1){
   shot(0,1.65,.86,0,1.43,.16,39);
   device.step(home,t);
  }else if(i===2){
   shot(.033*sin(t*6),1.59+.027*sin(12*t),mix(.86,-4.31,go),.25*ease(7.91,8.23,t),1.64,-6.2,52);
  }else{
   shot(-.19+.22*glance,1.64-.12*glance,-4.31,.26,1.14,9.82,39-7*glance);
  }
 }
 return {step,device,obstacles};
}

export function crateStory(A,root,cast){
 const {group,T,box,card,flat,cyl,rail,mat,grain,soft,decal,batch}=A;
 const crate=group(root,'Dock • hinged fish crate',0,0,-.46);
 const base=group(crate,'Dock • empty well'),wood=grain(1,0xad7545),rim=mat(0x456579,'metal'),tin=mat(0x86a8aa,'glaze');
 const lid=group(crate,'Dock • crate hinge',0,.724,-.49);
 box(base,rim,0,.082,0,1.414,.164,.93,.019);
 box(base,wood,0,.211,0,1.502,.094,1.01,.015);
 box(base,tin,0,.272,0,1.404,.028,.892);
 for(const x of [-.712,.712]){
  box(base,wood,x,.486,0,.078,.456,1.01,.006);
  box(base,tin,x-Math.sign(x)*.044,.486,0,.01,.454,.884);
 }
 for(const s of [-1,1]){
  box(base,wood,0,.486,.474*s,1.346,.456,.062,.006);
  box(base,tin,0,.485,.438*s,1.354,.45,.01);
  for(const x of [-.606,.606]){
   box(base,rim,x,.439,s*.513,.071,.531,.022);
   for(const y of [.239,.643])cyl(base,0xdda356,x,y,s*.529,.014,.015).rotation.x=PI/2;
  }
  box(base,rim,0,.709,s*.474,1.50,.018,.063);
 }
 const label=decal('landing cargo',544,144,(c,w,h)=>{
  c.fillStyle='#e4c389';c.fillRect(0,0,w,h);
  print(c,'北海港　 鮮 魚',w/2,h*.54,69,'#20445a');
  c.strokeStyle='#20445a';c.lineWidth=5;c.strokeRect(5,5,w-10,h-10);
 });
 card(base,label,0,.499,.506,.81,.217);
 const gauge=decal('scale zero',320,80,(c,w,h)=>{
  c.fillStyle='#0b3540';c.fillRect(0,0,w,h);
  print(c,'0.0 kg',w/2,h*.54,61,'#a2f8c9');
 },'light');
 const bed=decal('stainless well',768,448,(c,w,h)=>{
  gradient(c,w,h,[[0,'#708691'],[.44,'#c0d2ca'],[1,'#94aead']]);
  for(let j=0;j<11;j++){
   const x=55+66*j;
   line(c,[[x,31],[x,h-26]],'#788f922b',20);
   line(c,[[x+9,32],[x+9,h-25]],'#e1fcf069',5);
  }
  for(let j=0;j<=24;j++){
   line(c,[[28+j*29.5,h-25],[28+j*29.5,h-(j%4?40:55)]],'#304753',3);
  }
 });
 flat(base,bed,0,.287,0,1.335,.855);
 card(base,gauge,0,.554,-.431,.541,.135);
 soft(crate,0,.003,0,3.11,2.34,.86);
 // Hinge axis at the back upper edge. Both faces stay above the rim, even
 // past vertical. Inside lining stops at the faces of the four walls.
 box(lid,wood,0,.029,.496,1.5,.056,.986,.009);
 box(lid,rim,0,.061,.496,1.43,.009,.922);
 flat(lid,label,0,.066,.346,.79,.209);
 for(const s of [-1,1]){
  rail(lid,rim,[s*.531-.055,0,0],[s*.531+.055,0,0],.026);
  // The bar projects beyond the leading edge. A top-mounted grip would
  // pull the sleeve through the lid as soon as it reached vertical.
  const x=.29+s*.146;
  box(lid,rim,x,.135,.949,.029,.155,.039,.006);
  box(lid,rim,x,.211,.997,.029,.032,.137,.006);
 }
 const handle=rail(lid,rim,[.144,.211,1.047],[.436,.211,1.047],.0233);
 handle.name='Dock • grip bar';
 const hand=makeHand(A,root);hand.root.name='Dock • opens the lid';
 const target=new T.Vector3(),rest=new T.Vector3(1.126,2.19,1.28);
 batch(base);
 function step(home,t,i,shot){
  const lift=ease(3.59,4.44,t),reach=pulse(3.2,3.497,4.59,5.168,t),hold=pulse(3.49,3.58,4.45,4.59,t);
  const settle=ease(4.65,5.14,t);
  lid.rotation.x=-1.655*lift-1.128*settle+.036*pulse(5.14,5.21,5.21,5.36,t);
  hand.root.visible=i===1&&reach>0;
  if(hand.root.visible){
   // Pose the hand from the moving handle itself. No duplicate trajectory.
   handle.getWorldPosition(target);root.worldToLocal(target);
   target.lerp(rest,1-reach);
   target.y+=.18*sin(PI*reach)*ease(4.5,4.6,t);
   hand.set(target.toArray(),[1.52,2.24,1.95],hold);
  }
  const watch=ease(2.1,3.4,t),turn=ease(5.84,6.77,t),response=ease(7.49,8.92,t);
  cast.suzuki.pose({x:-1.27,z:-2.48,yaw:.4-.24*turn,look:.01-.061*turn-.46*response+.45*pulse(5.82,6.13,6.27,6.7,t),
    nod:.15+.23*watch-.42*turn+.105*pulse(6.82,7.07,7.17,7.39,t),tilt:-.042*turn});
  cast.ondas.pose({x:1.52,z:-2.49,yaw:-.5,look:-.65*response,nod:.21+.118*watch-.37*response});
  cast.nu.pose({x:2.42,z:-.18,yaw:-1.27,look:-.17-.48*response,nod:.26+.11*watch-.48*response,reach:.12*watch-.19*response});
  cast.arrow.pose({x:-2.49,z:-.46,yaw:1.28+.61*response,look:.099,tilt:.04*response,nod:.43*watch-.42*response});
  if(i===0){
   const k=ease(0,3.2,t);
   shot(-1.05+.85*k,2.41-.064*k,6.34-1.5*k,0,1.016-.32*k,-1.04,38.3);
  }else if(i===1){
   const k=ease(4.38,5.5,t);
   shot(.135-.177*k,2.26-.32*k,.661-.156*k,0,.628-.24*k,-.435,48.5-5.2*k);
  }else{
   const k=ease(5.5,6.84,t),p=ease(7.45,10.06,t);
   shot(-.06-.24*k+.15*p,2.81-.54*k+.13*p,3.36-1.18*k+4.29*p,-.055-.07*k+.125*p,1.052+.219*k-.213*p,-1.97,35.4+2.9*p);
  }
 }
 return {step,lid,handle,hand,crate,obstacles:[{x:0,z:-.58,w:1.51,d:1.32}]};
}
