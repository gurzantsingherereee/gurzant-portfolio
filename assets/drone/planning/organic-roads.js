import {clipBaySidewalkSpans} from '../organic-bus-bays.js';
// Actual shared-route renderer for AIR's organic graph. Reads the same x/y/z, arc length and
// width samples as traffic, city plots and terrain. No duplicated visual-only roads.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createStaticTriangleStream} from '../static-triangle-stream.js';
import {aabb} from '../collision.js';
import {METRO_LOOP} from '../metro-network.js';
import {createPavementClipIndex,clipGroundPaving} from './ground-pavement.js';
export const ROAD_DECK_DEPTH=.58;
const EPS=1e-6,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function organicRoadWidth(r,d){
 const c=r.path.cumulative,w=r.widthSamples;if(!w?.length)return r.width;
 const i=segmentAt(c,clamp(d,0,r.path.length)),u=(d-c[i-1])/Math.max(EPS,c[i]-c[i-1]);return w[i-1]+(w[i]-w[i-1])*clamp(u,0,1);
}
function segmentAt(c,d){let a=1,b=c.length-1;while(a<b){const m=(a+b)>>1;if(c[m]<d)a=m+1;else b=m}return a}
export function organicSample(r,d){
 const p=r.path,dist=clamp(d,0,p.length),i=segmentAt(p.cumulative,dist),a=p.points[i-1],b=p.points[i],f=(dist-p.cumulative[i-1])/Math.max(EPS,p.cumulative[i]-p.cumulative[i-1]),x=b.x-a.x,z=b.z-a.z,n=Math.hypot(x,z)||1;
 return{x:a.x+x*f,y:a.y+(b.y-a.y)*f,z:a.z+z*f,dx:x/n,dz:z/n,d:dist,width:organicRoadWidth(r,dist)};
}
function sourceTangent(r,d){
 const p=r.path,c=p.cumulative,i=segmentAt(c,clamp(d,0,p.length));
 const unit=(a,b)=>{const x=b.x-a.x,z=b.z-a.z,n=Math.hypot(x,z)||1;return{x:x/n,z:z/n}};
 // A sliced paint/kerb/asphalt piece must use the SAME tangent as the full source at its join.
 const at=Math.abs(d-c[i])<.001?i:Math.abs(d-c[i-1])<.001?i-1:-1;
 if(at>0&&at<p.points.length-1){const u=unit(p.points[at-1],p.points[at]),v=unit(p.points[at],p.points[at+1]),n=Math.hypot(u.x+v.x,u.z+v.z)||1;return{dx:(u.x+v.x)/n,dz:(u.z+v.z)/n}}
 const u=unit(p.points[i-1],p.points[i]);return{dx:u.x,dz:u.z};
}
function crossSections(r,from,to){
 const p=r.path,a=clamp(from,0,p.length),b=clamp(to,0,p.length);if(b-a<.01)return [];
 const sections=[organicSample(r,a)];for(let i=1;i<p.points.length-1;i++)if(p.cumulative[i]>a+.001&&p.cumulative[i]<b-.001)sections.push({...p.points[i],d:p.cumulative[i],width:organicRoadWidth(r,p.cumulative[i])});
 sections.push(organicSample(r,b));
 for(const q of sections)Object.assign(q,sourceTangent(r,q.d));return sections;
}
export function organicRoadRibbon(r,from=0,to=r.path.length,{width=s=>s.width,offset=()=>0,raise=0,depth=.055,palmUV=false,wallVisible=null,capVisible=null,derive=true}={}){
 const sections=crossSections(r,from,to);if(sections.length<2)return null;
 const pos=[],uv=[],idx=[],left=[],right=[],n=sections.length,repairs=[];
 const vert=(p,u,v)=>{const i=pos.length/3;pos.push(p.x,p.y,p.z);uv.push(palmUV?u:p.x/4,palmUV?v:p.z/4);return i};
 const signedY=(a,b,c)=>{const ax=pos[a*3],az=pos[a*3+2],ux=pos[b*3]-ax,uz=pos[b*3+2]-az,vx=pos[c*3]-ax,vz=pos[c*3+2]-az;return uz*vx-ux*vz};
 const faceUp=(a,b,c,signed=signedY(a,b,c))=>{if(signed<0)idx.push(a,c,b);else idx.push(a,b,c)};
 for(const p of sections){const w=typeof width==='function'?width(p):width,o=typeof offset==='function'?offset(p):offset,l={x:p.x+p.dz*(o-w/2),y:p.y+raise,z:p.z-p.dx*(o-w/2)},q={x:p.x+p.dz*(o+w/2),y:p.y+raise,z:p.z-p.dx*(o+w/2)};left.push(l);right.push(q);vert(l,0,p.d/r.path.length);vert(q,1,p.d/r.path.length)}
 for(let i=0;i<n-1;i++){
  const j=i*2,a0=signedY(j,j+2,j+1),a1=signedY(j+1,j+2,j+3),b0=signedY(j,j+2,j+3),b1=signedY(j,j+3,j+1),qa=Math.min(a0,a1),qb=Math.min(b0,b1),useA=qa>=.000001||!(qb>qa);
  // Concave quads use the valid alternate diagonal. An inside-radius cusp must never expose an
  // inverted/culled top triangle; we keep the exact width and add a local swept-surface patch.
  if(Math.max(qa,qb)<-.000001)repairs.push(i);
  if(useA){faceUp(j,j+2,j+1,a0);faceUp(j+1,j+2,j+3,a1)}else{faceUp(j,j+2,j+3,b0);faceUp(j,j+3,j+1,b1)}
 }
 const topIndexCount=idx.length;
 // Three exceptionally tight city bends make the inner offset fold. A small round sweep around the actual
 // vertex restores the paved interior without moving its centreline or inventing a wider road.
 for(const i of repairs){
  const s=sections[Math.min(i+1,n-1)],w=typeof width==='function'?width(s):width,o=typeof offset==='function'?offset(s):offset,radius=w/2,x=s.x+s.dz*o,z=s.z-s.dx*o;
  const center=vert({x,y:s.y+raise+.0008,z},.5,s.d/r.path.length),ring=[];
  // A folded-inside sweep is a local pavement gap repair, not an extrapolated plane.
  // Project its rim onto the nearest actual source span and clamp to its measured grade;
  // extrapolation across a full-width bend creates a raised disk through traffic.
  const nearestGrade=(x,z)=>{let best=Infinity,y=s.y;for(let j=1;j<n;j++){const a=sections[j-1],b=sections[j];if(Math.min(Math.abs(a.d-s.d),Math.abs(b.d-s.d))>radius*2+4)continue;
   const dx=b.x-a.x,dz=b.z-a.z,f=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1),d=(x-a.x-dx*f)**2+(z-a.z-dz*f)**2;
   if(d<best){best=d;y=a.y+(b.y-a.y)*f}
  }return y};
  for(let k=0;k<20;k++){const t=Math.PI*2*k/20,dx=Math.cos(t)*radius,dz=Math.sin(t)*radius,X=x+dx,Z=z+dz;ring.push(vert({x:X,y:nearestGrade(X,Z)+raise+.0008,z:Z},.5,s.d/r.path.length))}
  for(let k=0;k<20;k++)faceUp(center,ring[k],ring[(k+1)%20]);
 }
 if(depth>0){
  // Sealed slab: separate vertical faces and an actual underside, never invisible from a vehicle below a bridge.
  for(const [edge,rev] of [[left,false],[right,true]]){for(let i=0;i<n-1;i++){
    const a=edge[i],b=edge[i+1],parts=wallVisible?Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.35)):1;
    const at=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
    for(let k=0;k<parts;k++){if(wallVisible&&!wallVisible(at((k+.5)/parts),sections[i].d+(sections[i+1].d-sections[i].d)*(k+.5)/parts))continue;
     const p=at(k/parts),q=at((k+1)/parts),j=pos.length/3;
     vert(p,0,0);vert({...p,y:p.y-depth},0,0);vert(q,0,0);vert({...q,y:q.y-depth},0,0);
     if(rev)idx.push(j,j+2,j+1,j+1,j+2,j+3);else idx.push(j,j+1,j+2,j+1,j+3,j+2);
    }
   }}
  const bottom=pos.length/3;for(let i=0;i<n;i++){vert({...left[i],y:left[i].y-depth},0,sections[i].d/r.path.length);vert({...right[i],y:right[i].y-depth},1,sections[i].d/r.path.length)}for(let i=0;i<topIndexCount;i+=3)idx.push(bottom+idx[i],bottom+idx[i+2],bottom+idx[i+1]);
  for(const i of [0,n-1]){if(capVisible&&!capVisible(sections[i]))continue;const l=left[i],r=right[i],q=sections[i],v=pos.length/3;vert(l,0,0);vert(r,1,0);vert({...l,y:l.y-depth},0,1);vert({...r,y:r.y-depth},1,1);if(i===0)idx.push(v,v+1,v+2,v+1,v+3,v+2);else idx.push(v,v+2,v+1,v+1,v+2,v+3)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);if(derive){g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox()}g.userData={topTriangles:2*(n-1),foldRepairs:repairs.length,closedSlab:depth>0};return g;
}
// Expand indexed road attributes directly into the final material batch.
// This is exactly toNonIndexed() followed by mergeGeometries(), without a
// second full set of expanded transient buffers. Preserve source order,
// normalization and primitive index order. Fallback handles future custom
// attribute layouts that do not fit the current road vertex format.
function mergeRoadBatch(gs){
 const first=gs[0],keys=Object.keys(first.attributes);
 const standard=gs.every(g=>!Object.keys(g.morphAttributes).length&&Object.keys(g.attributes).length===keys.length&&keys.every(k=>{
  const a=g.attributes[k],b=first.attributes[k];return a&&!a.isInterleavedBufferAttribute&&a.itemSize===b.itemSize&&a.normalized===b.normalized&&a.array.constructor===b.array.constructor&&a.gpuType===b.gpuType&&a.count===g.attributes.position.count;
 }));
 if(!standard){
  const flat=gs.map(g=>g.index?g.toNonIndexed():g),merged=mergeGeometries(flat,false);
  for(let i=0;i<flat.length;i++)if(flat[i]!==gs[i])flat[i].dispose();
  return merged;
 }
 const g=new T.BufferGeometry(),count=gs.reduce((n,q)=>n+(q.index?.count??q.attributes.position.count),0);
 for(const key of keys){
  const a=first.attributes[key],size=a.itemSize,out=new a.array.constructor(count*size);let offset=0;
  for(const q of gs){
   const src=q.attributes[key].array,ix=q.index?.array;
   if(!ix){out.set(src,offset);offset+=src.length;continue}
   for(let i=0;i<ix.length;i++){const at=ix[i]*size;for(let j=0;j<size;j++)out[offset++]=src[at+j]}
  }
  const attr=new T.BufferAttribute(out,size,a.normalized);attr.gpuType=a.gpuType;g.setAttribute(key,attr);
 }
 return g;
}
const cellSize=24;
function indexRoads(roads){
 const grid=new Map(),put=(x,z,row)=>{const key=x+','+z;if(!grid.has(key))grid.set(key,[]);grid.get(key).push(row)};
 for(const r of roads)for(let i=1;i<r.path.points.length;i++){const a=r.path.points[i-1],b=r.path.points[i],dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz||1,row={r,a,b,dx,dz,n,x:dx/Math.sqrt(n),z:dz/Math.sqrt(n),d0:r.path.cumulative[i-1],d1:r.path.cumulative[i]};
  const pad=Math.max(r.width/2,7.2)+4;for(let x=Math.floor((Math.min(a.x,b.x)-pad)/cellSize);x<=Math.floor((Math.max(a.x,b.x)+pad)/cellSize);x++)for(let z=Math.floor((Math.min(a.z,b.z)-pad)/cellSize);z<=Math.floor((Math.max(a.z,b.z)+pad)/cellSize);z++)put(x,z,row)
 }
 return (x,z)=>grid.get(Math.floor(x/cellSize)+','+Math.floor(z/cellSize))||[];
}
function hit(row,x,z){const u=clamp(((x-row.a.x)*row.dx+(z-row.a.z)*row.dz)/row.n,0,1),xx=row.a.x+row.dx*u,zz=row.a.z+row.dz*u,d=row.d0+(row.d1-row.d0)*u;return{distance:Math.hypot(x-xx,z-zz),y:row.a.y+(row.b.y-row.a.y)*u,width:organicRoadWidth(row.r,d),d}}
const sideWidth=r=>r.rural?0:r.id==='existing-palm-avenue'?2.05:r.id.startsWith('existing-downtown-main-')?0:r.id.includes('west-tie')?.2:r.kind==='arterial'?1.85:r.kind==='collector'?1.5:r.kind==='local'?1.12:0;
function pathHeight(r,d){return organicSample(r,d).y}
function gradeDeck(r){return !r.rural&&(r.kind==='expressway'||r.grade||r.id.includes('river-bridge')||r.path.points.some(p=>p.y>.85))}
function junctionsFor(graph,near){
 const list=[],add=(x,z,y,ids,source)=>{let j=list.find(p=>Math.hypot(p.x-x,p.z-z)<.55&&Math.abs(p.y-y)<.2);if(!j){j={x,z,y,roads:new Set(),source};list.push(j)}for(const id of ids)j.roads.add(id)};
 for(const q of graph.audit?.crossings||graph.crossings||[]){if(q.kind!=='join'&&q.kind!=='at-grade')continue;if(Math.abs(q.y1-q.y2)>.19)continue;add(q.x,q.z,(q.y1+q.y2)/2,[q.a,q.b],q.kind)}
 // Collinear cap-to-cap joins can be absent from a line-intersection detector. Join only actual source endpoints.
 for(const r of graph.roads)for(const p of [r.path.points[0],r.path.points.at(-1)])for(const row of near(p.x,p.z)){if(row.r.id===r.id)continue;const q=hit(row,p.x,p.z);if(q.distance<.13&&Math.abs(q.y-p.y)<.19)add(p.x,p.z,(p.y+q.y)/2,[r.id,row.r.id],'endpoint')}
 return list
}
function hullXZ(raw){
 const points=raw.slice().sort((a,b)=>a.x-b.x||a.z-b.z).filter((p,i,arr)=>i===0||Math.hypot(p.x-arr[i-1].x,p.z-arr[i-1].z)>.002);
 if(points.length<3)return points;const cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x),lo=[],hi=[];
 for(const p of points){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),p)<=.000001)lo.pop();lo.push(p)}
 for(const p of points.slice().reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),p)<=.000001)hi.pop();hi.push(p)}
 lo.pop();hi.pop();return [...lo,...hi];
}
function junctionGeometry(j,members,near,deck,{extra=()=>0,raise=.021,derive=true}={}){
 const raw=[];
 for(const r of members){let best=null;for(const row of near(j.x,j.z)){if(row.r!==r)continue;const h=hit(row,j.x,j.z);if(!best||h.distance<best.distance)best=h}
  if(!best)continue;
  // Build a real bevel from incident edge vertices instead of a minimum-radius sticker.
  for(const d of [Math.max(0,best.d-.38),best.d,Math.min(r.path.length,best.d+.38)]){
   const p=organicSample(r,d),t=sourceTangent(r,d),w=p.width/2+extra(r);for(const side of [-1,1])raw.push({x:p.x+t.dz*side*w,y:p.y+raise,z:p.z-t.dx*side*w})
  }
 }
 const h=hullXZ(raw);if(h.length<3)return null;const center={x:h.reduce((a,p)=>a+p.x,0)/h.length,z:h.reduce((a,p)=>a+p.z,0)/h.length,y:h.reduce((a,p)=>a+p.y,0)/h.length},pos=[],uv=[],indices=[];
 const v=p=>{let i=pos.length/3;pos.push(p.x,p.y,p.z);uv.push(p.x/4,p.z/4);return i};v(center);for(const p of h)v(p);
 for(let i=0;i<h.length;i++)indices.push(0,1+(i+1)%h.length,1+i);
 const depth=deck?ROAD_DECK_DEPTH:.035,bottom=v({...center,y:center.y-depth});for(const p of h)v({...p,y:p.y-depth});for(let i=0;i<h.length;i++)indices.push(bottom,bottom+1+i,bottom+1+(i+1)%h.length);
 for(let i=0;i<h.length;i++){const a=h[i],b=h[(i+1)%h.length],parts=deck?Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.35)):1;
  const at=t=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});
  for(let k=0;k<parts;k++){const p=at(k/parts),q=at((k+1)/parts),mid=at((k+.5)/parts);
   if(deck&&near(mid.x,mid.z).some(row=>members.includes(row.r)&&(()=>{const h=hit(row,mid.x,mid.z);return Math.abs(h.y-mid.y)<.115&&h.distance<h.width/2-.025})()))continue;
   const i=v(p);v(q);v({...p,y:p.y-depth});v({...q,y:q.y-depth});indices.push(i,i+1,i+2,i+1,i+3,i+2);
  }}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);if(derive){g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox()}g.userData.radius=Math.max(...h.map(p=>Math.hypot(p.x-j.x,p.z-j.z)));return g;
}
function subtractSpans(spans,cuts){
 let out=spans;for(const [a,b] of cuts){const next=[];for(const [x,y] of out){if(b<=x||a>=y)next.push([x,y]);else{if(a>x+.04)next.push([x,a]);if(b<y-.04)next.push([b,y])}}out=next}return out;
}
function surfaceHeight(terrain,x,z){const h=terrain?.heightAt?.(x,z);if(Number.isFinite(h))return h;return waterAt(terrain,x,z)?-2.85:-.10}
function waterAt(terrain,x,z){const q=terrain?.waterAt?.(x,z);if(terrain?.waterAt)return !!q;return terrain?.isWaterAt?.(x,z)??terrain?.isWater?.(x,z)??(x>132.5&&x<161.5&&z>-134&&z<-46||((x+140)/20)**2+((z+69)/14)**2<1)}
// Junction polygons are clipped only after all road bounds have been
// registered. A one-time X/Z point index eliminates full-city scans without
// changing the original strict 3D inclusion test or .02m vertical margin.
export function createJunctionBlockerQuery(boxes,cell=16){
 const cells=new Map(),large=[];
 for(const b of boxes){
  if(![b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite)){large.push(b);continue;}
  const x0=Math.floor(b.minX/cell),x1=Math.floor(b.maxX/cell),z0=Math.floor(b.minZ/cell),z1=Math.floor(b.maxZ/cell);
  if((x1-x0+1)*(z1-z0+1)>256){large.push(b);continue;}
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const k=x+','+z;let bucket=cells.get(k);if(!bucket){bucket=[];cells.set(k,bucket)}bucket.push(b)}
 }
 const inside=(q,o)=>q.x>o.minX&&q.x<o.maxX&&q.z>o.minZ&&q.z<o.maxZ&&q.y>o.minY-.02&&q.y<o.maxY+.02;
 return q=>{const bucket=cells.get(Math.floor(q.x/cell)+','+Math.floor(q.z/cell));if(bucket)for(const o of bucket)if(inside(q,o))return true;for(const o of large)if(inside(q,o))return true;return false};
}
// Keep signatures explicit; graph JSON and terrain/metro modules remain the sole authoritative route data.
export function createOrganicRoads(root,graph,materials,colliders=[],{lite=false,railPaths=null,terrain=null,busBays=[]}={}){
 const group=new T.Group(),renderStreams=[];group.name='AIR organic shared roads';root.add(group);
 const roads=graph.roads,byId=new Map(roads.map(r=>[r.id,r])),near=indexRoads(roads),junctions=junctionsFor(graph,near),batches=new Map(),stats={routes:roads.length,rendered:0,authoredSkipped:[],junctions:0,junctionPoints:[],deckBounds:0,piers:0,guardrails:0,supportPoints:[],pedestrianLinks:0,roadSegments:[],crosswalks:[],directionArrows:[],foldRepairs:0,medians:[],medianJoins:[],pavementClips:0,curbRamps:0,walkLinkClips:0,junctionWalkJoins:[],junctionCurbJoins:[]},created=[];
 const asphalt=materials.asphalt,concrete=materials.concrete||materials.paving,stone=materials.stone||concrete,white=materials.white,steel=materials.steel,yellow=materials.yellow||white,walkMat=materials.paver||concrete,median=materials.median||concrete,palm=materials.avenueRoad?.material||materials.avenueRoad||asphalt;
 const allMats=[asphalt,concrete,stone,white,steel];if(allMats.some(m=>!m))throw new Error('Missing organic road materials');
 const add=(g,m)=>{if(!g)return;stats.foldRepairs+=g.userData.foldRepairs||0;const k=m.uuid;let v=batches.get(k);if(!v){v={m,gs:[]};batches.set(k,v)}v.gs.push(g)};
 const box=(x,y,z,w,h,d,m,yaw=0)=>{const g=new T.BoxGeometry(w,h,d);g.rotateY(yaw);g.translate(x,y,z);add(g,m)};
 const circle=(x,y,z,r,m,depth=.032)=>{const g=new T.CylinderGeometry(r,r,depth,lite?20:32);g.translate(x,y-depth/2,z);const q=g.attributes.position,uv=new Float32Array(q.count*2);for(let i=0;i<q.count;i++){uv[i*2]=q.getX(i)/4;uv[i*2+1]=q.getZ(i)/4}g.setAttribute('uv',new T.BufferAttribute(uv,2));add(g,m)};
 const joinedByRoad=new Map();for(const j of junctions)for(const id of j.roads){if(!joinedByRoad.has(id))joinedByRoad.set(id,[]);joinedByRoad.get(id).push(j)}
 // When two incident paved strips merge, their continuous top is the road surface. Interior
 // fascia and end caps are not visible structural edges and must not continue across the merge.
 function sameJoin(r,o,x,z,y){return (joinedByRoad.get(r.id)||[]).some(j=>j.roads.has(o.id)&&Math.hypot(j.x-x,j.z-z)<46&&Math.abs(j.y-y)<1.25)}
 function insideConnectedPavement(r,p){for(const row of near(p.x,p.z)){if(row.r===r||!sameJoin(r,row.r,p.x,p.z,p.y))continue;const q=hit(row,p.x,p.z);if(Math.abs(q.y-p.y)<.115&&q.distance<q.width/2-.025)return true}return false}
 function joinedCap(r,p){return (joinedByRoad.get(r.id)||[]).some(j=>j.roads.size>1&&Math.hypot(j.x-p.x,j.z-p.z)<.25&&Math.abs(j.y-p.y)<.12)}
 const rails=railPaths?.map?.(r=>r.path||r)||[METRO_LOOP];
 function railNear(x,z,w){for(const p of rails){for(let i=1;i<p.points.length;i++){const a=p.points[i-1],b=p.points[i],dx=b.x-a.x,dz=b.z-a.z,f=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1),0,1);if(Math.hypot(x-a.x-dx*f,z-a.z-dz*f)<w)return true}}return false}
 function decorationOK(r,d,offset,width,paint=false){
  const q=organicSample(r,d),x=q.x+q.dz*offset,z=q.z-q.dx*offset;
  for(const row of near(x,z)){if(row.r.id===r.id)continue;const h=hit(row,x,z);if(Math.abs(h.y-q.y)>.22&&!(sameJoin(r,row.r,x,z,q.y)&&Math.abs(h.y-q.y)<.80))continue;
   if(paint&&Math.abs(q.dx*row.x+q.dz*row.z)>.955){if(roads.indexOf(r)<roads.indexOf(row.r))continue}
   if(h.distance<h.width/2+width/2+(paint?.65:.16))return false;
  }
  return true
 }
 function spans(r,a,b,offset,width,paint=false){
  const parts=[];if(b-a<.12)return parts;const n=Math.max(1,Math.ceil((b-a)/(lite?1.25:.78)));let start=null;
  for(let i=0;i<n;i++){const x=a+(b-a)*i/n,y=a+(b-a)*(i+1)/n,d=(x+y)/2,q=organicSample(r,d),o=typeof offset==='function'?offset(q):offset,w=typeof width==='function'?width(q):width,ok=decorationOK(r,d,o,w,paint);if(ok&&start===null)start=x;if(!ok&&start!==null){if(x-start>.15)parts.push([start,x]);start=null}}
  if(start!==null&&b-start>.15)parts.push([start,b]);return parts
 }
 function decorated(r,a,b,width,offset,raise,depth,m,paint=false){for(const [lo,hi] of spans(r,a,b,offset,width,paint))add(organicRoadRibbon(r,lo,hi,{width,offset,raise,depth}),m)}
 // Low concrete medians use a realistic chamfered cross-section and tapered noses.
 // The old white ribbon and independently sampled collider chain disagreed at merge openings.
 // Use a single deterministic plan for visible sections and collider footprints on both tiers.
 const medianMat=new T.MeshStandardMaterial({name:'weathered highway median',vertexColors:true,roughness:.91,metalness:0});
 const medianPos=[],medianColors=[],medianWidth=.70,medianHeight=.166,medianNose=2.3;
 const gradeRaise=r=>.003+roads.indexOf(r)*.00012;
 // The renderer divides a long highway into surveyed routes. At true two-leg,
 // four-lane through joins, allow the shared continuation through the decoration
 // clipping test, and use the same end cross-section on both pieces. At actual
 // access junctions (including two-leg ramp transitions) retain a tapered break.
 const medianThrough=new Map(),endPoint=(r,end)=>end?r.path.points.at(-1):r.path.points[0];
 for(const j of junctions){
  if(j.roads.size!==2)continue;const pair=[...j.roads].map(id=>byId.get(id));if(pair.some(r=>r.kind!=='expressway'))continue;
  const ends=pair.map(r=>[false,true].find(end=>{const p=endPoint(r,end);return Math.hypot(j.x-p.x,j.z-p.z)<.025&&Math.abs(j.y-p.y)<.025}));
  if(ends.includes(undefined))continue;
  const [A,B]=pair,ea=ends[0],eb=ends[1],da=ea?A.path.length:0,db=eb?B.path.length:0;
  if(pair.some((r,i)=>organicRoadWidth(r,ends[i]?r.path.length-3:3)<13.65))continue;
  const ta=sourceTangent(A,da),tb=sourceTangent(B,db),sa=ea?1:-1,sb=eb?-1:1,ax=ta.dx*sa,az=ta.dz*sa,bx=tb.dx*sb,bz=tb.dz*sb;
  if(ax*bx+az*bz<.98)continue; // Sharp joins reserve the measured bus turning envelope.
  const n=Math.hypot(ax+bx,az+bz),t={dx:(ax+bx)/n,dz:(az+bz)/n},raise=Math.max(gradeRaise(A),gradeRaise(B));
  for(const [r,o,end,sign] of [[A,B,ea,sa],[B,A,eb,sb]]){const key=r.id+'|'+Number(end);medianThrough.set(key,{other:o,x:j.x,z:j.z,y:j.y,dx:t.dx*sign,dz:t.dz*sign,raise})}
  stats.medianJoins.push({roads:pair.map(r=>r.id),x:j.x,y:j.y,z:j.z});
 }
 function medianClear(r,d){
  const p=organicSample(r,d);if(p.width<13.65)return false;
  const start=medianThrough.get(r.id+'|0'),end=medianThrough.get(r.id+'|1');
  for(const row of near(p.x,p.z)){if(row.r===r)continue;
   if((start?.other===row.r&&Math.hypot(start.x-p.x,start.z-p.z)<12)||(end?.other===row.r&&Math.hypot(end.x-p.x,end.z-p.z)<12))continue;
   const h=hit(row,p.x,p.z);if(Math.abs(h.y-p.y)>.22&&!(sameJoin(r,row.r,p.x,p.z,p.y)&&Math.abs(h.y-p.y)<.80))continue;
   if(h.distance<h.width/2+medianWidth/2+.23)return false;
  }return true;
 }
 function medianRanges(r,a,b){
  const s=[],step=.28,n=Math.max(1,Math.ceil((b-a)/step));let start=null;
  for(let i=0;i<n;i++){const l=a+(b-a)*i/n,h=a+(b-a)*(i+1)/n,ok=[l,(l+h)/2,h].every(d=>medianClear(r,d));
   if(ok&&start===null)start=l;
   if(!ok&&start!==null){if(l-start>=medianNose)s.push([start,l]);start=null}
  }if(start!==null&&b-start>=medianNose)s.push([start,b]);return s;
 }
 const medianPaint=[new T.Color('#414748'),new T.Color('#b6afa1')],medianTop=new T.Color('#8b8980'),medianShoulder=new T.Color('#a09a8b');
 function addMedian(r,lo,hi){
  const start=lo<.001?medianThrough.get(r.id+'|0'):null,end=Math.abs(hi-r.path.length)<.001?medianThrough.get(r.id+'|1'):null;
  // Inner bus lanes cut the corner slightly at surveyed graph joins. A
  // continuous but narrower, lower kerb leaves turning clearance instead of
  // extending a square barrier into the vehicle sweep.
  const joinFactor=(d,minimum)=>Math.min(1,start?minimum+(1-minimum)*(d-lo)/5:1,end?minimum+(1-minimum)*(hi-d)/5:1);
  const height=d=>medianHeight*joinFactor(d,.78)*Math.min(1,start?1:Math.max(.18,(d-lo)/medianNose),end?1:Math.max(.18,(hi-d)/medianNose));
  const width=d=>medianWidth*joinFactor(d,.53)*Math.min(1,start?1:Math.max(.12,(d-lo)/medianNose),end?1:Math.max(.12,(hi-d)/medianNose));
  // Include substrate/source vertices, end of noses, and exact paint block edges.
  const breaks=[lo,hi,...r.path.cumulative.filter(d=>d>lo&&d<hi),...Array.from({length:Math.ceil((hi-lo)/1.65)},(_,i)=>lo+(i+1)*1.65).filter(d=>d<hi)];
  for(const d of [lo+medianNose,hi-medianNose,lo+5,hi-5])if(d>lo&&d<hi)breaks.push(d);
  const ds=breaks.sort((a,b)=>a-b).filter((d,i,v)=>!i||d-v[i-1]>.0001);
  const sections=ds.map((d,i)=>{
   const p=organicSample(r,d),joint=i===0?start:i===ds.length-1?end:null,t=joint||sourceTangent(r,d),y=p.y+(joint?.raise??gradeRaise(r))-.008,w=width(d),h=height(d)+.008;
   const ring=[[-.50,0],[-.50,.29],[-.33,1],[.33,1],[.50,.29],[.50,0]].map(([u,v])=>[p.x+t.dz*w*u,y+v*h,p.z-t.dx*w*u]);
   return{d,ring,w,h,p};
  });
  const face=(a,b,c,color)=>{medianPos.push(...a,...b,...c);for(let k=0;k<3;k++)medianColors.push(color.r,color.g,color.b)};
  for(let i=1;i<sections.length;i++){
   const A=sections[i-1],B=sections[i],q=A.ring,t=B.ring,color=medianPaint[Math.floor(((A.d+B.d)/2-lo)/1.65)%2];
   for(let k=0;k<6;k++){const l=(k+1)%6,mat=k===2?medianTop:k===1||k===3?medianShoulder:color;face(q[k],t[k],q[l],mat);face(q[l],t[k],t[l],mat)}
  }
  // Collider slabs share actual render sections. Combine only nearly straight,
  // constant-grade spans into bounded convex footprints (never extend past a nose).
  // Paint joints therefore do not double the old per-frame collision budget.
  for(let from=0;from<sections.length-1;){
   let to=from+1;
   while(to+1<sections.length&&sections[to+1].d-sections[from].d<=3.35){
    const a=sections[from],b=sections[to],c=sections[to+1],ux=b.p.x-a.p.x,uz=b.p.z-a.p.z,vx=c.p.x-b.p.x,vz=c.p.z-b.p.z;
    if((ux*vx+uz*vz)/(Math.hypot(ux,uz)*Math.hypot(vx,vz)||1)<.987||Math.abs(c.p.y-a.p.y)>.085)break;to++;
   }
   const a=sections[from],b=sections[to],subset=sections.slice(from,to+1),all=subset.flatMap(s=>s.ring),footprint=hullXZ(all.map(v=>({x:v[0],z:v[2]})));
   const minX=Math.min(...all.map(v=>v[0])),maxX=Math.max(...all.map(v=>v[0])),minY=Math.min(...all.map(v=>v[1])),maxY=Math.max(...all.map(v=>v[1])),minZ=Math.min(...all.map(v=>v[2])),maxZ=Math.max(...all.map(v=>v[2])),cx=(minX+maxX)/2,cz=(minZ+maxZ)/2,dx=b.p.x-a.p.x,dz=b.p.z-a.p.z,len=Math.hypot(dx,dz)||1;
   const groundWidth=2*Math.max(...footprint.map(p=>Math.abs(((p.x-cx)*dz-(p.z-cz)*dx)/len))),groundLength=2*Math.max(...footprint.map(p=>Math.abs(((p.x-cx)*dx+(p.z-cz)*dz)/len)));
   const bound={kind:'transport-median',road:r.id,from:a.d,to:b.d,minX,maxX,minY,maxY,minZ,maxZ,groundYaw:Math.atan2(dx,dz),groundWidth,groundLength,corners:footprint};
   colliders.push(bound);created.push(bound);from=to;
  }
  for(const [i,cap] of [[0,!start],[sections.length-1,!end]])if(cap){const q=sections[i].ring;for(let k=1;k<5;k++)face(q[0],q[i?k+1:k],q[i?k:k+1],medianShoulder)}
  stats.medians.push({road:r.id,from:lo,to:hi,throughStart:!!start,throughEnd:!!end,sections:sections.length});
 }
 function pushDeck(q,width,depth,step){const b=aabb(q.x,q.y-depth/2,q.z,Math.abs(q.dx)*step+Math.abs(q.dz)*width,depth,Math.abs(q.dz)*step+Math.abs(q.dx)*width);Object.assign(b,{kind:'transport-deck',groundYaw:Math.atan2(q.dx,q.dz),groundWidth:width,groundLength:step});colliders.push(b);created.push(b);stats.deckBounds++}
 function pierClear(r,p,x,z,h){
  if(h<1.0)return false;if(railNear(x,z,4.0))return false;
  for(const row of near(x,z)){if(row.r.id===r.id&&gradeDeck(r))continue;const q=hit(row,x,z);if(q.y<1.4&&q.distance<q.width/2+1.9)return false}
  const b=aabb(x,p.y-h/2,z,1.25,h,1.25);if(colliders.some(c=>c.kind!=='transport-deck'&&c.kind!=='transport-median'&&b.minX<c.maxX&&b.maxX>c.minX&&b.minY<c.maxY&&b.maxY>c.minY&&b.minZ<c.maxZ&&b.maxZ>c.minZ))return false;return true
 }
 // All road TOP triangles, including actual junction bevels, form a shared exclusion
 // for walkable paving. Pre-index once, so later route order cannot cover a zebra.
 const pavedMask=createPavementClipIndex(),walkMask=createPavementClipIndex(),curbMask=createPavementClipIndex(),junctionGeometries=new Map();
 // Arrival anchors are now grounded civic spaces, not raised circular decks.
 // Preserve their pedestrian approaches all the way to the surveyed destination.
 for(const [i,r] of roads.entries()){
  // Only the last metre of the Bazaar launch tie needs new asphalt; its
  // retained authored asphalt covers the rest. Exclude paving over the full
  // carriageway, not just the generated metre, to preserve the bus wheel grade.
  const g=organicRoadRibbon(r,0,r.path.length,{raise:.003+i*.00012,depth:0,derive:false});pavedMask.add(g);g?.dispose();
 }
 for(const j of junctions){const members=[...j.roads].map(id=>byId.get(id)).filter(Boolean);if(members.length<2||members.every(r=>r.authored))continue;
  const g=junctionGeometry(j,members,near,j.y-surfaceHeight(terrain,j.x,j.z)>.8);pavedMask.add(g);junctionGeometries.set(j,g);
 }
 // Bus lay-by surfaces are also real paved carriageway, not sidewalk area.
 for(const bay of busBays)for(let i=1;i<bay.sections.length;i++){
  const a=bay.sections[i-1],b=bay.sections[i],q=[a.near,b.near,a.outer,b.outer],pos=[],uv=[];
  const tr=(u,v,w)=>{const A=q[u],B=q[v],C=q[w],up=(B.z-A.z)*(C.x-A.x)-(B.x-A.x)*(C.z-A.z),arr=up>0?[A,B,C]:[A,C,B];for(const p of arr){pos.push(p.x,p.y,p.z);uv.push(p.x/4,p.z/4)}};
  tr(0,1,2);tr(2,1,3);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));pavedMask.add(g);g.dispose();
 }
 const pavement=(g,m,{curb=false,link=false,depth=.12}={})=>{
  const masks=curb?[pavedMask,curbMask]:link?[pavedMask,walkMask,curbMask]:[pavedMask,walkMask];const clipped=clipGroundPaving(g,masks,depth);if(!clipped)return;
  stats.pavementClips+=clipped.userData.clipped||0;if(link)stats.walkLinkClips+=clipped.userData.clipped||0;
  (curb?curbMask:walkMask).add(clipped);add(clipped,m);
 };
 const crossings=[];
 const protectedPaint=r=>r.authored||r.id==='existing-palm-avenue'||r.id.startsWith('existing-downtown-main-')||r.id.includes('river-bridge');
 function crossingCandidate(r,d,source){
  if(!r||protectedPaint(r)||r.kind==='expressway'||r.grade||sideWidth(r)<.7||d<2||d>r.path.length-2)return false;
  const q=organicSample(r,d),u=organicSample(r,d-1.4),v=organicSample(r,d+1.4),t=sourceTangent(r,d);
  if(q.width<6||Math.abs(u.width-v.width)>.45||Math.abs(u.dx*v.dx+u.dz*v.dz)<.975||Math.abs(q.y-surfaceHeight(terrain,q.x,q.z))>.30)return false;
  if(crossings.some(c=>c.r===r&&Math.abs(c.d-d)<8))return false;
  for(const side of [-1,1]){
   if(clipBaySidewalkSpans(busBays,r.id,side,d-1.65,d+1.65).reduce((sum,[a,b])=>sum+b-a,0)<3.29)return false;
   // Reserve the whole 3.3m curb cut and landing, not just the zebra's
   // centerline. A nearby fork/junction would otherwise eat one ramp.
   for(const delta of [-1.65,-1.1,0,1.1,1.65]){
    const p=organicSample(r,d+delta),t=sourceTangent(r,d+delta),o=side*(p.width/2+sideWidth(r)/2+.1),x=p.x+t.dz*o,z=p.z-t.dx*o;
    if(waterAt(terrain,x,z)||!decorationOK(r,d+delta,o,sideWidth(r)+.12))return false;
   }
  }
  if(!decorationOK(r,d,0,.70))return false;crossings.push({r,d,q,source});return true;
 }
 // Real designated pedestrian links get priority: no random mid-road zebra or elevated ramp crossing.
 for(const l of graph.pedestrianLinks||[]){const r=byId.get(l.road);if(!r)continue;const p=l.path.points[0];let h=null;for(const row of near(p.x,p.z)){if(row.r!==r)continue;const v=hit(row,p.x,p.z);if(!h||v.distance<h.distance)h=v}if(h&&h.distance<.65)for(const delta of [0,-2.5,2.5,-4.5,4.5])if(crossingCandidate(r,h.d+delta,'pedestrian-link:'+l.zone))break}
 // At a real local/arterial junction, place a zebra on one minor approach, outside the intersection envelope.
 for(const j of junctions){if(crossings.length>=18)break;const members=[...j.roads].map(id=>byId.get(id)).filter(Boolean);if(!members.some(r=>r.kind==='arterial')||members.length<2)continue;
  for(const r of members.filter(r=>r.kind==='local'||r.kind==='collector')){let h=null;for(const row of near(j.x,j.z)){if(row.r!==r)continue;const x=hit(row,j.x,j.z);if(!h||x.distance<h.distance)h=x}if(!h||Math.min(h.d,r.path.length-h.d)>1.0)continue;
   const dir=h.d<r.path.length/2?1:-1,clear=Math.max(...members.map(m=>m.width))/2;let ok=false;for(const extra of [2.7,4,5.5,7,9,11])if(crossingCandidate(r,h.d+dir*(clear+extra),'actual-junction')){ok=true;break}if(ok)break;
  }
 }
 const cutsFor=r=>crossings.filter(c=>c.r===r).map(c=>[c.d-1.65,c.d+1.65]);
 const nearCrossing=(r,d)=>crossings.some(c=>c.r===r&&Math.abs(c.d-d)<2.75);
 function curbRamp(r,c,side,S,roadRaise){
  // Full-width cut: deck at exactly the road edge/grade, .55 m flared ramps
  // on both sides and a flat landing at the SAME adjoining sidewalk height.
  const far=Math.min(.88,S),ds=[c.d-1.65,c.d-1.10,c.d+1.10,c.d+1.65,...r.path.cumulative.filter(d=>d>c.d-1.65&&d<c.d+1.65)].sort((a,b)=>a-b).filter((d,i,v)=>!i||d-v[i-1]>.0001),xs=[0,.135,.1+far,.1+S];
  const pos=[],uv=[],idx=[];for(const d of ds){const q=organicSample(r,d),t=sourceTangent(r,d),flank=Math.min(1,Math.max(0,(Math.abs(d-c.d)-1.10)/.55));
   for(const off of xs){const f=Math.min(1,off/(.1+far)),low=roadRaise+.001,normal=off<=.135?.145:.115,h=low+(.115-low)*f,raise=h+(normal-h)*flank;
    const x=q.x+t.dz*side*(q.width/2+off),z=q.z-t.dx*side*(q.width/2+off);pos.push(x,q.y+raise,z);uv.push(x/4,z/4)
   }
  }
  const tri=(a,b,c)=>{const up=(pos[b*3+2]-pos[a*3+2])*(pos[c*3]-pos[a*3])-(pos[b*3]-pos[a*3])*(pos[c*3+2]-pos[a*3+2]);if(up>0)idx.push(a,b,c);else idx.push(a,c,b)};
  for(let i=0;i<ds.length-1;i++)for(let j=0;j<xs.length-1;j++){const a=i*xs.length+j,b=a+xs.length;tri(a,b,a+1);tri(a+1,b,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);pavement(g,walkMat);stats.curbRamps++;
 }
 for(const [i,r] of roads.entries()){
  if(r.authored){stats.authoredSkipped.push(r.id);continue}
  const isPalm=r.id==='existing-palm-avenue',deck=gradeDeck(r),baseRaise=.003+i*.00012,L=r.path.length;
  // Existing Bazaar asphalt already reaches z=-86.5; only the final metre of the tie is new pavement.
  const a=r.id==='existing-bazaar-launch-tie'?Math.max(0,L-1):0,b=L;
  const raisedMainEast=r.id==='existing-downtown-main-east'&&r.path.points.some(p=>p.y>.055);
  const oldDowntownPaint=r.id==='existing-downtown-main-west'||r.id==='existing-downtown-main-east'&&!raisedMainEast;
  const dep=deck?(r.id.includes('river-bridge')?.30:ROAD_DECK_DEPTH):.055;
  const surface=organicRoadRibbon(r,a,b,{raise:oldDowntownPaint||raisedMainEast?.005:baseRaise,depth:dep,palmUV:isPalm&&palm!==asphalt,wallVisible:deck?(p=>!insideConnectedPavement(r,p)):null,capVisible:deck?(p=>!joinedCap(r,p)):null});
  add(surface,isPalm?palm:asphalt);stats.rendered++;stats.roadSegments.push({id:r.id,from:a,to:b,deck});
  const S=sideWidth(r);
  if(S>0&&!deck)for(const side of [-1,1]){
   for(const [u,v] of subtractSpans(clipBaySidewalkSpans(busBays,r.id,side,a,b),cutsFor(r))){
    // Keep complete source strips through the corner. Cutting their actual
    // polygons (rather than whole midpoint spans) joins the paved corners at
    // intersections and eliminates abrupt arbitrary curb ends.
    pavement(organicRoadRibbon(r,u,v,{width:S,offset:q=>side*(q.width/2+S/2+.10),raise:.115,depth:0,derive:false}),walkMat);
    pavement(organicRoadRibbon(r,u,v,{width:.17,offset:q=>side*(q.width/2+.085),raise:.145,depth:0,derive:false}),stone,{curb:true,depth:.13});
   }
   for(const c of crossings.filter(c=>c.r===r))curbRamp(r,c,side,S,baseRaise);
  }
  // Palm Avenue and the retained Downtown baked center paint already have exact markings.
  if(!isPalm&&!oldDowntownPaint){
   if(r.kind==='expressway'){
    // Directional lane engine uses 3.15m lanes: inside ±1.925, outside ±5.075.
    // Median remains wholly within the surveyed four-lane section. Real merge
    // openings retain asphalt; paired through-only graph segments share one nose-free seam.
    for(const [lo,hi] of medianRanges(r,a,b))addMedian(r,lo,hi);
    for(let d=a+2.5;d<b-2;d+=6.8)if(organicSample(r,d).width<13.65&&decorationOK(r,d,0,.12,true))add(organicRoadRibbon(r,d-1.25,d+1.25,{width:.12,raise:.032,depth:0}),yellow);
    for(const side of [-1,1]){
     decorated(r,a,b,.12,q=>side*(q.width/2-.40),.033,0,white,true);
     const lane=()=>side*3.50;
     // Two through lanes only where the widening can support two lanes plus a median; ramps retain one lane per direction.
     for(let d=a+3;d<b-2;d+=7){const q=organicSample(r,d);if(q.width<13.65)continue;if(decorationOK(r,d,lane(q),.12,true))add(organicRoadRibbon(r,d-1.55,d+1.55,{width:.12,offset:lane,raise:.035,depth:0}),white)}
    }
   }else{
    for(let d=Math.max(a+2.8,raisedMainEast?7.4:a+2.8);d<b-2;d+=6.6)if(!nearCrossing(r,d)&&decorationOK(r,d,0,.12,true))add(organicRoadRibbon(r,d-1.25,d+1.25,{width:.12,raise:r.rural?baseRaise+.006:.032,depth:0}),r.kind==='arterial'||r.rural?yellow:white);
    if(r.rural&&r.width>=5.5)for(const side of [-1,1])decorated(r,a,b,.105,q=>side*(q.width/2-.30),baseRaise+.005,0,white,true);
    if(r.kind==='arterial')for(const side of [-1,1])for(const [u,v] of clipBaySidewalkSpans(busBays,r.id,side,a,b))decorated(r,u,v,.105,q=>side*(q.width/2-.28),.030,0,white,true)
   }
  }
  if(deck){
   // Continuous source-width guardrails, trimmed only where a real same-level road joins.
   const start=Math.max(a,r.kind==='expressway'?0:2),end=Math.min(b,r.kind==='expressway'?L:L-2);
   for(const side of [-1,1]){
    const off=q=>side*(q.width/2-.17);
    // Ground-level entries are kept open and raised bridge edges protected.
    const portions=[];let st=null;for(let d=start;d<=end+.001;d+=1){const q=organicSample(r,d),edgeX=q.x+q.dz*off(q),edgeZ=q.z-q.dx*off(q),wetBridgeEdge=r.id.includes('river-bridge')&&[-1.25,0,1.25].some(delta=>{const p=organicSample(r,d+delta),o=off(p);return waterAt(terrain,p.x+p.dz*o,p.z-p.dx*o)}),ok=(r.id.includes('river-bridge')?wetBridgeEdge:q.y-surfaceHeight(terrain,edgeX,edgeZ)>.48)&&decorationOK(r,d,off(q),.14);if(ok&&st===null)st=d;if(!ok&&st!==null){portions.push([st,Math.max(st,d-.3)]);st=null}}if(st!==null)portions.push([st,end]);
    for(const [lo,hi] of portions){if(hi-lo<.2)continue;add(organicRoadRibbon(r,lo,hi,{width:.14,offset:off,raise:.70,depth:.13}),steel);add(organicRoadRibbon(r,lo,hi,{width:.09,offset:off,raise:.36,depth:.08}),steel);stats.guardrails++;
     for(let d=lo+.5;d<hi;d+=lite?3.9:2.8){const p=organicSample(r,d),o=off(p),x=p.x+p.dz*o,z=p.z-p.dx*o;box(x,p.y+.34,z,.12,.68,.12,steel);}
     for(let d=lo+1;d<hi;d+=2.05){const p=organicSample(r,d),o=off(p),x=p.x+p.dz*o,z=p.z-p.dx*o,b=aabb(x,p.y+.35,z,Math.abs(p.dx)*2.18+Math.abs(p.dz)*.14,.70,Math.abs(p.dz)*2.18+Math.abs(p.dx)*.14);Object.assign(b,{kind:'transport-guardrail',groundYaw:Math.atan2(p.dx,p.dz),groundWidth:.14,groundLength:2.18});colliders.push(b);created.push(b)}
    }
   }
   const deckStep=lite?3.0:2.4;for(let d=a+deckStep/2;d<b;d+=deckStep){const p=organicSample(r,d);if(p.y-surfaceHeight(terrain,p.x,p.z)>.82)pushDeck(p,p.width,dep,deckStep+.24)}
   for(let d=a+8;d<b-7;d+=lite?22:17){const p=organicSample(r,d);
    for(const o of [0,-p.width*.31,p.width*.31]){const x=p.x+p.dz*o,z=p.z-p.dx*o,base=surfaceHeight(terrain,x,z),h=p.y-dep-base;if(h<1||!pierClear(r,p,x,z,h))continue;const yaw=Math.atan2(p.dx,p.dz);box(x,base+h/2,z,1.45,h,1.45,stone,yaw);box(x,p.y-dep-.18,z,2.7,.36,2.0,concrete,yaw);const b=aabb(x,base+h/2,z,1.45,h,1.45);colliders.push(b);created.push(b);stats.piers++;stats.supportPoints.push({road:r.id,x,z,ground:base,top:p.y-dep,height:h});break}
   }
  }
 }
 // Perpendicular zebra stripes on the actual road geometry; equal stripe pitch, no highway stickers.
 for(const c of crossings){const q=c.q,r=c.r,half=q.width/2-.36;for(let o=-half+.24;o<half-.12;o+=.90)add(organicRoadRibbon(r,c.d-.95,c.d+.95,{width:.45,offset:()=>o,raise:.039,depth:0}),white);stats.crosswalks.push({id:r.id,d:c.d,x:q.x,y:q.y,z:q.z,width:q.width,source:c.source})}
 // Palm northbound lane has a real left turn at the Downtown connector. Indicate it on the asphalt
 // 7m before the original zebra, rather than drawing an impossible straight continuation into a tower.
 const palmRoute=byId.get('existing-palm-avenue');if(palmRoute){const d=Math.min(7.1,palmRoute.path.length*.25),p=organicSample(palmRoute,d),t=sourceTangent(palmRoute,d),fx=-t.dx,fz=-t.dz,rx=-fz,rz=fx,cx=p.x-t.dz*1.575,cz=p.z+t.dx*1.575,poly=[[-.1,-.96],[.1,-.96],[.1,.48],[-.57,.48],[-.57,.78],[-1.10,.38],[-.57,-.02],[-.57,.27],[-.1,.27]],pos=[],uv=[];
  for(const [x,z] of poly){const xx=cx+rx*x+fx*z,zz=cz+rz*x+fz*z;pos.push(xx,p.y+.046,zz);uv.push(xx/4,zz/4)}
  const contour=poly.map(([x,z])=>new T.Vector2(x,z)),tri=T.ShapeUtils.triangulateShape(contour,[]),ix=[];for(const [a,b,c] of tri){const ux=pos[b*3]-pos[a*3],uz=pos[b*3+2]-pos[a*3+2],vx=pos[c*3]-pos[a*3],vz=pos[c*3+2]-pos[a*3+2];if(uz*vx-ux*vz>0)ix.push(a,b,c);else ix.push(a,c,b)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();add(g,white);stats.directionArrows.push({id:palmRoute.id,direction:'left to Downtown connector',d,x:cx,z:cz});
 }
 // Watertight bevel polygons bridge exact incident road edges, including different-width merges.
 for(const j of junctions){const members=[...j.roads].map(id=>byId.get(id)).filter(Boolean);if(members.length<2||members.every(r=>r.authored))continue;
  const g=junctionGeometries.get(j);if(!g)continue;
  const radius=g.userData.radius;add(g,asphalt);stats.junctions++;stats.junctionPoints.push({x:j.x,y:j.y,z:j.z,radius,roads:members.map(r=>r.id),source:j.source});
 }
 // The carriageway bevel can bridge several unequal-width source endcaps.
 // Its exterior corners do not all belong to one side ribbon: finish their
 // kerb and sidewalk envelopes against the same exact asphalt triangles.
 // Only dry, ordinary same-grade junctions. Preserve existing access ramps,
 // retained authored pavements, bus bays and the surveyed road network.
 const junctionBlocked=createJunctionBlockerQuery(colliders);
 function corner(ring,m,masks,depth,j,statsKey){
  const g=clipGroundPaving(ring,masks,depth);if(!g)return;
  const p=g.attributes.position;let area=0,witness=null,maxFace=0;
  for(let i=0;i<p.count;i+=3){const a={x:p.getX(i),z:p.getZ(i),y:p.getY(i)},b={x:p.getX(i+1),z:p.getZ(i+1),y:p.getY(i+1)},c={x:p.getX(i+2),z:p.getZ(i+2),y:p.getY(i+2)},up=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);if(up<1e-7)continue;
   const probes=[a,b,c,{x:(a.x+b.x+c.x)/3,z:(a.z+b.z+c.z)/3,y:(a.y+b.y+c.y)/3},{x:(a.x+b.x)/2,z:(a.z+b.z)/2,y:(a.y+b.y)/2},{x:(a.x+c.x)/2,z:(a.z+c.z)/2,y:(a.y+c.y)/2},{x:(b.x+c.x)/2,z:(b.z+c.z)/2,y:(b.y+c.y)/2}];
   if(probes.some(q=>waterAt(terrain,q.x,q.z)||surfaceHeight(terrain,q.x,q.z)>q.y+.035||junctionBlocked(q))){g.dispose();return}
   area+=up*.5;if(up>maxFace){maxFace=up;witness=probes[3]}
  }
  // Ignore microscopic subpixel tessellation remnants; leave no separate
  // curb obstacle or seam from independent colliders.
  if(area<.045){g.dispose();return;}
  const isCurb=statsKey==='junctionCurbJoins';(isCurb?curbMask:walkMask).add(g);add(g,m);
  stats[statsKey].push({x:j.x,z:j.z,y:j.y,roads:[...j.roads],area,witness});
 }
 for(const j of junctions){const members=[...j.roads].map(id=>byId.get(id)).filter(Boolean);if(members.length<2||members.some(r=>r.authored||gradeDeck(r)||sideWidth(r)<.70||r.id.startsWith('existing-')))continue;
  if(busBays.some(b=>b.roadId&&members.some(r=>r.id===b.roadId)))continue;
  // Use exactly the same incident road widths and surveyed path tangents as
  // the original bevel. Do not enlarge asphalt, alter traffic or fill crossings.
  corner(junctionGeometry(j,members,near,false,{extra:()=>.17,raise:.145,derive:false}),stone,[pavedMask,curbMask,walkMask],.13,j,'junctionCurbJoins');
  corner(junctionGeometry(j,members,near,false,{extra:r=>.10+sideWidth(r),raise:.115,derive:false}),walkMat,[pavedMask,walkMask,curbMask],.12,j,'junctionWalkJoins');
 }
 for(const link of graph.pedestrianLinks||[]){pavement(organicRoadRibbon(link,0,link.path.length,{width:link.width,raise:.115,depth:0,derive:false}),walkMat,{link:true,depth:.12});stats.pedestrianLinks++}
 // Batch by material; all path geometry uses world UVs (except approved existing Palm UV).
 for(const {m,gs} of batches.values()){const g=mergeRoadBatch(gs);gs.forEach(q=>q.dispose());if(g){const o=new T.Mesh(g,m);o.castShadow=!lite&&[stone,concrete,steel,median].includes(m);o.receiveShadow=true;if(m===asphalt||m===palm)o.userData.trafficRoadSurface=true;if(m===walkMat&&walkMat!==concrete)o.userData.trafficSidewalkSurface=true;group.add(o);const stream=createStaticTriangleStream(o,{tier:lite?'low':'high'});if(stream)renderStreams.push(stream)}}
 if(medianPos.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(medianPos,3));g.setAttribute('color',new T.Float32BufferAttribute(medianColors,3));g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();const o=new T.Mesh(g,medianMat);o.name='Chamfered highway medians';o.castShadow=!lite;o.receiveShadow=true;group.add(o);const stream=createStaticTriangleStream(o,{tier:lite?'low':'high'});if(stream)renderStreams.push(stream)}
 return{group,stats,colliders:created,renderStreams,setRenderTier(tier){renderStreams.forEach(s=>s.setTier(tier))},restoreRenderStreams(){renderStreams.forEach(s=>s.restore())},dispose(){group.traverse(o=>{if(o.isMesh)o.geometry.dispose()});medianMat.dispose();group.removeFromParent()}};
}
