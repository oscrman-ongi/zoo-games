// Each ending lives in a separate scene. The fishing camera stays parented
// to the live vessel, so compensate for its swell before every camera cut.
import {makeArt,PI} from './dock-art.mjs?v=36';
import {castIds,castMember} from './dock-cast.mjs?v=36';
import {harbor,dockLights} from './dock-harbor.mjs?v=39m2';
import {mirrorScene,mirrorTime} from './dock-mirror.mjs?v=39m2';
import {makeStory} from './dock-stories.mjs?v=36';

const beats={
 full:[[0,'精算所'],[2.7,'最後の一枚'],[5.15,'明日の予定'],[7.96,'次の出港']],
 bonus:[[0,'帰港の食卓'],[3.05,'手つかずの席'],[6.25,'残った乗組員']],
 escape:[[0,'港の出口'],[3.0,'返済通知'],[6.35,'足を止めて'],[8.23,'もう一度、海へ']],
 empty:[[0,'水揚げ'],[3.2,'魚箱の中'],[5.5,'空のまま']],
 mirror:[[0,'桟橋の街灯'],[mirrorTime.water,'同じ桟橋の下'],[mirrorTime.shore,'記念写真']],
};
export const dockDuration=10.2;
export const dockLength=route=>route==='mirror'?mirrorTime.end:dockDuration;
export function dockShot(route,age){
 const seq=beats[route]??beats.empty;
 let i=0;while(i+1<seq.length&&age>=seq[i+1][0])i++;
 return {i,title:seq[i][1],underwater:route==='mirror'&&i===1};
}
export const dockCues={
 full:[[3.53,'boardBoot'],[4.08,'land'],[7.15,'step','オンダス','明日も出るぞ。']],
 bonus:[[3.35,'boardRail'],[6.87,null,'鈴木さん','その席は、そのままでいい。']],
 escape:[[.42,'step','あなた','もう二度と乗らん。'],[3.88,'mirrorPing'],[6.95,'step'],[7.54,'step']],
 empty:[[3.57,'boardRail'],[4.41,'boardBoot'],[6.88,null,'鈴木さん','何しに来たんだ、俺たち。']],
 mirror:[[.37,'boardBoot'],[.86,'step'],[1.35,'step'],[1.7,null,'ヌーさん','ワイ、待っとったで'],
  [mirrorTime.water,'underwater'],[8.46,null,'ヌーさん','ほな、記念に一枚'],[mirrorTime.shutter,'mirrorShutter']],
};
export function dockCue(home,cue){
 if(home.route==='bonus'&&cue[2]==='鈴木さん'&&!home.crewIds?.includes('suzuki'))
  return [cue[0],cue[1],'あなた','……この席は、残しておこう。'];
 return cue;
}
export function dockRender(renderer,dock,camera,time){
 if(renderer.shadowMap&&!renderer.shadowMap.enabled){
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=dock.shadowType;
 }
 renderer.render(dock.scene,camera,time,'dock');
}
export function createDockVignettes(T,{scene=new T.Scene(),camera,actors={},boat=camera.parent}){
 const A=makeArt(T),root=A.group(scene,'Homeward • dock episodes');
 const sky=new T.Color(),fog=new T.FogExp2(0xebbea2,.028);
 root.visible=false;
 const at=A.group(root,'Dock • cast'),figures={},stories={},saved=new Map();
 const light=dockLights(T,root);
 const site=harbor(A,root,boat);
 const eye=new T.Vector3(),aim=new T.Vector3(),up=new T.Vector3(0,1,0),matrix=new T.Matrix4();
 const worldEye=new T.Vector3(),worldAim=new T.Vector3(),q=new T.Quaternion(),inv=new T.Quaternion();
 let previous=null,route='',active=null,underwater=false;
 function shot(x,y,z,tx,ty,tz,fov=39,bank=0){
  eye.set(x,y,z);aim.set(tx,ty,tz);
  worldEye.copy(eye);worldAim.copy(aim);
  matrix.lookAt(worldEye,worldAim,up);q.setFromRotationMatrix(matrix);
  if(camera.parent){
   camera.parent.getWorldQuaternion(inv).invert();camera.parent.worldToLocal(worldEye);q.premultiply(inv);
  }
  camera.position.copy(worldEye);camera.quaternion.copy(q);
  if(bank)camera.rotateZ(bank);
  // Preserve the horizontal safe frame on less elongated displays.
  const safe=Math.min(1,Math.max(.68,camera.aspect/1.77778));
  camera.fov=Math.atan(Math.tan(fov*PI/360)/safe)*360/PI;
  camera.near=.038;camera.far=96;camera.updateProjectionMatrix();camera.updateWorldMatrix(true,false);
 }
 function reset(){
  if(!previous)return;
  root.visible=false;route='';active=null;underwater=false;
  camera.fov=previous.fov;camera.near=previous.near;camera.far=previous.far;camera.updateProjectionMatrix();
  scene.fog=previous.fog;scene.background=previous.background;
  for(const [actor,visible] of saved)actor.visible=visible;
  saved.clear();previous=null;delete scene.userData.dock;
 }
 function begin(key){
  if(!stories[key]){
   if(key!=='mirror'&&key!=='escape'&&!figures.nu){
    for(const id of castIds)figures[id]=castMember(A,at,id,actors[id]);
   }
   const p=A.group(root,'Dock • '+({full:'settlement',bonus:'vacant seats',empty:'landing station',escape:'open exit',mirror:'borrowed face'})[key]);
   const story=key==='mirror'?mirrorScene(A,p,actors,camera):makeStory(A,p,key,figures);
   stories[key]={root:p,...story};
  }
  for(const [id,s] of Object.entries(stories))s.root.visible=id===key;
  route=key;active=stories[key];
 }
 function step(end,age=0){
  if(!end?.home){reset();return false;}
  const home=end.home,key=home.route in beats?home.route:'empty',t=Math.min(dockLength(key),Math.max(0,Number(age)||0));
  if(!previous){
   previous={fov:camera.fov,near:camera.near,far:camera.far,fog:scene.fog,background:scene.background};
   scene.fog=fog;scene.background=sky;root.visible=true;
   for(const id of castIds)if(actors[id])saved.set(actors[id],actors[id].visible);
  }
  if(key!==route)begin(key);
  for(const actor of saved.keys())actor.visible=false;
  const live=home.crewIds??castIds;
  for(const [id,fig] of Object.entries(figures))fig.root.visible=key!=='escape'&&key!=='mirror'&&live.includes(id);
  const {i,underwater:sub}=dockShot(key,t),night=key==='mirror',mode=sub?'deep':night?'night':'sun';
  underwater=sub;
  scene.userData.dock=mode;
  sky.setHex(sub?0x06293e:night?0x31536a:0x859db3);
  fog.color.setHex(sub?0x0b4458:night?0x426982:0xe9ae83);fog.density=sub?.067:night?.039:.023;
  light(mode);site.step(key,t,sub);
  active.step(home,t,i,shot);
  root.updateWorldMatrix(true,true);
  return true;
 }
 function blocking(){
  const props=active?.obstacles??[];
  return {route,eye:eye.toArray(),aim:aim.toArray(),
   figures:Object.entries(figures).filter(([,a])=>a.root.visible).map(([id,a])=>({id,x:a.root.position.x,z:a.root.position.z})),
   obstacles:[...props,...[-1,1].flatMap(s=>[
    {x:5.68*s,z:-4.07,w:5.45,d:.65},{x:s*4.92,z:-2.94,w:1.5,d:.9},
    {x:s*2.54,z:5.13,w:.58,d:.49},{x:s*2.54,z:-5.13,w:.58,d:.49}
   ])]};
 }
 return {step,reset,blocking,prepare:begin,scene,shadowType:T.PCFShadowMap,get underwater(){return underwater;},get active(){return active;}};
}
