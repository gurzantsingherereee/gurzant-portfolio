import test from 'node:test';
import assert from 'node:assert/strict';
import {organicBounds,organicMapBounds,organicMapPercent,ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {mapPercent} from '../assets/drone/pedestrian.js';
test('circular minimap fits every actual graph route, flight-bound corner and district marker with truthful positions',()=>{
 const b=organicBounds;
 const points=[...ORGANIC_CITY.roads.flatMap(r=>r.path.points),...ORGANIC_CITY.anchors,...[b.minX,b.maxX].flatMap(x=>[b.minZ,b.maxZ].map(z=>({x,z})))];
 for(const p of points){const q=organicMapPercent(p.x,p.z),r=mapPercent(p.x,p.z);
  assert.deepEqual(q,r);assert.ok(Math.hypot(q.left-50,q.top-50)<50,`clipped point ${p.x},${p.z}`);
  assert.ok(Math.abs((q.left/100)*organicMapBounds.span+organicMapBounds.minX-p.x)<1e-8);
  assert.ok(Math.abs((q.top/100)*organicMapBounds.span+organicMapBounds.minZ-p.z)<1e-8);
 }
});
