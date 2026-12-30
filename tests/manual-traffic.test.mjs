import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {advanceGroundRide,rideTraction,groundShape,makeGroundColliderIndex,applyRideDamage,safeGroundSpawn,resolveGroundRideSurface} from '../assets/drone/manual-traffic.js';
import {renderVehicleDamage,clearVehicleDamage} from '../assets/drone/vehicle-damage.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
const road=(x,z,y)=>({y:0,kind:'road'}),route=s=>({distance:0,yaw:0,lane:{road:{kind:'local'}}});
const base=()=>({x:0,z:0,y:.1,yaw:0,vx:0,vz:0,groundSpeed:0,groundKind:'road'});
const run=(s,input,opts={},ticks=30)=>{for(let i=0;i<ticks;i++)advanceGroundRide(s,input,1/30,{surfaceAt:road,nearestRoad:route,now:i/30,...opts});return s};
test('ground throttle smooth acceleration/brake, capped speeds, reverse, no teleport steering',()=>{
 const s=base(),notices=[];run(s,{forward:1,boost:true},{onRule:c=>notices.push(c)},90);assert(s.z<0);assert(s.groundSpeed<=8.5&&s.groundSpeed>7.2,'boost reaches the new bounded local-road cap');assert(notices.includes('speed-limit'));const before=s.z;run(s,{forward:0},{},60);assert(s.z<before&&Math.abs(s.groundSpeed)<.1);run(s,{forward:-1},{},60);assert(s.groundSpeed<0&&s.groundSpeed>=-3.5);assert.equal(s.y,.1);
});
test('same-level actual kerb road/sidewalk sampler, slow crawl, no water or decks, no high step',()=>{
 const scene=new T.Scene(),put=(x,y,z,w,l,kind)=>{const o=new T.Mesh(new T.PlaneGeometry(w,l));o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.userData[kind]=true;scene.add(o)};
 put(0,0,0,8,8,'trafficRoadSurface');put(0,.135,-5,8,2,'trafficSidewalkSurface');put(0,5,-5,8,2,'trafficRoadSurface');
 const q=createRoadSurfaceSampler(scene), surface=(x,z,y)=>q.sampleKind(x,z,y);
 assert.equal(q.sample(0,-5,0),null);assert.equal(q.sampleKind(0,-5,0).kind,'sidewalk');assert.equal(q.sampleKind(0,-5,5).kind,'road');
 const s=base();s.z=-1.7;run(s,{forward:.35},{surfaceAt:surface},50);assert(s.z<-2.2);assert(s.groundSpeed<=2.8);assert(s.y<.45);assert(s.groundKind==='sidewalk');
 const high=base();high.z=-1.7;high.groundSpeed=5.5;const notices=[];run(high,{forward:1},{surfaceAt:surface,onRule:c=>notices.push(c)},10);assert(notices.includes('kerb')||notices.includes('slow-kerb'));
 const wet=base();run(wet,{forward:1},{surfaceAt:(x,z)=>z<-2?null:{y:0,kind:'road'}},90);assert(wet.z>-2.01);assert.equal(wet.groundSpeed,0);
 const steps=base();run(steps,{forward:1},{surfaceAt:(x,z)=>({y:z<-2?.7:0,kind:'road'})},90);assert(steps.z>-2);assert.equal(steps.groundSpeed,0);
});
test('swept car-car collision is non-overlapping and damages both, level-separated car ignored',()=>{
 const s=base(),npc={id:1,pose:{x:0,y:0,z:-7,yaw:Math.PI,velocity:2,visible:true},shape:groundShape('car')};let impact=null,otherDamage=null;
 run(s,{forward:1},{traffic:[npc],onImpact:e=>{impact=e;otherDamage=applyRideDamage(otherDamage,e.npcSide,e.impact)}},120);
 assert(impact?.other?.id===1);assert(s.rideDamage.total>0);assert(otherDamage.total>0);assert(s.z>-7+groundShape('car').l-.02);assert.equal(s.groundSpeed,0);
 const upper=base();run(upper,{forward:1},{traffic:[{...npc,pose:{...npc.pose,y:6.5}}]},120);assert(upper.z<-7);assert(!upper.rideDamage);
});
test('static index avoids full city scan; safe spawn rejects occupied road and car body, damage geometry isolated',()=>{
 const boxes=[{minX:-2,maxX:2,minY:0,maxY:3,minZ:-9,maxZ:-8}];const index=makeGroundColliderIndex();index.sync(boxes);assert(index.nearby({x:0,z:0},10).has(boxes[0]));
 boxes.push({minX:90,maxX:91,minY:0,maxY:3,minZ:100,maxZ:101});index.sync(boxes);assert.equal(index.count,2);assert.equal(index.nearby({x:0,z:0},10).size,1);
 const s=base();run(s,{forward:1},{staticBoxes:[boxes[0]]},90);assert(s.z>-5.8);assert.equal(s.groundSpeed,0);
 const spawn=safeGroundSpawn({x:0,y:0,z:0,yaw:0},'car',{surfaceAt:road,traffic:[{pose:{x:0,y:0,z:0,yaw:0,visible:true},shape:groundShape('car')}]});assert(spawn&&Math.abs(spawn.z)>4.2);
 const baseGeom=new T.BoxGeometry(2,1,4,2,2,2),a=new T.Group(),b=new T.Group(),m=new T.MeshStandardMaterial(),A=new T.Mesh(baseGeom,m),B=new T.Mesh(baseGeom,m);a.add(A);b.add(B);A.position.y=.65;B.position.y=.65;
 renderVehicleDamage(a,{front:.65});assert.notEqual(A.geometry,baseGeom);assert.equal(B.geometry,baseGeom);assert(a.getObjectByName('original-impact-scuffs'));renderVehicleDamage(b,{rear:.45});assert.notEqual(B.geometry,baseGeom);clearVehicleDamage(a);assert.equal(A.geometry,baseGeom);assert.notEqual(B.geometry,baseGeom);clearVehicleDamage(b);
});

test('same-place offroad spawn, physical curb and bridge deck, signal courtesy; preserve water/overhead/rail barriers',()=>{
 const scene=new T.Scene(),make=(x,y,z,w,l)=>{const o=new T.Mesh(new T.PlaneGeometry(w,l));o.rotation.x=-Math.PI/2;o.position.set(x,y,z);o.userData.trafficRoadSurface=true;scene.add(o);};make(0,.06,0,6,8);make(0,1.0,-8,6,8);
 const sampler=createRoadSurfaceSampler(scene),terrain={heightAt:()=>0,waterAt:(x,z)=>z<-5?{level:.1}:null},bounds={minX:-30,maxX:30,far:-30,near:30},query=(x,z,y)=>resolveGroundRideSurface(x,z,y,{surface:sampler,terrain,bounds});
 assert.equal(query(5,0,0).kind,'ground');assert.equal(query(0,-8,1).kind,'road');assert.equal(query(0,-8,0),null);assert.equal(query(31,0,0),null);assert.equal(query(0,0,6),null);
 const spawn=safeGroundSpawn({x:12,z:3,y:0,yaw:0,exact:true},'car',{surfaceAt:query});assert(spawn);assert.equal(spawn.x,12);assert.equal(spawn.z,3);
 const notices=[];run(spawn,{forward:1},{surfaceAt:query,signalAllows:()=>false,onRule:c=>notices.push(c)},40);assert(spawn.z<2);assert(notices.includes('yield'));
 const guard=base();run(guard,{forward:1},{staticBoxes:[{kind:'transport-guardrail',minX:-3,maxX:3,minY:0,maxY:.7,minZ:-4.2,maxZ:-3.8,groundWidth:.14,groundLength:6,groundYaw:Math.PI/2}]},80);assert(guard.z>-1.9);assert(guard.rideCollision);
 const under=base();run(under,{forward:1},{staticBoxes:[{kind:'transport-deck',minX:-3,maxX:3,minY:.9,maxY:1.5,minZ:-6,maxZ:-5}]},80);assert(under.z>-2.8);assert(under.rideCollision);
});

test('rain changes vehicle grip, braking and steering without changing collision or dry tuning',()=>{const dry=base(),wet=base(),mud=base();dry.groundSpeed=wet.groundSpeed=mud.groundSpeed=5;mud.groundKind='ground';run(dry,{forward:0},{},90);run(wet,{forward:0},{weather:'rain'},90);run(mud,{forward:0},{weather:'rain',surfaceAt:()=>({y:0,kind:'ground'})},90);assert(Math.abs(wet.z)>Math.abs(dry.z)*1.35);assert(Math.abs(mud.z)>Math.abs(wet.z));assert.equal(wet.groundSpeed,0);assert.equal(mud.groundSpeed,0);assert(rideTraction('road','rain').turn<1);assert(rideTraction('ground','rain').brake<rideTraction('road','rain').brake);const block=base();run(block,{forward:1},{weather:'rain',surfaceAt:(x,z)=>z<-2?null:{y:0,kind:'road'}},90);assert(block.z>-2.01&&block.groundSpeed===0);});
