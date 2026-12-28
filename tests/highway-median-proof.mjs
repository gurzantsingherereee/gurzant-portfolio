// Actual median triangles + collision envelopes in both graphics tiers.
// Road/lane swept body and wheel probes run separately in organic-traffic-surface-proof.
import assert from 'node:assert/strict';
import * as T from 'three';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicRoads,organicSample} from '../assets/drone/planning/organic-roads.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
const mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow'].map(k=>[k,new T.MeshStandardMaterial({name:k})]));
const terrain=createOrganicTerrainProfile(ORGANIC_CITY),roads=new Map(ORGANIC_CITY.roads.map(r=>[r.id,r]));
const key=(x,z)=>Math.floor(x/4)+','+Math.floor(z/4),eps=.00008,results=[];
let baseline=null;
for(const lite of [true,false]){
 const root=new T.Group(),world=createOrganicRoads(root,ORGANIC_CITY,mats,[],{lite,terrain}),boxes=world.colliders.filter(b=>b.kind==='transport-median'),mesh=world.group.getObjectByName('Chamfered highway medians'),p=mesh.geometry.attributes.position,n=mesh.geometry.attributes.normal,colors=mesh.geometry.attributes.color,surface=createRoadSurfaceSampler(root),grid=new Map(),edges=new Map();
 assert(mesh&&colors?.count===p.count&&mesh.material.vertexColors&&!mesh.userData.trafficRoadSurface&&!mesh.userData.trafficSidewalkSurface);
 assert.equal(world.group.children.filter(o=>o.name==='Chamfered highway medians').length,1);
 assert(boxes.length<=1450,'unnecessary median collision subdivisions');
 assert(p.count/3<=29000,'median mesh triangle budget exceeded');
 for(const b of boxes){
  assert(b.corners.length>=3&&b.groundWidth<1.02&&b.groundLength<=3.8&&b.to>b.from);
  const r=roads.get(b.road);assert.equal(r.kind,'expressway');
  for(const d of [b.from,(b.from+b.to)/2,b.to])assert(organicSample(r,d).width>=13.65,'median extends into narrow ramp');
  for(let x=Math.floor(b.minX/4);x<=Math.floor(b.maxX/4);x++)for(let z=Math.floor(b.minZ/4);z<=Math.floor(b.maxZ/4);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b)}
 }
 const vertex=i=>[p.getX(i),p.getY(i),p.getZ(i)],xyzKey=v=>v.map(x=>Math.round(x*10000)).join(',');
 let supported=0,tops=0;
 for(let i=0;i<p.count;i+=3){
  const v=[0,1,2].map(j=>vertex(i+j));
  for(const [a,b] of [[0,1],[1,2],[2,0]]){const k=[xyzKey(v[a]),xyzKey(v[b])].sort().join('|');edges.set(k,(edges.get(k)||0)+1);}
  for(const [x,y,z] of v){
   assert((grid.get(key(x,z))||[]).some(b=>x>=b.minX-eps&&x<=b.maxX+eps&&z>=b.minZ-eps&&z<=b.maxZ+eps&&y>=b.minY-eps&&y<=b.maxY+eps),'actual median vertex outside collision plan');
   if(n.getY(i)>.96){const ground=surface.sample(x,z,y-.125);assert(Number.isFinite(ground)&&y-ground>=.013&&y-ground<=.184,'median top unsupported, floating, or too tall');tops++}
   if(n.getY(i)<-.96){const ground=surface.sample(x,z,y);assert(Number.isFinite(ground)&&Math.abs(y-ground)<=.030,'median underside floating above source deck');supported++}
  }
 }
 assert(tops>1000&&supported>1000);
 assert([...edges.values()].every(n=>n===2),'open seam or unsealed chamfer/end cap');
 for(const span of world.stats.medians){const ss=boxes.filter(b=>b.road===span.road&&b.from>=span.from-.00001&&b.to<=span.to+.00001);
  assert(Math.abs(ss[0].from-span.from)<1e-5&&Math.abs(ss.at(-1).to-span.to)<1e-5,'physical and visual ends disagree');
  for(let i=1;i<ss.length;i++)assert(Math.abs(ss[i-1].to-ss[i].from)<1e-5,'missing physical section');
  const r=roads.get(span.road),nose=(d,through)=>{const p=organicSample(r,d),ray=new T.Raycaster(new T.Vector3(p.x,p.y+.5,p.z),new T.Vector3(0,-1,0),0,1),hit=ray.intersectObject(mesh)[0];assert(hit,'actual median nose missing');const h=hit.point.y-surface.sample(p.x,p.z,p.y);assert(through?h>.10&&h<.15:h>.015&&h<.055,'median nose geometry not tapered or shared seam not continuous')};
  nose(span.from+.035,span.throughStart);nose(span.to-.035,span.throughEnd);
 }
 const current=JSON.stringify([world.stats.medians,world.stats.medianJoins,boxes]);if(baseline!==null)assert.equal(current,baseline,'Low/High median positions differ');baseline=current;
 results.push({tier:lite?'low':'high',runs:world.stats.medians.length,continuousThroughSeams:world.stats.medianJoins.length,triangleCount:p.count/3,colliders:boxes.length,supportedBottomVertices:supported,verifiedTopVertices:tops});
 world.dispose();
}
console.log(JSON.stringify(results,null,2));Object.values(mats).forEach(m=>m.dispose());
