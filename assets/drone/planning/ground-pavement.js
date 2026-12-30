// Planar difference for walkable paving. Uses exact road TOP triangles in XZ
// (including bevels and bend repairs), not a centerline distance/midpoint mask.
// A different-height flyover is not a cutter: keep only same-level overlaps.
import * as T from 'three';
const EPS=1e-7,CELL=12,LEVEL=.29;
const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
// Each polygon is immutable after clipping. Compute its six bounds in one
// pass rather than allocating six temporary mapped coordinate arrays.
function bounds(p){
 let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const {x,y,z} of p){minX=Math.min(minX,x);maxX=Math.max(maxX,x);minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
 return {minX,maxX,minZ,maxZ,minY,maxY};
}
const area=p=>Math.abs(p.reduce((n,a,i)=>{const b=p[(i+1)%p.length];return n+a.x*b.z-a.z*b.x},0))*.5;
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
const relevant=(a,b)=>a.minX<b.maxX-EPS&&a.maxX>b.minX+EPS&&a.minZ<b.maxZ-EPS&&a.maxZ>b.minZ+EPS&&a.minY<b.maxY+LEVEL&&a.maxY>b.minY-LEVEL;
function split(poly,a,b,sign){
 const inside=[],outside=[];if(poly.length<3)return {inside,outside};
 for(let i=0;i<poly.length;i++){
  const p=poly[i],q=poly[(i+1)%poly.length],dp=sign*cross(a,b,p),dq=sign*cross(a,b,q),pin=dp>=-EPS,qin=dq>=-EPS;
  (pin?inside:outside).push(p);
  if(pin!==qin){const t=dp/(dp-dq);const v=mix(p,q,Math.max(0,Math.min(1,t)));inside.push(v);outside.push(v)}
 }
 return {inside,outside};
}
function elevation(tri,x,z){
 const [a,b,c]=tri,den=cross(a,b,c),u=((x-a.x)*(c.z-a.z)-(z-a.z)*(c.x-a.x))/den,v=((b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x))/den;
 return a.y+u*(b.y-a.y)+v*(c.y-a.y);
}
function difference(poly,clip,source){
 // Avoid fragmenting polygons at shared edges, and preserve grade separation.
 // Compute the identical half-plane split sequence once; if there is a
 // genuine same-grade overlap, its outside fragments are already available.
 const sign=Math.sign(cross(...clip)),outside=[];let shared=poly;
 for(let i=0;i<3&&shared.length>=3;i++){
  const q=split(shared,clip[i],clip[(i+1)%3],sign);outside.push(q.outside);shared=q.inside;
 }
 if(shared.length<3||area(shared)<1e-6)return [poly];
 const x=shared.reduce((n,v)=>n+v.x,0)/shared.length,z=shared.reduce((n,v)=>n+v.z,0)/shared.length;
 if(Math.abs(elevation(source,x,z)-elevation(clip,x,z))>LEVEL)return [poly];
 const out=outside.filter(p=>p.length>=3&&area(p)>1e-6);
 return out;
}
function eachTop(g,fn){
 const p=g.attributes.position,ix=g.index,read=i=>{const j=ix?ix.getX(i):i;return{x:p.getX(j),y:p.getY(j),z:p.getZ(j)}};
 for(let i=0,n=ix?ix.count:p.count;i<n;i+=3){const tri=[read(i),read(i+1),read(i+2)];if(cross(...tri)<-EPS)fn(tri)}
}
export function createPavementClipIndex(){
 const grid=new Map();let next=0;
 const cells=b=>{const out=[];for(let x=Math.floor(b.minX/CELL);x<=Math.floor(b.maxX/CELL);x++)for(let z=Math.floor(b.minZ/CELL);z<=Math.floor(b.maxZ/CELL);z++)out.push(x+','+z);return out};
 return {
  add(g){if(!g)return;eachTop(g,tri=>{const b=bounds(tri),row={tri,b,id:next++};for(const k of cells(b)){const a=grid.get(k);if(a)a.push(row);else grid.set(k,[row])}})},
  query(b){const out=[],seen=new Set();for(const k of cells(b))for(const r of grid.get(k)||[]){if(seen.has(r.id))continue;seen.add(r.id);if(relevant(b,r.b))out.push(r)}return out}
 };
}
// Return a single batched, upward-facing mesh; extrude only exposed edges
// to the original shallow slab depth. No visible facade across a roadway.
export function clipGroundPaving(g,indexes,depth=.12){
 if(!g)return null;
 const pos=[],uv=[],edges=new Map();let clipped=0,top=0;
 const vert=p=>{pos.push(p.x,p.y,p.z);uv.push(p.x/4,p.z/4)};
 const tri=(a,b,c)=>{vert(a);vert(b);vert(c)};
 const key=p=>[p.x,p.y,p.z].map(v=>Math.round(v*1e4)).join(',');
 const edge=(a,b)=>{const ka=key(a),kb=key(b);if(ka===kb)return;const k=ka<kb?ka+'|'+kb:kb+'|'+ka,prior=edges.get(k);if(prior)prior.count++;else edges.set(k,{a,b,count:1})};
 eachTop(g,source=>{
  const b=bounds(source),cached=new Map([[source,b]]);let polys=[source];
  for(const index of indexes){for(const row of index.query(b)){if(!polys.length)break;const next=[];for(const p of polys){let pb=cached.get(p);if(!pb){pb=bounds(p);cached.set(p,pb)}if(!relevant(pb,row.b)){next.push(p);continue}const parts=difference(p,row.tri,source);if(parts.length!==1||parts[0]!==p)clipped++;next.push(...parts);}polys=next;}if(!polys.length)break;}
  for(let poly of polys){if(area(poly)<1e-6)continue;for(let i=1;i<poly.length-1;i++){
   const a=poly[0],b=poly[i],c=poly[i+1],s=cross(a,b,c);if(Math.abs(s)<EPS)continue;
   if(s<0)tri(a,b,c);else tri(a,c,b);top++;
  }for(let i=0;i<poly.length;i++)edge(poly[i],poly[(i+1)%poly.length]);}
 });
 const repairs=g.userData.foldRepairs||0;g.dispose();if(!top)return null;
 if(depth>0)for(const {a,b,count} of edges.values()){if(count!==1)continue;const A={...a,y:a.y-depth},B={...b,y:b.y-depth};tri(a,A,b);tri(b,A,B);}
 const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('uv',new T.Float32BufferAttribute(uv,2));out.computeVertexNormals();out.computeBoundingSphere();out.computeBoundingBox();out.userData={topTriangles:top,foldRepairs:repairs,clipped};return out;
}
