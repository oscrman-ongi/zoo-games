import {broadside,canCut,needsTraverse,towTime} from './pirate-raid.mjs?v=42';

const clip=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
const labels={hull:'弱点',plank:'舷板',port:'奥の弱点',sail:'主帆',rope:'鉤ロープ'};

// Use the actual projected meshes on every frame and on the leading edge
// of a trigger press. Each shot resolves to exactly one point in the world.
export function createPirateSight(T,world,camera){
 const {boat,pirate,raidRig}=world,points=raidRig.points;
 const vec=()=>new T.Vector3(),hit=vec(),eye=vec();
 const targets={};
 for(const id of ['hull','sail','plank','port','rope'])targets[id]={world:vec(),ndc:vec()};
 const path=points.map(()=>({world:vec(),ndc:vec()}));
 let pick=null;
 function project(p,local,matrix){
  p.world.copy(local).applyMatrix4(matrix);
  p.ndc.copy(p.world).project(camera);
  return p.ndc.z>-1&&p.ndc.z<1;
 }
 const local=vec();
 function read(s,width,height,yaw,pitch){
  const r=s.pirateRaid;
  pick=null;
  if(!r||s.phase!=='pirate'||!pirate.visible)return false;
  camera.getWorldPosition(eye);pirate.updateWorldMatrix(true,false);
  const ratio=width/height,minRadius=Math.max(15/height,.036);
  let best=1;
  function accept(part,score,p,segment){
   if(score>=best)return;
   best=score;pick={part,yaw,pitch,segment};hit.copy(p);
  }
  for(const part of ['hull','sail',r.plank?'plank':'port']){
   if(part==='sail'&&!r.sail)continue;
   const dest=targets[part];
   if(!project(dest,local.set(...broadside[part]),pirate.matrixWorld))continue;
   const {x,y}=dest.ndc,d=Math.max(15,eye.distanceTo(dest.world));
   // Preserve the original vital area's angular limits. The two secondary
   // sights use a minimum radius in CSS pixels for small landscape displays.
   if(part==='hull'){
    accept(part,(x/clip(2.15/d,.04,.124))**2+(y/clip(3.65/d,.071,.185))**2,dest.world);
   }else{
    const radius=Math.max(minRadius,(part==='sail'?2.09:1.32)/d);
    accept(part,((x*ratio*.5/radius)**2+(y*.5/radius)**2),dest.world);
   }
  }
  if(canCut(r)){
   // Closest distance to each visible span, not the cable's bounding box.
   // Leave the far end free where the rope meets the winch on the hull.
   const rad=Math.max(16/height,.042);
   for(let i=0;i<path.length-2;i++){
    const cur=path[i];cur.front=project(cur,points[i],boat.matrixWorld);
    if(i===5)targets.rope=cur;
    if(!i||!cur.front||!path[i-1].front)continue;
    const prev=path[i-1],a=prev.ndc,b=cur.ndc;
    const x=a.x*.5*ratio,y=a.y*.5,dx=(b.x-a.x)*.5*ratio,dy=(b.y-a.y)*.5;
    const k=clip(-(x*dx+y*dy)/Math.max(1e-10,dx*dx+dy*dy),0,1);
    const dist=((x+k*dx)**2+(y+k*dy)**2)/(rad*rad);
    if(dist<best){
     const d0=eye.distanceTo(prev.world),d1=eye.distanceTo(cur.world);
     accept('rope',dist,local.lerpVectors(prev.world,cur.world,k*d0/((1-k)*d1+k*d0)),i-1);
    }
   }
  }
  return !!pick;
 }
 return {read,targets,hit,get pick(){return pick;}};
}

export function createRaidDisplay($,sight,sound){
 const node={hull:$('pirateMark'),sail:$('raidSail'),plank:$('raidPlank'),port:$('raidPlank'),rope:$('raidRope')};
 let prev=null,stage='',tug=-1;
 const text=(id,v)=>{if($(id).textContent!==v)$(id).textContent=v;};
 function place(part,on,locked,w,h){
  const el=node[part],p=sight.targets[part].ndc;
  el.hidden=!(on&&p.z>-1&&p.z<1&&Math.abs(p.x)<.97&&Math.abs(p.y)<.91);
  if(el.hidden)return;
  el.dataset.lock=locked===part?'1':'0';
  el.style.left=((p.x*.5+.5)*w).toFixed(1)+'px';
  el.style.top=((.5-p.y*.5)*h).toFixed(1)+'px';
 }
 function feedback(r,t){
  if(prev!==r){prev=r;stage='';tug=-1;}
  if(stage!==r.stage){
   stage=r.stage;
   const fx={incoming:'hookCast',hooked:'hookSet',cut:'towSnap',lost:'splash',empty:'splash'}[stage];
   if(fx)sound(fx);
  }
  if(stage==='drag'&&t<towTime.lift){
   const next=Math.floor((t-towTime.haul)*4/(towTime.lift-towTime.haul)+.73);
   if(tug!==next&&next>0){tug=next;sound('toteDrag');}
  }
 }
 function paint(s,mounted,w,h,yaw,pitch){
  const r=s.pirateRaid,battle=s.phase==='pirate'&&!!r;
  if(battle)feedback(r,s.phaseTime);
  if(!battle||!mounted){
   for(const el of Object.values(node))el.hidden=true;
   $('raidStatus').hidden=true;return;
  }
  const t=s.phaseTime,id=sight.pick?.part,blocked=needsTraverse(r,yaw,pitch,id);
  const board=r.plank?'plank':'port';
  node.hull.dataset.weak=s.pirateWeak?'1':'0';
  node.plank.dataset.open=r.plank?'0':'1';
  place('hull',true,id,w,h);place('sail',r.sail>0,id,w,h);
  place(board,true,id,w,h);place('rope',canCut(r),id,w,h);
  $('raidStatus').hidden=false;
  text('sailLabel',r.sail?'帆 '+r.sail+'発':'帆・減速中');
  text('plankLabel',r.plank?'舷板 '+r.plank+'発':'舷板・開放');
  $('sailLabel').classList.toggle('done',!r.sail);
  $('plankLabel').classList.toggle('done',!r.plank);
  const alarm=$('towAlarm'),live=canCut(r),warn=live||r.stage==='incoming';
  alarm.hidden=!warn&&!(t-r.at<1.83&&['cut','lost','empty'].includes(r.stage));
  if(!alarm.hidden){
   alarm.dataset.stage=r.stage;
   const note=live?(r.box?'ロープを撃て':'空箱のロープ')+'　'+r.rope+'発　'+Math.ceil(towTime.over-t)+'秒':
    ({incoming:r.box?'鉤が来る！　魚箱を守れ':'鉤が空箱を狙っている',cut:'ロープ切断',lost:'魚箱を１箱奪われた',empty:'空箱・損失なし'}[r.stage]);
   text('towNote',note);
   $('towBar').style.width=100*clip((towTime.over-t)/(towTime.over-towTime.hook),0,1)+'%';
  }
  const ready=id&&(id!=='hull'||s.pirateWeak)&&!blocked;
  $('focus').classList.toggle('traverse',!!blocked);
  $('field').classList.toggle('raid-ready',!!ready);
  return blocked?'照準を動かせ':id&&id!=='hull'?labels[id]:s.pirateWeak?'弱点露出':r.plank?'防御中':'奥を狙え';
 }
 return {paint};
}
