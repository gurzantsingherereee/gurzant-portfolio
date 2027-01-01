import {activateSandstoneEastThrough,planSandstoneEastThrough} from '../assets/drone/sandstone-east-through.js';import {southeastGeographyCandidate as capitalBayGeography,isProtectedSoutheastPhysical} from '../assets/drone/southeast-geography-candidate.js';import assert from 'node:assert/strict';import * as T from 'three';import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';import {createContinentalHighway} from '../assets/drone/continental-highway.js';import {createCapitalNetwork} from '../assets/drone/capital-network.js';import {createCedarJunction} from '../assets/drone/cedar-junction.js';import {createArcadeExpressway} from '../assets/drone/arcade-expressway.js';import {planCountryCorridor,createCountryCorridor} from '../assets/drone/country-corridor.js';import {createRegionalShuttle,createSatelliteRail,createRegionalInterchange,combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';import {createEastRailCorridor} from '../assets/drone/east-rail-corridor.js';
const scene=new T.Scene(),b=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:b,lite:true}),hw=createContinentalHighway(scene,{terrain:createContinentalProfile(b,{capitalGround:original.ground,capitalGrid:original.stats.grid,geography:capitalBayGeography}),groundMesh:original.ground}),net=createCapitalNetwork(scene,{highway:hw}),cedar=createCedarJunction(scene,{base:net}),apex=createArcadeExpressway(scene,{base:cedar.profile,connector:hw}),base=apex?.profile||cedar.profile,country=createCountryCorridor(scene,{base,cedar}),profile=country.profile,road=(x,z)=>country.sample(x,z)||apex?.combinedSample(x,z)||cedar.sample(x,z)||hw.sample(x,z),solids=[...net.plots,...cedar.plots].map(q=>q.bounds);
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


import {activateCedarThroughRail} from '../assets/drone/cedar-through-rail.js';import {regionalDisembarkPoint} from '../assets/drone/rail-travel.js';
const debug=[],opts={profile:actualProfile,roadSample:actualRoad,solidBounds:[...solids,...village.solids],debug};activateSandstoneEastThrough(network,opts);const line=network.sandstoneEastThrough;assert(line,JSON.stringify(debug));const merged=line.plan;assert(merged.length>96800&&merged.length<96810);assert.equal(merged.stations.length,4);assert(network.mapPaths.includes(merged.rows)&&!network.lines.includes(onward)&&!network.lines.includes(extended));activateCedarThroughRail(network,opts);assert(network.cedarThrough?.plan?.longConsist?.coachCount===3,'existing actual three-coach Cedar line preserved');assert.equal(network.planJourney(network.stationNear(network.cedarThrough.plan.stations.at(-1).arrival),merged.stations[0].id,0),null,'no fake cross-service Cedar ticket');console.log('JOIN survey',JSON.stringify({length:merged.length,join:merged.sandstoneEastJoin,travel:merged.multiStop.travel,period:merged.period}));

import {planCedarSandstoneNational,nationalEastCoachPose,NATIONAL_EAST_BODY} from '../assets/drone/cedar-sandstone-national.js';
const physicalDebug=[],proposal=planCedarSandstoneNational(network,{profile:actualProfile,roadSample:actualRoad,solidBounds:[...solids,...village.solids],debug:physicalDebug});assert(proposal, JSON.stringify(physicalDebug));assert(proposal.candidate&&!proposal.live);console.log('Actual inactive geometry candidate',JSON.stringify({physical:proposal.physical,length:proposal.length,stations:proposal.stations,platformRanges:proposal.platformRanges}));

import {planCapitalArchitecture} from '../assets/drone/capital-architecture.js';import {prepareCedarArchitecturePlots} from '../assets/drone/cedar-architecture.js';import {planCapitalRoadsidePolish} from '../assets/drone/capital-roadside-polish.js';import {createWestHarvestCorridor} from '../assets/drone/west-harvest-corridor.js';import {AIRFIELD_SPECS} from '../assets/drone/country-airfields.js';
import {surveyEastPassingTopology} from '../assets/drone/cedar-east-passing-survey.js';
import {surveyCedarThroughSidings,evaluateCedarStagingWindow} from '../assets/drone/cedar-through-staging-survey.js';
const cityPlan=planCapitalArchitecture([...net.plots,...prepareCedarArchitecturePlots(cedar.plots)],cedar.profile),roadside=planCapitalRoadsidePolish(net,cityPlan),localSolids=[...solids,...cityPlan.colliders,...roadside.solids];
const westCorridor=createWestHarvestCorridor(scene,{base:actualProfile,highway:hw});assert(westCorridor,'actual western route for all airport choices');
const airports=[];for(const s of AIRFIELD_SPECS){const route=s.route==='west'?westCorridor:eastReach;for(const [d,offset] of s.choices){const p=route.sections.reduce((a,b)=>Math.abs(a.d-d)<Math.abs(b.d-d)?a:b),sg=Math.sign(offset),x=p.x+p.dz*sg*Math.abs(offset),z=p.z-p.dx*sg*Math.abs(offset),radius=Math.hypot(s.length/2+30,s.halfW+Math.abs(offset)+30)+16;airports.push({id:s.id,x,z,radius,choice:[d,offset]});}}
const oldCedar=network.cedarThrough.plan,oldIdle=oldCedar.events.at(-1).arrive;console.log('Exact retained local timetable',JSON.stringify({travel:oldCedar.travel,events:oldCedar.events,period:oldCedar.period,headway:oldCedar.headway,idle:[oldIdle,oldCedar.period],idleLength:oldCedar.period-oldIdle,stations:oldCedar.stations,westConfig:oldCedar.west.plan.config}));
const report=surveyCedarThroughSidings(network,{profile:actualProfile,roadSample:actualRoad,solidBounds:localSolids,airports,protectedPhysical:isProtectedSoutheastPhysical});console.log('Through siding feasibility',JSON.stringify(report));const occupancy=evaluateCedarStagingWindow(report,network,proposal);console.log('Inactive local protected block occupancy',JSON.stringify(occupancy));const eastPassing=surveyEastPassingTopology(network,proposal,{profile:actualProfile,roadSample:actualRoad,solidBounds:localSolids,airports,protectedPhysical:isProtectedSoutheastPhysical});console.log('Inactive actual east schedule passing topology',JSON.stringify(eastPassing));
// All changed connector rows, approach points and terminal extension remain
// in the protected original physical geography and outside all possible
// airport parcel/access envelopes, a conservative superset of actual sites.
const oldSource=oldCedar.east.plan.rows,modified=proposal.rows.filter((p,i)=>i<oldSource.length&&Math.abs(p.y-oldSource[i].y)>1e-6||p.d>oldCedar.east.plan.length&&p.d<oldCedar.east.plan.length+100),check=[...modified,...proposal.approaches[1].points,...proposal.approaches[2].points,...proposal.rows.filter(p=>proposal.length-p.d<32)];let airportGap=Infinity,protectedCount=0;for(const p of check){assert(isProtectedSoutheastPhysical(p.x,p.z));protectedCount++;for(const a of airports)airportGap=Math.min(airportGap,Math.hypot(p.x-a.x,p.z-a.z)-a.radius-8);}assert(airportGap>0);console.log('Existing protected southeast route and airport candidate footprint clearance',JSON.stringify({airportChoices:airports.length,protectedCount,minimumGap:airportGap,airports}));
import {planCedarCoordinatedTimetable} from '../assets/drone/cedar-coordinated-timetable.js';
import {surveyEastBypassAccess} from '../assets/drone/cedar-east-bypass-access.js';
import {createInactiveEastBypasses,eastBypassCoachPose} from '../assets/drone/cedar-east-bypass-geometry.js';
import {createInactiveCedarSidings} from '../assets/drone/cedar-through-staging-geometry.js';
import {createInactiveRevisedCedarGeometry} from '../assets/drone/cedar-revised-local-geometry.js';
import {createInactiveThroughPassengerService,throughServiceWindows} from '../assets/drone/cedar-through-passenger-runtime.js';
import {cedarThroughTrainState} from '../assets/drone/cedar-through-rail.js';
const timed=planCedarCoordinatedTimetable(network,proposal,report,eastPassing,{alternateCycles:true});assert(timed.period===24000&&timed.tripCount===3);const eastLocal=network.sandstoneEastThrough.plan,oldWindows=JSON.stringify([network.cedarThrough.plan.events,eastLocal.multiStop.events]);
const access=surveyEastBypassAccess(network,proposal,eastPassing,{profile:actualProfile,roadSample:actualRoad,solidBounds:localSolids});assert(access.geometry?.west&&access.geometry?.east,JSON.stringify(access));const originMesh=createInactiveCedarSidings(scene,report,{profile:actualProfile,roadSample:actualRoad,solidBounds:localSolids}),eastMesh=createInactiveEastBypasses(scene,network,proposal,eastPassing,access,{profile:actualProfile,roadSample:actualRoad,solidBounds:localSolids}),revised=createInactiveRevisedCedarGeometry(scene,network,proposal,{profile:actualProfile,roadSample:actualRoad,solidBounds:localSolids});assert(originMesh?.root&&!originMesh.invalid);assert(eastMesh?.root&&!eastMesh.invalid);assert(revised?.root,JSON.stringify(revised));assert(network.cedarThrough.plan.east===revised.sourceLine&&network.cedarThrough.plan.east.root!==revised.root,'old local root may not be replaced during inactive proof');
const localOriginal=network.cedarThrough.plan,originalRoot=localOriginal.east.root,physicalFloor=(x,z,o,i)=>i===0?originMesh.walkSurface(x,z,o):[4,7].includes(i)?eastMesh.walkSurface(x,z,o):i===3?revised.line.walkSurface(x,z,o):network.walkSurface(x,z,o);
const service=createInactiveThroughPassengerService({timed,network,proposal,originMesh,eastMesh,physicalFloor,physicalReady:true});assert(service?.platforms?.length===2,JSON.stringify(service));assert(service.candidate&&!service.live);assert(!createInactiveThroughPassengerService({timed,network,proposal,originMesh,eastMesh,physicalFloor})?.stations,'physical-ready gate must fail closed');

// Continuous, ordinary-time rail-engine proof. Not a public-world controller,
// WebGL or real-device FPS test. The earlier fixture creates actual surveyed
// terrain, rails, platforms, source schedules and independent train meshes.
const visual=network.sandstoneEastThrough.createIndependentThroughConsists(scene);
assert(visual?.root&&visual.groups.every(x=>x.length===3));
const verifyRailFrame=(condition,label,detail)=>{if(!condition)throw Error(label+' '+JSON.stringify(detail));};
const local=network.cedarThrough.plan,eastern=network.sandstoneEastThrough.plan;
const dt=.13, origin=service.platforms[0][0], target=service.platforms[0][7];
const spot=service.stationNear(origin.arrival);
assert(spot?.station.id===origin.id);
assert.equal(service.stationNear({...origin.arrival,rideMode:'car'}),null);
const ticket=service.planJourney(spot,target.id,0);
assert(ticket&&ticket.trainId==='national-through-0');
const cal=service.calendar(ticket,0);
console.log('Actual engine ticket at clock zero, complete ordinary-time wait and journey',JSON.stringify({from:origin.id,to:target.id,calendar:cal,boardAt:ticket.boardAt,arriveAt:ticket.arriveAt,length:timed.paths[0].length}));
let waiting=0,aboard=0,frames=0,travelled=0,maxStep=0,minGap=Infinity,checks=0,blockedExits=0,previous=null,point=null,arrivedAt=null;
const dwellOrder=[],dwellFrames={},openFrames={};
const compare=(a,b,t,kind)=>{for(const p of a)for(const q of b){const gap=timed.gap(p,q);checks++;minGap=Math.min(minGap,gap);if(gap<.5)throw Error('actual sampled rolling stock clearance '+JSON.stringify({t,kind,gap,p,q}));}};
const clear=q=>pedestrianClear(q,[...[...localSolids,...village.solids].filter(b=>q.x>=b.minX-4&&q.x<=b.maxX+4&&q.z>=b.minZ-4&&q.z<=b.maxZ+4),...network.nearObstacles(q.x,q.z,4),...originMesh.nearObstacles(q.x,q.z,4),...eastMesh.nearObstacles(q.x,q.z,4)]);
// Clock starts at zero; even preboarding wait is advanced one ordinary step at
// a time. No fast-forward, no positioning a train at a destination, no resume.
for(let frame=0;frame<=Math.ceil((ticket.arriveAt+2)/dt);frame++){
 const t=frame*dt,pose=service.journeyPose(ticket,t);frames++;
 if(pose.stage==='waiting'){waiting++;assert(!aboard);continue;}
 const train=pose.train;aboard++;
 verifyRailFrame(train.trainId===ticket.trainId&&train.coaches.length===3,'same physical consist',{t,trainId:train.trainId});
 if(aboard===1)verifyRailFrame(train.dwell&&train.station===0&&train.door>=.2,'board at actual open departure platform',{t,train});
 const c=train.coaches[1];
 if(previous){const step=Math.hypot(c.x-previous.x,c.z-previous.z);verifyRailFrame(step<25,'actual continuous train movement',{t,step});travelled+=step;maxStep=Math.max(maxStep,step);}
 previous=c;
 if(train.dwell&&train.station!==null){if(dwellOrder.at(-1)!==train.station)dwellOrder.push(train.station);dwellFrames[train.station]=(dwellFrames[train.station]||0)+1;if(train.door>=.2)openFrames[train.station]=(openFrames[train.station]||0)+1;}
 if(!train.dwell){verifyRailFrame(service.disembark(ticket,pose,{requested:true,clear})===null,'moving exit rejected',{t});blockedExits++;}
 // Compare all actual sampled adjacent stock, including original and revised
 // Cedar local rolling stock. No extra overlapping trains are inserted.
 const current=timed.state(0,t).coaches,other=timed.state(1,t).coaches;
 compare(current,other,t,'other through');
 for(let lane=0;lane<2;lane++){
   compare(current,cedarThroughTrainState(local,t,lane).coaches,t,'original Cedar');
   compare(current,revised.localSampler(t,lane).coaches,t,'revised Cedar');
   compare(current,[{...mountainTrainState(eastern,t,lane),half:5,width:1.16}],t,'eastern stock');
 }
 // This drives the actual independent Three.js groups each ordinary step;
 // public world renderer, NPCs, terrain streaming and DOM are deliberately absent.
 visual.update(t,train,service.trainState);
 for(let i=0;i<3;i++){const g=visual.groups[0][i].group,p=train.coaches[i];verifyRailFrame(g.visible&&g.userData.cedarTrainId===train.trainId&&Math.hypot(g.position.x-p.x,g.position.y-p.y,g.position.z-p.z)<1e-7,'physical coach matrix',{t,i});}
 if(aboard%1000===0)console.log('Actual continuous rail-only clock checkpoint',JSON.stringify({t,frames,waiting,aboard,trainId:train.trainId,travelled,maxStep,minGap,dwellOrder,openFrames}));
 if(pose.stage==='arrived'){network.update(t,train);point=service.disembark(ticket,pose,{clear});verifyRailFrame(point&&service.stationNear(point)?.station.id===target.id,'actual clear terminal exit',{t,point,train});arrivedAt=t;break;}
}
assert(point&&arrivedAt!==null,'continuous ride never reached terminal');
assert.deepEqual(dwellOrder,[0,1,2,3,4,5,6,7]);
assert([0,1,2,3,4,5,6,7].every(i=>dwellFrames[i]>0&&openFrames[i]>0));
assert(travelled>98800&&travelled<99100&&blockedExits>0&&minGap>=.5);
console.log('PASS continuous rail-engine ordinary-time same-train ride and clear arrival; NOT public world/controller/FPS verification',JSON.stringify({dt,frames,waiting,aboard,trainId:ticket.trainId,travelled,maxStep,minGap,checks,blockedExits,dwellOrder,dwellFrames,openFrames,arrivedAt,point,durationWallMs:Date.now()-started,memory:process.memoryUsage()}));
visual.dispose();revised.dispose();eastMesh.dispose();originMesh.dispose();network.dispose();westCorridor.dispose();
