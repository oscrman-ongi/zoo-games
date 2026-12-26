// The course behind the casino: a floodlit straight made to be filmed from the
// side. Whatever is near the lens or in the stands is reused as the camera
// passes, so the whole length costs no more than one screenful.
import {T,PI,TAU,vec,group,mesh,mat,light,box,plane,ball,cyl,ring,rod,gold,brass,ivory,black,red,darkwood,bulb} from './sculpt.mjs';
import {marks} from './seatmates.mjs';
import {openMouth} from './boss.mjs';
import {noise,board,set,frontDoor,rainfall,troupe,soft,fireworks} from './sets.mjs';
import {shower} from './stage.mjs';
import {shadows} from './world.mjs';
import {runners} from './race-rules.mjs';
import {raceShow} from './race-show.mjs';
const {sin,cos,abs,max,ceil,floor}=Math;
// The leader covers LEN metres; the gaps behind are drawn at SPREAD a lap, so a
// fast course still keeps the field in one picture.
export const LEN=128,SPREAD=40,GAP=1.12,laneX=i=>(i-2)*GAP,scale={ondas:1.05,arrow:1.05,garu:1.07,kumo:.78,nu:1.03};
const HALF=GAP*2.5,WRAP=34;
// A round head with a pair of ears, as one geometry: the whole crowd is animals.
function eared(){const parts=[new T.SphereGeometry(.27,12,10)];for(const q of [-1,1]){const e=new T.SphereGeometry(.105,8,6);e.translate(0,.25,q*.18);parts.push(e)}const pos=[],nor=[],idx=[];for(const g of parts){const n=pos.length/3;pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);for(const i of g.index.array)idx.push(i+n)}return new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pos,3)).setAttribute('normal',new T.Float32BufferAttribute(nor,3)).setIndex(idx)}
export const signs=[['なめんな建設','家も人生も、基礎から','#1d5a38'],['オンダス金融','貸す。必ず返せ','#1c2f6b'],['ペロ氏のプリン','本日もふたつ','#b8741a'],['もくもくソーダ','怒ると噴き出す','#1f7f9c'],['論理の館','入口は出口ではない','#6b2a86'],['ガルおじ灰皿店','投げても割れない','#8c1020'],['ヌー引越センター','近道いたします','#6a4b22']];
export function buildTrack(getWorld,course,tint){
 const wetGround=course==='rain'||course==='mud',S=set(course==='rain'?0x10172c:0x120a34,course==='rain'?0x1a2440:0x2a1450,.012),{scene}=S;
 S.key.intensity=2.1;S.fill.intensity=1.0;S.key.color.setHex(0xfff2dc);S.rim.color.setHex(0xff7ac8);S.rim.intensity=1.2;Object.assign(S.key.shadow.camera,{left:-9,right:9,top:8,bottom:-8});S.key.shadow.camera.updateProjectionMatrix();
 const mid=LEN/2,full=LEN+60,many=(geo,m,list)=>{const o=new T.InstancedMesh(geo,m,list.length),M=new T.Matrix4();list.forEach(([x,y,z],i)=>o.setMatrixAt(i,M.makeTranslation(x,y,z)));o.frustumCulled=false;scene.add(o);return o};
 plane(scene,mat(course==='mud'?0x563521:course==='rain'?0x5e4236:0x94563c,wetGround?.42:.95),0,.012,mid,HALF*2+.7,full,true).receiveShadow=true;
 plane(scene,mat(0x2f7a4a,.95),0,.004,mid,60,full,true).receiveShadow=true;
 // Mown stripes of turf in front, and hoof-raked bars on the track, to read the speed by.
 many(new T.BoxGeometry(7.2,.01,2),mat(0x3a9058,.95),[...Array(ceil(full/4)).keys()].map(i=>[-7.1,.006,-28+i*4]));
 many(new T.BoxGeometry(HALF*2+.6,.006,.5),mat(course==='mud'?0x4a2c1a:course==='rain'?0x523829:0x864b33,.95),[...Array(ceil(full/2)).keys()].map(i=>[0,.013,-28+i*2]));
 for(let i=1;i<5;i++)box(scene,ivory,(i-2.5)*GAP,.021,mid,.03,.006,full);
 const near=-HALF-.5,far=HALF+.5,posts=[...Array(ceil(full/2.4)).keys()].map(i=>-28+i*2.4);
 box(scene,ivory,near,.5,mid,.08,.08,full);box(scene,ivory,far,.95,mid,.09,.09,full);box(scene,red,far,.6,mid,.05,.07,full);
 many(new T.CylinderGeometry(.04,.05,.5,8),ivory,posts.map(z=>[near,.25,z]));many(new T.CylinderGeometry(.045,.055,.95,8),ivory,posts.map(z=>[far,.47,z]));
 signs.concat(signs).concat(signs).forEach(([a,b,bg],i)=>{const z=-9+i*7.4;if(z<LEN+20)board(scene,a+'\n'+b,far+.55,.78,z,6.9,1.35,{bg,ink:'#fff6da',edge:'#ffe08a',size:.62,glow:.38}).rotation.y=-PI/2});
 // The grandstand.
 const rows=7,stepX=i=>5.0+i*.88,stepY=i=>.55+i*.6;for(let r=0;r<rows;r++)box(scene,mat(0x4a2148,.85),stepX(r),stepY(r)/2,mid,.88,stepY(r),full);
 box(scene,mat(0x2a1038,.8),11.4,5,mid,.4,10,full);box(scene,mat(0x8c1f4a,.6),9.0,7.7,mid,5.4,.22,full);box(scene,gold,6.3,7.6,mid,.12,.36,full);
 many(new T.SphereGeometry(.11,10,8),bulb,[...Array(ceil(full/1.1)).keys()].map(i=>[6.2,7.35,-28+i*1.1]));
 for(let i=0;i<9;i++){const z=-6+i*17;cyl(scene,brass,6.4,3.7,z,.1,7.5,.1);const b=board(scene,['動物ダービー','ZOO DERBY','満員御礼'][i%3],6.15,6.5,z+8.5,6.6,1.25,{bg:['#c0143c','#321a86','#b56a10'][i%3],glow:.6});b.rotation.y=-PI/2}
 const N=rows*46,heads=new T.InstancedMesh(eared(),new T.MeshStandardMaterial({roughness:.7}),N),bodies=new T.InstancedMesh(new T.CylinderGeometry(.2,.31,.62,10),new T.MeshStandardMaterial({roughness:.8}),N),sticks=new T.InstancedMesh(new T.BoxGeometry(.05,.42,.05),new T.MeshBasicMaterial({color:0xffffff}),N),C=new T.Color(),fans=[];
 for(let i=0;i<N;i++){const r=i%rows;fans.push([stepX(r),stepY(r)+.31,((i/rows)|0)*(WRAP/46)+.3*noise(i)]);heads.setColorAt(i,C.setHex([0xd98a4a,0xf2ead8,0x8a6a52,0xb9b4c4,0xf0b45c,0x6e5548,0xe8a0a8][floor(7*noise(i+3))]));bodies.setColorAt(i,C.setHSL(noise(i+11),.7,.48));sticks.setColorAt(i,C.setHSL([.93,.13,.5,.33,.78][i%5],1,.6).multiplyScalar(1.7))}
 for(const o of [heads,bodies,sticks]){o.frustumCulled=false;scene.add(o)}
 // A hedge with flowers slides by right under the lens.
 box(scene,mat(0x1d5c36,.95),-5.25,.13,mid,.8,.26,full);
 const B=200,beds=new T.InstancedMesh(new T.IcosahedronGeometry(.1,1),new T.MeshStandardMaterial({roughness:.8}),B);for(let i=0;i<B;i++)beds.setColorAt(i,C.setHSL([.95,.14,.9,.0,.12][i%5],i%5===3?0:.85,i%5===3?.92:.6));beds.frustumCulled=false;scene.add(beds);
 frontDoor(scene,-11.5);
 // The starting gate: five stalls whose doors spring open together.
 const stalls=group(scene),doors=[],green=mat(0x1b6b4c,.5,.2);for(let i=0;i<=5;i++){const x=(i-2.5)*GAP;for(const z of [-1.15,.45])box(stalls,green,x,1.05,z,.08,2.1,.1);for(const y of [.45,1.0])box(stalls,ivory,x,y,-.35,.05,.07,1.6);cyl(stalls,ivory,x,2.2,.5,.05,.3)}
 box(stalls,green,0,2.2,-.1,HALF*2+.1,.34,.4);for(let i=0;i<5;i++){board(stalls,String(i+1),laneX(i),2.22,.115,.42,.32,{bg:'#fff6da',ink:'#7c1020',edge:''});for(const s of [-1,1]){const j=group(stalls,laneX(i)+s*GAP*.47,0,.52);box(j,mat(0xf3c33d,.45),-s*GAP*.23,.62,0,GAP*.44,.75,.05,.02);doors.push([j,s])}}
 for(const [n,p] of [['800',1/3],['400',2/3],['200',5/6]]){const g=group(scene,far+.12,0,LEN*p);cyl(g,ivory,0,1.4,0,.06,2.8,.06);ball(g,red,0,2.95,0,.16);board(g,'残り\n'+n,-.05,2.2,0,.95,.95,{bg:'#fff6da',ink:'#b0122a',edge:'#b0122a'}).rotation.y=-PI/2}
 // The winning post, dressed for the side view as well as the front.
 const goal=group(scene,0,0,LEN);for(const x of [far+.2]){cyl(goal,red,x,2.3,0,.16,4.6,.16);ball(goal,gold,x,4.75,0,.3)}
 const post=board(goal,'ゴール',far-.02,3.5,0,2.9,1.25,{bg:'#e0142f',glow:.6});post.rotation.y=-PI/2;box(goal,light(0xffe9a8,1.6),0,.03,0,HALF*2+.6,.012,.06);
 for(let i=0;i<22;i++)for(let j=0;j<4;j++)box(goal,(i+j)%2?ivory:black,(i-10.5)*.27,.024,(j-1.5)*.27,.27,.01,.27);
 const ribbon=box(goal,light(0xff3158,1.3),0,1.0,0,HALF*2,.09,.02);
 // Floodlights, beams and the sky.
 for(let i=0;i<8;i++){const g=group(scene,12.6,0,-4+i*21);cyl(g,black,0,6,0,.14,12,.2);for(let k=0;k<6;k++)ball(g,light(0xfff6dc,2.4),-.35,11.2+.55*(k/3|0),(k%3-1)*.6,.2,.2,.2,10)}
 const beams=Array.from({length:7},(_,i)=>{const m=new T.Mesh(new T.ConeGeometry(1.5,17,20,1,true),new T.MeshBasicMaterial({color:[0xff4f8b,0xffd34a,0x4fd8ff,0xa06bff][i%4],transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false}));m.geometry.translate(0,-8.5,0);m.rotation.z=PI;const g=group(scene);g.add(m);m.raycast=()=>{};return {g,m}});
 const pts=[];for(let i=0;i<260;i++)pts.push(30+6*noise(i),5+24*noise(i+400),(noise(i+800)-.5)*70);const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(pts,3)),new T.PointsMaterial({color:0xfff6da,size:.13,fog:false}));stars.frustumCulled=false;scene.add(stars);
 const sky=group(scene);sky.rotation.y=-PI/2;sky.scale.setScalar(2.6);const bang=fireworks(sky);
 const cast=troupe(scene,getWorld),men={};
 runners.forEach((id,i)=>{const m=cast(id,laneX(i),0,0,scale[id]);men[id]=m;m.skin=[];m.root.traverse(o=>{if(!o.isMesh||!o.material?.color)return;const c=o.material.clone();c.onBeforeCompile=o.material.onBeforeCompile;o.material=c;m.skin.push([c,c.color.clone()])});if(id==='garu')m.shout=openMouth(m.a);m.sign=marks(scene);m.sign.root.scale.setScalar(1.15);m.sign.root.visible=false;
  const s=mesh(scene,new T.CircleGeometry(.46,24),new T.MeshBasicMaterial({color:0,transparent:true,opacity:.36,depthWrite:false}),laneX(i),.03,0);s.rotation.x=-PI/2;m.shade=s;
  const r=ring(scene,light(0xffd45c),laneX(i),.045,0,.62,.035,40);r.visible=false;m.halo=r;
  m.dust=Array.from({length:5},()=>{const o=new T.Sprite(new T.SpriteMaterial({map:soft(),color:wetGround?0xb8c4d8:0xf0cda0,transparent:true,depthWrite:false}));o.visible=false;scene.add(o);return o})});
 const ina=cast('ina',0,0,-PI/2+.35,1.05);const cart=group(scene);box(cart,mat(0x8c1020,.4),0,.24,0,.8,.12,.8,.04);for(const x of [-.32,.32])for(const z of [-.32,.32])cyl(cart,black,x,.12,z,.12,.07).rotation.z=PI/2;
 const card=box(cart,mat(0xe3122f,.4),-.2,1.75,.48,.03,.46,.34);box(card,gold,0,-.85,0,.03,1.3,.03);
 for(const [id,x,z,ry] of [['yoshio',4.35,5.2,-1.2],['pero',4.35,LEN-1.6,-1.4],['suzuki',4.35,LEN+2.4,-1.8]])men['fan'+id]=cast(id,x,z,ry,1.05,.1);
 const tray=group(scene);cyl(tray,mat(0x9fd3e6,.08,.25,{transparent:true,opacity:.85}),0,0,0,.24,.1,.28,8);tray.visible=false;
 const peel=group(scene);for(let i=0;i<4;i++){const a=i*PI/2+.4;rod(peel,mat(0xffd52e,.5),[0,.12,0],[.24*cos(a),.03,.24*sin(a)],.045)}ball(peel,mat(0xfff0a0,.6),0,.14,0,.06);peel.visible=false;
 const purse=group(scene,0,2.6,0);purse.scale.setScalar(.5);const rain=shower(purse),drops=group(scene),wet=rainfall(drops,240);drops.visible=course==='rain';
 const lob=group(scene);cyl(lob,red,0,0,0,.14,.05);cyl(lob,gold,0,0,0,.085,.055);lob.visible=false;
 const streaks=Array.from({length:22},()=>{const o=box(scene,new T.MeshBasicMaterial({color:0xe8f0ff,transparent:true,opacity:.5}),0,0,0,.014,.014,2.2);o.castShadow=false;return o});
 const paper=new T.InstancedMesh(new T.PlaneGeometry(.11,.16),new T.MeshBasicMaterial({side:T.DoubleSide}),190);for(let i=0;i<190;i++)paper.setColorAt(i,C.setHSL(noise(i),.95,.62));paper.frustumCulled=false;paper.visible=false;scene.add(paper);
 const show=raceShow(scene,{half:HALF,length:LEN,colors:runners.map(r=>tint[r]),far:far+.22,near:near-.35});
 shadows(scene);const M=new T.Matrix4(),Q=new T.Quaternion(),P=vec(),K=vec(1,1,1),E=new T.Euler(),wrap=(z,c,w)=>z+w*ceil((c-w/2-z)/w);
 return {...S,show,lob,pour(){drops.visible=true},men,ina,cart,card,tray,peel,purse,rain,ribbon,
  open(k){for(const [j,s] of doors)j.rotation.y=s*2.0*k},
  // One call keeps everything that is not a runner alive around the camera.
  air(t,zc,{noiseUp=0,speed=0,wind=false,show=0,party=-1,still=false,front=null,surge=0}){
   for(let i=0;i<N;i++){const [x,y,b]=fans[i],z=wrap(b,zc,WRAP),h=still?0:.24*noiseUp*max(0,sin(t*(7+2*noise(i))+i*1.7))+(still?0:surge*.6*max(0,sin(z*.37-t*5.2))**6),a=still?.2:.55*sin(t*6+z*.5)*min1(noiseUp);
    heads.setMatrixAt(i,M.makeTranslation(x,y+h+.52,z));bodies.setMatrixAt(i,M.makeTranslation(x,y+h,z));sticks.setMatrixAt(i,M.compose(P.set(x-.26,y+h+.5,z+.33+.2*sin(a)),Q.setFromEuler(E.set(a,0,0)),K))}
   heads.instanceMatrix.needsUpdate=bodies.instanceMatrix.needsUpdate=sticks.instanceMatrix.needsUpdate=true;
   for(let i=0;i<B;i++)beds.setMatrixAt(i,M.makeTranslation(-4.95-.6*noise(i),.27+.05*noise(i+4),wrap(i*.14,zc,28)));beds.instanceMatrix.needsUpdate=true;
   stars.position.z=zc;drops.position.z=zc-2;if(drops.visible)wet(t);const ahead=front!==null;sky.position.set(ahead?0:24,ahead?1.5:3,ahead?front:zc);sky.rotation.y=ahead?0:-PI/2;sky.scale.setScalar(ahead?1.7+.05*abs(front-zc):2.8);bang(show>0?t%60:-1);
   beams.forEach(({g,m},i)=>{g.position.set(ahead?(i-3)*2.2:4.55,1,ahead?front+1:zc+(i-3)*3.4);g.rotation.set(.38*sin(t*1.3+i*1.4),0,.28*sin(t*.9+i));m.material.opacity=still?.05:.05+.17*show});
   streaks.forEach((s,i)=>{s.visible=!still&&(wind||speed>0);s.material.opacity=wind?.55:.5*speed;const u=(t*(wind?1.2:2.6)+noise(i))%1;s.position.set(-3.6+7*noise(i+5),.3+3.4*noise(i+9),zc+(wind?1:-1)*(u-.5)*24)});
   paper.visible=party>=0&&party<9;if(paper.visible){for(let i=0;i<190;i++){const v=.7+.7*noise(i+30),y=7.5-((party*v+4*noise(i+70))%7.5)+(party<1?3*(1-party):0);paper.setMatrixAt(i,M.compose(P.set(-3.5+7.5*noise(i),y,zc-5+10*noise(i+50)),Q.setFromEuler(E.set(t*3*v+i,t*2+i,i)),K))}paper.instanceMatrix.needsUpdate=true}
  }}
}
const min1=v=>Math.min(1,v);
