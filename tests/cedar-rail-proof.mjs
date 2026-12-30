// Actual rendered rail geometry, controller walk, and physical schedule.
// Uses the actual Cedar road planner and real sidewalk, not a fixture.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createRegionalShuttle,createSatelliteRail,combineRegionalShuttles,regionalTrainState} from '../assets/drone/regional-shuttle.js';
import {advanceWalk} from '../assets/drone/pedestrian.js';
const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(base,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground});
const network=createCapitalNetwork(scene,{highway}),cedarRoad=createCedarJunction(scene,{base:network});assert(cedarRoad);
const solids=[...network.plots,...cedarRoad.plots].map(p=>p.bounds),profile=cedarRoad.profile,roadSample=cedarRoad.sample;
assert.equal(cedarRoad.localSample(780,-1244.6)?.kind,'sidewalk');
const originalLine=createRegionalShuttle(scene,{profile,roadSample:network.sample,solidBounds:solids});assert(originalLine);
const satellite=createSatelliteRail(scene,{profile,roadSample,solidBounds:solids,existingShuttle:originalLine});assert(satellite,'surveyed physical extension');
const combined=combineRegionalShuttles(originalLine,satellite),[east,cedar]=satellite.stations,old=originalLine.stations[1],plan=satellite.plan;
assert.equal(combined.stations.length,4);assert.equal(combined.destinationsFor(combined.stationNear(old.arrival)).length,1);assert.equal(combined.planJourney(combined.stationNear(old.arrival),cedar.id,0),null,'no direct teleport across independent services');
const ray=new T.Raycaster(),physical=[],railMeshes=[];combined.root.traverse(o=>{if(o.isMesh&&['Walkable station island platform','Connected raised station footpath'].includes(o.name))physical.push(o);if(o.isMesh&&o.name==='Continuous running rail'&&o.parent===satellite.root)railMeshes.push(o)});
scene.updateMatrixWorld(true);
function height(x,z,objects){ray.set(new T.Vector3(x,150,z),new T.Vector3(0,-1,0));return ray.intersectObjects(objects,false)[0]?.point.y;}
let railProbes=0,walkProbes=0,minTerrainGap=Infinity,minRailTerrain=Infinity,maxDelta=0;
for(let x=plan.config.MIN+.2;x<plan.config.MAX;x+=3.7)for(const lane of [-3,3])for(const off of [-.72,.72]){
 const z=plan.config.Z+lane+off,actual=height(x,z,railMeshes);assert(Number.isFinite(actual));assert(Math.abs(actual-(plan.railY+.235))<.001);
 assert(!roadSample(x,z));minRailTerrain=Math.min(minRailTerrain,actual-profile.heightAt(x,z));railProbes++;
}
for(const a of plan.approaches)for(let i=0;i<a.sections.length;i++){
 for(const frac of [.15,.50,.85]){const p=a.sections[i].a,q=a.sections[i].b,x=p.x+(q.x-p.x)*frac,z=p.z+(q.z-p.z)*frac;
  const sampled=combined.walkSurface(x,z),actual=height(x,z,physical);if(!sampled||!Number.isFinite(actual))continue;
  assert(Math.abs(actual-sampled.y)<.003,JSON.stringify({sampled,actual,x,z}));maxDelta=Math.max(maxDelta,Math.abs(actual-sampled.y));
  if(i>2)minTerrainGap=Math.min(minTerrainGap,actual-profile.heightAt(x,z));walkProbes++;
 }
}
assert(walkProbes>200&&railProbes>400&&minTerrainGap>=-.04&&minRailTerrain>.6);
function floor(x,z,opts={}){return combined.walkSurface(x,z,opts)||(()=>{const q=roadSample(x,z)||{y:profile.heightAt(x,z),kind:'ground'};return !Number.isFinite(opts.priorY)||Math.abs(q.y-opts.priorY+.025)<.5?q:null})()}
function walk(start,waypoints){
 let s={...start,y:start.y+.025,walking:true,rideMode:'walk',yaw:0,vx:0,vz:0};let i=0,dist=0;
 for(let frame=0;frame<26000&&i<waypoints.length;frame++){
  const q=waypoints[i],d=Math.hypot(q.x-s.x,q.z-s.z);if(d<.22){i++;continue;}
  const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),old={x:s.x,z:s.z};
  advanceWalk(s,{forward:Math.abs(angle)<.28?.65:0,turn:Math.max(-1,Math.min(1,angle*3))},1/60,[...combined.nearObstacles(s.x,s.z,3),...solids.filter(b=>s.x>b.minX-2&&s.x<b.maxX+2&&s.z>b.minZ-2&&s.z<b.maxZ+2)],floor);dist+=Math.hypot(s.x-old.x,s.z-old.z);
 }
 assert.equal(i,waypoints.length,'real walk stuck '+JSON.stringify({i,s,next:waypoints[i]}));return{state:s,distance:dist};
}
const forward=(a,s)=>[...a.points.filter((_,i)=>i%2===0),a.end,{x:s.x,z:s.z}];
const eastWalk=walk({...old.arrival,y:old.y},forward(plan.approaches[0],east));assert.equal(combined.stationNear(eastWalk.state)?.station.id,east.id);
const cedarBack=walk({...cedar.arrival,y:cedar.y},[...forward(plan.approaches[1],cedar)].reverse());assert(Math.hypot(cedarBack.state.x-780,cedarBack.state.z+1244.6)<.4);
const cedarBoard=walk(plan.approaches[1].start,forward(plan.approaches[1],cedar));assert.equal(combined.stationNear(cedarBoard.state)?.station.id,cedar.id);
let clocks=0,minTrainSeparation=Infinity,minPlatformGap=Infinity;
for(const from of satellite.stations)for(const to of satellite.stations)if(from!==to)for(let t=0;t<200;t+=.7){
 const j=combined.planJourney(combined.stationNear(from.arrival),to.id,t);assert(j&&j.boardAt>=t&&j.arriveAt>j.boardAt);assert.equal(combined.journeyPose(j,j.boardAt).train.door,1);
 const arr=combined.journeyPose(j,j.arriveAt);assert.equal(arr.stage,'arrived');assert.equal(arr.train.door,1);assert.equal(arr.arrival,to.arrival);assert(combined.stationNear(arr.arrival));clocks++;
}
for(let t=0;t<plan.config.CYCLE;t+=.75){combined.update(t,{x:575,z:-1280});combined.root.updateMatrixWorld(true);
 const trains=satellite.root.children.filter(o=>o.name.startsWith('Actual regional passenger carriage')),b=trains.map(o=>new T.Box3().setFromObject(o));
 assert.equal(b.length,2);minTrainSeparation=Math.min(minTrainSeparation,b[1].min.z-b[0].max.z);minPlatformGap=Math.min(minPlatformGap,east.minZ-b[0].max.z,b[1].min.z-east.maxZ);
 for(let i=0;i<2;i++){const v=regionalTrainState(t,i,plan.railY,plan.config);assert(Math.abs(trains[i].position.x-v.x)<1e-7);assert(b[i].min.x>plan.config.MIN+.3&&b[i].max.x<plan.config.MAX-.3);}
}
assert(minTrainSeparation>3.4&&minPlatformGap>.025);
assert(!combined.stationNear({...cedar.arrival,rideMode:'drone'}));assert(!combined.stationNear({x:560,y:plan.railY+.91,z:plan.config.Z,rideMode:'walk'}));
console.log(JSON.stringify({length:plan.length,serviceLength:plan.serviceLength,railY:plan.railY,transfer:plan.approaches[0].length,cedarRamp:plan.approaches[1].length,railProbes,walkProbes,clocks,minTerrainGap,minRailTerrain,maxDelta,minTrainSeparation,minPlatformGap,eastWalk,cedarBack,cedarBoard,deviceFPS:'not tested'}));
combined.dispose();cedarRoad.dispose();network.dispose();highway.dispose();original.dispose();
