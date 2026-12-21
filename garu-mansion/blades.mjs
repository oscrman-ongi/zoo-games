// The west wing rotates one heirloom per visit. The same IDs drive the
// stand, save file, duel state, hand art and locally synthesised foley.
export const bladeIds=Object.freeze(['katana','longsword','saber']);
export const isBlade=id=>bladeIds.includes(id);
export const canDuel=id=>id==='club'||isBlade(id);
export const bladeSpec={
 katana:{name:'日本刀',uses:null,reach:3.18,surprise:14,stagger:7,
  tip:'ジャスト弾きの受付が長く、素早い反撃が得意'},
 longsword:{name:'西洋大剣',uses:null,reach:3.80,surprise:13,stagger:9,
  tip:'間合いが広い。後退でかわすと強い反撃に'},
 saber:{name:'ライトセーバー',uses:null,reach:3.38,surprise:12,stagger:7,
  tip:'弾いて一撃で崩せる。空振りでも音が響く'}
};
