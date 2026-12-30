import test from 'node:test';import assert from 'node:assert/strict';
import {createRapierCollisionAdapter} from '../assets/drone/rapier-collision.js';
import {planRideRecovery,RIDE_RECOVERY_MAX_DISTANCE} from '../assets/drone/ride-recovery.js';
import {RIDE_SHAPES,applyRideDamage} from '../assets/drone/manual-traffic.js';
import {parkOwnedRide,reenterParkedRide} from '../assets/drone/parked-ride.js';
const floor=()=>({y:0,kind:'road'}),base=(rideMode='car')=>({rideMode,x:0,y:.1,z:0,yaw:0,roll:0,pitch:0,groundSpeed:0,vx:0,vz:0,rideDamage:applyRideDamage(null,'front',5),mission:'old-mission',parkedRide:null}),ctx=physics=>({physics,surfaceAt:floor,nearbyBoxes:()=>[],trafficAt:()=>[]});
const actual=async f=>{const p=await createRapierCollisionAdapter();try{await f(p)}finally{p.dispose()}};
const box=(x0,x1,z0,z1,y0=0,y1=3,kind='building')=>({minX:x0,maxX:x1,minZ:z0,maxZ:z1,minY:y0,maxY:y1,kind});
test('real Rapier small local release for all three approved rides; no state or damage mutation',()=>actual(p=>{
 for(const mode of ['car','bike','cycle','jeep','dirtbike']){
  const s=base(mode),before=structuredClone(s),q=planRideRecovery(s,ctx(p));assert(q.ok,mode+':'+q.reason);assert.equal(q.reason,'local-release');assert(q.distance>0&&q.distance<=RIDE_RECOVERY_MAX_DISTANCE);assert.deepEqual(s,before);assert.deepEqual(q.pose.rideDamage,s.rideDamage);assert.notEqual(q.pose.rideDamage,s.rideDamage);assert.equal(q.pose.rideMode,mode);
  for(let i=1;i<q.path.length;i++)assert(Math.hypot(q.path[i].x-q.path[i-1].x,q.path[i].z-q.path[i-1].z)<.161);
  Object.assign(s,q.pose);assert.equal(s.mission,'old-mission');assert.deepEqual(s.rideDamage,before.rideDamage);
 }assert(p.stats.queries>0);
}));
test('real front wall, rear wall or moving traffic never permits relocation through collision',()=>actual(p=>{
 // Tiny clear parking rectangle is narrower than every candidate release.
 const boxes=[box(-3,3,2.45,2.48),box(-3,3,-2.48,-2.45),box(-1.24,-1.20,-3,3),box(1.20,1.24,-3,3)];
 const original=base();assert.equal(planRideRecovery(original,{...ctx(p),nearbyBoxes:()=>boxes}).reason,'no-safe-local-route');
 // Backward direction blocked by another visible car; try ahead instead.
 const moving={id:'npc',shape:RIDE_SHAPES.car,pose:{x:0,y:0,z:5,yaw:0,visible:true}};
 const q=planRideRecovery(original,{...ctx(p),trafficAt:()=>[moving]});assert(q.ok);assert(q.pose.z<0);assert.deepEqual(q.pose.rideDamage,original.rideDamage);
 assert.equal(planRideRecovery(original,{...ctx(p),nearbyBoxes:()=>[box(-.1,.1,-.1,.1)]}).reason,'unsafe-current-position');
 assert.equal(planRideRecovery(original,{...ctx(p),physics:null}).reason,'physics-unavailable');
 assert.equal(planRideRecovery({...original,groundSpeed:2},ctx(p)).reason,'stop-first');
 assert.equal(planRideRecovery({...original,rideMode:'boat'},ctx(p)).reason,'not-owned-road-ride');
}));
test('water, missing surface, different vertical deck and failed adapter stay safely blocked',()=>actual(p=>{
 const s=base(),basin=(x,z)=>Math.abs(x)<1.19&&Math.abs(z)<2.45?{y:0,kind:'road'}:null;
 assert.equal(planRideRecovery(s,{...ctx(p),surfaceAt:basin}).reason,'no-safe-local-route');
 assert.equal(planRideRecovery(s,{...ctx(p),surfaceAt:()=>null}).reason,'unsafe-current-position');
 assert.equal(planRideRecovery(s,{...ctx(p),surfaceAt:()=>({kind:'road',y:6.5})}).reason,'unsafe-current-position');
 assert.equal(planRideRecovery(s,{...ctx(p),nearbyBoxes:()=>{throw Error('offline')}}).reason,'collision-query-unavailable');
 // An exact elevated deck is valid where the actual floor query supports it.
 const deck={...box(-5,5,-10,10,5.9,6.5,'transport-deck')},up={...s,y:6.6};
 const q=planRideRecovery(up,{...ctx(p),surfaceAt:()=>({y:6.5,kind:'road'}),nearbyBoxes:()=>[deck]});assert(q.ok,q.reason);assert(Math.abs(q.pose.y-6.6)<.001);
}));
test('overturned stationary pose rights in place only with real full rotational clearance',()=>actual(p=>{
 const s={...base(),roll:Math.PI/2};const q=planRideRecovery(s,{...ctx(p),reason:'flip'});assert(q.ok,q.reason);assert.equal(q.reason,'upright');assert.equal(q.distance,0);assert.equal(q.pose.roll,0);assert.equal(q.pose.pitch,0);assert.deepEqual(q.pose.rideDamage,s.rideDamage);
 assert.equal(planRideRecovery(s,{...ctx(p),reason:'flip',nearbyBoxes:()=>[box(1.18,1.20,-3,3)]}).reason,'righting-clearance');
 assert.equal(planRideRecovery(s,{...ctx(p),reason:'flip',nearbyBoxes:()=>[box(-2,2,-3,3,2.0,2.1)]}).reason,'righting-clearance');
}));
test('parked exact pose, safe re-entry, no dismount across denied approach or while overturned',()=>{
 const p=base(),walkSurface=()=>({y:0,kind:'plaza'}),car=parkOwnedRide(p,[],walkSurface,{groundSurface:floor,canExit:()=>true});
 assert(car);const walker={...car.spawn,rideMode:'walk'};const out=reenterParkedRide(walker,car.car,{surfaceAt:floor,canApproach:()=>true});assert(out);assert.deepEqual(out.rideDamage,p.rideDamage);assert.equal(out.x,p.x);assert.equal(out.z,p.z);
 assert.equal(reenterParkedRide(walker,car.car,{surfaceAt:floor,canApproach:()=>false}),null);
 assert.equal(reenterParkedRide(walker,car.car,{surfaceAt:()=>null,canApproach:()=>true}),null);
 assert.equal(parkOwnedRide({...p,roll:.8},[],walkSurface),null);assert.equal(parkOwnedRide(p,[],walkSurface,{canExit:()=>false}),null);
});
