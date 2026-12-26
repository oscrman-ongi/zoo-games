// Ten short films, one for each way a night can end. Every film is a set, a
// few shots and a handful of lines; the player is always the camera.
import {T,PI,TAU,vec,group,mesh,mat,light,box,plane,ball,cyl,ring,rod,polygon,gold,brass,ivory,black,red,leather,darkwood,bulb} from './sculpt.mjs';
import {print,stack,column,lamp,chandelier} from './decor.mjs';
import {marks,sleeved} from './seatmates.mjs';
import {smooth,bump,noise,board,set,hallSet,streetSet,frontDoor,heap,rainfall,vapour,fireworks,troupe} from './sets.mjs';
import {boss,openMouth} from './boss.mjs';
import {shower} from './stage.mjs';
import {shadows} from './world.mjs';
import {endNames,clamp} from './rules.mjs';
import {$,chars} from './ui.mjs';
import {sound} from './audio.mjs';
const {sin,cos,abs,max,min,exp}=Math;
export function endings(getWorld){
 const el=document.createElement('section');el.id='epilogue';el.hidden=true;el.setAttribute('role','dialog');el.setAttribute('aria-label','エンディングムービー');
 el.innerHTML='<i class="bar"></i><div class="flash"></div><div class="caption" hidden></div><div class="finale" hidden><small></small><b></b><span>タップで結果へ</span></div><button data-a="skipEnd">スキップ</button><i class="bar"></i>';$('game').insertBefore(el,$('toast'));
 const q=s=>el.querySelector(s),cam=new T.PerspectiveCamera(50,1,.1,70);let film=null,t=0,last=0,home=null,next=null,cue=0,line='',done=null,ended=false;
 el.addEventListener('click',e=>{e.stopPropagation();if(!film)return;if(ended||e.target.closest('button')){if(ended)stop();else finish()}});
 const scenes=[legend,fortune,ramen,drizzle,broke,banned,beaten,dishes,dawn,pride,()=>challenge(false),()=>challenge(true)];
 function legend(){
  const S=hallSet(),{scene}=S,cast=troupe(scene,getWorld),garu=cast('garu',0,-.6,0,1.15),crowd=[['ondas',-1.75,-1.5,.5],['arrow',1.7,-1.5,-.5],['ina',-.95,-2.4,.2],['yoshio',1.0,-2.5,-.2],['pero',-2.5,-2.5,.5],['suzuki',2.45,-2.6,-.5]].map(p=>cast(...p)),kumo=cast('kumo',-1.7,-2.6,.2,.7,1.75);
  const pile=group(scene);heap(pile,-1.35,.3,34,.8);heap(pile,1.35,.3,34,.8,3);const sign=board(scene,'新オーナー',0,3.2,-2.2,3.3,.9,{glow:.45}),fire=fireworks(scene),purse=group(scene,0,2.2,0);purse.scale.setScalar(.5);const rain=shower(purse),mark=marks(scene);
  return {S,len:14.5,shots:[[0,[.5,1.0,3.2],[0,.55,-.6],2.6],[4.3,[.2,.75,2.7],[0,.5,-.6],2.3],[4.31,[0,1.5,6.2],[0,1.35,-1.2],5.0],[9.4,[0,1.7,5.6],[0,1.6,-1.2],4.8],[14.5,[0,3.1,6.6],[0,2.5,-1.6],6]],
   lines:[[.5,4.1,'garu','……俺の負けだ。今日からこの店は、あんたのもんだ'],[4.7,7.4,'arrow','オーナーや！ 新しいオーナーの誕生やで！'],[7.7,10.6,'ina','結論です！ 伝説は、論理的に実在しました！']],
   cues:[[.2,'hush'],[2,'slam'],[4.35,'jackpot'],[6.4,'cymbal'],[8.4,'roar'],[10,'fanfare']],
   tick(t){
    const down=smooth(t,.9,1.9),later=t>4.3;garu.set(t,later?{lean:.32+.25*abs(sin(t*2.4)),dz:.1,look:.1}:{lean:1.05*down,look:.15*down,hop:0,dy:-.12*down,roll:.014*sin(t*37)*down});
    crowd.forEach((c,i)=>c.cheer(t,i*.9));kumo.set(t,{hop:.2+.2*sin(t*3)});sign.visible=t>4.3;sign.position.y=3.05+1.6*(1-smooth(t,4.4,5.1));pile.scale.y=.2+.8*smooth(t,4.3,5);pile.visible=later;rain(later?(t-4.4)%7:-1,7.5,84);fire(t-5);mark.root.visible=false;if(!later){mark.root.position.set(.55,1.7,-.2);mark.show('sweat',t,down)}
   }}
 }
 function fortune(){
  const S=streetSet(),{scene}=S,cast=troupe(scene,getWorld),door=frontDoor(scene),crew=[['arrow',-1.0,-1.9,.12],['ondas',1.05,-1.95,-.12],['pero',-2.1,-2.2,.25],['yoshio',2.1,-2.3,-.25],['ina',.1,-2.6,0]].map(p=>cast(...p)),garu=cast('garu',0,-1.6,0,1.1),owner=boss(scene,{root:garu.root,home:[0,0,-1.6,0]},[0,-9,0]);
  const bag=group(scene,.15,0,1.7);box(bag,mat(0x8a4a22,.5),0,.32,0,1.15,.56,.42,.06);for(const x of [-.3,.3])box(bag,gold,x,.32,.215,.07,.56,.02);const lid=group(bag,0,.6,-.2);box(lid,mat(0x8a4a22,.5),0,.24,0,1.15,.5,.1,.04);box(lid,mat(0xd9a441,.6),0,.24,.055,1.03,.4,.01);lid.rotation.x=-.5;for(let i=0;i<12;i++)stack(bag,-.45+.18*(i%6),.56,-.08+.2*(i>>1&1),2+i%4,[1000,500,100][i%3],.085,true);
  const purse=group(scene,0,1.7,1.4);purse.scale.setScalar(.3);const rain=shower(purse);let act='';
  return {S,len:12.5,shots:[[0,[.1,.75,4.3],[.1,.6,1.2],2.0],[3.2,[0,1.15,5.0],[0,.95,0],3.0],[3.21,[0,1.5,4.8],[0,1.45,-2],4.4],[7.4,[0,1.6,6.2],[0,1.5,-2],4.7],[12.5,[.3,2.1,9],[0,2.1,-2.6],6]],
   lines:[[.4,3.0,'pero','おお、カバンが閉まらないとは。いい夜でしたねえ'],[3.5,6,'arrow','ほなな！ らーめん、今度おごってや！'],[6.7,10.2,'garu','バカヤロー！ 二度と来るな！ ……いや、また来い！ 必ずだ！']],
   cues:[[.3,'win'],[1.2,'chip'],[3.25,'open'],[6.3,'roar'],[7.55,'throw'],[8.0,'glass'],[10,'fanfare']],
   tick(t){door.open(smooth(t,.1,.9));crew.forEach((c,i)=>c.set(t,{hop:.12*abs(sin(t*4.6+i)),roll:.12*sin(t*4.6+i)}));rain(t<6?t%7.5:-1,7.5,30);bag.rotation.z=.02*sin(t*21)*(t<3.2);
    garu.root.visible=false;if(t>6.1){if(act!=='a'){act='a';owner.play('ashtray',t+.4)}owner.pose(t,.03,{cam,still:false,thump(){},land(){}});}else{owner.pose(t,.03,{cam,still:true});garu.root.visible=false}
    if(t>6)garu.set(t);garu.root.visible=t>6&&!owner.act}}
 }
 function stall(scene){
  const g=group(scene),wood=print('walnut',1,1,.29);box(g,wood,0,.92,0,3.7,.13,.75,.03);box(g,wood,0,.45,.05,3.5,.85,.55);for(const x of [-1.8,1.8])for(const z of [-1.25,.3])box(g,darkwood,x,1.45,z,.1,2.9,.1);
  box(g,mat(0x8c1020,.8),0,2.95,-.45,4.2,.12,2.2).rotation.x=.08;for(let i=0;i<5;i++){const c=board(g,['ら','ー','め','ん','亭'][i],-1.4+i*.7,2.45,.42,.64,.66,{bg:'#a5182b',ink:'#fff3d8',edge:'',vertical:true,size:.8});c.rotation.x=.06}
  for(const x of [-2.05,2.05]){const l=group(g,x,2.1,.45);ball(l,light(0xff5a35,1.9),0,0,0,.22,.3,.22);for(const y of [-.27,.27])cyl(l,black,0,y,0,.11,.06);const p=new T.PointLight(0xff9a54,3.4,5,1.7);l.add(p)}
  const p=new T.PointLight(0xffdca6,4.2,6,1.6);p.position.set(0,2.4,.7);g.add(p);return g
 }
 const bowl=(p,x,y,z)=>{const b=group(p,x,y,z);cyl(b,red,0,.09,0,.1,.18,.21,30);ring(b,ivory,0,.175,0,.205,.012,30);cyl(b,mat(0xd9913a,.35),0,.155,0,.185,.02);for(let i=0;i<7;i++)ring(b,mat(0xffe3a0,.6),-.05+.03*(i%3),.168,-.04+.03*(i%4),.05+.01*i,.009,16);cyl(b,mat(0xf3b9a2,.7),.07,.18,.06,.06,.02);cyl(b,ivory,-.09,.18,.07,.045,.024);ball(b,mat(0xf6a322,.5),-.09,.192,.07,.022);box(b,mat(0x16301f,.8),-.02,.24,-.12,.14,.16,.012).rotation.x=-.2;for(const s of [0,1])rod(b,mat(0xa8532a,.6),[.1+.03*s,.2,.16],[.24+.03*s,.21,-.12],.008);return b};
 function ramen(){
  const S=streetSet(0x2a2448),{scene}=S,cast=troupe(scene,getWorld);stall(scene);const a=cast('arrow',-.85,-.75,.25,.95,.3),p=cast('pero',.85,-.75,-.25,.95,.24),n=cast('nu',0,-1.35,0,.85,.35);S.scene.background.setHex(0x3a2c58);
  const bowls=[-.85,0,.85].map(x=>bowl(scene,x,.98,.12)),steam=[-.85,0,.85].map(x=>vapour(scene,x,1.2,.1,8,.8)),coins=group(scene,.42,.985,.22);stack(coins,0,0,0,3,100,.07,true);stack(coins,.17,0,.02,2,50,.07,true);const dawn=new T.Color(0xf4a27a),night=new T.Color(0x2a2448);
  return {S,len:12.5,shots:[[0,[.55,1.55,2.1],[.1,1.05,0],1.6],[3.4,[.1,1.5,2.4],[0,1.15,0],2.1],[3.41,[0,1.55,4.0],[0,1.4,-.5],3.9],[8.4,[0,1.5,3.7],[0,1.42,-.5],3.7],[12.5,[0,1.9,7.2],[0,1.95,-1],5.4]],
   lines:[[.5,3.9,'pero','はい、あったかいうちにどうぞ。勝ったぶんで、ちょうど三杯です'],[4.0,6.9,'arrow','ちょっと勝つくらいが、いちばんうまいんや。知らんけど'],[7,9.7,'nu','あんさん、ええ引き際やったで。……替え玉、ええか？']],
   cues:[[.4,'steam'],[2.2,'glass'],[6.8,'chip'],[9.9,'resolve']],
   tick(t){const slurp=(q)=>.3*max(0,sin(t*2.1+q))**2;a.set(t,{look:slurp(0),lean:.4*slurp(0),talk:t>3.8&&t<5.8});p.set(t,{look:slurp(2),lean:.4*slurp(2),talk:t>.6&&t<2.6});n.set(t,{look:slurp(4),lean:.3*slurp(4),talk:t>7&&t<9});steam.forEach((f,i)=>f(t+i*3));const k=smooth(t,7.5,12);S.scene.background.copy(night).lerp(dawn,k);S.scene.fog.color.copy(S.scene.background);S.rim.intensity=1.3+1.5*k;S.stars.material.opacity=1-k;S.stars.material.transparent=true}}
 }
 function drizzle(){
  const S=streetSet(0x131a30),{scene}=S,cast=troupe(scene,getWorld),fall=rainfall(scene),a=cast('arrow',-.62,0,.1),p=cast('pero',1.5,-.2,-.45,.98);
  const post=group(scene,-2.1,0,-1.4);cyl(post,black,0,1.7,0,.06,3.4,.05);ball(post,light(0xffdf9e,3),0,3.45,0,.2);const pl=new T.PointLight(0xffcf8a,22,9,1.7);pl.position.set(-2.1,3.3,-1.2);scene.add(pl);
  const umb=group(scene);rod(umb,brass,[0,-.9,0],[0,.55,0],.018);const cone=mesh(umb,new T.ConeGeometry(.92,.42,8,1,true),mat(0xc02b36,.5,0,{side:T.DoubleSide}),0,.4,0);cone.castShadow=true;ball(umb,gold,0,.64,0,.035);
  const pud=group(scene);cyl(pud,mat(0xffd66b,.4),0,.09,0,.14,.18,.11,26);cyl(pud,mat(0x6d2c0c,.25),0,.19,0,.112,.025,.106,26);cyl(pud,ivory,0,-.01,0,.2,.02,.2,28);for(const [x,z] of [[-1.4,1.4],[.9,1.9],[.2,.9]]){const w=cyl(scene,mat(0x4a5878,.05,.3),x,.006,z,.5,.004);w.scale.z*=.6}
  return {S,len:12.5,shots:[[0,[.9,.7,4.0],[-.2,1.0,0],3.0],[4.2,[.5,1.15,3.6],[-.1,1.1,0],2.8],[4.21,[-.7,1.5,2.7],[.95,1.15,-.1],2.0],[8.8,[-.5,1.45,2.9],[.9,1.15,-.1],2.2],[12.5,[0,2.5,7.6],[0,1.6,-1],5.6]],
   lines:[[.5,3.9,'arrow','カジノは甘ないなあ。……ほら、入り。風邪ひくで'],[4.5,7.6,'pero','そういう日もありますよ。プリン、ふたつ買いました'],[8.1,10.8,'arrow','ワイの分は……ないんかい！']],
   cues:[[.2,'hush'],[4.3,'greet'],[8.1,'arrow'],[10.8,'push']],
   tick(t){fall(t);a.set(t,{roll:.04*sin(t*3),yaw:t>7.8?.55:0,hop:.16*bump(t,8.1,8.5),talk:t>.5&&t<2.8||t>8.1&&t<9.8,look:t<4?.1:0});p.set(t,{dx:t<4.2?2:0,talk:t>4.5&&t<6.8,lean:.12*bump(t,5,7.5)});umb.position.set(-.35+.02*sin(t*2),1.95+.02*sin(t*3),.35);umb.rotation.set(.08,t*.05,-.12+.03*sin(t*2));const k=smooth(t,5,6);pud.position.set((t<4.2?3.1:1.12)-.1*k,.62+.2*k,.62);pud.rotation.z=.05*sin(t*14)*k;pl.intensity=22*(noise(Math.floor(t*11))>.08?1:.35)}}
 }
 function broke(){
  const S=streetSet(0x0a0d22),{scene}=S,cast=troupe(scene,getWorld),card=mat(0xb98a54,.9),o=cast('ondas',1.2,-.6,-.5,1.05),k=cast('kumo',-1.2,-1.1,.4,.62,1.5);
  box(scene,mat(0x4a3440,.9),0,2,-3,12,4,.3);for(let y=0;y<9;y++)for(let i=0;i<15;i++)if((i*7+y*3)%5)box(scene,mat([0x5b3f49,0x654650,0x523842][(i+y)%3],.95),-5+i*.72+(y%2)*.36,.22+y*.43,-2.84,.68,.38,.04);
  const b=group(scene,-.35,0,.1);for(const [x,z,w,d] of [[-.7,0,.05,1],[.7,0,.05,1],[0,-.5,1.4,.05],[0,.5,1.4,.05]])box(b,card,x,.42,z,w,.84,d);for(const s of [-1,1]){const f=box(b,card,s*.9,.86,0,.46,.04,1);f.rotation.z=s*-.5}board(b,'自宅',0,.45,.53,.7,.42,{bg:'#b98a54',ink:'#2a140a',edge:''});
  const chip=group(scene);const disc=stack(chip,0,0,0,1,10,.2,true);const blanket=group(scene);const quilt=box(blanket,mat(0x3d6b8f,.95),0,0,0,1.5,.14,1.15,.06);for(let i=-2;i<=2;i++)box(blanket,ivory,i*.28,.075,0,.05,.012,1.1);
  const l=new T.PointLight(0xffcf8a,17,8,1.7);l.position.set(.6,3.2,1.4);scene.add(l);cyl(scene,black,1.35,.01,1.35,.3,.02);const leaf=Array.from({length:7},(_,i)=>{const p=plane(scene,mat(0xe8e2cf,.9,0,{side:T.DoubleSide}),0,0,0,.2,.26);return p});
  return {S,len:12.5,shots:[[0,[.5,.55,3.4],[-.2,.75,.4],2.9],[3.5,[1.4,.42,2.8],[1.25,.15,1.2],1.3],[3.51,[-.1,1.25,4.2],[.1,1.0,-.2],3.9],[8.6,[.1,1.15,3.7],[.15,1.0,-.2],3.7],[12.5,[0,2.8,7.4],[0,1.5,-1],5.4]],
   lines:[[.4,3.2,'kumo','もくもく…最後の一枚が、行っちゃうよ'],[4.0,7.2,'ondas','……ほらよ。風邪ひくぞ。貸しじゃねぇ、やるよ'],[7.6,10.4,'ondas','明日また来い。次は勝つ。根拠はねぇけどな']],
   cues:[[.4,'ting'],[1.6,'tick'],[2.9,'drop'],[3.2,'sigh'],[5.4,'throw'],[8,'ondas-up']],
   tick(t){const r=clamp(t/2.8);chip.visible=t<3.1;chip.position.set(-1.0+2.35*r,.2-(t>2.8?(t-2.8)*1.6:0),1.35);chip.rotation.set(PI/2,0,-r*11);chip.rotation.order='YXZ';
    o.set(t,{dx:1.8*(1-smooth(t,3.4,4.6)),walk:t>3.4&&t<4.6?11:0,talk:t>4&&t<6||t>7.6&&t<9.6,lean:.2*bump(t,4.9,5.8)});k.set(t,{hop:.12+.1*sin(t*2.5),talk:t<2.5});const f=smooth(t,5.1,5.7);blanket.visible=t>4.6;blanket.position.set(1.0-1.35*f,1.0+.9*sin(PI*f)-.06*f,.55-.45*f);blanket.rotation.set(.1,.3*(1-f),TAU*f+.02*sin(t*9)*(t>5.7));
    leaf.forEach((p,i)=>{const u=(t*.3+i/7)%1;p.position.set(-5+10*u,.15+.5*abs(sin(u*9+i)),-1.8+.6*i);p.rotation.set(u*20,i+u*9,u*13)})}}
 }
 function banned(){
  const S=hallSet(),{scene}=S,cast=troupe(scene,getWorld),g=cast('garu',0,-1,0,1.25),owner=boss(scene,{root:g.root,home:[0,0,-1,0]},[-.9,-9,0]),A=cast('arrow',-1.9,-2.2,.5),I=cast('ina',1.8,-2.3,-.4);
  const O=streetSet(),out=O.scene,door=frontDoor(out);const tray=group(out),gl=mat(0x9fd3e6,.08,.25,{transparent:true,opacity:.85});cyl(tray,gl,0,.07,0,.3,.13,.34,8);ring(tray,gl,0,.14,0,.31,.024,8);
  let act=0;const poster=group(out,1.0,1.45,-2.0);box(poster,darkwood,0,-.7,-.02,.08,1.6,.05);board(poster,'お前だけ\n一生\n出入り禁止',0,.35,.02,1.35,1.05,{bg:'#fff4dc',ink:'#b80f1c',edge:'#b80f1c',size:.66});
  return {S,scene:t=>t<4.2?scene:out,len:15,shots:[[0,[0,1.5,3.6],[0,1.35,-1],3.2],[2.6,[0,1.45,2.3],[0,1.4,-1],2.3],[4.2,[0,1.7,2.7],[0,1.5,-1],2.8],[4.21,[0,1.3,0],[0,3,-3],4],[6.3,[0,.5,4.6],[0,1.3,-2.6],4.4],[8.5,[.1,.55,4.9],[.1,1.25,-2.6],4.4],[15,[.2,1.4,7.4],[.1,2.1,-2.8],6]],
   lines:[[.4,3.9,'garu','てめえ、イカサマしやがったな！ 出ていけ！ 一生だ！😡'],[6.4,8.4,'garu','忘れもんだ！ 持って帰れ！'],[8.6,13.4,'ina','補足です！ 「一生」とは、期限なしという意味です！']],
   cues:[[.2,'roar'],[1.1,'slam-high'],[1.75,'slam-high'],[2.4,'slam-high'],[4.0,'punch'],[4.3,'sweep'],[6.2,'slam'],[7.8,'throw'],[8.35,'glass']],
   knock:t=>.1*exp(-abs(t-1.1)*7)+.1*exp(-abs(t-1.75)*7)+.16*exp(-abs(t-2.4)*7)+.45*exp(-max(0,6.25-t)*9)*(t<6.4),spin:t=>t>4.2&&t<6.2?TAU*1.0*(1-smooth(t,4.2,6.2))*.92:0,
   tick(t){if(t<4.2){if(!act){act=1;owner.play('slam',.55)}owner.pose(t,.03,{cam,thump(){},land(){}});if(!owner.act)g.set(t,{lean:.3,dz:2*smooth(t,3.7,4.2)});g.root.visible=!owner.act;A.set(t,{lean:-.12,hop:.05*abs(sin(t*9)),turn:.3});I.set(t,{talk:false,turn:-.2})}
    door.open(t<4.2?1:1-smooth(t,5.9,6.2)+.8*bump(t,7.3,8.7));tray.visible=t>7.75;const u=clamp((t-7.8)/.55);tray.position.set(-.1-.75*u,1.7*(1-u)+1.5*sin(PI*u)+.02+.18*abs(sin((t-8.35)*9))*exp(-max(0,t-8.35)*5)*(u>=1),-2.6+5.4*u);tray.rotation.set(u*11*(u<1),t*.2,u<1?u*8:0)}}
 }
 function beaten(){
  const S=hallSet(),{scene}=S,cast=troupe(scene,getWorld),o=cast('ondas',0,-.8,0,1.2),stageArms=group(scene),arms=o.gone?null:sleeved(stageArms,o.a,{shoulder:[.42,.83,.12],cloth:mat(0x3d4d78,.6),fur:mat(0xb87240,.6),size:1.25,length:.42}),steam=vapour(scene,.55,2.35,-.8,10,1),steam2=vapour(scene,-.55,2.35,-.8,10,1),skin=[];
  o.root.traverse(m=>{if(m.isMesh&&m.material.vertexColors&&!skin.includes(m.material))skin.push(m.material)});const white=new T.Color(0xffffff),hot=new T.Color(1,.35,.25);
  const brow=group(o.a.head);for(const s of [-1,1]){const b=box(brow,mat(0x2a120e,.6),s*.25,.5,.6,.25,.065,.05,.02);b.rotation.set(-.12,s*.2,s*.42)}
  // Seen from the floor: everyone leans in over you.
  const up=set(0x2a0c16,0x2a0c16,.03),sky=up.scene,over=troupe(sky,getWorld);box(sky,light(0x4a0f1e),0,8.4,0,16,.1,16);const under=new T.PointLight(0xffe2c0,9,7,1.4);under.position.set(0,.5,0);sky.add(under);chandelier(sky,0,8.1,0,.9,true);const ringOf=[['arrow',0],['pero',1.26],['ina',2.5],['suzuki',3.75],['yoshio',5.0]].map(([id,a])=>{const m=over(id,sin(a)*2.15,cos(a)*2.15,a+PI,1.0,2.1);m.root.rotation.order='YXZ';return m}),mark=marks(sky);
  const hits=[3.0,3.75,4.55];
  return {S,scene:t=>t<5.0?scene:sky,len:12.5,shots:[[0,[.2,1.4,3.8],[0,1.3,-.8],3],[2.6,[0,1.5,2.4],[0,1.45,-.8],2.1],[5.0,[0,1.5,1.9],[0,1.45,-.8],1.9],[5.01,[0,.2,.02],[0,4,0],5.2],[12.5,[0,.2,.02],[0,4,0],4.4]],
   lines:[[.3,2.7,'ondas','てめぇ……三回も投げたな。三回もだ！'],[5.9,8,'arrow','おーい、生きとるかー？'],[8.3,11.2,'pero','おでこに冷たいプリン、のせておきますね']],
   cues:[[.2,'ondas-up'],[1.6,'roar'],...hits.map(h=>[h,'punch']),[4.6,'slam'],[5.2,'hush'],[8.3,'drop']],
   knock:t=>hits.reduce((v,h)=>v+(t>=h?.55*exp(-(t-h)*8):0),0),dark:t=>t>4.62&&t<5.7?1-smooth(t,5.1,5.7):t>=hits[0]&&hits.some(h=>t>=h&&t<h+.07)?.0:0,star:t=>hits.some(h=>t>=h&&t<h+.16),roll:t=>t>5?.12*sin(t*.8)*exp(-(t-5)*.2):0,
   tick(t){if(t<5){const k=smooth(t,.6,2.2),near=hits.map(h=>t<h-.3?0:t<h?smooth(t,h-.12,h):exp(-(t-h)*7)),load=hits.map(h=>bump(t,h-.45,h-.05)),p=max(...near);o.set(t,{lean:.1*k+.2*p,roll:.02*sin(t*43)*k,dz:.55*smooth(t,1.6,2.8)+.25*p,look:.05,twist:.35*(near[1]-near[0]-near[2])});for(const m of skin)m.color.copy(white).lerp(hot,.7*k);brow.visible=t>.5;steam(t,k);steam2(t+2,k);
      o.root.updateMatrixWorld(true);arms?.forEach((f,i)=>{const mine=[0,1,2].filter(n=>n%2===i),a=max(...mine.map(n=>near[n])),l=max(...mine.map(n=>load[n])),s=i?1:-1;f(s*(.38-.28*a),.85+.35*a+.15*l,.5+.5*a-.35*l)})}
     else{ringOf.forEach((m,i)=>m.set(t,{fall:1.0,look:.12,roll:.05*sin(t*2+i),talk:m.a?.id===(t<8.2?'arrow':'pero')}));mark.root.position.set(0,1.7,0);mark.root.rotation.x=PI/2;mark.root.scale.setScalar(.8);mark.show('dizzy',t,1-smooth(t,8,10))}}}
 }
 function dishes(){
  const S=set(0x20303a,0x20303a,.02),{scene}=S,cast=troupe(scene,getWorld),tile=mat(0xd9e6e6,.3),plate=mat(0xfbfaf4,.22);
  plane(scene,mat(0x6f8086,.6),0,0,0,14,14,true).receiveShadow=true;box(scene,mat(0x8fa7ab,.6),0,2.4,-2.6,12,5,.1);for(let y=0;y<8;y++)for(let i=-8;i<=8;i++)box(scene,tile,i*.62,.35+y*.6,-2.53,.57,.55,.03);
  box(scene,mat(0xaeb9bd,.25,.6),0,.86,.35,4.4,.1,1);box(scene,mat(0x7b888d,.4,.5),0,.42,.3,4.2,.82,.8);const tub=group(scene,0,.92,.45);box(tub,mat(0x59666b,.3,.6),0,0,0,1.25,.05,.75);
  const suds=Array.from({length:34},(_,i)=>ball(tub,mat(0xf4fbff,.15,0,{transparent:true,opacity:.92}),(noise(i)-.5)*1.15,.06+.12*noise(i+9),(noise(i+20)-.5)*.65,.07+.08*noise(i+31))),float=Array.from({length:9},()=>ball(scene,mat(0xcfeaff,.05,.1,{transparent:true,opacity:.45}),0,0,0,.07));
  const tower=(x,z,n)=>{const g=group(scene,x,.92,z);g.plates=Array.from({length:n},(_,i)=>{const p=group(g,.014*sin(i*2.1),i*.045,.014*cos(i*1.7));cyl(p,plate,0,.02,0,.15,.036,.26,30);ring(p,mat(0xb31231,.4),0,.036,0,.235,.007,30);return p});return g},L=tower(-1.45,.35,34),R=tower(1.4,.35,28),R2=tower(1.75,.05,20);
  const g=cast('garu',-1.05,-1.2,.25,1.05),o=cast('ondas',1.0,-1.25,-.25,1.0),owner=boss(scene,{root:g.root,home:[-1.05,0,-1.2,.25]},[-.9,-9,0]);const days=['返済まで\nあと365日','返済まで\nあと366日'].map(s=>board(scene,s,0,3.0,-2.45,1.9,1.1,{bg:'#17382c',ink:'#fbfff2',edge:'#8a5a2c',size:.62}));
  const l=new T.PointLight(0xfff0c8,8,9,1.6);l.position.set(0,3.6,1.1);scene.add(l);rod(scene,black,[0,5,.4],[0,3.75,.4],.012);const shade=mesh(scene,new T.ConeGeometry(.45,.3,28,1,true),mat(0x24574b,.5,0,{side:T.DoubleSide}),0,3.72,.4);ball(scene,light(0xfff2c8,3),0,3.58,.4,.1);let act=0;
  return {S,len:13,shots:[[0,[.5,1.75,2.7],[0,1.05,.3],2.3],[3.3,[.1,1.7,3.2],[0,1.2,0],2.9],[3.31,[0,1.6,4.5],[0,1.55,-.8],4.0],[9,[0,1.65,4.2],[0,1.6,-.8],3.9],[9.01,[0,2.3,3.4],[0,2.45,-2],3.9],[13,[0,2.35,3.1],[0,2.6,-2],3.5]],
   lines:[[.4,3.1,'ondas','皿一枚で1チップだ。利息は、一日で一枚分な'],[3.7,6.5,'garu','手が止まってるぞ！ 昭和の男は、皿ぐらい素手で洗え！😡'],[7.4,9.0,'garu','割ったな！？😡'],[9.4,12.2,'ondas','よかったな。一日のびたぞ']],
   cues:[[.3,'steam'],[1.4,'glass'],[3.6,'roar'],[6.75,'warn'],[7.1,'glass'],[7.2,'glass'],[7.35,'bust'],[10.4,'turn'],[10.6,'push']],knock:t=>t>7.15?.2*exp(-(t-7.15)*6):0,
   tick(t){suds.forEach((s,i)=>{s.position.y=.08+.1*noise(i+9)+.015*sin(t*3+i)});float.forEach((b,i)=>{const u=(t*.16+i/9)%1;b.position.set(-1+2*noise(i)+.15*sin(t+i),1+2.1*u,.6);b.scale.setScalar(.04+.05*noise(i+3))});
    [L,R2].forEach((g,k)=>g.plates.forEach((p,i)=>{p.position.x=.014*sin(i*2.1)+.0013*i*i*.12*sin(t*2.2+k)}));const w=smooth(t,5.6,6.9),f=max(0,t-6.9);R.plates.forEach((p,i)=>{const h=i*.045,lean=.02*i*.045*sin(t*5)*(1+3*w);if(f){const d=f-.012*i;p.position.set(lean+.5*max(0,d)*(1+i*.07),max(-.9,h+.2*max(0,d)-4.9*max(0,d)**2),.35*max(0,d)*(i%3));p.rotation.set(max(0,d)*(3+i%4),0,-max(0,d)*(4+i%3));p.visible=p.position.y>-.88}else{p.position.x=lean*3;p.rotation.set(0,0,0);p.visible=true}});
    if(t>3.5&&!act){act=1;owner.play('crack',3.5)}if(t>7.2&&act===1){act=2;owner.play('slam',7.0)}owner.pose(t,.03,{cam,thump(){},land(){}});if(!owner.act)g.set(t,{});g.root.visible=!owner.act;o.set(t,{talk:t<2.6,look:.1,turn:t>6.7&&t<9?.3:0,hop:.2*bump(t,7.1,7.5)});const n=t>10.5?1:0;days.forEach((d,i)=>{d.visible=i===n;d.rotation.x=i?1.2*exp(-(t-10.5)*6)*(t>10.5):0})}}
 }
 // Not an ending yet: he comes out after you.
 function challenge(owner){
  const S=streetSet(),{scene}=S,cast=troupe(scene,getWorld),door=frontDoor(scene),garu=cast('garu',0,-3.5,0,1.15),mark=marks(scene),glow=new T.PointLight(0xffb060,0,9,1.5);glow.position.set(0,2.6,-4.6);scene.add(glow);
  return {S,title:'最終対決',len:15.6,shots:[[0,[.3,1.6,6.4],[0,1.7,-2.6],5.2],[2.2,[.2,1.5,5.4],[0,1.6,-2.6],4.6],[2.21,[0,1.1,2.4],[0,1.2,-2.6],3.2],[7.0,[0,1.2,1.7],[0,1.25,-1.6],2.5],[7.01,[-.7,.9,1.2],[0,1.35,-1.2],1.9],[11.2,[-.45,1.0,.95],[0,1.35,-1.2],1.75],[15.6,[0,1.15,.6],[0,1.38,-1.2],1.45]],
   lines:[[2.5,4.3,'garu','……待て'],[4.7,8.0,'garu',owner?'店はくれてやる。約束だからな。……だが、俺はまだ、あんたに負けた気がしねえ':'勝ち逃げか。いい度胸だ。……そのカバン、重そうじゃねえか'],[8.4,11.4,'garu','ディーラーのガルおじは、今夜で終わりだ。ここからは、ただの男だ'],[11.8,15.2,'garu','あんたの全額と、俺の全部。ポーカーで、最後の一勝負だ']],
   cues:[[.2,'hush'],[2.2,'slam'],[2.4,'open'],[4.6,'beat'],[5.6,'beat'],[7.0,'slam-high'],[9,'beat'],[10,'beat'],[11.5,'gl-rise'],[14.4,'gl-boom']],knock:t=>.12*exp(-abs(t-2.2)*8)+.1*exp(-abs(t-7.0)*8),
   tick(t){door.open(smooth(t,2.1,2.5));const w=smooth(t,3.2,6.4);garu.root.visible=t>2.1;garu.set(t,{dz:2.2*w,walk:t>3.2&&t<6.4?7:0,lean:.1+.06*smooth(t,11.5,12.5),talk:t>4.7&&t<7.2||t>8.4&&t<10.8||t>11.8&&t<14.6,look:-.05});glow.intensity=26*smooth(t,2.1,2.6);mark.root.visible=false;if(t>14.2){mark.root.position.set(.62,2.0,-1.1);mark.show('bang',t-14.2,1)}}}
 }
 function dawn(){
  const S=hallSet(),{scene}=S,cast=troupe(scene,getWorld),garu=cast('garu',0,-.7,0,1.2),crowd=[['ondas',-1.75,-1.7,.5],['arrow',1.7,-1.7,-.5],['yoshio',-1.0,-2.6,.2],['pero',1.0,-2.6,-.2]].map(p=>cast(...p));
  const O=streetSet(0x35305c),out=O.scene,there=troupe(out,getWorld),door=frontDoor(out),far=there('garu',0,-2.7,0,1.15),ina=there('ina',.95,-2.4,-.2,1.1),fire=fireworks(out),purse=group(out,0,2.0,-1);purse.scale.setScalar(.5);const rain=shower(purse);
  const tray=group(scene),gl=mat(0x9fd3e6,.08,.25,{transparent:true,opacity:.85});cyl(tray,gl,0,.07,0,.3,.13,.34,8);ring(tray,gl,0,.14,0,.31,.024,8);cyl(tray,gold,0,.02,0,.35,.03,.35,8);
  const night=new T.Color(0x35305c),sun=new T.Color(0xffb27a),disc=ball(out,light(0xffe2a0,2.2),0,0,-19,2.4),sunlight=new T.PointLight(0xffb060,0,30,1);sunlight.position.set(0,3,6);out.add(sunlight);
  return {S,scene:t=>t<9.2?scene:out,len:20,shots:[[0,[.5,1.1,3.2],[0,1.0,-.7],2.7],[4.2,[.2,1.0,2.6],[0,.95,-.6],2.3],[4.21,[0,1.0,2.2],[0,.85,.1],1.9],[9.2,[0,1.1,2.0],[0,.95,.1],1.7],[9.21,[0,1.5,4.6],[0,1.6,-2.6],4.5],[14.2,[0,1.6,6.2],[0,1.8,-2.6],4.9],[20,[0,2.4,9.4],[0,2.9,-3],6.4]],
   lines:[[.5,3.9,'garu','……完敗だ。癖を逆にしても、読まれるとはな'],[4.5,8.8,'garu','こいつを持っていけ。三十年、俺の相棒だった灰皿だ。……もう、投げる相手もいねえ'],[9.6,12.9,'garu','おい！！ 次は負けんぞ！！ それまで、絶対に腕を落とすな！！'],[13.3,16.6,'ina','結論です！ 今夜いちばん強かったのは、あなたです！ 反論はありません！']],
   cues:[[.2,'hush'],[2.0,'slam'],[4.6,'lift'],[6.8,'ting'],[9.2,'open'],[9.6,'roar'],[13.2,'gl-boom'],[13.4,'jackpot'],[15,'crowd'],[17.4,'fanfare']],
   tick(t){
    if(t<9.2){const bow=smooth(t,1.2,2.2)*(1-smooth(t,3.9,4.5)),give=smooth(t,4.6,5.6);garu.set(t,{lean:.85*bow+.18*give,look:.1*bow-.08*give,talk:t>.5&&t<3||t>4.6&&t<8});crowd.forEach((c,i)=>c.set(t,{look:.15,hop:t>6.5?.1*abs(sin(t*5+i)):0}));tray.visible=t>4.2;tray.position.set(0,.72+.12*give,.02+.62*give);tray.rotation.set(.35,t*.35,0)}
    else{door.open(1);far.set(t,{lean:.15,hop:.14*abs(sin(t*7))*(t<13),talk:t<12.4,roll:.05*sin(t*6)});ina.set(t,{dx:1.1*(1-smooth(t,12.8,13.6)),talk:t>13.4&&t<16});const k=smooth(t,11,18);out.background.copy(night).lerp(sun,k);out.fog.color.copy(out.background);disc.position.y=1+8*k;disc.position.x=5.5;sunlight.intensity=30*k;if(O.stars){O.stars.material.transparent=true;O.stars.material.opacity=1-k}fire(t-13.2);rain(t>13.3?(t-13.3)%7:-1,7,70)}}}
 }
 function pride(){
  const S=hallSet(),{scene}=S,cast=troupe(scene,getWorld),garu=cast('garu',0,-.8,0,1.25),shout=garu.gone?null:openMouth(garu.a),I=cast('ina',1.65,-2.0,-.35,1.05),P=cast('pero',-1.65,-2.0,.35),pile=group(scene);heap(pile,-1.2,.35,34,.75);heap(pile,1.2,.35,34,.75,3);
  const O=streetSet(0x141a34),out=O.scene,there=troupe(out,getWorld),door=frontDoor(out),far=there('garu',-.75,-1.4,.3,1.15),pal=there('arrow',1.0,-.9,-.35,1.05),coin=group(out);stack(coin,0,0,0,2,100,.16,true);
  return {S,scene:t=>t<5.2?scene:out,len:17.5,shots:[[0,[0,.8,3.4],[0,1.15,-.7],3.0],[5.2,[0,.7,2.7],[0,1.25,-.7],2.6],[5.21,[.5,1.4,4.4],[-.2,1.3,-1.2],3.9],[10.4,[.3,1.35,3.7],[-.2,1.25,-1.2],3.4],[14.4,[.2,1.5,4.6],[.1,1.4,-1],4.0],[17.5,[0,2.2,7.8],[0,2.0,-2],5.8]],
   lines:[[.4,4.8,'garu','ガハハハ！！ 見たか！ これが昭和だ！！ 三十年、伊達に札は配っちゃいねえ！'],[5.6,9.8,'garu','……ほれ、電車賃だ。取っとけ。あんな勝負は、ひさしぶりだった'],[10.3,13.6,'arrow','全部いかれてもうたなあ。……でも、ええ顔しとるで、あんた'],[14,16.8,'garu','また来い。灰皿、磨いて待っててやる']],
   cues:[[.2,'gl-boom'],[.4,'crowd'],[1.2,'chip'],[5.3,'sweep'],[6.6,'ting'],[10.3,'greet'],[14,'beat'],[16.2,'resolve']],
   tick(t){if(t<5.2){const l=abs(sin(t*8.5));garu.set(t,{lean:-.2,look:-.12,hop:.09*l,roll:.05*sin(t*8.5)});shout?.(.4+.6*l);I.set(t,{lean:.1,look:.12});P.set(t,{lean:.16,look:.25});pile.scale.y=.2+.8*smooth(t,.3,1.2)}
    else{door.open(1-smooth(t,16,17));const g=smooth(t,6.0,6.8);far.set(t,{lean:.14*g,talk:t<9||t>14&&t<16,yaw:.2,look:-.04});pal.set(t,{dx:1.6*(1-smooth(t,9.4,10.3)),walk:t>9.4&&t<10.3?9:0,talk:t>10.4&&t<12.8});coin.visible=t>6;const u=smooth(t,6.2,6.9);coin.position.set(-.45+.3*u,.95+.7*sin(PI*u)*(1-.2*u),-.6+1.5*u);coin.rotation.set(1.1,t*2*(1-u)+.4,0)}}}
 }
 function caption(name,text){
  const key=name+text;if(key===line)return;line=key;const c=q('.caption');c.hidden=!text;if(text){c.innerHTML='<b>'+chars[name]+'</b>'+text;c.classList.remove('in');void c.offsetWidth;c.classList.add('in')}
 }
 function finish(){
  if(ended)return;ended=true;caption('','');q('button').hidden=true;const f=q('.finale');f.hidden=false;f.querySelector('small').textContent=film.title?'ガルおじからの挑戦':'END　'+String(film.n+1).padStart(2,'0');f.querySelector('b').textContent=film.title||endNames[film.n];f.querySelector('span').textContent=film.title?'タップで進む':film.replay?'タップで一覧に戻る':'タップで結果へ';sound(film.n<2||film.n===8?'fanfare':film.n===2?'resolve':'push')
 }
 function stop(){
  if(!film)return;const d=done;for(const s of film.sets){s.traverse(o=>{if(o.isMesh||o.isPoints||o.isLine){o.geometry.dispose();for(const m of [o.material].flat())if(m.map?.isCanvasTexture)m.map.dispose()}o.shadow?.dispose?.()})}film=null;home[0].insertBefore($('view'),home[1]);el.hidden=true;$('play').inert=$('overlay').inert=$('welcome').inert=false;done=null;d?.()
 }
 return {get active(){return !!film},stop,
  able(){const w=getWorld();return !!w&&!w.cpu&&!matchMedia('(prefers-reduced-motion: reduce)').matches},
  start(n,replay,then){
   const view=$('view');film={...scenes[n](),n,replay};film.until=max(film.len-1.6,...film.lines.map(l=>l[1]+.4));const all=new Set([film.S.scene,film.scene?.(0),film.scene?.(99)]);all.delete(undefined);film.sets=[...all];for(const s of all)shadows(s);
   home=[view.parentNode,view.nextSibling];el.insertBefore(view,q('.flash'));el.hidden=false;q('.finale').hidden=true;q('button').hidden=false;$('play').inert=$('overlay').inert=$('welcome').inert=true;
   t=0;last=performance.now();cue=0;line='';ended=false;done=then;film.cues.sort((a,b)=>a[0]-b[0]);caption('','');q('button').focus({preventScroll:true})
  },
  frame(now,force=null){
   if(!film)return;if(force===null&&now-last<24)return;const dt=min(.1,(now-last)/1000);last=now;t=force??t+dt;
   const u=min(t,film.len+(ended?8:0)),T1=min(u,film.len-.001);
   while(cue<film.cues.length&&film.cues[cue][0]<=u){if(force===null&&!ended&&u-film.cues[cue][0]<.4)sound(film.cues[cue][1]);cue++}
   film.tick(u);
   // Two keys at almost the same time are a cut.
   const S=film.shots;let i=0;while(i<S.length-2&&T1>=S[i+1][0])i++;const [a,b]=[S[i],S[i+1]],k=smooth(T1,a[0],b[0]),mix=(p,r)=>p.map((n,j)=>n+(r[j]-n)*k),p=mix(a[1],b[1]),c=mix(a[2],b[2]),wide=a[3]+(b[3]-a[3])*k;
   const v=$('view'),w=v.clientWidth||1,h=v.clientHeight||1,calm=matchMedia('(prefers-reduced-motion: reduce)').matches,shake=calm?0:film.knock?.(u)||0;
   cam.up.set(0,1,0);cam.position.set(p[0]+shake*sin(u*83)*.5,p[1]+shake*cos(u*71)*.4,p[2]);if(abs(c[0]-p[0])+abs(c[2]-p[2])<.1)cam.up.set(0,0,-1);cam.lookAt(...c);cam.rotateZ((calm?0:film.spin?.(u)||0)+(film.roll?.(u)||0)+shake*.2*sin(u*60));
   const d=Math.hypot(c[0]-p[0],c[1]-p[1],c[2]-p[2]);cam.aspect=w/h;cam.fov=clamp(max(30,360/PI*Math.atan(wide/2/d/cam.aspect)),22,86);cam.updateProjectionMatrix();cam.updateMatrixWorld();
   const l=film.lines.find(l=>u>=l[0]&&u<l[1]);if(!ended)caption(l?.[2]||'',l?.[3]||'');
   const f=q('.flash');f.className='flash'+(film.star?.(u)?' hit':'');f.style.opacity=film.star?.(u)?1:max(film.dark?.(u)||0,1-smooth(u,0,.6));
   getWorld().project(film.scene?.(u)||film.S.scene,cam,true);
   if(!ended&&u>=film.until)finish()
  }}
}
