// Kraken uses three held courses. A swipe changes course once (twice for a
// long swipe); lifting a finger does not steer back into the middle.
export function createKrakenGesture(){
 let pointer=null, lane=0;
 const clamp=n=>Math.min(1,Math.max(-1,n));
 return {
  get lane(){return lane;},
  reset(){pointer=null;lane=0;},
  cancel(){pointer=null;},
  start(id,x,y,width){
   if(pointer)return false;
   const threshold=Math.min(44,Math.max(23,width*.043));
   pointer={id,x,y,threshold,lane,horizontal:false};
   return true;
  },
  move(id,x,y){
   if(pointer?.id!==id)return false;
   const dx=x-pointer.x,dy=y-pointer.y,a=Math.abs(dx);
   if(!pointer.horizontal){
    if(Math.abs(dy)>pointer.threshold&&Math.abs(dy)>a*1.2){pointer.rejected=true;}
    if(pointer.rejected||a<pointer.threshold||a<Math.abs(dy)*1.15)return true;
    pointer.horizontal=true;
   }
   const steps=a>=pointer.threshold*3?2:a>=pointer.threshold?1:0;
   lane=clamp(pointer.lane+Math.sign(dx)*steps);
   return true;
  },
  end(id){
   if(pointer?.id!==id)return false;
   pointer=null;
   return true;
  }
 };
}
