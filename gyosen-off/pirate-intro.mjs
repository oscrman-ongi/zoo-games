// Two short shots of the fictional corsair, followed by a clean return to
// the player's current cockpit/view. A signed buyer raid uses its own reveal.
const cap=(v)=>Math.max(0,Math.min(1,v));
const smooth=(a,b,x)=>{const u=cap((x-a)/(b-a));return u*u*(3-2*u)};
export function createPirateIntro(T,{camera,boat,pirate}){
 const eye=new T.Vector3(),target=new T.Vector3(),origin=new T.Vector3(),corsair=new T.Vector3();
 const worldUp=new T.Vector3(0,1,0),matrix=new T.Matrix4(),orientation=new T.Quaternion(),parentRotation=new T.Quaternion();
 const fov=camera.fov;
 let active=false;
 function optics(value){if(Math.abs(camera.fov-value)>.015){camera.fov=value;camera.updateProjectionMatrix();}}
 function reset(){active=false;optics(fov);}
 function step(s){
  if(s.phase!=='pirateIntro'||camera.parent!==boat){if(active)reset();return false;}
  active=true;
  const age=Number(s.phaseTime)||0,dur=Math.max(2,s.pirateIntroDuration||4.8), t=age/dur;
  pirate.getWorldPosition(corsair);boat.getWorldPosition(origin);
  let blend,lens;
  if(t<.335){
   // Low deck-side lookout: enough of the fishing boat in the foreground
   // to show the pirate really started beyond the bow in the storm.
   blend=smooth(0,.098,t);
   eye.copy(origin).add(new T.Vector3(6.3,.05*Math.sin(age*4)+3.94,8.42));
   target.copy(corsair);target.x+=1.7;target.y+=3.9;target.z+=1.5;
   // Pull the far sail out of the horizon as it breaks through the fog,
   // then widen enough to put the fishing boat's bow back in context.
   lens=35+10.5*smooth(.13,.32,t);
  }else if(t<.667){
   // Cut out onto the water next to the oncoming sails; low enough to see
   // the hull riding the swell instead of reading as a static model.
   blend=1;
   const pass=smooth(.335,.665,t);
   eye.copy(corsair).add(new T.Vector3(-15.6+6.2*pass,5.4+2.0*pass,19.6-1.7*pass));
   target.copy(corsair);target.y+=4.35;target.z+=.05;
   lens=47.5;
  }else{
   // Back to the actual player position before input becomes available.
   blend=1-smooth(.667,.977,t);
   eye.copy(origin).add(new T.Vector3(5.1,4.23,7.4));
   target.copy(corsair);target.y+=3.06;
   lens=52.4;
  }
  if(blend>.0001){
   matrix.lookAt(eye,target,worldUp);
   boat.getWorldQuaternion(parentRotation);
   orientation.setFromRotationMatrix(matrix).premultiply(parentRotation.invert());
   boat.worldToLocal(eye);
   camera.position.lerp(eye,blend);
   camera.quaternion.slerp(orientation,blend);
   camera.updateWorldMatrix(true,false);
  }
  optics(fov+(lens-fov)*blend);
  return true;
 }
 return {step,reset,get active(){return active;}};
}
