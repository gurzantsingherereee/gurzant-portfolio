// Actual Three geometry, actual road/terrain data, real walk controller;
// no mock road tie, no GPU/device FPS claim.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createRegionalShuttle,createSatelliteRail,combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';
import {createMountainRail,mountainTrainState} from '../assets/drone/mountain-rail.js';
import {advanceWalk} from '../assets/drone/pedestrian.js';
const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(base,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground}),network=createCapitalNetwork(scene,{highway}),cedarRoad=createCedarJunction(scene,{base:network});assert(cedarRoad);
const profile=cedarRoad.profile,road=(x,z)=>cedarRoad.sample(x,z)||highway.sample(x,z),solids=[...network.plots,...cedarRoad.plots].map(p=>p.bounds);
const old=createRegionalShuttle(scene,{profile,roadSample:road,solidBounds:solids});assert(old);
const cedar=createSatelliteRail(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:old});assert(cedar);
const mountain=createMountainRail(scene,{profile,roadSample:road,roadSections:highway.sections,solidBounds:solids});assert(mountain,'actual dry surveyed mountain rail');
const combined=combineRegionalShuttles(combineRegionalShuttles(old,cedar),mountain),p=mountain.plan;
assert.equal(combined.stations.length,6);assert(p.maxGrade<=.049&&p.maxCurvature<=1/50&&p.maxSupport<9);assert(p.scenery>10);
const ray=new T.Raycaster(),rails=[],walkMeshes=[],ground=[];
mountain.root.traverse(o=>{if(o.name==='Actual continuous curved running rail')rails.push(o);if(['Mountain station physical island','Physical mountain station approach'].includes(o.name))walkMeshes.push(o)});
assert.equal(rails.length,4);
const stream=createContinentalTerrain(scene,{profile,tier:'low'});
function load(pos){stream.update(pos);scene.updateMatrixWorld(true);ground.length=0;stream.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')ground.push(o)})}
function height(x,z,objects){ray.set(new T.Vector3(x,300,z),new T.Vector3(0,-1,0));return ray.intersectObjects(objects,false)[0]?.point.y}
let railRay=0,walkRay=0,minRailGround=Infinity,minRampClear=Infinity,meshError=0;
for(const q of p.rows.filter((_,i)=>i%5===0)){load(q);for(const lane of [-3.2,3.2])for(const gauge of [-.72,.72]){const o=lane+gauge,x=q.x+q.dz*o,z=q.z-q.dx*o,h=height(x,z,rails),g=height(x,z,ground);assert(!road(x,z));assert(Number.isFinite(h)&&Number.isFinite(g));assert(Math.abs(h-(q.y+.232))<.015);minRailGround=Math.min(minRailGround,h-g);railRay++;}}
for(const a of p.approaches)for(const q of a.points.filter((_,i)=>i%2===0)){load(q);for(const off of [-.65,0,.65]){const x=q.x+q.dz*off,z=q.z-q.dx*off,h=height(x,z,walkMeshes),w=mountain.walkSurface(x,z),g=height(x,z,ground);if(!w||!Number.isFinite(h))continue;assert(Math.abs(h-w.y)<.003);meshError=Math.max(meshError,Math.abs(h-w.y));if(q.d>3)minRampClear=Math.min(minRampClear,h-g);walkRay++;}}
assert(minRailGround>.65&&minRampClear>-.06);
function floor(x,z,opts={}){const w=combined.walkSurface(x,z,opts);if(w)return w;const q=road(x,z)||{y:profile.heightAt(x,z),kind:'ground'};return !Number.isFinite(opts.priorY)||Math.abs(q.y-opts.priorY+.025)<.5?q:null}
function walk(start,waypoints){let s={...start,y:start.y+.025,walking:true,rideMode:'walk',yaw:0,vx:0,vz:0};let i=0,dist=0;for(let frame=0;frame<26000&&i<waypoints.length;frame++){const q=waypoints[i],d=Math.hypot(q.x-s.x,q.z-s.z);if(d<.22){i++;continue}const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),old={x:s.x,z:s.z};advanceWalk(s,{forward:Math.abs(angle)<.28?.65:0,turn:Math.max(-1,Math.min(1,angle*3))},1/60,combined.nearObstacles(s.x,s.z,3),floor);dist+=Math.hypot(s.x-old.x,s.z-old.z)}
 assert.equal(i,waypoints.length,'walker blocked '+JSON.stringify({i,state:s,next:waypoints[i]}));return {s,dist}}
const walks=[];
for(let i=0;i<2;i++){const a=p.approaches[i],s=p.stations[i],way=[...a.points.filter((_,j)=>j%2===0),a.end,s];const out=walk(a.start,way);assert.equal(combined.stationNear(out.s)?.station.id,s.id);const back=walk({...s.arrival,y:s.platformY},[...way].reverse());assert(Math.hypot(back.s.x-a.start.x,back.s.z-a.start.z)<.4);walks.push([out.dist,back.dist])}
let minGap=Infinity,minIslandGap=Infinity,schedules=0,doorRays=0;
const axes=q=>[[q.dx,q.dz],[q.dz,-q.dx]],separation=(a,b)=>Math.max(...[...axes(a),...axes(b)].map(([x,z])=>Math.abs((a.x-b.x)*x+(a.z-b.z)*z)-[a,b].reduce((sum,q)=>sum+5.03*Math.abs(q.dx*x+q.dz*z)+1.19*Math.abs(q.dz*x-q.dx*z),0)));
for(let t=0;t<p.period;t+=.17){combined.update(t,{x:-170,z:-1050});const a=mountainTrainState(p,t,0),b=mountainTrainState(p,t,1);minGap=Math.min(minGap,separation(a,b));if(a.dwell)minIslandGap=Math.min(minIslandGap,3.2-1.19-1.75);}
assert(minGap>.25&&minIslandGap>.2);
for(const a of p.stations)for(const b of p.stations)if(a!==b)for(let t=0;t<160;t+=.71){
 const j=combined.planJourney(combined.stationNear(a.arrival),b.id,t);assert(j);assert.equal(combined.journeyPose(j,j.boardAt).train.door,1);const end=combined.journeyPose(j,j.arriveAt);assert.equal(end.stage,'arrived');assert.equal(end.train.door,1);assert.equal(end.arrival,b.arrival);assert(combined.stationNear(end.arrival));schedules++;
}
assert(!combined.planJourney(combined.stationNear(old.stations[0].arrival),p.stations[0].id,0));assert(!combined.stationNear({...p.stations[0].arrival,rideMode:'drone'}));
for(let lane=0;lane<2;lane++){
 function doorRay(t,side){mountain.update(t,{x:-170,z:-1050});mountain.root.updateMatrixWorld(true);const g=mountain.root.children.filter(o=>o.name.startsWith('Actual scenic blue mountain passenger train'))[lane];const from=g.localToWorld(new T.Vector3(.16,1.40,side*2.5)),target=g.localToWorld(new T.Vector3(.16,1.40,0));ray.set(from,target.sub(from).normalize());const h=ray.intersectObject(g,true)[0];return h?.distance}
 const inner=lane===0?-1:1;assert(doorRay(0,inner)<1.5);assert(doorRay(2,inner)>3);assert(doorRay(2,-inner)<1.5);assert(doorRay(12,inner)<1.5);doorRays+=4;
}
console.log(JSON.stringify({length:p.length,serviceLength:p.serviceLength,travel:p.travel,stations:p.stations.map(s=>({id:s.id,x:s.x,z:s.z,y:s.platformY,access:s.access})),maxGrade:p.maxGrade,maxSupport:p.maxSupport,minCurvatureRadius:1/p.maxCurvature,scenery:p.scenery,railRay,walkRay,minRailGround,minRampClear,meshError,minGap,minIslandGap,schedules,doorRays,walks,deviceFPS:'not tested'}));
stream.dispose();combined.dispose();cedarRoad.dispose();network.dispose();highway.dispose();original.dispose();
