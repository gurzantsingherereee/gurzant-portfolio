import test from 'node:test';
import assert from 'node:assert/strict';
import {organicBounds} from '../assets/drone/planning/organic-plan.js';
import {DISTRICTS,LAUNCH} from '../assets/drone/flight.js';
import {downtownHighway,trafficRoutes,tickFleet,HIGHWAY_DECK} from '../assets/drone/traffic-paths.js';
import {walkSurface,safeWalkSpawn,advanceWalk,pedestrianClear,walkCameraPose,nearContext,mapPercent,bazaarPropBounds,stationContexts} from '../assets/drone/pedestrian.js';
test('walker stands on road, sidewalk and elevated highway without falling in water',()=>{
 const bazaar=DISTRICTS.find(d=>d.id==='food'),tech=DISTRICTS.find(d=>d.id==='tech');
 assert.equal(walkSurface(bazaar.x,bazaar.z+20).kind,'road');
 assert.equal(walkSurface(bazaar.x+7.3,bazaar.z+20).kind,'sidewalk');
 assert.equal(walkSurface(tech.x+34,tech.z+8,{priorY:0}),null);
 const h=downtownHighway.points[Math.floor(downtownHighway.points.length/2)];
 assert.equal(walkSurface(h.x,h.z,{priorY:HIGHWAY_DECK+.03}).y,HIGHWAY_DECK);
 const s=safeWalkSpawn({x:tech.x+34,z:tech.z+8,y:6});assert(s);assert(walkSurface(s.x,s.z));assert(pedestrianClear(s));
 assert(bazaarPropBounds.length>30);assert(stationContexts.length>=8);
});
test('walk movement, height and collision are independent from drone flight',()=>{
 const s={x:LAUNCH.x,z:LAUNCH.z,y:.17,vx:0,vz:0,yaw:0},floor=()=>({y:0,kind:'road'});
 const wall={minX:-2,maxX:2,minY:0,maxY:3,minZ:1,maxZ:2};
 for(let i=0;i<60;i++)advanceWalk(s,{forward:1},.05,[wall],floor);
 assert(s.z>2.30,JSON.stringify(s));assert.equal(s.y,.025);assert.equal(s.walking,true);
 assert.equal(s.vz,0);
 for(let i=0;i<20;i++)advanceWalk(s,{turn:-1},.05,[],floor);assert(s.yaw<-1.8);
 const eye=walkCameraPose(s,2);assert(Math.abs(eye.position[1]-(s.y+1.6))<.0001);
 const center=mapPercent((organicBounds.minX+organicBounds.maxX)/2,(organicBounds.minZ+organicBounds.maxZ)/2);assert.equal(center.left,50);assert.equal(center.top,50);
});
test('context selection is proximity-based and hidden at height',()=>{
 const s={x:0,y:0,z:0},p={id:'z',name:'Test district',x:2,z:0};
 assert.equal(nearContext(s,{pads:[p]}).kind,'district');
 assert.equal(nearContext({...s,y:12},{pads:[p]}),null);
 assert.equal(nearContext(s,{pads:[],shops:[{name:'Shop',x:1,z:1,y:0}]}).kind,'shop');
 assert.equal(nearContext(s,{pads:[],vehicles:[{type:'compact',pose:{x:1,z:0,y:0,visible:true}}]}).kind,'vehicle');
});
test('traffic reserves walker footprint instead of advancing through person',()=>{
 const route=trafficRoutes().find(r=>r.id.startsWith('launch-')),f=[{route,index:0,count:1,type:'compact'}];
 for(let t=0;t<3;t+=.05)tickFleet(f,.05,t);
 assert(f[0].pose.visible);const p=f[0].pose,walker={x:p.x,y:p.y,z:p.z,yaw:0};
 const old=f[0].pose.distance;tickFleet(f,.1,3,walker);assert(f[0].pose.distance===old);assert.equal(f[0].pose.velocity,0);
});
