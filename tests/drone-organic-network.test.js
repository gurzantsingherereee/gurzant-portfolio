import test from 'node:test';
import assert from 'node:assert/strict';
import {roadRoutes,roadSegment,trafficRoutes,railRoutes,railSegment,path,samplePath,segment,nearestPathPoint,distanceToRoadNetwork,closestRoad,junctionApproach,JUNCTION_RADIUS,ROAD_WIDTH,tickFleet,trafficOverlap} from '../assets/drone/traffic-paths.js';
import {DISTRICTS,LAUNCH,ROAD_LINKS} from '../assets/drone/flight.js';
import {walkSurface} from '../assets/drone/pedestrian.js';
import {AVENUE,toWorld} from '../assets/drone/avenue/layout.js';
import {roadRibbon,roadStrip} from '../assets/drone/road-ribbon.js';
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
test('NPC lanes and player drive snapping share the actual curves and avoid occupied junction centers',()=>{
 const curved=trafficRoutes().filter(r=>r.road?.curved);
 assert(curved.length>=16);
 for(const r of curved)for(let f=.03;f<.99;f+=.07){const p=samplePath(r.path,r.path.length*f),hit=nearestPathPoint(p,r.road.path);assert(hit.distance>2.5&&hit.distance<2.9,ids(r.road));assert(closestRoad(p).distance<.1)}
 const lanes=trafficRoutes().filter(r=>r.road?.a===LAUNCH);for(const r of lanes)assert(Math.hypot(r.path.points[0].x-LAUNCH.x,r.path.points[0].z-LAUNCH.z)>25);
 const f=curved.filter(r=>r.road.a===LAUNCH).flatMap(r=>Array.from({length:r.count},(_,index)=>({route:r,index,count:r.count,type:'sedan'})));
 for(let i=0;i<180;i++){tickFleet(f,.11,i*.11);for(let j=0;j<f.length;j++)for(let k=j+1;k<f.length;k++)assert(!trafficOverlap(f[j].pose,f[k].pose,f[j].footprint,f[k].footprint))}
});
test('walking, lake bypass and separate straight rail corridors remain geometrically consistent',()=>{
 for(const r of roadRoutes())for(let f=.10;f<.91;f+=.08){const p=samplePath(r.path,r.len*f),s=walkSurface(p.x,p.z,{priorY:.06});assert(s,['water on',ids(r),f]);assert(['road','junction','landing pad'].includes(s.kind),s.kind)}
 const r=roadRoutes().find(r=>ids(r)==='drinks-beauty');
 for(let i=0;i<90;i++){const a=i*Math.PI/45,p={x:-140+20*Math.cos(a),z:-69+14*Math.sin(a)};assert(nearestPathPoint(p,r.path).distance>ROAD_WIDTH/2+2.06)}
 const rails=railRoutes();assert.equal(rails.length,8);for(let i=0;i<rails.length;i++){const r=rails[i],n=rails[(i+1)%rails.length];assert(r.path.points.length>2);assert(Math.hypot(r.end.x-n.start.x,r.end.z-n.start.z)<.01);}

 assert.equal(walkSurface(LAUNCH.x+8,LAUNCH.z,{priorY:.06}).kind,'junction');
});
