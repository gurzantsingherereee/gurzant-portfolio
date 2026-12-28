import assert from 'node:assert/strict';
import test from 'node:test';
import {DISTRICTS} from '../assets/drone/flight.js';
import {roadSegment,railSegment,trafficRoutes} from '../assets/drone/traffic-paths.js';
import {AVENUE,AVENUE_HOUSES,LAMP_PLACEMENTS,PARKING,AVENUE_INTERACTIONS,toWorld,toLocal,inAvenueFootprint,avenueWalkSurface} from '../assets/drone/avenue/layout.js';
const tech=DISTRICTS.find(d=>d.id==='tech'),studio=DISTRICTS.find(d=>d.id==='studio'),food=DISTRICTS.find(d=>d.id==='food');
test('Palm Avenue is the shared tech→studio centreline, exact trimmed 44/42m',()=>{
 assert.equal(AVENUE_HOUSES.length,8);assert(Math.abs(Math.hypot(AVENUE.start.x-tech.x,AVENUE.start.z-tech.z)-44)<1e-8);
 assert(Math.abs(Math.hypot(AVENUE.end.x-studio.x,AVENUE.end.z-studio.z)-42)<1e-8);
 const road=roadSegment(tech,studio);assert(Math.hypot(road.start.x-AVENUE.start.x,road.start.z-AVENUE.start.z)<1e-8);
 const p=toWorld(10.6,15),local=toLocal(p.x,p.z);assert(Math.abs(local.x-10.6)<1e-8);assert(Math.abs(local.z-15)<1e-8);
 assert(inAvenueFootprint(p.x,p.z));assert(!inAvenueFootprint(tech.x,tech.z));
 for(const h of AVENUE_HOUSES){assert(h.lot>7.1);assert(Math.abs(h.x)>13);assert(Math.abs(h.z)<AVENUE.length/2)}
});
test('road, sidewalk, driveway, every residential gate and parking bay are aligned',()=>{
 const r=toWorld(1,0);assert.equal(avenueWalkSurface(r.x,r.z).kind,'road');
 const w=toWorld(8,0);assert.equal(avenueWalkSurface(w.x,w.z).kind,'sidewalk');
 const h=AVENUE_HOUSES[0],d=toWorld(h.side*12,h.z);assert.equal(avenueWalkSurface(d.x,d.z).kind,'driveway');
 assert.equal(AVENUE_INTERACTIONS.filter(p=>p.type==='gate').length,8);assert.equal(LAMP_PLACEMENTS.length,6);
 for(const p of PARKING){assert(Math.abs(p.x)+1.1<AVENUE.roadWidth/2);assert(Math.abs(p.x)-1.1>2.7+1.1)}
 assert(trafficRoutes().some(p=>p.id.startsWith('tech-studio')));
});
test('only the affected rail alignment shifts away from villa footprints',()=>{
 assert.equal(railSegment(tech,studio).offset,28);assert.equal(railSegment(studio,tech).offset,-28);assert.equal(railSegment(food,tech).offset,10.5);
});
