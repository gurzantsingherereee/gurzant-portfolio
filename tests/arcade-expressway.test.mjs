import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createArcadeExpressway,ARCADE_EXPRESSWAY_ID} from '../assets/drone/arcade-expressway.js';
import {advanceGroundRide,groundShape,safeGroundSpawn,arcadeTravelLimit,ARCADE_TRAVEL_CAPS} from '../assets/drone/manual-traffic.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';

const scene=new T.Scene(),profile=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile,lite:true});
const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(profile,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground});
const city=createCapitalNetwork(scene,{highway}),base=city?.profile||highway.profile,apex=createArcadeExpressway(scene,{base,connector:highway});assert(apex,'actual dry physical road must be available');
const roadAt=(x,z)=>apex.combinedSample(x,z),nearestRoad=p=>apex.nearestRoad(p)||city?.nearestRoad(p)||highway.nearestRoad(p);
const surfaceAt=(x,z,y)=>{const q=roadAt(x,z);return q&&(!Number.isFinite(y)||Math.abs(y-q.y)<.42)?q:null;};

test('actual surveyed 4km road joins existing physical northern route and has measured dry terrain / rendering clearance',()=>{
 assert.equal(apex.length,4000);assert(apex.maxGrade<=.135001&&apex.runwayMaxGrade<=.095001);assert.equal(apex.stats.width,20);
 const sampler=createRoadSurfaceSampler(scene),stream=createContinentalTerrain(scene,{profile:apex.profile,tier:'low'}),ray=new T.Raycaster();
 let checked=0,clearance=Infinity,maxError=0,oldStep=0,prior=null;
 for(let d=-8;d<=45;d+=.3){const z=apex.z0-d,s=roadAt(apex.x,z);assert(s,'actual old-new road gap');if(prior!==null)oldStep=Math.max(oldStep,Math.abs(s.y-prior));prior=s.y;}
 assert(oldStep<.15,'junction grade discontinuity '+oldStep);
 try{
  for(const d of [1,8,25,60,100,125,180,280,500,800,1050,1350,1600,1850,2100,2400,2700,3040,3320,3600,3875,3997,4005]){
   const z=apex.z0-d;stream.update({x:apex.x,y:apex.profile.heightAt(apex.x,z)+4,z});scene.updateMatrixWorld(true);
   const terrain=[];stream.root.traverse(o=>{if(o.isMesh&&o.name==='Continental terrain (sampled physical floor)')terrain.push(o);});
   for(const off of d<100?[-2,0,2]:[-9,-5,0,5,9]){
    const x=apex.x+off,s=roadAt(x,z),mesh=sampler.sampleLayers(x,z)[0];assert(s&&mesh,'missing road sample '+JSON.stringify({d,off}));
    maxError=Math.max(maxError,Math.abs(s.y-mesh.y));assert(Math.abs(s.y-mesh.y)<.002,'physics not matching actual rendered road');
    ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(terrain,false)[0];assert(hit,'missing streamed bed');
    clearance=Math.min(clearance,s.y-hit.point.y);assert(s.y>hit.point.y+.01,'terrain pierces physical pavement '+JSON.stringify({d,off,y:s.y,terrain:hit.point.y}));assert(!apex.profile.waterAt(x,z,.1));
    assert.equal(stream.nearPlannedObstacles(x,z,1).filter(o=>apex.roadNear((o.minX+o.maxX)/2,(o.minZ+o.maxZ)/2)).length,0);
    checked++;
   }
  }
 }finally{stream.dispose();}
 console.log(JSON.stringify({actualRoad:apex.stats,checked,minRenderedClearance:clearance,maxSurfaceError:maxError,joinStep:oldStep}));
});
test('actual controller drives all five rides, both directions on paved corridor and slows before terminal',()=>{
 const outcomes=[];
 for(const dir of [1,-1])for(const mode of ['car','bike','jeep','dirtbike','cycle']){
  const d=dir===1?125:apex.length-125,x=apex.x+(dir===1?-5:5),z=apex.z0-d,y=surfaceAt(x,z).y;
  const s=safeGroundSpawn({x,z,y,yaw:dir===1?0:Math.PI,exact:true},mode,{surfaceAt});assert(s);
  let max=0,seconds=0,collisions=0,slowAtEnd=null,old={x:s.x,z:s.z},distance=0;
  const goal=dir===1?apex.length-35:35;
  while(seconds<650&&dir*(apex.z0-s.z-goal)<0){
   const approach=dir===-1&&apex.z0-s.z<115;
   const look=approach?apex.nearestRoad({...s,z:s.z+9}):null;
   const angle=look?Math.atan2(-(look.x-s.x),-9)-s.yaw:0;
   const turn=approach?Math.max(-.65,Math.min(.65,Math.atan2(Math.sin(angle),Math.cos(angle))*2.5)):0;
   advanceGroundRide(s,{forward:approach?.35:1,turn,boost:!approach},1/60,{mode,surfaceAt,nearestRoad,now:seconds,weather:'clear'});
   seconds+=1/60;max=Math.max(max,s.groundSpeed);distance+=Math.hypot(s.x-old.x,s.z-old.z);old={x:s.x,z:s.z};
   if(s.rideCollision)collisions++;
   assert(roadAt(s.x,s.z),'departed pavement');if(!approach)assert(Math.abs(s.x-x)<.001,'lateral drift');
   if(dir*(apex.z0-s.z-(dir===1?apex.length-110:110))>=0&&slowAtEnd===null)slowAtEnd=s.groundSpeed;
   assert(!s.groundSpeed||Number.isFinite(s.y));
  }
  assert(seconds<650&&distance>3800,JSON.stringify({mode,dir,seconds,distance,s}));assert.equal(collisions,0);
  assert(Math.abs(max-(ARCADE_TRAVEL_CAPS[mode]??groundShape(mode).max))<.01,mode+' peak '+max);
  assert(slowAtEnd!==null&&slowAtEnd<=groundShape(mode).max+.01,mode+' speed near shared junction '+slowAtEnd);
  outcomes.push({mode,dir,distance:Math.round(distance),kmh:Math.round(max*360)/100,seconds:Math.round(seconds*10)/10,slowAtEndKmh:Math.round(slowAtEnd*360)/100});
 }
 console.log(JSON.stringify({actualTwoWayDrive:outcomes}));
});
test('manual car drives from inherited scenic loop tangent into the widening new road, not from an isolated teleport',()=>{
 const x=apex.x-1.35,z=apex.z0+19,y=roadAt(x,z)?.y;
 const s=safeGroundSpawn({x,z,y,yaw:0,exact:true},'car',{surfaceAt});assert(s,'old actual tangent spawn');
 let steps=0,travelled=0,previous={x:s.x,z:s.z};
 while(apex.z0-s.z<125&&steps<4200){
  const targetZ=s.z-8,road=apex.nearestRoad({...s,z:targetZ}),targetX=road?.x??x;
  const desired=Math.atan2(-(targetX-s.x),8),error=Math.atan2(Math.sin(desired-s.yaw),Math.cos(desired-s.yaw));
  advanceGroundRide(s,{forward:.5,turn:Math.max(-.6,Math.min(.6,error*2.4)),boost:false},1/60,{mode:'car',surfaceAt,nearestRoad,now:steps++/60});
  travelled+=Math.hypot(s.x-previous.x,s.z-previous.z);previous={x:s.x,z:s.z};
  assert(!s.rideCollision);assert(roadAt(s.x,s.z));
 }
 assert(apex.z0-s.z>=125,JSON.stringify(s));assert(travelled>140);console.log(JSON.stringify({actualOldLoopToApexMetres:travelled,seconds:steps/60,end:s.z}));
});
test('dedicated boost is clear-weather and opt-in, refuses wrong lane / turn, cannot tunnel through swept obstacles or leave road at high speed',()=>{
 const d=1000,x=apex.x-5,z=apex.z0-d,road=nearestRoad({x,z,yaw:0});
 assert(arcadeTravelLimit('car',road,'road','asphalt','clear',null,{boost:true,forward:1})>138);
 for(const weather of ['rain','snow','fog'])assert.equal(arcadeTravelLimit('car',road,'road','asphalt',weather,null,{boost:true,forward:1}),0);
 assert.equal(arcadeTravelLimit('car',road,'road','asphalt','clear',null,{boost:false,forward:1}),0);
 assert.equal(arcadeTravelLimit('car',road,'road','asphalt','clear',null,{boost:true,forward:1,turn:.2}),0);
 assert.equal(arcadeTravelLimit('car',nearestRoad({x,z,yaw:Math.PI}),'road','asphalt','clear',null,{boost:true,forward:1}),0);
 assert.equal(arcadeTravelLimit('cycle',road,'road','asphalt','clear',null,{boost:true,forward:1}),0);
 const s=safeGroundSpawn({x,z,y:surfaceAt(x,z).y,yaw:0,exact:true},'car',{surfaceAt});s.groundSpeed=145;
 const obstacleZ=z-15,b={id:'thin test road barrier',minX:x-4,maxX:x+4,minZ:obstacleZ-.05,maxZ:obstacleZ+.05,minY:s.y-4,maxY:s.y+4};let impact;
 advanceGroundRide(s,{forward:1,turn:0,boost:true},.13,{mode:'car',surfaceAt,nearestRoad,staticBoxes:[b],onImpact:e=>impact=e,now:1});
 assert(s.rideCollision&&impact&&impact.impact>138);assert(s.z>obstacleZ+groundShape('car').l/2-.04);assert.equal(s.groundSpeed,0);
 // Attempt to carry the special speed onto a non-road or an edge.
 const edgeX=apex.x-9.4,e={...s,x:edgeX,z,y:roadAt(edgeX,z).y+.1,yaw:Math.PI/2,groundSpeed:145,groundKind:'road',groundMaterial:'asphalt',rideDamage:null};
 // Off-road surface remains physically walkable terrain, never arcade support.
 const ground=(px,pz,h)=>roadAt(px,pz)??{y:apex.profile.heightAt(px,pz),kind:'ground',material:'grass'};
 advanceGroundRide(e,{forward:1,turn:0,boost:true},.13,{mode:'car',surfaceAt:ground,nearestRoad,now:2});
 assert.equal(e.groundSpeed,0);assert(Math.abs(e.x-edgeX)<.3,'high-speed left paved deck');
 console.log(JSON.stringify({physicalThinBarrier:{bodyRearGap:s.z-obstacleZ,impactKmh:impact.impact*3.6,after:s.groundSpeed},highSpeedExitRefused:true}));
});
test('roadside infrastructure leaves entire pavement clear and physical colliders match the rails',()=>{
 const kit=apex.roadside;assert(kit.stats.railLength===2200);assert(kit.stats.draws<=7);assert(kit.stats.posts===442);
 for(let d=140;d<1235;d+=5){const z=apex.z0-d,boxes=kit.nearObstacles(apex.x,z,15);assert(boxes.filter(b=>b.kind==='guardrail').length>=2);for(const b of boxes)assert(b.maxX<apex.x-10||b.minX>apex.x+10);}
 assert.equal(kit.nearObstacles(apex.x,apex.z0+10,20).length,0);
 const z=apex.z0-500,x=apex.x+7.1,y=roadAt(x,z).y;
 const p=safeGroundSpawn({x,z,y,yaw:-Math.PI/2,exact:true},'car',{surfaceAt});assert(p);
 const ground=(x,z)=>roadAt(x,z)??{y:apex.profile.heightAt(x,z),kind:'ground',material:'grass'};
 p.groundSpeed=12;advanceGroundRide(p,{forward:1,turn:0},.13,{mode:'car',surfaceAt:ground,nearestRoad,staticBoxes:kit.nearObstacles(x,z,20),now:1});assert(p.rideCollision,'guardrail has physical impact');
});
