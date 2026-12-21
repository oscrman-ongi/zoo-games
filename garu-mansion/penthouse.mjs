// The two loggias are real floors, not a change in camera height over 1F.
// A loop goes around the double-height hall without filling in its void.
export const wingGates=[[12.65,15.92],[26.85,29.05]];
export const decks=[
 [11,21.65,9.85,29.65], [36.10,46.75,9.85,29.65],
 [21.65,36.10,...wingGates[0]], [21.65,36.10,...wingGates[1]],
];
export const upstairsZone=({x,z})=>x<22?'2階・冬庭':x>35.75?'2階・主寝室':z>25?'2階・空中回廊':'2階ギャラリー';
export const gardenBeds=[
 [15.5,14.75,3.15,1.60],[17.43,21.2,2.1,4.8],[13.7,26.1,3.4,1.21],
];
export const suiteWalls=[
 [45.12,24.71,3.26,.42],[43.72,25.12,.46,.64],[46.08,25.12,.46,.64],
 [39.93,17.08,4.20,.29],
];
export const suiteBed=[39.93,18.73,3.26,3.02];
export const penthouseLoot=[
 {x:44.8,z:19.9,name:'ルビーのティアラ',value:890000,kind:'gem'},
 {x:39.33,z:11.23,name:'白金の置時計',value:580000,kind:'watch'},
 {x:13.04,z:19.18,name:'翡翠の花',value:740000,kind:'gem'},
].map((o,i)=>({...o,i:i+12,upper:true,zone:upstairsZone(o)}));
export const wingStops=[
 ...gardenBeds,...suiteWalls,suiteBed,[39.93,16.47,3.26,.74],
 ...penthouseLoot.map(o=>[o.x,o.z+.29,1,.82]),
 // Fluted casing and the raised, black Swedish granite hearth.
 [44.9,24.36,2.6,.62],
];
export function upperMap(g,x0,y0,k,b,stairs,p,bag){
 const rect=([l,r,n,s],color)=>{
  g.fillStyle=color;g.fillRect(x0+l*k,y0+n*k,(r-l)*k,(s-n)*k);
 };
 g.fillStyle='#1f2a3d';g.fillRect(0,0,g.canvas.width,g.canvas.height);
 const left=x0+11*k,right=x0+46.75*k;
 rect([b.left,b.right,b.north,b.south],'#5b5266');
 decks.forEach((d,i)=>rect(d,['#355b51','#725251','#5b5266','#78624f'][i]));
 for(const [x,z,w,h] of wingStops)rect([x-w/2,x+w/2,z-h/2,z+h/2],'#263349');
 g.font='bold 11px sans-serif';g.textAlign='center';g.fillStyle='#ffeed4';
 g.fillText('冬庭',left+5.2*k,y0+8.4*k);
 g.fillText('主寝室',right-5.2*k,y0+8.4*k);
 g.fillText('吹抜',x0+28.875*k,y0+22.6*k);
 g.fillText('2F',x0+28.875*k,y0+6.5*k);
 for(const a of stairs)p(a.top,'#9edbff',3);
 for(const l of penthouseLoot)if(!bag.includes(l.i))p(l,'#ffd089',2.55);
}
