import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {METRO_STATIONS,METRO_TRACKS,metroTimetable,metroTrain,metroWalkSurface,METRO_SURFACE} from '../assets/drone/metro-network.js';
import {metroBoardingSpot,metroJourneyOptions,planMetroJourney,metroJourneyPose,metroDisembarkPoint,METRO_STATION_FLOOR} from '../assets/drone/metro-service.js';
import {buildMetroInfrastructure,metroMaterials} from '../assets/drone/metro-detail.js';
import {pedestrianClear,prepareWalkObstacles,advanceWalk} from '../assets/drone/pedestrian.js';
globalThis.document={createElement(){return {width:640,height:160,getContext:()=>({fillStyle:'',font:'',textAlign:'',fillRect(){},fillText(){}})}}};
const groundFloor=(x,z,o)=>metroWalkSurface(x,z,o)||{y:.08,kind:'ground'};
const access=s=>({...s.access,y:s.access.y+.025,rideMode:'walk',walking:true});
const platform=s=>({x:s.x+s.dz*s.side*4.7,z:s.z-s.dx*s.side*4.7,y:METRO_STATION_FLOOR+.025,rideMode:'walk',walking:true});
test('station entrance and platform only; reject remote/drone/car and floor mismatch',()=>{
 for(const s of METRO_STATIONS){
  assert.equal(metroBoardingSpot(access(s),{floorAt:groundFloor})?.kind,'entrance',s.zone);
  assert.equal(metroBoardingSpot(platform(s),{floorAt:groundFloor})?.kind,'platform',s.zone);
  assert.equal(metroBoardingSpot({...platform(s),x:s.x-s.dz*s.side*4.7,z:s.z+s.dx*s.side*4.7},{floorAt:groundFloor}),null);
  assert.equal(metroBoardingSpot({...access(s),rideMode:'car'},{floorAt:groundFloor}),null);
  assert.equal(metroBoardingSpot({...access(s),y:6},{floorAt:groundFloor}),null);
 }
 assert.equal(metroBoardingSpot({x:0,y:.08,z:0,rideMode:'walk'},{floorAt:groundFloor}),null);
});
test('all 56 ordered ticket pairs bind actual timetable door-open stops and accessible platforms across clock wraps',()=>{
 let pairs=0,journeys=0,physicalStops=0,maxWait=0,maxRide=0;
 const scene=new T.Scene(),root=new T.Group();scene.add(root);const colliders=[],mats=metroMaterials();
 const infrastructure=buildMetroInfrastructure({scene,root,lite:true,materials:mats,colliders,railPillars:[],signTextures:[]});
 const stationSolids=prepareWalkObstacles(colliders);
 for(const from of METRO_STATIONS){
  const spot=metroBoardingSpot(access(from),{floorAt:groundFloor});assert.equal(metroJourneyOptions(spot).length,7);
  for(const to of METRO_STATIONS.filter(s=>s!==from)){
   pairs++;
   for(const clock of [0,1.2,25.1,40.5,120,180,280.7,2001.243]){
    const j=planMetroJourney(spot,to.zone,clock);assert(j);journeys++;assert.equal(j.track.direction,to.side);
    const board=metroJourneyPose(j,j.boardAt),arrival=metroJourneyPose(j,j.arriveAt);
    assert(board.atOriginDoors,JSON.stringify({from:from.zone,to:to.zone,clock,t:j.boardAt,train:board.train.station}));
    assert(arrival.atDestinationDoors,JSON.stringify({from:from.zone,to:to.zone,clock,t:j.arriveAt,train:arrival.train.station}));
    assert(j.arriveAt>j.boardAt);assert(j.stops.at(-1)===to.zone);
    maxWait=Math.max(maxWait,j.boardAt-clock);maxRide=Math.max(maxRide,j.arriveAt-j.boardAt);
    assert.equal(metroDisembarkPoint(j,board),null);
    assert.equal(metroDisembarkPoint(j,{...arrival,train:{...arrival.train,open:false}}),null);
    assert.equal(metroDisembarkPoint(j,arrival,{clear:()=>false}),null);
    const p=metroDisembarkPoint(j,arrival,{clear:r=>pedestrianClear(r,stationSolids)});
    assert(p,to.zone+' physical platform');physicalStops++;
    assert.equal(metroWalkSurface(p.x,p.z,{priorY:p.y}).kind,'metro platform');
    assert(Math.abs(p.y-(METRO_SURFACE+.235))<1e-8);
    assert(Math.hypot(p.x-to.x,p.z-to.z)<6);
   }
  }
  const onDeck=metroBoardingSpot(platform(from),{floorAt:groundFloor});assert(metroJourneyOptions(onDeck).every(s=>s.side===from.side));
  for(const to of METRO_STATIONS.filter(s=>s!==from&&s.side!==from.side))assert.equal(planMetroJourney(onDeck,to.zone,0),null);
 }
 console.log(JSON.stringify({pairs,journeys,physicalStops,maxWait,maxRide}));
 assert.equal(pairs,56);assert.equal(journeys,448);assert.equal(physicalStops,448);
 infrastructure.dispose();
});
test('all eight arrivals physically walk from the surveyed platform to the stair foot',()=>{
 const scene=new T.Scene(),root=new T.Group();scene.add(root);const colliders=[],mats=metroMaterials();
 const infrastructure=buildMetroInfrastructure({scene,root,lite:true,materials:mats,colliders,railPillars:[],signTextures:[]});
 const obstacles=prepareWalkObstacles(colliders);
 let steps=0;
 for(const to of METRO_STATIONS){
  const from=METRO_STATIONS.find(s=>s!==to),j=planMetroJourney(metroBoardingSpot(access(from),{floorAt:groundFloor}),to.zone,12);
  const spawn=metroDisembarkPoint(j,metroJourneyPose(j,j.arriveAt),{clear:p=>pedestrianClear(p,obstacles)});
  const state={...spawn,rideMode:'walk',walking:true,vx:0,vz:0};
  // Walk along the physical deck centerline, gently shift to the actual
  // staircase lane and descend every visible stair without fly/teleport.
  const local=(a,b)=>({x:to.x+to.dx*to.accessDirection*a+to.dz*to.side*b,z:to.z+to.dz*to.accessDirection*a-to.dx*to.side*b});
  const path=[local(0,4.25),local(5.65,4.25),local(6.3,5.15),to.access];
  for(const target of path){
   let i=0;for(;Math.hypot(state.x-target.x,state.z-target.z)>.24&&i<850;i++){
    const yaw=Math.atan2(state.x-target.x,state.z-target.z);state.yaw=yaw;
    advanceWalk(state,{forward:1,strafe:0,turn:0,swipeYaw:0,sprint:false},.025,obstacles,groundFloor);steps++;
   }
   assert(i<850,to.zone+' walk route stuck '+JSON.stringify(state));
  }
  assert(Math.abs(state.y-to.access.y)<.5,to.zone+' actual stair exit');
 }
 infrastructure.dispose();console.log('physical walk steps',steps);
});
