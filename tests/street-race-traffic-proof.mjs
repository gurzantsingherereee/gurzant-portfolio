// Live lane-controller coexistence on real road geometry. Real Rapier sweep
// and real ordinary fleet spawn/junction rules. Not a physical-device FPS test.
import assert from 'node:assert/strict';
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';
import {ORGANIC_CITY,organicWidthAt} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {buildOrganicLaneNetwork,createOrganicTraffic,vehicleSpec,vehicleOverlap} from '../assets/drone/planning/organic-lane-network.js';
import {createOrganicRoads} from '../assets/drone/planning/organic-roads.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {groundShape,resolveGroundRideSurface,makeGroundColliderIndex} from '../assets/drone/manual-traffic.js';
import {createRapierCollisionAdapter} from '../assets/drone/rapier-collision.js';
import {buildStreetRaceCourse,createStreetRace,streetRaceTestInput} from '../assets/drone/street-race.js';
import {LIMITS} from '../assets/drone/flight.js';
import b from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
const terrain=createOrganicTerrainProfile(ORGANIC_CITY),cache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url)))),net=buildOrganicLaneNetwork(ORGANIC_CITY,{widthAt:organicWidthAt,busBays:b.busBays,isPaved:q=>!terrain.waterAt(q.x,q.z)||q.y>=terrain.waterAt(q.x,q.z).level+.42,cacheValidation:terrain.cfg,cache}),course=buildStreetRaceCourse(net);
const mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow'].map(k=>[k,new T.MeshStandardMaterial()])),scene=new T.Scene(),roads=createOrganicRoads(scene,ORGANIC_CITY,mats,[],{lite:true,busBays:b.busBays,terrain}),sampler=createRoadSurfaceSampler(scene),index=makeGroundColliderIndex();index.sync(roads.colliders);
const physics=await createRapierCollisionAdapter(),surfaceAt=(x,z,y)=>resolveGroundRideSurface(x,z,y,{surface:sampler,terrain,bounds:LIMITS}),nearbyStatic=(s,r)=>[...index.nearby(s,r)],ambient=createOrganicTraffic(net,{maxVehicles:16,lite:true,seed:981});
let interactions=0,impacts=0,ordinary=0,clear=0;const race=createStreetRace(course,{laps:1,surfaceAt,nearbyStatic,physics,trafficAt:p=>ambient.vehicles.filter(v=>v.active&&Math.hypot(v.pose.x-p.x,v.pose.z-p.z)<16).map(v=>({id:v.id,kind:'vehicle',pose:v.pose,shape:vehicleSpec(v.type)})),signalAllows:ambient.manualSignalAllows,onImpact:e=>{impacts++;const other=ambient.vehicles.find(v=>v.id===e.other?.id);if(other){other.speed=0;other.wait=Math.max(other.wait,1);other.pose={...other.pose,velocity:0}}}});
assert(race.restart());let hint=course.start-18;
for(let i=0;i<600;i++){
 const p=race.player,obstacles=[...race.externalTraffic(),{x:p.x,y:p.y-.1,z:p.z,yaw:p.yaw,visible:true,footprint:groundShape('car')}];
 ambient.update(p,.1,i*.1,null,obstacles);
 const s=streetRaceTestInput(course,p,0,hint,.7);hint=s.along;race.step(.1,s.input);
 const owned=[...race.externalTraffic(),{x:p.x,y:p.y-.1,z:p.z,yaw:p.yaw,visible:true,footprint:groundShape('car')}];
 for(const v of ambient.vehicles){if(!v.active)continue;ordinary++;for(const q of owned){if(Math.hypot(q.x-v.pose.x,q.z-v.pose.z)>12)continue;interactions++;
  // vehicleOverlap includes +.13m safety inflation. Validate printed body
  // volumes with a slightly contracted envelope to distinguish safe close
  // stopping from actual interpenetration.
  const a=vehicleSpec(v.type),h=q.footprint;assert(!vehicleOverlap(v.pose,q,{...a,w:a.w-.15,l:a.l-.15},{...h,w:h.w-.15,l:h.l-.15}),'visible ordinary car intersects race car body');clear++;
 }}
}
const result=race.snapshot();assert(interactions>0,'ambient traffic never actually near race cars');assert(ordinary>600,'ordinary fleet absent');assert(result.ranking.some(c=>c.checkpoint>2),'race did not progress with actual ordinary traffic');console.log(JSON.stringify({runtime:'actual cached lane graph, authored road meshes, real Rapier, ordinary AI traffic',duration:60,ordinaryPoseSamples:ordinary,nearbyRaceTrafficInteractions:interactions,clearBodyChecks:clear,impacts,ranking:result.ranking,physicalFPS:'not measured',rapier:physics.stats}));race.cancel();ambient.reset();physics.dispose();roads.dispose();for(const m of Object.values(mats))m.dispose();
