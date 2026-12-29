import test from 'node:test';
import assert from 'node:assert/strict';
import {roadRoutes,roadSegment,trafficRoutes,railRoutes,railSegment,path,samplePath,segment,nearestPathPoint,distanceToRoadNetwork,closestRoad,junctionApproach,JUNCTION_RADIUS,ROAD_WIDTH,tickFleet,trafficOverlap} from '../assets/drone/traffic-paths.js';
import {DISTRICTS,LAUNCH,ROAD_LINKS} from '../assets/drone/flight.js';
import {walkSurface} from '../assets/drone/pedestrian.js';
import {AVENUE,toWorld} from '../assets/drone/avenue/layout.js';
import {roadRibbon,roadStrip} from '../assets/drone/road-ribbon.js';
import {activeTransport} from './active-transport-fixture.mjs';
import {ORGANIC_CITY,planNearest} from '../assets/drone/planning/organic-plan.js';
import {sampleLane,createOrganicTraffic,vehicleOverlap,vehicleSpec} from '../assets/drone/planning/organic-lane-network.js';
import {organicSample} from '../assets/drone/planning/organic-roads.js';
import {METRO_TRACKS,METRO_LOOP,metroRoutes} from '../assets/drone/metro-network.js';
import {mountainClosestRoad} from '../assets/drone/planning/mountain-geography.js';
const tech=DISTRICTS.find(d=>d.id==='tech'),studio=DISTRICTS.find(d=>d.id==='studio'),food=DISTRICTS.find(d=>d.id==='food');
const ids=r=>r.a.id+'-'+r.b.id;
const same=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<1e-8;
test('organic roads preserve exact authored entrances; selected curves have smooth grades and modest length',()=>{
 const routes=roadRoutes();assert.equal(routes.length,ROAD_LINKS.length);assert(routes.filter(r=>r.curved).length>=8);
 for(const r of routes){
  const old=segment(r.a,r.b,0,0,.058);assert(same(old.start,r.path.points[0]));if(r.rerouted){assert(r.b===tech);assert(!same(old.end,r.path.points.at(-1)));continue}assert(same(old.end,r.path.points.at(-1)));
  assert(r.len>=old.len-1e-8&&r.len/old.len<1.15);
  if(!r.curved)continue;
  assert(r.path.points.length>30);assert(r.len>old.len+.08);
  let radius=Infinity;
  for(let i=1;i<r.path.points.length-1;i++){
   const [a,b,c]=r.path.points.slice(i-1,i+2),ab=Math.hypot(a.x-b.x,a.z-b.z),bc=Math.hypot(b.x-c.x,b.z-c.z),ca=Math.hypot(c.x-a.x,c.z-a.z),area=Math.abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x))/2;
   if(area>1e-8)radius=Math.min(radius,ab*bc*ca/(4*area))
  }
  assert(radius>16,'bend radius '+ids(r)+' '+radius);assert(Math.abs(samplePath(r.path,.01).yaw-Math.atan2(-old.n.dx,-old.n.dz))<.02);
 }
 const exact=roadSegment(tech,studio);assert(!exact.curved&&exact.path.points.length===2);assert(same(exact.start,AVENUE.start));assert(nearestPathPoint(AVENUE.end,exact.path).distance<1e-8);
 assert(roadSegment(food,tech).rerouted);assert.equal(railSegment(tech,studio).offset,28);
});
test('continuous ribbons use path points, true world height, normals and path-following markings',()=>{
 for(const r of roadRoutes()){
  const g=roadRibbon(r.path,ROAD_WIDTH,0,.058,.035),pos=g.attributes.position,n=r.path.points.length;
  assert(g.attributes.normal.getY(0)>.98&&g.index.count>=6*(n-1));
  for(let i=0;i<n;i++){const x=(pos.getX(i*2)+pos.getX(i*2+1))/2,z=(pos.getZ(i*2)+pos.getZ(i*2+1))/2;assert(Math.hypot(x-r.path.points[i].x,z-r.path.points[i].z)<.0001);assert(Math.abs(pos.getY(i*2)-.058)<.00001)}
  const j=junctionApproach(r),side=roadStrip(r.path,j.start,r.len-j.end,2.05,7.87,.153,.13);
  assert(side||r.len-j.start-j.end<.01);if(side)assert(side.boundingSphere.radius>0);
  g.dispose();side?.dispose();
 }
});
test('Active NPC lanes and player snaps use the same directed, level-aware roads including the rural gateway',()=>{
 const {network:n,dispose}=activeTransport();try{
  assert(n.cacheHit);assert.equal(n.lanes.length,802);assert.equal(n.turns.length,1768);
  let nSamples=0,worst=0;
  for(const l of n.lanes)for(const f of [.07,.21,.39,.57,.75,.93]){
   const p=sampleLane(l.path,l.path.length*f),q=closestRoad({...p,y:p.y+.1,levelAware:true});
   assert(q&&q.distance<.1&&Math.abs(q.y-p.y)<.15,'active lane snap '+l.id+' '+f+' / '+q?.distance);
   assert(n.paved(p,0),'active lane leaves real road '+l.id);nSamples++;worst=Math.max(worst,q.distance);
  }
  // The rural gateway continues to route onto the real scenic road rather
  // than an urban lane far behind it.
  const rural=mountainClosestRoad({x:-95,z:-548,y:8.75});
  assert(rural);const hit=closestRoad({...rural,y:rural.y+.1,levelAware:true});
  assert(hit?.road===rural.road&&hit.distance<.2);
  const sim=createOrganicTraffic(n,{maxVehicles:36,seed:81});let peak=0,poses=0;
  for(let i=0;i<300;i++){
   const p=i<150?{x:0,y:4.4,z:5}:{x:22,y:6.5,z:-218},v=sim.update(p,.1,i*.1).filter(o=>o.active);
   peak=Math.max(peak,v.length);for(const a of v){assert(n.paved(a.pose,0),'active vehicle departed pavement');poses++;}
   for(let j=0;j<v.length;j++)for(let k=j+1;k<v.length;k++)assert(!vehicleOverlap(v[j].pose,v[k].pose,vehicleSpec(v[j].type),vehicleSpec(v[k].type)));
  }
  assert(nSamples===4812&&peak>=10&&poses>=1800);console.log('Active lane snap probes',nSamples,'worst metres',worst,'traffic poses',poses,'peak',peak);
 }finally{dispose()}
});
test('Active 292 roads and dual-track metro retain continuous physical pedestrian grade without walking into water',()=>{
 const {terrain,dispose}=activeTransport();try{
  let samples=0,wet=0,worst=0;
  for(const r of ORGANIC_CITY.roads)for(let d=1;d<r.path.length-.8;d+=.5){
   const p=organicSample(r,d),q=walkSurface(p.x,p.z,{priorY:p.y+.025}),water=terrain.waterAt(p.x,p.z,.02);
   assert(q&&Math.abs(q.y-p.y)<.5,'active walk floor '+r.id+' '+d);samples++;worst=Math.max(worst,Math.abs(q.y-p.y));
   if(water){wet++;assert(r.grade&&q.y>=water.level+.19,'walkable water without actual raised deck '+r.id);}
  }
  assert(samples>23000&&wet>400);assert.equal(METRO_TRACKS.length,2);assert(METRO_LOOP.length>1500);
  for(const track of METRO_TRACKS){const a=track.path.points[0],b=track.path.points.at(-1);assert(same(a,b));}
  const routes=metroRoutes();assert.equal(routes.length,8);for(let i=0;i<routes.length;i++)assert(same(routes[i].end,routes[(i+1)%routes.length].start));
  assert(walkSurface(LAUNCH.x,LAUNCH.z,{priorY:.06}));console.log('Active walk probes',samples,'raised water crossings',wet,'worst metres',worst);
 }finally{dispose()}
});
