import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {HIGHWAY_DECK,HIGHWAY_WIDTH,HIGHWAY_DEPTH,HIGHWAY_LANES,HIGHWAY_MEDIAN,downtownHighway,districtStreetRoutes,trafficRoutes,railRoutes,nearestPathPoint,samplePath,closestRoad,ROAD_WIDTH,roadRoutes} from '../assets/drone/traffic-paths.js';
import {walkSurface} from '../assets/drone/pedestrian.js';
import {AVENUE_HOUSES,avenueBounds} from '../assets/drone/avenue/layout.js';
const ramps=districtStreetRoutes().filter(r=>r.id.startsWith('downtown-flyover-'));
test('four directional lanes, median and long graded ramps leave actual bus-height ground clearance',()=>{
 assert.equal(HIGHWAY_WIDTH,14.2);assert(HIGHWAY_LANES[1]-HIGHWAY_LANES[0]>=3.15-1e-9);assert(HIGHWAY_WIDTH/2-HIGHWAY_LANES[1]>1.2);assert(HIGHWAY_LANES[0]-HIGHWAY_MEDIAN/2>1.2);
 assert(HIGHWAY_DECK-HIGHWAY_DEPTH-.058>5.8);
 for(const r of ramps){assert(r.path.length>70);let grade=0;for(let i=1;i<r.path.points.length;i++){const a=r.path.points[i-1],b=r.path.points[i];grade=Math.max(grade,Math.abs(a.y-b.y)/Math.hypot(a.x-b.x,a.z-b.z))}assert(grade<.116,r.id+' '+grade)}
 // Palm Avenue crosses beneath the high deck on its actual existing grade, not on a floating bridge.
 const palm=roadRoutes().find(r=>r.a.id==='tech'&&r.b.id==='studio'),p=samplePath(palm.path,.75),hit=nearestPathPoint(p,downtownHighway);
 assert(hit.distance<HIGHWAY_WIDTH/2);assert.equal(closestRoad({...p,y:p.y+.10,levelAware:true}).y,.058);
 const top={x:hit.x,z:hit.z,y:HIGHWAY_DECK+.10,levelAware:true};assert.equal(closestRoad(top).y,HIGHWAY_DECK);assert.equal(walkSurface(top.x,top.z,{priorY:HIGHWAY_DECK+.025}).y,HIGHWAY_DECK);
});
test('transport envelope clears tall Downtown buildings, original villa roofs, and continuous elevated metro',()=>{
 const b=JSON.parse(fs.readFileSync(new URL('../assets/drone/downtown/layout.json',import.meta.url))).colliders.map(([x,z,w,d,h])=>({minX:113+x-w/2,maxX:113+x+w/2,minZ:-90+z-d/2,maxZ:-90+z+d/2,maxY:h-.25}));
 const villas=AVENUE_HOUSES.map(h=>avenueBounds(h.x,h.z,8.8,8.1,5.3));
 for(const r of [{path:downtownHighway,width:HIGHWAY_WIDTH,id:'deck'},...ramps])for(let d=0;d<r.path.length;d+=1){const p=samplePath(r.path,d);for(const q of [...b,...villas]){const clear=Math.hypot(Math.max(q.minX-p.x,0,p.x-q.maxX),Math.max(q.minZ-p.z,0,p.z-q.maxZ));assert(clear>r.width/2||p.y-HIGHWAY_DEPTH>q.maxY,r.id)}
 for(const line of railRoutes())assert(nearestPathPoint(p,line.path).distance>r.width/2+3.8,r.id+' rail clearance')}
});
test('inside and outside traffic paths run fully through each ramp and merge in the correct left-hand direction',()=>{
 const all=trafficRoutes().filter(r=>r.highway);assert.equal(all.length,4);
 for(const s of [-1,1]){
 const inner=all.find(r=>r.id==='downtown-flyover-'+s),outer=all.find(r=>r.id==='downtown-highway-outer-'+s);
 assert(inner.path.length>290&&outer.path.length>290);
 for(const i of [0,-1]){const a=inner.path.points.at(i),b=outer.path.points.at(i);assert(Math.hypot(a.x-b.x,a.z-b.z)<.001)}
 for(const r of [inner,outer]){const q=samplePath(r.path,r.path.length*.5),h=nearestPathPoint(q,downtownHighway),p=samplePath(downtownHighway,h.along);const signed=(q.x-p.x)*p.dz-(q.z-p.z)*p.dx;assert(signed*s>1.5);assert(Math.abs(signed)<6);assert.equal(q.y,HIGHWAY_DECK)}
 }
});
