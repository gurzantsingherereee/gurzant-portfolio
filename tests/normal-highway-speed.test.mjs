import test from 'node:test';
import assert from 'node:assert/strict';
import {planArcadeExpressway} from '../assets/drone/arcade-expressway.js';
import {planCountryCorridor,COUNTRY_CORRIDOR_ID,countryRoutePoints} from '../assets/drone/country-corridor.js';
import {advanceGroundRide,groundShape,safeGroundSpawn,normalHighwayTravelLimit,NORMAL_HIGHWAY_CAPS} from '../assets/drone/manual-traffic.js';
import {cameraSmoothing} from '../assets/drone/camera-profiles.js';

const base={heightAt:()=>0,waterAt:()=>null};
const connector={last:{x:0,z:30},loop:{sections:[{x:0,z:0,d:40},{x:1,z:0,dx:1,d:41}]},sample:()=>({y:0})};
const apex=planArcadeExpressway(base,connector);
const corridor=planCountryCorridor(base,{sample:()=>({y:0})});
const highwayNearest=p=>corridor.nearestRoad(p,{highwayAssist:true});
assert(apex&&corridor);
const opts=(route,mode,over={})=>({mode,surfaceAt:route.sample,nearestRoad:p=>route.nearestRoad(p,{highwayAssist:true}),freeRoamHighSpeed:true,weather:'clear',...over});
function start(route,mode,p){const s=safeGroundSpawn({...p,y:route.sample(p.x,p.z).y,exact:true},mode,{surfaceAt:route.sample});assert(s);return s;}
const arcPoint=(d,dir)=>({x:apex.x-dir*5,z:apex.z0-d,yaw:dir===1?0:Math.PI});
const controls=(s,mode,route,throttle=1,turn=0,dt=1/60,over={})=>advanceGroundRide(s,{forward:throttle,turn,boost:false},dt,opts(route,mode,over));
test('normal no-boost throttle reaches type-specific speed on the real surveyed Apex road topology both directions, braking at end',()=>{
 const measured=[];
 for(const dir of [1,-1])for(const mode of ['car','bike','jeep','dirtbike','cycle']){
  const s=start(apex,mode,arcPoint(dir===1?125:3875,dir));
  let peak=0,atExit=null,seconds=0,hardStops=0,vBefore=0,alerts=[];
  const goal=dir===1?3875:125;
  while(seconds<600&&dir*(apex.z0-s.z-goal)<0){
   controls(s,mode,apex,1,0,1/60,{onRule:r=>alerts.push(r)});
   seconds+=1/60;peak=Math.max(peak,s.groundSpeed);
   assert(apex.sample(s.x,s.z));
   if(vBefore>5&&s.groundSpeed===0)hardStops++;
   vBefore=s.groundSpeed;
   if(dir*(apex.z0-s.z-(dir===1?apex.length-115:115))>=0&&atExit===null)atExit=s.groundSpeed;
   assert(!s.rideCollision);
  }
  assert(seconds<600,mode+' did not approach exit');
  const expected=NORMAL_HIGHWAY_CAPS.apex[mode]??groundShape(mode).max;
  assert(Math.abs(peak-expected)<.001,mode+' peak '+peak);
  assert(!hardStops&&!alerts.includes('speedway-end'),mode+' hard stop '+alerts);
  assert(s.groundSpeed<=groundShape(mode).max+.05,mode+' failed terminal brake '+s.groundSpeed);
  measured.push({mode,dir,kmh:peak*3.6,seconds:Math.round(seconds),approachKmh:s.groundSpeed*3.6,hardStops});
 }
 console.log(JSON.stringify({apexNoBoost:measured}));
});
test('corridor actual route survey identifies interior straight only; reaches 230 km/h without Shift in both lanes',()=>{
 const mid=corridor.sections.find(p=>p.d>4500);
 assert(mid);
 const results=[];
 for(const dir of [1,-1]){
  const p={x:mid.x+mid.dz*2*dir,z:mid.z-mid.dx*2*dir,yaw:Math.atan2(-mid.dx,-mid.dz)+(dir===1?0:Math.PI)};
  const s=start(corridor,'car',p);let peak=0,total=0;
  const nearest=highwayNearest(s);assert(nearest.normalHighway?.runway);assert(!Object.hasOwn(corridor.nearestRoad(s),'normalHighway'),'old exact road contract must stay unchanged');
  for(let i=0;i<60*32;i++){const old={x:s.x,z:s.z};controls(s,'car',corridor);peak=Math.max(peak,s.groundSpeed);total+=Math.hypot(old.x-s.x,old.z-s.z);assert(corridor.sample(s.x,s.z));assert(!s.rideCollision);}
  assert(Math.abs(peak-230/3.6)<1e-6,peak);assert(total>1400);results.push({dir,kmh:peak*3.6,distance:total});
 }
 for(const p of [corridor.sections[0],corridor.sections.at(-1),corridor.sections.find(p=>p.d>150)])assert(!highwayNearest({...p,yaw:0}).normalHighway?.runway);
 console.log(JSON.stringify({corridorNoBoost:results}));
});
test('same lane and full wheel support required; weather, wrong-way, near-terminal and ordinary streets refuse extra envelope',()=>{
 const p=arcPoint(1000,1),r=apex.nearestRoad(p);
 assert.equal(normalHighwayTravelLimit('car',r,'road','asphalt','clear',null,{forward:1}),300/3.6);
 for(const weather of ['rain','snow','fog'])assert.equal(normalHighwayTravelLimit('car',r,'road','asphalt',weather,null,{forward:1}),0);
 assert.equal(normalHighwayTravelLimit('car',apex.nearestRoad({...p,yaw:Math.PI}),'road','asphalt','clear',null,{forward:1}),0);
 assert.equal(normalHighwayTravelLimit('car',r,'ground','grass','clear',null,{forward:1}),0);
 assert.equal(normalHighwayTravelLimit('car',{road:'ordinary-town',normalHighway:r.arcade},'road','asphalt','clear',null,{forward:1}),0);
 assert.equal(normalHighwayTravelLimit('cycle',r,'road','asphalt','clear',null,{forward:1}),0);
 assert(normalHighwayTravelLimit('car',apex.nearestRoad(arcPoint(3820,1)),'road','asphalt','clear',null,{forward:1})<45);
 const s=start(apex,'car',p);delete s.highwaySupport;
 controls(s,'car',apex);assert(s.groundSpeed<=groundShape('car').accel/60+.001);
 for(const kind of ['local','arterial','collector','expressway']){const local={...s,x:0,z:0,y:.1,groundSpeed:0,groundKind:'road',groundMaterial:'asphalt',highwaySupport:null};for(let n=0;n<600;n++)advanceGroundRide(local,{forward:1},1/60,{mode:'car',freeRoamHighSpeed:true,surfaceAt:()=>({y:0,kind:'road',material:'asphalt'}),nearestRoad:()=>({lane:{road:{kind}},distance:0,yaw:0})});assert(local.groundSpeed<=19);}
});
test('high-speed steering and braking bounded, no tunneling through static thin wall, pedestrian, car or unsupported edge',()=>{
 const p=arcPoint(1000,1),shape=groundShape('car'),fast=300/3.6;
 const running=()=>({...start(apex,'car',p),groundSpeed:fast,normalHighwaySpeed:true});
 const brake=running(),z0=brake.z;
 controls(brake,'car',apex,-1);assert(brake.groundSpeed<fast&&brake.groundSpeed>fast-.25);
 let n=0;while(brake.groundSpeed>0&&n++<1000)controls(brake,'car',apex,-1);
 console.log("brake",n,Math.abs(brake.z-z0));assert(n<450&&Math.abs(brake.z-z0)<265);
 const coast=running();controls(coast,'car',apex,0);assert(coast.groundSpeed>fast-.09&&coast.groundSpeed<fast);
 const steer=running();controls(steer,'car',apex,1,1);
 assert(Math.abs(steer.yaw)<(4.5/(fast-.25))/60+.000001&&steer.groundSpeed<fast);
 const wall={id:'thin wall',kind:'building',minX:p.x-4,maxX:p.x+4,minZ:p.z-9.04,maxZ:p.z-9,minY:-4,maxY:5};
 for(const kind of ['wall','rotated-wall','pedestrian','car','water']){
  const s=running(),events=[],rules=[],traffic=[];
  let staticBoxes=[],surfaceAt=apex.sample;
  if(kind==='wall')staticBoxes=[wall];
  if(kind==='rotated-wall')staticBoxes=[{...wall,groundYaw:.3,groundWidth:8,groundLength:.05}];
  if(kind==='pedestrian'||kind==='car')traffic.push({id:kind,kind:kind==='pedestrian'?'person':'vehicle',shape:kind==='pedestrian'?{w:.45,l:.45,h:1.8}:shape,pose:{x:p.x,z:p.z-9,y:apex.sample(p.x,p.z-9).y,yaw:.3,visible:true}});
  if(kind==='water')surfaceAt=(x,z)=>z<p.z-9?null:apex.sample(x,z);
  controls(s,'car',apex,1,0,.13,{surfaceAt,staticBoxes,traffic,onImpact:e=>events.push(e),onRule:r=>rules.push(r),now:1});
  assert(s.groundSpeed===0&&s.z>p.z-9+shape.front-.1,kind+' crossed '+JSON.stringify(s));
  if(kind==='wall'||kind==='rotated-wall'||kind==='car')assert(events.length&&s.rideDamage.total>0);
  if(kind==='pedestrian')assert(!events.length&&rules.includes('yield'));
 }
 const old=cameraSmoothing(1/60),newRate=cameraSmoothing(1/60,{highwaySpeed:fast});
 assert(newRate>old*3&&newRate<1);
 assert.equal(cameraSmoothing(1/60,{highwaySpeed:19}),old);
 assert.equal(cameraSmoothing(1/60,{highwaySpeed:fast,transitioning:true}),cameraSmoothing(1/60,{transitioning:true}));
 console.log(JSON.stringify({brakingMetres:Math.abs(brake.z-z0),seconds:n/60,steeringRadians:steer.yaw,oldCameraFactor:old,newCameraFactor:newRate}));
});

test('neutral wheel lets a small lane/yaw error settle on the narrow surveyed straight without snapping or suppressing deliberate control',()=>{
 const mid=corridor.sections.find(p=>p.d>7000),yaw=Math.atan2(-mid.dx,-mid.dz),s=start(corridor,'car',{x:mid.x+mid.dz*2.35,z:mid.z-mid.dx*2.35,yaw:yaw+.008});
 let peak=0;for(let i=0;i<60*45;i++){
  const old={x:s.x,z:s.z};
  controls(s,'car',corridor);const road=highwayNearest(s);
  assert(road.normalHighway?.runway,'guide left the physical lane');
  assert(Math.hypot(old.x-s.x,old.z-s.z)<=s.groundSpeed/60+1e-6);
  peak=Math.max(peak,s.groundSpeed);
 }
 const aligned=highwayNearest(s);
 assert(peak>=229.9/3.6&&aligned.distance<.075,JSON.stringify({peak,distance:aligned.distance,headingError:aligned.normalHighway.headingError}));
 const oldYaw=s.yaw;controls(s,'car',corridor,1,.35);assert(s.yaw>oldYaw,'deliberate steering wins');
 console.log(JSON.stringify({neutralGuide:{kmh:peak*3.6,remainingOffset:aligned.distance,headingError:aligned.normalHighway.headingError}}));
});
test('corridor fast lane brakes before both curved approaches while preserving explicit wet-road handling',()=>{
 const ranges=corridor.sections.filter(p=>{
  const yaw=Math.atan2(-p.dx,-p.dz);
  return highwayNearest({x:p.x+p.dz*2,z:p.z-p.dx*2,yaw}).normalHighway?.runway;
 });
 assert(ranges.length>1000);
 for(const dir of [1,-1]){
  const end=dir===1?ranges.at(-1):ranges[0],entry=corridor.sections.find(p=>p.d>end.d-dir*900);
  const s=start(corridor,'car',{x:entry.x+entry.dz*2*dir,z:entry.z-entry.dx*2*dir,yaw:Math.atan2(-entry.dx,-entry.dz)+(dir===1?0:Math.PI)});
  s.groundSpeed=230/3.6;s.normalHighwaySpeed=true;
  let n=0,prev=s.groundSpeed,rules=[];
  while(dir*(highwayNearest(s).d-end.d)<0&&n++<3500){
   controls(s,'car',corridor,1,0,1/60,{onRule:r=>rules.push(r)});
   assert(s.groundSpeed>0&&Math.abs(s.groundSpeed-prev)<.3);prev=s.groundSpeed;
  }
  assert(n<3500&&!rules.includes('speedway-end')&&s.groundSpeed<=groundShape('car').max+.01);
 }
 const p=arcPoint(1000,1),dry=start(apex,'car',{...p,yaw:.03});dry.groundSpeed=19;const wet={...dry};
 for(let i=0;i<8;i++){controls(dry,'car',apex);controls(wet,'car',apex,1,0,1/60,{weather:'rain'});}
 assert(dry.yaw<.03, 'dry neutral guide should correct');assert.equal(wet.yaw,.03,'wet game handling must not steer itself');
});

test('surveyed at-grade crossing reserves a speed envelope break in both directions, without changing highest physical road ownership',()=>{
 const road=planArcadeExpressway(base,connector),z=road.z0-1500;
 const crossing={
  sections:[{left:{x:-55,z:z-4},right:{x:-55,z:z+4}},{left:{x:55,z:z-4},right:{x:55,z:z+4}}],
  sample:(x,pz)=>Math.abs(x)<=55&&Math.abs(pz-z)<=4?{y:road.sample(0,pz).y+.06,kind:'road',material:'asphalt',route:'surveyed-test-crossing'}:null
 };
 const spans=road.setCrossingRoads([crossing]);assert.equal(spans.length,1);
 assert(spans[0].start<1496&&spans[0].end>1504&&spans[0].overlapSamples>0&&spans[0].maxDelta<.07);
 for(const dir of [1,-1])for(const boost of [false,true]){
  const surfaceAt=(x,pz)=>crossing.sample(x,pz)||road.sample(x,pz),startD=dir===1?125:3875;
  const s=safeGroundSpawn({x:road.x-dir*5,z:road.z0-startD,y:surfaceAt(road.x-dir*5,road.z0-startD).y,yaw:dir===1?0:Math.PI,exact:true},'car',{surfaceAt});assert(s);
  let firstPeak=0,afterPeak=0,junctionPeak=0,n=0,previous=0;const rules=[];
  while(dir*(road.z0-s.z-(dir===1?3875:125))<0&&n++<12000){
   advanceGroundRide(s,{forward:1,boost},1/60,{mode:'car',surfaceAt,nearestRoad:road.nearestRoad,freeRoamHighSpeed:true,onRule:r=>rules.push(r)});
   const d=road.z0-s.z;
   if(dir*(d-1500)<-100)firstPeak=Math.max(firstPeak,s.groundSpeed);
   if(dir*(d-1500)>100)afterPeak=Math.max(afterPeak,s.groundSpeed);
   if(d>=spans[0].start&&d<=spans[0].end)junctionPeak=Math.max(junctionPeak,s.groundSpeed);
   assert(surfaceAt(s.x,s.z)&&!s.rideCollision);
   assert(!(previous>5&&s.groundSpeed===0),'at-grade span caused hard stop');previous=s.groundSpeed;
  }
  assert(n<12000&&!rules.includes('speedway-end'),JSON.stringify({dir,boost,n,rules}));
  assert(firstPeak>=(boost?140:83)&&afterPeak>=(boost?140:83),JSON.stringify({dir,boost,firstPeak,afterPeak}));
  assert(junctionPeak>0&&junctionPeak<=groundShape('car').max+.01,JSON.stringify({dir,boost,junctionPeak}));
 }
 console.log(JSON.stringify({surveyedJunction:spans,bothDirectionsAndBoost:'PASS'}));
});
