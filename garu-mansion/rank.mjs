import {GOAL} from './world.mjs';
export const ranks=[['C',GOAL],['B',5500000],['A',6500000],['S',7500000]];
export function cashRank(amount){
 const n=Math.max(0,Number(amount)||0);
 let current=null,next=null;
 for(const [rank,threshold] of ranks){
  if(n>=threshold)current={rank,threshold};
  else{next={rank,threshold,remaining:threshold-n};break;}
 }
 return {current,next};
}
export function endingRank(state,money){
 if(state!=='win')return {badge:'—',name:'脱出できなかった'};
 const a=cashRank(money);
 return {badge:a.current?.rank??'—',name:'持ち帰った金額で判定',next:a.next};
}
