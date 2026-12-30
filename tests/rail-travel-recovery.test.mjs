import test from 'node:test';
import assert from 'node:assert/strict';
import {planRegionalJourney,regionalJourneyPose,regionalTrainState} from '../assets/drone/regional-shuttle.js';
import {mountainJourney,mountainJourneyPose,mountainTrainState} from '../assets/drone/mountain-rail.js';
import {METRO_STATIONS} from '../assets/drone/metro-network.js';
import {regionalJourneyStage,retryRegionalArrival,regionalDisembarkPoint,nearestRailAccess,nearbyRailTransfers} from '../assets/drone/rail-travel.js';
function stops(L){return [{id:'rail-a',index:0,x:14,z:0,y:10.91,dx:1,dz:0,d:14,arrival:{x:14,y:10.935,z:0,yaw:0},access:{x:0,z:-40,y:10}},{id:'rail-b',index:1,x:L-14,z:0,y:10.91,dx:1,dz:0,d:L-14,arrival:{x:L-14,y:10.935,z:0,yaw:0},access:{x:L,z:-40,y:10}}]}
test('regional blocked exit retries use actual short/medium/long service cycles and train doors, never frozen/clamped pose',()=>{
 let checked=0;
 for(const travel of [22,88,159,1346]){
  const L=travel*32+28,stations=stops(L),CYCLE=2*(7+travel),cfg={Z:0,STOPS:stations.map(s=>s.x),TRAVEL:travel,CYCLE,MIN:0,MAX:L};
  const straight={stations,railY:10,config:cfg};
  const curved={stations,rows:[{x:0,y:10,z:0,d:0,dx:1,dz:0},{x:L,y:10,z:0,d:L,dx:1,dz:0}],length:L,serviceLength:L-28,travel,period:CYCLE};
  for(const [plan,make,pose,actual] of [[straight,planRegionalJourney,(_,j,t)=>regionalJourneyPose(j,t),(_,t,l)=>regionalTrainState(t,l,10,cfg)],[curved,mountainJourney,mountainJourneyPose,mountainTrainState]])for(const origin of stations)for(const start of [0,6.6,29,6000.8]){
   const to=stations[1-origin.index],j=make(plan,{station:origin},to.id,start);
   assert(j);assert.equal(j.period,CYCLE);const board=pose(plan,j,j.boardAt),arr=pose(plan,j,j.arriveAt);
   assert.equal(board.train.station,origin.index);assert.equal(arr.stage,'arrived');assert.equal(arr.train.station,to.index);assert(arr.train.door>.9);
   const old=j.arriveAt,stop=j.stopAt;
   assert(!retryRegionalArrival(j,stop+3),'not before dwell ends');
   const outside=pose(plan,j,stop+8);
   assert.equal(outside.stage,'aboard');assert.equal(outside.arrival,null);assert.deepEqual(outside.train,actual(plan,stop+8,j.lane),'camera rides actual current train');
   assert(retryRegionalArrival(j,stop+8));assert.equal(j.arriveAt,old+CYCLE);assert(!retryRegionalArrival(j,stop+8));
   const next=pose(plan,j,j.arriveAt);assert.equal(next.stage,'arrived');assert.equal(next.train.station,to.index);assert(next.train.door>.9);
   assert(retryRegionalArrival(j,j.stopAt+7+2*CYCLE+.1));assert.equal(j.arriveAt,old+4*CYCLE);
   assert.equal(pose(plan,j,j.arriveAt).stage,'arrived');checked++;
  }
 }
 console.log('verified actual service timing variants',checked);
});
test('regional alternate disembark requires destination dwell/open door and actual local deck; no arbitrary street spawn',()=>{
 const to=stops(200)[1],j={to,boardAt:0,arriveAt:22},train={station:to.index,dwell:true,door:1};
 const pose={stage:regionalJourneyStage(j,train,22),train,arrival:to.arrival};
 const floorAt=()=>({kind:'regional rail platform',y:10.91});
 assert.deepEqual(regionalDisembarkPoint(j,pose,{floorAt}),to.arrival);
 const p=regionalDisembarkPoint(j,pose,{floorAt,clear:p=>Math.abs(p.z)>.3});
 assert(p&&Math.abs(p.z)<=.8&&Math.hypot(p.x-to.x,p.z-to.z)<=2.3);
 assert.equal(regionalDisembarkPoint(j,pose,{floorAt:()=>({kind:'ground',y:10.91})}),null);
 assert.equal(regionalDisembarkPoint(j,pose,{floorAt:()=>({kind:'regional rail platform',y:0})}),null);
 assert.equal(regionalDisembarkPoint(j,pose,{floorAt,clear:()=>false}),null);
 assert.equal(regionalDisembarkPoint(j,{...pose,train:{...train,door:0}},{floorAt}),null);
 assert.equal(regionalDisembarkPoint(j,{...pose,train:{...train,station:0}},{floorAt}),null);
});
test('far continental guidance points to actual nearest access, not the city; separate line suggestions never include same line',()=>{
 const a={id:'rail-a',name:'West Ridge',access:{x:-48000,z:1000}},b={id:'rail-b',name:'Sylvan',access:{x:-48500,z:1000}},c={id:'rail-c',name:'Transfer',access:{x:-48080,z:1000}},d={id:'rail-d',name:'Too far',access:{x:-58000,z:1000}};
 const near=nearestRailAccess({x:-48020,z:1000},[a,b,c,d]);assert.equal(near.station,a);assert.equal(near.distance,20);assert(near.regional);
 const city=nearestRailAccess({x:0,z:0},[a,b,c,d]);assert(!city.regional);
 assert.deepEqual(nearbyRailTransfers({station:a},{stations:[a,b,c,d],destinationsFor:()=>[b]}).map(a=>a.station.id),['rail-c']);
 const core=METRO_STATIONS[0],local={id:'rail-near-core',name:'Commuter transfer',access:{x:core.access.x+15,z:core.access.z}};
 const n={stations:[local],destinationsFor:()=>[]};
 assert.deepEqual(nearbyRailTransfers({station:core},n).map(a=>a.station.id),[local.id]);
 assert(nearbyRailTransfers({station:local},n).some(a=>a.station.id===core.id));

});
