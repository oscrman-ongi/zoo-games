// Bent, folded bird-of-paradise leaves. The same leaf profile grows from
// both permanent gallery pots and the breakable urns in the main hall.
// The stem and tip curve separately so the crown stays open at eye height.
import {finish} from './estate-atlas.mjs';
const {sin,cos}=Math;
const sun=[0x749e61,0x368361,0x81ad60,0x519869,0x39896d];
const shade=[0x418260,0x1b5c4d,0x558743,0x28604e,0x194d45];
export function fronds({tri,quad},x,y,z,k,seed,detail=false){
 const count=detail?13:9;
 for(let j=0;j<count;j++){
  const a=j*2.4+seed,u=cos(a),v=sin(a),inner=j%3,rank=(j*7)%9;
  const r=(.702-rank*.056)*k,h=(.457+.099*rank+.078*sin(a*3))*k;
  const p=(s,dy,t=0)=>[x+u*r*s-v*t,y+dy,z+v*r*s+u*t];
  const rise=(.112+(.09-inner*.032))*k;
  const root=p(.103,-.034),lower=p(.28,h*.53),ridge=p(.63,h*.864+rise*.65);
  const tip=p(1,h-(1-rank*.125)*rise),wide=(.108+.022*inner)*k;
  for(const dir of [-1,1]){
   const N=[-.48*u-.58*dir*v,.65,-.48*v+.58*dir*u];
   const side=p(.54,h*.79+rise*.5,dir*wide);
   const color=(dir===-1?shade:sun)[j%5];
   // Narrow petioles open into broad, curved blades, with a central fold.
   tri(root,p(.31,h*.54,dir*.042*k),ridge,N,shade[j%5],finish.leaf);
   tri(lower,ridge,side,N,color,finish.leaf);
   const edge=p(.815,h*.976+rise*.16,wide*dir*.647);
   const curl=[.38*u-.43*dir*v,.82,.38*v+.43*dir*u];
   quad(side,ridge,tip,edge,curl,color,finish.leaf);
   if(detail&&dir===1){
    // Tiny raised central vein on the upper leaf.
    tri(lower,ridge,p(.64,h*.864+rise*.65+.008,.013*k),N,0x96b663,finish.leaf);
   }
  }
 }
}
