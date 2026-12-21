import {drawScenery} from './scenery-art.mjs';
// Small hollow wall sections and lockboxes are destructible; structural walls
// and the mansion navigation grid remain unchanged.
// Freestanding pieces use the same hit IDs, recovery checks and rage damage.
// Their fronts face the closest open floor. Keep the central aisle and both
// stair landings free, and keep the four cache fixtures first for saved runs.
// Full local dimensions, not half-extents: depth is along o.axis.
const footprints={bench:[2.04,.82],clock:[.91,.59],screen:[1.59,.30],planter:[.64,.64]};
const decor=[
 ['gallery-bench','ビロードの長椅子','bench','z', 1,34.56,.60,.65],
 ['salon-clock','振り子時計','clock','x',1,36.42,28.79,1.26],
 ['west-screen','金箔の衝立','screen','z',1,20.23,17.09,1.02],
 ['east-screen','漆塗りの衝立','screen','x',1,36.64,20.50,1.02],
 ['hall-fern','青磁の植木鉢','planter','x',1,26.29,23.67,.77],
 ['hall-palm','白磁の植木鉢','planter','x',-1,31.46,23.67,.77]
].map(([id,name,kind,axis,normal,x,z,cacheY])=>({
 id,name,kind,axis,normal,x,z,cacheY,decor:true,hits:1,prize:null,value:0,
 collisionWidth:footprints[kind][0],collisionDepth:footprints[kind][1]
}));
// The music room piano stays on its raised platform. The lounge rug is open.
// Only the piano bench targets an accessible lip offset from the model.
const furniture=[
 ['lounge-table','大理石のローテーブル','table',16.5,23.988,23.988,2.02,1.014],
 ['lounge-sofa','客間のソファ','sofa',16.5,22.73,22.73,5.21,1.117],
 ['lounge-left','左のカウチチェア','seat',14.326,23.895,23.895,.86,1.37],
 ['lounge-right','右のカウチチェア','seat',18.674,23.895,23.895,.86,1.37],
 ['salon-stool','ピアノ椅子','stool',40.98,24.79,24.49,1.61,.45],
 ['gallery-desk','二階の書斎机','desk',28.875,11.707,11.707,5.65,.98,true],
 ['gallery-chair','書斎の椅子','chair',27.27,13.42,13.42,.68,.63,true]
].map(([id,name,kind,x,z,modelZ,collisionWidth,collisionDepth,upper=false])=>({
 id,name,kind,axis:'z',normal:kind==='sofa'?-1:1,modelNormal:kind==='chair'?-1:1,
 x,z,modelZ,collisionWidth,collisionDepth,upper,heightOffset:upper?3.52:0,cacheY:.64,
 decor:true,furniture:true,hits:1,prize:null,value:0
}));
export const fixtures=[
 {id:'west-panel',name:'ひびの入った白壁',kind:'wall',axis:'x',normal:-1,x:21.47,z:28.73,cacheY:1.04,prize:'隠し金庫の延べ棒',value:980000,hits:2},
 {id:'treasury-panel',name:'宝物庫の石張り壁',kind:'wall',axis:'z',normal:-1,x:40.41,z:13.18,cacheY:1.04,prize:'別勘定のブラックダイヤ',value:1280000,hits:2},
 {id:'lounge-cabinet',name:'鍵付きの飾り棚',kind:'cabinet',axis:'z',normal:-1,x:13.72,z:26.46,cacheY:.87,prize:'ガルおじのへそくり',value:640000,hits:1},
 {id:'salon-cabinet',name:'古い寄木のキャビネット',kind:'cabinet',axis:'z',normal:-1,x:42.20,z:29.10,cacheY:.87,prize:null,value:0,hits:1},
 ...decor, ...furniture,
 {id:'promenade-cabinet',name:'北廊下の寄木細工',kind:'cabinet',axis:'x',normal:1,x:11.475,z:4.125,cacheY:.87,prize:'北廊下の金塊',value:760000,hits:1},
 {id:'club-cabinet',name:'別棟の映写機材棚',kind:'cabinet',axis:'x',normal:-1,x:82.025,z:30.90,cacheY:.87,prize:'初上映の記念金貨',value:730000,hits:1,collisionWidth:1.31,collisionDepth:.44},
 {id:'club-panel',name:'ビリヤード室の化粧壁',kind:'wall',axis:'z',normal:-1,x:72.875,z:13.235,cacheY:1.04,prize:'勝負師の金塊',value:560000,hits:2,collisionWidth:1.7,collisionDepth:.31},
 {id:'west-library-cabinet',name:'大書庫の古文書棚',kind:'cabinet',axis:'x',normal:1,x:-21.52,z:1.375,cacheY:.87,prize:'古書に挟んだ小判',value:450000,hits:1,collisionWidth:1.31,collisionDepth:.44},
 {id:'west-glasshouse-panel',name:'温室の浮き石壁',kind:'wall',axis:'z',normal:-1,x:-12.375,z:18.72,cacheY:1.04,prize:'温室の埋蔵金',value:810000,hits:2,collisionWidth:1.7,collisionDepth:.31}
];
export const fixtureById=new Map(fixtures.map(o=>[o.id,o]));
export const onFixtureFace=(p,o)=>o.decor||((o.axis==='x'?p.x-o.x:p.z-o.z)*o.normal)>.10;
export const smashed=(s,o)=>(s.fixtureHits?.get(o.id)||0)>=o.hits;
function ingot(m,point,u,y,d,scale=1){
 const base=[[-.105,-.15],[.105,-.15],[.105,.15],[-.105,.15]];
 const ring=(a,h)=>base.map(([x,z])=>point(u+x*a*scale,y+h*scale,d+z*a*scale));
 const lower=ring(1,-.04),upper=ring(.77,.037);
 for(let i=0;i<4;i++){
  const k=(i+1)%4,p=lower[i],q=lower[k],r=upper[k],s=upper[i];
  const w=q.map((v,i)=>v-p[i]),v=s.map((v,i)=>v-p[i]);
  const n=[w[1]*v[2]-w[2]*v[1],w[2]*v[0]-w[0]*v[2],w[0]*v[1]-w[1]*v[0]],len=Math.hypot(...n)||1;
  // Face away from the center regardless of the cabinet's facing direction.
  const c=point(u,y,d),sg=(n[0]*(p[0]-c[0])+n[2]*(p[2]-c[2]))<0?-1:1;
  m.quad(p,q,r,s,n.map(v=>sg*v/len),[0xd7a245,0xb7792a,0xe7b348,0xbb822d][i],6);
 }
 m.quad(...upper,[0,1,0],0xf0c76a,6);
}
const between=(i,j)=>Math.sin((i*97.11+j*7.53)+.47)*.5+.5;
export function renderHiddenFortune(m,s,t,visible){
 for(const o of fixtures){
  if(visible&&!visible(o,3.4))continue;
  if(o.id==='promenade-cabinet'&&s.p&&(s.p.upper||s.p.z>16.5||s.p.x>32))continue;
  if(o.x>=63.25&&s.p&&(s.p.upper||s.p.x<50))continue;
  if(o.x<0&&s.p&&(s.p.upper||s.p.x>8.25))continue;
  const wall=o.kind==='wall',damage=s.fixtureHits?.get(o.id)||0,broken=damage>=o.hits,side=o.axis==='x';
  const white=0xe6e2d4,edge=wall?0xd5d1c4:0x69432e,trim=wall?0xb7aa91:0xc0985a,inside=wall?0x4b5858:0x593b31;
  const point=(u,y,d)=>side?[o.x+o.normal*d,y,o.z+u]:[o.x+u,y,o.z+o.normal*d];
  const box=(u,y,d,w,h,depth,col,mat=0)=>m.box(...point(u,y,d),side?depth:w,h,side?w:depth,col,mat);
  const rod=(u,y,d,v,h,e,w,col,mat)=>m.rod(point(u,y,d),point(v,h,e),w,col,mat);
  if(o.decor){drawScenery(m,o,s,t,broken);continue;}
  const cap=wall?2.43:1.39,wm=wall?1.7:1.32,half=wm/2;
  // Recess with jambs, shelf and a dark back. The intact face hides the cavity.
  box(0,cap/2,-.33,wm,cap,.165,inside,wall?5:3);
  for(const k of [-1,1]){
   box(k*(half-.06),cap/2,-.16,.14,cap,.405,edge,wall?5:3);
   box(k*(half-.038),cap/2,.052,.082,cap+.03,.07,trim,wall?5:6);
  }
  box(0,cap-.062,-.14,wm+.10,.124,.49,edge,wall?5:3);
  box(0,o.cacheY-.231,-.14,wm-.19,.103,.405,trim,wall?5:3);
  box(0,.111,-.134,wm+.045,.22,.44,edge,wall?5:3);
  if(!broken){
   if(wall){
    box(0,cap/2,.016,wm-.135,cap-.255,.108,white,5);
    for(const y of [.39,1.30,2.19])box(0,y,.072,wm-.20,.013,.015,0xc3b9a5,5);
    // Hairline cracks give the player a clue; the first hit branches out.
    const cracks=damage?[[.08,1.82],[-.14,1.49],[.02,1.31],[-.21,1.04],[.11,.73],[.22,.38]]:[[.08,1.72],[-.04,1.52],[.06,1.38],[-.11,1.20]];
    for(let j=1;j<cracks.length;j++){
     const [x,y]=cracks[j-1],[v,h]=cracks[j];
     rod(x,y,.079,v,h,.080,damage?.015:.007,damage?0x776b59:0x8c8270,0);
     if(damage)rod(v,h,.080,v+(j%2?.23:-.29),h-.18,.080,.007,0x928575,0);
    }
   }else{
    for(const k of [-1,1]){
     const x=k*(half*.475),width=half-.098;
     box(x,.78,.081,width,1.173,.078,0xa3774b,3);
     box(x,.79,.125,width-.09,.94,.019,0x825637,3);
     box(x,.80,.14,width-.15,.88,.015,0xa4744d,3);
     box(k*.065,.83,.175,.056,.19,.07,0xdab475,6);
    }
    box(0,cap-.02,.013,wm+.15,.083,.32,0xa27851,3);
    box(0,.47,.145,.092,.074,.054,0xdab475,6);
   }
  }else{
   if(wall){
    const rim=0xa39582;
    for(const k of [-1,1]){
     for(let i=0;i<7;i++){
      const u=k*(half-.107),j=between(i,k),y=.26+i*.293;
      box(u-k*j*.055,y,.074,.071+j*.211,.091+j*.13,.058+j*.054,i%2?white:rim,5);
     }
    }
    for(let i=0;i<6;i++){
     const u=-.62+i*.241,j=between(i,27);
     box(u,cap-.16-j*.05,.059,.10+j*.105,.083+j*.12,.076,j>.47?white:rim,5);
    }
    // Recessed metal shelf and frame pick up the light behind the plaster.
    box(0,1.452,-.24,wm-.32,.041,.21,0x677a76,6);
    box(0,.67,-.25,wm-.36,.032,.17,0x6b746a,6);
    for(const k of [-1,1])box(k*.53,1.23,-.291,.023,1.60,.036,0x85928b,6);
   }
   // What remains of the wall or doors stays visible for the rest of the run.
   for(let i=0;i<7;i++){
    const u=-.62+i*.195,j=between(i,1),d=.04+between(i,3)*.43;
    const p=point(u,.07+j*.078,d);
    m.diamond(...p,.068+j*.077,.036+j*.063,wall?(i%2?white:0xbeae97):(i%2?0xb37d4d:edge),i*1.1,wall?5:3);
   }
   if(o.value&&!s.recoveredCaches?.has(o.id)){
    const p=point(0,o.cacheY+Math.sin(t*3)*.04,-.056);
    if(o.id==='treasury-panel'){
     m.diamond(...p,.212,.30,0x635b89,t*.7,6);
     m.diamond(...point(0,p[1]+.34,-.028),.045,.062,0xf7cf85,t,1);
    }else{
     for(let i=0;i<3;i++)ingot(m,point,i===2?0:(i-.5)*.220,p[1]+(i>>1)*.079,-.052,i===2?.91:1);
     m.diamond(...point(.016,p[1]+.22,.022),.054,.078,0xffd88d,t*.88,1);
    }
   }
  }
 }
}

export function renderFixtureImpact(m,fx){
 const wall=fx.kind==='plaster',t=1-fx.t;
 for(let i=0;i<17;i++){
  const a=i*2.39996,j=between(i,56),spread=t*(.5+j*1.45);
  const y=Math.max(.055,.42+j*.89+t*.9-t*t*2.7);
  const col=wall?(i%3===0?0xcabda5:0xefe4cb):(i%3===0?0x936248:0xbb8b60);
  m.diamond(fx.x+Math.cos(a)*spread,y,fx.z+Math.sin(a)*spread,.038+j*.087,.040+j*.062,col,a+t*7,wall?5:3);
 }
 for(let i=0;i<7;i++){
  const a=i*2.39,r=t*(1.25+between(i,21));
  m.diamond(fx.x+Math.cos(a)*r,.40+between(i,89)*.72+t*.3,fx.z+Math.sin(a)*r,
   .095+t*.36,.074+t*.33,wall?[.87,.82,.71,.28*(1-t)]:[.69,.53,.37,.19*(1-t)],a,0);
 }
}
