import {demolition,destroyed,destructionBounds} from './demolition.mjs';

// Split geometry only once, at renderer construction. Every fragment keeps
// its authored texture, colour and normal. Broken pieces are skipped by range;
// neither WebGL nor the fallback rebuilds or uploads architectural geometry.
const EPS=1e-6,STRIDE=11,TRI=33;
function cut(poly,axis,k,sg){
 const yes=[],no=[];
 let a=poly.at(-1),da=sg*(a[axis]-k);
 for(const b of poly){
  const db=sg*(b[axis]-k),sideA=da>=-EPS,sideB=db>=-EPS;
  if(sideA!==sideB){
   const t=Math.max(0,Math.min(1,da/(da-db)));
   const v=a.map((x,i)=>x+(b[i]-x)*t);
   yes.push(v);no.push(v);
  }
  (sideB?yes:no).push(b);a=b;da=db;
 }
 return [yes,no];
}
function extract(poly,o){
 const outside=[];
 for(let ax=0;ax<3;ax++)for(const s of [1,-1]){
  if(poly.length<3)return [[],outside];
  const [inside,spill]=cut(poly,ax,(s===1?o.lo:o.hi)[ax],s);
  if(spill.length>=3)outside.push(spill);
  poly=inside;
 }
 return [poly,outside];
}
function indexed(vertices,make){
 const data=vertices.data,len=vertices.length,architecture=demolition.filter(o=>!o.live).map(destructionBounds);
 // Large unbreakable exterior pieces remain byte-for-byte, including
 // winding order and texture IDs. IDs start at one; zero means permanent.
 const base=make(Math.ceil(len/TRI*1.12)),parts=[];
 const get=id=>parts[id]??=(make(30));
 function polygon(out,p){
  for(let j=1;j+1<p.length;j++)for(const v of [p[0],p[j],p[j+1]])out.push(...v);
 }
 for(let i=0;i<len;i+=TRI){
  const minX=Math.min(data[i],data[i+11],data[i+22]),maxX=Math.max(data[i],data[i+11],data[i+22]),
   minY=Math.min(data[i+1],data[i+12],data[i+23]),maxY=Math.max(data[i+1],data[i+12],data[i+23]),
   minZ=Math.min(data[i+2],data[i+13],data[i+24]),maxZ=Math.max(data[i+2],data[i+13],data[i+24]);
  let remainder=null,whole=false;
  for(const o of architecture){
   const a=o.lo,b=o.hi;
   if(maxX<a[0]-EPS||minX>b[0]+EPS||maxY<a[1]-EPS||minY>b[1]+EPS||maxZ<a[2]-EPS||minZ>b[2]+EPS)continue;
   if(!remainder){
    if(minX>=a[0]-EPS&&maxX<=b[0]+EPS&&minY>=a[1]-EPS&&maxY<=b[1]+EPS&&minZ>=a[2]-EPS&&maxZ<=b[2]+EPS){
     get(o.id).append(data.subarray(i,i+TRI));whole=true;break;
    }
    remainder=[[0,STRIDE,STRIDE*2].map(j=>Array.from(data.subarray(i+j,i+j+STRIDE)))];
   }
   const rest=[];
   for(const poly of remainder){
    const [inside,out]=extract(poly,o);
    if(inside.length>=3)polygon(get(o.id),inside);
    for(const part of out)rest.push(part);
   }
   remainder=rest;
   if(!remainder.length)break;
  }
  if(!whole){
   if(remainder){for(const p of remainder)polygon(base,p);}
   else base.append(data.subarray(i,i+TRI));
  }
 }
 const tags=new Uint8Array((base.length+parts.reduce((n,b)=>n+b.length,0))/TRI),ranges=[];
 for(let i=1;i<parts.length;i++){
  const p=parts[i];if(!p?.length)continue;
  const start=base.length/TRI;
  base.append(p.view());tags.fill(i,start,base.length/TRI);
  ranges.push({o:demolition[i-1],start:start*3,end:base.length/STRIDE});
 }
 return {vertices:base,tags,ranges};
}
export function partitionArchitecture(mesh,make){
 const opaque=indexed(mesh.a,make),glass=indexed(mesh.t,make);
 return {a:opaque.vertices,t:glass.vertices,opaque,glass};
}
export function drawRanges(s,ranges,count,draw){
 if(!s.demolitionRevision){draw(0,count);return;}
 let from=0;
 for(const {o,start,end} of ranges){
  if(!destroyed(s,o))continue;
  if(start>from)draw(from,start-from);
  from=end;
 }
 if(from<count)draw(from,count-from);
}
