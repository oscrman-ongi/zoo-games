export const $=id=>document.getElementById(id);
export const icon=name=>{
 const path={
 hall:'M2 10 12 3l10 7M4 10v11h16V10M9 21v-8h6v8',
 find:'M17 17l5 5M19 10.5a8.5 8.5 0 1 1-17 0 8.5 8.5 0 1 1 17 0M7 10.5h7M10.5 7v7',
 tools:'M4 7h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2ZM8 7V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v3M2 12h20M10 12v3h4v-3',
 talk:'M12 3c5 0 10 3 10 8s-5 8-10 8l-8 3 1.3-5C-1 12 2 3 12 3ZM7.5 11h.1m4.3 0h.1m4.3 0h.1',
 prank:'M3 11c0-3 1.7-5.5 4-7L3 2l1 6M21 11c0-3-1.7-5.5-4-7l4-2-1 6M3 11a9 9 0 1 0 18 0M8 10l2 1m6-1-2 1M8.5 15q3.5 3 7 0',
 menu:'M4 6h16M4 12h16M4 18h16',x:'M5 5l14 14M5 19 19 5',back:'m15 5-7 7 7 7',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 sound:'M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 4q7 8 0 16',
 mute:'M3 9h4l5-5v16l-5-5H3zM16 9l6 6M22 9l-6 6',
 lock:'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
 eye:'M2 12q10-15 20 0-10 15-20 0zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 arrow:'M3 12h17M13 5l7 7-7 7',check:'M3 13l6 6L21 6',undo:'M4 10l5-5M4 10l5 5M4 10h11a5 5 0 0 1 0 10H9',
 star:'M12 2Q12 12 22 12 12 12 12 22 12 12 2 12 12 12 12 2Z'
 };
 return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+path[name]+'"/></svg>'
};
export const btn=(a,label,cls='',disabled=false,extra='')=>'<button class="'+cls+'" data-a="'+a+'" '+(disabled?'disabled':'')+' '+extra+'>'+label+'</button>';
export const coin=v=>'<img class="coin" draggable="false" alt="" src="art/chip'+v+'.png">';
export const titleLabel=(txt,title)=>'<div class="eyebrow">'+txt+'</div><h2>'+title+'</h2>';
export const zoneName={hall:'ENTRANCE',bj:'BLACKJACK',rl:'ROULETTE',sl:'SLOTS',bar:'LOUNGE BAR',wc:'RESTROOM',vip:'VIP ROOM'};
export const chars={arrow:'矢印',ondas:'オンダス',garu:'ガルおじ',suzuki:'鈴木',nu:'ヌートリア',kumo:'雲おじ',ina:'いなりずし',yoshio:'よしお',pero:'ペロ氏'};
export const who=Object.fromEntries(Object.entries(chars).map(([a,b])=>[b,a]));
export const short={hall:'入口',bar:'バー',sl:'スロット',rl:'ルーレット',bj:'BJ卓',wc:'お手洗い',vip:'VIP'};
export const moveName={hall:'フロア',tools:'道具',prank:'いたずら'};
