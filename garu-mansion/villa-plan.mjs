// A single 2-D navigation footprint shared by the ground floor, AI and mesh.
// The shell is a non-walkable reveal: exterior doors/windows use route actions.
// c3             17   north -> south
const PLAN = [
  '#.............#', // 0  glazed north promenade (three signed-row doorways)
  '#...#....#....#', // 1  walnut bays / two display piers
  '###.###.###.#.#', // 2  three through-arches and the garden return
  '#....#...#....#', // 3  art gallery / library / treasury
  '#.............#', // 4  connecting arcade
  '##..###.##..###', // 5  two large arches and the library portal
  '#.............#', // 6  cross hall beneath the upper stair flights
  '#....#...#....#', // 7  sweeping stairs
  '#....#...#.##.#', // 8  rug with individually colliding seats / stairs / grand piano
  '#.............#', // 9  main transverse gallery
  '#....#...#....#', // 10 entrance piers
  '###############'  // 11 front garden
];
// The rear court occupies five signed rows beyond the original north
// promenade. Nothing in the old wings, patrols or saved positions moves.
// Rectangles are half-open [left, right, north, south] in tile coordinates.
export const northLimit=-9,courtNorth=-5,courtLeft=6,courtRight=15;
// A single throat leads from the lantern court into Garu's private wing.
// The keyed panel lies inside, four cells beyond the old garden console.
export const roomCell=(c,r)=>r===courtNorth-1?c===10:r>=northLimit&&r<courtNorth-1&&c>=9&&c<12;
export const courtIslands=[
 [7,14,-1,0],      // partition behind the north glazing, open at both ends
 [7,9,-4,-2],      // west grove
 [10,12,-3,-1],    // central pavilion
 [13,14,-4,-2]     // east grove
];
export const courtBounds=(c,r)=>roomCell(c,r)||r>=courtNorth&&r<0&&c>=courtLeft&&c<courtRight;
export const courtPass=(c,r)=>courtBounds(c,r)&&!courtIslands.some(([l,h,a,b])=>c>=l&&c<h&&r>=a&&r<b);
export const courtMouths=[courtLeft,courtRight-1];
export function courtZone(x,z){
 if(z<courtNorth*2.75)return 'ガルおじの私室';
 return z< -8.25?'北の奥庭・管理回廊':x<28.875?'北の奥庭・西回廊':'北の奥庭・東回廊';
}
// The west wing wraps the sea-facing corner, leaving the original vent,
// garden and key spots untouched. Its two galleries open at (4,0) and
// (6,-4); neither leads out into the garden. These metre-aligned plans
// double as the footprints used by the renderer, player, map and Garu.
export const westLimit=-8,westNorth=-5,westSouth=7;
export const westMouth=4,westLink=-4;
export const westWalls=[
 [-8,-7,-2,-1],[-6,-3,-2,-1],[-2,0,-2,-1], // tea room -> library
 [-8,-7,2,3],[-6,-2,2,3],[-1,0,2,3]        // library -> conservatory
];
export const westIslands=[
 [1,3,-3,-2],                            // carved lantern gallery screen
 [-7,-5,-4,-3],[-3,-2,-4,-3],            // low tea platforms
 [-5,-3,0,1],[-2,-1,0,1],                // freestanding bookcases
 [-7,-6,4,5],[-3,-2,4,5]                 // planted citrus beds
];
export const westBounds=(c,r)=>c>=westLimit&&r>=westNorth&&
 (c<0?r<westSouth:r<0&&(c<5||c===5&&r===-4));
const westBlocks=westWalls.concat(westIslands);
export const westPass=(c,r)=>westBounds(c,r)&&!westBlocks.some(([a,b,u,v])=>c>=a&&c<b&&r>=u&&r<v);
export const westZone=(x,z)=>x>=0?'西館・灯りの回廊':z< -4.125?'西館・茶室':z<6.875?'西館・大書庫':'西館・温室';
// The east club is part of the ground floor. Two passages and a mid-span
// crossover are on the *inside* of the pool garden's continuous retaining wall.
export const eastEdge=30;
export const clubCells=(c,r)=>c>=23&&c<eastEdge&&r>=0&&r<12;
export const clubPaths=(c,r)=>c>=17&&c<=22&&(r===0||r===2||r===1&&c===20);
export const clubShell=(c,r)=>c>=17&&c<eastEdge&&r>=0&&(r<=3||c>=22&&r<=12);
// Half-open tile rectangles: one source of truth for collision and masonry.
export const clubWalls=[
 [25,26,1,2],[28,29,1,2],
 [24,26,3,4],[27,29,3,4],[26,27,5,7],
 [24,26,8,9],[27,29,8,9]
];
export const clubTables=[
 {x:77,z:16.5,collisionWidth:3.52,collisionDepth:1.95},
 {x:68.75,z:16.5,collisionWidth:3.52,collisionDepth:1.95},
];
export const clubBenches=[69.25,76.5].flatMap(x=>[26.4,28.9].map(z=>({x,z,collisionWidth:4.32,collisionDepth:1.04})));
export function villaCell(c,r) {
  if(westBounds(c,r))return +!westPass(c,r);
  if(courtBounds(c,r))return +!courtPass(c,r);
  if(clubPaths(c,r))return 0;
  if(clubCells(c,r))return +clubWalls.some(([l,h,a,b])=>c>=l&&c<h&&r>=a&&r<b);
  if(clubShell(c,r))return 1;
  if (c < 3 || c > 17 || r < 0 || r > 11) return undefined;
  return PLAN[r][c-3] === '#' ? 1 : 0;
}

// Derive the arch cuts and solid wall spans used on both sides of the
// gallery from the collision plan. Bounds are in world metres.
function runs(row,kind){
 const out=[];
 for(let c=4;c<17;){
  if(villaCell(c,row)!==kind){c++;continue;}
  const a=c++;while(c<17&&villaCell(c,row)===kind)c++;
  out.push([a*2.75,c*2.75]);
 }
 return out;
}
export const northArches=runs(2,0).filter(([l])=>l<44),northWalls=runs(2,1),northPiers=runs(1,1);

// Signed wing: -1 = west, +1 = east. Includes the step off/on at each end.
// The renderer and walk transition both use this continuous path.
export function stairPath(wing,progress) {
  const z = 25.45 - 10.10 * progress;
  const f = Math.max(0, Math.min(1, (24.75-z)/8.25));
  return {x:28.875 + wing*(4.575 + 1.10*Math.sin(Math.PI*f)), y:3.52*f, z};
}
