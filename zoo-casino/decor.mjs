import {T,PI,TAU,vec,mat,light,group,mesh,box,plane,ball,cyl,ring,rod,arch,profile,polygon,curve,brass,darkBrass,gold,ivory,black,satin,red,green,leather,wood,darkwood,bulb,crystal} from './sculpt.mjs';
const {sin,cos}=Math,prints=new Map();
let loader=null;
export function print(name,repeatX=1,repeatY=1,rough=.59,emission=0){
 const k=[name,repeatX,repeatY,rough,emission].join();if(prints.has(k))return prints.get(k);
 const m=mat(0xffffff,rough,0,{side:T.DoubleSide});m.userData={name,repeatX,repeatY,emission};prints.set(k,m);
 if(loader)loader(m).catch(e=>console.error('late print',name,e));return m
}
// The films build their scenes after loading, so their prints are listed here:
// a print first requested later would have no picture and show as blank white.
print('pack',1,1,.45);print('pack',1,1,.62);print('baize',1,1,.89);
export async function loadPrints(cpu){
 const files=new Map();
 loader=async m=>{
  const {name,repeatX,repeatY,emission}=m.userData;
  if(!files.has(name))files.set(name,new T.TextureLoader().loadAsync('./art/'+name+'.png'));
  const tex=(await files.get(name)).clone();
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(repeatX,repeatY);tex.needsUpdate=true;
  if(cpu){const c=document.createElement('canvas'),im=tex.image;c.width=im.width;c.height=im.height;
   let g=c.getContext('2d');g.drawImage(im,0,0);tex.source=new T.TextureSource(g.getImageData(0,0,c.width,c.height))}
  m.map=tex;if(emission){m.emissiveMap=tex;m.emissive.setHex(0xffffff);m.emissiveIntensity=emission}m.needsUpdate=true;
 };
 await Promise.all([...prints.values()].map(loader));
}
const walnut=print('walnut',1,1,.29),stone=print('marble',2,3,.22),floor=print('marble',6,7,.5),wall=print('wall',4,2,.62),carpet=print('carpet',2,6,.93),cloth=print('felt',4,3,.89);
const ruby=mat(0x96142f,.9),rose=mat(0xc02b36,.45,.12),midnight=mat(0x0e2029,.35,.1),wine=mat(0x650620,.72),greenGlass=mat(0x07564f,.18,.32),gloss=mat(0x130c1b,.15,.27),
 teal=light(0x34f4ca,3),pink=light(0xff244f,3),ember=light(0xff952e,3.6),champagne=mat(0xd87a25,.21,.25);
export const neon=[teal,pink,ember];
export function card(p,x,y,z,yaw,face='spade',w=.17){
 const a=group(p,x,y,z,yaw);box(a,ivory,0,0,0,w,.006,w*1.414);plane(a,print(face),0,.0032,0,w,w*1.414,true);return a
}
export function stack(p,x,y,z,n,value,r=.056,detail=false){
 const color=({10:0x0a3770,50:0xbd0d29,100:0x00685d,500:0x1d182b,1000:0x532777})[value],h=r*.235;
 const a=group(p,x,y,z),count=detail?n:1;
 for(let i=0;i<count;i++){
  const b=group(a,0,h*(i+.5)*n/count,0,.043*Math.sin(i)+x*43);
  cyl(b,color,0,0,0,r,h*n/count*.97,r,detail?40:20);
  if(detail){
   ring(b,ivory,0,h*.39,0,r*.991,.009*r,32);
   for(let j=0;j<8;j++){const q=j*PI/4;box(b,ivory,r*.97*sin(q),0,r*.97*cos(q),r*.26,h*.9,r*.084).rotation.y=q}
  }
 }
 mesh(a,new T.CircleGeometry(r,detail?44:24),print('chip'+value),0,n*h,0).rotation.x=-PI/2;return a
}
export function sign(p,name,x,y,z,w,h){
 const g=group(p,x,y,z);box(g,darkBrass,0,0,-.047,w+.098,h+.08,.082,.026);plane(g,print(name,1,1,.44,.67),0,0,0,w,h);
 for(const s of [-1,1]){
  box(g,brass,0,h*.5*s,.007,w+.07,.025,.035);box(g,brass,w*.5*s,0,.007,.027,h,.035);
  for(let i=-4;i<=4;i++)ball(g,bulb,i*w*.109,h*.56*s,.02,.014,.014,.013,8);
 }
 return g;
}
export function rouletteWheel(p,x,y,z,r=.65,arm=.338,level=.38){
 const g=group(p,x,y,z);g.scale.setScalar(r);
 profile(g,walnut,0,0,0,[[0,0],[.86,0],[.96,.038],[1,.119],[.991,.22],[.962,.266],[.92,.274],[.877,.235],[.796,.17],[.766,.106],[0,.082]],72);
 for(let [rr,h,t] of [[.956,.265,.025],[.994,.11,.011],[.847,.207,.016],[.78,.139,.01]])ring(g,brass,0,h,0,rr,t,72);
 const spinner=group(g,0,.118,0);mesh(spinner,new T.CircleGeometry(.795,90),print('drum',1,1,.26)).rotation.x=-PI/2;
 for(let i=0;i<37;i++){const q=(i+.5)*TAU/37;box(spinner,gold,.581*sin(q),.015,-.581*cos(q),.008,.033,.131).rotation.y=-q}
 ring(spinner,brass,0,.017,0,.512,.021);
 profile(spinner,walnut,0,0,0,[[.508,0],[.49,.036],[.43,.04],[.24,.11],[.104,.135],[.04,.137]],56);
 profile(spinner,brass,0,0,0,[[.17,.112],[.163,.141],[.078,.189],[.044,.207],[.048,.36],[.093,.394],[.05,.423],[.045,.49],[0,.52]],32);
 for(let i=0;i<4;i++){const a=group(spinner,0,level,0,i*PI/2);rod(a,brass,[.04,0,0],[arm,0,0],.024,16);ball(a,gold,arm,0,0,.052,.042,.042,18)}
 ball(spinner,gold,0,.49,0,.068);
 const bead=group(g);ball(bead,ivory,0,.207,.825,.042);return {g,spinner,bead}
}
export function machine(p,x,z,yaw=0,n=1,rich=false){
 const a=group(p,x,0,z,yaw),shade=[greenGlass,red,midnight][n],lamp=[teal,pink,ember][n];
 box(a,gloss,0,.54,0,1.22,1.07,.83,.057);box(a,walnut,0,.47,.423,1.072,.751,.064);
 box(a,shade,0,1.6,-.07,1.23,1.33,.73,.085);box(a,gloss,0,1.58,.316,1.12,1.15,.125,.062);
 box(a,brass,0,1.59,.404,1.026,.556,.052,.022);
 plane(a,print('reels',1,1,.23,.36),0,1.59,.436,.933,.416);
 box(a,brass,0,1.01,.446,1.279,.143,.421,.05);box(a,midnight,0,1.088,.465,1.18,.057,.39);
 for(let i=-1;i<=1;i++)cyl(a,i?red:bulb,i*.23,1.141,.538,.083,.045);
 for(let i=0;i<4;i++)box(a,i%2?brass:lamp,0,.24+i*.064,.47,.68,.025,.022);
 box(a,darkwood,0,.125,0,1.32,.25,.97,.061);box(a,brass,0,.195,0,1.327,.034,.976);box(a,black,0,1.195,.376,.61,.084,.02);
 arch(a,brass,0,2.064,-.1,.49,.119);ball(a,shade,0,2.13,-.068,.56,.492,.31);sign(a,'machine',0,2.152,.409,1.14,.252);
 for(let s of [-1,1]){
  box(a,brass,s*.575,1.62,.36,.044,1.16,.094);box(a,lamp,s*.542,1.6,.403,.016,1.039,.024);
  for(let i=0;i<(rich?13:6);i++)ball(a,i%2?bulb:lamp,s*.576,1.184+i*(rich?.068:.152),.417,.027,.027,.026,8);
 }
 for(let i=-4;i<=4;i++)ball(a,bulb,i*.113,2.562-.95*(i*.113)**2,.172,.036,.036,.035,9);
 rod(a,brass,[.618,1.024,.361],[.715,1.552,.74],.03,12);ball(a,rose,.715,1.56,.74,.092);return a
}
function stool(p,x,z,side=false){
 const a=group(p,x,0,z);
 profile(a,brass,0,0,0,[[.35,0],[.34,.035],[.3,.056],[.092,.1],[.059,.204],[.056,.57],[.13,.615],[.264,.65]],26);
 ring(a,brass,0,.268,0,.207,.024,26);cyl(a,wine,0,.689,0,.345,.162,.339);
 ring(a,brass,0,.64,0,.344,.019,36);ring(a,brass,0,.75,0,.334,.01,36);
 if(side){box(a,leather,0,.96,.329,.627,.525,.11,.047);box(a,brass,0,1.212,.334,.615,.03,.121)}
}
export function drink(p,x,y,z){
 const a=group(p,x,y,z);
 profile(a,gold,0,0,0,[[.094,0],[.087,.016],[.019,.028],[.01,.199],[.023,.212],[.133,.308],[.139,.322]],27);cyl(a,red,0,.303,0,.12,.02);
 rod(a,ivory,[-.09,.28,0],[.155,.426,.067],.005);ball(a,greenGlass,.077,.38,.046,.027);
}
export function table(p,x,z,isWheel=false){
 const a=group(p,x,0,z),w=isWheel?3.34:3.14,d=1.625;
 for(let s of [-1,1]){
  profile(a,walnut,s*.981,0,0,[[.322,0],[.289,.106],[.19,.152],[.156,.289],[.182,.514],[.248,.597],[.273,.702]],30);
  for(let h of [.124,.537])cyl(a,brass,s*.981,h,0,.237,.041)
 }
 box(a,darkwood,0,.706,0,w,.315,d,.145);box(a,brass,0,.738,0,w+.008,.084,d+.008,.041);
 box(a,walnut,0,.796,0,w+.034,.146,d+.034,.063);box(a,leather,0,.879,0,w+.055,.16,d+.046,.079);
 box(a,brass,0,.934,0,w-.16,.055,d-.15,.027);box(a,cloth,0,.954,0,w-.204,.038,d-.189,.019);
 const y=.975;let wheel=null;
 if(isWheel){plane(a,print('layout'),.656,y,0,1.752,.983,true);wheel=rouletteWheel(a,-.836,y,0,.657)}
 else{
  plane(a,print('baize'),0,y,0,2.78,1.324,true);
  box(a,gloss,.84,1.014,-.35,.25,.096,.364,.017);
  for(let j=0;j<5;j++)card(a,.839,1.071+.0066*j,-.351,.018*j,'king');
 }
 for(let i=0;i<5;i++)stack(a,(isWheel?-.12:-1.27)+i*.124,y+.006,-.487,2+i%4,[50,100,500,10,1000][i]);
 for(const s of [-1,1])stool(a,s*1.228,.991,true);
 drink(a,1.249,y,.472);return {a,wheel};
}
// Lettering painted on the spot, for the pieces that carry words.
function lettering(text,w,h,{bg='#0f4a38',ink='#fff3cf',edge='#ffd66b'}={}){
 if(typeof document==='undefined'||!document.createElement)return ivory;
 const c=document.createElement('canvas'),g=c.getContext?.('2d');if(!g?.fillText)return ivory;c.width=Math.round(w*400);c.height=Math.round(h*400);
 g.fillStyle=bg;g.fillRect(0,0,c.width,c.height);if(edge){g.strokeStyle=edge;g.lineWidth=c.height*.06;g.strokeRect(g.lineWidth,g.lineWidth,c.width-2*g.lineWidth,c.height-2*g.lineWidth)}
 let size=c.height*.62;const font=()=>g.font='900 '+size+'px "Hiragino Mincho ProN","Yu Mincho","Noto Serif CJK JP",serif';font();const wide=g.measureText(text).width;if(wide>c.width*.86){size*=c.width*.86/wide;font()}
 g.fillStyle=ink;g.textAlign='center';g.textBaseline='middle';g.fillText(text,c.width/2,c.height*.53);
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.42,roughness:.5})
}
// The poker table: round-shouldered, three seats, hands dealt and a pot going.
const backs=mat(0xa3122c,.5);
export function pokerTable(p,x,z,{felt=cloth,shell=walnut,yaw=0}={}){
 const a=group(p,x,0,z,yaw),Y=.95;
 const oval=w=>{const pts=[],n=56;for(let i=0;i<n;i++){const q=i/n*TAU,c=cos(q),s=sin(q),k=1/(Math.abs(c)**2.5+Math.abs(s)**2.5)**.4;pts.push([c*k*(1.12+w),s*k*(.88+w)])}return pts};
 const slab=(m,y,h,w)=>{const s=new T.Shape();oval(w-.025).forEach(([u,v],i)=>i?s.lineTo(u,v):s.moveTo(u,v));s.closePath();const b=Math.min(.022,h/3),g=new T.ExtrudeGeometry(s,{depth:h-2*b,bevelEnabled:true,bevelThickness:b,bevelSize:.025,bevelSegments:2}),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*.4+.5,uv.getY(i)*.4+.5);mesh(a,g,m,0,y+b,0).rotation.x=-PI/2};
 const line=(m,y,w,t)=>mesh(a,new T.TubeGeometry(new T.CatmullRomCurve3(oval(w).map(([u,v])=>vec(u,y,v)),true),90,t,7,true),m);
 profile(a,shell,0,0,0,[[.5,0],[.47,.07],[.25,.13],[.19,.3],[.23,.5],[.42,.66],[.5,.7]],36);for(const h of [.075,.56])ring(a,brass,0,h,0,h<.1?.47:.31,.022,44);
 slab(shell,Y-.27,.19,.01);slab(brass,Y-.09,.03,.035);slab(leather,Y-.07,.07,.02);line(leather,Y,-.0,.062);line(gold,Y+.022,-.085,.012);slab(felt,Y-.02,.035,-.1);line(gold,Y+.018,-.27,.006);ring(a,gold,0,Y+.018,0,.3,.007,48);
 const hand=(hx,hz,ry,open)=>{const h=group(a,hx,Y+.022,hz,ry);for(let k=0;k<5;k++){const q=(k-2)*.13;if(open)card(h,(k-2)*.085,.004+k*.004,Math.abs(k-2)*.012,-q,['spade','king','heart','king','spade'][k],.13);else{const c=group(h,(k-2)*.05,.004+k*.004,Math.abs(k-2)*.01,-q);box(c,ivory,0,0,0,.12,.004,.17);box(c,backs,0,.002,0,.1,.004,.15)}}};
 hand(0,.56,0,true);hand(-.72,-.06,PI/2-.25,false);hand(.72,-.06,-PI/2+.25,false);hand(.1,-.56,PI,false);
 [[0,0,7,100],[.13,.05,4,500],[-.12,.07,5,50],[.03,-.13,3,1000]].forEach(([u,v,n,c])=>stack(a,u,Y+.018,v,n,c,.058,true));
 for(const [u,v,n,c] of [[-.62,.36,6,500],[.62,.36,8,100],[-.5,-.44,5,1000],[.46,-.47,7,50]])stack(a,u,Y+.018,v,n,c,.052);
 drink(a,.86,Y+.018,.3);stool(a,-1.42,.12);stool(a,1.42,.12);return a
}
// The starting gate out on the track: five numbered stalls.
const turf=mat(0x2f8a45,.95),paint=mat(0x1b6b4c,.42,.2),flap=mat(0xf3c33d,.42);
export function raceGate(p,x,z,yaw=0){
 const a=group(p,x,0,z,yaw),G=.36,H=1.12,W=G*5;
 box(a,brass,0,.03,.1,W+.34,.05,1.5,.02);box(a,turf,0,.055,.1,W+.24,.04,1.4);for(let i=1;i<5;i++)box(a,ivory,(i-2.5)*G,.078,.42,.014,.006,.72);
 for(let i=0;i<=5;i++){const X=(i-2.5)*G;for(const q of [-.42,.02])box(a,paint,X,H/2+.05,q,.05,H,.06,.012);for(const y of [.36,.66])box(a,ivory,X,y,-.2,.035,.05,.44);ball(a,gold,X,H+.36,.02,.036);cyl(a,ivory,X,H+.3,.02,.014,.12)}
 box(a,paint,0,H+.13,-.18,W+.14,.24,.5,.03);for(const y of [H+.02,H+.245])box(a,brass,0,y,.075,W+.15,.022,.03);
 const tone=['#ffffff','#1c1c22','#d4202f','#2358c9','#f1c72c'];
 for(let i=0;i<5;i++){const X=(i-2)*G;plane(a,lettering(String(i+1),.24,.2,{bg:tone[i],ink:i===0||i===4?'#1c1c22':'#ffffff',edge:''}),X,H+.132,.078,.24,.19);
  for(const s of [-1,1]){const d=group(a,X+s*G*.44,0,.05,-s*.62);box(d,flap,-s*G*.2,.52,0,G*.4,.56,.03,.01);for(const y of [.36,.52,.68])box(d,paint,-s*G*.2,y,.018,G*.34,.03,.012)}}
 for(const s of [-1,1]){for(const q of [-.34,.5])cyl(a,black,s*(W/2+.13),.07,q,.07,.05,.07,18).rotation.z=PI/2;rod(a,ivory,[s*(W/2+.13),.5,.0],[s*(W/2+.13),.5,.76],.022);rod(a,ivory,[s*(W/2+.13),.06,.74],[s*(W/2+.13),.52,.74],.022)}
 return a
}
// The race course by night, painted all round what is seen through the opening.
function nightCourse(){
 if(typeof document==='undefined'||!document.createElement)return midnight;
 const c=document.createElement('canvas'),g=c.getContext?.('2d');if(!g?.createLinearGradient)return midnight;const w=c.width=2048,h=c.height=512;let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const sky=g.createLinearGradient(0,0,0,h*.72);for(const [k,v] of [[0,'#0a1238'],[.55,'#2a3f86'],[1,'#c9886c']])sky.addColorStop(k,v);g.fillStyle=sky;g.fillRect(0,0,w,h);
 for(let i=0;i<150;i++){g.fillStyle='rgba(255,250,230,'+(.3+.6*rnd()).toFixed(2)+')';g.fillRect(rnd()*w,rnd()*h*.4,2,2)}
 // Grandstand, tier on tier, full of people.
 const top=h*.4,base=h*.74;g.fillStyle='#1b1f45';g.fillRect(0,top,w,base-top);g.fillStyle='#e9dcc0';g.fillRect(0,top-12,w,14);g.fillStyle='#b3202f';for(let x=0;x<w;x+=64)g.fillRect(x,top-12,32,14);
 for(let r=0;r<9;r++){const y=top+16+r*(base-top-20)/9;g.fillStyle=r%2?'#272c5c':'#20244e';g.fillRect(0,y-7,w,17);for(let x=4;x<w;x+=9)if(rnd()<.8){g.fillStyle=['#ffd98a','#ff8a7a','#9fd4ff','#ffffff','#f2b6d8','#a8e6a1'][Math.floor(rnd()*6)];g.beginPath();g.arc(x+rnd()*4,y,3.4,0,TAU);g.fill()}}
 const turfy=g.createLinearGradient(0,base,0,h);turfy.addColorStop(0,'#3c9a4c');turfy.addColorStop(1,'#2f8a45');g.fillStyle=turfy;g.fillRect(0,base,w,h-base);g.fillStyle='#fffaf0';g.fillRect(0,base+3,w,5);for(let x=0;x<w;x+=26)g.fillRect(x,base+3,4,18);
 // Floodlights.
 for(let x=130;x<w;x+=300){g.fillStyle='#39406f';g.fillRect(x-4,h*.13,8,top-h*.13);const halo=g.createRadialGradient(x,h*.12,6,x,h*.12,120);halo.addColorStop(0,'#fffbe0ee');halo.addColorStop(.25,'#fff2c066');halo.addColorStop(1,'#fff2c000');g.fillStyle=halo;g.fillRect(x-120,0,240,h*.5);g.fillStyle='#fffdf0';for(let i=0;i<4;i++)for(let j=0;j<2;j++)g.fillRect(x-30+i*16,h*.09+j*15,11,10)}
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return new T.MeshBasicMaterial({map:t,side:T.DoubleSide,fog:false})
}
// A side wall with an arched opening, and the track outside it. Local to the
// wall: x runs along it, +z is into the hall. Returns nothing: it is all fixed.
const DOORWAY={x:-.39,r:1.3,h:2.65},dirt=mat(0xb9793f,.95);
export function raceEntrance(w){
 const {x:X,r,h}=DOORWAY,L=21.58,H=7.935,s=new T.Shape();s.moveTo(-L/2,0);s.lineTo(L/2,0);s.lineTo(L/2,H);s.lineTo(-L/2,H);s.closePath();
 const hole=new T.Path();hole.moveTo(X-r,.001);hole.lineTo(X-r,h);hole.absarc(X,h,r,PI,0,true);hole.lineTo(X+r,.001);hole.closePath();s.holes.push(hole);
 const g=new T.ExtrudeGeometry(s,{depth:.24,bevelEnabled:false,curveSegments:28}),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/L+.5,uv.getY(i)/H);mesh(w,g,wall,0,0,-.12);
 const a=group(w,X,0,0);
 // Frame: a green arch between two brass ones, lamps all the way round.
 const f=new T.Shape(),R=r+.3;f.moveTo(-R,0);f.lineTo(-R,h);f.absarc(0,h,R,PI,0,true);f.lineTo(R,0);f.lineTo(r-.01,0);f.lineTo(r-.01,h);f.absarc(0,h,r-.01,0,PI,false);f.lineTo(-r+.01,0);f.closePath();
 mesh(a,new T.ExtrudeGeometry(f,{depth:.62,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,curveSegments:28}),paint,0,0,-.34);
 for(const q of [r+.02,R-.01]){arch(a,gold,0,h,.31,q,.028);for(const k of [-1,1])rod(a,gold,[k*q,.02,.31],[k*q,h,.31],.028)}
 for(let i=0;i<=16;i++){const q=PI*i/16;ball(a,i%2?bulb:ember,cos(q)*(r+.155),h+sin(q)*(r+.155),.33,.052,.052,.04,10)}for(const k of [-1,1])for(let i=0;i<9;i++)ball(a,i%2?ember:bulb,k*(r+.155),.24+i*.29,.33,.052,.052,.04,10);
 // Its name over the arch.
 const b=group(a,0,h+r+.72,.26);box(b,darkBrass,0,0,0,3.1,.74,.12,.03);plane(b,lettering('動物レース 入口',2.9,.58),0,0,.066,2.92,.58);for(let i=-11;i<=11;i++)for(const k of [-1,1])ball(b,i%2?bulb:ember,i*.133,k*.335,.07,.027,.027,.022,8);
 // Turf rolled out into the hall between white rails.
 box(a,turf,0,.035,1.0,2.3,.05,2.6);for(const k of [-1,1]){for(const z of [.55,1.35,2.15])cyl(a,ivory,k*1.2,.42,z,.032,.84,.032,14);for(const y of [.45,.8])rod(a,ivory,[k*1.2,y,.3],[k*1.2,y,2.2],.028);ball(a,gold,k*1.2,.9,2.15,.06)}
 // Outside: rails, the dirt track with its lanes, the gate, and the stands.
 box(a,turf,0,-.04,-4.2,17,.1,8.2);box(a,dirt,0,.012,-2.9,16.4,.03,3.1);for(let i=0;i<=5;i++)box(a,ivory,0,.03,-1.45-i*.58,16.4,.008,.035);
 for(const z of [-4.75]){for(let x=-8;x<=8;x+=1)cyl(a,ivory,x,.35,z,.03,.7,.03,10);rod(a,ivory,[-8,.7,z],[8,.7,z],.035)}
 const gate=raceGate(a,-2.55,-2.75,.95);gate.scale.setScalar(1.35);
 mesh(a,new T.CylinderGeometry(8.1,8.1,6.6,72,1,true,PI/2,PI),nightCourse(),0,3.05,-.2).raycast=()=>{};
 mesh(a,new T.CylinderGeometry(8.1,8.1,4,48,1,true,PI/2,PI),new T.MeshBasicMaterial({color:0x0a1238,side:T.DoubleSide,fog:false}),0,8.34,-.2)
}
export function drape(p,x,z,w,h,m=ruby){
 const a=group(p,x,0,z),g=new T.PlaneGeometry(w,h,96,4),pos=g.attributes.position;
 for(let i=0;i<pos.count;i++){let X=pos.getX(i),Y=pos.getY(i)+h/2;pos.setXYZ(i,X,Y,.082*sin(X*20)*(.9+.15*cos(3*Y/h))+.031*sin(X*40))}
 g.computeVertexNormals();mesh(a,g,m);for(let s of [-1,1])rod(a,brass,[s*w*.497,0,.1],[s*w*.497,h,.1],.023)
}
export function column(p,x,z){
 const a=group(p,x,0,z);cyl(a,stone,0,3.91,0,.435,6.69,.385,44);
 const parts=[[0,.6],[.09,.63],[.174,.61],[.205,.56],[.285,.552],[.416,.48],[.485,.527],[.58,.527],[.628,.442]];
 profile(a,brass,0,0,0,parts.map(([y,r])=>[r,y]),44);profile(a,brass,0,0,0,parts.map(([y,r])=>[r,7.8-y]).reverse(),44);
 for(let y of [.69,.755,4.332,4.43,6.977,7.073])ring(a,gold,0,y,0,.441-y*.006,.018,40);
 for(let i=0;i<8;i++)rod(group(a,0,0,0,i*PI/4),brass,[0,.55,.434],[0,7.23,.385],.012,7);
}
export function lamp(p,x,y,z){
 const a=group(p,x,y,z);
 for(let i=-3;i<=3;i++){
  const h=.28+(.46-Math.abs(i)*.117);
  box(a,i%2===0?bulb:ember,i*.075,0,0,.047,h,.101);
  for(let s of [-1,1])box(a,brass,i*.075,s*h*.5,0,.063,.051,.14);
 }
 box(a,brass,0,0,.06,.552,.11,.046);box(a,brass,0,-.25,-.14,.108,.513,.35);
}
export function chandelier(p,x,y,z,size=1,rich=false){
 const a=group(p,x,y,z);a.scale.setScalar(size);
 const prism=new T.OctahedronGeometry(1);
 const diamond=(g,x,y,z,r,h,m)=>{mesh(g,prism,m,x,y,z).scale.set(r,h,r)};
 rod(a,brass,[0,1,0],[0,(7.93-y)/size,0],.044);
 for(const [radius,h] of [[.265,-.67],[.568,-.338],[.947,.028],[1.202,.317],[.648,1.041],[.26,1.484]]){
  ring(a,brass,0,h,0,radius,.034,44);ring(a,gold,0,h+.076,0,radius,.014,44);
  const count=Math.ceil(radius*(rich?74:35));
  for(let i=0;i<count;i++){
   const angle=TAU*i/count,xx=sin(angle)*radius,zz=cos(angle)*radius;
   diamond(a,xx,h-.132,zz,.048+.01*(i%3),.179+.041*(i%4),[crystal,bulb,gold,crystal,ivory,crystal][i%6]);
   if(i%3===0)ball(a,bulb,xx,h+.109,zz,.058,.091,.058,8);
  }
 }
 for(let i=0;i<(rich?16:9);i++){
  const arm=group(a,0,0,0,TAU*i/(rich?16:9));
  curve(arm,gold,[[0,-.563,0],[.41,-.441,0],[.93,-.161,0],[1.298,.132,0],[1.506,.215,0],[1.48,.458,0]],.026,19);
  cyl(arm,brass,1.48,.471,0,.041,.103,.147,14);ball(arm,bulb,1.48,.666,0,.094,.21,.094,12);
  for(let j=0;j<=15;j++){let t=j/15;diamond(arm,1.19-t*.922,.413+.303*t+.801*t*t,0,.039,.061,j%3===0?gold:crystal)}
 }
 diamond(a,0,-.865,0,.144,.355,bulb);return a;
}
export function medallion(p,x,y,z){
 const a=group(p,x,y,z);
 for(let k=-16;k<=16;k++){
  const q=k*.077;rod(a,k%2?brass:gold,[sin(q)*.775,cos(q)*.775,.415],[sin(q)*(k%2?1.34:1.278),cos(q)*(k%2?1.34:1.278),.415],.017,10,.04)
 }
 ring(a,brass,0,0,.419,.751,.047,64,true);ring(a,ember,0,0,.419,.696,.011,64,true);
 ball(a,darkwood,0,.005,.345,.699,.699,.085);ball(a,gold,0,-.135,.432,.313,.24,.023);
 for(let i of [-2,-1,1,2])ball(a,gold,i*.192,.351-.062*i*i,.431,.101,.143,.028).rotation.z=-i*.283;
}
export function bar(p){
 const a=group(p,-4.325,0,-5.612);
 box(a,walnut,0,.577,0,4.71,1.12,.978,.086);
 for(let i=-2;i<=2;i++){
  box(a,brass,.897*i,.571,.496,.806,.897,.044);box(a,darkwood,.897*i,.571,.519,.755,.834,.042);
  box(a,gold,.897*i,.571,.548,.169,.169,.039).rotation.z=PI/4;
 }
 box(a,brass,0,.973,0,4.81,.121,1.022,.054);box(a,stone,0,1.106,0,4.892,.181,1.154,.066);
 box(a,brass,0,.21,.638,4.67,.047,.044);box(a,gloss,0,1.842,-1.625,4.02,3.231,.28);
 for(let j=0;j<4;j++){
  const y=1.055+j*.539;
  box(a,walnut,0,y+.056,-1.241,3.867,.095,.47);box(a,bulb,0,y+.01,-1.017,3.83,.014,.024);
  for(let i=-8;i<=8&&j<3;i++){
   const h=.167+.074*((i*i+7*j+1)%3),b=group(a,i*.209,y+.105,-1.274);
   profile(b,[greenGlass,champagne,red,midnight][(i*i+3*i+j+4)%4],0,0,0,[[.077,0],[.078,h*.883],[.073,h],[.032,h+.045],[.024,h+.137]],12);
   cyl(b,ivory,0,h*.49,0,.0784,h*.441,.0784,12);cyl(b,brass,0,h+.133,0,.028,.032,.028,12);
  }
 }
 sign(a,'bar',0,3.342,-.965,2.24,.501);
 for(let i=-1;i<=1;i++){stool(a,i*1.383,1.074);drink(a,i*1.386,1.204,.19)}
 for(let i of [-1,1]){rod(a,brass,[i*1.496,3.112,0],[i*1.496,7.91,0],.017);cyl(a,brass,i*1.496,3.031,0,.291,.314,.083);ball(a,bulb,i*1.496,2.927,0,.211,.145,.208)}
}
function door(p,x,z,vip){
 const a=group(p,x,0,z),panels=[];
 const lounge=group(a,0,0,-1.009);
 box(lounge,wall,0,1.73,-.866,2.89,3.55,.153);box(lounge,walnut,0,1.69,-.748,2.625,3.39,.061);
 box(lounge,brass,0,1.802,-.689,2.236,2.717,.055);box(lounge,vip?wine:stone,0,1.795,-.651,2.151,2.632,.042);
 box(lounge,vip?carpet:stone,0,.041,0,2.6,.062,2.307);box(lounge,brass,0,.078,.971,2.57,.054,.109);
 box(lounge,darkwood,0,3.277,0,2.829,.296,2.139);box(lounge,bulb,0,3.122,0,2.216,.017,.18);
 for(const s of [-1,1]){
  box(lounge,walnut,s*1.291,1.578,0,.17,3.17,2.051);box(a,brass,s*1.272,1.584,.101,.126,3.255,.18);
  const joint=group(a,1.177*s,0,.084),leaf=group(joint,-1.177*s,0,-.084);panels.push({joint,s});
  box(leaf,walnut,s*.599,1.596,.094,1.147,3.157,.145);box(leaf,brass,s*.596,1.629,.178,.958,2.702,.038);
  box(leaf,vip?leather:midnight,s*.596,1.629,.209,.897,2.629,.036);
  for(let i=-2;i<=2;i++)box(leaf,brass,s*(.595+i*.153),1.657,.245,.021,2.347-Math.abs(i)*.41,.035);
  rod(leaf,brass,[s*.156,.997,.354],[s*.156,1.781,.354],.054);
  for(let h of [1.092,1.695])rod(leaf,gold,[s*.156,h,.229],[s*.156,h,.354],.034);
  lamp(a,s*1.391,2.277,.22);
 }
 sign(a,vip?'vip':'wc',0,3.497,.063,2.24,.502);
 if(vip){
  sign(lounge,'vip',0,2.419,-.482,1.266,.397);
  box(lounge,ruby,0,.491,-.216,1.684,.563,.611,.124);box(lounge,leather,0,.996,-.521,1.719,.734,.184,.087);
  cyl(lounge,brass,0,.416,.311,.288,.718,.148);cyl(lounge,walnut,0,.859,.311,.777,.12);cyl(lounge,brass,0,.932,.311,.778,.028);
  cyl(lounge,green,0,.952,.311,.703,.024);drink(lounge,-.43,.966,.251);stack(lounge,.321,.966,.292,8,1000,.065);stack(lounge,.468,.966,.231,12,500,.064);
  const seat=group(a,2.986,0,1.647,-.758);box(seat,ruby,0,.49,0,2.274,.766,.953,.23);box(seat,ruby,0,1.054,-.388,2.235,.824,.218,.106);
  box(seat,brass,0,.201,.015,2.289,.096,.944,.036);
  for(let s of [-1,1])box(seat,ruby,s*1.086,.956,.035,.28,.56,.9,.119);
  const side=group(a,1.869,0,1.119);cyl(side,brass,0,.292,0,.193,.56,.084);cyl(side,walnut,0,.624,0,.34,.09);drink(side,.07,.669,-.09);
 }else{
  box(lounge,brass,-.421,1.793,-.577,.931,1.302,.102,.047);box(lounge,mat(0x78a5b5,.17,.44),-.421,1.793,-.509,.847,1.226,.053,.026);
  box(lounge,bulb,-.421,2.482,-.45,.871,.04,.078);box(lounge,darkwood,-.421,.425,-.266,1.024,.738,.614,.065);
  box(lounge,stone,-.421,.848,-.243,1.083,.155,.707,.057);
  profile(lounge,ivory,-.421,.923,-.173,[[.17,0],[.269,.093],[.262,.126],[.224,.126],[.111,.037],[0,.037]]);
  curve(lounge,gold,[[-.421,.89,-.432],[-.421,1.224,-.432],[-.421,1.242,-.261],[-.421,1.175,-.23]],.026,13);
  box(lounge,wall,.236,1.211,-.084,.097,2.338,.993);box(lounge,ivory,.692,.902,-.438,.568,.537,.28,.047);box(lounge,ivory,.692,1.19,-.432,.621,.071,.317,.033);
  cyl(lounge,brass,.692,1.227,-.419,.055,.018);
  profile(lounge,ivory,.69,.064,-.057,[[.144,0],[.143,.213],[.3,.414],[.304,.537],[.28,.562],[.222,.537],[.134,.351],[0,.343]]);
  box(lounge,ivory,.69,.668,-.039,.59,.062,.727,.03);
 }
 return panels;
}
export function buildRoom(scene){
 const p=group(scene);p.name='Grand Hall';box(p,floor,0,-.134,1,22,.25,22);box(p,midnight,0,7.912,1,22,.207,22);
 for(let i=-5;i<=5;i++){
  box(p,darkBrass,i*2,-.007,1,.016,.017,22);box(p,darkBrass,0,-.007,i*2,22,.017,.016);
  for(let j=-4;j<=5;j++)box(p,gloss,i*2,.001,j*2,.263,.009,.263).rotation.y=PI/4;
  box(p,walnut,i*2,7.594,1,.223,.493,22);box(p,brass,i*2,7.355,1,.24,.055,22);box(p,brass,0,7.341,i*2,22,.047,.14);
 }
 box(p,carpet,0,.017,1.424,3.873,.042,18.28);
 const a=group(p,0,0,-8.73);
 box(a,wall,0,3.86,-.45,21.8,7.9,.37);
 for(let i=-3;i<=3;i++){
  const x=i*3.09;box(a,darkwood,x,1.886,-.18,2.992,3.81,.16);drape(a,x,.061,2.944,5.056,i%2?wine:ruby);
  arch(a,brass,x,3.842,.32,1.442,.093);arch(a,bulb,x,3.842,.31,1.332,.014);
  for(const s of [-1,1]){box(a,brass,x+1.44*s,1.898,.314,.122,3.85,.141);box(a,gold,x+1.329*s,1.911,.271,.039,3.85,.061)}
 }
 for(const s of [-1,1]){
  const w=group(p,s*10.193,0,1,-s*PI/2);if(s>0)raceEntrance(w);else box(w,wall,0,3.956,0,21.58,7.935,.24);
  for(let i=-2;i<=2;i++){if(i||s<0)drape(w,i*4.17,.174,2.874,6.746,i%2?wine:ruby);column(w,i*4.17+1.697,.501);if(i||s<0)lamp(w,i*4.17+1.697,3.111,1.029)}
  for(let z of [-5.03,1.033,6.121])chandelier(p,s*4.386,4.951,z,.71,false);
  for(let i=0;i<3;i++)column(a,s*(1.553+i*3.1),.886);
  for(let i=0;i<2;i++){column(p,s*7.45,-1.063+i*6.77);lamp(p,s*7.45,2.691,-.415+i*6.77)}
  for(let x of [1.562,4.655,7.751])lamp(a,x*s,2.98,1.492);
 }
 box(a,walnut,0,5.46,.273,22,.622,1.255);
 for(let h of [5.136,5.305,5.691,5.809,6.715,6.79,7.458])box(a,brass,0,h,.891,22,.074,.099);
 for(let h of [5.231,5.865])box(a,bulb,0,h,.924,22,.031,.069);
 for(let j=-36;j<=36;j++){const x=j*.289;box(a,brass,x,6.26,.881,.031,.863,.051);box(a,gold,x,6.261,.886,.149,.149,.067).rotation.z=PI/4}
 medallion(a,0,2.887,0);sign(a,'lounge',0,1.645,.538,2.382,.524);bar(p);
 // The entrance side, seen when a guest turns round.
 const e=group(p,0,0,11.75,PI);box(e,wall,0,3.956,-.1,21.8,7.935,.24);
 for(let i=-3;i<=3;i++)if(i){const x=i*3.05;drape(e,x,.1,2.7,5.3,i%2?wine:ruby);arch(e,brass,x,3.9,.34,1.4,.09)}
 for(const s of [-1,1])for(let i=0;i<3;i++){column(e,s*(1.75+i*3.05),.75);lamp(e,s*(1.75+i*3.05),2.9,1.3)}
 for(const s of [-1,1]){box(e,walnut,s*.72,1.72,.1,1.4,3.44,.16);box(e,brass,s*.72,1.72,.19,1.18,3.12,.04);box(e,ruby,s*.72,1.72,.215,1.06,3,.04);for(let i=0;i<4;i++)ball(e,gold,s*.72,1.0+i*.45,.25,.05,.05,.035);rod(e,gold,[s*.13,1.25,.34],[s*.13,2.1,.34],.04)}
 box(e,brass,0,3.52,.16,3.05,.12,.3);sign(e,'lounge',0,4.05,.3,2.5,.55);medallion(e,0,5.5,-.1);box(e,walnut,0,6.9,.3,21.8,.6,.8);for(const h of [6.62,7.2])box(e,brass,0,h,.72,21.8,.06,.08);
 const doors={vip:door(p,4.643,-6.41,true),wc:door(p,-8.512,-6.493,false)};
 chandelier(p,0,4.92,-.735,1.114);chandelier(p,0,5.208,5.56,.791);
 const bj=table(p,0,1.187),rl=table(p,-3.906,-.849,true);
 for(const [x,z] of [[-.12,-.2],[-4.277,-2.101]]){cyl(p,darkwood,x,.121,z,.492,.243,.492);ring(p,brass,x,.218,z,.488,.014,42)}
 const slots=group(p,4.987,0,-1.132,-.879);
 for(let i=0;i<3;i++){machine(slots,(i-1)*1.478,0,0,i);stool(slots,(i-1)*1.478,1.26)}
 const poker=pokerTable(p,-6.8,3.2,{yaw:.95});
 const bench=group(p,-2.04,0,3.2,.435);box(bench,walnut,0,.267,0,2.174,.342,.675,.087);
 box(bench,brass,0,.392,0,2.193,.073,.706,.036);box(bench,leather,0,.533,0,2.244,.235,.741,.096);
 box(bench,ruby,0,.817,-.319,2.202,.621,.162,.084);for(let j=-3;j<4;j++)ball(bench,gold,j*.284,.928,-.219,.031);
 return {hall:p,bj,rl,slots,doors,poker}
}
