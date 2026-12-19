// Local coordinates are metres. +Z faces the audience, y=0 is the finished
// deck. DataTextures give WebGL and the CPU rasterizer the same sRGB texels.
export const clamp=x=>Math.max(0,Math.min(1,x));
export const ease=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x);};
export const mix=(a,b,k)=>a+(b-a)*k;
export const pulse=(a,b,c,d,t)=>ease(a,b,t)-ease(c,d,t);
export const {sin,cos,PI}=Math;
export function rng(seed=4523){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);}
export function print(c,text,x,y,font,color,align='center',max){
 c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;
 c.font='bold '+font+'px "Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Yu Gothic",sans-serif';
 if(max)c.fillText(text,x,y,max);else c.fillText(text,x,y);
}
export function line(c,points,ink,width){
 c.lineWidth=width;c.strokeStyle=ink;c.beginPath();
 for(const [x,y] of points)c.lineTo(x,y);
 c.stroke();
}
export function gradient(c,w,h,stops){
 const g=c.createLinearGradient(0,0,0,h);
 for(const [at,col] of stops)g.addColorStop(at,col);
 c.fillStyle=g;c.fillRect(0,0,w,h);
}
export function makeArt(T){
 const materials=new Map(),textures=new Map(),rounds=new Map(),shades=new Map();
 const cube=new T.BoxGeometry(),plane=new T.PlaneGeometry(),circle=new T.CircleGeometry(1,48);
 const sphere=new T.SphereGeometry(1,20,12),pole=new T.CylinderGeometry(1,1,1,20);
 const yAxis=new T.Vector3(0,1,0),dir=new T.Vector3(),p1=new T.Vector3(),p2=new T.Vector3();
 const group=(p,name,x=0,y=0,z=0)=>{const g=new T.Group();g.name=name;g.position.set(x,y,z);p.add(g);return g;};
 const mat=(color,finish='paint',map=null)=>{
  if(color?.isMaterial)return color;
  const k=color+'/'+finish+'/'+(map?.uuid??'');
  if(materials.has(k))return materials.get(k);
  const opts={color,map},flat=finish==='light'||finish==='unlit';
  const m=flat?new T.MeshBasicMaterial({...opts,toneMapped:false,fog:finish!=='light'}):
    new T.MeshStandardMaterial({...opts,roughness:finish==='metal'?.35:finish==='glaze'?.24:.81,
      metalness:finish==='metal'?.46:finish==='glaze'?.09:0});
  m.name=finish;materials.set(k,m);return m;
 };
 function mesh(p,geo,color,x=0,y=0,z=0,w=1,h=1,d=1){
  const m=mat(color),o=new T.Mesh(geo,m);o.position.set(x,y,z);o.scale.set(w,h,d);
  o.castShadow=o.receiveShadow=!m.isMeshBasicMaterial;p.add(o);return o;
 }
 function box(p,c,x,y,z,w,h,d,r=0){
  if(!r)return mesh(p,cube,c,x,y,z,w,h,d);
  const key=[w,h,d,r].join('/');
  if(!rounds.has(key))rounds.set(key,new T.RoundedBoxGeometry(w,h,d,1,r));
  return mesh(p,rounds.get(key),c,x,y,z);
 }
 const orb=(p,c,x,y,z,w,h=w,d=w)=>mesh(p,sphere,c,x,y,z,w,h,d);
 const cyl=(p,c,x,y,z,r,h)=>mesh(p,pole,c,x,y,z,r,h,r);
 const disk=(p,c,x,y,z,r,h=r)=>mesh(p,circle,c,x,y,z,r,h,1);
 const card=(p,c,x,y,z,w,h)=>mesh(p,plane,c,x,y,z,w,h,1);
 const flat=(p,c,x,y,z,w,d)=>{const o=card(p,c,x,y,z,w,d);o.rotation.x=-PI/2;return o;};
 function between(o,a,b,r){
  const p=a.isVector3?a:p1.fromArray(a),q=b.isVector3?b:p2.fromArray(b);
  dir.subVectors(q,p);o.position.copy(p).lerp(q,.5);o.scale.set(r,Math.max(.0001,dir.length()),r);
  if(dir.lengthSq()>1e-10)o.quaternion.setFromUnitVectors(yAxis,dir.normalize());
  return o;
 }
 const rail=(p,c,a,b,r)=>between(cyl(p,c,0,0,0,r,1),a,b,r);
 function tube(p,c,points,r,steps=20,sides=7){
  const path=new T.CatmullRomCurve3(points.map(a=>new T.Vector3(...a)));
  return mesh(p,new T.TubeGeometry(path,steps,r,sides,false),c);
 }
 function ring(p,c,x,y,z,r,size,steps=40){
  const key='ring'+[r,size,steps].join('/');
  if(!rounds.has(key))rounds.set(key,new T.TorusGeometry(r,size,8,steps));
  return mesh(p,rounds.get(key),c,x,y,z);
 }
 function lathe(p,c,x,y,z,rows,n=32){
  const key='lathe'+rows.join('/')+':'+n;
  if(!rounds.has(key))rounds.set(key,new T.LatheGeometry(rows.map(row=>new T.Vector2(...row)),n));
  return mesh(p,rounds.get(key),c,x,y,z);
 }
 function texture(key,w,h,paint){
  if(textures.has(key))return textures.get(key);
  if(!globalThis.document?.createElement)return null;
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx?.getImageData)return null;
  paint(ctx,w,h);
  const src=ctx.getImageData(0,0,w,h).data,data=new Uint8Array(src.length);
  for(let y=0;y<h;y++)data.set(src.subarray(y*w*4,(y+1)*w*4),(h-1-y)*w*4);
  const map=new T.DataTexture(data,w,h);
  map.name=key;map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4;map.needsUpdate=true;
  textures.set(key,map);return map;
 }
 function decal(key,w,h,paint,finish='unlit',color=0xffffff){return mat(color,finish,texture(key,w,h,paint));}
 // The debt notification is the only material whose content changes
 // between voyages. Drop both cache entries when its amount changes.
 function release(material){
  for(const [key,m] of materials)if(m===material)materials.delete(key);
  if(material.map){
   textures.delete(material.map.name);material.map.dispose();
  }
  material.dispose();
 }
 function fade(color,opacity,map=null,add=false){
  return new T.MeshBasicMaterial({color,map,transparent:true,opacity,depthWrite:false,toneMapped:false,fog:false,
    side:T.FrontSide,blending:add?T.AdditiveBlending:T.NormalBlending});
 }
 const haze=texture('penumbra',128,128,(c,w,h)=>{
  const g=c.createRadialGradient(64,64,0,64,64,64);
  for(const [t,a] of [[0,1],[.2,.85],[.45,.44],[.78,.08],[1,0]])g.addColorStop(t,'rgba(255,255,255,'+a+')');
  c.fillStyle=g;c.fillRect(0,0,w,h);
 });
 function soft(p,x,y,z,w,d,alpha=.72,color=0x121721){
  const key=alpha+'/'+color;
  if(!shades.has(key))shades.set(key,fade(color,alpha,haze));
  const o=flat(p,shades.get(key),x,y,z,w,d);o.renderOrder=1;return o;
 }
 function glow(p,x,y,z,d,color=0xffaa52,alpha=.55){
  const o=card(p,fade(color,alpha,haze,true),x,y,z,d,d);
  o.name='Dock • light bloom';o.renderOrder=3;return o;
 }
 function grain(key,base=0xffffff){
  return decal('grain'+key,512,128,(c,w,h)=>{
   const random=rng(399+key);
   c.fillStyle='#f4eadf';c.fillRect(0,0,w,h);
   for(let j=0;j<190;j++){
    const x=random()*w-120,y=random()*h,len=60+random()*510;
    c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+77,y+4*random(),x+len*.6,y-3*random(),x+len,y+2*random());
    c.strokeStyle=j%3?'rgba(78,37,24,'+(.03+.14*random())+')':'rgba(255,251,222,.54)';
    c.lineWidth=.4+random()*1.5;c.stroke();
   }
   for(let i=0;i<4;i++){c.strokeStyle='#5334162a';c.lineWidth=1;c.beginPath();c.ellipse(187,75,5+3*i,1.5+i,.01,0,PI*2);c.stroke();}
  },'paint',base);
 }
 // Merge only finished, immobile pieces. Articulated props keep independent
 // transforms and their own bounds in both rendering paths.
 function batch(g){
  const groups=new Map(),inv=new T.Matrix4();g.updateWorldMatrix(true,true);inv.copy(g.matrixWorld).invert();
  g.traverse(o=>{
   if(!o.isMesh||o.material.transparent)return;
   const key=[o.material.uuid,o.castShadow,o.receiveShadow].join('|');
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(o);
  });
  for(const list of groups.values()){
   if(list.length<2)continue;
   const geos=list.map(o=>{
    const geo=o.geometry.clone();
    // Preserve shared vertices for the CPU renderer and the WebGL post-transform cache.
    if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position.count},(_,j)=>j));
    return geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,o.matrixWorld));
   });
   const combined=T.BufferGeometryUtils.mergeGeometries(geos);
   if(!combined)continue;
   const m=mesh(g,combined,list[0].material);
   m.castShadow=list[0].castShadow;m.receiveShadow=list[0].receiveShadow;
   for(const o of list)o.removeFromParent();
   for(const geo of geos)geo.dispose();
  }
 }
 return {T,group,mat,mesh,box,orb,cyl,disk,card,flat,rail,tube,between,ring,lathe,texture,decal,release,fade,haze,soft,glow,grain,batch};
}
