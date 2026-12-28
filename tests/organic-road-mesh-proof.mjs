// Actual integrated source geometry proof; no screenshots, network calls, or fabricated renderer.
import assert from 'node:assert/strict';
import * as T from 'three';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {organicRoadRibbon,organicSample,createOrganicRoads} from '../assets/drone/planning/organic-roads.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {clipBaySidewalkSpans} from '../assets/drone/organic-bus-bays.js';
import busBayData from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};

const pointIn=(x,z,a,b,c)=>{
 const cross=(u,v)=>(v.x-u.x)*(z-u.z)-(v.z-u.z)*(x-u.x);
 const p=cross(a,b),q=cross(b,c),r=cross(c,a);
 return(p>=-.002&&q>=-.002&&r>=-.002)||(p<=.002&&q<=.002&&r<=.002);
};
let repaired=0,samples=0;
for(const r of ORGANIC_CITY.roads){
 const g=organicRoadRibbon(r),p=g.attributes.position,indices=g.index.array,N=r.path.points.length;
 const topEnd=6*(N-1)+60*g.userData.foldRepairs,triangles=[];repaired+=g.userData.foldRepairs;
 // The exact generated top mesh must be visible from above, including the swept repairs around inside bends.
 for(let i=0;i<topEnd;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  const u={x:p.getX(a),z:p.getZ(a)},v={x:p.getX(b),z:p.getZ(b)},w={x:p.getX(c),z:p.getZ(c)};
  const signedY=(v.z-u.z)*(w.x-u.x)-(v.x-u.x)*(w.z-u.z);
  assert(signedY>=-1e-5,`${r.id}: inverted actual asphalt triangle`);
  triangles.push([u,v,w]);
 }
 // Centerline and both real carriageway edges, including variable-width curves. Do not just inspect centerline graph.
 for(let d=.12;d<r.path.length-.12;d+=.35){const q=organicSample(r,d);
  for(const f of [-.42,-.25,0,.25,.42]){const x=q.x+q.dz*q.width*f,z=q.z-q.dx*q.width*f;
   assert(triangles.some(([a,b,c])=>pointIn(x,z,a,b,c)),`${r.id}: pavement gap at ${d.toFixed(2)}m / ${f} width`);samples++;
  }
 }
 // Independently generated sliced segments must agree at the exact same source cross-section.
 if(r.path.length>4){
  const d=r.path.length*.47,A=organicRoadRibbon(r,0,d,{depth:0}),B=organicRoadRibbon(r,d,r.path.length,{depth:0});
  // Source top vertices appear before local swept patches, so get the last real cross section by cumulative count.
  const countA=2+r.path.cumulative.slice(1,-1).filter(v=>v>.001&&v<d-.001).length,pa=A.attributes.position,pb=B.attributes.position;
  for(const i of [0,1]){const j=(countA-1)*2+i;assert(Math.hypot(pa.getX(j)-pb.getX(i),pa.getY(j)-pb.getY(i),pa.getZ(j)-pb.getZ(i))<.0001,`${r.id}: sliced tangent seam`)}
  A.dispose();B.dispose();
 }
 if(['existing-downtown-river-bridge','existing-downtown-flyover'].includes(r.id)){
  // Weld equal coordinates conceptually to prove that the actual slab has no open edge, including underside and end caps.
  const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*10000)).join(','),edges=new Map();
  for(let i=0;i<indices.length;i+=3)for(const [a,b] of [[indices[i],indices[i+1]],[indices[i+1],indices[i+2]],[indices[i+2],indices[i]]]){
   const k=[key(a),key(b)].sort().join('|');edges.set(k,(edges.get(k)||0)+1)
  }
  assert(g.userData.closedSlab&&[...edges.values()].every(n=>n===2),`${r.id}: open slab edge / missing bridge wall`);
 }
 g.dispose();
}
const M=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow'].map(k=>[k,new T.MeshStandardMaterial()]));
const terrain=createOrganicTerrainProfile(ORGANIC_CITY),root=new T.Group(),busBays=busBayData.busBays||[];
const model=createOrganicRoads(root,ORGANIC_CITY,M,[],{lite:true,busBays,terrain});
const s=model.stats;
assert.equal(s.routes,ORGANIC_CITY.roads.length);assert.equal(s.rendered,ORGANIC_CITY.roads.filter(r=>!r.authored).length);
assert(s.junctions>=80&&s.piers>50&&s.crosswalks.length>7);
for(const c of s.crosswalks){
 const r=ORGANIC_CITY.roads.find(r=>r.id===c.id);
 assert(r&&!r.authored&&!r.grade&&r.kind!=='expressway',c.id+' zebra on elevated/synthetic roadway');
 const u=organicSample(r,c.d-1.4),v=organicSample(r,c.d+1.4),q=organicSample(r,c.d);
 assert(Math.abs(u.dx*v.dx+u.dz*v.dz)>=.975,c.id+' zebra warped around tight corner');
 for(const side of [-1,1]){
  const off=side*(q.width/2-.35),x=q.x+q.dz*off,z=q.z-q.dx*off;
  assert(!terrain.waterAt(x,z),c.id+' zebra in water');
  assert(clipBaySidewalkSpans(busBays,r.id,side,c.d-1.2,c.d+1.2).reduce((a,[x,z])=>a+z-x,0)>=2.35,c.id+' zebra in reserved bus bay');
 }
}
assert(s.directionArrows.some(a=>a.id==='existing-palm-avenue'&&a.direction.includes('Downtown')), 'actual Palm left turn marking missing');
console.log(`Road mesh proof: ${ORGANIC_CITY.roads.length} paths / ${samples} full-pavement samples / 0 inverted faces / ${repaired} exact bend repairs / closed river bridge + flyover / ${s.junctions} bevel junctions / ${s.crosswalks.length} source-ground zebras / Palm left turn confirmed.`);
model.dispose();Object.values(M).forEach(m=>m.dispose());
