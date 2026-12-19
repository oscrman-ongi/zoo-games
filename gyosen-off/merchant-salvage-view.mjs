// The wreck is an old side trawler. Copper antifouling, buckled frames,
// snapped davits, rust runs and wash are geometry, including on Canvas.
const clamp=x=>Math.min(1,Math.max(0,x)),mix=(a,b,u)=>a+(b-a)*u;
const ease=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
const {sin,cos,PI}=Math;
const steel=0x263844,iron=0x142531,rust=0x9b492b,ochre=0xd88442,
      chalk=0xcbb697,brass=0xf2ae42,tarnish=0x91612b,glass=0x102832;
function forge(T){
 const unit=new T.BoxGeometry(),bar=new T.CylinderGeometry(1,1,1,6,1,true);
 const up=new T.Vector3(0,1,0),offset=new T.Vector3(),scale=new T.Vector3(),
       v=new T.Vector3(),u=new T.Vector3(),m=new T.Matrix4(),rot=new T.Quaternion();
 const colors=new Map();
 return (parent,name,light=false)=>{
  const points=[],rgb=[],indices=[];
  function vertex(h,a,b,c){
   if(!colors.has(h))colors.set(h,new T.Color(h));
   const col=colors.get(h);
   points.push(a,b,c);rgb.push(col.r,col.g,col.b);
  }
  function face(h,a,b,c,d){
   const j=points.length/3;
   vertex(h,...a);vertex(h,...b);vertex(h,...c);
   indices.push(j,j+1,j+2);
   if(d){vertex(h,...d);indices.push(j,j+2,j+3);}
  }
  function shape(h,g,x,y,z,sx,sy,sz,rotation){
   const start=points.length/3;
   m.compose(offset.set(x,y,z),rotation,scale.set(sx,sy,sz));
   const {position}=g.attributes;
   for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i).applyMatrix4(m);vertex(h,v.x,v.y,v.z);
   }
   for(const index of g.index.array)indices.push(start+index);
  }
  const box=(h,x,y,z,w,d,b,tilt=0)=>shape(h,unit,x,y,z,w,d,b,rot.setFromAxisAngle(u.set(0,0,1),tilt));
  function pipe(h,r,a,b){
   const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
   const len=Math.hypot(dx,dy,dz);
   shape(h,bar,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,
    rot.setFromUnitVectors(up,u.set(dx,dy,dz).normalize()));
  }
  function rim(h,x,y,z,r,w,start=0,end=2*PI,n=18){
   const pt=(a,R)=>[x+R*cos(a),y+R*sin(a),z];
   for(let i=0;i<n;i++){
    const a=mix(start,end,i/n),b=mix(start,end,(i+1)/n);
    face(h,pt(a,r),pt(b,r),pt(b,r-w),pt(a,r-w));
   }
  }
  function bake(){
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(points,3));
   g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
   g.setIndex(indices);
   g.computeVertexNormals();g.computeBoundingSphere();
   const Material=light?T.MeshBasicMaterial:T.MeshLambertMaterial;
   const mesh=new T.Mesh(g,new Material({vertexColors:true,side:T.DoubleSide,toneMapped:!light}));
   mesh.name=name;parent.add(mesh);return mesh;
  }
  return {box,face,pipe,rim,bake};
 };
}
function wreckModel(build,root){
 const {box,face,pipe,rim,bake}=build(root,'Rustwater • broken trawler');
 // Broadside profile: long sheer at the bow, raised forecastle, bent keel.
 const rib=(a,b,d=0)=>[a+(b<.3?.42*b:0),b+.85*(a/15)**4+.23*sin(a*.27),3.22*(1-(a/15)**6)+Math.min(0,b)*.32+d];
 const bands=[[-3.1,-1.8,0x202a2a],[-1.8,-.16,0x763528],[-.16,.08,0xaa5336],[.08,1.8,0x274452],[1.8,1.95,0xd4bc8c],[1.95,2.58,0x3b4a4d],[2.58,2.71,rust]];
 const patches=[0x914128,0x98522f,0x733c2e,0x583634,0x37625c];
 for(let i=0;i<30;i++){
  const x=i-15,next=x+1;
  for(const [a,b,color] of bands){
   if(i===16&&a>.06||i===17&&a>1.7)continue;
   face(color,rib(x,a),rib(next,a),rib(next,b),rib(x,b));
  }
  const p=rib(x,2.58),q=rib(next,2.58);
  face(0x48392d,p,q,[next,q[1],-q[2]],[x,p[1],-p[2]]);
  const broken=(i>12&&i<20)||i===5;
  if(!broken){
   pipe(rust,.043,rib(x,2.9),rib(next,2.9));
   if(i%2===0)pipe(0xad7e64,.054,rib(x,2.55),rib(x,3.05));
  }
  if(i===16)continue;
  if(i%3===0)pipe(0x694336,.075,rib(x,2.51,.035),rib(x,-1.24,.035));
  for(let j=0;j<4;j++){
   const k=i*31+j*71,a=x+.2+.23*j,y=2.45-(j%2)*.85;
   const r=.05+.11*(.5+.5*sin(k)),len=.12+1.52*Math.abs(cos(k*.79));
   face(patches[(i+j)%patches.length],rib(a-r,y,.048),rib(a-.02,y-len,.05),rib(a+r,y,.048));
  }
  if(i%2&&i>2&&i<27&&!broken){
   const [ax,ay,az]=rib(x+.38,1.15,.07);
   rim(iron,ax,ay,az,.236,.235,0,2*PI,9);
   rim(0xa9774f,ax,ay,az+.021,.256,.045,0,2*PI,9);
  }
 }
 // Riveted plates peeling out of the tear.
 for(let i=0;i<5;i++){
  const a=1+.26*i;
  face(i%2?0x79523a:0x456069,[a,.11,3.28],[a+.32,.1,3.28],[a+.61,1.36+i*.25,3.98]);
 }
 for(let i=0;i<3;i++)pipe(0x684034,.096,[1.13+i*.73,.21,2.98],[1.11+i*.74,2.94-i*.32,2.95]);
 // Two-storey pilot house with a few working brass sidelights.
 box(0xa59570,-4.2,3.56,.09,7.04,2.26,4.49);
 box(0x4c5e54,-4.2,4.77,.1,7.5,.24,4.82);
 box(0xa9aaa0,-3.92,5.67,.12,5.42,1.72,3.15);
 box(0x57443a,-3.92,6.61,.12,5.86,.21,3.71,-.022);
 for(let i=0;i<7;i++){
  const x=-6.27+i*.78;
  box(iron,x,5.76,1.728,.687,.92,.09);
  if(i===1||i===5)box(i===1?0xffba43:0xcd6a13,x,5.76,1.786,.55,.69,.03);
  else face(0x4c7175,[x-.32,6.15,1.78],[x+.29,6.15,1.78],[x-.25,5.65,1.78]);
  if(i===2||i===3)box(chalk,x,5.95,1.8,.87,.082,.08,i===2?.75:-.44);
  box(i%3?glass:0x72513e,x-.55,3.47,2.35,.45,.88,.12);
 }
 for(let i=0;i<6;i++)box(0x523e30,-6.8,2.73+i*.32,2.55,.72,.051,.13);
 for(const x of [-7.13,-6.48])pipe(0x955943,.047,[x,2.7,2.53],[x,4.68,2.53]);
 for(const [from,to,r,color] of [[0,2.05,.78,0x97412e],[2.05,2.4,.79,chalk],[2.4,3.7,.80,steel],[3.7,3.93,.91,iron]]){
  pipe(color,r,[-8.5-from*.28,2.23+from,.1],[-8.5-to*.28,2.23+to,.1]);
 }
 pipe(0x544033,.12,[-3.95,6.55,0],[-4.55,9.87,.1]);
 pipe(steel,.071,[-5.66,8.39,0],[-2.91,8.92,0]);
 box(0xe68436,-4.55,9.8,.1,.25,.25,.25);
 for(let s of [-1,1]){
  const x=s<0?-11.2:6;
  pipe(rust,.163,[x,2.5,.13],[x+s*.74,7.15,.15]);
  pipe(ochre,.126,[x,3,.13],[x-s*3,5.95,.08]);
  pipe(steel,.044,[x+s*.74,7.15,.15],[x-s*3,5.95,.08]);
  pipe(steel,.028,[x+s*.74,7.15,.15],[-4.34,9.56,.1]);
  pipe(iron,.042,[x-s*3,5.95,.08],[x-s*3.04,4.06,.08]);
  pipe(iron,.069,[x-s*3.04,4.06,.08],[x-s*2.82,4.3,.08]);
 }
 for(let j=0;j<3;j++){
  const x=4.2+j*1.9;
  box(j%2?0x6a473c:0x7c5b41,x,3.04,.62,1.64,.99,2.54,j*.048);
  for(const s of [-1,1])box(iron,x+s*.53,3.06,.62,.1,1.08,2.68);
 }
 // Big fluked anchor at the starboard hawse.
 const [ax,ay,az]=rib(11,2.2,.3);
 rim(iron,ax,ay,az,.46,.455);
 rim(0x976540,ax,ay,az+.04,.52,.10);
 pipe(iron,.13,[ax,ay,az+.18],[ax-.17,ay-1.53,az+.35]);
 for(let s of [-1,1]){
  pipe(iron,.106,[ax-.17,ay-1.5,az+.36],[ax-.17+s*.84,ay-1.09,az+.35]);
  face(iron,[ax-.17+s*1.04,ay-.72,az+.35],[ax-.17+s*.43,ay-1.1,az+.36],[ax-.17+s*.87,ay-1.26,az+.35]);
 }
 return bake();
}
function cargoModel(build,root){
 const {box,pipe,rim,bake}=build(root,'Salvage • numbered vault');
 box(iron,0,.55,0,1.09,1.1,.84);
 box(0x4e645f,0,.55,.45,.94,.96,.1);
 box(0x1e3a46,0,.55,.511,.79,.8,.039);
 for(const s of [-1,1]){
  box(tarnish,s*.435,.55,0,.087,1.13,.9);
  box(brass,0,.55+s*.451,.507,.969,.064,.036);
  box(0xad7b44,-.45,.55+s*.277,.577,.109,.2,.129);
  for(const j of [-1,1])box(chalk,s*.345,.55+j*.347,.54,.049,.049,.05);
 }
 rim(brass,0,.56,.567,.26,.059,0,2*PI,24);
 rim(ochre,0,.56,.57,.085,.084);
 for(let i=0;i<3;i++){
  const a=i*PI*2/3;
  pipe(brass,.029,[0,.56,.574],[.245*cos(a),.56+.245*sin(a),.575]);
 }
 box(steel,0,1.15,0,.42,.11,.16);rim(tarnish,0,1.21,.046,.148,.056);
 return bake();
}
function gearModel(build,root){
 const {box,pipe,rim,face,bake}=build(root,'Salvage • brass hook',true);
 box(iron,0,.51,0,.76,.21,.25);
 box(brass,0,.47,.14,.7,.16,.068);
 for(const s of [-1,1]){
  box(0x87501d,s*.32,.47,.186,.047,.13,.04);
  pipe(brass,.037,[s*.21,.46,.07],[0,.27,.08]);
 }
 rim(iron,0,.101,.105,.31,.31);
 rim(0xffca36,0,.101,.15,.201,.073,.83,PI*2+.38);
 box(0xffe092,0,.3,.15,.087,.264,.057);
 face(0xffe092,[.14,.17,.16],[.255,.185,.16],[.18,.271,.16]);
 return bake();
}
// Cylindrical strips and directional bands share a single fixed GPU buffer.
function streams(T,parent){
 const count=700,geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(count*9),3),
       rgb=new T.BufferAttribute(new Float32Array(count*9),3),cache=new Map();
 geo.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));geo.setAttribute('color',rgb.setUsage(T.DynamicDrawUsage));
 // A zero draw range is common on entry. Use an all-frames bound for
 // software renderers that cull even when frustumCulled is disabled.
 geo.boundingSphere=new T.Sphere(new T.Vector3(0,0,-23),86);
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,toneMapped:false}));
 mesh.frustumCulled=false;mesh.name='Salvage • rigging and wake';parent.add(mesh);
 let n=0,old=0;
 function vertex(h,x,y,z){
  if(!cache.has(h))cache.set(h,new T.Color(h));const c=cache.get(h);
  pos.setXYZ(n,x,y,z);rgb.setXYZ(n++,c.r,c.g,c.b);
 }
 function ribbon(h,x,y,z,X,Y,Z,w,d=0){
  vertex(h,x-w,y+d,z);vertex(h,x+w,y-d,z);vertex(h,X+w,Y-d,Z);
  vertex(h,x-w,y+d,z);vertex(h,X+w,Y-d,Z);vertex(h,X-w,Y+d,Z);
 }
 function spray(h,x,y,z,w,l){
  vertex(h,x-w,y,z);vertex(h,x+w,y,z);vertex(h,x+l*.21,y+l,z);
 }
 function done(){
  if(n>count*3)throw new Error('salvage draw overflow');
  if(n<old)pos.array.fill(0,n*3,old*3);
  mesh.visible=n>0;geo.setDrawRange(0,n);rgb.needsUpdate=pos.needsUpdate=true;old=n;n=0;
 }
 return {ribbon,spray,done};
}
export function createSalvageView(T,{scene,boat,camera,actors={}}){
 const root=new T.Group();root.name='Salvage • rising ship';root.visible=false;scene.add(root);
 const stage=new T.Group();stage.name='Salvage • foredeck';stage.visible=false;boat.add(stage);
 const build=forge(T),wreck=wreckModel(build,root),cargo=new T.Group();
 root.add(cargo);cargoModel(build,cargo);
 const torn=build(cargo,'Salvage • floating hatch');
 for(let i=0;i<6;i++)torn.box(i%2?0x774b31:0x96633d,0,-.151,i*.31-.78,2.32+(i%3)*.20,.20,.31,i*.013);
 for(let x of [-.79,.79])torn.box(iron,x,-.202,0,.16,.24,2.02);
 const raft=torn.bake();
 const actor=actors.ondas?.children?.[0]??actors.ondas;
 const survivor=actor?.clone();
 if(survivor){
  survivor.name='Salvage • Ondas clutching vault';survivor.position.set(.53,.012,-.38);
  survivor.rotation.set(.15,-.42,.21);survivor.visible=false;cargo.add(survivor);
  const sleeves=build(survivor,'Salvage • clasped arms');
  for(const s of [-1,1]){
   sleeves.pipe(0x32445b,.103,[s*.31,1.15,.05],[s*.39,.93,.39]);
   sleeves.pipe(0x34495c,.10,[s*.39,.93,.39],[s*.28,.89,.64]);
   sleeves.box(0xe2ab68,s*.28,.89,.67,.18,.15,.172);
  }
  sleeves.bake();
 }
 const machine=new T.Group();stage.add(machine);
 const hook=gearModel(build,machine),rack=build(machine,'Salvage • steel runner');
 rack.box(steel,0,.53,-.12,4.17,.113,.075);
 rack.box(chalk,0,.59,-.117,4.14,.019,.08);
 for(const side of [-1,1]){
  rack.pipe(steel,.074,[side*2.03,.56,-.13],[side*2.03,-1.39,-.17]);
  rack.pipe(tarnish,.074,[side*2.03,.22,-.22],[side*1.65,-1.34,-.75]);
 }
 rack.bake();machine.position.set(0,1.43,-5.12);
 const signals=[];
 for(const course of [-1,0,1]){
  const guide=build(machine,'Salvage • lane '+course,true),tx=course*1.55;
  guide.rim(0xffffff,0,.085,.024,.462,.055,0,2*PI,24);
  for(const side of [-1,1])guide.box(0xffffff,side*.50,.089,.027,.162,.064,.023);
  const ring=guide.bake();
  // The Canvas path uses the material tint only without vertex colors.
  ring.material.vertexColors=false;ring.geometry.deleteAttribute('color');
  ring.position.x=tx;signals.push(ring);
 }
 const cable=streams(T,stage),wash=streams(T,root);
 const head=new T.Vector3(),eyelet=new T.Vector3(),foam=new T.Vector3();
 const bite=build(stage,'Salvage • waterline contact',true);
 bite.rim(0x9deff9,0,0,0,.66,.038,0,PI*2,24);
 bite.rim(0x7cbbba,0,0,0,.89,.023,0,PI*2,24);
 const ripple=bite.bake();ripple.rotation.x=-PI*.5;
 // Actual solid cable: several contrasting ribbons form a round, braided
 // surface, so the strand stays readable head-on as well as in side shots.
 function strand(path,r,main,edge,highlight,n=22){
  for(let i=0;i<n;i++){
   const l=path(i/n),q=path((i+1)/n);
   cable.ribbon(i%4===0?highlight:main,...l,...q,r,.015);
   cable.ribbon(i%4===0?main:edge,...l,...q,r*.17,r*.86);
  }
 }
 // Clamp submerged vertices to the moving waterline. Canvas has no ocean
 // depth buffer, so the hull must not show through the sea on that path.
 const point=wreck.geometry.attributes.position,original=point.array.slice(),inverse=new T.Matrix4();
 const indices=wreck.geometry.index,sourceIndices=indices.array.slice(),wet=new Uint8Array(point.count);
 indices.setUsage(T.DynamicDrawUsage);
 point.setUsage(T.DynamicDrawUsage);wreck.frustumCulled=false;
 function submerge(){
  wreck.updateMatrix();
  const matrix=wreck.matrix.elements,inv=inverse.copy(wreck.matrix).invert().elements,p=point.array;
  for(let j=0;j<p.length;j+=3){
   const x=original[j],y=original[j+1],z=original[j+2];
   const lift=Math.max(0,-1.17-(matrix[1]*x+matrix[5]*y+matrix[9]*z+matrix[13]));
   wet[j/3]=lift>0;
   p[j]=x+inv[4]*lift;p[j+1]=y+inv[5]*lift;p[j+2]=z+inv[6]*lift;
  }
  // Cull fully underwater triangles rather than painting the collapsed
  // hull as a flat raft while only the tip of the bow is surfacing.
  for(let i=0;i<sourceIndices.length;i+=3){
   const a=sourceIndices[i],b=sourceIndices[i+1],c=sourceIndices[i+2],hide=wet[a]&&wet[b]&&wet[c];
   indices.array[i+1]=hide?a:b;indices.array[i+2]=hide?a:c;
  }
  indices.needsUpdate=point.needsUpdate=true;
 }
 const eye=new T.Vector3(),aim=new T.Vector3(),target=new T.Vector3(),up=new T.Vector3(0,1,0),
       rotation=new T.Quaternion(),matrix=new T.Matrix4(),v=new T.Vector3();
 const seaFog=0x93c8d1,surf=0xcdfcff,cyan=0x61efe2,hemp=0xb58452,shade=0x56402c,fibers=0xe9bd82;
 let active=false,x=0,wasArrowVisible=false,wasOndasVisible=false;
 function reset(restoreCrew=true){
  if(!active)return;
  root.visible=stage.visible=false;active=false;x=0;
  if(actors.arrow&&wasArrowVisible)actors.arrow.visible=true;
  if(restoreCrew&&actors.ondas&&wasOndasVisible)actors.ondas.visible=true;
 }
 function step(e,dt){
  // On departure the main crew update has already retired Ondas if
  // needed. Only an explicit reset (aborted session) should restore him.
  if(!e||e.kind!=='salvage'){reset(false);return false;}
  const intro=e.stage==='intro',play=e.stage==='play',win=e.stage==='win',lose=e.stage==='lose',
        outcome=win||lose,a=e.age||0,t=e.time??a,shot=intro?clamp(a/9):1,exit=outcome?clamp(a/4):0;
  if(!active){
   wasArrowVisible=actors.arrow?.visible??false;wasOndasVisible=actors.ondas?.visible??false;
   active=true;root.visible=stage.visible=true;x=0;
  }
  if(actors.arrow)actors.arrow.visible=false;
  if(actors.ondas&&lose&&e.ondas)actors.ondas.visible=false;
  const drop=ease(.44,.82,shot),rise=ease(.28,.72,shot),side=ease(.79,.98,shot);
  const shift=outcome?ease(.08,.99,exit):0;
  const impact=e.impact?.age<.55?e.impact:null,fade=impact?1-ease(.09,.55,impact.age):0;
  const snap=impact?(impact.cut?.42:.82)*fade:0;
  x+=((Number(e.lane)||0)*1.55-x)*(1-Math.exp(-22*Math.max(0,dt||0)));
  const rigIn=ease(.025,.155,shot)*(1-ease(.31,.54,exit));
  machine.visible=rigIn>.015;machine.position.y=1.4-1.94*(1-rigIn);

  hook.position.x=x;hook.rotation.z=-.08*sin(t*6)+.17*snap;
  hook.position.y=-.13*snap;
  hook.position.z=.05*snap;
  for(let j=0;j<signals.length;j++){
   const guide=play&&!impact&&j-1===e.haulSide;
   signals[j].material.color.set(guide?fibers:cyan);signals[j].scale.setScalar(guide?1.08:1);
  }
  // A partly buried bow is pulled hard up. The mast and davits list toward
  // the fishing boat as the load rolls over.
  wreck.position.set(1.25-1.88*side+shift*(lose?-31:13),-13.5+rise*13.1+.21*sin(t*1.6)-shift*(lose?10.5:2.8),
    -26+4.2*side+sin(t*.73)-shift*29);
  wreck.rotation.set(.09+.46*side+sin(t*.8)*.04+.11*snap,.34*(1-side)-.18+shift*.4,
    .62*(1-drop)-.088*drop+.034*sin(t*1.43),'YXZ');
  wreck.visible=shot>.345&&(!lose||shift<.76);
  if(wreck.visible)submerge();
  const surge=clamp(.12+sin(PI*shot)*.89+snap*.68+sin(PI*exit)*.67);
  for(let i=0;i<105;i++){
   const k=i*.618,f=(.55*t+.71*i)%1,rx=14*sin(k),z=wreck.position.z+3.58+.55*sin(k*22)+f*1.74;
   if(!wreck.visible||shot<.115||rx<10-60*rise)continue;
   const yy=-.71+.23*sin(2*t+i*.3);
   const splash=.09+(.3+1.78*Math.abs(sin(k*17)))*surge;
   wash.spray(i%3?seaFog:surf,rx+wreck.position.x+f*.67,yy+4*f*(1-f)*splash,z,
    .024+surge*.077,.045+.41*(1-f)*splash);
   if(i%2===0)wash.ribbon(i%3?0x67a4ae:surf,rx+wreck.position.x,yy,z-.18,rx+wreck.position.x+.2,yy+.06,z+.10,.23+f*.63);
  }
  for(let j=0;j<17&&rise>.6&&wreck.visible;j++){
   const u=(t*1.08+j*.358)%1;
   v.set(-12+j*1.51,2.5,3.32).applyMatrix4(wreck.matrix);
   if(v.y>-.4)wash.ribbon(j%4?0x75a7ad:surf,v.x,mix(v.y,-.65,u),v.z,v.x+.12,mix(v.y,-.65,Math.min(1,u+.37)),v.z+.46,.033+.13*(1-u));
  }
  const z0=machine.position.z,y0=machine.position.y+.16;
  // The lead starts at the brass carriage, dips to the waterline, then
  // visibly pulls at the broken davit. The marked deck slots do not move.
  head.set(x,y0,z0+.09);
  wreck.updateMatrix();
  const reveal=ease(.34,.55,shot);
  eyelet.set(5.45,6.23,.12).applyMatrix4(wreck.matrix);
  boat.worldToLocal(eyelet);
  foam.set(.41,-.70,-12.3);
  boat.worldToLocal(foam);
  if(intro)eyelet.lerpVectors(foam,eyelet,reveal);
  ripple.visible=intro&&shot>.13&&shot<.53;
  if(ripple.visible){
   ripple.position.copy(foam);ripple.position.y+=.075;
   ripple.scale.setScalar(.85+sin(t*4)*.15+ease(.14,.42,shot)*1.4);
  }
  if(!outcome&&rigIn>.18){
   const launch=ease(.11,.27,shot);
   const start=target.copy(head).lerp(eyelet,launch),slack=(1-ease(.20,.34,shot))*1.16+.24;
   if(launch>.01)strand(k=>[mix(head.x,start.x,k),mix(head.y,start.y,k)-slack*sin(PI*k),
    mix(head.z,start.z,k)],.032,0xa6936c,0x5a3e27,0xffd890);
  }
  if((play||shot>.81)&&!outcome&&!impact||impact){
   // The striped gold hoist cable is intact. This thicker hemp rope is loose
   // debris from the wreck: watch its loop tighten around the brass hook.
   const u=impact?ease(0,.53,impact.age):0;
   const lock=impact?impact.lane*1.55:x;
   const tight=impact?1:clamp(e.haulTension||0);
   const sag=.98*(1-tight);
   const ringX=lock,ringY=y0-.08,ringZ=z0+.19;
   const anchorX=eyelet.x+e.haulSide*.7,anchorY=eyelet.y-.17,anchorZ=eyelet.z-.12;
   const knot=k=>[ringX+cos(k*PI*3.9)*.27,ringY+sin(k*PI*3.9)*.23,ringZ+k*.22];
   if(!impact){
    strand(knot,.061,hemp,shade,fibers,38);
    const strandStart=knot(.98);
    strand(k=>[mix(strandStart[0],anchorX,k),mix(strandStart[1],anchorY,k)-sin(PI*k)*sag,
     mix(strandStart[2],anchorZ,k)],.073,hemp,shade,fibers,26);
    // The small contrasting scuff is where the crew knife goes.
    if(e.haulReady)for(let j=0;j<8;j++){
     const f=.07+j*.008;const [xx,yy,zz]=[mix(strandStart[0],anchorX,f),mix(strandStart[1],anchorY,f),mix(strandStart[2],anchorZ,f)];
     cable.ribbon(0xffed9f,xx-.001,yy,zz,xx+.005,yy,zz-.035,.065,.015);
    }
   }else{
    // On cut the two real ends visibly separate, recoil and fall; the
    // snarl on the hook drops first while the ship's end whips away.
    strand(k=>{const q=knot(k);return [q[0]-u*.32,q[1]-u*.88,q[2]+u*.33];},.058,hemp,shade,fibers,25);
    strand(k=>[mix(ringX+u*.88*impact.lane,anchorX,k),mix(ringY+sin(PI*u)*.76-ease(.2,1,u)*.71,anchorY,k),
     mix(ringZ-.82-u*4.3,anchorZ,k)],.071,hemp,shade,fibers,25);
    for(let j=0;j<15&&u<.96;j++){
     const theta=j*2.4,rad=u*(.2+.53*(j%5)/4);
     cable.spray(j%3?fibers:0xffe8b1,ringX+cos(theta)*rad,ringY+sin(PI*u)*(.12+.38*(j%4)/3),
      ringZ-.38+sin(theta)*rad,.013+.019*fade,.04+.06*fade);
    }
   }
  }
  const retrieve=ease(.05,.53,exit);
  const sail=lose?ease(.20,.95,exit):0;
  cargo.visible=shot>.79&&exit<.987;
  raft.visible=lose;
  if(survivor)survivor.visible=!!e.ondas&&lose;
  const cargoX=lose?x*.59+sail*13:x*.59*(1-retrieve);
  if(lose){
   cargo.position.set(cargoX,-.44+.145*sin(t*3.2)+.84*(1-ease(0,.23,exit)),-12-49*sail);
   cargo.rotation.set(.082*cos(t*4),-.18+.38*sin(t),sin(t*1.73)*.16);
  }else{
   target.set(0,.08,-4.36);boat.localToWorld(target);
   cargo.position.set(cargoX+target.x*retrieve,mix(-1.97+2.53*ease(.79,.98,shot)+sin(t*2)*.15,target.y,retrieve)+sin(PI*retrieve)*2.76,
    mix(-12,target.z,retrieve));
   cargo.rotation.set(.10*sin(t*2.5),-.14+.24*sin(t*1.3),.14*cos(t*2));
   cargo.quaternion.slerp(boat.quaternion,retrieve);
  }
  if(!lose&&cargo.visible&&exit<.52){
   v.copy(cargo.position);boat.worldToLocal(v);
   const wide=shot>.80?.034:.018;
   cable.ribbon(brass,x,Math.max(y0+.33,1.38),z0,v.x,v.y+1.24,v.z,wide,.03);
  }
  if(win&&retrieve>.8){
   for(let j=0;j<21;j++){
    const u=(t*1.4+j*.137)%1,xx=.78*sin(j*14.24)*(1.26-u*.57),yy=.19+u*1.68;
    cable.spray(j%2?0xffcd47:0xffeb94,xx,yy,-4.21+cos(j)*.39,.06*(1-u),.127*(1-u));
   }
  }
  if(lose){
   // The torn hatch cuts a pair of wakes, keeping the drift legible
   // even in the software renderer which has no water displacement.
   for(const side of [-1,1])for(let j=0;j<26;j++){
    const u=(j*.618+t*1.24)%1,p=cargo.position;
    const y=-.68+.16*sin(j*3.12+u*4),f=u*(.68+4.5*sail);
    wash.spray(j%5?0x73afb9:surf,p.x+side*(1.04+u*.7)-f*.25,y,p.z+f-.22,
     .03+.15*u,.16+.35*(1-u)*(1-sail));
   }
  }
  wash.done();cable.done();
  // Match the familiar deck basis, but retain right/left in screen space.
  // The framing deliberately stays fixed during the actual dodge sequence.
  const cut=ease(.51,.97,shot),exitBlend=1-ease(.79,.995,exit);
  const tiltUp=ease(.29,.70,shot);
  eye.set(mix(-2.18,0,cut)+snap*.082,mix(2.07,3.29,cut)+sin(t*2)*.038+.066*snap,mix(-2.54,-1.31,cut));
  aim.set(mix(.47,0,cut),mix(.28+2.01*tiltUp,1.29,cut),mix(-8.8-9*tiltUp,-13.06,cut));
  if(win){
   const z=ease(.14,.56,exit);eye.lerp(v.set(.41,1.67,-2.35),z);aim.lerp(v.set(0,.72,-4.31),z);
  }else if(lose){
   const z=ease(.135,.32,exit);
   target.copy(cargo.position);boat.worldToLocal(target);
   eye.lerp(v.set(target.x-.8,1.17,target.z+3.08+34*ease(.36,.93,exit)),z);
   aim.lerp(v.set(target.x+.12,target.y+1.01,target.z-.11),z);
  }
  const mixIn=ease(0,.10,shot)*exitBlend;
  matrix.lookAt(eye,aim,up);rotation.setFromRotationMatrix(matrix);
  camera.position.lerp(eye,mixIn);camera.quaternion.slerp(rotation,mixIn);
  camera.updateWorldMatrix(true,false);
  root.updateWorldMatrix(true,true);stage.updateWorldMatrix(true,true);
  return true;
 }
 return {step,reset};
}
