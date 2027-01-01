// Direct controller and actual generated game terrain/road mesh proof.
// No new game geometry, speed override or fake floor.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createArcadeExpressway} from '../assets/drone/arcade-expressway.js';
import {createCountryCorridor} from '../assets/drone/country-corridor.js';
import {createWestHarvestCorridor} from '../assets/drone/west-harvest-corridor.js';
import {advanceGroundRide,groundShape,safeGroundSpawn,NORMAL_HIGHWAY_CAPS} from '../assets/drone/manual-traffic.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
const scene=new T.Scene(),profile=createOrganicTerrainProfile(ORGANIC_CITY),terrain=createOrganicTerrain(scene,ORGANIC_CITY,{profile,lite:true});
const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(profile,{capitalGround:terrain.ground,capitalGrid:terrain.stats.grid}),groundMesh:terrain.ground});
const capital=createCapitalNetwork(scene,{highway}),cedar=createCedarJunction(scene,{base:capital}),apex=createArcadeExpressway(scene,{base:cedar.profile,connector:highway}),corridor=createCountryCorridor(scene,{base:apex.profile,cedar});
assert(apex&&corridor,'planned physical network unavailable');
const sampler=createRoadSurfaceSampler(scene),results=[];
function run({route,mode,start,expected,seconds=28,dir}){
 const surfaceAt=(x,z,h)=>{const q=route.sample(x,z);return q&&(!Number.isFinite(h)||Math.abs(h-q.y)<.42)?q:null};
 const s=safeGroundSpawn({...start,y:route.sample(start.x,start.z).y,exact:true},mode,{surfaceAt});assert(s);
 let peak=0,total=0,maxMeshError=0,checks=0;
 const options={mode,surfaceAt,nearestRoad:p=>route.nearestRoad(p,{highwayAssist:true}),freeRoamHighSpeed:true,weather:'clear'};
 for(let f=0;f<60*seconds;f++){
  const old={x:s.x,z:s.z};
  advanceGroundRide(s,{forward:1,turn:0,boost:false},1/60,{...options,staticBoxes:route.nearObstacles?.(s.x,s.z,18)||[]});
  total+=Math.hypot(s.x-old.x,s.z-old.z);peak=Math.max(peak,s.groundSpeed);
  assert(!s.rideCollision&&route.sample(s.x,s.z),'departed physical asphalt');
  if(f%120===0){
   route.update?.(s);scene.updateMatrixWorld(true);
   const actualSampler=route===apex?sampler:createRoadSurfaceSampler(scene),mesh=actualSampler.sampleLayers(s.x,s.z).filter(q=>Math.abs(q.y-(s.y-.1))<.14)[0];
   assert(mesh,'no rendered pavement for controller');
   maxMeshError=Math.max(maxMeshError,Math.abs(mesh.y-(s.y-.1)));checks++;
  }
 }
 assert(Math.abs(peak-expected)<.02,JSON.stringify({mode,dir,peak,expected,s}));
 assert(total>150,mode+' no real motion');
 results.push({route:route===apex?'apex':'cedar-sandstone',mode,dir,peakKmh:peak*3.6,distance:total,meshChecks:checks,maxMeshError});
}
for(const dir of [1,-1])for(const mode of ['car','bike','jeep','dirtbike','cycle']){
 const start={x:apex.x-dir*5,z:apex.z0-(dir===1?125:3875),yaw:dir===1?0:Math.PI};
 run({route:apex,mode,start,expected:NORMAL_HIGHWAY_CAPS.apex[mode]??groundShape(mode).max,dir});
}
const mid=corridor.sections.find(p=>p.d>9000);
for(const dir of [1,-1]){
 const start={x:mid.x+mid.dz*2*dir,z:mid.z-mid.dx*2*dir,yaw:Math.atan2(-mid.dx,-mid.dz)+(dir===1?0:Math.PI)};
 run({route:corridor,mode:'car',start,expected:230/3.6,dir});
}
console.log(JSON.stringify({actualTerrainNoBoost:results}));

// Same true surveyed westward at-grade crossing that switched the real
// player's highest road owner. Confirm its physical pavement and the
// speed envelope before, through, and after the junction in both directions.
const west=createWestHarvestCorridor(scene,{base:corridor.profile,highway});assert(west);
const junctions=apex.setCrossingRoads([west]);assert(junctions.length===1,JSON.stringify(junctions));
const junction=junctions[0];assert(junction.overlapSamples>0&&junction.maxDelta<.25);
const highest=(x,z)=>{const a=apex.sample(x,z),b=west.sample(x,z);return !a?b:!b?a:b.y>a.y?b:a;};
const crossingResults=[];
for(const dir of [1,-1]){
 const d0=dir===1?junction.start-800:junction.end+800,goal=dir===1?junction.end+800:junction.start-800,x=apex.x-dir*5,z=apex.z0-d0;
 const s=safeGroundSpawn({x,z,y:highest(x,z).y,yaw:dir===1?0:Math.PI,exact:true},'car',{surfaceAt:highest});assert(s);
 let frames=0,peak=0,peakAfter=0,crossPeak=0,ownerChanges=0,prev=0,meshChecks=0;const rules=[];
 while(dir*(apex.z0-s.z-goal)<0&&frames++<10000){
  advanceGroundRide(s,{forward:1,boost:false},1/60,{mode:'car',surfaceAt:highest,nearestRoad:p=>west.nearestRoad(p)||apex.nearestRoad(p),freeRoamHighSpeed:true,onRule:r=>rules.push(r)});
  const d=apex.z0-s.z;
  if(dir*(d-(junction.start+junction.end)/2)<0)peak=Math.max(peak,s.groundSpeed);else peakAfter=Math.max(peakAfter,s.groundSpeed);
  if(d>=junction.start&&d<=junction.end)crossPeak=Math.max(crossPeak,s.groundSpeed);
  const physical=highest(s.x,s.z);assert(physical&&!s.rideCollision);if(physical.route==='north-west-harvest-approach')ownerChanges++;
  assert(!(prev>5&&s.groundSpeed===0));prev=s.groundSpeed;
  if(d>=junction.start&&d<=junction.end&&frames%6===0){
   west.update(s);scene.updateMatrixWorld(true);
   const q=createRoadSurfaceSampler(scene).sampleLayers(s.x,s.z).filter(q=>Math.abs(q.y-physical.y)<.01)[0];
   assert(q,'actual highest owner road has no rendered pavement');meshChecks++;
  }
 }
 assert(frames<10000&&ownerChanges>0&&meshChecks>0&&!rules.includes('speedway-end'),JSON.stringify({dir,frames,ownerChanges,meshChecks,rules}));
 assert(peak>55&&peakAfter>55&&crossPeak<=groundShape('car').max+.01);
 crossingResults.push({dir,peakKmh:peak*3.6,peakAfterKmh:peakAfter*3.6,junctionKmh:crossPeak*3.6,ownerChanges,meshChecks});
}
console.log(JSON.stringify({actualApexWestJunction:junction,crossingResults}));
