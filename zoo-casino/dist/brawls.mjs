// Little scenes the crowd plays after the ball lands. They are chosen from the
// finished result only, so nothing here can hint at or change an outcome.
import {T,PI,TAU,vec,group,mat,light,box,ball,cyl,ring,polygon,gold,ivory,makeActor,setActor} from './sculpt.mjs';
import {R,clamp,toColor} from './rules.mjs';
const {sin,cos,abs,max,min,sqrt,exp}=Math,land=R.spinDuration;
const smooth=(t,a=0,b=1)=>{t=clamp((t-a)/(b-a));return t*t*(3-2*t)},bump=(u,a,b)=>sin(PI*clamp((u-a)/(b-a)));
export const extra=1.75; // seconds added to the film for a scene
// Least recently seen first, so the same round never repeats back to back.
const order=['shake','brawl','rage'].sort(()=>Math.random()-.5).concat('calm'),picked=new WeakMap();
export function plan(d){
 const r=d.state?.result;if(d.kind!=='rl'||d.demo||d.reduced||!r)return null;
 if(d.act!==undefined)return d.act;
 if(picked.has(r))return picked.get(r);
 const rival=toColor(d.rl.target)===(d.rl.rival||'black'),straight=d.rl.bets.some(b=>String(b.k)===String(d.rl.target));
 const can=straight?['calm']:[...rival?[]:['shake','brawl'],...r.net<0?['rage']:[],'calm'];
 const name=order.find(a=>can.includes(a));
 if(can.length>1){order.splice(order.indexOf(name),1);order.push(name)}
 picked.set(r,name==='calm'?null:name);return picked.get(r)
}
// What is said, and when, in seconds after landing.
export const script={
 shake:[[1.1,2.6,'オンダス','クソ！ てめぇが騒ぐから外れたじゃねぇか！','ondas'],[2.65,4.2,'矢印','ぎょえええ！ 何すんやー！','arrow']],
 brawl:[[.8,2.7,'オンダス','クソ！ この店、絶対イカサマしてやがる','ondas'],[2.8,4.2,'鈴木','……お客様、大丈夫でございますか。私の方は','suzuki']],
 rage:[[1.2,2.45,'雲おじ','もくもく……','kumo'],[2.5,4.2,'雲おじ','もう、怒ったよ！！','kumo']]
};
export const hits=[1.42,1.92,2.52]; // the three punches
export const shake=u=>(u-1.12)*TAU*2.55;
const Y=vec(0,1,0);
function limb(p,m,r,top=r){
 const g=cyl(p,m,0,0,0,r,1,top,18),v=vec();
 return (a,b)=>{g.position.lerpVectors(a,b,.5);v.subVectors(b,a);g.scale.y=max(.001,v.length());g.quaternion.setFromUnitVectors(Y,v.normalize())}
}
export function brawls(scene,guests){
 const {ondas,arrow,kumo}=guests,root=group(scene),fur=mat(0xb87240,.6),navy=mat(0x3d4d78,.6),dark=mat(0x2a120e,.6);
 // Ondas's own sleeves are moulded in a fixed pose; these reach out instead.
 const reach=group(root),arms=[-1,1].map(side=>{
  const g=group(reach),upper=limb(g,navy,.118,.105),lower=limb(g,navy,.105,.09),cap=ball(g,navy,0,0,0,.12),joint=ball(g,navy,0,0,0,.1),cuff=cyl(g,ivory,0,0,0,.088,.045,.088,20),fist=group(g);
  ball(fist,fur,0,0,0,.115,.105,.115);for(let i=0;i<4;i++)ball(fist,fur,(i-1.5)*.05,.022,.082,.034,.05,.05,12);ball(fist,fur,-side*.09,-.01,.035,.04,.045,.06,12);
  const a=vec(),e=vec(),n=vec(),pole=vec(),L=.26;
  return target=>{
   a.copy(ondas.body.localToWorld(vec(side*.42,.83-ondas.neck,.12)));cap.position.copy(a);fist.position.copy(target);
   // The arm keeps its length: the fist stops where the elbow locks.
   n.subVectors(target,a);const d=min(n.length(),2*L);n.normalize();target=fist.position.copy(a).addScaledVector(n,d);pole.set(0,-1,0).addScaledVector(n,n.y).normalize();
   e.copy(a).addScaledVector(n,d/2).addScaledVector(pole,sqrt(max(0,L*L-d*d/4)));
   joint.position.copy(e);upper(a,e);const w=vec().copy(target).addScaledVector(vec().subVectors(target,e).normalize(),-.1);lower(e,w);
   cuff.position.copy(w);cuff.quaternion.setFromUnitVectors(Y,vec().subVectors(w,e).normalize());fist.lookAt(vec().copy(target).multiplyScalar(2).sub(e));fist.updateMatrixWorld()
  }
 });
 // Angry brows and a throbbing vein; his face is painted smiling.
 const cross=ondas&&group(ondas.head,0,0,0);
 if(cross){
  for(const s of [-1,1]){const b=box(cross,dark,s*.25,.5,.6,.25,.065,.05,.02);b.rotation.set(-.12,s*.2,s*.42)}
  const vein=group(cross,-.42,.76,.44);vein.rotation.set(-.25,-.5,0);cross.vein=vein;
  for(let i=0;i<4;i++){const g=group(vein);g.rotation.z=i*PI/2+PI/4;for(const s of [-1,1])box(g,light(0xe3122f),s*.035,.075,0,.026,.08,.03,.01).rotation.z=s*-.25}
 }
 const waiter=setActor(scene,makeActor('suzuki'),2.3,-.2,-2.05,-.8,.95),tray=group(root),plate=cyl(tray,gold,0,0,0,.2,.02,.2,32);ring(tray,gold,0,.012,0,.2,.012,32);
 const glass=group(tray,.04,.02,0);cyl(glass,mat(0xff8a4a,.15,0,{transparent:true,opacity:.85}),0,.075,0,.05,.13,.038,18);cyl(glass,ivory,0,.004,0,.04,.008,.04,18);
 // Impact star and circling stars.
 const flat=c=>{const m=new T.MeshBasicMaterial({color:c,side:T.DoubleSide,depthTest:false,transparent:true});return m};
 const spiky=(p,m,n,r,k,z)=>{const v=[[0,0,z]];for(let i=0;i<=2*n;i++){const a=i*PI/n,q=(i%2?k:1)*r;v.push([sin(a)*q,cos(a)*q,z])}const o=polygon(p,m,v);o.renderOrder=9;return o};
 const pow=group(root);spiky(pow,flat(0xd8202c),11,.44,.6,0);spiky(pow,flat(0xffcf3a),11,.36,.58,.002);spiky(pow,flat(0xffffff),11,.2,.6,.004);
 const dizzy=group(root),stars=Array.from({length:5},()=>{const g=group(dizzy);spiky(g,flat(0xffd84a),5,.085,.45,0);return g});
 // Steam, a red lamp and brows for the cloud.
 const steam=group(root),puffs=Array.from({length:18},()=>ball(steam,new T.MeshStandardMaterial({color:0xffffff,roughness:.9,transparent:true}),0,0,0,.12,.12,.12,14));
 const heat=new T.PointLight(0xff3a1c,0,4,1.6);root.add(heat);
 let frown,skin=[],mouth;
 if(kumo){
  frown=group(kumo.head);for(const s of [-1,1]){const b=box(frown,dark,s*.3,1.43,.57,.27,.062,.06,.02);b.rotation.set(-.1,s*.2,s*.45)}
  kumo.head.children.slice(0,1).forEach(o=>{o.material=o.material.clone();skin.push(o.material)});
  // Eyes and smile share one mesh. Lift the smile out so it alone can turn over.
  const o=kumo.head.children[1];
  if(o?.geometry){
   const src=o.geometry.index?o.geometry.toNonIndexed():o.geometry,p=src.attributes.position,part=[[],[]];
   for(let i=0;i<p.count;i+=3){const lip=[0,1,2].every(j=>abs(p.getX(i+j)+.012)<.16);part[lip?1:0].push(i,i+1,i+2)}
   if(part[1].length){
    const cut=ix=>{const g=new T.BufferGeometry();for(const k of ['position','normal']){const a=src.attributes[k];g.setAttribute(k,new T.Float32BufferAttribute(ix.flatMap(i=>[a.getX(i),a.getY(i),a.getZ(i)]),3))}return g};
    const lips=cut(part[1]);lips.computeBoundingBox();const c=lips.boundingBox.getCenter(vec());lips.translate(-c.x,-c.y,-c.z);
    o.geometry=cut(part[0]);mouth=group(kumo.head,c.x,c.y,c.z);mouth.home=c;mouth.add(new T.Mesh(lips,o.material))
   }
  }
 }
 root.traverse(o=>{o.raycast=()=>{}});
 const white=new T.Color(0xffffff),hot=new T.Color(0xc40a12),rest=()=>{
  root.visible=waiter.root.visible=false;if(cross)cross.visible=false;if(frown)frown.visible=false;
  for(const k of ['fist','right','left'])if(ondas?.bones[k])ondas.bones[k].visible=true;
  for(const m of skin){m.color.copy(white);m.emissive.setRGB(0,0,0)}
  if(mouth){mouth.rotation.z=0;mouth.scale.setScalar(1);mouth.position.copy(mouth.home)}if(arrow)arrow.body.scale.setScalar(1);waiter.body.scale.setScalar(1)
 };
 rest();
 function seat(a,k,x,y,z,yaw,hop=0){const p=a.root.position;p.set(p.x+(x-p.x)*k,p.y+(y-p.y)*k+hop*sin(PI*k),p.z+(z-p.z)*k);a.root.rotation.set(0,a.root.rotation.y+(yaw-a.root.rotation.y)*k,0)}
 function calm(a,k){for(const o of [a.body,a.head])for(const v of ['x','y','z'])o.rotation[v]*=1-k}
 function rageOn(u){if(!cross)return;cross.visible=true;cross.vein.scale.setScalar(1+.22*sin(u*15));for(const k of ['fist','right','left'])if(ondas.bones[k])ondas.bones[k].visible=false;reach.visible=true}
 function starsAt(x,y,z,u,k,cam){dizzy.visible=k>0;dizzy.position.set(x,y,z);stars.forEach((s,i)=>{const a=u*4.6+i*TAU/5;s.position.set(cos(a)*.44,.05*sin(u*7+i),sin(a)*.25);s.rotation.z=u*3+i;s.scale.setScalar(k*(1+.2*sin(a)))})}
 // Where Ondas squares up. Both scenes run straight across the lens on the
 // right, so attacker and victim are seen side on, inside the wide shot.
 const spots={shake:[.84,-.36,-1.34,1.8,.4],brawl:[.84,-.36,-1.32,1.85,.4]};
 const acts={
  shake(u){
   const spot=spots.shake;
   const go=smooth(u,.68,1.1),ph=shake(u),on=smooth(u,1.06,1.3),rock=sin(ph)*on*(1-.12*smooth(u,3.3,4.2));
   calm(ondas,go);calm(arrow,go);
   seat(ondas,go,...spot);const held=smooth(u,.95,1.15);
   ondas.root.position.x+=.05*rock;ondas.body.rotation.x=.12*on+.13*rock;ondas.head.rotation.x=.06*sin(ph+.6)*on;ondas.head.rotation.z=.07*sin(ph*.5)*on;
   const r=arrow.root;r.rotation.y+=(spot[3]-PI-r.rotation.y)*held;
   // Whole silhouette whips a beat behind the grip.
   r.rotation.set(.58*sin(ph-.55)*on-.08*on,r.rotation.y+.1*sin(ph*.5)*on,.13*sin(ph*.5+1)*on,'YXZ');
   arrow.body.scale.set(1-.05*cos(ph*2)*on,1+.07*cos(ph*2)*on,1);
   arrow.feet.forEach((f,i)=>{f.rotation.x=on*.35*sin(ph*1.5+i*PI)});
   arrow.bones.hand.rotation.z=on*.5*sin(ph*1.5);
   ondas.root.updateMatrixWorld(true);r.updateMatrixWorld(true);rageOn(u);
   // Arrow hangs from the fists, so he is brought to them and never the reverse.
   const grip=ondas.root.localToWorld(vec(0,.94+.05*abs(cos(ph))*on,.6+.05*rock)),collar=r.localToWorld(vec(0,.7,.45));
   r.position.addScaledVector(grip.sub(collar),held);r.position.y+=.35*sin(PI*held);r.updateMatrixWorld(true);
   arms.forEach((f,i)=>{const s=i?1:-1,g=r.localToWorld(vec(-s*.14,.7,.45)),idle=ondas.root.localToWorld(vec(s*.38,.86,.55));f(idle.lerp(g,held))});
   starsAt(r.position.x+.1,r.position.y+1.95,r.position.z,u,smooth(u,1.7,2.1))
  },
  brawl(u){
   const spot=spots.brawl;
   const go=smooth(u,.68,1.12);calm(ondas,go);calm(arrow,go);waiter.root.visible=true;
   const walk=smooth(u,.35,1.05),last=hits.filter(h=>u>=h).at(-1)??-9,age=u-last,blow=last>0?exp(-age*4.2):0,n=hits.indexOf(last),big=n===2?1.5:1;
   // Suzuki takes it like a roly-poly toy: snaps away, swings back, stays polite.
   const swing=blow*big*cos(age*13),dodge=n%2?-1:1;
   waiter.root.position.set(3.2-1.42*walk,-.42+.05*abs(sin(u*11))*(1-walk),-1.95+.3*walk);waiter.root.rotation.set(0,-.85,0);
   waiter.root.position.x+=.1*swing;waiter.body.rotation.set(-.34*swing,.3*swing*dodge,-.12*swing*dodge);waiter.head.rotation.set(-.2*swing,.75*swing*dodge,.25*swing*dodge);
   waiter.body.scale.set(1+.1*swing,1-.09*swing,1);waiter.feet.forEach(f=>f.rotation.set(0,0,0));
   if(u>2.95){const bow=bump(u,2.95,4.3);waiter.body.rotation.x+=.24*bow;waiter.head.rotation.z+=.05*sin(u*4)}
   seat(ondas,go,...spot);
   // Each fist winds up, snaps out and is drawn back.
   const jab=k=>{const h=hits[k],back=bump(u,h-.42,h-.02),out=u<h-.1?0:u<h?smooth(u,h-.1,h):exp(-max(0,u-h-.09)*7);return [back*(1-out),out]};
   const punches=hits.map((_,k)=>jab(k)),push=max(...punches.map(p=>p[1])),load=max(...punches.map(p=>p[0]));
   ondas.root.position.x-=.1*load;ondas.root.position.y+=.03*abs(sin(u*9))*go;
   ondas.body.rotation.set(.1+.2*push-.12*load,(punches[1][1]-punches[0][1]-punches[2][1])*.45,0);ondas.head.rotation.set(-.05,-.2*push,.05*sin(u*8));
   // Arrow keeps well back from it.
   const dread=smooth(u,1,1.5);arrow.root.position.x-=.62*dread;arrow.root.position.z-=.35*dread;arrow.root.position.y+=.12*dread;arrow.root.position.y+=.05*abs(sin(u*10))*dread+.1*bump(u,1.42,1.8);arrow.body.rotation.z=.05*sin(u*20)*dread;
   ondas.root.updateMatrixWorld(true);waiter.root.updateMatrixWorld(true);rageOn(u);
   const cheek=waiter.head.localToWorld(vec(0,.38,.44));
   // He throws his whole body into it: the leap closes the gap, not the arm.
   const lead=punches[1][1]>.02?1:-1,shoulder=ondas.body.localToWorld(vec(lead*.42,.83-ondas.neck,.12)),toward=vec().subVectors(cheek,shoulder),gap=toward.length();
   ondas.root.position.addScaledVector(toward.normalize(),max(0,gap-.47)*push);ondas.root.updateMatrixWorld(true);
   arms.forEach((f,i)=>{const s=i?1:-1,mine=punches.filter((_,k)=>k%2===i),out=max(...mine.map(p=>p[1])),back=max(...mine.map(p=>p[0]));
    f(ondas.root.localToWorld(vec(s*.36,.9+.1*back,.5-.3*back)).lerp(vec().copy(cheek).add(vec(-.09,0,.05)),out))});
   pow.visible=age>=0&&age<.26;if(pow.visible){pow.position.copy(cheek).add(vec(-.08,.05,.35));pow.scale.setScalar((.42+.55*smooth(age,0,.09))*big*(1-.3*smooth(age,.15,.26)));pow.rotation.z=n*.7+age}
   // The tray leaves his hand on the first punch.
   const f=max(0,u-hits[0]),hand=waiter.root.localToWorld(vec(-.42,.98,.42));if(!f)tray.home=hand;const h=tray.home??hand;
   tray.visible=f<1.1;tray.position.set(h.x-.25*f,h.y+2.5*f-3.6*f*f,h.z+.55*f);tray.rotation.set(f*9,0,f*5);glass.position.set(.04+.25*f,.02+.3*f,0);
   starsAt(waiter.root.position.x,waiter.root.position.y+2.15,waiter.root.position.z,u,smooth(u,2.65,3))
  },
  rage(u){
   const k=smooth(u,.75,2.25),boil=smooth(u,2.1,2.5),r=kumo.root;
   calm(kumo,smooth(u,.7,1));frown.visible=k>.12;frown.scale.setScalar(1);frown.position.y=.05*(1-k);
   r.position.y+=.1*k+.12*bump(u,2.3,2.8);r.position.x+=.03*sin(u*47)*k+.03*boil*sin(u*61);
   r.rotation.set(.1*k,.3*k+r.rotation.y*(1-k),.045*sin(u*39)*k);
   const swell=1+.2*k+.24*bump(u,2.1,2.75)+.05*boil*sin(u*17);r.scale.setScalar(.629*swell);
   for(const m of skin){m.color.copy(white).lerp(hot,k*.93);m.emissive.setRGB(.2*k*(.7+.3*sin(u*13)),0,0)}
   if(mouth){const q=smooth(u,1.1,1.5);mouth.rotation.z=PI*q;mouth.scale.setScalar(1+.7*q);mouth.position.z=mouth.home.z+.05*q}
   // The bolt he sits on stabs down as he boils over; his raindrops turn to steam.
   for(const j of [8,9]){const o=kumo.head.children[j];if(o)o.position.y=-.16*boil*abs(sin(u*9))}
   heat.position.set(r.position.x+.2,r.position.y+.7,r.position.z+1);heat.intensity=2.6*k*(.7+.3*sin(u*13));
   steam.visible=true;puffs.forEach((p,i)=>{
    const s=i%2?1:-1,a=((u-1.35)*1.5+i*.137)%1,on=u>1.35+i*.03&&k>.4;p.visible=on;if(!on)return;
    p.position.set(r.position.x+s*(.42+.62*a)*swell,r.position.y+(1.12+.35*a+.07*sin(i*5))*swell*.95,r.position.z+.2);p.scale.setScalar(.055+.16*a);p.material.opacity=.9*(1-a)
   })
  }
 };
 return {waiter,perform(d,u){
  rest();if(u<=.34)return null;const name=plan(d);if(!name||name==='rage'&&!kumo)return null;
  root.visible=true;reach.visible=tray.visible=pow.visible=dizzy.visible=steam.visible=false;heat.intensity=0;tray.home??=null;
  acts[name](u);return name
 }}
}
