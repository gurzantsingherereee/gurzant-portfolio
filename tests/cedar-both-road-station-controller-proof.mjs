import {buildInactiveDedicatedPlatforms} from '../assets/drone/cedar-dedicated-platforms-review.js';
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


// Grade-constrained directional reconnaissance on actual terrain.
// No terrain edits, no road crossings, no fabricated mesh. Independent offsets,
// vertical support envelope and a smooth profile. 1m longitudinal samples,
// 4m full-width footprint; geometry checks retain all existing roads/rail.

import {createInactiveDedicatedCedarPilot} from '../assets/drone/cedar-dedicated-pilot-review.js';
const pilot=createInactiveDedicatedCedarPilot(scene,{timed,actualProfile,actualRoad,airports,network,originMesh,eastMesh,revised,localSolids,village,oldCedar,service,localOriginal});
assert(pilot?.candidate&&!pilot.live&&pilot.lanes.length===2&&pilot.root.parent===scene);assert(pilot.evidence[0].trusses[0].length===97.5&&pilot.evidence[0].meshHits===1380&&pilot.evidence[1].meshHits===1380,'native exact pilot regression');

assert.equal(pilot.stationLevels.length,4);const proof=[];for(const s of pilot.stationLevels){const lane=pilot.lanes.find(q=>q.lane===s.lane);let grade=0,blocked=0,probes=0,minSupport=Infinity,maxSupport=0;
 for(let d=s.lo;d<=s.hi;d+=.25){const p=lane.atArc(d);const n=lane.atArc(Math.min(s.hi,d+.25));grade=Math.max(grade,Math.abs(n.y-p.y)/Math.max(.000001,Math.hypot(n.x-p.x,n.z-p.z)));
 for(const o of [-3.8,-3.1,-2.25,-1.56,1.56,2.25,3.1,3.8]){const x=p.x+p.dz*o,z=p.z-p.dx*o,y=p.y+.91,h=actualProfile.heightAt(x,z),r=pilot.clearanceReason(x,z,p.y);if(r||actualRoad(x,z)||actualProfile.waterAt(x,z,.25))blocked++;minSupport=Math.min(minSupport,y-h);maxSupport=Math.max(maxSupport,y-h);probes++;}}
 assert(grade<=.015001,'station boarding slope exceeds 1.5 percent');assert.equal(blocked,0,'station deck footprint obstruction');proof.push({...s,grade,blocked,probes,minSupport,maxSupport});}
console.log('PASS FOUR BOUNDED GRADE DEDICATED STATION FOOTPRINTS',JSON.stringify(proof));const platforms=buildInactiveDedicatedPlatforms(pilot,{profile:actualProfile,roadSample:actualRoad});assert(platforms.candidate&&!platforms.live&&!platforms.accessConnected&&platforms.platforms.length===4);console.log('PASS FOUR PHYSICAL LEVEL PASSENGER PLATFORMS',JSON.stringify(platforms.evidence));// Reuse only the previously verified 120.875m west ramp alignment, recorded from
// the exact roadside survey, and revalidate every native surface/clearance below.
// The full search fixture is retained separately on this review branch.
const accessSurvey=(await import('./cedar-reviewed-west-ramp-waypoints.json')).default;
const {buildInactiveRoadsideRamp}=await import('../assets/drone/cedar-dedicated-roadside-ramp.js');const ramp=buildInactiveRoadsideRamp(pilot,platforms,accessSurvey,{profile:actualProfile,roadSample:actualRoad,network,originMesh,eastMesh,revised,localSolids,airports});assert(!ramp.live&&!ramp.accessConnected&&ramp.evidence.hits>700);console.log('PASS INACTIVE PHYSICAL ROADSIDE RAMP',JSON.stringify(ramp.evidence));
for(const p of platforms.platforms){const lane=pilot.lanes.find(l=>l.lane===p.lane);const q=lane.atArc(p.s.mid);console.log('PLATFORM',JSON.stringify({lane:p.lane,mid:p.s.mid,ends:p.ends,outer:p.outer,center:q,sign:p.sign}));}
console.log('STATIONS',JSON.stringify(network.stations.filter(q=>/East Gardens transfer|East Country/i.test(q.name))));
console.log('WALKS',JSON.stringify(network.mapWalks?.map(p=>({n:p.length,a:p[0],b:p.at(-1)}))));
const {surveyDedicatedFootbridges}=await import('../assets/drone/cedar-dedicated-footbridge-survey.js');
const footbridge=surveyDedicatedFootbridges(pilot,platforms,{profile:actualProfile,roadSample:actualRoad,network,originMesh,eastMesh,revised,localSolids,airports});
console.log('GRADE SEPARATED FOOTBRIDGE RECONNAISSANCE',JSON.stringify(footbridge));
assert(footbridge.candidate&&!footbridge.live&&!footbridge.accessConnected);
assert(footbridge.results.every(r=>r.candidates.every(n=>n===40)&&r.best.minTrack>=4.5&&r.best.water===0));
assert(footbridge.results[0].best.L>44&&footbridge.results[0].best.L<45);
assert(footbridge.results[1].best.L>89&&footbridge.results[1].best.L<90);
const openings=footbridge.results.flatMap(r=>[r.best.a,r.best.b].map(t=>({lane:t.lane,arc:t.arc,halfWidth:.87})));
platforms.dispose();
const openPlatforms=buildInactiveDedicatedPlatforms(pilot,{profile:actualProfile,roadSample:actualRoad,accessOpenings:openings});
const {buildInactiveDedicatedFootbridges}=await import('../assets/drone/cedar-dedicated-footbridge-review.js');
const native=buildInactiveDedicatedFootbridges(pilot,openPlatforms,footbridge);assert(native.towers.length===4&&native.bridges.length===2&&!native.live&&!native.accessConnected);
let deckRays=0,doorRays=0,liftRays=0,seams=0,maximumError=0,railSoffitRays=0,roadSoffitRays=0,minRailGap=Infinity,minRoadGap=Infinity;
function near(v,y,label,tol=.018){assert(v!==null&&Math.abs(v-y)<tol,label+' '+JSON.stringify({v,y}));maximumError=Math.max(maximumError,Math.abs(v-y))}
for(const b of native.bridges){
 for(let i=1;i<b.rows.length;i++){
  const a=b.rows[i-1],c=b.rows[i];
  for(let t=.05;t<1;t+=.1)for(const f of [.1,.3,.5,.7,.9]){
   const x=(a.left.x+(c.left.x-a.left.x)*t)*(1-f)+(a.right.x+(c.right.x-a.right.x)*t)*f,z=(a.left.z+(c.left.z-a.left.z)*t)*(1-f)+(a.right.z+(c.right.z-a.right.z)*t)*f;
   near(native.floor(b.walkDeck,x,z,b.deckHeight),b.deckHeight,'full-width native bridge');deckRays++;
  }
 }
}
const ray=new T.Raycaster();
for(const b of native.bridges){
 for(const row of pilot.lanes.flatMap(l=>l.rows)){
  if(Math.hypot(row.x-b.a.site.anchor.x,row.z-b.a.site.anchor.z)>b.length+5)continue;
  ray.set(new T.Vector3(row.x,row.y,row.z),new T.Vector3(0,1,0));const hit=ray.intersectObject(b.underside,false)[0];
  if(hit){minRailGap=Math.min(minRailGap,hit.point.y-row.y);assert(hit.point.y-row.y>=4.49,'native bridge underside track clearance');railSoffitRays++}
 }
 for(let i=1;i<b.rows.length;i++)for(let t=.05;t<1;t+=.1)for(const f of [.12,.5,.88]){
  const a=b.rows[i-1],c=b.rows[i],x=(a.left.x+(c.left.x-a.left.x)*t)*(1-f)+(a.right.x+(c.right.x-a.right.x)*t)*f,z=(a.left.z+(c.left.z-a.left.z)*t)*(1-f)+(a.right.z+(c.right.z-a.right.z)*t)*f;
  const r=actualRoad(x,z);if(!r)continue;ray.set(new T.Vector3(x,r.y,z),new T.Vector3(0,1,0));const hit=ray.intersectObject(b.underside,false)[0];assert(hit&&hit.point.y-r.y>=5.39,'native road soffit clearance');roadSoffitRays++;minRoadGap=Math.min(minRoadGap,hit.point.y-r.y);
 }
}
assert(railSoffitRays>0&&roadSoffitRays>0);
for(const t of native.towers){
 const {site,p}=t;
 const at=(z,y,w=0)=>({x:site.anchor.x+site.out.x*z+site.side.x*w,z:site.anchor.z+site.out.z*z+site.side.z*w,y});
 const bridge=native.bridges.find(b=>b.a===t||b.b===t);
 // Platform floor overlaps the landing by 12cm. The guard centre is clear.
 for(const w of [-.6,0,.6]){
  const pt=at(-site.offset-.065,t.lower,w);
  near(p.walkSurface(pt.x,pt.z),t.lower,'native platform seam',.03);
  near(native.floor(t.landing,pt.x,pt.z,t.lower),t.lower,'native landing seam');
  seams++;
  const r=at(-site.offset-.4,t.lower+.955,w);
  ray.set(new T.Vector3(r.x,r.y,r.z),new T.Vector3(site.out.x,0,site.out.z));ray.far=.65;
  const guards=p.group.children.filter(o=>/Outer.*rail/.test(o.name));assert(!ray.intersectObjects(guards,false).length,'removed only door-width opening');doorRays++;
 }
 // Retained continuous handrail immediately away from opening.
 for(const w of [-1.35,1.35]){const r=at(-site.offset-.45,t.lower+.955,w);ray.set(new T.Vector3(r.x,r.y,r.z),new T.Vector3(site.out.x,0,site.out.z));ray.far=.85;assert(ray.intersectObjects(p.group.children.filter(o=>/Outer.*rail/.test(o.name)),false).length,'retained adjacent guard '+JSON.stringify({lane:t.site.lane,arc:t.site.arc,w}));doorRays++}
 ray.far=Infinity;
 for(const level of [t.lower,t.upper]){
  t.request(level);assert(t.doors.every(d=>d.door.visible)&&t.gate.visible,'closed on request');
  while(t.state.travel){t.advance(.05);assert(t.doors.every(d=>d.door.visible)&&t.gate.visible,'closed in transit');const pt=at(0,t.state.y);near(native.floor(t.cabinFloor,pt.x,pt.z,pt.y),pt.y,'moving cabin native floor');liftRays++}
  t.open();assert(!t.gate.visible&&t.doors.filter(d=>!d.door.visible).length===1&&t.doors.find(d=>!d.door.visible).y===level);
  for(const w of [-.6,0,.6])for(const z of [-1.53,-1.41,-1.30,-.7,0]){
   const pt=at(z,level,w),obj=z<=-1.5?(level===t.lower?t.landing:bridge.walkDeck):z< -1.32?t.doors.find(d=>d.y===level).threshold:t.cabinFloor;
   near(native.floor(obj,pt.x,pt.z,level),level,'lift portal contiguous floor',.03);seams++;
  }
 }
}
assert(deckRays>1200&&liftRays>200&&seams===132);
console.log('PASS NATIVE INACTIVE FOOTBRIDGES AND INTERLOCKED LIFT TRAVEL',JSON.stringify({bridges:native.bridges.map(b=>({end:b.end,length:b.length,deckHeight:b.deckHeight,trackClearance:b.trackClearance,roadClearance:b.roadClearance})),deckRays,liftRays,doorRays,seams,maximumError,railSoffitRays,roadSoffitRays,minRailGap,minRoadGap,active:false,eastGroundAccess:false}));
const {surveyEastGroundFootbridge}=await import('../assets/drone/cedar-east-ground-footbridge-survey.js');
const roadTies=(await import("./cedar-reviewed-east-road-ties.json")).default;
const groundSurvey=surveyEastGroundFootbridge(pilot,native,{profile:actualProfile,roadSample:actualRoad,network,originMesh,eastMesh,revised,localSolids,airports,roadTies});
assert(!groundSurvey.live&&!groundSurvey.accessConnected,'survey cannot activate');assert(groundSurvey.sites===427&&groundSurvey.padProbes===77616&&groundSurvey.best&&groundSurvey.best.L>8.2&&groundSurvey.best.L<8.4&&groundSurvey.best.groundGap>8.7,'specific reviewed roadside candidate');
console.log('EAST GROUND ACCESS THIRD LIFT SURVEY',JSON.stringify(groundSurvey));
{const extension=native.attachEastRoadLift(groundSurvey);assert(!extension.live&&!extension.accessConnected&&native.towers.length===5);
const t=extension.tower,b=extension.parent,site=t.site;
assert(t.gates.length===2&&t.doors.length===2&&t.doors.find(d=>d.y===t.upper).side===1);
let branchRays=0,branchSeams=0,branchGateRays=0,branchLiftRays=0,branchGuardRays=0;
const mix=(a,b,f)=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f});
const coord=(a,v,d)=>({x:a.x+v.x*d,y:a.y,z:a.z+v.z*d});
for(let i=1;i<extension.rows.length;i++)for(let k=1;k<12;k++)for(const f of [.1,.3,.5,.7,.9]){
 const a=extension.rows[i-1],c=extension.rows[i],q=mix(mix(a.left,c.left,k/12),mix(a.right,c.right,k/12),f);
 near(native.floor(extension.walkDeck,q.x,q.z,q.y),q.y,'branch deck');branchRays++;
 const h=actualProfile.heightAt(q.x,q.z);assert(q.y-.38-h>=8.45&&!actualRoad(q.x,q.z),'native branch terrain separation');
}
// Both floors overlap inside the old parent side. Native horizontal rays
// traverse the opening at pedestrian torso height, and guards remain on both sides.
const j=extension.opening,D=j.inward,mag=Math.hypot(D.x,D.z),out={x:-D.x/mag,z:-D.z/mag};
for(const w of [-.6,0,.6]){
 const q=coord(coord(j.start,out,.04),j.tangent,w);near(native.floor(extension.walkDeck,q.x,q.z,q.y),q.y,'branch junction floor',.025);near(native.floor(b.walkDeck,q.x,q.z,q.y),q.y,'parent junction overlap',.025);branchSeams++;
 const a=coord(coord(j.C,out,-.3),j.tangent,w);
 for(const h of [.5,1.1,1.7]){
  ray.set(new T.Vector3(a.x,a.y+h,a.z),new T.Vector3(out.x,0,out.z));ray.far=.65;
  const mesh=native.root.children.filter(o=>o.isMesh&&(/portal|brace|guard|upright|chord/i.test(o.name)));
  const hits=ray.intersectObjects(mesh,false);assert(!hits.length,'junction width collision '+JSON.stringify({w,h,hit:hits[0]?.object.name,distance:hits[0]?.distance}));branchGuardRays++;
 }
}
for(const w of [-1.25,1.25]){
 const a=coord(coord(j.C,out,-.3),j.tangent,w);ray.set(new T.Vector3(a.x,a.y+1.1,a.z),new T.Vector3(out.x,0,out.z));ray.far=.65;
 assert(ray.intersectObjects(extension.portalMembers.filter(o=>/guard rail/i.test(o.name)),false).length,'adjacent retained branch guard');branchGuardRays++;
}
ray.far=Infinity;
const at=(z,y,w=0)=>({x:site.anchor.x+site.out.x*z+site.side.x*w,z:site.anchor.z+site.out.z*z+site.side.z*w,y});
for(const level of [t.lower,t.upper,t.lower]){
 t.request(level);
 while(t.state.travel){t.advance(.05);assert(t.gates.every(g=>g.gate.visible)&&t.doors.every(d=>d.door.visible));const q=at(0,t.state.y);near(native.floor(t.cabinFloor,q.x,q.z,q.y),q.y,'fifth cabin moving floor');branchLiftRays++}
 t.open();const side=level===t.lower?-1:1;
 assert(t.gates.filter(g=>!g.gate.visible).length===1&&t.gates.find(g=>!g.gate.visible).side===side);
 assert(t.doors.filter(d=>!d.door.visible).length===1&&t.doors.find(d=>!d.door.visible).side===side);branchGateRays++;
 for(const w of [-.6,0,.6])for(const d of [1.53,1.41,1.30,.7,0]){
  const q=at(d*side,level,w),obj=d>=1.5?(side===1?extension.walkDeck:t.landing):d>1.32?t.doors.find(d=>d.y===level).threshold:t.cabinFloor;
  near(native.floor(obj,q.x,q.z,level),level,'opposite lift door floor seam',.035);branchSeams++;
 }
}
const lowerTie=site.base;near(native.floor(t.landing,lowerTie.x,lowerTie.z,lowerTie.y),lowerTie.y,'roadside terrain tie',.02);
assert(Math.abs(actualProfile.heightAt(lowerTie.x,lowerTie.z)-lowerTie.y)<.05);
// Road edge scan for next physical connection (native sample, no claim of tie).
const E=site.base,S=groundSurvey.best.site.endpoint.street,dist=Math.hypot(S.x-E.x,S.z-E.z),nx=(S.x-E.x)/dist,nz=(S.z-E.z)/dist,tx=nz,tz=-nx;
const edges=[];for(let d=-12;d<=12;d+=1){for(let r=-3;r<12;r+=.1){const x=E.x+tx*d+nx*r,z=E.z+tz*d+nz*r,road=actualRoad(x,z);if(road){edges.push({d,r,x,z,y:road.y,ground:actualProfile.heightAt(x,z),road});break}}}console.log('EAST ROAD EDGE SCAN',JSON.stringify(edges));
assert(branchRays>150&&branchLiftRays>200&&branchGateRays===3&&branchGuardRays===11);
console.log('PASS EAST FIFTH LIFT NATIVE BRANCH',JSON.stringify({length:extension.length,lower:t.lower,upper:t.upper,branchRays,branchSeams,branchLiftRays,branchGateRays,branchGuardRays,roadSeam:false,active:false}));

const {surveyEastRoadSeam}=await import('../assets/drone/cedar-east-road-seam-survey.js');
const roadSeam=surveyEastRoadSeam(groundSurvey,{profile:actualProfile,roadSample:actualRoad,network,originMesh,eastMesh,revised,localSolids,airports,pilot});
console.log('EAST ROAD SEAM SURVEY',JSON.stringify({edgeCount:roadSeam.edgeCount,edgeProbes:roadSeam.edgeProbes,footprintProbes:roadSeam.footprintProbes,best:roadSeam.best}));
assert(roadSeam.best&&roadSeam.best.length>4.3&&roadSeam.best.length<4.5);
country.update(roadSeam.best.target);scene.updateMatrixWorld(true);
const {buildInactiveEastRoadSeam}=await import('../assets/drone/cedar-east-road-seam-review.js');
const roadAccess=buildInactiveEastRoadSeam(pilot,native,extension,roadSeam,{profile:actualProfile,roadSample:actualRoad,roadRoot:country.root});
console.log('PASS EAST NATIVE ROAD SEAM',JSON.stringify(roadAccess.evidence));
const west=accessSurvey.results.find(q=>q.lane===0&&q.end==='west').best;
const {surveyWestRoadSeam}=await import('../assets/drone/cedar-west-road-seam-survey.js');
const westSeam=surveyWestRoadSeam({best:{site:{endpoint:west.target}}},{profile:actualProfile,roadSample:actualRoad,network,originMesh,eastMesh,revised,localSolids,airports,pilot});
assert(westSeam.best&&westSeam.best.length>6.6&&westSeam.best.length<6.8);
scene.updateMatrixWorld(true);
const westRoadAccess=buildInactiveEastRoadSeam(pilot,native,extension,westSeam,{profile:actualProfile,roadSample:actualRoad,roadRoot:cedar.root,joinDeck:ramp.deck,west:true});
console.log('PASS WEST NATIVE SIDEWALK SEAM',JSON.stringify(westRoadAccess.evidence));
// Actual stock controller traverses the entire physically built EAST access,
// including the actual old road and both opposite directional platforms.
const {createInactiveLiftWalk}=await import('../assets/drone/cedar-lift-walk-review.js');
const {pedestrianClear}=await import('../assets/drone/pedestrian.js');
const oldObstacles=(x,z)=>[...network.nearObstacles(x,z,3),...originMesh.nearObstacles(x,z,3),...eastMesh.nearObstacles(x,z,3),...revised.line.nearObstacles(x,z,3),...localSolids].filter(o=>o&&Number.isFinite(o.minX)&&x>o.minX-4&&x<o.maxX+4&&z>o.minZ-4&&z<o.maxZ+4);
const walk=createInactiveLiftWalk(native,extension,roadAccess,{profile:actualProfile,roadSample:actualRoad,oldObstacles,platforms:openPlatforms,ramp,extraRoadAccess:[westRoadAccess]});
const pos=(p,dx=0,dz=0,y=p.y)=>({x:p.x+dx,z:p.z+dz,y});
const toward=(a,b,L)=>{const d=Math.hypot(b.x-a.x,b.z-a.z);return{x:a.x+(b.x-a.x)*L/d,z:a.z+(b.z-a.z)*L/d,y:a.y}};
const target=roadSeam.best.target,last=roadAccess.rows.at(-2),streetStart=toward(target,{x:target.x+(target.x-last.x),z:target.z+(target.z-last.z)},.6);
const streetFloor=actualRoad(streetStart.x,streetStart.z);assert(streetFloor,'actual start road floor');
const s={...streetStart,y:streetFloor.y+.025,yaw:0,vx:0,vz:0,walking:true,rideMode:'walk'};
let steps=0,frames=0,distance=0,closedChecks=0;
const go=(p,tag='walk')=>{let count=0;while(Math.hypot(s.x-p.x,s.z-p.z)>.065&&count++<1000){
 const previous={...s};walk.walk(s,p,.04);const h=Math.hypot(s.x-previous.x,s.z-previous.z);distance+=h;assert(h<.12&&!s.walkAir,'unexpected walking displacement/fall '+tag);
 assert(pedestrianClear(s,walk.obstacles(s)),'avatar intersects native guard '+tag);
}assert(Math.hypot(s.x-p.x,s.z-p.z)<.09,'stock walk blocked '+JSON.stringify({tag,s,p,obstacles:walk.obstacles(s).map(x=>x.kind)}));s.vx=0;s.vz=0;steps+=count;};
const gotoRows=(rows,tag)=>{for(const p of rows)go(p.c||p,tag)};
const call=(tower,level)=>{tower.request(level);let n=0;while(tower.state.travel){tower.advance(.05);assert(tower.doors.every(d=>d.door.visible),'moving shaft gate open');assert(++n<300)}tower.open()};
const ride=(tower,level)=>{assert(Math.hypot(s.x-tower.site.anchor.x,s.z-tower.site.anchor.z)<.1);tower.request(level);let n=0;while(!walk.ride(s,level,.05,tower)){assert(tower.doors.every(d=>d.door.visible)&&++n<300)}frames+=n+1;tower.open();};
const blocked=(tower,approach,tag)=>{assert(tower.state.open===null||tower.state.open!==approach.y);const oldY=s.y;for(let i=0;i<60;i++)walk.walk(s,tower.site.anchor,.04);assert(Math.hypot(s.x-tower.site.anchor.x,s.z-tower.site.anchor.z)>1.52,'closed gate failed '+tag);assert(Math.abs(s.y-oldY)<.2&&!s.walkAir,'closed gate floor unsafe '+tag);s.vx=0;s.vz=0;closedChecks++;};
// Highway edge to the native road seam; follow exact road strip centreline.
go(target,'road edge');
gotoRows(roadAccess.rows.slice().reverse(),'east road strip');
go(site.base,'east ground tie');go(pos(site.anchor,-site.out.x*1.9,-site.out.z*1.9,t.lower),'lower landing');
t.request(t.upper);while(t.state.travel)t.advance(.05);
blocked(t,{y:t.lower},'empty fifth shaft lower entrance');
call(t,t.lower);go(site.anchor,'fifth cabin entry');ride(t,t.upper);
gotoRows(extension.rows.slice().reverse(),'fifth upper branch');
const parent=extension.parent,mid=parent.rows[groundSurvey.best.index].c;
go(mid,'parent deck center');
function platformRoundtrip(tower,rows,label){
 gotoRows(rows,label+' parent approach');call(tower,tower.upper);
 go(tower.site.anchor,label+' upper cabin entry');ride(tower,tower.lower);
 go(tower.site.base,label+' platform mouth');
 const p=pos(tower.site.base,-tower.site.out.x*1.05,-tower.site.out.z*1.05,tower.lower);
 go(p,label+' boardable platform');near(tower.p.walkSurface(s.x,s.z),tower.lower,label+' native platform',.03);
 go(tower.site.base,label+' return landing');
 go(tower.site.anchor,label+' lower cabin entry');ride(tower,tower.upper);
 gotoRows(rows.slice().reverse(),label+' parent return');
 go(mid,label+' center return');
}
const index=groundSurvey.best.index;
platformRoundtrip(parent.a,parent.rows.slice(0,index).reverse(),'east lane zero');
platformRoundtrip(parent.b,parent.rows.slice(index+1),'east lane one');
gotoRows(extension.rows,'fifth branch return');call(t,t.upper);go(site.anchor,'fifth upper cabin');ride(t,t.lower);
go(site.base,'east ground return');gotoRows(roadAccess.rows,'east strip return');go(streetStart,'actual highway return');
assert(Math.abs(s.y-streetFloor.y-.025)<.10&&closedChecks===1);
console.log('PASS FULL EAST HIGHWAY TO BOTH PLATFORMS STOCK WALK',JSON.stringify({steps,frames,distance,closedChecks,staticCount:walk.staticCount,dynamicCount:walk.dynamicCount,position:s,active:false}));
// Independent west station route starts on the actual dry ground at the ramp toe.
// No teleport between stations is claimed: this is a separate test start.
const westBridge=native.bridges.find(b=>b.end==='west'),westSurvey=accessSurvey.results.find(q=>q.lane===0&&q.end==='west').best,wp=westSurvey.points;
const end=wp.at(-1),groundY=actualProfile.heightAt(end.x,end.z),wt=westSeam.best.target,wl=westRoadAccess.rows.at(-2),wstreet=toward(wt,{x:wt.x+(wt.x-wl.x),z:wt.z+(wt.z-wl.z)},.6),wfloor=actualRoad(wstreet.x,wstreet.z);assert(wfloor,"actual west sidewalk start");
Object.assign(s,{x:wstreet.x,z:wstreet.z,y:wfloor.y+.025,yaw:0,vx:0,vz:0,walking:true,rideMode:'walk'});steps=0;frames=0;distance=0;closedChecks=0;
go(wt,'west actual sidewalk edge');gotoRows(westRoadAccess.rows.slice().reverse(),'west physical roadside strip');gotoRows(wp.slice().reverse(),'west physical ramp ascent');
const wa=westBridge.a,wb=westBridge.b,walkP=wa.p,lane=pilot.lanes.find(l=>l.lane===walkP.lane);
const platformRows=[];for(let d=walkP.s.lo;d<wa.site.arc;d+=.5){const q=lane.atArc(d);platformRows.push({x:q.x+q.dz*walkP.sign*2.68,z:q.z-q.dx*walkP.sign*2.68,y:q.y+.91})}
platformRows.push(pos(wa.site.base,-wa.site.out.x*1.05,-wa.site.out.z*1.05,wa.lower));
gotoRows(platformRows,'west lane zero native platform');
near(wa.p.walkSurface(s.x,s.z),wa.lower,'west lane zero native platform feet',.03);
go(wa.site.base,'west lower landing');call(wa,wa.lower);go(wa.site.anchor,'west lane zero cabin');ride(wa,wa.upper);
gotoRows(westBridge.rows,'west full physical footbridge');call(wb,wb.upper);go(wb.site.anchor,'west lane one upper cabin');ride(wb,wb.lower);
go(wb.site.base,'west lane one mouth');go(pos(wb.site.base,-wb.site.out.x*1.05,-wb.site.out.z*1.05,wb.lower),'west lane one boardable platform');
near(wb.p.walkSurface(s.x,s.z),wb.lower,'west lane one actual feet',.03);
go(wb.site.base,'west lane one return');go(wb.site.anchor,'west lane one lower cabin');ride(wb,wb.upper);
gotoRows(westBridge.rows.slice().reverse(),'west bridge return');call(wa,wa.upper);go(wa.site.anchor,'west lane zero upper cabin');ride(wa,wa.lower);
go(wa.site.base,'west lane zero return');gotoRows(platformRows.slice().reverse(),'west platform return');
gotoRows(wp,'west ramp descent');gotoRows(westRoadAccess.rows,'west strip return');go(wstreet,'west actual sidewalk return');assert(Math.abs(s.y-wfloor.y-.025)<.10);
console.log('PASS FULL WEST SIDEWALK TO BOTH PLATFORMS STOCK WALK',JSON.stringify({steps,frames,distance,position:s,groundY,active:false,roadSeam:true}));
westRoadAccess.dispose();roadAccess.dispose();
}
native.dispose();openPlatforms.dispose();ramp.dispose();pilot.dispose();
assert(!native.root.parent&&!openPlatforms.root.parent&&!ramp.root.parent&&!pilot.root.parent,'review-only disposal');
