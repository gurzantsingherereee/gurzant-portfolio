// Clip the indexed physical ground triangles. The existing reservoir owns its
// original exact polygon. The existing ocean owns the final equal-level mouth.
import * as T from 'three';
import {DAM_SECTIONS,DAM_RESERVOIR_EDGE,damLocal,damLevel,damScope,damReservoirEdge} from './mountain-dam-geography.js';
const clip=(poly,f)=>{const out=[];for(let i=0,j=poly.length-1;i<poly.length;j=i++){const p=poly[j],q=poly[i],a=f(p),b=f(q),inside=a>=0;if(inside!==(b>=0)){const t=a/(a-b);out.push(p.map((v,k)=>v+(q[k]-v)*t))}if(b>=0)out.push(q)}return out};
const orient=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]),EPS=1e-6;
const size=8,key=(x,z)=>x+':'+z;
function edgeDistance(a,b,x,z){const u=b[0]-a[0],v=b[2]-a[2],l=u*u+v*v,t=l?Math.max(0,Math.min(1,((x-a[0])*u+(z-a[2])*v)/l)):0;return Math.hypot(x-a[0]-u*t,z-a[2]-v*t)}
export function createDamRenderedWater(ground){const a=ground.geometry.attributes.position.array,idx=ground.geometry.index.array,pos=[],uv=[],cells=new Map();let tri=0;
 function emit(poly){for(let k=1;k+1<poly.length;k++){const t=[poly[0],poly[k],poly[k+1]].map(v=>[Math.fround(v[0]),Math.fround(damLevel(v[3])),Math.fround(v[2])]);const o=orient(...t);if(Math.abs(o)<1e-8)continue;if(o>0)[t[1],t[2]]=[t[2],t[1]];pos.push(...t.flat());tri++;for(const v of t)uv.push(v[0]*.12,v[2]*.12);
 const xs=t.map(v=>v[0]),zs=t.map(v=>v[2]);for(let i=Math.floor(Math.min(...xs)/size);i<=Math.floor(Math.max(...xs)/size);i++)for(let j=Math.floor(Math.min(...zs)/size);j<=Math.floor(Math.max(...zs)/size);j++){const k=key(i,j),l=cells.get(k)||[];l.push(t);cells.set(k,l)}}}
 for(let i=0;i<idx.length;i+=3){const p=[idx[i],idx[i+1],idx[i+2]].map(j=>{const k=j*3,x=a[k],z=a[k+2];return [x,a[k+1],z,...damLocal(x,z)]});if(p.every(v=>!damScope(v[0],v[2],8)))continue;
 for(let si=1;si<DAM_SECTIONS.length-1;si++){const [lo]=DAM_SECTIONS[si-1],[hi]=DAM_SECTIONS[si];if(p.every(v=>v[3]<lo)||p.every(v=>v[3]>hi))continue;
 let q=p;for(const f of [v=>v[3]-lo,v=>hi-v[3],v=>v[4]+DAM_CLIP,v=>DAM_CLIP-v[4],v=>damLevel(v[3])-.006-v[1]]){q=clip(q,f);if(q.length<3)break}if(q.length<3)continue;
 // The source strip crosses a monotonic segment of the exact polygon.
 // Partition by each surveyed edge's transverse coordinates, then keep
 // only points outside the original reservoir. All source water at 6m
 // meets its existing 6m horizontal surface at the boundary.
 if(lo< -8){for(let j=1;j<DAM_RESERVOIR_EDGE.length;j++){const l=DAM_RESERVOIR_EDGE[j-1],r=DAM_RESERVOIR_EDGE[j];let t=q;for(const f of [v=>v[4]-l[1],v=>r[1]-v[4],v=>v[3]-l[0]-(r[0]-l[0])*(v[4]-l[1])/(r[1]-l[1])]){t=clip(t,f);if(t.length<3)break}if(t.length>=3)emit(t)}}else emit(q);
 }}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();
 function wetAt(x,z,r=0){if(!damScope(x,z,r))return false;for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++)for(let j=Math.floor((z-r)/size);j<=Math.floor((z+r)/size);j++)for(const t of cells.get(key(i,j))||[]){const p=[x,0,z],d=t.map((a,k)=>orient(a,t[(k+1)%3],p));if(d.every(v=>v>=-EPS)||d.every(v=>v<=EPS)||r>0&&Math.min(...t.map((a,k)=>edgeDistance(a,t[(k+1)%3],x,z)))<=r+EPS)return true}return false}
 return{geometry:g,wetAt,triangles:tri};
}
export const DAM_CLIP=5.5;
