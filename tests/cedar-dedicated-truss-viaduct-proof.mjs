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
const length=2300,step=1, offsets=[8,12,16,20,24,32,40,48,64],lanes=timed.paths;
const lerp=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function pathAt(rows,d){let lo=0,hi=rows.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(rows[m].d<=d)lo=m;else hi=m;}const a=rows[lo],b=rows[hi],t=Math.max(0,Math.min(1,(d-a.d)/(b.d-a.d||1))),u=lerp(a.dx,b.dx,t),v=lerp(a.dz,b.dz,t),n=Math.hypot(u,v);return{x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),y:lerp(a.y,b.y,t),dx:u/n,dz:v/n};}
const solidIndex=new Map(),cell=20;for(const b of [...localSolids,...village.solids])for(let x=Math.floor((b.minX-2)/cell);x<=Math.floor((b.maxX+2)/cell);x++)for(let z=Math.floor((b.minZ-2)/cell);z<=Math.floor((b.maxZ+2)/cell);z++){const key=x+','+z;const a=solidIndex.get(key)||[];if(!solidIndex.has(key))solidIndex.set(key,a);a.push(b);}
const hit=(b,x,z)=>x>b.minX-.25&&x<b.maxX+.25&&z>b.minZ-.25&&z<b.maxZ+.25;
const staticObstacle=b=>!['regional passenger train','Mountain passenger train','Cedar through passenger train','Cedar carriage coupler','National through passenger train'].includes(b.kind);

function scan(lane,offset,slope){
 const path=lanes[lane], start=path.stops[0],sign=path.sign,rows=[],counts={},first={},ok=[];
 for(let d=0;d<=length;d+=step){const p=pathAt(path.rows,start+d),o=typeof offset==='function'?offset(d):offset;rows.push({...p,x:p.x-p.dz*sign*o,z:p.z+p.dx*sign*o,d});}
 for(let i=0;i<rows.length;i++){const p=rows[i],a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],L=dist(a,b);p.dx=(b.x-a.x)/L;p.dz=(b.z-a.z)/L;}
 // Rolling upper envelope: at least 1.2m above highest point;
 // convolution is made conservative by taking the outer 12m max before smoothing.
 const ROAD_ROOF=5.25;
 const floors=rows.map(p=>Math.max(...[-2,-1,0,1,2].map(o=>{const x=p.x+p.dz*o,z=p.z-p.dx*o,h=actualProfile.heightAt(x,z),road=actualRoad(x,z);return Math.max(h+1.2,road?road.y+ROAD_ROOF:-Infinity);})));
 const ceilings=rows.map(p=>Math.min(...[-2,-1,0,1,2].map(o=>actualProfile.heightAt(p.x+p.dz*o,p.z-p.dx*o)))+8);
 const envelope=floors.map((h,i)=>Math.max(...floors.slice(Math.max(0,i-12),i+13)));
 for(let i=1;i<rows.length;i++)envelope[i]=Math.max(envelope[i],envelope[i-1]-slope*dist(rows[i],rows[i-1]));
 for(let i=rows.length-2;i>=0;i--)envelope[i]=Math.max(envelope[i],envelope[i+1]-slope*dist(rows[i],rows[i+1]));
 const arc=[0];for(let i=1;i<rows.length;i++)arc.push(arc[i-1]+dist(rows[i],rows[i-1]));
 function envelopeAt(d){d=Math.max(0,Math.min(arc.at(-1),d));let lo=0,hi=arc.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(arc[m]<=d)lo=m;else hi=m;}return lerp(envelope[lo],envelope[hi],(d-arc[lo])/(arc[hi]-arc[lo]||1));}
 // Constant physical-arc convolution preserves the Lipschitz grade bound;
 // chainage-index averaging on uneven curves did not.
 for(let i=0;i<rows.length;i++){let sum=0;for(let k=-10;k<=10;k++)sum+=envelopeAt(arc[i]+k);rows[i].y=sum/21;}
 for(let i=0;i<rows.length;i++){const p=rows[i],a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],delta=dist(a,b),grade=Math.abs(b.y-a.y)/delta,curv=Math.acos(Math.max(-1,Math.min(1,a.dx*b.dx+a.dz*b.dz)))/delta,reasons=new Set();
 if(grade>.04501)reasons.add('grade');if(curv>1/55)reasons.add('curve');
 if(p.y<floors[i]-.4||p.y>ceilings[i])reasons.add('support envelope');
 const obstacles=[...network.nearObstacles(p.x,p.z,6),...originMesh.nearObstacles(p.x,p.z,6),...eastMesh.nearObstacles(p.x,p.z,6),...revised.line.nearObstacles(p.x,p.z,6)].filter(staticObstacle);
 for(const o of [-2,-1,0,1,2]){const x=p.x+p.dz*o,z=p.z-p.dx*o,h=actualProfile.heightAt(x,z);
 if(!Number.isFinite(h)||!isProtectedSoutheastPhysical(x,z))reasons.add('outside surveyed ground');
 if(actualProfile.waterAt(x,z,.25))reasons.add('water crossing');
 if(p.y-h<.8||p.y-h>8)reasons.add('support envelope');
 const crossing=actualRoad(x,z);if(crossing&&p.y-.64-crossing.y<4.5)reasons.add('road vertical clearance');
 if(airports.some(q=>Math.hypot(x-q.x,z-q.z)<q.radius+8))reasons.add('airport reserve');
 if(network.reserve(x,z,.25))reasons.add('existing railway reserve');
 if((solidIndex.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]).some(q=>hit(q,x,z)&&q.maxY>h&&q.minY<p.y+3.2))reasons.add('existing development');
 if(obstacles.some(q=>hit(q,x,z)&&q.maxY>h+.05&&q.minY<p.y+3.2))reasons.add('existing rail structure');
 }
 ok.push(!reasons.size);for(const r of reasons){counts[r]=(counts[r]||0)+1;if(!first[r])first[r]={d:p.d,x:p.x,z:p.z,y:p.y};}
 }
 return {lane,offset,slope,clear:ok.filter(Boolean).length,counts,first,ok,rows};
}


const oldWest=oldCedar.west,overpass=oldCedar.overpass,stats={retiredReserve:0,overpassReserve:0,roofChecks:0,minRoof:Infinity,probes:0,roadCrossingProbes:0,minRoadClear:Infinity},samples=[];
assert(oldWest&&overpass?.paths?.length===3&&oldWest.plan?.approaches?.length===2,'actual west source and replaced public overpass');
const oldApproach=oldWest.plan.approaches[1],retiredSolids=oldWest.approachObstacles(1);
assert(oldApproach?.points?.length&&retiredSolids.length,'actual retired approach identity');
assert(!network.mapWalks.includes(oldApproach.points),'old public path removed from active map');
const rect=(x,z,b,m)=>x>=b.minX-m&&x<=b.maxX+m&&z>=b.minZ-m&&z<=b.maxZ+m;
const nearApproach=(a,x,z)=>rect(x,z,a.bounds,3.25)&&a.points.some(p=>Math.hypot(p.x-x,p.z-z)<a.width/2+2.25);
const nearOverpass=(x,z)=>overpass.paths.flatMap(p=>p.filter(q=>Math.hypot(q.x-x,q.z-z)<=2.15));
function permitted(x,z,y){
 const h=actualProfile.heightAt(x,z);stats.probes++;
 if(!Number.isFinite(h)||!isProtectedSoutheastPhysical(x,z)||actualProfile.waterAt(x,z,.25)||y-h<.8||y-h>8||airports.some(q=>Math.hypot(x-q.x,z-q.z)<q.radius+8))return 'base clearance';
 const road=actualRoad(x,z);if(road){const gap=y-.64-road.y;stats.roadCrossingProbes++;stats.minRoadClear=Math.min(stats.minRoadClear,gap);if(gap<4.5)return 'road underpass clearance';}
 const obs=[...network.nearObstacles(x,z,1),...originMesh.nearObstacles(x,z,1),...eastMesh.nearObstacles(x,z,1),...revised.line.nearObstacles(x,z,1)].filter(staticObstacle);
 if((solidIndex.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]).some(q=>hit(q,x,z)&&q.maxY>h&&q.minY<y+3.2)||obs.some(q=>hit(q,x,z)&&q.maxY>h+.05&&q.minY<y+3.2))return 'physical obstruction';
 if(network.reserve(x,z,.25)){
 const base=network.lines.filter(l=>l.reserve(x,z,.25));
 for(const l of base){
 // Retired west approach was explicitly replaced in the existing live
 // Cedar-through activation. Keep the original railway bounds, active access
 // and every other line's reservation inviolate.
 if(l!==oldWest||rect(x,z,oldWest.plan.bounds,2.25)||nearApproach(oldWest.plan.approaches[0],x,z)||!nearApproach(oldApproach,x,z))return 'active base rail reserve';
 if(retiredSolids.some(b=>obs.includes(b)))return 'old approach physical elements remain';
 if(oldWest.walkSurface(x,z)?.kind==='regional rail approach')return 'old pedestrian surface remains';
 stats.retiredReserve++;
 }
 const near=nearOverpass(x,z);
 if(base.length===0&&!near.length)return 'unknown active reserve';
 if(near.length){const lower=Math.min(...near.map(p=>p.y))-.25,gap=lower-y-3.2;if(gap<.55)return 'overpass roof';stats.overpassReserve++;stats.roofChecks+=near.length;stats.minRoof=Math.min(stats.minRoof,gap);}
 }
 // Explicit underside of retained overpass triangles, even outside the
 // nominal reserve boundary, plus all supports/guardrail solids above.
 for(const [a,b,c] of overpass.triangles){if(x<Math.min(a.x,b.x,c.x)-.01||x>Math.max(a.x,b.x,c.x)+.01||z<Math.min(a.z,b.z,c.z)-.01||z>Math.max(a.z,b.z,c.z)+.01)continue;
 const den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(den)<1e-8)continue;const u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/den,v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/den;if(u<-.0001||v<-.0001||u+v>1.0001)continue;const gap=u*a.y+v*b.y+(1-u-v)*c.y-.25-y-3.2;stats.roofChecks++;stats.minRoof=Math.min(stats.minRoof,gap);if(gap<.55)return 'actual deck underside';}
 return null;
}


const smooth=t=>t*t*t*(10+t*(-15+6*t)),selected=[{lane:0,a:12,b:40,lo:1480,hi:1800,slope:.042},{lane:1,a:8,b:16,lo:1320,hi:1800,slope:.04}].map(c=>({...c,...scan(c.lane,d=>lerp(c.a,c.b,smooth(Math.max(0,Math.min(1,(d-c.lo)/(c.hi-c.lo))))),c.slope)}));
const side=(p,o,h=0)=>({x:p.x+p.dz*o,z:p.z-p.dx*o,y:p.y+h});
const interp=(a,b,t)=>{let dx=lerp(a.dx,b.dx,t),dz=lerp(a.dz,b.dz,t),n=Math.hypot(dx,dz);return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),dx:dx/n,dz:dz/n,d:lerp(a.d,b.d,t)}};
const pilotRoot=new T.Group();pilotRoot.name='INACTIVE surveyed 2.3km directional rail pair including roadway viaduct';scene.add(pilotRoot);
const geos=[],mats=[],mat=c=>{const m=new T.MeshStandardMaterial({color:c,side:T.DoubleSide});mats.push(m);return m;},stone=mat(0x969a90),steel=mat(0x4f6167),ballast=mat(0x656864),dark=mat(0x303435);
function tris(group,vertices,m,name){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();g.computeBoundingSphere();geos.push(g);const o=new T.Mesh(g,m);o.name=name;group.add(o);return o;}
function strip(group,rows,a,b,h,m,name){const v=[];for(let i=1;i<rows.length;i++){const A=side(rows[i-1],a,h),B=side(rows[i-1],b,h),C=side(rows[i],a,h),D=side(rows[i],b,h);for(const p of [A,C,B,B,C,D])v.push(p.x,p.y,p.z);}return tris(group,v,m,name);}
function fascia(group,rows,o,t,b){const v=[];for(let i=1;i<rows.length;i++){const A=side(rows[i-1],o,t),B=side(rows[i-1],o,b),C=side(rows[i],o,t),D=side(rows[i],o,b);for(const p of [A,B,C,C,B,D])v.push(p.x,p.y,p.z);}return tris(group,v,stone,'Physical full-depth deck side');}
const unit=new T.BoxGeometry(1,1,1);geos.push(unit);
function batch(parent,instances,m,name){assert(instances.length);const mesh=new T.InstancedMesh(unit,m,instances.length),d=new T.Object3D();mesh.name=name;instances.forEach((p,i)=>{d.position.set(p.x,p.y,p.z);d.scale.set(p.w,p.h,p.l);d.rotation.y=p.yaw||0;d.updateMatrix();mesh.setMatrixAt(i,d.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();parent.add(mesh);return mesh;}
const evidence=[];
for(const q of selected){
 const rows=q.rows,group=new T.Group();pilotRoot.add(group);let maxGrade=0,minRadius=Infinity,roadMin=Infinity,roadProbes=0;
 const arc=[0];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],d=dist(a,b);arc.push(arc[i-1]+d);maxGrade=Math.max(maxGrade,Math.abs(b.y-a.y)/d);const c=Math.acos(Math.max(-1,Math.min(1,a.dx*b.dx+a.dz*b.dz)))/d;if(c>1e-9)minRadius=Math.min(minRadius,1/c);}
 assert(maxGrade<=.04501&&minRadius>=55);
 function atArc(d){let lo=0,hi=arc.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(arc[m]<=d)lo=m;else hi=m;}return interp(rows[lo],rows[hi],(d-arc[lo])/(arc[hi]-arc[lo]||1));}
 const deck=strip(group,rows,-1.65,1.65,-.07,stone,'Actual surveyed deck top'),soffit=strip(group,rows,-1.65,1.65,-.64,steel,'Actual viaduct underside');for(const o of [-1.65,1.65])fascia(group,rows,o,-.07,-.64);
 strip(group,rows,-1.42,1.42,.015,ballast,'Track ballast');const rails=[-.72,.72].map(o=>strip(group,rows,o-.055,o+.055,.232,steel,'Actual running rail'));
 const ties=[],piers=[];for(let d=.25;d<arc.at(-1);d+=.62){const p=atArc(d);ties.push({x:p.x,y:p.y+.075,z:p.z,w:.19,h:.12,l:2.23,yaw:Math.atan2(-p.dz,p.dx)});}
 function footing(d){const p=atArc(d),heights=[];for(const dx of [-.38,-.19,0,.19,.38])for(const dz of [-.38,-.19,0,.19,.38]){const x=p.x+dx,z=p.z+dz;if(actualRoad(x,z)||permitted(x,z,p.y))return null;heights.push(actualProfile.heightAt(x,z));}const base=Math.min(...heights)-.12,top=p.y-.64,h=top-base;if(h<=.1||h>8.1)return null;return {d,x:p.x,y:base+h/2,z:p.z,w:.76,h,l:.76,base,top};}
 // No pier placed on a roadway or pedestrian deck; two metre safety
 // setback on both sides of each road. A later train proof will use this
 // exact bridge geometry, not an alternate map.
 let last=-Infinity;for(let d=0;d<=arc.at(-1);d+=.5){if(d-last<7.0)continue;const p=atArc(d);if([-2,-1,0,1,2].some(o=>{const v=side(p,o);return [-2,0,2].some(t=>actualRoad(v.x+p.dx*t,v.z+p.dz*t));}))continue;const f=footing(d);if(f){piers.push(f);last=d;}}
 const end=footing(arc.at(-1));if(end&&arc.at(-1)-last>1)piers.push(end);assert(piers[0].d<3&&arc.at(-1)-piers.at(-1).d<3,'unsupported pilot end');
 let maxSpan=0,spans=[];for(let i=1;i<piers.length;i++){const d=piers[i].d-piers[i-1].d;maxSpan=Math.max(maxSpan,d);if(d>9)spans.push({start:piers[i-1].d,end:piers[i].d,length:d});}
 // Physical game-scale girder span limit. Short regular piers elsewhere.
 
 console.log('VIADUCT SUPPORT AUDIT',JSON.stringify({lane:q.lane,maxSpan,spans:spans.slice(0,20),piers:piers.length}));
 const trusses=[];let trussBeamTests=0,trussCoachChecks=0,minimumBodyGap=Infinity;
 function checkedBeam(a,b,w,name,points){const v=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z),L=v.length(),mesh=new T.Mesh(unit,steel);mesh.name=name;mesh.position.set((a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);mesh.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),v.clone().normalize());mesh.scale.set(L,w,w);group.add(mesh);
 for(let i=0;i<=Math.ceil(L/.2);i++){const t=i/Math.ceil(L/.2),p={x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t)},r=w*.87+.11;points.push({...p,r});trussBeamTests++;
 const ground=actualProfile.heightAt(p.x,p.z),street=actualRoad(p.x,p.z);assert(p.y-r>ground&&(!street||p.y-r>=street.y+4.5),'truss terrain/road clearance');
 const external=[...network.nearObstacles(p.x,p.z,2),...originMesh.nearObstacles(p.x,p.z,2),...eastMesh.nearObstacles(p.x,p.z,2),...revised.line.nearObstacles(p.x,p.z,2),...(solidIndex.get(Math.floor(p.x/cell)+','+Math.floor(p.z/cell))||[])].filter(staticObstacle);
 assert(!external.some(s=>p.x+r>s.minX&&p.x-r<s.maxX&&p.y+r>s.minY&&p.y-r<s.maxY&&p.z+r>s.minZ&&p.z-r<s.maxZ),'truss touches existing solid');}
 }
 for(const gap of spans.filter(x=>x.length>45)){
 // Long unobstructed game bridge, not real-world structural certification.
 // Native full-depth deck remains unchanged. Upper lattice and diagonal
 // bracing follow the curve in short panels; no support placed in traffic.
 assert(gap.length<=110,'longer bridge topology remains unsurveyed');
 const n=Math.ceil(gap.length/7),nodes=[],samples=[];for(let i=0;i<=n;i++){const d=lerp(gap.start,gap.end,i/n),p=atArc(d);nodes.push({d,p,base:[side(p,-1.65,.02),side(p,1.65,.02)],top:[side(p,-1.65,5.8),side(p,1.65,5.8)]});}
 const ends=[];for(const d of [gap.start,gap.end]){const p=atArc(d),heights=[];for(let x=-.85;x<=.851;x+=.425)for(let z=-.85;z<=.851;z+=.425){const X=p.x+x,Z=p.z+z;assert(!actualRoad(X,Z)&&!permitted(X,Z,p.y),'bridge abutment footprint');heights.push(actualProfile.heightAt(X,Z));}
 const base=Math.min(...heights)-.12,top=p.y-.64,h=top-base;assert(h>.1&&h<8.1);ends.push({x:p.x,y:base+h/2,z:p.z,w:1.7,l:1.7,h,base,top});}
 batch(group,ends,stone,'Actual widened truss end foundations');
 for(let i=0;i<nodes.length;i++){const node=nodes[i];for(let s=0;s<2;s++)checkedBeam(node.base[s],node.top[s],.14,'Truss vertical portal',samples);checkedBeam(node.top[0],node.top[1],.16,'Truss overhead portal',samples);if(!i)continue;const prev=nodes[i-1];for(let s=0;s<2;s++){checkedBeam(prev.base[s],node.base[s],.18,'Truss lower steel chord',samples);checkedBeam(prev.top[s],node.top[s],.18,'Truss upper steel chord',samples);checkedBeam(prev.base[s],node.top[s],.14,'Truss diagonal brace',samples);checkedBeam(prev.top[s],node.base[s],.14,'Truss diagonal counterbrace',samples);}}
 // Actual rigid coach geometry, projected at its two bogies. Check swept
 // side and head clearance against all beam samples, not just centreline.
 for(let d=gap.start-6;d<=gap.end+6;d+=.25){const a=atArc(d-3.15),b=atArc(d+3.15),D=dist(a,b),dx=(b.x-a.x)/D,dz=(b.z-a.z)/D,grade=(b.y-a.y)/D,c={x:(a.x+b.x)/2,z:(a.z+b.z)/2,y:(a.y+b.y)/2};for(const p of samples){
 const X=p.x-c.x,Z=p.z-c.z,long=X*dx+Z*dz,lateral=X*dz-Z*dx;if(Math.abs(long)>NATIONAL_EAST_BODY.half+p.r)continue;trussCoachChecks++;const h=p.y-c.y-grade*long;let separation=Math.max(Math.abs(lateral)-NATIONAL_EAST_BODY.width-p.r,h-NATIONAL_EAST_BODY.height-p.r,-h-p.r);
 minimumBodyGap=Math.min(minimumBodyGap,separation);assert(separation>.04,'truss coach clearance '+JSON.stringify({d,long,lateral,h,separation}));}}
 trusses.push({length:gap.length,panels:n,abutments:ends.length,beamPoints:samples.length});
 }
 assert(maxSpan<=45||trusses.length===spans.filter(x=>x.length>45).length,'unresolved bridge span');

 batch(group,ties,dark,'Railway sleepers');batch(group,piers,stone,'Surveyed ground foundations');group.updateMatrixWorld(true);
 const ray=new T.Raycaster(),up=new T.Vector3(0,1,0),down=new T.Vector3(0,-1,0);let meshHits=0,maxError=0;
 for(let i=0;i<rows.length-1;i++){const a=rows[i],b=rows[i+1];for(const t of [0,.25,.5,.75,1]){const p=interp(a,b,t);for(let o=-2;o<=2;o+=.5){const v=side(p,o);assert(!permitted(v.x,v.z,p.y),'footprint clearance');const roads=actualRoad(v.x,v.z);if(roads&&Math.abs(o)<=1.5){ray.set(new T.Vector3(v.x,roads.y+.02,v.z),up);const h=ray.intersectObject(soffit,false)[0];assert(h,'road soffit mesh missing');const gap=h.point.y-roads.y;assert(gap>=4.49,'native girder underside clearance '+gap);roadMin=Math.min(roadMin,gap);roadProbes++;}}}
 if(i%5===0){const p=interp(a,b,.5);for(const [mesh,o,h] of [[deck,0,-.07],[rails[0],-.72,.232],[rails[1],.72,.232]]){const v=side(p,o,h);ray.set(new T.Vector3(v.x,v.y+5,v.z),down);const hit=ray.intersectObject(mesh,false)[0];assert(hit,'native track mesh miss');const err=Math.abs(hit.point.y-v.y);assert(err<.01,'native mesh alignment');maxError=Math.max(maxError,err);meshHits++;}}
 }
 evidence.push({lane:q.lane,length:arc.at(-1),piers:piers.length,ties:ties.length,maxSpan,maxGrade,minRadius,roadMin:Number.isFinite(roadMin)?roadMin:null,roadProbes,meshHits,maxError,trusses,trussBeamTests,trussCoachChecks,minimumBodyGap:Number.isFinite(minimumBodyGap)?minimumBodyGap:null});
}
assert(evidence.some(e=>e.roadProbes>0)&&service.candidate&&!service.live&&network.cedarThrough.plan.east===localOriginal.east);console.log('PASS INACTIVE 2.3KM PHYSICAL DIRECTIONAL VIADUCT',JSON.stringify({evidence,stats,notConnected:true,notPublished:true}));pilotRoot.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());revised.dispose();eastMesh.dispose();originMesh.dispose();network.dispose();westCorridor.dispose();