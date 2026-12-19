// Small game model for the landed ribbonfish. Profile differs from every tuna.
export function createOarfish(T){
 const g=new T.Group(),p=[],ids=[], colors=[],N=44,R=8;
 g.name='リュウグウノツカイ';
 const a=new T.Color(0xadc2c5),b=new T.Color(0xe8e5d0),c=new T.Color(0x547a86);
 const step=u=>({x:1.13-2.76*u,z:.29*Math.sin(6.9*u)-.22*u,y:.08*Math.sin(5.8*u)});
 for(let i=0;i<=N;i++){
  const u=i/N,o=step(u),body=(.068+.13*Math.sin(Math.PI*Math.pow(u,.48)))*Math.pow(1-u,.29)+.005;
  for(let j=0;j<R;j++){
   const ph=j/R*2*Math.PI,dy=Math.sin(ph),dz=Math.cos(ph);
   p.push(o.x,o.y+dy*body,o.z+dz*body*.34);
   const v=dy>.2?a.clone().lerp(c,(dy-.2)*.49):a.clone().lerp(b,Math.max(0,-dy)*.57);
   const glint=1+.026*Math.sin(i*5+j*.6);colors.push(v.r*glint,v.g*glint,v.b*glint);
   if(i<N){const f=i*R+j,h=i*R+(j+1)%R;ids.push(f,h,f+R,h,h+R,f+R);}
  }
 }
 const geom=new T.BufferGeometry();geom.setAttribute('position',new T.Float32BufferAttribute(p,3));geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(ids);geom.computeVertexNormals();
 g.add(new T.Mesh(geom,new T.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.39,side:T.DoubleSide})));
 const fin=new T.MeshStandardMaterial({color:0xb73537,metalness:.16,roughness:.45,side:T.DoubleSide});
 const coral=new T.MeshStandardMaterial({color:0xf0745c,roughness:.53,side:T.DoubleSide});
 function membrane(poly,mat){
  const g0=new T.BufferGeometry(),ind=[];g0.setAttribute('position',new T.Float32BufferAttribute(poly.flat(),3));
  for(let i=1;i<poly.length-1;i++)ind.push(0,i,i+1);
  g0.setIndex(ind);g0.computeVertexNormals();g.add(new T.Mesh(g0,mat));
 }
 for(let i=0;i<39;i++){
  const u=i/42,o=step(u),n=step(u+.021),h=(.068+.13*Math.sin(Math.PI*Math.pow(u,.48)))*Math.pow(1-u,.29);
  membrane([[o.x,o.y+h,o.z],[o.x-.032,o.y+h+.044+.034*Math.sin((i%6)*.5),o.z],[n.x,n.y+h+.054,n.z],[n.x,n.y+h,n.z]],i%3===0?coral:fin);
 }
 for(let i=0;i<6;i++){
  const o=step(.015+i*.021),f=i/5;
  const curve=new T.CatmullRomCurve3([new T.Vector3(o.x,.113,o.z),new T.Vector3(o.x-.08,.35-.11*f,o.z+.015*i),new T.Vector3(o.x-.20-.14*f,.37-.07*f,o.z+.03*i)]);
  g.add(new T.Mesh(new T.TubeGeometry(curve,10,.012-(i%2)*.002,4,false),i%2?fin:coral));
 }
 for(const s of [-1,1]){
  const eye=new T.Mesh(new T.SphereGeometry(.041,11,8),new T.MeshStandardMaterial({color:0xe3c588,roughness:.3}));
  eye.position.set(1.012,.037,s*.042+.048);eye.scale.z=.6;g.add(eye);
  const pupil=new T.Mesh(new T.SphereGeometry(.025,10,7),new T.MeshBasicMaterial({color:0x151d24}));pupil.position.set(1.023,.039,s*.057+.048);pupil.scale.z=.63;g.add(pupil);
 }
 g.visible=false;return g;
}
