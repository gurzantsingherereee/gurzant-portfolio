import test from 'node:test';
import assert from 'node:assert/strict';
import {buildOrganicLaneNetwork} from '../assets/drone/planning/organic-lane-network.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {setOrganicLaneNetwork} from '../assets/drone/planning/organic-runtime.js';
import { PAD, LIMITS, freshFlight, advance, canLand } from '../assets/drone/flight.js';
test('flight remains inside the map and height range', () => {
 const s=freshFlight();
 for(let i=0;i<15000;i++) advance(s,{x:1,z:-1,height:1},1/60);
 assert.equal(s.x,LIMITS.x);assert.equal(s.z,LIMITS.far);assert.equal(s.height,LIMITS.high);
 for(let i=0;i<15000;i++) advance(s,{x:-1,z:1,height:-1},1/60);
 assert.equal(s.x,LIMITS.minX);assert.equal(s.z,LIMITS.near);assert.equal(s.height,LIMITS.low);
});
test('landing requires proximity to the Food pad', () => {
 assert(canLand({x:PAD.x,z:PAD.z}));assert(!canLand(freshFlight()));
});
test('velocity eases toward input and settles after input stops', () => {
 const s=freshFlight();advance(s,{x:1,z:0,height:0},1/60);
 assert(s.vx>0 && s.vx<8.8);
 for(let i=0;i<180;i++)advance(s,{x:0,z:0,height:0},1/60);
 assert(Math.abs(s.vx)<1e-4);
});
import { DISTRICTS, CONTACT, nearestPad, routeInput, distanceToPad } from '../assets/drone/flight.js';
test('all six creative destinations are distinct, reachable and inside the bounds',()=>{
 assert.equal(new Set(DISTRICTS.map(p=>p.id)).size,6);
 const s=freshFlight();
 for(const p of [...DISTRICTS,CONTACT]){
   for(let i=0;i<24000 && distanceToPad(s,p)>1.1;i++)advance(s,routeInput(s,p),1/60);
   assert(canLand(s,p),p.id);assert.equal(nearestPad(s,[...DISTRICTS,CONTACT]).id,p.id);
 }
});
import {CAMERA_MODES,nextCamera,cameraPose,sweepPose} from '../assets/drone/flight.js';
test('camera cycles and sweep resolves finite poses',()=>{const s=freshFlight();assert.equal(nextCamera(2),0);for(let i=0;i<CAMERA_MODES.length;i++)assert(cameraPose(s,i).position.every(Number.isFinite));assert(sweepPose(s,5).target.every(Number.isFinite))});
test('boost increases travel while boundaries remain safe',()=>{const fast=freshFlight(),slow=freshFlight();for(let i=0;i<60;i++){advance(fast,{x:1,z:0,height:0,speed:28},1/60);advance(slow,{x:1,z:0,height:0,speed:14},1/60)}assert(fast.x>slow.x*1.8);for(let i=0;i<6000;i++)advance(fast,{x:1,z:0,height:0,speed:28},1/60);assert(fast.x<=LIMITS.x)});
import {ridePose,characters} from '../assets/drone/city-life.js';
test('metro ride interpolates station to station and exposes seven distinct NPC roles',()=>{const a=DISTRICTS[0],b=DISTRICTS[2];assert(ridePose(a,b,0).position.every(Number.isFinite));assert(ridePose(a,b,1).position.every(Number.isFinite));assert(ridePose(a,b,0).station);assert(!ridePose(a,b,.5).underground);assert.equal(new Set(characters.map(x=>x.id)).size,7)});
import {readProgress,saveProgress,stamp,rewards,RINGS,startRace,raceStep,makePosters,photograph,deliveryStep,danceHit,secretsNear} from '../assets/drone/games.js';
test('progress persists, stamps are unique and rewards unlock at thresholds',()=>{const m=new Map(),storage={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)},p=readProgress(storage);for(const d of [...DISTRICTS,CONTACT])stamp(p,d.id);stamp(p,CONTACT.id);assert.equal(p.stamps.length,7);assert(rewards(p).fireworks&&rewards(p).trail);assert(saveProgress(storage,p));assert.deepEqual(readProgress(storage).stamps,p.stamps)});
test('ring race times gates in order and saves a new best',()=>{const p=readProgress({getItem:()=>null}),r=startRace(1000);for(let i=0;i<RINGS.length;i++)raceStep(r,RINGS[i],2000+i*1000,p);assert(r.done);assert.equal(p.bestRace,8)});
test('photos, delivery, dance and secrets perform deterministic updates',()=>{const p=readProgress({getItem:()=>null}),d=DISTRICTS[0],posters=makePosters({[d.id]:[{id:'existing',name:'existing',image:'local.webp'}]});assert.equal(photograph(p,posters,posters[0].id).id,'existing');assert.equal(photograph(p,posters,posters[0].id),null);assert.equal(p.photos,2);assert(deliveryStep({target:d,done:false},d,p));assert.equal(p.deliveries,1);assert.equal(danceHit(480,0),100);assert(danceHit(240,0)<100);assert(secretsNear({x:DISTRICTS[4].x-43,z:DISTRICTS[4].z},p))});
import {stars,missionFor,reviewMission,groundAllowed,zoneCinematicPose} from '../assets/drone/cinematic.js';
test('mission scoring uses reviewed unique real project IDs; no invented correctness',()=>{const p=readProgress({getItem:()=>null});assert.equal(stars(p),0);const d=DISTRICTS[0],project={id:'one',name:'Existing',role:'Design',image:'own.webp',url:'/projects/one/'};const m=missionFor(project,{[d.id]:[project]});assert(m.brief.startsWith('GAME FICTION:'));assert.equal(m.district,d.id);reviewMission(p,'one');reviewMission(p,'one');assert.equal(stars(p),1);for(let i=0;i<14;i++)reviewMission(p,'real-'+i);assert.equal(stars(p),5)});
test('ride is only allowed on district land or connected road; zone cinematic finite',()=>{assert(groundAllowed(DISTRICTS[0]));assert(!groundAllowed({x:800,z:20}));assert(zoneCinematicPose(freshFlight(),DISTRICTS[0],3).position.every(Number.isFinite))});
import {forwardVector,wrapAngle,cameraPose as followPose} from '../assets/drone/flight.js';
import {aabb,resolveMovement,safeCamera} from '../assets/drone/collision.js';
test('unrestricted heading rotation completes full circles both ways',()=>{const s=freshFlight();for(let i=0;i<240;i++)advance(s,{forward:0,turn:1,height:0},1/60);assert(s.yaw>Math.PI*2);const left=s.yaw;for(let i=0;i<480;i++)advance(s,{forward:0,turn:-1,height:0},1/60);assert(s.yaw<-Math.PI*2);assert(left-s.yaw>Math.PI*4)});
test('heading-relative forward and reverse return to the starting point',()=>{const s=freshFlight();s.yaw=Math.PI/2;const start={...s};for(let i=0;i<90;i++)advance(s,{forward:1,height:0},1/60);assert(s.x<start.x-10);assert(Math.abs(s.z-start.z)<.01);for(let i=0;i<90;i++)advance(s,{forward:-1,height:0},1/60);for(let i=0;i<120;i++)advance(s,{forward:0,height:0},1/60);assert(Math.hypot(s.x-start.x,s.z-start.z)<.2)});
test('camera remains behind yaw, orbit can see rear, and obstacle collision clips camera and motion',()=>{const s=freshFlight();s.yaw=Math.PI/2;const f=forwardVector(s.yaw),a=followPose(s,0);assert((a.position[0]-s.x)*f.x+(a.position[2]-s.z)*f.z<0);const rear=followPose(s,0,Math.PI);assert((rear.position[0]-s.x)*f.x+(rear.position[2]-s.z)*f.z>0);const b=aabb(0,3,0,2,6,2),p={x:-3,y:2,z:0},q={x:-.4,y:2,z:0,vx:5,vz:0,height:4};assert(resolveMovement(q,p,[b]));assert(q.x<=-1.5);const cam=safeCamera([-3,2,0],[3,2,0],[b]);assert(cam[0]<-1.2);assert.equal(wrapAngle(Math.PI*4),-4.898587196589413e-16)});
import {ROAD_LINKS,FAST_TRAVEL_SECONDS,travelPose,LAUNCH} from '../assets/drone/flight.js';
test('adjacent ring districts approximately 8-10 seconds at normal speed; cross-town compact',()=>{const ring=ROAD_LINKS.filter(([a])=>a!==LAUNCH);for(const [a,b] of ring){const t=distanceToPad(a,b)/13.5;assert(t>=8&&t<=10.5,t)}assert(Math.max(...[...DISTRICTS,CONTACT,LAUNCH].flatMap(a=>[...DISTRICTS,CONTACT,LAUNCH].map(b=>distanceToPad(a,b))))/13.5<=31)});
test('automatic travel arrives within five seconds and clears elevated obstacles',()=>{const start=freshFlight(),dest=DISTRICTS[0];assert(FAST_TRAVEL_SECONDS<5);const mid=travelPose(start,dest,.5,24);assert(mid.y>=24);const end=travelPose(start,dest,1,24);assert.equal(end.x,dest.x);assert.equal(end.z,dest.z);assert.equal(end.y,4.4)});

import {trafficRoutes,railRoutes,vehicleMotion,trainMotion,samplePath,RAIL_SURFACE,closestRoad,downtownHighway,HIGHWAY_DECK} from '../assets/drone/traffic-paths.js';
test('traffic follows actual lane paths, elevated downtown and braking rules',()=>{
 const routes=trafficRoutes();assert(routes.length>20);const fly=routes.find(r=>r.id==='downtown-flyover-1');assert(fly);assert(downtownHighway.length>90);
 for(const route of routes){for(let t=0;t<40;t+=.13){for(let i=0;i<route.count;i++){const p=vehicleMotion(route,t,i);assert(Number.isFinite(p.yaw));assert(p.velocity>=0&&p.velocity<=route.speed*1.2);const at=samplePath(route.path,p.distance);assert(Math.hypot(at.x-p.x,at.z-p.z)<.001);assert(Math.abs(at.y-p.y)<.001);if(route.highway)assert(p.y>=.058-1e-8&&p.y<=HIGHWAY_DECK+1e-8)}}}
 const start=vehicleMotion(fly,0,0);assert.equal(start.velocity,0);assert(!start.visible);
 // Legacy route is retained for compatibility, but the actual world uses validated V2 lanes.
 const lanes=buildOrganicLaneNetwork(ORGANIC_CITY);const lane=lanes.lanes.find(l=>l.road.kind==='expressway'&&l.spawnable);assert(lane);const q=lane.path.points[Math.floor(lane.path.points.length/2)];setOrganicLaneNetwork(lanes);try{assert(closestRoad({...q,y:q.y+.1,levelAware:true}).distance<.001);}finally{setOrganicLaneNetwork(null);}
});
test('train centre, gauge elevation and full carriage clearance follow their actual track',()=>{
 for(const r of railRoutes()){assert(r.len>20);for(let t=0;t<90;t+=.31){const p=trainMotion(r,t);assert.equal(p.y,RAIL_SURFACE);assert(p.distance>=6.19&&p.distance<=r.path.length-6.19);const at=samplePath(r.path,p.distance);assert(Math.hypot(at.x-p.x,at.z-p.z)<.001);if(p.open)assert.equal(p.velocity,0)}}
});

import {tickFleet,trafficOverlap} from '../assets/drone/traffic-paths.js';
test('reserved traffic footprints never interpenetrate at shared junctions',()=>{const f=trafficRoutes().filter(r=>r.id.startsWith('downtown')).flatMap(r=>Array.from({length:r.count},(_,index)=>({route:r,index,count:r.count,type:index%2?'sedan':'suv'})));for(let i=0;i<600;i++){tickFleet(f,.08,i*.08);for(let j=0;j<f.length;j++)for(let k=j+1;k<f.length;k++)assert(!trafficOverlap(f[j].pose,f[k].pose,f[j].footprint,f[k].footprint));}});
