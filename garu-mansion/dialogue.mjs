export const RETURN_NORMAL='ただいまや。今日も一日しんどかったわ。';
export const RETURN_DAMAGE='ただいまや。……誰や、ワシの部屋いじったんは😡';
export const FOUND_CLUE='なんやこの有り様は！ 誰が壊したんや💢';
export const SPOTTED='コラ待てや！ ぽわんとしたゆとりが〜💢';
export const RECOVERED='……ワシを本気にさせたな。覚悟しぃや💢';
export function lineForState({previous,current,doorAlarmTriggered=false,immediateDamage=false,laterClue=false}){
 if(previous==='away'&&current!=='away')return doorAlarmTriggered||immediateDamage?RETURN_DAMAGE:RETURN_NORMAL;
 if(previous!==current&&current==='chase')return SPOTTED;
 if(previous==='stun'&&current!=='stun')return RECOVERED;
 if(previous!=='away'&&laterClue)return FOUND_CLUE;
 return null;
}
