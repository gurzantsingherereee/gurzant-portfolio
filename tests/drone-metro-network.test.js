import test from 'node:test';
import assert from 'node:assert/strict';
import {METRO_LOOP,METRO_TRACKS,METRO_STATIONS,METRO_SURFACE,TRACK_OFFSET,metroRoutes,metroSample,metroTrain,metroRide,metroWalkSurface} from '../assets/drone/metro-network.js';
import {DISTRICTS,LAUNCH,CONTACT} from '../assets/drone/flight.js';
import {nearestPathPoint} from '../assets/drone/traffic-paths.js';
test('eight stations on a continuous dual-track closed line; all route joins coincide',()=>{
 const routes=metroRoutes();assert.equal(routes.length,8);assert.equal(new Set(METRO_STATIONS.map(s=>s.zone)).size,8);
 for(let i=0;i<routes.length;i++){const a=routes[i],b=routes[(i+1)%routes.length];assert(Math.hypot(a.end.x-b.start.x,a.end.z-b.start.z)<.001);assert.equal(a.b.id,b.a.id);assert(a.path.length>40);}
 for(const t of METRO_TRACKS){const a=t.path.points[0],b=t.path.points.at(-1);assert.deepEqual(a,b);for(let d=0;d<t.path.length;d+=9){const p=metroSample(t.path,d),q=nearestPathPoint(p,METRO_LOOP);assert(Math.abs(q.distance-TRACK_OFFSET)<.4);}}
});
test('both directions run on their own track with stationary door dwell and real station-to-station ride',()=>{
 for(const t of METRO_TRACKS){for(let k=0;k<190;k+=.13){const p=metroTrain(t,k);assert.equal(p.y,METRO_SURFACE);assert(nearestPathPoint(p,t.path).distance<.001);if(p.open)assert.equal(p.velocity,0);for(let i=-1;i<=1;i++){const car=metroSample(t.path,p.along+i*4.05*t.direction);assert(nearestPathPoint(car,t.path).distance<.001);}}}
 const all=[LAUNCH,...DISTRICTS,CONTACT];for(const a of all)for(const b of all){if(a===b)continue;for(const t of [0,.5,1]){const p=metroRide(a,b,t);assert(p.position.every(Number.isFinite));assert(!p.underground);assert(METRO_TRACKS.some(x=>nearestPathPoint({x:p.position[0],z:p.position[2]},x.path).distance<.001));}}
});
test('all station stairs have walkable height progression and join the platform',()=>{
 for(const s of METRO_STATIONS){let prior=.08;for(let i=0;i<=34;i++){const along=-19+13*i/34,x=s.x+s.dz*s.side*5.15+s.dx*along,z=s.z-s.dx*s.side*5.15+s.dz*along;const p=metroWalkSurface(x,z,{priorY:prior});assert(p,s.zone+': '+i);assert(p.y-prior<.5);prior=p.y;}const p=metroWalkSurface(s.x+s.dz*s.side*5.15-s.dx*5.5,s.z-s.dx*s.side*5.15-s.dz*5.5,{priorY:prior});assert.equal(p.kind,'metro platform');}
});
