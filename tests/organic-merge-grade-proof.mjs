// Regression for raised-slab overlap through bus at the south coastal interchange.
// Tests actual rendered Three.js asphalt triangulation on each incident lane, not only graph endpoints.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicRoads,organicSample} from '../assets/drone/planning/organic-roads.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import rawBays from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
const path=process.argv.find(a=>a.startsWith('--graph='))?.slice(8),graph=path?JSON.parse(fs.readFileSync(path)):ORGANIC_CITY;
const mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow','paver','median'].map(k=>[k,new T.MeshBasicMaterial({name:k})]));
const root=new T.Group(),terrain=createOrganicTerrainProfile(graph),world=createOrganicRoads(root,graph,mats,[],{lite:true,terrain,busBays:rawBays.busBays});
root.updateMatrixWorld(true);
const surfaces=world.group.children.filter(o=>o.userData.trafficRoadSurface);
assert(surfaces.length>0,'drivable asphalt mesh missing');
const r=new T.Raycaster(),down=new T.Vector3(0,-1,0),orig=new T.Vector3();
function heights(x,z,y){r.set(orig.set(x,y+3.8,z),down);r.far=4.0;return r.intersectObjects(surfaces,false).map(h=>h.point.y)}
const byid=new Map(graph.roads.map(r=>[r.id,r])),nodes=new Map();
for(const road of graph.roads.filter(r=>r.kind==='expressway'))for(const end of [0,1]){
 const p=road.path.points[end?road.path.points.length-1:0],key=[p.x,p.y,p.z].join(',');
 if(!nodes.has(key))nodes.set(key,{p,links:[]});nodes.get(key).links.push({road,end});
}
let probes=0,maxError=0;
for(const {p,links} of nodes.values()){
 if(p.y<.5||links.length<2)continue;
 for(const {road,end} of links)for(const d of [1.5,4,7.5,10,12.5]){
  const q=organicSample(road,end?road.path.length-d:d);
  for(const o of road.width>=13.65?[-6.1,-5.075,-1.925,1.925,5.075,6.1]:[-3.1,-1.575,1.575,3.1]){
   const x=q.x+q.dz*o,z=q.z-q.dx*o,h=heights(x,z,q.y),hi=Math.max(...h);
   assert(h.length,`${road.id} missing merge pavement at ${d}`);
   const e=Math.abs(hi-q.y);maxError=Math.max(maxError,e);probes++;
   assert(e<.15,`${road.id} physical deck step at ${x.toFixed(3)},${z.toFixed(3)}: ${e.toFixed(3)}m`);
  }
 }
}
// Exact frame bus body footprint from reported screenshot, including adjacent wheel tracks.
// Actual native before raycast was +1.236m across the bus; a corrected deck is continuous near y=6.5.
const sx=78.898,sz=243.066,road=byid.get('ring-south');
let best=null;
for(let d=0;d<=road.path.length;d+=.1){const q=organicSample(road,d),e=Math.hypot(q.x-sx,q.z-sz);if(!best||e<best.e)best={q,e}}
let screenMax=0;
for(const f of [-3.5,-1.4,0,1.4,3.5])for(const o of [-1.16,0,1.16]){
 const x=sx+best.q.dx*f+best.q.dz*o,z=sz+best.q.dz*f-best.q.dx*o,h=heights(x,z,best.q.y);
 assert(h.length,'screenshot bus footprint lost pavement'); const e=Math.abs(Math.max(...h)-best.q.y);screenMax=Math.max(screenMax,e);
 assert(e<.15,`screenshot bus deck intrusion ${e.toFixed(3)}m`);
}
console.log(`Actual merge grade proof: ${probes} width+lane raycasts, max deck delta ${maxError.toFixed(3)}m; screenshot 15 footprint raycasts max ${screenMax.toFixed(3)}m. No >.15m lip.`);
world.dispose();Object.values(mats).forEach(m=>m.dispose());
