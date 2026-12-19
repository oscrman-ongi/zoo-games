// Passing supply boat. Independent of landings, bids, and the catch reveal.
export const SHOP_STOCK=Object.freeze(['salvageHook','mirrorCamera','iceTicket']);
export const SHOP_GOODS=Object.freeze({
 salvageHook:Object.freeze({name:'廃船の引き揚げフック',price:38000000,detail:'海底の金庫に届く特注品。ロープの向こうに何がついてくるかは保証なし。',icon:'rod'}),
 mirrorCamera:Object.freeze({name:'曰くつきの水中カメラ',price:26000000,detail:'何もいない場所が映る。ヌーさんが乗っている時だけ使える。',icon:'camera'}),
 iceTicket:Object.freeze({name:'巨大氷塊の競り札',price:32000000,detail:'幻のマグロ入りという氷塊。矢印が乗っている時に甲板で開けられる。',icon:'log'}),
 blackFlare:Object.freeze({name:'黒い信号弾',price:22000000,detail:'いつもより早く海賊船が来る。',icon:'flare'}),
 abyssBait:Object.freeze({name:'深海の撒き餌',price:32000000,detail:'次に海で合わせると、クラーケンが掛かる。',icon:'fuel'}),
 freezerCharm:Object.freeze({name:'冷凍庫の厄除け札',price:46000000,detail:'身につけると、海から戻った相手を一度だけ足止め。',icon:'log'}),
});
export const firstShop=roll=>30+13*roll;
export const nextShop=roll=>75+28*roll;
export const SHOP_APPROACH=5.2, SHOP_BERTH=29;
