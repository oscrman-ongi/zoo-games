import {lureDemolition,destroyed} from './demolition.mjs';
// Fictional villa gadgets. Keep their ID, range, and model anchored to one spot.
import {galleryY} from './balcony.mjs';

export const lures=Object.freeze([
 ['parlor','bell','客間の呼び鈴','鳴らす',17.875,21.05,false,26],
 ['salon','clock','サロンの置き時計','鳴らす',43.52,18.65,false,25],
 ['glass','chime','奥庭の風鈴','揺らす',18.50,-3.05,false,34],
 ['billiard','speaker','別棟の蓄音機','再生する',69.70,13.46,false,38],
 ['winter','chime','冬庭の風鈴','揺らす',19.75,19.75,true,30],
 ['suite','clock','寝室の置き時計','鳴らす',43.72,16.65,true,32],
 ['western','bell','灯りの回廊のベル','鳴らす',6.875,-9.625,false,37],
 ['archives','speaker','大書庫の蓄音機','再生する',-4.125,4.125,false,36],
 ['greenhouse','chime','温室の風鈴','揺らす',-17.875,15.125,false,36],
 ['bridge','plate','軋む床板','踏んで鳴らす',31,27.9,true,23],
].map(([id,kind,name,verb,x,z,upper,range])=>Object.freeze({
 id,kind,name,verb,x,z,upper,range,plate:kind==='plate',floor:upper?galleryY:0,
 y:(upper?galleryY:0)+(kind==='plate'?.033:1.04),cool:kind==='plate'?13:kind==='speaker'?24:17,
})));
export const lureById=Object.freeze(Object.fromEntries(lures.map(o=>[o.id,o])));
export function lureCooldowns(data,time){
 const result={};
 for(const {id} of lures){
  const until=data?.[id];
  if(Number.isFinite(until)&&until>time&&until<=time+29)result[id]=until;
 }
 return result;
}
export function activeLure(data,time){
 return data&&Object.hasOwn(lureById,data.id)&&Number.isFinite(data.until)&&data.until>time&&data.until<=time+31
  ?{id:data.id,until:data.until}:null;
}
export const cooling=(s,o)=>Math.max(0,(Object.hasOwn(s.lureCooldowns??{},o.id)?s.lureCooldowns[o.id]:0)-s.time);

export function drawLures(m,s,t,visible){
 for(const o of lures){
  if(!visible(o,1.05)||destroyed(s,lureDemolition[o.id]))continue;
  const {kind,x,z,y}=o,cool=cooling(s,o),age=o.cool-cool;
  const wave=cool>0&&age<1.05?(1-age/1.05):0,a=s.reduceMotion?0:Math.sin(age*26)*wave;
  const brass=0xc19556,gold=0xf6d699,wood=0x613b27,ink=0x1a363c;
  if(o.plate){
   m.box(x,y,z,.91,.056,.71,0x9e6d44,3);
   for(let i=-1;i<=1;i++)m.box(x+i*.27,y+.03,z,.009,.013,.63,0x69472d,3);
   for(const i of [-1,1])for(const j of [-1,1])m.box(x+i*.37,y+.037,z+j*.28,.045,.02,.045,brass,6);
  }else{
   m.box(x,y-.935,z,.62,.19,.50,0xeee8d7,5);
   m.box(x,y-.51,z,.41,.78,.38,kind==='speaker'?wood:ink,3);
   m.box(x,y-.13,z,.69,.091,.53,0xc99460,3);
   if(kind==='bell'){
    m.box(x,y-.035,z,.27,.09,.27,0x4f4c49,5);
    m.diamond(x,y+.08,z,.142,.11,brass,0,6);
    m.rod([x,y+.12,z],[x+a*.040,y+.19,z],.018,gold,6);
   }else if(kind==='clock'){
    m.box(x,y+.155,z,.308,.326,.21,wood,3);
    m.diamond(x,y+.172,z+.108,.139,.145,brass,0,6);
    m.diamond(x,y+.172,z+.115,.111,.116,0xece0bd,0,5);
    m.rod([x,y+.172,z+.136],[x+a*.015,y+.249,z+.136],.008,ink);
    m.rod([x,y+.172,z+.135],[x+.062,y+.162,z+.135],.008,ink);
   }else if(kind==='speaker'){
    m.box(x,y+.034,z,.43,.18,.34,wood,3);
    m.rod([x+.071,y+.12,z],[x+.025,y+.24,z],.028,brass,6);
    for(let i=0;i<10;i++){
     const u=i*Math.PI/5,v=(i+1)*Math.PI/5;
     m.tri([x+.025,y+.226,z],[x-.17,y+.40+Math.sin(u)*.15,z+Math.cos(u)*.15],
      [x-.17,y+.40+Math.sin(v)*.15,z+Math.cos(v)*.15],[-.83,.54,0],i%2?brass:gold,6);
    }
   }else{
    m.rod([x-.18,y-.09,z],[x-.18,y+.48,z],.021,wood,3);
    m.rod([x-.18,y+.48,z],[x+.18,y+.48,z],.021,brass,6);
    for(let i=-1;i<=1;i++){
     const k=x+i*.102,sway=a*.063*(i+.7),d=Math.abs(i)*.045;
     m.rod([k,y+.475,z],[k+sway,y+.36,z],.005,0xb2ad94,5);
     m.rod([k+sway,y+.36,z],[k+sway,y+.12+d,z+.010*a],.025,i?gold:brass,6);
    }
   }
   m.box(x,y+.003,z+.264,.18,.047,.018,cool>0?0x837b67:0x8ae0cf,cool>0?5:1);
  }
  if(wave) {
   const yy=y+(o.plate?.09:kind==='chime'?.38:.28),r=s.reduceMotion?.39:.14+age*.77,h=.017;
   for(let i=0;i<8;i++){
    const b=i*Math.PI/4,c=(i+.58)*Math.PI/4;
    m.rod([x+Math.cos(b)*r,yy,z+Math.sin(b)*r],[x+Math.cos(c)*r,yy+h,z+Math.sin(c)*r],
     .009,[.56,.91,.87,wave*.64],1);
   }
  }
 }
}
