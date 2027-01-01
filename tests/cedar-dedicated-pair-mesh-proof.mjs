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
 for(let d=0;d<=length;d+=step){const p=pathAt(path.rows,start+d);rows.push({...p,x:p.x-p.dz*sign*offset,z:p.z+p.dx*sign*offset,d});}
 for(let i=0;i<rows.length;i++){const p=rows[i],a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],L=dist(a,b);p.dx=(b.x-a.x)/L;p.dz=(b.z-a.z)/L;}
 // Rolling upper envelope: at least 1.2m above highest point;
 // convolution is made conservative by taking the outer 12m max before smoothing.
 const floors=rows.map(p=>Math.max(...[-2,-1,0,1,2].map(o=>actualProfile.heightAt(p.x+p.dz*o,p.z-p.dx*o)))+1.2);
 const ceilings=rows.map(p=>Math.min(...[-2,-1,0,1,2].map(o=>actualProfile.heightAt(p.x+p.dz*o,p.z-p.dx*o)))+8);
 const envelope=floors.map((h,i)=>Math.max(...floors.slice(Math.max(0,i-12),i+13)));
 for(let i=1;i<rows.length;i++)envelope[i]=Math.max(envelope[i],envelope[i-1]-slope*dist(rows[i],rows[i-1]));
 for(let i=rows.length-2;i>=0;i--)envelope[i]=Math.max(envelope[i],envelope[i+1]-slope*dist(rows[i],rows[i+1]));
 for(let i=0;i<rows.length;i++){const p=rows[i];let sum=0,n=0;for(let j=Math.max(0,i-10);j<=Math.min(rows.length-1,i+10);j++){sum+=envelope[j];n++;}p.y=sum/n;}
 for(let i=0;i<rows.length;i++){const p=rows[i],a=rows[Math.max(0,i-1)],b=rows[Math.min(rows.length-1,i+1)],delta=dist(a,b),grade=Math.abs(b.y-a.y)/delta,curv=Math.acos(Math.max(-1,Math.min(1,a.dx*b.dx+a.dz*b.dz)))/delta,reasons=new Set();
 if(grade>.04501)reasons.add('grade');if(curv>1/55)reasons.add('curve');
 if(p.y<floors[i]-.4||p.y>ceilings[i])reasons.add('support envelope');
 const obstacles=[...network.nearObstacles(p.x,p.z,6),...originMesh.nearObstacles(p.x,p.z,6),...eastMesh.nearObstacles(p.x,p.z,6),...revised.line.nearObstacles(p.x,p.z,6)].filter(staticObstacle);
 for(const o of [-2,-1,0,1,2]){const x=p.x+p.dz*o,z=p.z-p.dx*o,h=actualProfile.heightAt(x,z);
 if(!Number.isFinite(h)||!isProtectedSoutheastPhysical(x,z))reasons.add('outside surveyed ground');
 if(actualProfile.waterAt(x,z,.25))reasons.add('water crossing');
 if(p.y-h<.8||p.y-h>8)reasons.add('support envelope');
 if(actualRoad(x,z))reasons.add('road or highway crossing');
 if(airports.some(q=>Math.hypot(x-q.x,z-q.z)<q.radius+8))reasons.add('airport reserve');
 if(network.reserve(x,z,.25))reasons.add('existing railway reserve');
 if((solidIndex.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]).some(q=>hit(q,x,z)&&q.maxY>h&&q.minY<p.y+3.2))reasons.add('existing development');
 if(obstacles.some(q=>hit(q,x,z)&&q.maxY>h+.05&&q.minY<p.y+3.2))reasons.add('existing rail structure');
 }
 ok.push(!reasons.size);for(const r of reasons){counts[r]=(counts[r]||0)+1;if(!first[r])first[r]={d:p.d,x:p.x,z:p.z,y:p.y};}
 }
 return {lane,offset,slope,clear:ok.filter(Boolean).length,counts,first,ok,rows};
}

const records=[];for(const slope of [.032,.040,.042])for(const lane of [0,1])for(const offset of offsets){const r=scan(lane,offset,slope);records.push(r);}
const pairs=[];for(const a of records.filter(r=>r.lane===0))for(const b of records.filter(r=>r.lane===1)){
 let start=null,best={length:0},clear=0;
 for(let i=0;i<=a.ok.length;i++){const good=a.ok[i]&&b.ok[i]&&dist(a.rows[i],b.rows[i])>=5;
 if(good){clear++;start??=i;}else if(start!==null){const n=(i-1-start)*step;if(n>best.length)best={start:start*step,end:(i-1)*step,length:n};start=null;}}
 pairs.push({left:a.offset,right:b.offset,lgrade:a.slope,rgrade:b.slope,clear,longest:best});}
pairs.sort((a,b)=>b.longest.length-a.longest.length||b.clear-a.clear);console.log('PILOT OPTIMIZED PAIRS',JSON.stringify(pairs.slice(0,4)));
function clearPoint(x,z,y){const h=actualProfile.heightAt(x,z);
 if(!Number.isFinite(h)||!isProtectedSoutheastPhysical(x,z)||actualProfile.waterAt(x,z,.25)||y-h<.8||y-h>8||actualRoad(x,z)||airports.some(q=>Math.hypot(x-q.x,z-q.z)<q.radius+8)||network.reserve(x,z,.25))return false;
 const obs=[...network.nearObstacles(x,z,1),...originMesh.nearObstacles(x,z,1),...eastMesh.nearObstacles(x,z,1),...revised.line.nearObstacles(x,z,1)].filter(staticObstacle);
 return !(solidIndex.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]).some(q=>hit(q,x,z)&&q.maxY>h&&q.minY<y+3.2)&&!obs.some(q=>hit(q,x,z)&&q.maxY>h+.05&&q.minY<y+3.2);}
const side=(p,o,h=0)=>({x:p.x+p.dz*o,z:p.z-p.dx*o,y:p.y+h});
const interp=(a,b,t)=>{let dx=lerp(a.dx,b.dx,t),dz=lerp(a.dz,b.dz,t),n=Math.hypot(dx,dz);return {x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),dx:dx/n,dz:dz/n,d:lerp(a.d,b.d,t)}};
function stripClear(rows,i){const a=rows[i],b=rows[i+1];if(!a||!b)return false;
 for(const t of [0,.25,.5,.75,1]){const p=interp(a,b,t);for(let o=-2;o<=2;o+=.5){const q=side(p,o);if(!clearPoint(q.x,q.z,p.y))return false;}}
 return Math.abs(b.y-a.y)/dist(a,b)<=.04501;
}
let candidate=null;
// Refine only top numerical candidates, using native world geometry at 25cm.
for(const pair of pairs.slice(0,12)){const left=records.find(r=>r.lane===0&&r.offset===pair.left&&r.slope===pair.lgrade),right=records.find(r=>r.lane===1&&r.offset===pair.right&&r.slope===pair.rgrade);
 let begin=null,best={length:0};for(let i=pair.longest.start;i<=pair.longest.end;i++){
 const valid=i<pair.longest.end&&stripClear(left.rows,i)&&stripClear(right.rows,i);
 if(valid)begin??=i;else if(begin!==null){const length=i-begin;if(length>best.length)best={start:begin,end:i,length};begin=null;}}
 if(!candidate||best.length>candidate.best.length)candidate={pair,left,right,best};
}
assert(candidate.best.length>=500,JSON.stringify(candidate.best));const {pair,best,left,right}=candidate;
console.log('PILOT QUARTER METRE SAFE',JSON.stringify({pair,best}));
// Native Three mesh, not a live railway: two supported decks, rail heads,
// sleepers & ground piers. Existing game roots and schedules remain untouched.
const pilotRoot=new T.Group();pilotRoot.name='INACTIVE dedicated Cedar pair engineering fixture';scene.add(pilotRoot);
const geos=[],mats=[],makeMat=(color)=>{const m=new T.MeshStandardMaterial({color,side:T.DoubleSide});mats.push(m);return m;},stone=makeMat(0x90958e),steel=makeMat(0x718086),ballast=makeMat(0x555954),dark=makeMat(0x333637);
function strip(parent,rows,a,b,h,material,name){const vertices=[];for(let i=1;i<rows.length;i++){const A=side(rows[i-1],a,h),B=side(rows[i-1],b,h),C=side(rows[i],a,h),D=side(rows[i],b,h);for(const p of [A,C,B,B,C,D])vertices.push(p.x,p.y,p.z);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.computeVertexNormals();g.computeBoundingSphere();geos.push(g);const mesh=new T.Mesh(g,material);mesh.name=name;parent.add(mesh);return mesh;}
const unit=new T.BoxGeometry(1,1,1);geos.push(unit);
function batch(parent,instances,material,name){const mesh=new T.InstancedMesh(unit,material,instances.length),d=new T.Object3D();mesh.name=name;instances.forEach((p,i)=>{d.position.set(p.x,p.y,p.z);d.scale.set(p.w,p.h,p.l);d.rotation.y=p.yaw||0;d.updateMatrix();mesh.setMatrixAt(i,d.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();parent.add(mesh);return mesh;}
const evidence=[];
for(const q of [left,right]){
 const rows=q.rows.slice(best.start,best.end+1),group=new T.Group();pilotRoot.add(group);
 const deck=strip(group,rows,-1.65,1.65,-.07,stone,'Surveyed dedicated deck');strip(group,rows,-1.42,1.42,.015,ballast,'Ballast');
 const rails=[-.72,.72].map(o=>strip(group,rows,o-.055,o+.055,.232,steel,'Running rail'));
 const sleepers=[],piers=[];let arc=0,maxGrade=0,minSupport=Infinity,maxSupport=0,lastPier=-1;
 for(let i=0;i<rows.length;i++){const p=rows[i];if(i){arc+=dist(p,rows[i-1]);maxGrade=Math.max(maxGrade,Math.abs(p.y-rows[i-1].y)/dist(p,rows[i-1]));}
 sleepers.push({x:p.x,y:p.y+.075,z:p.z,w:.19,h:.12,l:2.23,yaw:Math.atan2(-p.dz,p.dx)});
 if(i!==0&&i!==rows.length-1&&i-lastPier<7)continue;
 const footing=[];for(const dx of [-.38,-.19,0,.19,.38])for(const dz of [-.38,-.19,0,.19,.38])footing.push(actualProfile.heightAt(p.x+dx,p.z+dz));const base=Math.min(...footing)-.12,top=p.y-.07,h=top-base;assert(h>.1&&h<8.1,'support height '+h);
 // Pier corner footprint must remain on surveyed natural terrain and clear
 // full existing road and rail reservations. Each pier extends into ground.
 for(const dx of [-.38,0,.38])for(const dz of [-.38,0,.38]){const x=p.x+dx,z=p.z+dz;assert(clearPoint(x,z,p.y),'pier footprint');assert(actualProfile.heightAt(x,z)>=base+.119,'pier foot unsupported');}
 piers.push({x:p.x,y:base+h/2,z:p.z,w:.76,h,l:.76});lastPier=i;minSupport=Math.min(minSupport,h);maxSupport=Math.max(maxSupport,h);
 }
 batch(group,sleepers,dark,'Sleepers');batch(group,piers,stone,'Actual ground piers');
 group.updateMatrixWorld(true);const ray=new T.Raycaster(),origin=new T.Vector3(),down=new T.Vector3(0,-1,0);let rayHits=0,maxError=0;
 for(let i=2;i<rows.length-2;i+=5){const p=interp(rows[i],rows[i+1],.5);for(const [mesh,o,h] of [[deck,0,-.07],[rails[0],-.72,.232],[rails[1],.72,.232]]){const v=side(p,o,h);origin.set(v.x,v.y+5,v.z);ray.set(origin,down);const hits=ray.intersectObject(mesh,false);assert(hits.length,'physical rail/deck ray miss');const e=Math.abs(hits[0].point.y-v.y);assert(e<.01,'mesh height error '+e);maxError=Math.max(maxError,e);rayHits++;}}
 evidence.push({lane:q.lane,offset:q.offset,slope:q.slope,arc,rows:rows.length,piers:piers.length,sleepers:sleepers.length,maxGrade,minSupport,maxSupport,rayHits,maxError});
}
assert(network.cedarThrough.plan.east===localOriginal.east&&network.cedarThrough.plan.east.root===originalRoot,'retained original local line changed');assert(service.candidate&&!service.live);
console.log('PASS INACTIVE PHYSICAL DEDICATED CEDAR PAIR',JSON.stringify({best,pair,evidence,notConnected:true,notPublished:true}));pilotRoot.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());revised.dispose();eastMesh.dispose();originMesh.dispose();network.dispose();westCorridor.dispose();
