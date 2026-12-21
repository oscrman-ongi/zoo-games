import {courtRight} from './villa-plan.mjs';
// Villa G | exterior
// Real openings through the nominal collision belt, rather than panes pasted
// onto tile walls. The screen, entrance, wrapped eaves and roof loggia each
// use their own setbacks. All measurements below are in world metres.
const WHITE=0xfffefa, CHALK=0xf5f4ef, LIMESTONE=0xe3e0d5, TRAVERTINE=0xece7d9;
const INK=0x273b41, SHADE=0x435455, BRONZE=0x82643e, BRASS=0xe4b875;
const OAK=0xc08c59, WALNUT=0x7b5038, CEDAR=0xae744b, LAMP=0xffe8af;
const GLASS=0x75b8c9, DARK_GLASS=0x316779, UP=[0,1,0], DOWN=[0,-1,0];
const ROUTE=[0x74edff,0xffcc79,0xcbabff,0x92efae];
const rad=Math.PI/2;
const rgb=(c,a=1)=>Array.isArray(c)?c:[(c>>16&255)/255,(c>>8&255)/255,(c&255)/255,a];
const add=(v,y)=>[v[0],y,v[2]];

// A wall's u is the absolute x (south/north) or z (east/west). Positive d
// projects toward the garden. Use 1-face sheets for finishes, independent of
// the thickness of the aperture, to keep this practical in the CPU fallback.
function wall(m,plane,nx,nz){
 const n=[nx,0,nz],right=[Math.abs(nz),0,Math.abs(nx)],left=[-right[0],0,-right[2]];
 const p=(u,y,d=0)=>nx?[plane+nx*d,y,u]:[u,y,plane+nz*d];
 const face=(a,b,h,k,d,c,mode=0)=>m.quad(p(a,h,d),p(b,h,d),p(b,k,d),p(a,k,d),n,rgb(c),mode);
 const cheek=(u,h,k,d,e,dir,c,mode=0)=>m.quad(p(u,h,d),p(u,h,e),p(u,k,e),p(u,k,d),dir>0?right:left,rgb(c),mode);
 const deck=(a,b,y,d,e,c,mode=0,under=false)=>m.quad(p(a,y,d),p(a,y,e),p(b,y,e),p(b,y,d),under?DOWN:UP,rgb(c),mode);
 function strip(a,b,h,k,d,e,c,mode=0,returns=c){
  face(a,b,h,k,e,c,mode);
  cheek(a,h,k,d,e,-1,returns,mode);cheek(b,h,k,d,e,1,returns,mode);
 }
 function box(a,b,h,k,d,e,c,mode=0){
  m.box(...p((a+b)*.5,(h+k)*.5,(d+e)*.5),nx?e-d:b-a,k-h,nx?b-a:e-d,c,mode);
 }
 function patch(points,d,c,mode=0){
  const v=points.map(([u,y])=>p(u,y,d)),color=rgb(c);
  for(let i=2;i<v.length;i++)m.tri(v[0],v[i-1],v[i],n,color,mode);
 }
 function line(a,h,b,k,w,d,c,mode=0){
  const s=.5*w/Math.hypot(b-a,k-h),i=s*(k-h),j=s*(a-b);
  patch([[a-i,h-j],[b-i,k-j],[b+i,k+j],[a+i,h+j]],d,c,mode);
 }
 function disc(u,y,d,r,c,mode=0,count=12){
  patch(Array.from({length:count},(_,i)=>[u+r*Math.cos(i*4*rad/count),y+r*Math.sin(i*4*rad/count)]),d,c,mode);
 }
 return {m,n,p,face,cheek,deck,box,strip,patch,line,disc};
}

function shell(m,T,routes){
 const L=3*T,R=18*T,N=2*T,S=12*T;
 return {m,T,L,R,N,S,s:wall(m,S,0,1),e:wall(m,R,1,0),n:wall(m,N,0,-1),w:wall(m,L,-1,0),
  win:routes[0].a.x,door:routes[1].a.x,flue:routes[2].a.x,air:routes[3].a.z};
}

// Plan fillets with independent radii: SE, SW, NW, NE. Normals are analytical,
// so light follows the curve of the facade, not the building's grid.
function outline(x0,x1,z0,z1,r){
 const pts=[];
 for(let i=0;i<4;i++){
  const k=Array.isArray(r)?r[i]:r,steps=Math.max(2,Math.ceil(3*Math.sqrt(k)));
  const u=(i===0||i===3)?x1-k:x0+k,v=i<2?z1-k:z0+k;
  for(let j=0;j<=steps;j++){
   const a=(i+j/steps)*rad;
   pts.push([u+k*Math.cos(a),0,v+k*Math.sin(a)]);
  }
 }
 return pts;
}
function band(m,path,lo,hi,c,mode=0,close=true){
 for(let i=0;i<path.length-(close?0:1);i++){
  const a=path[i],b=path[(i+1)%path.length],x=b[0]-a[0],z=b[2]-a[2],len=Math.hypot(x,z);
  m.quad(add(a,lo),add(b,lo),add(b,hi),add(a,hi),[z/len,0,-x/len],rgb(c),mode);
 }
}
function cap(m,path,y,c,mode=0,bottom=false){
 const col=rgb(c),n=bottom?DOWN:UP;
 for(let i=2;i<path.length;i++)m.tri(add(path[0],y),add(path[i-1],y),add(path[i],y),n,col,mode);
}
function canopy(m,path,y,h,soffit=OAK){
 cap(m,path,y,soffit,soffit===OAK?3:5,true);
 band(m,path,y,y+.044,BRONZE,6);band(m,path,y+.044,y+.095,INK,6);
 band(m,path,y+.095,y+h,WHITE,0);
 cap(m,path,y+h,CHALK,5);
}
function spot(m,x,y,z,r=.09){
 const circle=Array.from({length:10},(_,i)=>[x+r*Math.cos(i*Math.PI/5),0,z+r*Math.sin(i*Math.PI/5)]);
 cap(m,circle,y-.008,0xffefc7,1,true);
}
function terracePlant(m,x,y,z,r,h,phase=0){
 // Folded fan leaves, no alpha textures or sprites.
 for(let i=0;i<11;i++){
  const a=i*2.4+phase,dx=Math.cos(a),dz=Math.sin(a);
  const l=r*(i<7?1:.55),w=r*.17,ty=h*(i<7?.58:1)*(.82+.18*Math.sin(i*9));
  const p=(a,b,v=0)=>[x+l*a*dx-w*v*dz,y+ty*b,z+l*a*dz+w*v*dx];
  const stem=p(0,0),end=p(1,1),ridge=p(.43,.77);
  for(const s of [-1,1]){
   const lip=p(.42,.55,s),n=[-.42*dx-s*.64*dz,.64,-.42*dz+s*.64*dx];
   const c=rgb((s>0?[0x527e5e,0x2e6a5d,0x497861]:[0x90ad68,0x78a760,0x629866])[i%3]);
   m.tri(stem,lip,ridge,n,c);m.tri(ridge,lip,end,n,c);
  }
 }
}

function bay(w,a,b,lo,hi,panes,opts={}){
 const {depth=-.70,top=3.43,sill=LIMESTONE,glass=GLASS,alpha=.245,shadow=0xd8d9d1}=opts;
 
 // Splayed light wells with stone stools and oak soffits. The aperture
 // remains clear all the way to the interior lining at d=-2.75.
 w.face(a,b,.002,lo,.001,sill,5);
 w.face(a,b,hi,top,.001,CHALK);
 w.deck(a,b,lo,-2.75,.041,CHALK,5);
 w.deck(a,b,hi,-2.75,.015,shadow,0,true);
 w.cheek(a,lo,hi,-2.75,.019,1,shadow,5);
 w.cheek(b,lo,hi,-2.75,.019,-1,shadow,5);
 w.face(a,b,lo-.035,lo,.041,WHITE);
 w.face(a,b,lo,hi,depth,rgb(glass,alpha),4);
 // Single physical panes, with parallax from genuinely recessed frames.
 for(let i=0;i<=panes;i++){
  const u=a+i*(b-a)/panes,wd=(i===0||i===panes)?.038:.021;
  w.strip(u-wd,u+wd,lo,hi,depth-.039,depth+.052,INK,6,SHADE);
  if(i>0&&i<panes)w.face(u-wd,u-wd+.011,lo,hi,depth+.055,0xacb8ab,6);
 }
 for(const y of [lo,hi-.063])w.face(a,b,y,y+.063,depth+.04,INK,6);
 if(panes>=3){
  const d=depth+.006,t=(b-a)/panes,j=hi-lo;
  w.patch([[a+.15*t,lo],[a+.40*t,lo],[a+1.26*t,hi],[a+1.01*t,hi]],d,rgb(0xc5ebee,.12),4);
  w.patch([[a+1.33*t,hi],[a+1.41*t,hi],[a+.55*t,lo],[a+.47*t,lo]],d,rgb(0xe9fdff,.11),4);
  w.face(a,b,hi-j*.13,hi-.063,depth+.004,rgb(0x366374,.08),4);
 }
}
function pier(w,a,b,top=3.43,c=WHITE,mode=0){
 w.face(a,b,.005,top,0,c,mode);
 w.face(a,b,.015,.092,.021,SHADE,6);
 w.face(a,b,.092,.18,.022,TRAVERTINE,5);
}
function screen(w,a,b,y,k,count,depth=.085){
 w.face(a,b,y,k,depth-.09,0x4a372e,3);
 const step=(b-a)/count;
 for(let i=0;i<count;i++){
  const u=a+step*(i+.14);
  w.strip(u,u+step*.62,y,k,depth-.09,depth,i%3?CEDAR:OAK,3,WALNUT);
 }
}
function sconce(w,u,y=1.76,d=.045){
 // Slender opal batons clipped into bronze saddles, not floating lamps.
 w.strip(u-.087,u+.087,y-.52,y+.52,d,d+.045,INK,6);
 w.strip(u-.041,u+.041,y-.45,y+.45,d+.045,d+.106,0xffe5ac,1,LAMP);
 for(const dy of [-.463,.463])w.face(u-.076,u+.076,y+dy-.039,y+dy+.039,d+.11,BRASS,6);
}
function roundCorner(m,x,z,r,i,glass){
 const count=glass?8:5;
 const curve=(R)=>Array.from({length:count+1},(_,j)=>[x+R*Math.cos((i+j/count)*rad),0,z+R*Math.sin((i+j/count)*rad)]);
 const path=curve(r);
 if(!glass){
  band(m,path,0,3.44,CHALK,5,false);
  band(m,curve(r+.012),.09,.18,LIMESTONE,5,false);
  return;
 }
 band(m,path,.025,.31,CHALK,5,false);band(m,path,3.02,3.43,CHALK,0,false);
 band(m,path,.31,3.02,rgb(0x599dad,.42),4,false);
 band(m,curve(r+.015),.29,.345,INK,6,false);
 band(m,curve(r+.015),2.955,3.034,INK,6,false);
 // The curved window has its own pocket garden behind the glass.
 const inner=curve(r-1.58);
 band(m,inner,.16,3.13,TRAVERTINE,5,false);
 for(let j=0;j<=count;j+=2)m.box(path[j][0],1.65,path[j][2],.042,2.67,.042,INK,6);
 for(let j=0;j<2;j++){
  const v=curve(r-.76)[3+j*2];
  terracePlant(m,v[0],.30,v[2],.54,1.04+j*.72,i+j);
 }
 const p=[...path,[x,0,z]];
 cap(m,p,.31,LIMESTONE,5);cap(m,p,3.02,OAK,3,true);
 // Close the jambs where the arc meets the flat bays.
 for(const j of [0,count]){
  const u=path[j],b=inner[j],sgn=j===0?1:-1;
  m.quad(add(u,.31),add(u,3.02),add(b,3.02),add(b,.31),
   [sgn*(u[2]-b[2])/1.58,0,-sgn*(u[0]-b[0])/1.58],rgb(LIMESTONE),5);
 }
}

function deckAndForecourt(q){
 const {s,w,n,door,win,flue,air,L,R,N,S}=q;
 s.deck(L-1.2,R,.029,0,5.5,0xebe8dd,2);
 // The terrace returns under the eased corners. Without this fill the old
 // rectangular turf is visible through the two diagonal gaps by the pool.
 for(const u of [s,n]){
  if(u===s)u.deck(R-2.72,R,.043,-2.72,0,TRAVERTINE,2);
  u.deck(L,L+1.55,.043,-1.54,0,TRAVERTINE,2);
 }
 for(let x=L+.22;x<R;x+=1.88)s.deck(x,x+.014,.032,0,5.46,0xb9b6ae);
 for(const z of [.76,2.63,4.51])s.deck(L,R,.033,z,z+.014,0xb9b6ae);
 for(const x of [L+1.5,door-4.34,door+4.34,R-2.65]){
  s.deck(x-.018,x+.018,.034,0,5.46,BRONZE,6);
 }
 s.deck(L+1.50,R-2.65,.035,4.4,4.45,BRONZE,6);
 s.deck(L+1.50,R-2.65,.035,4.27,4.29,BRONZE,6);
 w.deck(N,S,.031,0,4.59,TRAVERTINE,2);
 // Quiet, continuous bronze joints around the floating entrance landing.
 const path=outline(door-4.1,door+4.1,S-.82,S+2.41,[1.04,1.04,.15,.15]);
 cap(q.m,path,.058,CHALK,5);band(q.m,path,.03,.058,BRONZE,6);
 const lip=outline(door-3.44,door+3.44,S-.7,S+1.82,[.78,.78,.12,.12]);
 cap(q.m,lip,.091,0xf9f5ed,5);band(q.m,lip,.058,.091,BRASS,6);
 for(const sign of [-1,1]){
  const u=door+sign*1.73;
  s.deck(u-.085,u+.085,.094,-.75,5.4,0x647675,5);
  s.deck(u-.025,u+.025,.096,-.75,5.4,BRASS,6);
 }
 for(const [side,center,index,dist] of [[s,win,0,1.78],[s,door,1,1.65],[s,flue,2,1.84],[w,air,3,1.8]]){
  const y=index===1?.10:.045;
  side.deck(center-.88,center+.88,y,.09,dist,0x849692,5);
  side.deck(center-.845,center+.845,y+.004,.13,dist-.035,index===1?0x304648:0xf1efe7,index===1?7:5);
  side.deck(center-.66,center+.66,y+.009,dist-.112,dist-.078,ROUTE[index],1);
  for(const sg of [-1,1]){
   const x=center+sg*.84;
   side.deck(x-.02,x+.02,y+.01,.19,dist-.10,ROUTE[index],1);
  }
 }
}

function groundFloor(q){
 const {m,s,w,e,n,win,air,door,flue,L,R,N,S}=q;
 roundCorner(m,R-2.68,S-2.68,2.68,0,true);
 roundCorner(m,L+1.50,S-1.50,1.50,1,false);
 roundCorner(m,L+1.50,N+1.50,1.50,2,false);
 // The east garden path now cuts through the former curved end window.
 m.box((46.75+R)/2,1.598,8.645,R-46.75,3.196,.79,CHALK,5);
 // Swim terrace: broad door-width glass, eased corners and narrow ribbed
 // piers. There is deliberately no wall behind the glass facing the pool.
 for(const [a,b] of [[9.05,14.3],[16.85,21.5],[23.9,29.6]])bay(e,a,b,.30,3.03,3,{depth:-.52,alpha:.19});
 for(const [a,b] of [[14.3,16.85],[21.5,23.9],[29.6,S-2.68]]){
  pier(e,a,b,3.43,WHITE,5);
  if(b-a>1.5){
   screen(e,a+.18,a+.99,.18,3.37,6);
   sconce(e,b-.57);
   e.face(b-.965,b-.954,.20,3.34,.009,0xc6bfb1);
  }
 }
 for(const [a,b] of [[10,14.1],[17.4,22.2]])bay(w,a,b,.65,2.84,3);
 for(const [a,b] of [[N+1.5,10],[14.1,17.4],[22.2,S-1.50]])pier(w,a,b,3.43,CHALK,5);
 screen(w,14.44,16.09,.2,3.37,10);sconce(w,16.77);
 screen(w,28.52,30.88,.2,3.37,14);
 for(const u of [11.31,12.8,18.6,20.1])w.face(u,u+.049,.65,2.84,-.23,BRASS,6);
 // The old rear facade now opens into an enclosed garden promenade.
 // Fill the outside corners up to the original curved returns, never
 // spanning a new passage with a door-height pane or exterior hedge.
 m.box((L+R)/2,3.33,2.82,R-L+.5,.19,6.24,CHALK,5);
 for(const [a,b] of [[L,11]]){
  m.box((a+b)/2,1.614,2.80,b-a,3.228,5.6,CHALK,5);
  const f=wall(m,a===L?a:b,a===L?-1:1,0);
  screen(f,.86,2.72,.20,3.12,8);sconce(f,4.11);
 }
 // The north and west galleries reach the sea; only the east bed remains.
 {
  const l=courtRight*q.T+.1,r=R+1;
  m.box((l+r)/2,.31,-1.73,r-l,.72,3.31,0x588659);
  m.box((l+r)/2,.96,-2.63,r-l,.89,.79,0x366454);
 }
 // South facade: the two ends of the entrance read differently: quieter
 // west guest wing and a long, open pool room east of the hearth.
 for(const [a,b] of [[11.65,16.55],[19.3,21.1],[25,27.8],[29.95,32.75],[36.1,38.7],[41.1,46.05]]){
  bay(s,a,b,.35,2.9,b-a>4?3:b-a>2.65?2:1,{depth:a>=25&&b<=32.75?-.29:-.74});
 }
 for(const [a,b] of [[L+1.5,11.65],[16.55,19.3],[21.1,25],[27.8,29.95],[32.75,36.1],[38.7,41.1],[46.05,R-2.68]]){
  pier(s,a,b,3.43,CHALK,5);
 }
 screen(s,9.90,10.96,.2,3.34,7);
 for(const u of [11.24,46.37])sconce(s,u,1.7,.019);
 // Window, door and air intake surrounds. Breakable parts are emitted by
 // addVillaMarkers; the rest of the wall and the actual apertures stay put.
 s.face(win-1.17,win+1.17,.32,2.95,.024,INK,6);
 s.face(win-1.07,win+1.07,.44,2.82,.042,0x213540);
 // Shadow lines and brass latch keep the operable sash distinct from the
 // large pool windows without relying on a single brightly coloured plate.
 for(const u of [win-1.166,win+1.166])s.strip(u-.038,u+.038,.36,2.96,.013,.107,BRONZE,6);
 s.box(win-1.22,win+1.22,2.926,3.035,.012,.161,WHITE,5);
 s.box(win-1.22,win+1.22,.30,.394,.007,.174,WHITE,5);
 for(const k of [-1,1]){
  const x=win+k*1.118;
  s.face(x-.03,x+.03,.415,2.88,.054,ROUTE[0],1);
 }
 s.face(win-1.13,win+1.13,2.835,2.872,.062,ROUTE[0],1);
 for(const sign of [-1,1]){
  const x=door+sign*1.049;
  s.strip(x-.033,x+.033,.082,2.984,.024,.109,BRASS,6);
 }
 s.face(door-1.05,door+1.05,2.89,2.953,.065,ROUTE[1],1);
 w.strip(air-1.2,air+1.2,.054,1.41,0,.088,0x657976,6);
 w.box(air-1.3,air+1.3,1.403,1.51,.011,.192,CHALK,5);
 for(const u of [air-1.15,air+1.15])for(const h of [.18,1.29])w.disc(u,h,.105,.017,BRASS,6,6);
 w.face(air-1.08,air+1.08,.13,1.30,.096,INK);
 w.face(air-1.1,air+1.1,1.305,1.352,.102,ROUTE[3],1);
 for(const u of [air-1.114,air+1.114])w.face(u-.02,u+.02,.13,1.35,.117,ROUTE[3],1);
 // Wrapped white stone chimney with a ribbed crown. Profile projects high
 // above the sunset terrace, matching the lower purple interaction marker.
 s.strip(flue-1.1,flue+1.1,.045,6.80,-1.48,.13,TRAVERTINE,5,LIMESTONE);
 s.box(flue-1.1,flue+1.1,3.5,6.80,-1.48,.118,TRAVERTINE,5);
 for(let i=0;i<6;i++)s.face(flue-1.10,flue+1.1,2.20+i*.74,2.211+i*.74,.138,0xb5b3aa,5);
 s.box(flue-1.19,flue+1.19,6.74,6.88,-1.55,.26,WHITE,5);
 s.box(flue-.95,flue+.95,6.88,7.44,-1.29,.035,INK,6);
 for(let i=0;i<4;i++)s.box(flue-1.05,flue+1.05,6.93+.127*i,6.962+.127*i,-1.36,.092,0x79817c,6);
 s.box(flue-1.17,flue+1.17,7.43,7.56,-1.52,.20,WHITE,5);
 s.strip(flue-.84,flue+.84,.12,2.17,.132,.171,INK,6);
 s.face(flue-.70,flue+.70,.2,2.012,.18,0x141c25);
 for(const u of [flue-.784,flue+.784])s.face(u-.026,u+.026,.2,2.122,.188,ROUTE[2],1);
 s.face(flue-.81,flue+.81,2.05,2.105,.19,ROUTE[2],1);
 s.box(flue-.98,flue+.98,2.17,2.30,.14,.245,LIMESTONE,5);
 s.box(flue-.96,flue+.96,.055,.17,.13,.217,INK,6);
 // Polished bronze arched fireback set into the chimney breast.
 for(let i=0;i<16;i++){
  const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
  const p=(t,r)=>[flue+r*Math.cos(t),1.28+r*Math.sin(t)];
  s.patch([p(a,.655),p(a,.724),p(b,.724),p(b,.655)],.193,i%2?BRASS:BRONZE,6);
  s.patch([p(a,.724),p(b,.724),[p(b,.724)[0],2.022],[p(a,.724)[0],2.022]],.186,0x5b544d,5);
 }
 for(const j of [-1,1]){
  s.face(flue+j*.691-.031,flue+j*.691+.031,.23,1.29,.198,BRASS,6);
 }
}

function entranceAndHall(q){
 const {m,s,n,door,N,S}=q;
 // A single luminous great room through the centre of the house. Its slab
 // deliberately covers the upper walk and both curved stair flights.
 const l=21.90,r=35.85;
 canopy(m,outline(l-.67,r+.67,N-.95,S+1.18,[1.02,1.02,.64,.64]),7.10,.44,CHALK);
 const east=wall(m,r,1,0),west=wall(m,l,-1,0);
 for(const wing of [east,west]){
  // The real side windows on the stair gallery look across the two
  // accessible sight lines. Never back them with a double-sided solid.
  wing.face(N,8.25,3.35,7.10,0,CHALK,5);
  wing.face(30.25,S,3.35,7.10,0,CHALK,5);
  for(const [a,b] of [[8.25,12.65],[15.92,26.85],[29.05,30.25]])wing.face(a,b,3.35,3.916,0,CHALK,5);
  wing.face(8.25,30.25,6.135,7.10,0,CHALK,5);
  wing.face(N+.45,S-.62,6.16,6.75,.018,INK,6);
  wing.face(N+.53,S-.7,6.21,6.70,.023,DARK_GLASS,4);
  for(let z=N+2;z<S-.8;z+=2.76)wing.face(z,z+.041,6.18,6.73,.038,BRONZE,6);
 }
 for(const w of [s,n]){
  w.face(l,r,3.424,7.10,0,CHALK,5);
  w.face(24.6,33.15,3.20,6.87,.025,INK,6);
  w.face(24.67,33.08,3.24,6.78,.036,DARK_GLASS,4);
  w.face(24.67,33.08,5.82,6.78,.042,0x5c92a3,4);
  w.face(24.67,33.08,5.76,5.82,.046,INK,6);
  w.face(24.7,33.04,5.70,5.731,.055,0x96bdc6,4);
  w.patch([[25,3.27],[25.56,3.27],[28.51,6.76],[27.95,6.76]],.048,rgb(0xc6ecf2,.19),4);
  w.patch([[25.71,3.27],[25.84,3.27],[28.79,6.76],[28.66,6.76]],.048,rgb(0xe7ffff,.27),4);
  for(let j=-3;j<=3;j++){
   const u=door+j*1.39;
   w.strip(u-.03,u+.03,3.18,6.86,.027,.138,INK,6,SHADE);
   w.face(u-.024,u-.009,3.25,6.76,.141,BRASS,6);
  }
 }
 for(const a of [l,r-2.37]){
  // Tall, veined stone blades, with shadow lines cut across the stone panels.
  s.strip(a,a+2.37,.04,7.10,0,.115,WHITE,5,LIMESTONE);
  for(let i=1;i<6;i++)s.face(a,a+2.37,i*1.178,i*1.178+.014,.121,0xdbd7c7,5);
  const uv=a===l?a+1.78:a+.59;
  screen(s,uv-.58,uv+.58,.135,6.93,8,.206);
  sconce(s,a===l?l+.57:r-.57,1.88,.119);
 }
 for(const u of [24.60,33.15]){
  s.strip(u-.28,u+.28,.037,6.98,0,.206,WHITE,5);
  s.face(u-.039,u+.039,.17,6.94,.213,BRONZE,6);
  s.face(u-.014,u+.014,.35,6.76,.216,LAMP,1);
 }
 const awning=outline(door-4.72,door+4.72,S-1.33,S+2.28,[1.78,1.78,.44,.44]);
 canopy(m,awning,3.015,.32);
 // Inset linear lamps and a bronze ceiling border under the deep porte-cochere.
 for(let j=-3;j<=3;j++)spot(m,door+j*1.17,3.014,S+.79);
 for(const u of [door-3.46,door+3.46]){
  s.deck(u-.043,u+.043,3.003,.15,1.33,LAMP,1,true);
 }
 s.deck(door-3.45,door+3.45,3.002,1.26,1.314,LAMP,1,true);
 for(let j=-3;j<=3;j++)spot(m,door+j*1.76,7.10,S+.68,.105);
}

function wings(q){
 const {m,e,w,s,n,L,R,N,S}=q;
 // An asymmetric pair of white ribbon roofs. A low west wing with a timber
 // shade frame opposes a curved, set-back glazed loggia above the pool.
 const eastPath=outline(35.70,R+1.32,N-.77,S+1.17,[3.96,.82,.51,3.43]);
 const westPath=outline(L-1.06,22.01,N-.64,S+.97,[.74,2.47,2.40,.45]);
 // Upper decks sit at 3.52. Keep the deep white reveal at the outer
 // eave but never cap across a walkable doorway at knee height.
 canopy(m,eastPath,3.34,.164);canopy(m,westPath,3.36,.144,CHALK);
 const outerLip=(points,test,lo,hi,c,mode=0)=>{
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[(i+1)%points.length];
   if(test(a[0])||test(b[0]))band(m,[a,b],lo,hi,c,mode,false);
  }
 };
 outerLip(eastPath,x=>x>35.72,3.504,3.82,WHITE);
 outerLip(westPath,x=>x<21.99,3.504,3.92,CHALK);
 for(let i=0;i<8;i++)spot(m,R+.72,3.34,9.59+i*2.81);
 for(const x of [10.1,12.5,15,17.9,20.6,37.4,42.67,45.3])spot(m,x,x<22?3.36:3.34,S+.52);
 for(const k of [e,w]){
  const y=k===e?3.329:3.348;
  k.deck(8.6,30.34,y,.27,.32,LAMP,1,true);
 }
 // Cedar shade frame over the west garden roof. Its air gaps break the
 // otherwise long roof line, especially on the walk to the side intake.
 for(const x of [10.30,21.97]){
  for(const z of [11.23,25.69])m.box(x,4.81,z,.20,2.56,.22,WALNUT,3);
  m.box(x,6.09,19.46,.24,.17,13.7,INK,6);
 }
 for(let j=0;j<18;j++)m.box(16.12,6.22,9.64+j*1.18,12.65,.16,.235,OAK,3);
 for(let i=0;i<3;i++)terracePlant(m,10.36,3.51,24.54+i*1.49,.65,1.05+.35*Math.sin(i*5),i);
 const brow=outline(35.68,R+.38,N+3.20,S-2.13,[3.28,1.38,.93,3.16]);
 canopy(m,brow,6.13,.37);
 const ext=wall(m,46.75,1,0);
 screen(ext,12.3,17.32,3.88,6.13,19,.14);
 // Glazed return around the end of the terrace. Single sheet, no opaque
 // parapet to hide the panelling behind it.
 const rail=outline(35.78,R+.66,N+.18,S-.41,[3.42,1.1,.64,2.85]);
 outerLip(rail,x=>x>35.79,3.51,3.95,LIMESTONE,5);
 outerLip(rail,x=>x>35.79,3.95,4.70,rgb(0x90c7ce,.28),4);
 outerLip(rail,x=>x>35.79,4.70,4.75,BRONZE,6);
 const gardenEdge=outline(R-2.45,R+.24,17.92,23.35,[.74,.45,.45,.74]);
 band(m,gardenEdge,3.82,4.28,WHITE,5);
 cap(m,gardenEdge,4.28,0x5e5546);
 for(let j=0;j<4;j++)terracePlant(m,R-.32,4.27,18.65+j*1.29,.71,.97+.14*Math.sin(j*2),j);
}

export function addVillaExterior(mesh,{T,routes}){
 const q=shell(mesh,T,routes);
 deckAndForecourt(q);
 groundFloor(q);
 entranceAndHall(q);
 wings(q);
 plantedEdges(q);
}

// Route fittings are separate from the expensive baked geometry. This lets
// an intact door and a broken door share one frame without masking damage.
export function addVillaMarkers(mesh,{T,routes,breached,t=0}){
 const {s,w,win,door,flue,air}=shell(mesh,T,routes);
 const broken=i=>!!breached?.has(i);
 if(!broken(0)){
  s.face(win-1.07,win+1.07,.45,2.81,.057,0x426f7b,4);
  s.face(win-1.07,win+1.07,1.60,2.81,.061,0x568aa0,4);
  s.face(win-1.07,win+1.07,2.60,2.81,.064,0x37586b,4);
  s.face(win-.065,win+.065,1.11,1.55,.098,BRONZE,6);
  s.strip(win-.033,win+.033,1.18,1.49,.099,.169,BRASS,6);
  s.patch([[win-.99,.46],[win-.77,.46],[win+.73,2.80],[win+.51,2.80]],.067,rgb(0x9cdeed,.42),4);
  s.face(win-.029,win+.029,.43,2.82,.083,0xc3dad4,6);
  s.face(win-1.07,win+1.07,1.29,1.342,.084,0xc3dad4,6);
 }else{
  for(const k of [-1,1]){
   s.patch([[win+k*1.07,.45],[win+k*.48,.45],[win+k*.72,.62],[win+k*1.07,1.20]],.068,0x8ac3ce,4);
   s.patch([[win+k*1.07,2.81],[win+k*.16,2.81],[win+k*.81,2.54],[win+k*1.07,2.05]],.067,0x71a4b3,4);
  }
 }
 if(!broken(1)){
  s.face(door-1.09,door+1.09,.074,3.04,.026,INK,6);
  entranceDoor(s,door);
 }else{
  for(let j=0;j<6;j++){
   const u=door-.99+.33*j;
   s.patch([[u,.103],[u+.32,.103],[u+.32,.22+.078*(j%3)],[u+.19,.35+.23*(j%2)],[u,.21]],.079,WALNUT,3);
  }
  s.line(door+.85,.26,door+.17,.11,.093,.11,BRASS,6);
  s.patch([[door-1,2.86],[door-.55,2.86],[door-.78,2.56],[door-1,2.02]],.075,CEDAR,3);
 }
 if(!broken(2)){
  for(let i=-2;i<=2;i++){
   const x=flue+.221*i;
   s.face(x-.021,x+.021,.25,.89+.11*(i%2),.205,0xa5988d,6);
   s.disc(x,.89+.11*(i%2),.209,.042,BRASS,6,6);
  }
  s.face(flue-.69,flue+.69,.61,.667,.208,0xce9e6a,6);
  s.line(flue-.60,.28,flue+.33,.41,.111,.195,WALNUT,3);
  s.line(flue-.24,.41,flue+.52,.30,.092,.198,CEDAR,3);
 }
 if(!broken(3)){
  for(let j=0;j<8;j++){
   const y=.17+.14*j;
   w.face(air-1.027,air+1.027,y,y+.063,.132,0x798d86,6);
   w.deck(air-1.027,air+1.027,y+.063,.094,.133,0xb7ccba,6);
  }
  w.face(air-.038,air+.038,.13,1.30,.155,INK,6);
 }
 // Pulsing threshold inlays mark the exact interaction points, not a
 // freestanding model one metre in front of the wall.
 for(let i=0;i<4;i++){
  const u=i===3?air:routes[i].a.x,side=i===3?w:s,half=.19+.065*Math.sin(t*3+i);
  side.deck(u-half,u+half,i===1?.117:.064,1.27,1.38,ROUTE[i],1);
 }
}

function entranceDoor(s,door){
 for(const sg of [-1,1]){
  const l=sg===-1?door-1.005:door+.009,h=l+.996;
  s.face(l,h,.095,2.886,.069,WALNUT,3);
  for(let j=0;j<6;j++){
   const u=l+.009+j*.164;
   s.face(u,u+.157,.14,2.837,.078,[0x95603c,0x9f6b48,0xa26b42,0x915e3f][j%4],3);
  }
  // Narrow, stepped inlay and a fan of rays around the owner's G.
  // These leaves are part of the door: they vanish when it breaks.
  const outer=door+sg*.923;
  for(const t of [0,.061]){
   s.line(outer-sg*t,.257,outer-sg*t,2.726,.014,.092,BRASS,6);
   s.line(outer-sg*t,2.726,door+sg*.076,2.726,.016,.092,BRASS,6);
  }
  for(let j=0;j<4;j++){
   const upper=2.105+(j-1.5)*.205;
   const start=door+sg*.219,end=door+sg*.799;
   s.patch([[start,2.109+(j-1.5)*.076],[end,upper-.025],[end,upper+.023]],.095,j%2?BRASS:OAK,6);
  }
  const center=door+sg*.564;
  s.face(center-.201,center+.201,.553,1.597,.087,0x4e3325,3);
  s.face(center-.169,center+.169,.594,1.555,.091,0x714a31,3);
  s.patch([[center,1.46],[center+.076,1.092],[center,.704],[center-.076,1.092]],.094,BRASS,6);
  s.patch([[center,1.359],[center+.044,1.092],[center,.82],[center-.044,1.092]],.099,INK,6);
  const u=door+sg*.157;
  s.face(u-.056,u+.056,.65,1.66,.093,0x392f28,6);
  s.strip(u-.026,u+.026,.70,1.62,.094,.188,BRASS,6,BRONZE);
  s.face(u-.019,u-.006,.71,1.61,.191,0xffdfa0,6);
  s.face(l,h,.15,.208,.092,BRONZE,6);
  for(const y of [.48,1.69,2.65])s.face(l,h,y,y+.013,.089,BRASS,6);
 }
 s.disc(door+.278,1.04,.097,.059,BRASS,6);
 s.disc(door+.278,1.05,.102,.02,INK,6,8);
 s.face(door+.266,door+.29,1.003,1.04,.104,INK);
 // Inlaid Garu seal: long ears and an open brass G, backlit on smoky enamel.
 const y=2.105;
 s.disc(door,y,.100,.323,BRASS,6,24);
 s.disc(door,y,.104,.300,INK,6,24);
 for(const k of [-1,1]){
  s.patch([[door+k*.082,y+.138],[door+k*.176,y+.099],[door+k*.253,y+.235],[door+k*.246,y+.286],[door+k*.191,y+.245]],.108,BRASS,6);
 }
 for(let i=0;i<13;i++){
  const a=.70+i*.43,b=a+.46;
  s.line(door+.175*Math.cos(a),y-.036+.175*Math.sin(a),door+.175*Math.cos(b),y-.036+.175*Math.sin(b),.041,.113,BRASS,6);
 }
 s.face(door+.010,door+.188,y-.068,y-.029,.117,LAMP,1);
 s.face(door+.15,door+.19,y-.147,y-.064,.117,BRASS,6);
}

// Framing the view. All high planting is in the non-walkable north wall or
// the reveal inside a sill, never on top of a path or the player's markers.
function plantedEdges({m,s,w}){
 function trough(t,u,width,y,r,h){
  t.box(u-width/2,u+width/2,y,y+.14,-.46,.12,CHALK,5);
  t.face(u-width/2,u+width/2,y+.055,y+.067,.127,BRONZE,6);
  t.deck(u-width/2+.048,u+width/2-.048,y+.15,-.44,.078,0x735a43);
  for(let j=-1;j<=1;j++){
   const p=t.p(u+j*width*.306,y+.145,-.23);
   terracePlant(m,p[0],p[1],p[2],r,h*(j===0?1.0:.78),u+j);
  }
 }
 trough(s,12.83,2.07,.35,.45,.72);
 trough(s,44.77,2.14,.35,.50,.74);
 trough(w,11.31,2.28,.65,.53,.78);
 // A loose rhythm of clipped, faceted cypress crowns and olive green
 // lower branches gives the upper windows and the pool a garden horizon.
 for(let i=0;i<13;i++){
  const x=[6.9,8.2,13.8,16.8,21.1,29.5,36,40,45.5,50.9,52.1,56.8,60][i];
  // Here the court reaches the water; only the side beds retain cypresses.
  if(x>10&&x<courtRight*2.75+1)continue;
  const z=(x>10?-2.56:1.32)+.42*Math.cos(i*2.19),radius=.58+.21*Math.sin(i*3.61),h=2.75+.87*Math.sin(i*2.38)+.65*(i%3);
  const forms=[[.68,.42],[h*.42,.98],[h*.72,.76],[h,.088]];
  for(let j=0;j<3;j++){
   const point=(a,k)=>[x+Math.cos(a)*radius*forms[k][1],forms[k][0],z+Math.sin(a)*radius*forms[k][1]];
   for(let n=0;n<6;n++){
    const a=n*Math.PI/3,b=(n+1)*Math.PI/3,d=(a+b)/2;
    const norm=[Math.cos(d),j===0?-.1:.24,Math.sin(d)];
    const c=[[0x40654f,0x366352,0x4d774d],[0x537f58,0x42735e,0x598258],[0x6e945f,0x56865e,0x729556]][j][i%3];
    m.quad(point(a,j),point(b,j),point(b,j+1),point(a,j+1),norm,rgb(c));
   }
  }
 }
}
