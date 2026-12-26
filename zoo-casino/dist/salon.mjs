// The VIP suite: a private room high above the city. Its two tables keep the
// spacing of the main hall, OFFSET metres away, so every seat carries over.
import {T,PI,TAU,group,mesh,mat,light,box,plane,ball,cyl,ring,rod,brass,gold,black,leather,darkwood,ivory,bulb,crystal} from './sculpt.mjs';
import {print,sign,table,pokerTable,drape,column,lamp,chandelier,medallion,drink,stack} from './decor.mjs';
const {sin,cos,abs}=Math;
export const OFFSET=60;
export const royal=mat(0x142c78,.78),velvet=mat(0x1d3c96,.72),lacquer=mat(0x0a0d1f,.13,.35),night=mat(0x101a3c,.5,.1);
// Midnight skyline, painted once and glowing on its own.
let view;
export function skyline(){
 if(view)return view;
 const c=document.createElement('canvas'),w=c.width=1536,h=c.height=640,x=c.getContext('2d');
 let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const sky=x.createLinearGradient(0,0,0,h);for(const [k,v] of [[0,'#050a24'],[.45,'#142a63'],[.72,'#4b3c86'],[.86,'#a4588a'],[1,'#f0a06a']])sky.addColorStop(k,v);
 x.fillStyle=sky;x.fillRect(0,0,w,h);
 for(let i=0;i<230;i++){x.fillStyle='rgba(255,250,225,'+(.25+.75*rnd()).toFixed(2)+')';const r=rnd()<.1?2.1:1.1;x.beginPath();x.arc(rnd()*w,rnd()*h*.55,r,0,TAU);x.fill()}
 const mx=w*.63,my=h*.24,halo=x.createRadialGradient(mx,my,20,mx,my,190);halo.addColorStop(0,'#fff3c4cc');halo.addColorStop(1,'#fff3c400');x.fillStyle=halo;x.fillRect(mx-190,0,380,h*.6);
 x.fillStyle='#fff6d6';x.beginPath();x.arc(mx,my,52,0,TAU);x.fill();x.fillStyle='#ecd9a6';for(const [a,b,r] of [[-15,-12,11],[17,8,14],[-8,21,8]]){x.beginPath();x.arc(mx+a,my+b,r,0,TAU);x.fill()}
 for(const [base,tone,min,max] of [[h,'#26265c',.25,.44],[h,'#10122f',.1,.36]])for(let p=-20;p<w;){
  const bw=34+rnd()*62,bh=h*(min+rnd()*(max-min));x.fillStyle=tone;x.fillRect(p,base-bh,bw,bh);if(rnd()<.3)x.fillRect(p+bw/2-2,base-bh-34,4,34);
  for(let yy=base-bh+10;yy<base-4;yy+=13)for(let xx=p+6;xx<p+bw-8;xx+=11)if(rnd()<.46){x.fillStyle=['#ffd98a','#ffeec2','#ffb867','#9fd4ff'][Math.floor(rnd()*4)];x.fillRect(xx,yy,5.5,7)}
  p+=bw+rnd()*7
 }
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return view=new T.MeshBasicMaterial({map:t})
}
export function windowWall(p,x,z,w,h,y=0,bays=5){
 const a=group(p,x,y,z),pane=mesh(a,new T.PlaneGeometry(w,h),skyline(),0,h/2+.5,-.35);pane.raycast=()=>{};
 box(a,lacquer,0,.25,-.05,w+.3,.6,.5,.05);box(a,gold,0,.57,.18,w+.3,.045,.08);box(a,gold,0,h+.5,0,w+.3,.14,.3);
 for(let i=0;i<=bays;i++){const q=(i/bays-.5)*w;box(a,darkwood,q,h/2+.5,-.08,.15,h,.2);box(a,gold,q,h/2+.5,.04,.05,h,.05)}
 for(const q of [.42,.74])box(a,brass,0,.5+h*q,-.08,w,.045,.08);
 for(let i=0;i<bays;i++)for(const s of [-1,1])rod(a,gold,[((i+.5)/bays-.5)*w,h*.985+.5,-.05],[((i+.5+s*.5)/bays-.5)*w,h*.82+.5,-.05],.018);
 return a
}
function sofa(p,x,z,yaw,w=2.3){
 const a=group(p,x,0,z,yaw);box(a,velvet,0,.45,0,w,.5,.95,.16);box(a,velvet,0,.95,-.4,w,.85,.24,.12);
 for(const s of [-1,1]){box(a,velvet,s*(w/2-.1),.72,.02,.26,.62,.95,.12);for(const z2 of [-.32,.36])cyl(a,gold,s*(w/2-.18),.11,z2,.035,.22,.05)}
 box(a,gold,0,.22,.02,w+.02,.05,.97);for(let i=-3;i<=3;i++)ball(a,gold,i*w*.125,1.02,-.26,.028);
}
function tower(p,x,z){ // champagne tower
 const a=group(p,x,0,z);cyl(a,lacquer,0,.42,0,.5,.84,.42,40);cyl(a,gold,0,.86,0,.54,.04,.54,40);ring(a,gold,0,.1,0,.44,.025,40);
 const wine=light(0xffc65c,1.1),glass=mat(0xe8f4ff,.1,.3);
 for(let t=0;t<4;t++){const n=4-t,y=.9+t*.19;for(let i=0;i<n;i++)for(let j=0;j<n-0;j++){const q=[(i-(n-1)/2)*.17,(j-(n-1)/2)*.17];cyl(a,glass,q[0],y+.05,q[1],.012,.1,.03,8);cyl(a,wine,q[0],y+.125,q[1],.075,.05,.03,14);ring(a,ivory,q[0],y+.152,q[1],.075,.006,14)}}
}
export function buildSalon(scene){
 // The root stays at the origin: batching bakes world positions into it.
 const root=group(scene),g=group(root,OFFSET,0,0),X=-1.95;root.name='VIP Suite';
 // Floor: black marble with gold inlay and a royal carpet.
 box(g,lacquer,X,-.13,4.5,14,.25,26);for(let i=-3;i<=3;i++){box(g,gold,X+i*2,-.003,4.5,.018,.012,26)}for(let j=-3;j<=8;j++)box(g,gold,X,-.003,j*2,14,.012,.018);
 box(g,royal,X,.012,3.2,7.6,.03,9.4);for(const [w,m] of [[7.7,gold],[7.2,brass]])for(const s of [-1,1]){box(g,m,X+s*w/2,.03,3.2,.035,.012,9.5*(w/7.7));box(g,m,X,.03,3.2+s*4.75*(w/7.7),w,.012,.035)}
 const inlay=group(g,X,.034,4.6);for(let i=0;i<16;i++){const r=group(inlay,0,0,0,i*TAU/16);box(r,i%2?brass:gold,0,0,i%2?.62:.78,.05,.012,i%2?.6:.95)}ring(inlay,gold,0,0,0,1.32,.022,60);ring(inlay,gold,0,0,0,.3,.02,40);
 // Ceiling.
 box(g,night,X,6.7,4.5,14,.2,26);for(let i=-3;i<=3;i++)box(g,gold,X+i*2,6.56,3,.1,.08,20);for(let j=-2;j<=5;j++)box(g,brass,X,6.55,j*2.4,14,.06,.09);
 // The city beyond the glass, between royal curtains.
 windowWall(g,X,-5.7,9.6,5.1,0,5);
 for(const s of [-1,1]){drape(group(g,X+s*5.35,0,-5.3),0,0,1.9,6.2,royal);column(g,X+s*4.35,-4.95);lamp(g,X+s*4.35,2.9,-4.4)}
 box(g,lacquer,X,6.15,-5.35,14,.75,.5);box(g,gold,X,5.8,-5.08,14,.06,.08);box(g,bulb,X,5.88,-5.05,14,.025,.04);
 for(let i=-20;i<=20;i++)ball(g,bulb,X+i*.33,6.2,-5.06,.03,.03,.03,8);
 for(const s of [-1,1]){
  const w=group(g,X+s*6.6,0,3,-s*PI/2);box(w,night,0,3.3,-.1,19,6.6,.2);
  for(let i=-2;i<=2;i++){box(w,lacquer,i*3.5,2.6,.04,2.7,4.2,.08,.03);for(const q of [-1,1]){box(w,gold,i*3.5+q*1.25,2.6,.1,.045,3.9,.04);box(w,gold,i*3.5,2.6+q*1.95,.1,2.5,.045,.04)}if(i%2===0)lamp(w,i*3.5+1.75,2.8,.4);else drape(group(w,i*3.5,.55,.08),0,0,2.2,3.9,velvet)}
 }
 chandelier(g,X,4.75,1.6,1.05,true);chandelier(g,X-3.7,5.1,-2.4,.55);chandelier(g,X+3.7,5.1,-2.4,.55);
 sofa(g,X-5.1,-3.3,.7);sofa(g,X+5.0,-2.7,-.75);
 for(const [x,z] of [[X-3.95,-3.55],[X+3.85,-3.1]]){cyl(g,gold,x,.3,z,.05,.6,.05,14);cyl(g,lacquer,x,.62,z,.36,.05,.36,32);ring(g,gold,x,.64,z,.36,.018,32);drink(g,x-.12,.65,z);stack(g,x+.14,.65,z+.05,8,1000,.06)}
 tower(g,X,-3.7);
 pokerTable(g,X-4.25,2.3,{felt:royal,shell:lacquer,yaw:.75});
 const bj=table(g,0,1.187),rl=table(g,-3.906,-.849,true);
 for(const [x,z] of [[-.413,.003],[-4.277,-2.101]]){cyl(g,darkwood,x,.121,z,.492,.243,.492);ring(g,gold,x,.218,z,.488,.014,42)}
 // The way in: a long gallery and a pair of tall doors.
 const Z=10.2,porch=group(g,X,0,Z),leaves=[];
 for(const s of [-1,1]){
  box(porch,lacquer,s*4.3,3.3,0,5.6,6.7,.3);box(porch,gold,s*1.56,1.95,0,.16,3.9,.42);box(porch,gold,s*4.3,.5,.2,5.4,.05,.05);
  const joint=group(porch,s*1.48,0,0),leaf=group(joint);leaves.push({joint,s});
  box(leaf,walnutLike,-s*.74,1.9,0,1.46,3.76,.13);for(const f of [-1,1]){box(leaf,gold,-s*.74,1.9,f*.075,1.24,3.5,.03);box(leaf,royal,-s*.74,1.9,f*.095,1.12,3.38,.03);for(const q of [.75,2.95]){const d=box(leaf,gold,-s*.74,q,f*.118,.26,.26,.025);d.rotation.z=PI/4}for(let i=0;i<4;i++)ball(leaf,gold,-s*.74,1.35+i*.36,f*.115,.045,.045,.03)}
  rod(leaf,gold,[-s*1.32,1.45,.2],[-s*1.32,2.35,.2],.04);
  const w=group(porch,s*2.5,0,4.6,-s*PI/2);box(w,night,0,2.6,-.12,9.4,5.3,.2);for(let i=-1;i<=1;i++){drape(group(w,i*3,.1,.06),0,0,1.8,4.4,royal);lamp(w,i*3+1.5,2.3,.22);cyl(w,ivory,i*3+1.5,1.2,.12,.12,2.4,.1,20)}
  const post=group(porch,s*1.95,0,1.6);cyl(post,gold,0,.5,0,.035,1,.035,14);ball(post,gold,0,1.04,0,.075);cyl(post,gold,0,.02,0,.17,.04,.17,24)
 }
 box(porch,lacquer,0,5.3,0,3.2,2.8,.3);box(porch,gold,0,3.93,.02,3.3,.12,.42);sign(porch,'vip',0,4.4,.24,2.3,.55);
 box(porch,royal,0,.02,5,2.5,.04,9.4);for(const s of [-1,1])box(porch,gold,s*1.27,.03,5,.04,.03,9.4);box(porch,night,0,5.25,4.6,5.2,.15,9.4);
 for(const z of [2.4,6])chandelier(porch,0,4.35,z,.34);
 // Local light: cool from the window, warm from the chandeliers.
 for(const [x,y,z,c,f] of [[X,3.9,1.6,0xffe2b0,30],[X,2.8,-4.2,0x8fb2ff,26],[X-3.7,3.9,-1.4,0xffd9a0,17],[X+2.3,3.9,.4,0xffd9a0,17],[X,3.4,Z+3,0xffe0b0,17]]){const p=new T.PointLight(c,f,9.5,2);p.position.set(x,y,z);g.add(p)}
 return {g:root,bj,rl,leaves,porch}
}
const walnutLike=mat(0x3a1c14,.35,.05);
