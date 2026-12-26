import {T,PI,group,cyl,ring,gold,mat,ball,box} from './sculpt.mjs';
import {rouletteWheel} from './decor.mjs';
import {hallRaster} from './cpu.mjs';
import {wheelMotion} from './rules.mjs';
import {looks} from './gfx.mjs';

// Reuse the floor's lathed wheel, complete with the frets, spindle and loose ball.
// Independent close-up camera without a second WebGL context on mobile.
export function rotor(gpu=false){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(34,1,.05,14);
 const {spinner,bead,g}=rouletteWheel(scene,0,0,0,1);
 const copper=mat(0x85451e,.24,.68);
 cyl(g,copper,0,-.015,0,.90,.09,.965,80);
 ring(g,gold,0,-.039,0,.922,.014,86);
 for(let i=0;i<37;i++){
  let a=group(spinner,0,.021,0,-(i+.5)*PI*2/37);
  box(a,gold,0,0,-.634,.009,.028,.221);
 }
 const orb=bead.children[0];orb.scale.setScalar(.055);
 ball(orb,0xffffff,.22,.56,.63,.18);
 if(gpu){
  const key=new T.DirectionalLight(0xffe6bf,2.2),rim=new T.DirectionalLight(0xffb765,1.8);
  key.position.set(-2.2,4,1.8);rim.position.set(3,2.5,-3);key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.012;key.shadow.radius=3;
  Object.assign(key.shadow.camera,{left:-1.2,right:1.2,top:1.2,bottom:-1.2,near:.5,far:9});
  scene.add(key,rim,new T.HemisphereLight(0xfff0dc,0x40211c,.55));
  scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true}})
 }
 cam.position.set(0,2.52,2.97);cam.lookAt(0,.08,0);
 let renderer,canvas,renderAt=0,settled=false;
 const converted=new Map();
 if(!gpu)scene.traverse(o=>{
  const map=o.material?.map;if(!map||map.image.data)return;
  if(!converted.has(map)){
   const c=document.createElement('canvas'),ctx=c.getContext('2d'),im=map.image;c.width=im.width;c.height=im.height;
   ctx.drawImage(im,0,0);let clone=o.material.clone();clone.map=map.clone();
   clone.map.source=new T.TextureSource(ctx.getImageData(0,0,c.width,c.height));converted.set(map,clone)
  }
  o.material=converted.get(map)
 });
 return (game,now,gl)=>{
  const el=document.getElementById('wheel'),s=game.s;
  if(!el||!s.rl)return;
  if(el!==canvas){canvas=el;renderer=gl?null:hallRaster(T,el.getContext('2d'));settled=false}
  const done=s.phase==='result',w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
  const scale=gl?Math.min(2,devicePixelRatio||1,gl.W/w,gl.H/h):Math.min(2,720/w,devicePixelRatio||1),W=Math.floor(w*scale),H=Math.floor(h*scale);
  if(el.width!==W||el.height!==H){
   el.width=W;el.height=H;cam.aspect=W/H;
   cam.fov=360/PI*Math.atan(Math.max(.222,.284/cam.aspect));cam.updateProjectionMatrix();settled=false
  }else if(done?settled:now-renderAt<36)return;
  renderAt=now;settled=done;
  const m=wheelMotion(s.rl,s.age,done);
  spinner.rotation.y=-m.turn*PI/180;bead.rotation.y=PI-m.ball*PI/180;
  orb.position.set(0,.249-.053*m.drop+Math.abs(m.bounce)*.034,.839-.252*m.drop);
  if(gl){
   // Borrow the room's context, copy the picture out, then the room repaints it.
   scene.environment=gl.env;scene.environmentIntensity=.75;gl.post.wash.set(0,0,0);gl.post.render(scene,cam,W,H,looks.wheel);
   const c=el.getContext('2d');c.clearRect(0,0,W,H);c.drawImage(gl.renderer.domElement,0,gl.H-H,W,H,0,0,W,H);
   gl.renderer.setViewport(0,0,gl.W,gl.H)
  }else renderer.render(scene,cam,W,H)
 }
}
