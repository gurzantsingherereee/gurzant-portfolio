import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork,EAST_GARDENS_ZONE} from '../assets/drone/capital-network.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';
test('East Gardens road network connects existing North Quarter with real graded physical paths',()=>{
 const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
 const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(base,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground});
 const road=createCapitalNetwork(scene,{highway});assert(road.plans?.length===2);
 const [north,east]=road.plans;
 assert(east.stats.roadLength>500);assert.equal(east.stats.oldConnections,2);assert.equal(road.stats.draws,12);
 assert.equal(north.plots.length,27);assert(east.plots.length>=26);assert(road.stats.maxGrade<=.10500001);
 assert.equal(road.zoneAt(EAST_GARDENS_ZONE.x,EAST_GARDENS_ZONE.z),EAST_GARDENS_ZONE);
 for(const [i,p] of road.plots.entries()){
  const a=p.bounds;assert(road.developmentNear(p.x,p.z));
  for(let x=a.minX;x<=a.maxX+.01;x+=2)for(let z=a.minZ;z<=a.maxZ+.01;z+=2){assert(!road.profile.waterAt(x,z,1));assert(!road.roadNear(x,z,2.7))}
  for(const q of road.plots.slice(i+1)){const b=q.bounds;assert(a.maxX+1<=b.minX||b.maxX+1<=a.minX||a.maxZ+1<=b.minZ||b.maxZ+1<=a.minZ,'lot overlap')}
 }
 const stream=createContinentalTerrain(scene,{profile:road.profile,tier:'low'}),sampler=createRoadSurfaceSampler(scene),ray=new T.Raycaster();
 let checked=0,minClearance=Infinity,maxMismatch=0;
 // Actual new east-facing junctions require removing the pre-existing
 // North Quarter raised sidewalk, not simply adding another asphalt layer
 // under it. Inspect both real interfaces densely including the reported
 // wheel contact sample. Any overlapping highest pavement must be asphalt.
 let junctionChecks=0;
 for(const {x,z} of [east.entry,east.exit])for(let px=x-1;px<=x+8;px+=.25)for(let pz=z-6.4;pz<=z+6.4;pz+=.25){
  if(![[0,0],[-.035,0],[.035,0],[0,-.035],[0,.035]].every(([dx,dz])=>east.localSample(px+dx,pz+dz,false)?.kind==='road'))continue;
  const hits=sampler.sampleLayers(px,pz);assert(hits.length&&hits[0].kind==='road','new asphalt overlaid by former kerb '+px+','+pz);
  assert(!hits.some(h=>h.kind==='sidewalk'&&h.y>hits[0].y+.001));junctionChecks++;
 }
 assert(junctionChecks>2200);
 assert.equal(sampler.sampleLayers(235.4764,-1190.9664)[0].kind,'road','reported raised curb contact eliminated');

 function groundAt(p){stream.update(p);scene.updateMatrixWorld(true);const o=[];stream.root.traverse(q=>{if(q.isMesh&&q.name==='Continental terrain (sampled physical floor)')o.push(q)});return o}
 function sample(x,z,ground){
  const expected=road.sample(x,z),actual=sampler.sampleLayers(x,z)[0];
  assert(expected&&actual,'missing physical paving '+x+','+z);
  const difference=Math.abs(expected.y-actual.y);assert(difference<.002,'render/physical mismatch '+x+','+z+' '+JSON.stringify({expected,actual}));
  assert.equal(expected.kind,actual.kind);maxMismatch=Math.max(maxMismatch,difference);
  assert(!road.profile.waterAt(x,z,.1));ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const floor=ray.intersectObjects(ground,false)[0];
  assert(floor,'missing physical terrain');const clearance=expected.y-floor.point.y;
  assert(clearance>.02,'terrain piercing roadway '+x+','+z+' '+clearance);minClearance=Math.min(minClearance,clearance);checked++;
 }
 for(const path of road.paths)for(const p of path.filter((_,i)=>i%3===0)){
  const ground=groundAt(p);for(const off of [-4.5,-3.1,0,3.1,4.5]){
   const x=p.x+p.dz*off,z=p.z-p.dx*off;if(!road.sample(x,z)){assert(Math.abs(off)>3.4,'missing road');continue}sample(x,z,ground);
  }
 }
 for(const a of road.aprons){const ground=groundAt(a.center);for(const radius of [0,1.5,3,4.5,6.1])for(let i=0;i<24;i++){
  const t=i*Math.PI/12;sample(a.x+Math.cos(t)*radius,a.z+Math.sin(t)*radius,ground);
 }}
 const surfaceAt=(x,z)=>road.sample(x,z),arc=(cx,cz,r,first,last)=>Array.from({length:14},(_,i)=>{const a=first+(last-first)*i/13;return {x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r,slow:true}});
 function drive(start,targets){
  let s=safeGroundSpawn({...start,y:surfaceAt(start.x,start.z).y,exact:true},'car',{surfaceAt});assert(s);let now=0,n=0,hits=0,distance=0;
  while(now<220&&n<targets.length){const q=targets[n],dist=Math.hypot(q.x-s.x,q.z-s.z);if(dist<1.4){n++;continue}const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),old={x:s.x,z:s.z};const throttle=q.slow?(s.groundSpeed>2.8?-.25:.43):Math.abs(angle)>.32?.45:1;
   advanceGroundRide(s,{forward:throttle,turn:Math.max(-1,Math.min(1,angle*2.8))},1/60,{mode:'car',surfaceAt,nearestRoad:p=>road.nearestRoad(p),now});now+=1/60;distance+=Math.hypot(s.x-old.x,s.z-old.z);if(s.rideCollision)hits++;
  }
  assert.equal(n,targets.length,'drive did not reach all waypoints '+JSON.stringify({x:s.x,z:s.z,next:targets[n],hits}));assert.equal(hits,0);return {seconds:now,waypoints:n,distance,collisions:hits}
 }
 const perimeter=east.paths[0],cross=east.paths[1];
 const loopDrive=drive({x:232,z:-1195,yaw:Math.PI},[{x:232,z:-1194,slow:true},...arc(237,-1195,5,Math.PI,Math.PI/2),...perimeter.filter(p=>p.d>6&&p.d<perimeter.at(-1).d-6),...arc(237,-1125,5,-Math.PI/2,-Math.PI),{x:232,z:-1124,slow:true}]);
 const crossDrive=drive({x:316,z:-1190,yaw:-Math.PI/2},[{x:328,z:-1190,slow:true},...arc(331,-1185,5,-Math.PI/2,0),...cross.filter(p=>p.d>6&&p.d<cross.at(-1).d-6),...arc(331,-1135,5,0,Math.PI/2),{x:316,z:-1130,slow:true}]);
 console.log(JSON.stringify({network:road.stats,additional:east.stats,checked,junctionChecks,minClearance,maxMismatch,loopDrive,crossDrive}));
 stream.dispose();road.dispose();highway.dispose();original.dispose();
});
