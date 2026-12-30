import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {advanceGroundRide,resolveGroundRideSurface,safeGroundSpawn,rideTraction} from '../assets/drone/manual-traffic.js';
import {createRideVisualMotion,rideVisualLean,RIDE_ROSTER} from '../assets/drone/ride-visual-motion.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
const profile=createOrganicTerrainProfile(ORGANIC_CITY);
test('terrain classifier agrees with geography and existing rendered verge rules; real road wins',()=>{
 const samples={};for(let x=-220;x<230;x+=5)for(let z=-200;z<230;z+=5){const m=profile.groundMaterialAt(x,z);if(m&&!samples[m])samples[m]={x,z};}
 for(const material of ['grass','gravel','sand','paving'])assert(samples[material],material);
 for(const [material,p] of Object.entries(samples)){const y=profile.heightAt(p.x,p.z),found=resolveGroundRideSurface(p.x,p.z,y,{terrain:profile});assert.equal(found.material,material);
  assert.equal(resolveGroundRideSurface(p.x,p.z,y,{terrain:profile,surface:{sampleKind:()=>({kind:'road',y})}}).material,'asphalt');}
 assert.equal(profile.groundMaterialAt(-140,-69),null);
});
test('real wheel contact material changes limits/braking, distinct ground rides keep collision shape and lean',()=>{
 const make=(material,mode='car')=>{const surfaceAt=()=>({y:0,kind:material==='asphalt'?'road':'ground',material}),s=safeGroundSpawn({x:0,z:0,y:0,yaw:0,exact:true},mode,{surfaceAt});return{s,surfaceAt,mode};};
 const run=(v,input,weather='clear',n=90)=>{for(let i=0;i<n;i++)advanceGroundRide(v.s,input,1/60,{mode:v.mode,surfaceAt:v.surfaceAt,weather,nearestRoad:()=>({lane:{road:{kind:'expressway'}}}),now:i/60});return v.s;};
 const a=run(make('asphalt'),{forward:1}),g=run(make('grass'),{forward:1}),r=run(make('gravel'),{forward:1}),w=run(make('grass'),{forward:1},'rain');assert(a.groundSpeed>r.groundSpeed&&r.groundSpeed>g.groundSpeed&&g.groundSpeed>w.groundSpeed);
 assert(rideTraction('ground','rain','grass').brake<rideTraction('ground','clear','grass').brake);
 const bike=make('asphalt','bike'),s=run(bike,{forward:1,turn:1});assert(s.rideLean>0&&s.rideLean<=Math.PI/22.5);assert.equal(s.roll,0);assert.equal(rideVisualLean(s,'bike',true),0);run(bike,{forward:0,turn:0});assert(Math.abs(s.rideLean)<.001);assert.deepEqual(Object.keys(RIDE_ROSTER),['car','bike','cycle','jeep','dirtbike','boat']);
});
test('actual named sports pivots steer only front; roll not changing centres; reverse unwinds; park neutral',()=>{
 const front=new T.Group(),rear=new T.Group(),bike=new T.Group(),cycle=new T.Mesh(new T.CylinderGeometry(.42,.42,.18));front.name='front_L';rear.name='rear_L';front.position.set(.75,.33,1.25);rear.position.set(.75,.33,-1.4);cycle.rotation.z=Math.PI/2;bike.userData.radius=.3;
 const a=createRideVisualMotion({sportsWheels:[front,rear],bikeWheels:[bike],cycleWheels:[cycle]});const pivot=front.position.clone();a.update({groundSpeed:3.3,rideSteer:.8},'car',.1);assert(Math.abs(front.rotation.y-.288)<1e-8);assert.equal(rear.rotation.y,0);assert(front.position.equals(pivot));a.update({groundSpeed:-3.3,rideSteer:0},'car',.1);assert(front.quaternion.angleTo(new T.Quaternion())<1e-7);a.update({rideSteer:1},'car',.1,true);assert(front.quaternion.angleTo(new T.Quaternion())<1e-7);
 a.update({groundSpeed:3},'bike',.1);assert(Math.abs(bike.rotation.x+1)<1e-8);const axis=new T.Vector3(0,1,0).applyQuaternion(cycle.quaternion);a.update({groundSpeed:3},'cycle',.1);assert(axis.distanceTo(new T.Vector3(0,1,0).applyQuaternion(cycle.quaternion))<1e-8);cycle.geometry.dispose();
});
