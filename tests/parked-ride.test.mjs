import test from 'node:test';
import assert from 'node:assert/strict';
import {parkedRideBounds,parkOwnedRide,parkedRideNearby} from '../assets/drone/parked-ride.js';
import {pedestrianClear} from '../assets/drone/pedestrian.js';
const surface=()=>({y:0,kind:'plaza'});
for(const mode of ['car','bike','cycle','jeep','dirtbike'])test(mode+' parks exact pose and allows safe adjacent exit/re-entry',()=>{
 const p={x:12,z:9,y:.1,yaw:Math.PI*.8,rideMode:mode,groundSpeed:0,vx:0,vz:0,rideDamage:{front:.3}};
 const park=parkOwnedRide(p,[],surface);assert(park);assert.equal(park.car.x,p.x);assert.equal(park.car.z,p.z);assert.equal(park.car.yaw,p.yaw);assert.deepEqual(park.car.rideDamage,{front:.3});
 const b=parkedRideBounds(park.car);assert(pedestrianClear(park.spawn,[b]));assert(!pedestrianClear({x:p.x,z:p.z,y:.025},[b]));assert(parkedRideNearby({...park.spawn,rideMode:'walk'},park.car));
 assert(!parkedRideNearby({...park.spawn,rideMode:'walk',x:p.x+12},park.car));assert(!parkedRideNearby({...park.spawn,rideMode:'walk',y:3},park.car));assert(!parkedRideNearby({...park.spawn,rideMode:'drone'},park.car));
 assert.equal(parkOwnedRide({...p,groundSpeed:1},[],surface),null);assert.equal(parkOwnedRide({...p,vz:1},[],surface),null);assert.equal(parkOwnedRide(p,[],()=>null),null);
 const blocked={minX:p.x-5,maxX:p.x+5,minY:0,maxY:5,minZ:p.z-5,maxZ:p.z+5};assert.equal(parkOwnedRide(p,[blocked],surface),null);
});
