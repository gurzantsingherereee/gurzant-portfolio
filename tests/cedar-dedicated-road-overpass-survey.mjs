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

const configs=[],smooth=t=>t*t*t*(10+t*(-15+6*t));
for(const lane of [0,1])for(const endOffset of lane===0?[36,40,44,48,52]:[16])for(const lo of lane===0?[1480,1620,1750]:[1320])for(const hi of [1800,1880,1950]){
 const startOffset=lane===0?12:8,slope=lane===0?.042:.04,offset=d=>lerp(startOffset,endOffset,smooth(Math.max(0,Math.min(1,(d-lo)/(hi-lo)))));
 const q=scan(lane,offset,slope);let bad=0,first=null;for(let i=0;i<q.ok.length;i++)if(!q.ok[i]&&!(lane===0&&i>=395&&i<=417)){bad++;first??=i;}
 configs.push({lane,endOffset,lo,hi,slope,bad,first,q});
}
for(const lane of [0,1]){const rank=configs.filter(c=>c.lane===lane).sort((a,b)=>a.bad-b.bad);console.log('EAST WIDENING CANDIDATES',JSON.stringify({lane,top:rank.slice(0,5).map(({q,...c})=>({...c,firstReason:q.first}))}));}
function verify(c){const failures=[],q=c.q;let maxGrade=0,maxCurvature=0,minPair=Infinity;
 for(let i=0;i<q.rows.length-1;i++){const a=q.rows[i],b=q.rows[i+1],len=dist(a,b),grade=Math.abs(b.y-a.y)/len;maxGrade=Math.max(maxGrade,grade);const curve=Math.acos(Math.max(-1,Math.min(1,a.dx*b.dx+a.dz*b.dz)))/len;maxCurvature=Math.max(maxCurvature,curve);if(grade>.04501||curve>1/55){if(failures.length<12)failures.push({lane:c.lane,d:i,reason:'actual grade or curve',grade,curve});}
 for(const t of [0,.25,.5,.75,1]){const p={x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),y:lerp(a.y,b.y,t),dx:lerp(a.dx,b.dx,t),dz:lerp(a.dz,b.dz,t)},n=Math.hypot(p.dx,p.dz);p.dx/=n;p.dz/=n;
 for(let o=-2;o<=2;o+=.5){const x=p.x+p.dz*o,z=p.z-p.dx*o,r=permitted(x,z,p.y);if(r&&failures.length<12)failures.push({lane:c.lane,d:i+t,x,z,y:p.y,r});}}
 }return {failures,maxGrade,minRadius:1/maxCurvature};}
const chosen=[];for(const lane of [1,0]){let winner=null;for(const c of configs.filter(c=>c.lane===lane).sort((a,b)=>a.bad-b.bad).slice(0,6)){const proof=verify(c);console.log('EAST REFINED CANDIDATE',JSON.stringify({lane,offset:c.endOffset,lo:c.lo,hi:c.hi,bad:c.bad,...proof}));if(!proof.failures.length){winner={c,proof};break;}}
 if(winner)chosen.push(winner);else console.log('NO FULL LANE',lane);}
assert.equal(chosen.length,2,'both directions required');const [pairA,pairB]=chosen.map(w=>w.c.q.rows),minPair=Math.min(...pairA.map((p,i)=>dist(p,pairB[i])));
assert(minPair>=5,'paired direction clearance');assert(stats.retiredReserve>0&&stats.overpassReserve>0&&stats.minRoof>.55);
console.log('PASS 2.3KM ROAD GRADE-SEPARATED DIRECTIONAL SURVEY ONLY',JSON.stringify({length,chosen:chosen.map(({c,proof})=>({lane:c.lane,startOffset:c.lane===0?12:8,endOffset:c.endOffset,lo:c.lo,hi:c.hi,slope:c.slope,grade:proof.maxGrade,minRadius:proof.minRadius})),minPair,stats}));
revised.dispose();eastMesh.dispose();originMesh.dispose();network.dispose();westCorridor.dispose();
