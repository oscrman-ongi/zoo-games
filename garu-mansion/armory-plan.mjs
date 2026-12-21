// Stable IDs live outside the random stand layout. A saved item refers to
// exactly one statue/plaque even when two of them share a loadout type.
export const armoryPlan=Object.freeze([
 {i:100,mount:'armor',weapon:'longsword',x:32.665,z:17.38,axis:'z',normal:1},
 {i:101,mount:'plaque',weapon:'hunter',x:46.41,z:22.70,axis:'x',normal:-1},
 {i:102,mount:'armor',weapon:'katana',x:81.91,z:6.875,axis:'x',normal:-1},
 {i:103,mount:'plaque',weapon:'hunter',x:4.125,z:-.34,axis:'z',normal:-1}
].map(o=>Object.freeze(o.mount==='armor'?{...o,collisionWidth:1.12,collisionDepth:.86}:o)));
