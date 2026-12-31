import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {METRO_TRACKS,METRO_STATIONS,metroTrain,metroWalkSurface} from '../assets/drone/metro-network.js';
import {metroBoardingSpot,planMetroJourney,metroJourneyPose} from '../assets/drone/metro-service.js';
import {scenicMetroPose,scenicRailPose,scenicExteriorPose,createScenicTransitView} from '../assets/drone/scenic-transit.js';
import {setJourneyExitRequest,requestedRegionalExit,requestedMetroExit,prioritizeTransitArt} from '../assets/drone/train-ride-experience.js';
test('outside camera watches real trains and eye clears roof and terrain; reversible controls',()=>{
 let poses=0;
 for(const track of METRO_TRACKS){
  const period=metroTrain(track,0).period;
  for(let time=0;time<period;time+=.5){
   const train=metroTrain(track,time),front=scenicMetroPose({track,train}),p=scenicExteriorPose({train,front});
   assert.equal(p.fov,72);assert(Math.hypot(p.position[0]-train.x,p.position[2]-train.z)>14);
   assert(p.position[1]-train.y>6.7);assert(p.target.every(Number.isFinite));poses++;
  }
 }
 assert(poses>100);
 const train={x:20,y:30,z:40,tangent:[0,0,-1]},front=scenicRailPose({train});
 const p=scenicExteriorPose({train,front,floorAt:()=>42,boxesNear:([x,y,z])=>[{minX:x-1,maxX:x+1,minY:41,maxY:46,minZ:z-1,maxZ:z+1}]});
 assert(p.position[1]>=46.519);
 const win=new Window(),container=win.document.createElement('div');
 container.innerHTML='<div class="metro-frame"></div>';
 const view=createScenicTransitView(container,{cabin:true,outside:true});
 assert.equal(container.querySelector('.metro-frame').querySelectorAll('button').length,5);
 assert(view.setView('outside'));assert('outsideView'in container.dataset);assert(!('cabinView'in container.dataset));
 assert(view.setView('cabin'));assert('cabinView'in container.dataset);assert(!('outsideView'in container.dataset));
 assert(view.setView('forward'));view.dispose();assert(!('outsideView'in container.dataset));assert(!container.querySelector('[data-train-view]'));win.close();
 console.log('Exterior train camera sampled '+poses+' actual metro states.');
});
test('regional requested exit only next real same-service door and safe platform, never moving, wrong service or blocked deck',()=>{
 const s0={id:'rail-a',index:0,arrival:{x:0,y:5,z:0}},s1={id:'rail-b',index:1,arrival:{x:10,y:5,z:0}},s2={id:'rail-c',index:2,arrival:{x:20,y:5,z:0}};
 const ride={aboard:true,line:'regional-shuttle',from:s0,to:s2,boardAt:0,arriveAt:200};
 const network={destinationsFor:({station})=>station===s0?[s1,s2]:[]};
 assert(setJourneyExitRequest(ride,network));assert.deepEqual(ride.exitStations,[s0,s1,s2]);
 const opts={floorAt:()=>({kind:'regional rail platform',y:4.975}),clear:()=>true};
 const pose={stage:'aboard',train:{station:1,dwell:true,door:1}};
 assert.deepEqual(requestedRegionalExit(ride,pose,opts),s1.arrival);
 assert.equal(requestedRegionalExit(ride,{...pose,train:{...pose.train,dwell:false}},opts),null);
 assert.equal(requestedRegionalExit(ride,{...pose,train:{...pose.train,door:.1}},opts),null);
 assert.equal(requestedRegionalExit(ride,{...pose,train:{...pose.train,station:4}},opts),null);
 assert.equal(requestedRegionalExit(ride,pose,{...opts,clear:()=>false}),null);
 assert.equal(requestedRegionalExit(ride,pose,{...opts,floorAt:()=>({kind:'ground',y:4.975})}),null);
 assert.equal(ride.to,s2);assert.equal(ride.arriveAt,200);assert(!setJourneyExitRequest(ride,network));assert.equal(requestedRegionalExit(ride,pose,opts),null);
});
test('metro voluntary exit respects actual direction-side platform, open doors and collision',()=>{
 const from=METRO_STATIONS[0],to=METRO_STATIONS.find(s=>s!==from&&s.side===from.side);
 const spot=metroBoardingSpot({...from.access,rideMode:'walk',y:from.access.y+.025},{floorAt:(x,z,o)=>metroWalkSurface(x,z,o)||{y:from.access.y}});
 const ride={...planMetroJourney(spot,to.zone,0),aboard:true};assert(ride.track);
 assert(setJourneyExitRequest(ride));
 let valid=0,unsafe=0;
 for(let t=ride.boardAt;t<ride.boardAt+ride.period;t+=.19){
  const p=metroJourneyPose(ride,t),q=requestedMetroExit(ride,p,{floorAt:metroWalkSurface});
  if(q){assert(p.train.open&&p.station.side===ride.track.direction);assert.equal(metroWalkSurface(q.x,q.z,{priorY:q.y})?.kind,'metro platform');valid++;}
  else unsafe++;
  assert.equal(requestedMetroExit(ride,p,{floorAt:metroWalkSurface,clear:()=>false}),null);
 }
 assert(valid&&unsafe);assert.equal(ride.to,to);
 console.log('Metro exit probes allowed '+valid+' / blocked '+unsafe);
});
test('artwork streaming bounded to authored nearby mounted work, no imaginary artwork or new loader',()=>{
 const calls=[],stream={textures:new Map([['a',1],['b',1],['c',1]]),prioritize:(ids,options)=>calls.push({ids,options}),near:p=>calls.push(p)};
 const mounts=[{id:'a',x:23,z:20},{id:'b',x:1,z:2},{id:'c',x:130,z:130},{id:'madeup',x:0,z:0},{id:'b',x:3,z:4}];
 assert.deepEqual(prioritizeTransitArt(stream,mounts,{x:0,z:0}),['b','a']);assert.equal(calls.length,2);assert(calls[0].options.front);
});
