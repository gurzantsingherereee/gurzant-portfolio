// Actual CPU scene, regional line and connected walk surfaces.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {createRegionalShuttle,regionalTrainState} from '../assets/drone/regional-shuttle.js';
import {advanceWalk,safeWalkSpawn} from '../assets/drone/pedestrian.js';
import {createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
installGLTFTestTransport();
function mockCanvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return mockCanvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=await fs.mkdtemp(path.join(os.tmpdir(),'regional-metro-engineering-'));
const server=await createServer({root:process.cwd(),configFile:false,cacheDir:cache,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
let model=null,highway=null,network=null;
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js'),{projects}=await server.ssrLoadModule('/assets/drone/projects.js'),{planCapitalArchitecture}=await server.ssrLoadModule('/assets/drone/capital-architecture.js'),{planCapitalRoadsidePolish}=await server.ssrLoadModule('/assets/drone/capital-roadside-polish.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 model=buildScene(null,textures,logo,true,{deferHDR:true});assert(model.cityLife.trains.length===2);
 const terrain=createContinentalProfile(model.terrainProfile,{capitalGround:model.organicTerrain.ground,capitalGrid:model.organicTerrain.stats.grid});
 highway=createContinentalHighway(model.scene,{terrain,groundMesh:model.organicTerrain.ground});network=createCapitalNetwork(model.scene,{highway});assert(network.plans.length===2);
 const arch=planCapitalArchitecture(network.plots,network.profile),roadside=planCapitalRoadsidePolish(network,arch);
 // Exact original source train deck geometry kept unchanged; old metro
 // supports/station colliders are excluded from solid requirement because
 // the turnout conflict is surveyed separately on the actual two rails.
 const own=new Set([...model.cityLife.railPillars,...model.cityLife.metroDetail.stationColliders]);
 const solids=[...model.colliders.filter(b=>!own.has(b)),...arch.colliders,...roadside.solids],roads=createRoadSurfaceSampler(model.scene);
 const shuttle=createRegionalShuttle(model.scene,{profile:network.profile,roadSample:network.sample,solidBounds:solids});
 assert(shuttle,'all actual solid and road checks allow two stations and their approaches');
 console.log('shuttle',JSON.stringify({stats:shuttle.stats,railY:shuttle.plan.railY,approaches:shuttle.plan.approaches.map(a=>({start:a.start,end:a.end}))}));
 const st=shuttle.stations,stream=createContinentalTerrain(model.scene,{profile:network.profile,tier:'low'}),ray=new T.Raycaster(),grounds=[],physical=[];
 function load(p){stream.update(p);model.scene.updateMatrixWorld(true);grounds.length=0;stream.root.traverse(q=>{if(q.isMesh&&q.name==='Continental terrain (sampled physical floor)')grounds.push(q)})}
 shuttle.root.traverse(o=>{if(o.isMesh&&(o.name==='Walkable station island platform'||o.name==='Connected raised station footpath'))physical.push(o)});
 function height(x,z,objects){ray.set(new T.Vector3(x,150,z),new T.Vector3(0,-1,0));return ray.intersectObjects(objects,false)[0]?.point.y;}
 let meshProbes=0,minClearance=Infinity,maxDelta=0;
 for(const approach of shuttle.plan.approaches){
  for(let i=0;i<approach.sections.length;i+=2){const p=approach.points[i];load(p);
   for(const frac of [.15,.5,.85]){const a=approach.sections[i].a,b=approach.sections[i].b,x=a.x+(b.x-a.x)*frac,z=a.z+(b.z-a.z)*frac;
    const expected=shuttle.walkSurface(x,z),actual=height(x,z,physical),ground=height(x,z,grounds);
    assert(expected&&Number.isFinite(actual)&&Number.isFinite(ground),'present ramp geometry');
    assert(Math.abs(actual-expected.y)<.003,'real walking sampler mismatch '+JSON.stringify({i,frac,x,z,expected,actual,ground}));
    // Original asphalt tie may genuinely be near the same terrain floor;
    // beyond tie no ground may protrude through the new walking surface.
    if(i>3){minClearance=Math.min(minClearance,actual-ground);assert(actual-ground>=-.035,'terrain penetrates actual walkway '+JSON.stringify({x,z,actual,ground,i}));}
    maxDelta=Math.max(maxDelta,Math.abs(actual-expected.y));meshProbes++;
   }
  }
 }
 // Actual rail tops and train body envelopes: test each of four continuous
 // running rails and the opposite train at a full timetable cycle.
 const railMeshes=[];shuttle.root.traverse(o=>{if(o.isMesh&&o.name==='Continuous running rail')railMeshes.push(o)});
 let railProbes=0,railYError=0,minRailGround=Infinity,minTrainSeparation=Infinity,minPlatformGap=Infinity;
 for(let x=108.5;x<332;x+=5.5){load({x,y:shuttle.plan.railY,z:-1260});for(const lane of [-3,3])for(const off of [-.72,.72]){
  const z=-1260+lane+off,actual=height(x,z,railMeshes),ground=height(x,z,grounds);assert(Number.isFinite(actual)&&Number.isFinite(ground));
  const error=Math.abs(actual-(shuttle.plan.railY+.235));assert(error<.001);
  minRailGround=Math.min(minRailGround,actual-ground);railYError=Math.max(railYError,error);railProbes++;
 }}
 assert(minRailGround>.6);
 for(let t=0;t<58;t+=.5){shuttle.update(t,{x:220,z:-1260});shuttle.root.updateMatrixWorld(true);
  const trainObjects=shuttle.root.children.filter(o=>o.name.startsWith('Actual regional passenger carriage')),bounds=trainObjects.map(o=>new T.Box3().setFromObject(o)),p=shuttle.plan.stations[0];assert.equal(bounds.length,2);
  const separated=bounds[1].min.z-bounds[0].max.z;minTrainSeparation=Math.min(minTrainSeparation,separated);assert(separated>3.4);
  const platGap=Math.min(p.minZ-bounds[0].max.z,bounds[1].min.z-p.maxZ);minPlatformGap=Math.min(minPlatformGap,platGap);assert(platGap>.025);
  for(let i=0;i<2;i++){const v=regionalTrainState(t,i,shuttle.plan.railY);assert(Math.abs(trainObjects[i].position.x-v.x)<1e-7);assert(bounds[i].min.x>=108.3&&bounds[i].max.x<=331.7);assert(bounds[i].min.y>=shuttle.plan.railY-.001);}
 }
 // Real door aperture ray: opening physically exposes the cabin, while
 // non-platform-facing side remains closed and both sides close in transit.
 function doorRay(t,lane,side){shuttle.update(t,{x:220,z:-1260});shuttle.root.updateMatrixWorld(true);const train=shuttle.root.children.filter(o=>o.name.startsWith('Actual regional passenger carriage'))[lane],v=regionalTrainState(t,lane,shuttle.plan.railY);
  ray.set(new T.Vector3(v.x-1.82,v.y+1.41,v.z+side*2.5),new T.Vector3(0,0,-side));const hits=ray.intersectObject(train,true);assert(hits.length);return {distance:hits[0].distance,door:v.door};}
 let doorRays=0;for(let lane=0;lane<2;lane++){const side=lane? -1:1,closed=doorRay(0,lane,side),open=doorRay(2,lane,side),outsideClosed=doorRay(2,lane,-side),travelClosed=doorRay(12,lane,side);
  assert(closed.distance<1.5&&open.distance>3.0&&outsideClosed.distance<1.5&&travelClosed.distance<1.5,'visible physical door gap '+JSON.stringify({lane,closed,open,outsideClosed,travelClosed}));assert.equal(open.door,1);assert.equal(travelClosed.door,0);doorRays+=4;}
 // Real controller on the same walk-surface sampler, from surveyed street
 // ties to platform departure and back, no teleport or collision.
 function floor(x,z,opts={}){const s=shuttle.walkSurface(x,z,opts);if(s)return s;const q=network.sample(x,z)||{y:network.profile.heightAt(x,z),kind:'ground'};return !Number.isFinite(opts.priorY)||Math.abs(q.y-opts.priorY+.025)<.5?q:null;}
 function walk(start,waypoints){let s={...start,y:start.y+.025,walking:true,rideMode:'walk',yaw:0,vx:0,vz:0};let i=0,hits=0,distance=0;for(let frame=0;frame<24000&&i<waypoints.length;frame++){const q=waypoints[i],d=Math.hypot(q.x-s.x,q.z-s.z);if(d<.25){i++;continue;}const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),old={x:s.x,z:s.z};
  advanceWalk(s,{forward:Math.abs(angle)<.28?.6:0,turn:Math.max(-1,Math.min(1,angle*3))},1/60,[...shuttle.nearObstacles(s.x,s.z,3),...solids.filter(b=>s.x>b.minX-2&&s.x<b.maxX+2&&s.z>b.minZ-2&&s.z<b.maxZ+2)],floor);distance+=Math.hypot(s.x-old.x,s.z-old.z);if(s.walkCollision)hits++;
 }assert.equal(i,waypoints.length,'real pedestrian route did not reach '+JSON.stringify({i,count:waypoints.length,s,next:waypoints[i],hits}));return{state:s,distance,hits,waypoints:i}}
 const walks=[];for(let i=0;i<2;i++){const a=shuttle.plan.approaches[i],s=st[i],way=a.points.filter((_,j)=>j%3===0).slice(1);way.push(a.end,{x:s.x-3,z:s.z},{x:s.x,z:s.z});
  const out=walk(a.start,way);assert(shuttle.stationNear(out.state),'walk onto actual island can board');const back=walk({...s.arrival,y:s.y},[...way].reverse().slice(1).concat(a.start));walks.push({out,back});}
 for(const a of st)for(const b of st)if(a!==b)for(let t=0;t<120;t+=.7){
  const p=shuttle.planJourney(shuttle.stationNear(a.arrival),b.id,t);assert(p&&p.boardAt>=t&&p.boardAt<=t+58&&p.arriveAt>p.boardAt);
  assert.equal(shuttle.journeyPose(p,p.boardAt).stage,'aboard');assert.equal(shuttle.journeyPose(p,p.boardAt).train.door,1);let prev=regionalTrainState(p.boardAt,p.lane,p.railY);
  for(let time=p.boardAt;time<p.arriveAt;time+=.125){const pose=shuttle.journeyPose(p,time);assert(pose.train.x>=120-1e-8&&pose.train.x<=320+1e-8);assert(Math.abs(pose.train.z-(-1260))===3);assert(Math.abs(pose.train.x-prev.x)<2.1);prev=pose.train;}
  const arrival=shuttle.journeyPose(p,p.arriveAt);assert.equal(arrival.stage,'arrived');assert.equal(arrival.train.door,1);assert.equal(arrival.arrival,b.arrival);assert(shuttle.stationNear(arrival.arrival));
 }
 assert(!shuttle.stationNear({x:220,z:-1260,y:shuttle.plan.railY+.91,rideMode:'walk',walking:true}));assert(!shuttle.stationNear({...st[0].arrival,rideMode:'drone'}));
 console.log(JSON.stringify({validation:'physical rail and station shuttle',meshProbes,minClearance,maxDelta,railProbes,railYError,minRailGround,minTrainSeparation,minPlatformGap,doorRays,walks,journeyPairs:2,journeyClockCases:344,deviceFPS:'not tested'}));
 stream.dispose();shuttle.dispose();
 textures.forEach(t=>t.dispose());logo.dispose();
}finally{network?.dispose();highway?.dispose();model?.dispose();await server.close();await fs.rm(cache,{recursive:true,force:true});}
