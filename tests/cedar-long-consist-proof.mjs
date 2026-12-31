import assert from 'node:assert/strict';import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createArcadeExpressway} from '../assets/drone/arcade-expressway.js';
import {createCountryCorridor} from '../assets/drone/country-corridor.js';
import {createRegionalShuttle,createSatelliteRail,createRegionalInterchange,combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';
import {createMountainRail} from '../assets/drone/mountain-rail.js';
import {createEastRailCorridor} from '../assets/drone/east-rail-corridor.js';
import {activateCedarThroughRail,planCedarThroughRail,cedarThroughTrainState} from '../assets/drone/cedar-through-rail.js';
import {regionalDisembarkPoint,retryRegionalArrival} from '../assets/drone/rail-travel.js';
import {advanceWalk} from '../assets/drone/pedestrian.js';
import {scenicRailPose,scenicRailCabinPose} from '../assets/drone/scenic-transit.js';
import {upgradeRegionalRailcars} from '../assets/drone/regional-railcar-visual.js';
const scene=new T.Scene(),b=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:b,lite:true}),hw=createContinentalHighway(scene,{terrain:createContinentalProfile(b,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground}),net=createCapitalNetwork(scene,{highway:hw}),cedar=createCedarJunction(scene,{base:net}),apex=createArcadeExpressway(scene,{base:cedar.profile,connector:hw}),base=apex.profile,country=createCountryCorridor(scene,{base,cedar}),profile=country.profile,road=(x,z)=>country.sample(x,z)||apex.combinedSample(x,z)||cedar.sample(x,z)||hw.sample(x,z),solids=[...net.plots,...cedar.plots].map(q=>q.bounds);
const old=createRegionalShuttle(scene,{profile,roadSample:road,solidBounds:solids}),west=createSatelliteRail(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:old}),mountain=createMountainRail(scene,{profile,roadSample:road,roadSections:hw.sections,solidBounds:solids}),first=combineRegionalShuttles(combineRegionalShuttles(old,west),mountain),inter=createRegionalInterchange(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:first}),existing=combineRegionalShuttles(first,inter),east=createEastRailCorridor(scene,{profile,roadSample:road,countryCorridor:country,existingShuttle:existing,solidBounds:solids}),network=combineRegionalShuttles(existing,east);
const debug=[],options={profile,roadSample:road,solidBounds:solids,debug};
const survey=planCedarThroughRail(network,options);assert(survey,'actual Cedar gap and train clearance survey must accept '+JSON.stringify(debug));
const [start,s1,s2,end]=survey.stations;
assert.equal(network.planJourney(network.stationNear(start.arrival),end.id,0),null,'before actual geometry legacy shuttles remain independent');
assert.equal(planCedarThroughRail(network,{...options,roadSample:(x,z)=>x>800&&x<802?{y:21}:road(x,z)}),null,'injected roadway in footprint fails closed');
assert.equal(planCedarThroughRail(network,{...options,solidBounds:[...solids,{minX:801,maxX:803,minZ:-1286,maxZ:-1274,minY:0,maxY:30}]}),null,'occupied gap fails closed');
activateCedarThroughRail(network,options);const joined=network.cedarThrough;assert(joined,'same train service after physical rail verification '+JSON.stringify(debug));assert.equal(joined.geometry.railMeshes.length,4);assert(joined.geometry.maxRailError===undefined||joined.stats.maxRailError<.004);assert.equal(joined.stats.openLine,true);
assert.equal(joined.stats.coachCount,3,'actual three-coach service must pass full survey: '+JSON.stringify(debug));
const buffers=[];for(const l of [west,east])l.root.traverse(o=>{if(o.name==='Terminal buffer stop')buffers.push(o)});assert.equal(buffers.length,8);assert.equal(buffers.filter(b=>b.visible).length,4,'only connected ends lose buffers');
const twins=east.root.children.filter(o=>o.name.startsWith('Actual scenic blue mountain passenger train'));assert.equal(twins.length,2);const coupled=east.root.children.filter(o=>o.userData?.cedarCoupledCoach);assert.equal(coupled.length,4);const allCoaches=[...twins,...coupled];assert(west.root.children.filter(o=>o.name.startsWith('Actual regional passenger carriage')).every(o=>!o.visible));
const visuals=upgradeRegionalRailcars(network);assert(visuals.records.filter(r=>r.g.userData.cedarCoupledCoach).length===4);
let plans=0,stops=0,minTrackGap=Infinity,maxStep=0,connVisits=0;
for(let t=0;t<1200;t+=1){const a=cedarThroughTrainState(joined.plan,t,0),b=cedarThroughTrainState(joined.plan,t,1);assert(a.x===a.x&&b.x===b.x);if(a.x>=792&&a.x<=820)connVisits++;if(t>0){const p=cedarThroughTrainState(joined.plan,t-1,0),d=Math.hypot(a.x-p.x,a.z-p.z);maxStep=Math.max(maxStep,d);assert(d<30)}if(a.dwell)stops++;if(Math.abs(a.x-b.x)<10)minTrackGap=Math.min(minTrackGap,Math.hypot(a.x-b.x,a.z-b.z));}
assert(connVisits>0&&stops>0&&minTrackGap>5.5);
for(const from of joined.plan.stations)for(const to of joined.plan.stations)if(from!==to)for(let t=0;t<1200;t+=113){
 const spot=network.stationNear(from.arrival),j=network.planJourney(spot,to.id,t);assert(j?.through);const board=network.journeyPose(j,j.boardAt),arr=network.journeyPose(j,j.arriveAt);assert(board.train.dwell&&board.train.station===from.index&&board.train.door>=.99);assert.equal(arr.stage,'arrived');assert.equal(arr.train.station,to.index);assert.equal(arr.train.trainId,board.train.trainId);
 const p=regionalDisembarkPoint(j,arr,{floorAt:(x,z,o)=>network.walkSurface(x,z,o),clear:()=>true});assert(p&&network.stationNear(p)?.station.id===to.id);
 const same={...j};assert(retryRegionalArrival(same,j.stopAt+7.01));assert.equal(network.journeyPose(same,same.arriveAt).stage,'arrived');plans++}
assert(!network.stationNear({...start.arrival,rideMode:'drone'}));assert(!network.stationNear({...start.arrival,x:520}));
assert.equal(network.destinationsFor(network.stationNear(start.arrival)).length,3);
assert.equal(network.destinationsFor(network.stationNear(old.stations[0].arrival)).length,1,'other original line unaffected');
// Exactly two intermediate stops on a single through ride, same visual group
// follows both old straight line and new curved section, matching actual state.
const j=network.planJourney(network.stationNear(start.arrival),end.id,0);let intermediate=new Set(),seenJoin=false,visualSamples=0,last=null;
for(let t=j.boardAt;t<=j.arriveAt;t+=.25){const p=network.journeyPose(j,t),train=p.train;network.update(t,{x:train.x,z:train.z,y:train.y});scene.updateMatrixWorld(true);const car=twins[j.lane];assert(Math.hypot(car.position.x-train.x,car.position.z-train.z,car.position.y-train.y)<1e-6);assert.equal(p.train.trainId,'cedar-through-'+j.lane);assert.equal(train.coaches.length,3);const front=scenicRailPose({train,bodyLength:10}),head=train.coaches[train.direction<0?0:2];assert(Math.hypot(front.position[0]-head.x,front.position[2]-head.z)>5.1);assert(Math.hypot(front.position[0]-head.x,front.position[2]-head.z)<5.3);const cabin=scenicRailCabinPose({train});assert(Math.hypot(cabin.position[0]-train.x,cabin.position[2]-train.z)<4);for(const c of train.coaches){const mesh=allCoaches.find(g=>g.userData.cedarTrainId===train.trainId&&g.userData.cedarCoachIndex===c.coach);assert(mesh);assert(Math.hypot(mesh.position.x-c.x,mesh.position.y-c.y,mesh.position.z-c.z)<1e-6);const leaves=mesh.getObjectByName('Actual mountain station sliding doors');assert(leaves?.isInstancedMesh);assert(network.nearObstacles(c.x,c.z,3).some(b=>b.kind==='Cedar through passenger train'));}
 const parts=network.nearObstacles(train.x,train.z,4);assert(parts.some(b=>b.kind==='Cedar through passenger train'));assert(!parts.some(b=>b.kind==='regional passenger train'||b.kind==='Mountain passenger train'&&Math.abs((b.minX+b.maxX)/2-train.x)<5));if(train.dwell&&train.station!==0&&train.station!==3){intermediate.add(train.station);assert.equal(p.stage,'aboard')}if(train.x>=792&&train.x<=820)seenJoin=true;if(last)assert(Math.hypot(train.x-last.x,train.z-last.z)<8);last=train;visualSamples++;}
assert.deepEqual([...intermediate],[1,2]);assert(seenJoin);
// Existing central walkway and access remain physical on the joined service.
const walk=joined.plan.overpass, floor=(x,z,o={})=>network.walkSurface(x,z,o)||road(x,z)||{y:profile.heightAt(x,z),kind:'ground'},target=west.stations[1];let s={...walk.origin,y:walk.origin.y+.025,walking:true,rideMode:'walk',yaw:0,vx:0,vz:0},i=0,pts=[...walk.paths[0],{x:walk.cx,z:-1280,y:walk.top},...walk.paths[1],target],distance=0;
for(let frames=0;frames<35000&&i<pts.length;frames++){const q=pts[i],d=Math.hypot(q.x-s.x,q.z-s.z);if(d<.24){i++;continue}const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),last={...s};advanceWalk(s,{forward:Math.abs(angle)<.28?.68:0,turn:Math.max(-1,Math.min(1,angle*3))},1/60,network.nearObstacles(s.x,s.z,3),floor);distance+=Math.hypot(s.x-last.x,s.z-last.z)}
assert.equal(i,pts.length,JSON.stringify({i,s,next:pts[i]}));assert.equal(network.stationNear(s)?.station.id,target.id);
const westAccessDistance=distance;
s={...walk.origin,y:walk.origin.y+.025,walking:true,rideMode:'walk',yaw:0,vx:0,vz:0};i=0;pts=[...walk.paths[0],{x:walk.cx,z:-1280,y:walk.top},...walk.paths[2],east.stations[0]];distance=0;
for(let frames=0;frames<35000&&i<pts.length;frames++){const q=pts[i],d=Math.hypot(q.x-s.x,q.z-s.z);if(d<.24){i++;continue}const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),last={...s};advanceWalk(s,{forward:Math.abs(angle)<.28?.68:0,turn:Math.max(-1,Math.min(1,angle*3))},1/60,network.nearObstacles(s.x,s.z,3),floor);distance+=Math.hypot(s.x-last.x,s.z-last.z)}
assert.equal(i,pts.length,JSON.stringify({i,s,next:pts[i]}));assert.equal(network.stationNear(s)?.station.id,east.stations[0].id);
console.log('PASS physical Cedar open through-service',JSON.stringify({stats:joined.stats,survey:survey.ground,plans,intermediate:[...intermediate],connVisits,visualSamples,maxStep,minTrackGap,walkDistance:westAccessDistance,eastWalkDistance:distance,minOverRail:walk.minOverRail,maxGrade:walk.maxGrade,actualMetres:joined.plan.length,travel:j.arriveAt-j.departAt,deviceFPS:'not tested'}));
network.dispose();country.dispose();apex.dispose();cedar.dispose();net.dispose();hw.dispose();original.dispose();
