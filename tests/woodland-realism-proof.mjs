import assert from 'node:assert/strict';import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';import {CONTINENT_DESTINATIONS} from '../assets/drone/continent-zoning.js';
import {WOODLAND_SWIM_SITE} from '../assets/drone/regional-swim-site.js';import {advanceWalk,pedestrianClear} from '../assets/drone/pedestrian.js';import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';import {advance} from '../assets/drone/flight.js';import {createContinentalLife} from '../assets/drone/continental-life.js';
const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),scene=new T.Scene(),stream=createContinentalTerrain(scene,{profile,tier:'low'});
const d=CONTINENT_DESTINATIONS.find(s=>s.id==='deepwood'),lake={x:WOODLAND_SWIM_SITE.x,z:WOODLAND_SWIM_SITE.z+70};
const floor=(x,z,o)=>profile.surfaceAt(x,z,typeof o==='number'?{priorY:o}:o||{});let frame=0;
function settle(p,n=55){for(let i=0;i<n;i++){stream.prepare(p,{frameToken:++frame});stream.update(p,{frameToken:frame});}}
for(const location of [d,lake]){
 const p={...location,y:profile.heightAt(location.x,location.z)+2};settle(p);const planned=stream.nearPlannedObstacles(p.x,p.z,64);assert(planned.length>55);let max=0;for(const b of planned){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;assert(!profile.waterAt(x,z,.5));max=Math.max(max,Math.abs(b.minY-profile.heightAt(x,z)));}assert(max<.04);
 const low=stream.stats.visibleForest;assert(low.woodlandSecondSlots>20&&low.draws<=24&&low.triangles<120000);
 const ids=stream.nearPlannedObstacles(p.x,p.z,18).map(b=>b.id).sort();stream.setTier('high');settle(p);const high=stream.stats.visibleForest;assert.deepEqual(ids,stream.nearPlannedObstacles(p.x,p.z,18).map(b=>b.id).sort());assert(high.draws<=25&&high.triangles<180000);stream.setTier('low');settle(p);
 // Find a genuine open 25 m woodland clearing corridor, rather than
 // teleporting through a tree or using fake obstacles.
 function clearLine(x,z,yaw,length,width){for(let s=0;s<=length;s+=1){const xx=x-Math.sin(yaw)*s,zz=z-Math.cos(yaw)*s;if(!floor(xx,zz)||profile.waterAt(xx,zz,width)||stream.nearPlannedObstacles(xx,zz,width).length)return false;}return true;}
 let route=null;outer:for(let z=p.z-12;z<=p.z+12;z+=3)for(let x=p.x-12;x<=p.x+12;x+=3)for(let yaw=0;yaw<Math.PI*2;yaw+=Math.PI/8)if(clearLine(x,z,yaw,28,2.5)){route={x,z,yaw};break outer;}
 assert(route,'surveyed physical 28 m path through woodland');let walker={...route,y:profile.heightAt(route.x,route.z)+.025,vx:0,vz:0};for(let i=0;i<65;i++){advanceWalk(walker,{forward:1},.1,stream.nearObstacles(walker.x,walker.z,8),floor);assert(pedestrianClear(walker,stream.nearObstacles(walker.x,walker.z,8)));}const walk=Math.hypot(walker.x-route.x,walker.z-route.z);assert(walk>12);
 const ride=safeGroundSpawn({...route,y:profile.heightAt(route.x,route.z),exact:true},'jeep',{surfaceAt:floor,staticBoxes:stream.nearObstacles(route.x,route.z,8)});assert(ride);let impacts=0;for(let i=0;i<135;i++){advanceGroundRide(ride,{forward:.42},1/60,{mode:'jeep',surfaceAt:floor,staticBoxes:stream.nearObstacles(ride.x,ride.z,12),now:i/60});if(ride.rideCollision)impacts++;}const driven=Math.hypot(ride.x-route.x,ride.z-route.z);assert(driven>2&&impacts===0);
 const drone={...route,y:32,height:32,vx:0,vz:0,vy:0,roll:0,pitch:0};for(let i=0;i<120;i++)advance(drone,{forward:1,speed:20},1/60,{minX:-1e6,maxX:1e6,far:-1e6,near:1e6,low:2.6,high:100});const flight=profile.placeFlight({...drone,y:profile.heightAt(drone.x,drone.z)+32,height:profile.heightAt(drone.x,drone.z)+32});settle(flight,20);assert(stream.stats.visibleForest.near===0&&stream.stats.visibleForest.under===0);
 const wildlife=createContinentalLife(scene,{terrain:profile,terrainLayer:stream,tier:'low'});wildlife.update(p,0,{heightAboveGround:0});const animals={...wildlife.stats};assert(animals.birds>0);wildlife.dispose();
 console.log(JSON.stringify({location:location.name||'Woodland south bank dry approach',plannedTreesWithin64:planned.length,maxRootError:max,low,high,walk,driven,impacts,flight:Math.hypot(drone.x-route.x,drone.z-route.z),aerial:stream.stats.visibleForest,animals}));
}
stream.dispose();
