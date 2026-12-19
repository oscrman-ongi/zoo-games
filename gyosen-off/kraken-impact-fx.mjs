// Contact, rebound, then smaller fast machinery rattle. Direction is the
// actual side struck, in camera space, not a random shake each frame.
export function krakenImpactMotion(age,side=1,reduced=false){
 if(!Number.isFinite(age)||age<0||age>=.94)return {x:0,y:0,roll:0,opacity:0};
 const a=age,s=side<0?-1:1,strength=reduced?.27:1;
 const decay=Math.exp(-a*5.2)*Math.min(1,(.94-a)/.17);
 const contact=Math.exp(-a*15),rattle=Math.sin(a*73)*Math.exp(-a*9.7);
 const sweep=.90*Math.cos(a*17)+.12*rattle;
 return {
  x:-s*strength*decay*(.76*sweep+.24*contact),
  y:strength*decay*(.32*Math.cos(a*22+.15)+.065*rattle),
  roll:s*strength*decay*(.105*Math.cos(a*15)+.022*rattle),
  opacity:.52*Math.exp(-a*9),
 };
}
