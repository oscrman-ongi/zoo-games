// Speech bubbles sit just above whoever is talking, in every scene.
export const crown={nu:2.02,ondas:2.09,kumo:2.3,arrow:1.89,garu:2.2,suzuki:2.16,ina:2.0,yoshio:2.05,pero:1.95};
const {min,max}=Math,clip=(v,a,b)=>max(a,min(b,v));
// Page: el is the bubble, view the 3D canvas, at the head as [x,y,z] in view
// pixels. The bubble looks for the free spot closest to that head: controls,
// scores and anything the scene asks to keep readable are never covered.
const UI='#places button,#places .recent,.liveTop button,.liveBar button,.liveBar .odds,.liveBar .liveHint,.plate:not([hidden]),.tags span,.verdict:not([hidden]),#table,#moment>*,.stare:not([hidden])';
let spot=null,obstacles=[],due=0,born=0;
// A new line starts from its own best place, not from where the last one was.
export function renew(){spot=null;born=performance.now()}
export function place(el,view,at,keep=[],now=performance.now()){
 if(el.dataset.pinned){delete el.dataset.pinned;held='';el.classList.remove('fixed')}
 const box=el.offsetParent?.getBoundingClientRect(),v=view.getBoundingClientRect();if(!box||!v.width)return;
 const w=el.offsetWidth,h=el.offsetHeight,W=box.width,oy=v.top-box.top,top=max(v.top,document.getElementById('hud').getBoundingClientRect().bottom)-box.top+8;
 const nav=document.getElementById('nav').getBoundingClientRect().top-box.top,floor=max(top,nav-h-8);
 const seen=at&&at[2]<1&&at[0]>-6&&at[0]<v.width+6&&at[1]>-40&&at[1]<v.height*.9;
 const right=at?(at[2]<1?at[0]>v.width/2:at[0]<v.width/2):true;
 const px=seen?at[0]+v.left-box.left:right?W+40:-40,py=seen?at[1]+oy:top+h/2,fy=seen&&at[3]!==undefined?at[3]+oy:py+44,wx=seen?px-w/2:right?W-w-14:14,wy=seen?py-h-13:top;
 if(now>due||spot?.el!==el.textContent){
  due=now+(now-born<300?40:220);
  obstacles=[...document.querySelectorAll(UI)].filter(o=>!o.closest('[hidden]')).map(o=>o.getBoundingClientRect()).filter(r=>r.width&&r.height).map(r=>[r.left-box.left,r.top-box.top,r.right-box.left,r.bottom-box.top]);
  const shield=keep.map(([a,b,c,d])=>[a+v.left-box.left,b+oy,c+v.left-box.left,d+oy]);
  // The speaker's own face counts too, though less than a control does.
  const cost=(x,y)=>{
   let c=Math.hypot(x-wx,(y-wy)*1.15);
   const over=(r,m)=>max(0,min(x+w+m,r[2])-max(x-m,r[0]))*max(0,min(y+h+m,r[3])-max(y-m,r[1]))/(w*h);
   for(const r of obstacles){const o=over(r,4);if(o)c+=500+4000*o}for(const r of shield){const o=over(r,0);if(o)c+=120+2600*o}
   if(seen)c+=900*max(0,min(x+w,px+30)-max(x,px-30))*max(0,min(y+h,fy+34)-max(y,fy-34))/4080;
   if(spot?.el===el.textContent)c+=.35*Math.hypot(x-spot.x,y-spot.y);return c
  };
  let best=[Infinity,0,0];const lo=8,hi=max(lo,W-w-8);
  for(let i=0;i<=12;i++)for(let y=top;y<=floor;y+=9){const x=lo+(hi-lo)*i/12,c=cost(x,y);if(c<best[0])best=[c,x,y]}
  const x0=clip(wx,lo,hi),y0=clip(wy,top,floor),c0=cost(x0,y0);if(c0<=best[0])best=[c0,x0,y0];
  const same=spot?.el===el.textContent&&now-born>300;spot={el:el.textContent,x:same?spot.x:best[1],y:same?spot.y:best[2],tx:best[1],ty:best[2]}
 }
 spot.x+=(spot.tx-spot.x)*.2;spot.y+=(spot.ty-spot.y)*.2;
 const {x,y}=spot,gap=py-(y+h),under=y-py;
 // The tail grows from whichever edge faces the speaker.
 let side='flat';
 if(!seen)side=right?(x+w>W-40?'right':'flat'):x<40?'left':'flat';
 else if(gap>4&&px>x-30&&px<x+w+30)side='';
 else if(under>30&&px>x-30&&px<x+w+30)side='up';
 else if(py+30>y&&py<y+h){if(px>x+w)side='right';else if(px<x)side='left'}
 el.dataset.side=side;el.style.setProperty('--tail',clip(px-x,18,w-18).toFixed(1)+'px');el.style.transform='translate('+x.toFixed(1)+'px,'+y.toFixed(1)+'px)'
}
// At the card table the bubble has one fixed place; only its tail finds the
// speaker, once per line, so nothing drifts while the camera moves.
let held='';
export function pin(el,at){
 const key=el.textContent;el.classList.add('fixed');if(key===held&&el.dataset.pinned)return;held=key;el.dataset.pinned='1';el.style.transform='none';
 const wide=innerWidth>innerHeight;el.dataset.side=at&&at[2]<1&&!wide?'':'flat';
 if(at)el.style.setProperty('--tail',clip(at[0]-el.offsetLeft,22,el.offsetWidth-22).toFixed(1)+'px')
}
// Break between phrases, never inside a word: a new chunk starts at a content
// word, while particles, endings and punctuation stay with the one before.
const words=globalThis.Intl?.Segmenter?new Intl.Segmenter('ja',{granularity:'word'}):null;
export function phrases(text){
 if(!words)return [...text];const out=[];
 for(const {segment:s} of words.segment(text)){const prev=out.at(-1);if(prev===undefined||!/^[ぁ-んー、。！？!?…」』）)\s]/.test(s)&&!/[「『（(ーお御A-Za-z]$/.test(prev)||/[、。！？!?…\s]$/.test(prev)&&!/^[、。！？!?…」』）)]/.test(s))out.push(s);else out[out.length-1]+=s}
 return out
}
function wrap(c,text,limit){
 const out=[];let line='';
 for(const ch of phrases(text)){if(line&&c.measureText(line+ch).width>limit&&!'、。！？…」ーっゃゅょッャュョ'.includes(ch)){out.push(line);line=''}line+=ch}
 if(line)out.push(line);return out
}
// Canvas: the same bubble for the filmed wheel, whose captions are painted.
export function paintBubble(c,w,h,u,at,{name,text,tone,k,top,bottom}){
 if(k<=0)return;const size=u*.041,pad=size*.75;
 c.save();c.font='bold '+size+'px sans-serif';c.textAlign='left';c.textBaseline='middle';
 const rows=wrap(c,text,min(w*.66,size*15)),bw=max(...rows.map(r=>c.measureText(r).width),size*4)+pad*2,bh=rows.length*size*1.4+size*1.45+pad*.55;
 const seen=at&&at[2]<1&&at[0]>0&&at[0]<w,ax=seen?at[0]:!at?w/2:(at[0]>w/2)===(at[2]<1)?w:0,edge=size*.6,x=clip(ax-bw/2,edge,w-bw-edge),y=clip((seen?at[1]:top)-bh-size*.85,top,bottom-bh),tail=clip(ax-x,size*1.3,bw-size*1.3);
 c.globalAlpha=min(1,k*1.6);c.translate(x+tail,y+bh);const s=.6+.4*k;c.scale(s,s);c.translate(-tail,-bh);
 c.beginPath();c.roundRect(0,0,bw,bh,size*.85);
 if(seen&&at[1]>y+bh){c.moveTo(tail-size*.5,bh-1);c.lineTo(tail+clip(ax-x-tail,-size,size),bh+min(size*.85,at[1]-y-bh));c.lineTo(tail+size*.5,bh-1)}
 c.shadowColor='#0009';c.shadowBlur=size*.6;c.shadowOffsetY=size*.2;c.strokeStyle='#4a1c12';c.lineWidth=size*.28;c.lineJoin='round';c.stroke();
 c.shadowColor='transparent';c.fillStyle='#fffaf0';c.fill();
 c.font='800 '+size*.76+'px sans-serif';const nw=c.measureText(name).width+size*.9;c.fillStyle=tone;c.beginPath();c.roundRect(pad*.7,size*.38,nw,size*1.12,size*.56);c.fill();c.fillStyle='#2a0f08';c.fillText(name,pad*.7+size*.45,size*.98);
 c.font='bold '+size+'px sans-serif';c.fillStyle='#2a1210';rows.forEach((r,i)=>c.fillText(r,pad,size*2.25+i*size*1.4));c.restore()
}
