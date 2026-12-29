import test from 'node:test';
import assert from 'node:assert/strict';
import {organicBounds} from '../assets/drone/planning/organic-plan.js';
import {DISTRICTS,LAUNCH} from '../assets/drone/flight.js';
import {downtownHighway,trafficRoutes,tickFleet,HIGHWAY_DECK} from '../assets/drone/traffic-paths.js';
import {walkSurface,safeWalkSpawn,advanceWalk,pedestrianClear,walkCameraPose,nearContext,companionInView,companionInReach,mapPercent,bazaarPropBounds,stationContexts} from '../assets/drone/pedestrian.js';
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

test('Goldie must be genuinely nearby, ahead, on screen and unoccluded; cannot steal project or door interactions',()=>{
 const s={x:0,z:0,y:.025,yaw:0},front={name:'Goldie',type:'companion',x:.8,y:0,z:-1.4},rear={...front,z:1.4},visible={x:.25,y:-.3,z:.95};
 assert(companionInReach(s,rear),'deliberate Menu > Talk may still greet the following dog');
 assert(companionInView(s,front,visible));assert(!companionInView(s,rear,visible));assert(!companionInView(s,front,{...visible,z:1.2}));assert(!companionInView(s,front,{...visible,x:1}));assert(!companionInView(s,front,visible,false));assert(!companionInView(s,{...front,y:6},visible));
 const q={pads:[],companion:front};assert.equal(nearContext(s,q).kind,'companion');
 assert.equal(nearContext(s,{...q,shops:[front]}).kind,'companion','legacy companion shop cannot win independently');
 assert.equal(nearContext(s,{pads:[],shops:[front]}),null,'legacy shop cannot bypass visibility');
 assert.equal(nearContext(s,{...q,shops:[{name:'Campaign gallery',x:4,z:0,y:0}]}).value.name,'Campaign gallery');
 assert.equal(nearContext(s,{...q,npc:{distance:3,name:'Curator'},shops:[{name:'Cafe',room:'cafe',x:4,z:0,y:0}]}).value.room,'cafe');
 assert.equal(nearContext(s,{...q,pads:[{name:'Work',x:5,z:0,y:0}],vehicles:[{type:'compact',pose:{x:.3,z:0,y:0,visible:true}}]}).kind,'district');
 assert.equal(nearContext(s,{...q,stations:[{name:'Metro',x:4,z:0,y:0}]}).kind,'metro');
});
import * as T from 'three';
import {cameraFov} from '../assets/drone/camera-profiles.js';
import {companionSpot,companionStep} from '../assets/drone/companion-navigation.js';
test('Dog formation keeps real scale in the portrait and landscape follow frames; alternate side if blocked',()=>{
 const p={x:0,y:.025,z:0,yaw:0},walk=(x,z)=>({x,y:0,z,kind:'sidewalk'}),right=companionSpot(p,1,walk,{kind:'sidewalk'});assert(right.x>0&&right.z<0);
 const left=companionSpot(p,1,(x,z)=>x>0?null:walk(x,z),{kind:'sidewalk'});assert(left.x<0&&left.z<0);
 const other=companionSpot(p,1,(x,z)=>({...walk(x,z),kind:x>0?'road':'sidewalk'}),{kind:'sidewalk'});assert(other.x<0);
 for(const aspect of [.47,.62,1.78])for(const mode of [0,1]){
  const pose=walkCameraPose(p,mode),cam=new T.PerspectiveCamera(cameraFov('walk',mode,{portrait:aspect<1}),aspect,.05,100);cam.position.fromArray(pose.position);cam.lookAt(...pose.target);cam.updateMatrixWorld(true);
  for(const center of [p,right,left]){
   const dog=center!==p;for(const dx of [-1,1])for(const dz of [-1,1])for(const y of [0,dog?.68:1.89]){
    const v=new T.Vector3(center.x+dx*(dog?.142:.24),center.y+y,center.z+dz*(dog?.55:.18)).project(cam);
    assert(Math.abs(v.x)<1&&Math.abs(v.y)<1,'camera clips actor '+[aspect,mode,v.x,v.y])
   }
  }
 }
});
test('Companion steps along a checked nearby surface, never jumps a wall into traffic or overtakes through the walker',()=>{
 const s={x:0,y:.025,z:0,yaw:0},blocked=(x,z)=>Math.abs(x-.9)<.09?null:{x,y:0,z,kind:z<-.8?'road':'sidewalk'},start={x:1.15,y:0,z:.2},target={x:-1.05,y:0,z:-.88};
 const step=companionStep(start,target,s,.10,blocked,{kind:'sidewalk'});assert(step);assert(Math.abs(step.x-start.x)<.51&&Math.hypot(step.x,step.z)>=.72);assert(step.x>.99,'wall midpoint must not be skipped');
 assert.equal(companionSpot(s,1,(x,z)=>({x,y:0,z,kind:'road'}),{kind:'sidewalk'}),null,'cannot choose roadway beside a walker on the pavement')
});
