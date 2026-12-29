import test from 'node:test';
import assert from 'node:assert/strict';
import {buildOrganicLaneNetwork,pathFrom,vehicleOverlap} from '../assets/drone/planning/organic-lane-network.js';
import {createFictionalArcadePatrol,FICTIONAL_ARCADE_SHOPS} from '../assets/drone/fictional-arcade-patrol.js';
const p=(x,z,y=0)=>({x,z,y});
const roads=[];
const road=(id,a,b)=>roads.push({id,width:8.5,kind:'local',path:pathFrom([a,b])});
for(let x=-80;x<=80;x+=40)for(let z=-80;z<=80;z+=40){if(x<80)road('x'+x+','+z,p(x,z),p(x+40,z));if(z<80)road('z'+x+','+z,p(x,z),p(x,z+40));}
const net=buildOrganicLaneNetwork({roads});
const safe={canOccupy:()=>true,allowTurn:()=>true,canTag:()=>true,canRespawn:()=>true};
const player={...p(0,0),yaw:0},start={fictionalConsent:true,shop:'music',player,safeCheckpoint:player};
test('inactive by default, only explicit fictional venue and difficulty; fail-closed host checks',()=>{
 const noSafety=createFictionalArcadePatrol(net);assert.equal(noSafety.start(start).reason,'scene-safety-callbacks-required');
 const a=createFictionalArcadePatrol(net,safe);assert.equal(a.snapshot().phase,'inactive');assert.equal(a.snapshot().wantedLevel,0);
 assert.equal(a.start({...start,fictionalConsent:false}).reason,'fictional-shop-opt-in-required');
 assert.equal(a.start({...start,shop:'real-client-name'}).reason,'fictional-shop-opt-in-required');
 assert.deepEqual(FICTIONAL_ARCADE_SHOPS,['music']);
 assert.equal(a.start({...start,difficulty:4}).reason,'invalid-start');
 assert.equal(a.start({...start,safeCheckpoint:null}).reason,'invalid-start');
 const unsafe=createFictionalArcadePatrol(net,{...safe,canRespawn:()=>false});assert.equal(unsafe.start(start).reason,'invalid-start');
 assert.equal(a.snapshot().patrols.length,0);
});
test('all three wanted levels are bounded; pause/reset clear patrols and safe checkpoint',()=>{
 for(let level=1;level<=3;level++){
  const a=createFictionalArcadePatrol(net,safe),s=a.start({...start,difficulty:level});assert(s.ok,s.reason);assert.equal(s.state.wantedLevel,level);assert.equal(s.state.patrols.length,level);
  assert.equal(a.start(start).reason,'challenge-active');let initial=a.snapshot();assert.deepEqual(a.update(100,{player,paused:true}),initial);assert.deepEqual(a.update(NaN,{player}),initial);
  assert.equal(a.reset().patrols.length,0);assert.equal(a.snapshot().wantedLevel,0);assert.equal(a.snapshot().checkpoint,null);
 }
});
test('safe fictional tag, timeout escape and reset are separate outcomes',()=>{
 const a=createFictionalArcadePatrol(net,{...safe,canTag:()=>false});assert(a.start(start).ok);
 let s;for(let i=0;i<110;i++)s=a.update(.25,{player});assert.equal(s.outcome,'escape');assert.equal(s.wantedLevel,0);assert.equal(s.patrols.length,0);
 let parking=true;const b=createFictionalArcadePatrol(net,{...safe,canOccupy:()=>parking});let q=b.start(start).state;assert.equal(q.phase,'active');parking=false;
 const near=q.patrols[0].pose;const visitor={x:near.x+4.1,y:near.y,z:near.z,yaw:0};for(let i=0;i<20&&q.phase==='active';i++)q=b.update(.15,{player:visitor});
 assert.equal(q.outcome,'tagged');assert.deepEqual(q.checkpoint,{...player});assert.equal(q.patrols.length,0);assert.equal(q.wantedLevel,0);
});
test('safe road-only motion cannot teleport, enter red junctions or overlap player/objects',()=>{
 let permit=false,occupancy=true;const a=createFictionalArcadePatrol(net,{...safe,allowTurn:()=>permit,canTag:()=>false,canOccupy:()=>occupancy});assert(a.start({...start,difficulty:3}).ok);
 const first=a.snapshot().patrols.map(v=>v.arc);for(let i=0;i<48;i++)a.update(.25,{player});
 assert.deepEqual(a.snapshot().patrols.map(v=>v.arc),first,'red turn callback holds cars before junction');
 permit=true;let s=a.snapshot(),moved=new Set();for(let i=0;i<50;i++){
  const before=s;s=a.update(.15,{player});
  for(const v of s.patrols){const prev=before.patrols.find(p=>p.id===v.id);assert(net.paved(v.pose));assert(Math.hypot(v.pose.x-prev.pose.x,v.pose.z-prev.pose.z)<1.7,'no jump or unbounded speed');if(prev.arc!==v.arc)moved.add(v.id);assert(!vehicleOverlap(v.pose,{...player,visible:true},v.shape,{w:.75,l:.75,h:1.8}));}
  for(const x of s.patrols)for(const y of s.patrols)if(x!==y)assert(!vehicleOverlap(x.pose,y.pose,x.shape,y.shape));
 }
 assert(moved.size>0,'actual lane to legal junction progression');
 occupancy=false;const held=a.snapshot();s=a.update(.25,{player});assert.deepEqual(s.patrols.map(v=>[v.pose.x,v.pose.z]),held.patrols.map(v=>[v.pose.x,v.pose.z]),'scene solids prevent every step');
});
