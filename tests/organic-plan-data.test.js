import test from 'node:test';import assert from 'node:assert/strict';import {ORGANIC_CITY,organicWidthAt,organicGroundFloor,organicRoadDistance,organicRoads,organicWalks} from '../assets/drone/planning/organic-plan.js';
test('V3 graph has 292 connected roads, 8 real districts, nonnegative valid widths and no orphan endpoints',()=>{
 assert.equal(organicRoads.length,292);assert.equal(ORGANIC_CITY.anchors.length,8);assert.equal(ORGANIC_CITY.audit.connectedComponents,1);assert.equal(Array.isArray(ORGANIC_CITY.audit.orphanEndpoints)?ORGANIC_CITY.audit.orphanEndpoints.length:ORGANIC_CITY.audit.orphanEndpoints,0);
 for(const r of organicRoads){assert(r.path.length>0);assert.equal(r.widthSamples.length,r.path.points.length);for(let i=0;i<r.widthSamples.length;i++){assert(Number.isFinite(r.widthSamples[i])&&r.widthSamples[i]>1);assert(r.path.points[i].y>=0);assert(Math.abs(organicWidthAt(r,r.path.cumulative[i])-r.widthSamples[i])<.001);}}
});
test('Prior Y selects lower Palm roadway versus higher flyover, and central plaza vehicle clear while walk approach remains',()=>{
 const p={x:122.842,z:-47.115};const base=organicGroundFloor(p,.058),upper=organicGroundFloor(p,6.5);assert(base&&base.y<.5);assert(upper&&upper.y>5.5);
 assert(organicRoadDistance({x:0,z:5})>10);assert(organicWalks.some(r=>r.zone==='launch'));assert(organicGroundFloor({x:0,z:5},.058));
});
