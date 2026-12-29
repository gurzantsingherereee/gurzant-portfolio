// Actual approved generated Three road surfaces, surveyed static lots and
// Rapier adapter; no browser/GPU claim. The recovery planner uses the same
// runtime surface resolver and safeGroundSpawn as normal driving.
import fs from 'node:fs';import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';import * as T from 'three';
import {ORGANIC_CITY,organicWidthAt} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createOrganicRoads} from '../assets/drone/planning/organic-roads.js';
import {createOrganicBusBays} from '../assets/drone/organic-bus-bays.js';
import {buildOrganicLaneNetwork,sampleLane} from '../assets/drone/planning/organic-lane-network.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {makeGroundColliderIndex,resolveGroundRideSurface,safeGroundSpawn,RIDE_SHAPES,applyRideDamage} from '../assets/drone/manual-traffic.js';
import {createRapierCollisionAdapter} from '../assets/drone/rapier-collision.js';
import {planRideRecovery} from '../assets/drone/ride-recovery.js';
import busData from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
import parcelData from '../assets/drone/planning/organic-architecture-data.json' with {type:'json'};
import backlotData from '../assets/drone/planning/organic-backlot-data.json' with {type:'json'};
import metroProtected from '../assets/drone/planning/metro-station-ground-protected.json' with {type:'json'};
import {LIMITS} from '../assets/drone/flight.js';
const physics=await createRapierCollisionAdapter(),terrain=createOrganicTerrainProfile(ORGANIC_CITY,{plots:[...parcelData.lots,...backlotData.lots].map(l=>({...l.bounds,y:l.building.y})),protectedBounds:[...parcelData.fixed,...metroProtected]});
const cache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const net=buildOrganicLaneNetwork(ORGANIC_CITY,{widthAt:organicWidthAt,busBays:busData.busBays,isPaved:p=>{const w=terrain.waterAt(p.x,p.z);return!w||p.y>=w.level+.42},cacheValidation:terrain.cfg,cache});
const mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow'].map(k=>[k,new T.MeshStandardMaterial()])),scene=new T.Scene(),boxes=[];
const roads=createOrganicRoads(scene,ORGANIC_CITY,mats,boxes,{lite:true,busBays:busData.busBays,terrain}),bays=createOrganicBusBays(scene,busData.busBays,{asphalt:mats.asphalt,paving:mats.concrete}),sampler=createRoadSurfaceSampler(scene),index=makeGroundColliderIndex();
const allBoxes=[...boxes,...parcelData.colliders,...backlotData.lots.map(l=>l.bounds),...parcelData.fixed,...metroProtected];index.sync(allBoxes.filter(b=>[b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ].every(Number.isFinite)));
const surfaceAt=(x,z,y)=>resolveGroundRideSurface(x,z,y,{surface:sampler,terrain,bounds:LIMITS});
const ctx={physics,surfaceAt,nearbyBoxes:p=>[...index.nearby(p,15)],trafficAt:()=>[],nearestRoad:p=>net.closestLane(p,{levelAware:true,priorY:p.y-.1,maxDistance:4})};
const attempts=[],routes=['east-access-north','east-access-south','north-access-east','west-access-south','south-access-west','ring-east','existing-downtown-river-bridge','organic-downtown-west-ramp'];
for(const id of routes){
 const lane=net.lanes.filter(l=>l.roadId===id&&l.path.length>9).sort((a,b)=>b.path.length-a.path.length)[0];if(!lane)continue;
 for(const mode of ['car','bike','cycle']){
  let success=null;for(const f of [.45,.55,.32,.68]){const q=sampleLane(lane.path,lane.path.length*f),start=safeGroundSpawn({...q,exact:true},mode,{surfaceAt,staticBoxes:ctx.nearbyBoxes(q)});if(!start)continue;
   const p={...start,rideDamage:applyRideDamage(null,'front',5)},before=structuredClone(p),result=planRideRecovery(p,ctx);
   if(!result.ok)continue;assert.deepEqual(p,before);assert.deepEqual(result.pose.rideDamage,p.rideDamage);assert(result.distance<=4);
   for(const q of result.path)assert(Math.abs(q.y-.1-surfaceAt(q.x,q.z,q.y-.1).y)<.20);
   const flip=planRideRecovery({...p,roll:Math.PI/2},{...ctx,reason:'flip'});
   success={road:id,mode,distance:result.distance,height:p.y,steps:result.path.length,flip:flip.ok};break;
  }assert(success,'no physically valid recovery sample '+id+' '+mode);attempts.push(success);
 }
}
assert(attempts.length>=18);assert(attempts.some(a=>a.height>4.0));assert(attempts.every(a=>a.distance>0&&a.distance<=4));assert(attempts.filter(a=>a.flip).length>=12);
const water={x:-285,y:-.25,z:82,yaw:Math.PI/2,rideMode:'car',groundSpeed:0,vx:0,vz:0};assert.equal(planRideRecovery(water,ctx).reason,'unsafe-current-position');
console.log(JSON.stringify({actualRoadTriangles:sampler.count,sourceRoutes:net.roads.length,attempts,rapier:physics.stats,waterRejected:true,physicalDeviceFPS:'not measured'}));physics.dispose();roads.dispose();bays.dispose();
