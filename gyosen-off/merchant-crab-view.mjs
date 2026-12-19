// The ice auction. All coordinates are relative to the pitching deck. The
// cast, tackle, receipts and event clock remain owned by the main game.
import {timings} from './merchant-events.mjs?v=33';
export const crabPrelude=2.7;
const {sin,cos,PI}=Math, tau=2*PI;
const clamp=x=>Math.max(0,Math.min(1,x));
function ease(a,b,x){const f=clamp((x-a)/(b-a));return f*f*(3-2*f);}
const mix=(a,b,t)=>a+(b-a)*t;
const blue=0x153045,dark=0x260e26,red=0xc6241b,coral=0xff4c25,
      ember=0xff9149,rust=0x872033,gold=0xffbf40,ivory=0xffeed2;
const sides=[-1,1], centerZ=-2.48;

// One draw per rigid piece, including trim, rivets, spikes and basket weave.
function workshop(T){
 const up=new T.Vector3(0,1,0),p=new T.Vector3(),n=new T.Vector3(),s=new T.Vector3(),
       q=new T.Quaternion(),m=new T.Matrix4(),nm=new T.Matrix3(),paint=new T.Color();
 const cube=new T.BoxGeometry(),sphere=new T.SphereGeometry(1,12,8),
       bead=new T.SphereGeometry(1,7,5),ice=new T.OctahedronGeometry(),
       cane=new T.CylinderGeometry(1,1,1,7),spike=new T.CylinderGeometry(.05,1,1,7),
       bone=new T.CylinderGeometry(.6,1,1,8);
 const shell=new T.MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.08,side:T.DoubleSide});
 const gloss=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
 const pitch=new T.Euler();
 function part(parent,name,draw,lit=true){
  const pos=[],norm=[],rgb=[],ind=[];
  function shape(geo,c,x,y,z,w,h,d,rot){
   const base=pos.length/3,src=geo.attributes;
   m.compose(p.set(x,y,z),rot||q.identity(),s.set(w,h,d));nm.getNormalMatrix(m);paint.set(c);
   for(let i=0;i<src.position.count;i++){
    p.fromBufferAttribute(src.position,i).applyMatrix4(m);
    n.fromBufferAttribute(src.normal,i).applyNormalMatrix(nm);
    pos.push(p.x,p.y,p.z);norm.push(n.x,n.y,n.z);rgb.push(paint.r,paint.g,paint.b);
   }
   const ix=geo.index;
   for(let i=0;i<(ix?.count??src.position.count);i++)ind.push(base+(ix?ix.getX(i):i));
  }
  function tube(c,a,b,r,g=cane){
   n.fromArray(b).sub(p.fromArray(a));const len=n.length();
   p.addScaledVector(n,.5);shape(g,c,p.x,p.y,p.z,r,len,r,q.setFromUnitVectors(up,n.normalize()));
  }
  function flat(c,a,b,d){
   const base=pos.length/3;paint.set(c);
   n.fromArray(b).sub(p.fromArray(a)).cross(s.fromArray(d).sub(p)).normalize();
   ind.push(base,base+1,base+2);pos.push(...a,...b,...d);
   for(let i=0;i<3;i++){norm.push(n.x,n.y,n.z);rgb.push(paint.r,paint.g,paint.b);}
  }
  const solid=g=>(c,x,y,z,w,h=w,d=w,roll=0,turn=0)=>shape(g,c,x,y,z,w,h,d,q.setFromEuler(pitch.set(0,turn,roll)));
  draw({box:solid(cube),ball:solid(sphere),dot:solid(bead),cut:solid(ice),tube,
        tip:(c,a,b,r)=>tube(c,a,b,r,spike),bone:(c,a,b,r)=>tube(c,a,b,r,bone),flat});
  const geo=new T.BufferGeometry();
  for(const [key,arr] of [['position',pos],['normal',norm],['color',rgb]])geo.setAttribute(key,new T.Float32BufferAttribute(arr,3));
  geo.setIndex(ind);const out=new T.Mesh(geo,lit?shell:gloss);out.name=name;parent.add(out);return out;
 }
 return part;
}

function assembly(T,boat,actors){
 const group=(parent,name)=>{const o=new T.Group();o.name=name;parent.add(o);return o;};
 const part=workshop(T),root=group(boat,'Ice auction'),runner=group(root,'King crab'),
       body=group(runner,'Carapace'),legs=[],claws=[],catchables=[];
 const up=new T.Vector3(0,1,0),v=new T.Vector3(),look=new T.Vector3(),rot=new T.Matrix4();
 const shadow=new T.Mesh(new T.CircleGeometry(1,24),new T.MeshBasicMaterial({color:0x422225,opacity:.4,transparent:true,depthWrite:false}));
 shadow.rotation.x=-PI/2;shadow.scale.set(1.26,.84,1);shadow.position.y=.011;runner.add(shadow);

 part(body,'Spined lacquer shell',({ball,dot,tip,tube,box})=>{
  ball(0x611a31,0,-.04,0,1,.45,.72);
  ball(0xf3a060,0,-.09,.135,.84,.365,.66);
  ball(red,0,.08,0,1.06,.46,.76);
  ball(0xf93b22,0,.21,-.04,.96,.39,.68);
  for(const s of sides){
   ball(0xff5425,s*.44,.24,-.02,.5,.295,.644,-s*.16);
   for(let j=0;j<5;j++){
    const z=j*.25-.52,x=s*(.91-.9*z*z);
    tip(j%2?ember:coral,[x,.225,z],[x*1.34,.38+.09*cos(j*1.5),z*1.34],.14);
    dot(ember,x*.81,.41,z*.86,.06,.049,.067);
   }
   tube(0x7e1d2a,[s*.34,.16,.52],[s*.44,.57,.55],.098);
   ball(dark,s*.43,.54,.566,.208,.211,.178);
   ball(0xffd663,s*.43,.54,.655,.175,.175,.157);
   ball(0x200f24,s*.42,.54,.772,.096,.125,.088);
   dot(0xffffff,s*.42-.03,.605,.853,.026);
   tube(0x6e1025,[s*.19,.54,.748],[s*.595,.738,.681],.055);
   tip(coral,[s*.49,.72,.68],[s*.7,.81,.6],.055);
   for(let j=0;j<3;j++)dot(rust,s*(.565+j*.069),.116+j*.026,.645-.049*j,.026);
   tip(rust,[s*.1,.16,.77],[s*.3,.42,1.05],.022);
  }
  ball(dark,0,-.017,.786,.347,.119,.042);
  for(let j=-2;j<=2;j++)box(ivory,j*.103,.026-.01*j*j,.817,.091,.069,.028);
  for(let j=-1;j<=1;j++)dot(ember,j*.16,.443,.494,.047);
 });
 for(const sign of sides){
  // Stagger the feet fore/aft: the runner is always side-stepping.
  for(let j=0;j<4;j++){
   const g=group(runner,'Walking leg'),s=sign;
   const l=[.44,.749,1.075,1.34][j],a=[.82,.32,-.32,-.95][j];
   g.position.set(s*.68,.62,.27-.22*j);
   part(g,'Barbed shank',({bone,tip,dot,tube})=>{
    const k=[s*l,.09+.072*j,a*.63],ankle=[s*(l+.16),-.35,a*.91];
    bone(rust,[0,0,0],k,.13);dot(ember,...k,.133);bone(coral,k,ankle,.114);
    tip(0x59112a,ankle,[s*(l+.34),-.62,a],.085);
    tube(ember,[s*(l+.131),-.26,a*.86],ankle,.078);
    tip(coral,k,[s*(l+.185),.284+.076*j,a*.68],.073);
   });
   legs.push({g,sign,j});
  }
  const arm=group(runner,sign<0?'Basket pincer':'Tuna pincer');
  // A live arm follows the wrist when the baskets bob on the two claws.
  const elbow=part(runner,'Chela arm',({bone})=>bone(rust,[0,-.5,0],[0,.5,0],.16));
  const wrist=group(arm,'Pincer joint');
  part(arm,'Crushing palm',({ball,dot,tip,bone})=>{
   ball(red,sign*.327,.012,-.21,.356,.359,.368,-sign*.54);
   ball(coral,sign*.33,.111,-.235,.286,.24,.324);
   bone(coral,[sign*.33,.08,-.2],[sign*.595,.353,.092],.226);
   bone(red,[sign*.595,.353,.092],[sign*.604,.596,.248],.156);
   tip(0xffca86,[sign*.604,.596,.248],[sign*.432,.813,.285],.102);
   for(let k=0;k<3;k++)dot(ember,sign*(.43-k*.069),.138+.047*k,.06,.03);
  });
  part(wrist,'Hooked thumb',({bone,tip,dot})=>{
   bone(coral,[sign*.295,-.056,-.193],[-sign*.005,-.17,.117],.195);
   dot(ember,-sign*.005,-.17,.117,.134);
   tip(ivory,[-sign*.005,-.17,.117],[-sign*.288,.175,.27],.122);
  });
  claws.push({sign,arm,wrist,elbow});
 }

 const basket=group(root,'Arrow basket'),chest=group(root,'Tuna chest');
 catchables.push(basket,chest);
 part(basket,'Braided bamboo creel',({tube,ball})=>{
  const pt=(i,h,r)=>[r*cos(i*tau/14),h,r*sin(i*tau/14)];
  const base=0x97522f,rope=0xebb56a;
  ball(base,0,.044,0,.484,.051,.484);
  for(let i=0;i<14;i++){
   tube(base,pt(i,0,.42),pt(i+.4,.673,.54),.039);
   for(let j=0;j<6;j++){
    const h=.09+j*.108,r=.441+j*.02;
    tube(j===4?0x138998:j%2?rope:0xc57c3c,pt(i,h,r),pt(i+1,h,r),j===5?.053:.041);
   }
  }
  for(const s of sides)tube(0x19485b,[s*.4,.106,.278],[s*.474,.634,.278],.046);
 });
 const model=actors?.arrow?.children?.[0];
 const arrow=model?.clone(!model.isMesh)??new T.Group();
 arrow.name='Arrow • kidnapped';arrow.visible=true;arrow.rotation.set(0,0,0);
 arrow.position.set(-.088,.056,0);arrow.scale.setScalar(.86);basket.add(arrow);
 const deckArrow=arrow.clone(!arrow.isMesh);
 deckArrow.name='Arrow • inspects the ice';root.add(deckArrow);
 part(chest,'Brass-bound ice box',({box,cut,dot})=>{
  box(0x713625,0,.185,0,1.17,.327,.674);
  for(let j=0;j<3;j++)box(0xb36335,0,.08+j*.105,.348,1.16,.093,.034);
  for(const s of sides){
   box(gold,0,.335,s*.335,1.23,.067,.06);box(gold,s*.58,.335,0,.065,.069,.658);
   box(0x352739,s*.404,.193,.369,.124,.352,.039);
   for(const h of [.08,.305])dot(gold,s*.403,h,.401,.032);
  }
  box(gold,0,.203,.382,.206,.181,.052);box(0x3f2530,0,.203,.414,.063,.085,.022);
  for(let j=0;j<12;j++)cut(j%2?0xb3f9ff:0xffffff,.45*cos(j*2.4),.368,.186*sin(j*2.4),.139,.143,.135,j*.53);
 });
 const tuna=part(chest,'Gilded bluefin',({ball,dot,flat,tip})=>{
  ball(0xdde8e5,.068,0,0,.624,.236,.184);
  ball(0x256482,.069,.068,-.004,.61,.193,.18);
  ball(0x17375d,.046,.124,.001,.534,.153,.139);
  ball(gold,.041,.04,.164,.44,.028,.018);
  flat(0x1a4d68,[-.6,.01,0],[-.81,.356,0],[-.445,.016,0]);
  flat(0x1a4d68,[-.6,.01,0],[-.784,-.313,0],[-.445,.016,0]);
  flat(gold,[-.137,.167,0],[.135,.212,0],[-.06,.476,0]);
  for(let i=0;i<4;i++)tip(gold,[-.18-i*.08,.192-i*.031,0],[-.247-i*.08,.313-i*.041,0],.041);
  dot(gold,.488,.055,.129,.072);dot(blue,.496,.055,.166,.045);dot(ivory,.512,.074,.199,.015);
 });
 tuna.position.y=.627;
 const stars=[];
 const spark=part(chest,'Glint',({cut})=>{cut(0xffffc6,0,0,0,.022,.125,.023);cut(0xffe57e,0,0,0,.087,.018,.026);},false);
 for(let i=0;i<4;i++){const g=i?spark.clone():spark;g.position.set([-.53,.25,-.24,.6][i],[.814,1.04,.64,.56][i],.263);if(i)chest.add(g);stars.push(g);}

 // Planar facets are separated at the corners so the parcel reads as ice
 // from either the opening close-up or the forward shot when it breaks.
 const ice=group(root,'Auction ice');ice.position.z=centerZ;
 const slab=part(ice,'Faceted ice',({flat,cut})=>{
  const ring=(h,r)=>[[-1.08,-.68],[-.83,-.89],[.8,-.89],[1.08,-.62],[1.08,.62],[.876,.885],[-.834,.885],[-1.08,.68]].map(([x,z])=>[x*r,h,z*r]);
  const bands=[ring(.018,.925),ring(.188,1),ring(1.724,1),ring(1.93,.87)];
  for(let i=0;i<8;i++){
   const k=(i+1)%8;
   for(let j=0;j<3;j++){
    const a=bands[j],b=bands[j+1];
    flat([0x55bed4,0x87cdda,0xc1f4ff][j],a[i],a[k],b[k]);
    flat([0x3b809d,0xaee5ed,0xeffdff][j],a[i],b[k],b[i]);
   }
   flat(0xc5f7ff,bands[3][i],bands[3][k],[0,1.94,0]);
   cut(0xdef5f8,.85*cos(i),.088,.791*sin(i),.234,.165,.187,i);
  }
 });
 slab.material=new T.MeshStandardMaterial({vertexColors:true,roughness:.23,transparent:true,opacity:.81,depthWrite:false,side:T.DoubleSide});
 const sticker=part(ice,'Auction seal',({box,flat,ball,dot})=>{
  box(blue,0,0,0,.671,.366,.041);box(gold,0,0,.024,.622,.325,.033);
  ball(red,.058,0,.048,.17,.088,.013);dot(ivory,.154,.017,.061,.024);
  flat(red,[-.222,.084,.06],[-.222,-.084,.06],[-.081,0,.06]);
 });sticker.position.set(-.406,1.418,.905);sticker.rotation.z=.144;
 const cracks=[];
 for(let j=0;j<7;j++){
  const a=tau*j/7+.038;
  const crack=part(ice,'Fissure',({tube})=>{
   const pt=(r,u)=>[cos(a)*r-sin(a)*u,sin(a)*r+cos(a)*u,.003];
   const line=[pt(0,0),pt(.273,.034),pt(.427,-.087),pt(.546,.012),pt(.787,-.022)];
   for(let k=1;k<line.length;k++)tube(k%2?0x24738b:0x1e4f6a,line[k-1],line[k],.024-k*.003);
   tube(0xf2fffc,line[2],pt(.59,-.218),.015);
  },false);
  crack.position.set(.046,.928,.896);cracks.push(crack);
 }
 const debris=[],chip=part(root,'Ice splinter',({cut})=>cut(0x9beaff,0,0,0,1,1,1));
 for(let i=0;i<27;i++){
  const o=i?chip.clone():chip;if(i)root.add(o);
  debris.push(o);
 }
 function fracture(t){
  ice.visible=t<2.31;
  if(ice.visible){
   const shake=ease(1.28,2.29,t);
   ice.position.x=shake*.053*sin(t*53);ice.rotation.z=shake*.025*sin(t*44);
   for(let i=0;i<cracks.length;i++)cracks[i].scale.setScalar(Math.max(.001,ease(1.29+.092*i,1.71+.092*i,t)));
   slab.material.opacity=.835-.215*shake;
  }
  for(let i=0;i<debris.length;i++){
   const o=debris[i],a=i*2.39996,f=t-2.3;
   o.visible=f>=0&&f<3.27;if(!o.visible)continue;
   const h=(.53+(i%4)*.264)+(2.77+(i%5)*.46)*f-6.12*f*f,
         damp=ease(3.27,1.72,f), r=.57+(.84+i%8*.223)*ease(0,1.44,f),
         size=(.081+(i%6)*.035)*damp;
   o.position.set(cos(a)*r,Math.max(size*.303,h),centerZ+sin(a)*r);
   o.rotation.set(.91*i+f*4.1*clamp(1.11-f),a+f,i*.053);
   o.scale.set(size,1.54*size,size*.61);
  }
 }
 // Keep the rod attached to the local camera, not to the deck. In a
 // pull window, the leader visibly slackens; pulling snaps it straight.
 const rod=part(root,'Gaff rod',({tube,tip,ball})=>{
  tube(blue,[.22,-.386,-.284],[.26,-.292,-.568],.025);
  tube(gold,[.26,-.292,-.568],[.266,-.278,-.604],.026);
  tip(blue,[.266,-.278,-.604],[.32,-.15,-.938],.023);
  ball(gold,.32,-.15,-.938,.014);
 });
 const strip=new T.BufferGeometry(),points=new T.Float32BufferAttribute(new Float32Array(13*2*3),3),ix=[];
 for(let j=0;j<24;j+=2)ix.push(j,j+1,j+2,j+2,j+1,j+3);
 strip.setAttribute('position',points);strip.setIndex(ix);
 const line=new T.Mesh(strip,new T.MeshBasicMaterial({color:0xefca8b,side:T.DoubleSide}));
 line.name='Reel leader';line.frustumCulled=false;root.add(line);
 const side=new T.Vector3(),horiz=new T.Vector3();
 const hook=part(root,'Hook',({tube,tip,ball})=>{
  ball(0xffda5b,0,.098,0,.068);tube(ivory,[0,.092,0],[0,-.097,0],.024);
  tube(ivory,[0,-.097,0],[.108,-.09,0],.022);tip(ivory,[.108,-.09,0],[.093,.032,0],.025);
 },false);
 const foam=group(root,'Sea splash');
 const droplets=[];
 for(let i=0;i<21;i++){
  const u=chip.clone();u.name='Spray';foam.add(u);droplets.push(u);
 }
 const spray=part(foam,'Sea foam',({dot})=>{
  for(let i=0;i<16;i++)dot(i%2?0xabf9ff:0x72bbca,cos(i*tau/16),0,sin(i*tau/16),.24,.184,.24);
 },false);

 function bridge(obj,a,b,width){
  obj.position.copy(a).lerp(b,.5);v.subVectors(b,a);
  obj.scale.set(width,v.length(),width);obj.quaternion.setFromUnitVectors(up,v.normalize());
 }
 const a=new T.Vector3(),b=new T.Vector3();
 let lastPull=-1,stroke=-10;
 function animate(e,camera){
  const intro=e.stage==='intro',play=e.stage==='play',resolving=!intro&&!play,win=e.stage==='win',
    t=e.time-crabPrelude,age=resolving?e.age:0,run=intro?0:play?e.age:Math.max(0,e.time-e.age-timings.crab.intro),
    rescued=win?(e.choice==='arrow'?0:1):-1,selected=e.choice==='arrow'?0:e.choice==='fish'?1:-1;
  if(!play||!e.pulls){lastPull=-1;stroke=-10;}
  else if(e.pulls!==lastPull){stroke=t;lastPull=e.pulls;}
  const emerge=ease(2.26,2.64,t),snatch=ease(4.16,4.89,t),roam=ease(4.79,5.76,t),
    panic=run*tau/1.58,lag=run*1.83,walk=roam*(1-ease(0,1.54,age)),jump=clamp((age-.38)/2.04),
    jumpSide=rescued===1?-1:1,leave=ease(.26,2.27,age),rise=sin(PI*jump)*1.32-3.62*ease(.655,1,jump),
    startX=.712*sin(panic)+.264*sin(lag),startZ=centerZ-.535*sin(run*2.54);
  const cx=mix(startX,jumpSide*5.01,leave),cz=mix(startZ,-1.634,leave),
    pull=.24*sin(PI*clamp((t-stroke)/.39));
  fracture(t);
  runner.visible=t>=2.23&&age<2.44;
  runner.position.set(cx,rise,cz);
  runner.rotation.y=walk*.125*sin(lag)-jumpSide*.62*leave;
  runner.rotation.z=jumpSide*jump*.82;
  runner.scale.setScalar(.27+.73*emerge);
  const bob=.045*sin(t*11)+.04*walk*sin(t*21);
  body.position.set(0,.792+bob+.524*sin(PI*emerge)+.096*sin(snatch*PI),0);
  body.rotation.set(.075*sin(t*6.3),.074*sin(t*4.1),.066*cos(t*5.87)+pull*.48);
  shadow.visible=age<.72;
  for(const {g,j,sign} of legs){
   const beat=18*t+j*2.04+sign*PI/2;
   g.position.y=.62+(walk+.26)*Math.max(0,sin(beat))*.109;
   g.rotation.y=.114*sin(beat)*(.56+walk);g.rotation.z=sign*(.082*cos(beat)+.152*sin(PI*jump));
  }
  const grab=ease(3.44,4.19,t),clampDown=ease(4.11,4.34,t);
  runner.updateMatrix();
  for(let i=0;i<2;i++){
   const {sign,arm,wrist,elbow}=claws[i],haul=catchables[i],choice=i===selected;
   const free=i===rescued?ease(.061,1.23,age):0;
   const threat=sin(PI*ease(2.28,4.05,t));
   const reach=sign*(1.072+.405*grab-.135*snatch+.145*threat),
    lift=(i?.94:.584)*snatch, swing=snatch*(.075*sin(t*8+sign)+.034*cos(t*14))+pull*(choice?1:0),
    armY=mix(.826+.226*sin(t*7)+.682*threat,.183,grab)+lift+swing+free*.07;
   arm.position.set(reach,armY,.519+.57*grab+.21*sin(t*3.6+sign)*roam+.181*threat);
   arm.rotation.z=sign*.217*threat;
   wrist.rotation.z=sign*mix(-.796-.412*sin(12*t+sign),.104,clampDown*(1-free));
   bridge(elbow,a.set(sign*.59,.63+bob,.31),arm.position,1);
   a.set(sign*1.477,.006,centerZ+1.089);
   b.copy(arm.position);b.y-=.139;
   a.lerp(b.applyMatrix4(runner.matrix),clampDown);
   // The third pull actually detaches only the chosen object. Its trajectory
   // is independent of the escaping crab after the claw re-opens.
   const toss=sin(PI*free),towardDeck=ease(.31,1.4,age);
   if(i===rescued){
    a.lerp(b.set(-.21,.041,-.426),free);a.y+=.728*toss;
    a.y+=.099*Math.abs(sin(17*(age-1.23)))*ease(1.73,1.23,age)*free;
   }
   haul.visible=i===rescued||runner.visible||intro;
   haul.position.copy(a);
   haul.rotation.set(-.035*snatch+.164*toss,sign*-.114+.086*snatch*sin(t*5.6)+toss*.64,
    (.091*sin(t*8+sign)+jumpSide*.526*jump)*snatch*(1-free)+toss*sign*.32);
   if(i===rescued)haul.rotation.y*=1-towardDeck;
  }
  const inspect=ease(-2.7,-.24,t), stepF=Math.sin(inspect*Math.PI*5),
    recoil=ease(1.26,2.31,t), dragged=ease(3.50,4.17,t);
  deckArrow.visible=intro&&dragged<1;arrow.visible=!intro||dragged>=1;
  if(deckArrow.visible){
   const around=ease(-2.7,-1.21,t),close=ease(-2.4,-.24,t);
   deckArrow.position.set(mix(-1.28,-1.76,around)-recoil*.24,.060*Math.abs(stepF)*(1-recoil),
    mix(-.76,centerZ+.76,close));
   deckArrow.rotation.set(.21*ease(-1.12,-.53,t)-.28*recoil, mix(2.85,1.92,close),.085*stepF*(1-recoil));
   deckArrow.position.lerp(b.copy(basket.position).add(v.set(-.088,.066,0)),dragged);
   deckArrow.position.y+=.545*sin(PI*dragged);deckArrow.rotation.y=mix(deckArrow.rotation.y,0,dragged);
   deckArrow.scale.setScalar(mix(1,.86,dragged));
  }
  arrow.rotation.z=.083*sin(t*8.2)+.158*snatch*sin(t*12)*(1-ease(1.27,2.45,age));
  arrow.rotation.y=.395*ease(4.03,2.3,t)+.132*cos(t*4.82);
  arrow.position.y=.066+.077*snatch*Math.abs(sin(t*7.65));
  tuna.rotation.z=.16+.15*sin(t*6.84);tuna.rotation.y=.139*sin(t*7.7);
  for(let i=0;i<stars.length;i++)stars[i].scale.setScalar(.12+Math.pow(Math.max(0,cos(t*5.3+i*1.55)),4)*1.38);
  foam.visible=age>=2.15;
  if(foam.visible){
   foam.position.set(jumpSide*4.75,-.797,-1.64);
   const f=age-2.15;
   const melt=ease(1.44,.71,f);
   spray.scale.set(.531+1.44*f,.955*melt,.531+1.44*f);spray.visible=melt>.008;
   for(let i=0;i<droplets.length;i++){
    const d=droplets[i],a=i*2.4,r=f*(1.92+i%4*.38),h=(4.6+.64*(i%4))*f-6.23*f*f;
    d.position.set(cos(a)*r,h,sin(a)*r);
    d.scale.set(.077,.267+.09*(i%3),.079);d.rotation.z=.584*sin(a);d.visible=h>-.26;
   }
  }
  // A push in on the auction tag; recoil on the crack, then a steady view
  // with each prize directly above the corresponding left/right action.
  const close=intro?1-ease(1.98,2.7,t):0,orb=intro?1-ease(.2,2.86,t):0,
    shock=sin(PI*emerge)*.105+sin(PI*clampDown)*.039,
    chase=walk*.34,follow=ease(.55,2.36,age),focus=win?ease(1.39,2.79,age):0,
    leap=sin(PI*jump),showSplash=win?.47*ease(.45,1.76,age)*(1-focus):follow,
    zoom=Math.max(0,1.62/camera.aspect-1);
  camera.position.set(-1.02*orb+startX*chase+showSplash*jumpSide*1.11+shock*sin(63*t),
    1.848+.321*orb+.132*walk*cos(lag)+showSplash*1.13+shock*sin(41*t)+leap*.418,
    // Stay ahead of the wheelhouse even on a 4:3 landscape display.
    Math.min(2.43,2.05-1.168*close+walk*(startZ-centerZ)*.498+zoom*2.28+leap*.32));
  look.set(startX*chase+showSplash*jumpSide*4.42-focus*.21,
    1.121+.064*walk-.115*close+showSplash*(win?.311:-1.57)+focus*(rescued===0?-.31:-.61)+leap*(win?.572:1.52),
    centerZ+.47+.32*close+walk*(startZ-centerZ)*.548+focus*1.65);
  if(t<0){
   const reveal=ease(-.65,0,t);
   camera.position.lerp(a.set(-.30,1.77,2.38),1-reveal);
   look.lerp(b.set(mix(-.59,-.79,inspect),1.02,centerZ+.20),1-reveal);
  }
  camera.quaternion.setFromRotationMatrix(rot.lookAt(camera.position,look,up));
  camera.updateWorldMatrix(true,false);
  rod.visible=line.visible=hook.visible=selected!==-1&&(play||win&&age<1.19||resolving&&age<.19);
  if(line.visible){
   const object=catchables[selected],on=play&&e.open;
   a.set(.006,selected===0?.56:.286,selected===0?.531:.401).applyQuaternion(object.quaternion).add(object.position);
   hook.position.copy(a);hook.scale.setScalar(on?1.34:1);
   rod.position.copy(camera.position);rod.quaternion.copy(camera.quaternion);
   rod.rotateX((on?-.066:0)+pull*.39+.114*sin(PI*clamp(age/.62)));
   b.set(.32,-.15,-.938).applyQuaternion(rod.quaternion).add(rod.position);
   // Build a camera-facing ribbon in place. One buffer is reused even
   // when the tether changes sides or the phone drops animation frames.
   side.crossVectors(v.subVectors(b,a),horiz.subVectors(camera.position,a));
   side.normalize().multiplyScalar(on?.013:.007);
   const slack=on?.282+.089*sin(t*9.8):.032;
   for(let j=0;j<=12;j++){
    const f=j/12,g=1-.73*f;
    v.copy(a).lerp(b,f);v.y-=slack*4*f*(1-f);
    for(let k=0;k<2;k++){
     const d=k?g:-g;
     points.setXYZ(2*j+k,v.x+d*side.x,v.y+d*side.y,v.z+d*side.z);
    }
   }
   points.needsUpdate=true;line.material.color.set(on?0xfffa61:0xe5c998);
  }
  root.updateWorldMatrix(true,true);
 }
 return {root,animate};
}

export function createCrabView(T,{boat,camera,actors}){
 let art=null,active=false;
 const saved=new Map(),home=camera.position.clone(),homeQ=camera.quaternion.clone(),
       last=camera.position.clone(),lastQ=camera.quaternion.clone();
 function reset(){
  if(!active)return;
  active=false;art.root.visible=false;art.root.removeFromParent();
  for(const [o,visible] of saved)o.visible=visible;
  saved.clear();
  // Do not undo the normal FPS update if it ran before the event ended.
  if(camera.position.equals(last)&&camera.quaternion.equals(lastQ)){
   camera.position.copy(home);camera.quaternion.copy(homeQ);camera.updateWorldMatrix(true,false);
  }
 }
 function step(event,dt){
  if(event?.kind!=='crab'){reset();return;}
  if(!active){
   art??=assembly(T,boat,actors);
   if(!art.root.parent)boat.add(art.root);
   home.copy(camera.position);homeQ.copy(camera.quaternion);
   active=art.root.visible=true;
   // Hide only the model. Deck actor visibility can still be owned by the
   // game's roster (a lost passenger must never flicker back into view).
   for(const id of ['arrow','nu','suzuki','ondas']){
    const m=actors?.[id]?.children?.[0];if(m)saved.set(m,m.visible);
   }
  }
  for(const m of saved.keys())m.visible=false;
  art.animate(event,camera);
  last.copy(camera.position);lastQ.copy(camera.quaternion);
 }
 return {step,reset};
}
