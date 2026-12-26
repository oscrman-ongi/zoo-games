import {T,vec,group,box,brass,red,black,ivory,cyl,ring,mat} from './sculpt.mjs';
import {stack,card,drink} from './decor.mjs';
import {spots} from './rules.mjs';
import {OFFSET} from './salon.mjs';
// Hiding places inside the VIP suite.
const lounge={seat:[OFFSET-6.6,1.25,-2.75],lobby:[OFFSET-1.95,1.55,-3.25],desk:[OFFSET+1.9,.85,-2.95]};

// Positions in the same room coordinates as the fixture meshes. Glints have
// no pointer handlers. Ray picking and small-object tolerance run on the canvas.
export function touches(canvas,camera,stage,actors){
 const room=stage.hall;
 const bj=stage.bj.a,rl=stage.rl.a;
 function dress(bj,rl){
  stack(bj,-.968,.98,.095,9,500,.098,true);
  card(bj, .402,.982,.393,.22,'king',.251);
  drink(bj,.879,.98,.21);
  stack(rl,.078,.98,.204,8,50,.092,true);
  stack(rl,.746,.98,.16,5,100,.103,true)
 }
 dress(bj,rl);
 const bank=stage.slots;
 const sTray=group(bank,0,.861,1.064);
 box(sTray,black,0,0,0,2.52,.088,.39,.035);box(sTray,brass,0,.048,0,2.5,.018,.38);
 box(sTray,red,0,.063,0,2.43,.023,.325);
 stack(sTray,-.545,.08,0,8,100,.099,true);stack(sTray,.035,.08,0,4,500,.117,true);
 card(sTray,.545,.08,0,-.14,'heart',.25);
 const fixed={
  hall:{rug:[1.72,.06,3.08],bench:[-2.04,.69,3.2]},
  bj:{chair:[-.968,1.14,1.282],shoe:[.402,1.01,1.58],rail:[.879,1.255,1.397]},
  rl:{base:[-4.67,1.29,-.85],rim:[-3.828,1.095,-.645],tray:[-3.16,1.07,-.689]},
  bar:{shelf:[-5.305,2.56,-6.86],counter:[-3.49,.638,-5.066],cloth:[-4.325,1.242,-5.422]},
  wc:{door:[-9.585,1.88,-6.352],sink:[-8.928,1.083,-7.67],tank:[-7.822,1.264,-7.888]},
  vip:{seat:[5.228,1.257,-7.86],lobby:[4.643,2.432,-7.881],desk:[4.98,1.071,-7.114]},
  sl:{slot:bank.localToWorld(vec(-.545,1.051,1.064)).toArray(),coin:bank.localToWorld(vec(.035,1.03,1.064)).toArray(),edge:bank.localToWorld(vec(.545,.993,1.06)).toArray()}
 };
 const glints=document.createElement('div');glints.className='glints';canvas.after(glints);
 let visible=[],roomKey='',active=false;
 const ray=new T.Raycaster(),castIds=Object.keys(actors);
 function update(g,enabled){
  const s=g.s,loc=s.scene;active=enabled;
  glints.hidden=!enabled||g.busy;
  if(glints.hidden)return;
  const suite=!canvas.dataset.flat&&(s.privateTable||loc==='vip'),key=[loc,suite,s.entry,...s.searched].join();
  if(key!==roomKey){
   roomKey=key;glints.replaceChildren();visible=[];
   const items=loc==='hall'&&s.entry?[]:[...spots[loc]];
   if(loc==='bj')items.push(spots.hall[2]);
   for(const [id,name,risk] of items){
    if(s.searched.includes(id))continue;
    const star=document.createElement('i');star.className=risk?'risk':'';star.textContent='✦';star.setAttribute('aria-hidden','true');
    star.style.animationDelay=-(visible.length*.51)+'s';glints.append(star);
    visible.push({id,star,pos:id==='coat'?vec():suite&&loc!=='vip'?vec(...fixed[loc][id]).add(vec(OFFSET,0,0)):vec(...(suite?lounge:fixed[loc])[id])})
   }
  }
  const w=canvas.clientWidth,h=canvas.clientHeight;
  for(const a of visible){
   if(a.id==='coat')a.pos.copy(actors.garu.body.localToWorld(vec(.19,-.25,.325)));
   const v=a.pos.clone().project(camera);
   a.x=(1+v.x)*w/2;a.y=(1-v.y)*h/2;
   a.star.hidden=Math.abs(v.z)>1||Math.abs(v.x)>1||Math.abs(v.y)>1||a.id==='coat'&&loc==='hall'&&!['bj','hall'].includes(g.owner);
   a.star.style.left=a.x+'px';a.star.style.top=a.y+'px'
  }
 }
 function hit(x,y){
  if(!active)return null;
  const w=canvas.clientWidth,h=canvas.clientHeight,dx=x*w,dy=y*h;
  const near=glints.hidden?[]:visible.filter(a=>!a.star.hidden).map(a=>({...a,d:Math.hypot(dx-a.x,dy-a.y)})).sort((a,b)=>a.d-b.d)[0];
  const pick=near&&near.d<(near.id==='coat'?14:27)?near:null;
  if(pick&&pick.d<=12)return {object:pick.id,pos:pick.pos.clone()};
  ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),camera);
  const first=ray.intersectObjects(castIds.map(k=>actors[k].root),true)[0];
  if(first&&(!pick||first.distance<camera.position.distanceTo(pick.pos)-.16)){
   let node=first.object;
   while(node&&!castIds.includes(node.name))node=node.parent;
   if(node)return {person:node.name}
  }
  return pick?{object:pick.id,pos:pick.pos.clone()}:null
 }
 return {update,hit,dress}
}
