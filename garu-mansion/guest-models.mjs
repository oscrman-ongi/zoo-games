// In-game port of オンダス・矢印 3Dモデル.html. Only the source's numerical
// profiles, vector contours and joint landmarks are used, never its viewer.
// +Z is the nose locally. Like Garu, yaw 0 looks down world -Z.
import {yaji,ondas,coat} from './guest-faces.mjs';

const {sin,cos,PI,hypot,max,min}=Math, TAU=2*PI;
const clip=x=>max(0,min(x,1)),ease=x=>clip(x)**2*(3-2*clip(x));
const rgb=(c,mode=8)=>[(c>>16)/255,((c>>8)&255)/255,(c&255)/255,mode];
// 8 = Garu's soft outline shading. 1 keeps the tiny eyes legible, 6 is brass.
const materials={
 cream:rgb(0xf6eacc),ink:rgb(0x382417,0),iris:rgb(0xffda4f,1),mouth:rgb(0x71341f),
 blush:rgb(0xf69c82),tongue:rgb(0xec816e),white:rgb(0xfffaf0,1),edge:rgb(0x443324),
 teal:rgb(0x68b2aa),groove:rgb(0x366966),sky:rgb(0x528cc0),blue:rgb(0x295980),ice:rgb(0x9cd8e9),
 tan:rgb(0xe4ae6e),mask:rgb(0x452b20),nose:rgb(0x201715),paw:rgb(0xb97b46),ear:rgb(0x724332),
 navy:rgb(0x394d70),night:rgb(0x1f2b44),lapel:rgb(0x526887),collar:rgb(0xe1e9f1),
 red:rgb(0xe23940),ruby:rgb(0xb52335),gold:rgb(0xffcf6e,6),leather:rgb(0x824226),
 seam:rgb(0xb9743c),shoe:rgb(0x462e21),paper:rgb(0xfff6df)
};
const colors=Object.values(materials), idx=Object.fromEntries(Object.keys(materials).map((s,i)=>[s,i]));
const norm=a=>{const len=hypot(...a)||1;return a.map(k=>k/len)};
const sub=(a,b)=>a.map((k,i)=>k-b[i]);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const loop=(n,fn)=>Array.from({length:n},(_,i)=>fn(TAU*i/n,i));

// This builder runs once, not when a guest arrives or when a round restarts.
// The renderer receives its usual interleaved position/normal/colour/material.
function part(build,closed=true){
 const v=[],f=[];
 function vertex(p,n,ao=1){v.push([p,norm(n),ao]);return v.length-1}
 function tri(a,b,c,color){
  const dir=cross(sub(v[b][0],v[a][0]),sub(v[c][0],v[a][0]));
  if(dot(dir,dir)<1e-19)return;
  const A=dot(v[a][1],dir),B=dot(v[b][1],dir),C=dot(v[c][1],dir);
  // The 2D fallback shades a triangle with the first vertex normal.
  if(Math.abs(B)>Math.abs(A)&&Math.abs(B)>Math.abs(C))[a,b,c]=[b,c,a];
  else if(Math.abs(C)>Math.abs(A))[a,b,c]=[c,a,b];
  if(A+B+C<0)[b,c]=[c,b];
  f.push(a,b,c,idx[color]);
 }
 function bridge(a,b,c,closed=true){
  for(let i=0;i<a.length-(closed?0:1);i++){
   const j=(i+1)%a.length;
   tri(a[i],a[j],b[i],c);tri(b[i],a[j],b[j],c);
  }
 }
 function cap(ring,p,c){ring.forEach((a,i)=>tri(a,ring[(i+1)%ring.length],p,c))}
 build({vertex,tri,bridge,cap});
 const verts=new Float32Array(v.flat(2)),planes=closed?new Float32Array(f.length):null;
 // Precompute local face planes once. The viewpoint is transformed only
 // once per joint, instead of expanding and uploading every hidden polygon.
 if(planes)for(let i=0;i<f.length;i+=4){
  const a=v[f[i]][0],b=v[f[i+1]][0],c=v[f[i+2]][0];
  const n=norm(cross(sub(b,a),sub(c,a)));
  planes.set(n,i);planes[i+3]=dot(a,n)-.015;
 }
 return {v:verts,f:new Uint16Array(f),planes,tmp:new Float32Array(verts.length)};
}

// Front colour patches are part of the head surface, not alpha-mapped planes.
// Same elliptical section and seam indices for the cheek, profile and back.
function shell(b,chart,base){
 const {profile:p,sides:n,uv,first,last,groups}=chart;
 const samples=p.map(([y,w,d],i)=>{
  const [dy,dw,dd]=sub(p[min(p.length-1,i+1)],p[max(0,i-1)]);
  return [w,d,dw/dy,dd/dy];
 });
 const shared=new Map();
 function section(angle,y,k){
  const key=(angle+10000)*30000+Math.round(y*10000);
  if(shared.has(key))return shared.get(key);
  const f=(y-p[k][0])/(p[k+1][0]-p[k][0]);
  const [w,d,r,s]=samples[k].map((a,i)=>a+f*(samples[k+1][i]-a));
  const t=PI*.5*angle/1e4,x=sin(t),z=cos(t);
  const n=[d*x,-d*r*x*x-w*s*z*z,w*z];
  const shade=chart===coat?.83+.17*clip((1.2-y)*3.9):
    chart===ondas?.88+.12*clip((y-.86)*2.8):
    .99-.084*Math.exp(-((y-.87)**2)*35);
  const id=b.vertex([x*w,y,z*d],n,shade);
  shared.set(key,id);return id;
 }
 for(let j=0;j<uv.length;j+=2){
  const y=uv[j+1]*.0001;
  let k=first;
  while(k<last-1&&p[k+1][0]<y)k++;
  section(uv[j],y,k);
 }
 for(const [name,f] of Object.entries(groups)){
  for(let i=0;i<f.length;i+=3)b.tri(f[i],f[i+1],f[i+2],name);
 }
 let prev;
 for(let j=1;j<p.length-1;j++){
  const ring=loop(n*2,(_,i)=>section(Math.round((i/n*2-1)*1e4),p[j][0],j));
  if(prev){
   if(j>first&&j<=last)b.bridge([...prev.slice(n),prev[0]],[...ring.slice(n),ring[0]],base,false);
   else b.bridge(prev,ring,base);
  }else b.cap(ring,b.vertex([0,p[0][0],0],[0,-1,0]),base);
  prev=ring;
 }
 b.cap(prev,b.vertex([0,p.at(-1)[0],0],[0,1,0]),base);
}
function oval(b,x,y,z,w,h,d,col,n=8,steps=4,tilt=0){
 const ct=cos(tilt),st=sin(tilt);
 const at=(u,v,t)=>b.vertex([x+w*u,y+h*v*ct-d*t*st,z+h*v*st+d*t*ct],
  [u/w,v/h*ct-t/d*st,v/h*st+t/d*ct],.925+.075*v);
 let prev;
 for(let i=1;i<steps;i++){
  const a=(i/steps-.5)*PI;
  const ring=loop(n,t=>at(cos(a)*cos(t),sin(a),cos(a)*sin(t)));
  if(prev)b.bridge(prev,ring,col);else b.cap(ring,at(0,-1,0),col);
  prev=ring;
 }
 b.cap(prev,at(0,1,0),col);
}
// Rows are [height, radius, colour of the band below, x, z, depth ratio].
function bands(b,rows,n=8){
 let prev;
 for(let i=0;i<rows.length;i++){
  const [y,r,c,x=0,z=0,q=1]=rows[i];
  if(!r){b.cap(prev,b.vertex([x,y,z],[0,1,0]),c);break}
  const before=rows[max(0,i-1)],after=rows[min(rows.length-1,i+1)];
  const dy=after[0]-before[0],dr=after[1]-before[1];
  const ring=loop(n,a=>b.vertex([x+r*cos(a),y,z+r*q*sin(a)],[dy*cos(a),-dr,dy*sin(a)/q],i?.99:.86));
  if(prev)b.bridge(prev,ring,c);
  else b.cap(ring,b.vertex([x,y,z],[0,-1,0]),c);
  if(i===rows.length-1)b.cap(ring,b.vertex([x,y,z],[0,1,0]),c);
  prev=ring;
 }
}
// Extruded, bevelled polygon. Concave forms may supply an explicit fan list.
function badge(b,path,z,d,c,border,faces,shrink=.92){
 const x0=path.reduce((s,p)=>s+p[0],0)/path.length;
 const y0=path.reduce((s,p)=>s+p[1],0)/path.length;
 let prev;
 for(const s of [-1,1]){
  const lip=path.map(([x,y])=>b.vertex([x,y,z+s*d*.69],[x-x0,y-y0,.15*s]));
  const inset=path.map(([x,y])=>b.vertex([x0+shrink*(x-x0),y0+shrink*(y-y0),z+s*d],[0,0,s]));
  if(prev)b.bridge(prev,lip,border);
  b.bridge(lip,inset,border);
  if(faces)for(const [i,j,k] of faces)b.tri(inset[i],inset[j],inset[k],c);
  else for(let i=2;i<path.length;i++)b.tri(inset[0],inset[i-1],inset[i],c);
  prev=lip;
 }
}
function panel(b,x,y,z,w,h,c){
 const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>b.vertex([x+i*w*.5,y+j*h*.5,z],[0,0,1]));
 b.tri(ring[0],ring[1],ring[2],c);b.tri(ring[0],ring[2],ring[3],c);
}
const arrowBody=part(b=>shell(b,yaji,'cream'));
const horn=part(b=>bands(b,[
 [-.052,.118,'edge'],[.008,.145,'edge'],[.035,.125,'edge'],[.131,.091,'teal',.002,-.012],
 [.15,.086,'groove',.004,-.015],[.253,.057,'teal',.014,-.031],[.27,.052,'groove',.017,-.034],
 [.422,0,'teal',.055,-.084]
],8));
const tail=part(b=>{
 // Source arrow silhouette / 13 cm thick. Its point rides above the floor.
 badge(b,[[0,.11],[.86,-.24],[1.05,-.04],[1.26,-.79],[.51,-.60],[.70,-.40],[0,-.15]],
  0,.065,'sky','blue',[[0,1,5],[0,5,6],[1,2,3],[3,4,5],[1,3,5]],.908);
 const ids=[[.13,.012],[.844,-.285],[.82,-.308],[.106,-.019]].map(([x,y])=>b.vertex([x,y,.067],[0,0,1]));
 b.tri(ids[0],ids[1],ids[2],'ice');b.tri(ids[2],ids[3],ids[0],'ice');
},false);
const point=part(b=>{
 oval(b,0,0,0,.11,.119,.106,'cream',8);
 bands(b,[[.053,.046,'cream',-.013],[.217,.04,'cream',-.048],[.252,.028,'cream',-.065],[.26,0,'cream',-.072]],7);
 oval(b,.073,.022,.065,.049,.062,.043,'cream',6,3);
});
const fist=part(b=>oval(b,0,0,0,.112,.12,.107,'cream'));
const paw=part(b=>oval(b,0,0,0,.133,.14,.13,'paw'));
const muzzle=part(b=>{
 oval(b,0,0,0,.24,.163,.112,'white',14,7);
 oval(b,0,.051,.108,.059,.043,.036,'nose',9,4);
 oval(b,-.018,.065,.142,.014,.008,.004,'paper',6,3);
 // The smile is a continuous ribbon, conforming to the raised muzzle.
 panel(b,0,.004,.118,.021,.052,'nose');
 for(const s of [-1,1]){
  let prev;
  for(let k=0;k<=7;k++){
   const t=(.09+.82*k/7)*PI;
   const strip=[.039,.062].map(r=>{
    const x=(.048+r*cos(t))*s,y=-r*sin(t);
    const z=.112*Math.sqrt(max(.001,1-(x/.24)**2-(y/.163)**2))+.008;
    return b.vertex([x,y,z],[x*2,y*4,1]);
   });
   if(prev)b.bridge(prev,strip,'nose',false);
   prev=strip;
  }
 }
});
const head=part(b=>{
 shell(b,ondas,'tan');
 for(const s of [-1,1]){
  const outline=[[-.192,-.04],[-.184,.115],[-.105,.28],[.002,.365],[.06,.354],[.139,.254],[.18,.072],[.17,-.04]];
  const arc=(u,v,depth,k)=>outline.map(([x,y])=>b.vertex([(x*u+.61+y*.13)*s,1.992+y*u+v,depth],[x*s,y-.13,k]));
  const back=arc(.93,0,-.108,-.23),rim=arc(1.02,0,.055,.06),inside=arc(.66,.044,.118,.22);
  b.cap(back,b.vertex([.62*s,2.12,-.152],[0,0,-1]),'tan');
  b.bridge(back,rim,'tan');b.bridge(rim,inside,'tan');
  b.cap(inside,b.vertex([.62*s,2.16,.090],[0,0,1]),'mask');
 }
});
const suit=part(b=>{
 shell(b,coat,'navy');
 oval(b,0,.681,.56,.046,.046,.021,'night',8,3);
 // A small enamel pin on the lapel, not a floating icon or label.
 oval(b,.321,.917,.491,.039,.039,.017,'gold',7,3);
});
const briefcase=part(b=>{
 badge(b,[[-.322,-.455],[-.29,-.492],[.29,-.492],[.322,-.455],[.322,-.168],[.29,-.134],[-.29,-.134],[-.322,-.168]],
  0,.09,'leather','seam',null,.931);
 panel(b,0,-.27,.094,.595,.022,'shoe');
 for(const s of [-1,1]){
  panel(b,.187*s,-.27,.097,.049,.062,'gold');
  badge(b,[[.095*s,-.149],[.135*s,-.149],[.135*s,-.038],[.095*s,-.038]],0,.025,'shoe','leather');
 }
 badge(b,[[-.133,-.072],[.133,-.072],[.133,-.025],[-.133,-.025]],0,.024,'shoe','leather');
},false);
const card=part(b=>{
 badge(b,[[-.19,-.107],[.19,-.107],[.19,.107],[-.19,.107]],0,.012,'paper','gold');
 panel(b,0,.068,.014,.364,.043,'navy');
 panel(b,-.116,-.016,.014,.069,.069,'red');
 panel(b,.049,-.002,.014,.175,.016,'navy');
 panel(b,.021,-.044,.014,.12,.012,'lapel');
},false);
const arm=part(b=>bands(b,[[-.045,.088,'cream'],[.009,.115,'cream'],[.275,.101,'cream'],[.341,.072,'cream'],[.375,0,'cream']],7));
const forearm=part(b=>bands(b,[[0,.097,'cream'],[.287,.084,'cream']],7));
const sleeve=part(b=>bands(b,[[-.104,.083,'navy'],[.033,.163,'navy'],[.29,.143,'navy'],[.384,.092,'navy'],[.42,0,'navy']],8));
const cuff=part(b=>bands(b,[[0,.138,'navy'],[.298,.12,'navy'],[.33,.119,'night'],[.388,.109,'white']],8));
const leg=part(b=>{
 bands(b,[[.04,.128,'cream'],[.34,.111,'cream']],8);
 oval(b,0,.071,.08,.152,.071,.206,'cream');
});
const trousers=part(b=>{
 bands(b,[[.062,.158,'navy'],[.122,.183,'night'],[.468,.21,'navy']],8);
 oval(b,0,.073,.059,.172,.073,.209,'shoe');
});
// The sales pitch actually shows the ¥3M vase when the line lands.
const urn=part(b=>{
 bands(b,[[0,.106,'gold'],[.042,.123,'gold'],[.102,.168,'sky'],[.166,.185,'sky'],
  [.21,.182,'paper'],[.285,.141,'sky'],[.344,.086,'blue'],[.419,.084,'sky'],
  [.443,.116,'gold'],[.463,.114,'gold'],[.458,.074,'paper'],[.38,0,'blue']],9);
 oval(b,0,.182,.184,.053,.062,.011,'gold',6,3);
});
const pouch=part(b=>{
 bands(b,[[-.367,.069,'teal'],[-.321,.149,'teal'],[-.214,.181,'teal'],[-.124,.156,'teal'],
  [-.052,.069,'teal'],[-.015,.068,'gold'],[.072,.125,'teal'],[.091,0,'groove']],8);
});

// Rigid frames and one uniform world scale, same convention as garu-model.
function frame(parent,x,y,z,rx=0,ry=0,rz=0,k=1){
 const X=cos(rx),u=sin(rx),Y=cos(ry),v=sin(ry),Z=cos(rz),w=sin(rz);
 const local=[Y*Z,-Y*w,v,x,X*w+u*v*Z,X*Z-u*v*w,-u*Y,y,u*w-X*v*Z,u*Z+X*v*w,X*Y,z,k];
 if(!parent)return local;
 const a=[];
 for(let i=0;i<12;i+=4){
  for(let j=0;j<3;j++)a[i+j]=parent[i]*local[j]+parent[i+1]*local[4+j]+parent[i+2]*local[8+j];
  a[i+3]=parent[i+3]+parent[12]*(parent[i]*x+parent[i+1]*y+parent[i+2]*z);
 }
 a[12]=parent[12]*k;
 return a;
}
// A hand target drives its elbow and wrist. Scale only the length, never
// the cuff width, so a pitch gesture cannot swell the hand or its prop.
function joint(parent,p,q,l){
 const [x,y,z]=sub(q,p);
 const a=frame(parent,...p,Math.atan2(z,y),0,-Math.atan2(x,hypot(y,z)));
 a[13]=hypot(x,y,z)/l;
 return a;
}
function draw(m,part,a,eye){
 const {v,tmp:b,f,planes}=part,k=a[12],sy=k*(a[13]||1);
 const cull=eye&&planes;
 let vx,vy,vz;
 if(cull){
  const x=eye.x-a[3],y=eye.y-a[7],z=eye.z-a[11];
  vx=(a[0]*x+a[4]*y+a[8]*z)/k;
  vy=(a[1]*x+a[5]*y+a[9]*z)/sy;
  vz=(a[2]*x+a[6]*y+a[10]*z)/k;
 }
 for(let i=0;i<v.length;i+=7){
  const x=k*v[i],y=sy*v[i+1],z=k*v[i+2],nx=v[i+3],ny=v[i+4],nz=v[i+5];
  b[i]=a[0]*x+a[1]*y+a[2]*z+a[3];
  b[i+1]=a[4]*x+a[5]*y+a[6]*z+a[7];
  b[i+2]=a[8]*x+a[9]*y+a[10]*z+a[11];
  b[i+3]=a[0]*nx+a[1]*ny+a[2]*nz;
  b[i+4]=a[4]*nx+a[5]*ny+a[6]*nz;
  b[i+5]=a[8]*nx+a[9]*ny+a[10]*nz;
 }
 for(let i=0;i<f.length;i+=4){
  if(cull&&vx*planes[i]+vy*planes[i+1]+vz*planes[i+2]<planes[i+3])continue;
  const c=colors[f[i+3]];
  for(let j=i;j<i+3;j++){
   const u=f[j]*7,ao=v[u+6];
   m.a.push(b[u],b[u+1],b[u+2],b[u+3],b[u+4],b[u+5],c[0]*ao,c[1]*ao,c[2]*ao,1,c[3]);
  }
 }
}
const shade=[.09,.128,.155,.14],penumbra=[.1,.13,.17,.072],up=[0,1,0];
function contact(m,who,fall){
 const {x,z,yaw=0,y=0}=who,c=cos(yaw),s=sin(yaw);
 const cx=x-.37*fall*s,cz=z+.37*fall*c;
 for(let i=0;i<2;i++){
  const a=(1+.36*i)*(.42+.065*fall),b=(1+.36*i)*(.31+.48*fall),h=y+.035+i*.001;
  const center=[cx,h,cz],pt=t=>[cx+a*c*cos(t)+b*s*sin(t),h,cz+a*s*cos(t)-b*c*sin(t)];
  let p=pt(0);
  for(let j=1;j<=10;j++){
   const q=pt(TAU*j/10);
   m.tri(center,p,q,up,i?penumbra:shade);
   p=q;
  }
 }
}

// Ground the actual lowest point while tumbling, including the back of the
// head and the arrow tip. Works without a second transformed vertex buffer.
function ground(parts,world,hop){
 let low=Infinity;
 for(const [part,a] of parts){
  const v=part.v,sy=a[13]||1;
  for(let k=0;k<v.length;k+=7)
   low=min(low,a[7]+a[12]*(a[4]*v[k]+a[5]*v[k+1]*sy+a[6]*v[k+2]));
 }
 const delta=world[7]+hop-low;
 for(const [,a] of parts)a[7]+=delta;
}
export function drawGuest(m,guest,t=0,eye=null){
 if(!guest||guest.id!=='arrow'&&guest.id!=='ondas')return;
 const sale=guest.id==='ondas',{x,y=0,z,yaw=0,state,age=0}=guest;
 // Never cull an inside/point-blank inspection or use the player's transform
 // as a proxy for the camera while hiding or crossing floors.
 if(!eye||!Number.isFinite(eye.x+eye.y+eye.z)||hypot(eye.x-x,eye.y-y-1,eye.z-z)<1.4)eye=null;
 const down=state==='down',pitch=state==='pitch'||state==='greet',snoop=state==='snoop';
 const f=down?ease((age-.042)/.396):0;
 const breath=down?0:sin(t*(sale?3.3:3.8));
 const walk=state==='walk',phase=t*(sale?10.2:9.4);
 const step=walk?sin(phase):0,spring=walk?Math.abs(cos(phase)):0;
 const fear=down?1-f:state==='caught'?ease(age/.22):0;
 const tremble=fear*sin(t*25),lean=snoop?.55+.45*sin(t*2.28):0;
 const show=pitch?ease(age/.42):0,reveal=pitch?ease((age-2.28)/.55):0;
 const vase=pitch&&age>=2.6||state==='caught'||down;
 const world=frame(null,x,y,z,0,PI-yaw,0,.779);
 const tip=frame(world,0,guest.hop||0,.64*f,-1.448*f,0,f*.11);
 const root=frame(tip,0,spring*.032+breath*.012+fear*.04,0,
  .064*lean-.074*fear+.033*step,.095*step,.029*step+.049*tremble-.044*lean);
 const parts=[];
 const add=(p,a)=>parts.push([p,a]);
 if(sale){
  add(suit,root);
  const pivot=frame(root,0,1.52,0,-.05+breath*.046-.1*fear+.092*show,
    down?0:.153*sin(t*1.82),.06*breath+.06*show,.88);
  const h=frame(pivot,0,-1.22,0);
  add(head,h);
  add(muzzle,frame(h,0,1.239,.703,-.439));
 }else{
  add(arrowBody,root);
  for(const s of [-1,1])add(horn,frame(root,.40*s,1.93,-.02,0,s===1?0:PI,-.26));
  add(tail,frame(root,.36,.75,-.26,0,-.146+.056*breath+.192*step,
    .161+.041*breath+.039*step+.36*fear+.24*f));
 }
 let left,right;
 for(const s of [-1,1]){
  const stride=s*step,foot=max(0,stride)*.109;
  add(sale?trousers:leg,frame(tip,s*(sale?.267:.255),foot,
   stride*.14+(!sale&&s>0?.098:0),0,s*(sale?.104:.39),0));
  let shoulder,elbow,hand;
  if(sale){
   shoulder=[.56*s,1.016,.056];elbow=[s*(.742+.112*fear),.831+.19*fear,.235-.076*stride];
   if(s===1){
    hand=[.814+.16*fear,.659+.035*breath+.044*stride+.107*fear,.416-.163*stride];
   }else{
    const dip=show*sin(PI*reveal),offer=guest.offer||0;
    hand=[-.483-.095*show-.244*fear,.88+.017*breath+.06*show-.158*dip+.22*fear+.17*offer,
     .628+.19*show-.263*stride-.17*fear+.14*offer];
   }
  }else{
   const gesture=walk?.2:1;
   shoulder=[s*.425,.877,.06];
   elbow=[s*(.705+.101*fear),.827+.012*breath+.093*fear,.161-.037*stride];
   hand=s===1?[.617+.19*fear,.604+.11*fear,.422-.124*stride]:
    [-.743-.136*fear-.064*lean,.725+.411*gesture+.050*breath+.097*fear,.338+.098*lean-.11*stride];
  }
  add(sale?sleeve:arm,joint(root,shoulder,elbow,sale?.29:.275));
  add(sale?cuff:forearm,joint(root,elbow,hand,sale?.464:.305));
  const pos=frame(root,...hand,sale?-.06:.15,0,!sale&&s<0?.163+.12*breath:.02);
  add(sale?paw:s===1||walk?fist:point,pos);
  if(s===1)left=pos;else right=pos;
 }
 if(down)ground(parts,world,.144*sin(PI*f));
 for(const [part,a] of parts)draw(m,part,a,eye);
 // As the characters flop, their luggage finishes its own shorter arc and
 // lands separately, rather than rotating through the floor with the wrist.
 function held(p,pose,onGround){
  if(down){
   const dest=frame(world,...onGround),drop=ease(age/.36);
   for(let i=3;i<12;i+=4)pose[i]+=(dest[i]-pose[i])*drop;
   pose[7]+=.106*sin(drop*PI);
  }
  draw(m,p,pose,eye);
 }
 if(sale){
  held(briefcase,frame(left,0,-.033,0,1.448*f,.29,-.112*step),[1.09,.515,.018]);
  if(vase)held(urn,frame(right,-.03,.083,.106,1.448*f,0,.04*breath),[-1.09,.028,.18]);
  else held(card,frame(right,-.04,.09,.101,-.147,.11,-.12+.08*breath),[-1,.04,0]);
 }else held(pouch,frame(left,.033,-.045,.033,1.448*f,.1,.13*step),[1.06,.407,.063]);
 contact(m,guest,f);
}
