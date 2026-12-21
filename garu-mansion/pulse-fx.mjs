// Stylised game cues. A fixed scratch quad and palette feed the existing mesh;
// no retained particle objects, render targets or wall-clock animation timers.
import {GUARD_CONTACT} from './guard-track.mjs';
const a=[0,0,0],b=[0,0,0],c=[0,0,0],d=[0,0,0],up=[0,1,0];
const glow=[1,.66,.16,1],ice=[.26,.91,1,1],white=[1,.99,.87,1];
const blue=[.025,.28,.66,1],silver=[.73,.84,.96,1],cloth=[.49,.34,.24,1];
const wood=[.69,.30,.09,1],porcelain=[.15,.44,.97,1],glass=[.62,.95,1,1];
const chalk=[.82,.78,.67,1],ember=[1,.31,.065,1];
const upholstered=['bench','seat','sofa','chair','stool'];
function stroke(m,x,y,z,X,Y,Z,sx,sy,sz,w,col){
 a[0]=x+sx;a[1]=y+sy;a[2]=z+sz;
 b[0]=x-sx;b[1]=y-sy;b[2]=z-sz;
 c[0]=X-sx*w;c[1]=Y-sy*w;c[2]=Z-sz*w;
 d[0]=X+sx*w;d[1]=Y+sy*w;d[2]=Z+sz*w;
 m.quad(a,b,c,d,up,col,1);
}
function active(s){
 const swing=s.playerSwing;
 return swing?.trace&&!s.p.hidden&&!s.p.transition&&swing.upper===s.p.upper&&swing.lastRoute===s.lastRoute?swing:null;
}
function ease(t){
 t=Math.max(0,Math.min(1,t));
 return t*t*(3-2*t);
}
export function pulseCamera(shot,s){
 const swing=active(s);
 if(!swing||s.reduceMotion||swing.age>=.35)return shot;
 const t=swing.age;
 // A short counter-movement, hard upward kick and one damped return.
 // Displace only this frame's camera; the player's aim never changes.
 const pull=ease(t/.024)*(1-ease((t-.024)/.021));
 const hit=ease((t-.024)/.038)*(1-ease((t-.082)/.108));
 const settle=ease((t-.125)/.091)*(1-ease((t-.216)/.134));
 shot.pitch+=-.009*pull+.121*hit-.024*settle;
 shot.yaw+=.018*hit-.007*settle;
 shot.y+=.042*hit-.009*settle;
 return shot;
}
function material(p){
 if(p.kind==='actor')return ember;
 if(p.kind==='entry')return p.index===0?glass:wood;
 if(p.kind==='solid'||p.object?.kind==='wall'||p.object?.kind==='table')return chalk;
 if(p.object?.kind==='vase'||p.object?.kind==='planter')return porcelain;
 if(p.object?.kind==='clock')return silver;
 if(upholstered.includes(p.object?.kind))return cloth;
 return wood;
}
// The trailing blue crescent follows the actual gloved hand. The outgoing
// streak is visual only, never a second hit. At most 30 quads, no FX timers.
function drawReflection(m,p,X,Y,Z,t,reduced){
 const rx=-p.dz,rz=p.dx,scale=Math.min(3.3,.70+p.distance*.068,p.distance*.43);
 if(t<.17){
  const u=t/.17,life=1-u;
  ice[3]=life*.96;white[3]=life*.98;
  for(let i=0;i<(reduced?6:12);i++){
   const theta=i*Math.PI/(reduced?3:6)+.24,cs=Math.cos(theta),sn=Math.sin(theta);
   const l=(i%3?.35:.67)*scale*(reduced?.42:.65+1.18*(1-life*life));
   const j=reduced?0:u*u*l*.91,w=(i%3?.032:.062)*scale*life;
   stroke(m,X+rx*cs*j,Y+sn*j,Z+rz*cs*j,X+rx*cs*l,Y+sn*l,Z+rz*cs*l,
    -rx*sn*w,cs*w,-rz*sn*w,.016,i%3?ice:white);
  }
 }
 if(reduced||t>=.275)return;
 const fade=1-ease((t-.092)/.18),reach=(.41+.88*ease(t/.128))*scale;
 // Short tapering crescent along the sweep, with a darker edge that stays
 // readable against the sunlit white walls.
 for(let i=0;i<7;i++){
  const a=i/7,b=(i+1)/7,l=a*reach,L=b*reach;
  const h=(.85*a-.72*a*a)*reach,H=(.85*b-.72*b*b)*reach;
  const w=(1-a)*fade*scale*.066;
  for(let pass=0;pass<2;pass++){
   const tone=pass?ice:blue,thick=w*(pass?.57:1);
   tone[3]=(pass?.95:.76)*fade;
   stroke(m,X+rx*l,Y+h,Z+rz*l,X+rx*L,Y+H,Z+rz*L,0,thick,0,(1-b)/(1-a),tone);
  }
 }
 // Slide off to the same side as the stereo tail. The trail detaches from
 // the contact quickly rather than covering Garu for the whole animation.
 const lead=Math.min(.87,.073+t*5.9),tail=.84*ease((t-.055)/.192);
 const dx=p.fromX-X+rx*1.66,dz=p.fromZ-Z+rz*1.66;
 for(let i=0;i<2;i++){
  const col=i?ice:white,w=i?.030:.060;
  col[3]=fade*(col===ice?.97:.71);
  stroke(m,X+dx*tail,Y+tail*1.36,Z+dz*tail,X+dx*lead,Y+lead*1.36,Z+dz*lead,
   rx*w,-w,rz*w,.52,col);
 }
}
export const pulseDelay=p=>p.reflected?GUARD_CONTACT:.022+Math.min(.028,p.distance*.0011);
export function drawPulse(m,s,guard=null){
 const swing=active(s);if(!swing)return;
 const t=swing.age,p=swing.trace,reduced=s.reduceMotion,delay=pulseDelay(p);
 const rx=-p.dz,rz=p.dx,accent=material(p);
 const socket=p.reflected&&guard&&Number.isFinite(guard.x);
 const endX=socket?guard.x-p.dx*.16:p.x,endY=socket?guard.y+.03:p.y,endZ=socket?guard.z-p.dz*.16:p.z;
 if(t<.15){
  // An incoming luminous ribbon leads the hit. Only its visual arrival is
  // staggered; collision and cost still resolve once on the input frame.
  const tail=ease((t-delay)/.105),lead=ease((t+.008)/(delay+.008));
  const x=p.fromX+(endX-p.fromX)*tail,y=p.fromY+(endY-p.fromY)*tail,z=p.fromZ+(endZ-p.fromZ)*tail;
  const X=p.fromX+(endX-p.fromX)*lead,Y=p.fromY+(endY-p.fromY)*lead,Z=p.fromZ+(endZ-p.fromZ)*lead;
  glow[3]=(1-tail)*(reduced?.25:.57);white[3]=(1-tail)*(reduced?.46:.93);
  stroke(m,x,y,z,X,Y,Z,.013*rx,.019,.013*rz,3,glow);
  stroke(m,x,y,z,X,Y,Z,.004*rx,.006,.004*rz,2.4,white);
 }
 const age=t-delay;
 if(p.kind==='air'||age<0||age>.35)return;
 // Preserve readability on the long gallery, but do not fill the screen
 // when the player is right up against a surface.
 const scale=Math.min(4.8,.52+p.distance*.115,p.distance*.45)*(reduced?.62:1);
 const X=endX-p.dx*.052,Y=endY,Z=endZ-p.dz*.052;
 if(p.reflected)return drawReflection(m,p,X,Y,Z,age,reduced);
 const hard=accent===chalk;
 // A broken outline expands on the contact plane and then clears the centre.
 if(!reduced&&age<.166){
  const u=age/.166,r=(.08+.49*(1-(1-u)**3))*scale,w=.046*(1-u)*scale;
  accent[3]=.80*(1-u);white[3]=.88*(1-u);
  for(let i=0;i<12;i++){
   const a=i*Math.PI/6+.12,cs=Math.cos(a),sn=Math.sin(a);
   const x=X+rx*r*cs,y=Y+r*sn,z=Z+rz*r*cs,h=r*(i%3?.247:.154);
   stroke(m,x-rx*sn*h,y+cs*h,z-rz*sn*h,x+rx*sn*h,y-cs*h,z+rz*sn*h,
    rx*cs*w,sn*w,rz*cs*w,.49,i%3?accent:white);
  }
 }
 // Short hot rays, followed by differently shaped, tumbling fragments. Stone
 // remains solid; wood splinters, glass slivers and blue ceramic chips differ.
 if(age<.192){
  const u=age/.192;
  white[3]=(1-u)*.97;accent[3]=(1-u)*.93;
  for(let i=0;i<(reduced?6:12);i++){
   const theta=i*2.39996,cs=Math.cos(theta),sn=Math.sin(theta);
   const r=(.14+(1-(1-u)**2)*(.49+.17*(i%4)))*scale,span=r*(.36+.08*(i%3)+.4*u);
   const w=(.019+.009*(i%4))*scale*(1-u),x=X-p.dx*age,z=Z-p.dz*age;
   stroke(m,x+rx*cs*span,Y+sn*span,z+rz*cs*span,x+rx*cs*r,Y+sn*r,z+rz*cs*r,
    -rx*sn*w,cs*w,-rz*sn*w,.03,i%3?accent:white);
  }
 }
 if(reduced)return;
 if(age>.025){
  const u=(age-.025)/.325,life=1-ease((u-.48)/.52);
  accent[3]=.96*life;white[3]=.85*life;
  for(let i=0;i<(hard?5:11);i++){
   const theta=i*2.4,r=(.18+u*(.63+.22*(i%4)))*scale;
   const travel=Math.min(.4*p.distance,.04+u*(.13+.084*(i%4))*scale);
   const side=Math.cos(theta)*r,x=X+rx*side-p.dx*travel,z=Z+rz*side-p.dz*travel;
   const y=Y+Math.sin(theta)*r*.58+scale*(u*.93-u*u*1.44);
   const twist=theta+u*(i%2?8:-6),cs=Math.cos(twist),sn=Math.sin(twist);
   const h=(accent===wood?.104:accent===glass?.133:.066)*scale*(.64+.23*(i%3));
   const w=(accent===wood?.024:accent===glass?.030:.051)*scale*(.58+.4*life);
   stroke(m,x-rx*cs*h,y-sn*h,z-rz*cs*h,x+rx*cs*h,y+sn*h,z+rz*cs*h,
    -rx*sn*w,cs*w,-rz*sn*w,accent===glass?.02:.51,i%3?accent:white);
  }
 }
}

// Synthesise two bounded mono game samples on demand. The low descending
// chord has a bright octave for phone speakers. All reflections are baked
// into the same clip so a loud action still costs just one managed voice.
function makePulse(audio,inside){
 const rate=audio.sampleRate,count=Math.ceil(rate*(inside?.94:.51));
 const clip=audio.createBuffer(1,count,rate),v=clip.getChannelData(0);
 const a=Math.round(rate*.073),b=Math.round(rate*.139),c=Math.round(rate*.233);
 let low=0,mid=0,phase=0,seed=738306,peak=0;
 for(let i=0;i<count;i++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  const t=i/rate,n=seed/2147483648-1;
  low+=(n-low)*.058;mid+=(n-mid)*.34;
  phase+=Math.PI*2*(62+125*Math.exp(-t*40))/rate;
  const strike=(.86*n+.38*mid)*Math.exp(-t*75);
  const chord=.64*Math.sin(phase)+.32*Math.sin(phase*2.03)+.16*Math.sin(phase*3.89);
  const body=(chord+1.34*low+.29*mid)*Math.exp(-t*12.5);
  const crack=t>.044?(mid-low)*.41*Math.exp((.044-t)*54):0;
  const room=inside?((i>=a?v[i-a]*.27:0)+(i>=b?v[i-b]*.25:0)+(i>=c?v[i-c]*.19:0)):0;
  const fade=Math.min(1,(count-1-i)/(.055*rate));
  v[i]=(Math.tanh((strike+body+crack)*Math.min(1,i/(.001*rate)))+room)*fade;
  peak=Math.max(peak,Math.abs(v[i]));
 }
 const gain=.93/Math.max(.93,peak);
 for(let i=0;i<count;i++)v[i]*=gain;
 return clip;
}
export function playPulse(audio,playVoice,inside=true){
 const key=inside?'pulseClip':'pulseGardenClip';
 const src=audio.createBufferSource(),gain=audio.createGain();
 src.buffer=audio[key]??=makePulse(audio,inside);gain.gain.value=.72;
 src.connect(gain);gain.connect(audio.destination);playVoice(src,audio.currentTime,null,gain);
}
