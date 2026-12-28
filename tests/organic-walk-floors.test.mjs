import test from 'node:test';
import assert from 'node:assert/strict';
import {organicRuntimeFloor} from '../assets/drone/planning/organic-runtime.js';
import bayData from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
import {METRO_ACCESS_PATHS} from '../assets/drone/metro-network.js';
test('actual bus bay and relocated sidewalk have matching pedestrian floors',()=>{
 for(const bay of bayData.busBays){
  const s=bay.sections[Math.floor(bay.sections.length/2)],mid=(a,b)=>({x:(a.x+b.x)/2,z:(a.z+b.z)/2});
  for(const [a,b,kind,y] of [[s.near,s.outer,'road',s.near.y+.002],[s.sidewalkInner,s.sidewalkOuter,'sidewalk',s.sidewalkInner.y]]){
   const p=mid(a,b),f=organicRuntimeFloor(p.x,p.z);assert.equal(f.kind,kind);assert.ok(Math.abs(f.y-y)<.001);
  }
 }
});
test('all eight actual metro approach paths have matching pedestrian floor',()=>{
 assert.equal(METRO_ACCESS_PATHS.length,8);
 for(const link of METRO_ACCESS_PATHS){const p=link.path.points[1],f=organicRuntimeFloor(p.x,p.z);assert.equal(f.kind,'sidewalk');assert.ok(Math.abs(f.y-.12)<.001);}
});
