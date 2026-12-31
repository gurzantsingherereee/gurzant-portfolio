// Clip the actual indexed terrain against the source spring and descending
// tributary. Separate flat spring from the authentic inclined water surface.
// The main river owns the equal-level confluence from x410 onward.
import * as T from 'three';
import {TRIBUTARY_BOUNDS,TRIBUTARY_CLIP_PAD,TRIBUTARY_JOIN_X,tributaryLevel,tributaryGeometrySections,tributaryScope} from './north-tributary-geography.js';
const SIZE=12,EPS=1e-7,key=(x,z)=>x+':'+z;
const sections=tributaryGeometrySections();
function clipped(poly,signed){
 const result=[];
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[j],b=poly[i],da=signed(a),db=signed(b),ia=da>=0,ib=db>=0;
  if(ia!==ib){const t=da/(da-db);result.push(a.map((v,k)=>v+(b[k]-v)*t));}
  if(ib)result.push(b);
 }
 return result;
}
const side=(a,b,x,z)=>(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);
function edgeDistance2(a,b,x,z){const dx=b[0]-a[0],dz=b[2]-a[2],d2=dx*dx+dz*dz,t=d2?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/d2)):0;return(x-a[0]-t*dx)**2+(z-a[2]-t*dz)**2;}
function touches(t,x,z,radius){
 const [a,b,c]=t,ab=side(a,b,x,z),bc=side(b,c,x,z),ca=side(c,a,x,z);
 if((ab>=-EPS&&bc>=-EPS&&ca>=-EPS)||(ab<=EPS&&bc<=EPS&&ca<=EPS))return true;
 return radius>0&&Math.min(edgeDistance2(a,b,x,z),edgeDistance2(b,c,x,z),edgeDistance2(c,a,x,z))<=(radius+EPS)**2;
}
function stripPlanes(a,b){const f=v=>(v[0]-a[0])/(b[0]-a[0]),z=v=>a[1]+(b[1]-a[1])*f(v),w=v=>TRIBUTARY_CLIP_PAD+a[2]+(b[2]-a[2])*f(v);return [v=>v[0]-a[0],v=>b[0]-v[0],v=>v[2]-z(v)+w(v),v=>z(v)+w(v)-v[2]];}
function candidate(poly,a,b){return Math.max(...poly.map(v=>v[0]))>=a[0]&&Math.min(...poly.map(v=>v[0]))<=b[0]&&Math.max(...poly.map(v=>v[2]))>=Math.min(a[1]-a[2],b[1]-b[2])-TRIBUTARY_CLIP_PAD&&Math.min(...poly.map(v=>v[2]))<=Math.max(a[1]+a[2],b[1]+b[2])+TRIBUTARY_CLIP_PAD;}
// Subtract precisely the tributary-renderer ownership strips from a lower
// north-river polygon. Far polygons pass through byte-identically.
export function excludeUpperTributary(poly){
 if(poly.length<3)return [];
 let pieces=[poly];
 for(let j=1;j<sections.length;j++){
  const a=sections[j-1],b=sections[j],fs=stripPlanes(a,b),next=[];
  for(const p of pieces){
   if(!candidate(p,a,b)){next.push(p);continue;}
   // Convex polygon minus convex strip, partition into nonoverlapping pieces.
   let remaining=p;for(const f of fs){const outside=clipped(remaining,v=>-f(v));if(outside.length>=3)next.push(outside);remaining=clipped(remaining,f);if(remaining.length<3)break;}
  }
  pieces=next;
 }
 return pieces;
}
export function createTributaryRenderedWater(ground){
 const a=ground.geometry.attributes.position.array,ii=ground.geometry.index.array,parts=[[],[]],buckets=new Map();
 function emit(p,q,r,bin){
  const t=[p,q,r].map(v=>[Math.fround(v[0]),Math.fround(tributaryLevel(v[0])-.012),Math.fround(v[2])]),orient=side(t[0],t[1],t[2][0],t[2][2]);
  if(Math.abs(orient)<1e-9)return;if(orient>0)[t[1],t[2]]=[t[2],t[1]];
  parts[bin].push(...t.flat());
  const xx=t.map(v=>v[0]),zz=t.map(v=>v[2]);
  for(let i=Math.floor(Math.min(...xx)/SIZE);i<=Math.floor(Math.max(...xx)/SIZE);i++)for(let j=Math.floor(Math.min(...zz)/SIZE);j<=Math.floor(Math.max(...zz)/SIZE);j++){const k=key(i,j),arr=buckets.get(k)||[];arr.push(t);buckets.set(k,arr);}
 }
 for(let i=0;i<ii.length;i+=3){
  const p=ii[i]*3,q=ii[i+1]*3,r=ii[i+2]*3;
  if(Math.min(a[p],a[q],a[r])>TRIBUTARY_JOIN_X||Math.max(a[p],a[q],a[r])<TRIBUTARY_BOUNDS.minX||Math.min(a[p+2],a[q+2],a[r+2])>TRIBUTARY_BOUNDS.maxZ||Math.max(a[p+2],a[q+2],a[r+2])<TRIBUTARY_BOUNDS.minZ)continue;
  const original=[p,q,r].map(k=>[a[k],a[k+1],a[k+2]]);
  for(let j=1;j<sections.length;j++){const s=sections[j-1],t=sections[j];if(!candidate(original,s,t))continue;
   let poly=original;for(const f of [...stripPlanes(s,t),v=>tributaryLevel(v[0])-.012-v[1]]){poly=clipped(poly,f);if(poly.length<3)break;}
   for(let k=1;k+1<poly.length;k++)emit(poly[0],poly[k],poly[k+1],s[3]===t[3]&&s[3]===25.5?0:1);
  }
 }
 function makeGeometry(pos){const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]*.12,pos[i+2]*.12);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;}
 function wetAt(x,z,radius=0){if(!tributaryScope(x,z,radius)||x>TRIBUTARY_JOIN_X+radius)return false;for(let u=Math.floor((x-radius)/SIZE);u<=Math.floor((x+radius)/SIZE);u++)for(let v=Math.floor((z-radius)/SIZE);v<=Math.floor((z+radius)/SIZE);v++)for(const t of buckets.get(key(u,v))||[])if(touches(t,x,z,radius))return true;return false;}
 return {surfaces:parts.map(makeGeometry),wetAt,triangles:parts.reduce((n,p)=>n+p.length/9,0)};
}
