// Meshes and posing for the fishing prototype. Low-poly but curved forms,
 // vertex colours for a dark blue back and metallic flanks.
export function createTunaArt(T,{scene,boat}){
 const mesh=(g,m)=>new T.Mesh(g,m),group=new T.Group(),tail=new T.Group();
 const shades=[0x13283c,0x264e61,0x5e9aac,0xb0cbd0,0xe7e5cc].map(x=>new T.Color(x));
 const sections=[[-1.32,.038,.036],[-1.15,.099,.076],[-.84,.20,.135],[-.48,.29,.191],[-.05,.34,.225],[.36,.325,.217],[.68,.279,.191],[.86,.20,.156],[1.05,.128,.106],[1.18,.051,.049],[1.21,.003,.014]];
 const p=[],c=[],ids=[],n=18, col=new T.Color();
 for(let i=0;i<sections.length;i++){
  const [x,h,w]=sections[i];
  for(let j=0;j<n;j++){
   const a=j/n*Math.PI*2,y=Math.cos(a),z=Math.sin(a);
   const k=(1-y)*2,lo=Math.min(3,Math.floor(k));
   col.copy(shades[lo]).lerp(shades[lo+1],k-lo);
   if(y<.32&&y>-.15)col.lerp(shades[3],.23+.18*Math.sin(i*1.9+j*.62));
   p.push(x,h*y,w*z);c.push(col.r,col.g,col.b);
   if(i>0){const b=i*n+j,d=i*n+((j+1)%n);ids.push(b,b-n,d,b-n,d-n,d);}
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,3));geo.setIndex(ids);geo.computeVertexNormals();
 group.add(mesh(geo,new T.MeshStandardMaterial({vertexColors:true,metalness:.35,roughness:.31,side:T.DoubleSide})));
 function fin(parent,points,color){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
  const ix=[];for(let i=1;i<points.length-1;i++)ix.push(0,i,i+1);
  g.setIndex(ix);g.computeVertexNormals();parent.add(mesh(g,new T.MeshStandardMaterial({color,metalness:.25,roughness:.48,side:T.DoubleSide})));
 }
 fin(group,[[.25,.27,0],[.01,.61,0],[-.37,.38,0],[-.55,.28,0]],0x173747);
 fin(group,[[-.55,.24,0],[-.68,.49,0],[-.83,.248,0],[-.96,.17,0]],0xbc9952);
 fin(group,[[-.44,-.24,0],[-.75,-.46,0],[-.79,-.2,0],[-.87,-.15,0]],0xa58a53);
 for(const sign of [-1,1]){
  const side=z=>z*sign;
  fin(group,[[.43,-.12,side(.18)],[.13,-.33,side(.61)],[-.47,-.22,side(.43)],[-.10,-.14,side(.15)]],0x476773);
  const eyeball=mesh(new T.SphereGeometry(.059,10,7),new T.MeshStandardMaterial({color:0xbda779,roughness:.39}));
  eyeball.position.set(.82,.071,side(.139));eyeball.scale.z=.59;group.add(eyeball);
  const pupil=mesh(new T.SphereGeometry(.042,8,6),new T.MeshBasicMaterial({color:0x17252b}));
  pupil.scale.z=.52;pupil.position.set(.83,.071,side(.167));group.add(pupil);
  const shine=mesh(new T.SphereGeometry(.011,6,5),new T.MeshBasicMaterial({color:0xfaffe4}));
  shine.position.set(.845,.089,side(.186));group.add(shine);
  const trim=new T.BufferGeometry().setFromPoints([[1.19,-.017,side(.024)],[.98,-.049,side(.119)],[.89,-.044,side(.155)]].map(v=>new T.Vector3(...v)));
  group.add(new T.Line(trim,new T.LineBasicMaterial({color:0x434342})));
 }
 tail.position.x=-1.27;group.add(tail);
 fin(tail,[[.06,0,0],[-.51,.565,0],[-.44,.233,0],[-.25,.015,0],[-.45,-.24,0],[-.57,-.55,0]],0x225069);
 fishFinlets();
 function fishFinlets(){
  for(let i=0;i<4;i++)for(const v of [-1,1]){
   const x=-.81-i*.115,y=v*(.17-i*.024);
   fin(group,[[x+.06,y,0],[x-.025,y+.102*v,0],[x-.079,y-.014*v,0]],0xc2a15b);
  }
 }
 scene.add(group);group.visible=false;
 const net=new T.Group(),hoop=mesh(new T.TorusGeometry(.61,.035,6,24),new T.MeshStandardMaterial({color:0xe2ab5a,metalness:.16}));
 hoop.rotation.x=Math.PI*.5;net.add(hoop);
 const verts=[];
 for(let j=0;j<18;j++){
  const a=j/18*Math.PI*2,b=(j+3)/18*Math.PI*2;
  verts.push(new T.Vector3(.61*Math.cos(a),0,.61*Math.sin(a)),new T.Vector3(.19*Math.cos(b),-.56,.19*Math.sin(b)));
  for(const [r,h] of [[.19,-.56],[.38,-.42],[.50,-.24]])verts.push(new T.Vector3(r*Math.cos(a),h,r*Math.sin(a)),new T.Vector3(r*Math.cos(a+.35),h,r*Math.sin(a+.35)));
 }
 net.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(verts),new T.LineBasicMaterial({color:0xead8b3,transparent:true,opacity:.88})));
 const handle=mesh(new T.CylinderGeometry(.037,.046,1.92,8),new T.MeshStandardMaterial({color:0x9b6846}));
 handle.rotation.z=Math.PI*.5;handle.position.x=-1.48;net.add(handle);boat.add(net);net.visible=false;
 return {group,tail,net};
}
