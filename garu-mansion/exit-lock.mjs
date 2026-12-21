// Independent shutters sit in front of the glass / timber so neither a
// prior breach nor an enemy's impact can visually remove a closed lock.
import {roomDoor} from './owner-room.mjs';
import {galleryY} from './balcony.mjs';
const dark=0x172832,brass=0xcc9b5a,bone=0xffe8bf,coral=0xff5541,mint=0x5effc1;
function keypad(m,p,opened,active,t){
 const {x,y,z}=p,led=opened?mint:active?coral:0x7a8890;
 const plate=(u,v,d,w,h,l,c,k=6)=>m.box(x+u,y+v,z+d,w,h,l,c,k);
 plate(0,0,-.035,1.07,1.31,.105,brass);
 plate(0,0,.034,.99,1.24,.08,dark);
 plate(0,.42,.08,.84,.045,.026,led,1);
 plate(0,.081,.08,.78,.49,.035,0x082332);
 // A squared padlock with a shackle that actually opens.
 plate(0,.005,.112,.33,.207,.037,led,1);
 plate(0,.004,.134,.044,.095,.01,dark);
 plate(.116,.176,.111,.05,.17,.035,led,1);
 plate(opened?.232:0,.258,.111,.282,.05,.035,led,1);
 plate(opened?.348:-.116,opened?.222:.176,.111,.05,opened?.077:.17,.035,led,1);
 for(let i=0;i<8;i++){
  const u=(i%4-1.5)*.19,v=i<4?-.29:-.441;
  plate(u,v,.088,.142,.095,.052,i===7?led:bone);
  plate(u,v,.116,i===7?.076:.024,.026,.008,i===7?dark:brass);
 }
 for(const k of [-1,1])for(const j of [-1,1])plate(k*.437,j*.562,.078,.035,.035,.013,brass);
 if(active){
  const h=2.46+Math.sin(t*3)*.047;
  m.diamond(x,h,z+.12,.185,.235,0xffe391,t,1);
  plate(0,-.93,.035,.036,.49,.034,brass);
 }
}
function keyOnGaru(m,p,n,t){
 const a=Math.atan2(n.x-p.x,p.z-n.z),y=(n.upper?galleryY:0)+1.21+Math.sin(t*3)*.052;
 const k=(u,v)=>[n.x+Math.cos(a)*u,y+v,n.z+Math.sin(a)*u];
 for(let i=0;i<10;i++){
  const b=i*Math.PI/5,c=b+Math.PI/5;
  m.rod(k(.158*Math.cos(b),.232+.158*Math.sin(b)),k(.158*Math.cos(c),.232+.158*Math.sin(c)),.037,i%3?0xffcb55:bone,6);
 }
 m.rod(k(0,.09),k(0,-.353),.049,0xffc558,6);
 for(const v of [-.2,-.31])m.rod(k(0,v),k(.119,v),.038,0xffdc8d,6);
 m.diamond(...k(0,.232),.068,.094,0x8ffbed,a,1);
 m.diamond(...k(-.143,.38),.052,.078,0xfff19c,a,1);
}
function privateDoor(m,s){
 const {x,z}=roomDoor,led=s.roomKey?mint:coral;
 const panel=(u,y,d,w,h,c,M=6)=>m.box(x+u,y,z+d,w,h,.031,c,M);
 for(const k of [-1,1]){
  const u=k*.634;
  m.box(x+u,1.447,z-.072,1.27,2.913,.141,0x643328,3);
  panel(u,1.46,.019,1.06,2.649,brass);
  panel(u,1.46,.05,.987,2.579,0x824e38,3);
  for(const j of [-1,1])panel(u+j*.385,1.46,.081,.029,2.397,brass);
  panel(u,1.46,.083,.579,1.68,dark);
  panel(u,1.46,.114,.041,1.243,0xffdda0,1);
  panel(k*.094,1.46,.093,.061,.483,brass);
 }
 panel(0,1.46,.127,.708,.609,brass);
 panel(0,1.46,.158,.629,.536,dark);
 panel(0,1.548,.189,.163,.148,led,1);
 panel(0,1.411,.189,.072,.16,led,1);
}
export function drawLocks(m,s,routes,T,t,panel,sealed,inside){
 const p=s.p;
 if(s.reduceMotion)t=0;
 if(!s.roomKey&&s.entered&&s.n?.state==='stun'&&s.n.stun>0&&!!s.n.upper===!!p.upper&&
  !s.n.transition&&Math.hypot(p.x-s.n.x,p.z-s.n.z)<12)keyOnGaru(m,p,s.n,t);
 if(p.upper)return;
 if(!s.roomOpen){
  if(Math.hypot(p.x-roomDoor.x,p.z-roomDoor.z)<27)privateDoor(m,s);
 }else if(Math.hypot(p.x-panel.x,p.z-panel.z)<24)keypad(m,panel,s.unlocked,sealed,t);
 if(!sealed&&!s.unlocked)return;
 const led=sealed?coral:mint;
 for(let i=0;i<2;i++){
  const x=routes[i].a.x,z=inside?11*T-.295:12*T+.33,face=inside?-1:1;
  if(Math.hypot(p.x-x,p.z-z)>18)continue;
  if(sealed){
   for(const k of [-1,1]){
    m.box(x,1.46+k*.42,z,2.13,.21,.075,dark,6);
    m.box(x,1.46+k*.42,z+face*.041,2.03,.05,.013,led,1);
   }
   m.box(x,1.46,z,.44,1.13,.087,brass,6);
   m.box(x,1.46,z+face*.055,.37,.39,.056,dark);
   m.box(x,1.46,z+face*.089,.25,.076,.024,led,1);
  }else{
   for(const k of [-1,1])m.box(x+k*.995,1.46,z,.061,1.03,.073,led,1);
  }
 }
 const vent=routes[3],v=inside?vent.b:vent.a;
 if(Math.hypot(p.x-v.x,p.z-v.z)<16){
  if(inside){
   m.box(v.x-.45,.076,v.z,1.39,.05,.167,dark);
   m.box(v.x-.45,.108,v.z,1.26,.019,.08,led,1);
  }else{
   m.box(3*T-.237,.73,v.z,.065,.19,2.12,dark);
   m.box(3*T-.282,.73,v.z,.03,.069,2.04,led,1);
  }
 }
}
