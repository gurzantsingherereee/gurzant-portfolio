// Warm isolated clipping time on actual canonical sampled triangles, not GPU/FPS.
import assert from 'node:assert/strict';
import {performance} from 'node:perf_hooks';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,clipContinentalWaterTriangle} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate,SOUTHEAST_LAKES,SOUTHEAST_RIVERS} from '../assets/drone/southeast-geography-candidate.js';
import {MOUNTAIN_DETAIL_CELL} from '../assets/drone/mountain-corridor-relief.js';
import {CORAL_COVE} from '../assets/drone/coral-coast-geography.js';
const E=2600,L=-.35+.02,mix=(a,b,t)=>a+(b-a)*t;
const interp=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),level:mix(a.level,b.level,t),height:mix(a.height,b.height,t),distance:mix(a.distance,b.distance,t),kind:a.kind||b.kind});
let clips=0;function clip(poly,value){clips++;const out=[];if(!poly.length)return out;let a=poly.at(-1),da=value(a);for(const b of poly){const db=value(b);if((da>=0)!==(db>=0))out.push(interp(a,b,da/(da-db)));if(db>=0)out.push(b);a=b;da=db;}return out;}
function previous(tri){const wet=clip(tri,p=>p.level-p.height);if(wet.length<3)return [];
 const inner=clip(clip(clip(clip(wet,p=>p.x+E),p=>E-p.x),p=>p.z+E),p=>E-p.z),raised=clip(inner,p=>p.level-L),mid=clip(clip(wet,p=>p.x+E),p=>E-p.x);
 return [clip(wet,p=>-E-p.x),clip(wet,p=>p.x-E),clip(mid,p=>-E-p.z),clip(mid,p=>p.z-E),raised].filter(p=>p.length>=3);}
const p=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY),{geography:southeastGeographyCandidate});
const lake=SOUTHEAST_LAKES[0],cases=[['legacy',-900,1100],['south',-1570,2600],['west',-2600,2500],['corner',-2600,2640],['lake',lake.x,lake.z],['river',...SOUTHEAST_RIVERS[0].points[5]],['coral',CORAL_COVE.x,CORAL_COVE.z],['offshore',-1600,4200]];
for(const [id,x,z] of cases){
 const ni=Math.floor(x/280),nj=Math.floor(z/280),triangles=[];let groundTriangles=0;
 for(let j=nj-3;j<=nj+3;j++)for(let i=ni-3;i<=ni+3;i++){
  if(i>=-3&&i<3&&j>=-3&&j<3)continue;
  // Actual physical Low tile LOD distribution (near fine, far coarse).
  const d=Math.max(Math.abs(i-ni),Math.abs(j-nj)),lod=d<=1?1:d<=2?2:4,r={minX:i*280,maxX:(i+1)*280,minZ:j*280,maxZ:(j+1)*280},stride=(p.mountainDetailTile?.(r)?MOUNTAIN_DETAIL_CELL:14)*lod;
  const xs=p.continentAxes(r.minX,r.maxX,stride,'x'),zs=p.continentAxes(r.minZ,r.maxZ,stride,'z'),n=xs.length,points=[];
  for(const z of zs)for(const x of xs)points.push({...p.continentSample(x,z),x,z});
  for(let iz=0;iz<zs.length-1;iz++)for(let ix=0;ix<n-1;ix++){
   const a=iz*n+ix,b=a+n,c=a+1,d=b+1;
   for(const tri of [[points[a],points[b],points[c]],[points[c],points[b],points[d]]]){groundTriangles++;if(tri.some(q=>q.height<q.level))triangles.push(tri);}
  }
 }
 clips=0;let output=0;for(const tri of triangles){const a=previous(tri),b=clipContinentalWaterTriangle(tri);assert.deepEqual(a,b);output+=a.reduce((n,p)=>n+p.length,0);}const oldClips=clips;
 const loops=Math.max(2,Math.min(200,Math.ceil(100000/Math.max(1,triangles.length))));
 const run=f=>{let n=0;const t=performance.now();for(let i=0;i<loops;i++)for(const tri of triangles){const polys=f(tri);for(const poly of polys)n+=poly.length;}assert.equal(n,output*loops);return performance.now()-t;};
 // Avoid instrumentation overhead in timed reference by using a scoped
 // exact algorithm whose clip body has no operation counter.
 function pureClip(poly,value){const out=[];if(!poly.length)return out;let a=poly.at(-1),da=value(a);for(const b of poly){const db=value(b);if((da>=0)!==(db>=0))out.push(interp(a,b,da/(da-db)));if(db>=0)out.push(b);a=b;da=db;}return out;}
 function purePrevious(tri){const wet=pureClip(tri,p=>p.level-p.height);if(wet.length<3)return [];
 const inner=pureClip(pureClip(pureClip(pureClip(wet,p=>p.x+E),p=>E-p.x),p=>p.z+E),p=>E-p.z),raised=pureClip(inner,p=>p.level-L),mid=pureClip(pureClip(wet,p=>p.x+E),p=>E-p.x);
 return [pureClip(wet,p=>-E-p.x),pureClip(wet,p=>p.x-E),pureClip(mid,p=>-E-p.z),pureClip(mid,p=>p.z-E),raised].filter(p=>p.length>=3);}
 run(purePrevious);run(clipContinentalWaterTriangle);const oldMs=[],newMs=[];for(let i=0;i<5;i++){if(i%2){newMs.push(run(clipContinentalWaterTriangle));oldMs.push(run(purePrevious));}else{oldMs.push(run(purePrevious));newMs.push(run(clipContinentalWaterTriangle));}}
 console.log(JSON.stringify({id,groundTriangles,wetTriangles:triangles.length,output,oldClips,loops,oldMs,newMs}));
 p.clearContinentCache();
}
