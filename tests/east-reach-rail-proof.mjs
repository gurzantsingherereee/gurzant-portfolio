import assert from 'node:assert/strict';import * as T from 'three';import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';import {createContinentalHighway} from '../assets/drone/continental-highway.js';import {createCapitalNetwork} from '../assets/drone/capital-network.js';import {createCedarJunction} from '../assets/drone/cedar-junction.js';import {createArcadeExpressway} from '../assets/drone/arcade-expressway.js';import {planCountryCorridor,createCountryCorridor} from '../assets/drone/country-corridor.js';import {createRegionalShuttle,createSatelliteRail,createRegionalInterchange,combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';import {createEastRailCorridor} from '../assets/drone/east-rail-corridor.js';
const scene=new T.Scene(),b=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:b,lite:true}),hw=createContinentalHighway(scene,{terrain:createContinentalProfile(b,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground}),net=createCapitalNetwork(scene,{highway:hw}),cedar=createCedarJunction(scene,{base:net}),apex=createArcadeExpressway(scene,{base:cedar.profile,connector:hw}),base=apex?.profile||cedar.profile,country=createCountryCorridor(scene,{base,cedar}),profile=country.profile,road=(x,z)=>country.sample(x,z)||apex?.combinedSample(x,z)||cedar.sample(x,z)||hw.sample(x,z),solids=[...net.plots,...cedar.plots].map(q=>q.bounds);
const old=createRegionalShuttle(scene,{profile,roadSample:road,solidBounds:solids}),c=createSatelliteRail(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:old});assert(old&&c);

import {createEastReachCorridor} from '../assets/drone/east-reach-corridor.js';
import {createSandstoneDistricts} from '../assets/drone/sandstone-districts.js';
import {createMountainRail,mountainTrainState} from '../assets/drone/mountain-rail.js';
import {advanceWalk,pedestrianClear} from '../assets/drone/pedestrian.js';
const m=createMountainRail(scene,{profile,roadSample:road,roadSections:hw.sections,solidBounds:solids});assert(m);
const first=combineRegionalShuttles(combineRegionalShuttles(old,c),m),inter=createRegionalInterchange(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:first});assert(inter);
const existing=combineRegionalShuttles(first,inter),east=createEastRailCorridor(scene,{profile,roadSample:road,countryCorridor:country,existingShuttle:existing,solidBounds:solids});assert(east,'surveyed first east rail segment');

import {createSandstoneRail} from '../assets/drone/sandstone-rail.js';
const combined=combineRegionalShuttles(existing,east), t=Date.now(),eastReach=createEastReachCorridor(scene,{base:profile,existing:country}),sandstone=createSandstoneDistricts(scene,{profile:eastReach.profile,tier:'low'}),finalProfile=sandstone?.profile||eastReach.profile,finalRoad=(x,z)=>{const surfaces=[road(x,z),eastReach.sample(x,z),sandstone?.sample(x,z)].filter(Boolean);return surfaces.sort((a,b)=>b.y-a.y)[0]||null};
const onward=createSandstoneRail(scene,{profile:finalProfile,roadSample:finalRoad,countryCorridor:country,eastReach,existingShuttle:combined,solidBounds:solids});
console.log('onward',Date.now()-t,onward?.stats,onward?.plan?.stations,onward?.plan?.firstD,onward?.plan?.lastD,onward?.plan?.complete);
assert(onward);

import {createEastReachRail} from '../assets/drone/east-reach-rail.js';
import {planEastReachVillage} from '../assets/drone/east-reach-village-layout.js';
import {sampleCountryRailRows as at} from '../assets/drone/east-rail-corridor.js';
const prior=combineRegionalShuttles(combined,onward),village=planEastReachVillage(finalProfile,eastReach);assert(village);
const actualProfile=village.profile,actualRoad=(x,z)=>{const a=finalRoad(x,z),v=village.sample(x,z);return !a?v:!v?a:v.y>=a.y?v:a};
const started=Date.now(),extended=createEastReachRail(scene,{profile:actualProfile,roadSample:actualRoad,eastReach,existingShuttle:prior,solidBounds:[...solids,...village.solids]});
assert(extended);const plan=extended.plan,network=combineRegionalShuttles(prior,extended),[a,terminal]=extended.stations;console.log('Actual East Reach rail survey',JSON.stringify({length:plan.length,serviceLength:plan.serviceLength,travel:plan.travel,surveyMs:plan.surveyMs,attempts:plan.attempts,remaining:plan.roadDistanceRemaining,stations:plan.stations,probes:plan.probes,minRadius:1/plan.maxCurvature,maxSupport:plan.maxSupport}));
assert(plan.complete&&plan.length>69000&&plan.roadDistanceRemaining===300&&extended.stats.activeChunks===0);
const oldReserve=actualProfile.capitalDevelopmentNear;actualProfile.capitalDevelopmentNear=(x,z,r=0)=>!!oldReserve?.(x,z,r)||network.reserve(x,z,r);
const stream=createContinentalTerrain(scene,{profile:actualProfile,tier:'low'}),ray=new T.Raycaster();
let maxActive=0,maxTerrain=0,probes=0,minClear=Infinity,maxError=0,maxBytes=0,maxMeshes=0;
function rayY(x,z,meshes){ray.set(new T.Vector3(x,500,z),new T.Vector3(0,-1,0));return ray.intersectObjects(meshes,false)[0]?.point.y}
for(const p of plan.rows.filter((_,i)=>i%200===1).concat(plan.rows.at(-2))){
 extended.update(3,p);country.update(p);eastReach.update(p);stream.update(p);scene.updateMatrixWorld(true);
 maxActive=Math.max(maxActive,extended.stats.activeChunks);maxTerrain=Math.max(maxTerrain,stream.stats.loaded);maxBytes=Math.max(maxBytes,extended.stats.activeGeometryBytes);maxMeshes=Math.max(maxMeshes,extended.stats.activeRailMeshes);
 const rails=[],grounds=[];extended.root.traverse(o=>{if(o.name==='Actual continuous curved running rail')rails.push(o)});stream.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')grounds.push(o)});
 assert(rails.length>0);
 for(const off of [-3.92,-2.48,2.48,3.92]){const x=p.x+p.dz*off,z=p.z-p.dx*off,y=rayY(x,z,rails),g=rayY(x,z,grounds);
  assert(Number.isFinite(y)&&Number.isFinite(g),'actual streamed rail + ground '+JSON.stringify({p,x,z,y,g}));
  maxError=Math.max(maxError,Math.abs(y-(p.y+.232)));minClear=Math.min(minClear,y-g);assert(!actualRoad(x,z),'no overlap with physical highway/service/village');probes++;
 }
}
assert(maxActive<=9&&maxActive>0&&extended.stats.builtChunks>=146&&extended.stats.removedChunks>=137&&maxError<.025&&minClear>.45);
const floor=(x,z,opts={})=>{const w=network.walkSurface(x,z,opts);if(w)return w;const f=actualRoad(x,z)||{y:actualProfile.heightAt(x,z),kind:'ground'};return !Number.isFinite(opts.priorY)||Math.abs(f.y-opts.priorY+.025)<.5?f:null};
function walk(start,targets){let s={...start,y:start.y+.025,walking:true,rideMode:'walk',yaw:0,vx:0,vz:0},i=0,distance=0;for(let frame=0;frame<85000&&i<targets.length;frame++){const q=targets[i],d=Math.hypot(q.x-s.x,q.z-s.z);if(d<.23){i++;continue}const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),old={...s};advanceWalk(s,{forward:Math.abs(angle)<.28?.68:0,turn:Math.max(-1,Math.min(1,angle*3))},1/60,network.nearObstacles(s.x,s.z,3),floor);distance+=Math.hypot(s.x-old.x,s.z-old.z)}assert.equal(i,targets.length,'physical controller blocked '+JSON.stringify({i,s,next:targets[i]}));return {s,distance}}
const oldStation=onward.stations[1],oldRamp=onward.plan.approaches[1],newRamp=plan.approaches[0],far=plan.approaches[1];
const oldTie=country.nearest(oldRamp.start.x,oldRamp.start.z,10),junction=eastReach.sections[0],junctionTie=country.nearest(junction.x,junction.z,10),newTie=eastReach.nearest(newRamp.start.x,newRamp.start.z,10);assert(oldTie&&junctionTie&&newTie&&junctionTie.d>oldTie.d);
const roads=[];for(let d=oldTie.d;d<junctionTie.d;d+=2)roads.push(at(country.sections,d));roads.push(junction);for(let d=0;d<newTie.d;d+=2)roads.push(at(eastReach.sections,d));roads.push(at(eastReach.sections,newTie.d));
const transfer=[oldStation,...oldRamp.points.slice().reverse(),...roads,newRamp.start,...newRamp.points,a];
network.update(3,oldStation);
const walkTransfer=walk({...oldStation.arrival,y:oldStation.y},transfer);assert.equal(network.stationNear(walkTransfer.s)?.station.id,a.id);
const reverseTransfer=walk({...a.arrival,y:a.y},transfer.slice().reverse());assert.equal(network.stationNear(reverseTransfer.s)?.station.id,oldStation.id);
network.update(3,terminal);
const exit=walk({...terminal.arrival,y:terminal.y},far.points.slice().reverse());assert(Math.hypot(exit.s.x-far.start.x,exit.s.z-far.start.z)<.5);
const back=walk(far.start,[...far.points,terminal]);assert.equal(network.stationNear(back.s)?.station.id,terminal.id);
// Existing road continues physically to East Reach service junction. Verify
// foot travel reaches actual road endpoint, not a map-only destination.
const tie=eastReach.nearest(far.start.x,far.start.z,10);assert(tie);const toGateway=[];for(let d=tie.d;d<eastReach.length;d+=2)toGateway.push(at(eastReach.sections,d));toGateway.push(eastReach.sections.at(-1));
const gatewayWalk=walk(far.start,toGateway);assert(Math.hypot(gatewayWalk.s.x-eastReach.terminal.x,gatewayWalk.s.z-eastReach.terminal.z)<.5);
let minGap=Infinity,journeys=0;const axes=q=>[[q.dx,q.dz],[q.dz,-q.dx]],sep=(a,b)=>Math.max(...[...axes(a),...axes(b)].map(([x,z])=>Math.abs((a.x-b.x)*x+(a.z-b.z)*z)-[a,b].reduce((sum,q)=>sum+5.04*Math.abs(q.dx*x+q.dz*z)+1.20*Math.abs(q.dz*x-q.dx*z),0)));
for(let t=0;t<plan.period;t+=1.0){const a=mountainTrainState(plan,t,0),b=mountainTrainState(plan,t,1);minGap=Math.min(minGap,sep(a,b))}
assert(minGap>.25);
for(const [from,to] of [[a,terminal],[terminal,a]])for(let t=0;t<plan.period;t+=80.3){const j=network.planJourney(network.stationNear(from.arrival),to.id,t);assert(j);assert.equal(network.journeyPose(j,j.boardAt).train.door,1);const end=network.journeyPose(j,j.arriveAt);assert.equal(end.stage,'arrived');assert.equal(end.train.door,1);assert.equal(end.arrival,to.arrival);journeys++}
assert(!network.stationNear({...a.arrival,rideMode:'drone'}));assert(!network.planJourney(network.stationNear(oldStation.arrival),terminal.id,0));assert(!network.stationNear({...far.start,y:far.start.y+.025,rideMode:'walk',walking:true}));
console.log('PASS East Reach rail',JSON.stringify({length:plan.length,serviceLength:plan.serviceLength,travel:plan.travel,surveyMs:plan.surveyMs,attempts:plan.attempts,probes,maxError,minClear,maxActive,maxTerrain,maxBytes,maxMeshes,built:extended.stats.builtChunks,removed:extended.stats.removedChunks,walkTransfer:walkTransfer.distance,reverseTransfer:reverseTransfer.distance,exitWalk:exit.distance,returnWalk:back.distance,gatewayWalk:gatewayWalk.distance,minGap,journeys,remainingRoad:plan.roadDistanceRemaining,maxGrade:plan.maxGrade,maxSupport:plan.maxSupport,minRadius:1/plan.maxCurvature}));
stream.dispose();network.dispose();sandstone?.dispose();eastReach.dispose();country.dispose();apex?.dispose();cedar.dispose();net.dispose();hw.dispose();original.dispose();
