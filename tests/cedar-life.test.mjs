import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import fs from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {cedarTrafficCircuits,planCedarWalkRoutes,cedarWalkPoint,cedarResidentFloor,advanceCedarWalker} from '../assets/drone/cedar-life-routes.js';
import {createRegionalTraffic,planRegionalTraffic} from '../assets/drone/regional-traffic.js';
import {createFleetVisuals} from '../assets/drone/vehicle-assets.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
installGLTFTestTransport();
const scene=new T.Scene(),terrain=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),highway=createContinentalHighway(scene,{terrain}),capital=createCapitalNetwork(scene,{highway}),cedar=createCedarJunction(scene,{base:capital});
const sample=cedar.sample,road=createRoadSurfaceSampler(scene),near=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),overlap=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ&&a.minY<b.maxY&&a.maxY>b.minY;
await test('actual Cedar directions accepted only after original full visible fleet wheel/body survey, roads match rendered asphalt',()=>{
 const circuits=cedarTrafficCircuits(cedar,capital);assert(circuits.some(r=>r.id.includes('link-through')));
 const routes=planRegionalTraffic({highway,capitalExpansion:capital,cedar,focus:{x:760,z:-1160}}).filter(r=>r.id.startsWith('cedar'));
 assert(routes.filter(r=>r.closed).length>=4);assert(routes.filter(r=>!r.closed).length>=2);
 let samples=0,maxDelta=0;for(const r of routes)for(const q of r.points){const f=sample(q.x,q.z);assert.equal(f?.kind,'road',r.id);const mesh=road.sample(q.x,q.z,f.y);assert(Number.isFinite(mesh));const delta=Math.abs(mesh-f.y);assert(delta<.005,JSON.stringify({r:r.id,q,delta}));maxDelta=Math.max(maxDelta,delta);samples++;}
 console.log({cedarDirections:routes.length,actualLaneMetres:routes.reduce((n,r)=>n+r.length,0),wheelBodyProbes:routes.reduce((n,r)=>n+r.probes,0),centreRoadMeshSamples:samples,maxDelta});
});
await test('real single-pool Cedar AI vehicles move, avoid each other and the walking player, use native original GLB and release on exit',async()=>{
 let source=null,loads=0;const load=()=>source??=(async()=>{loads++;const b=await fs.readFile(new URL('../assets/drone/vehicles/generic-fleet.glb',import.meta.url));return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene})();
 const layer=createRegionalTraffic(scene,{highway,capitalExpansion:capital,cedar,tier:'high',insideCity:(x,z)=>z>-600,visualFactory:()=>createFleetVisuals({load})});
 let time=0,count=0,pairs=0,peak=0,moved=0,actor=null;
 let p={x:760,z:-1160,y:sample(760,-1160).y+3,rideMode:'drone'};
 for(let i=0;i<650;i++){layer.update(p,time+=1/24,{heightAboveGround:3});const actors=layer.snapshot();peak=Math.max(peak,actors.length);assert(actors.length<=8);
  for(let j=0;j<actors.length;j++){const a=actors[j];assert(a.pose.contact);assert.equal(sample(a.pose.x,a.pose.z)?.kind,'road');assert(a.route.startsWith('cedar'));count++;if(a.speed>.1)moved++;for(const b of actors.slice(j+1)){assert(!overlap(a.box,b.box));pairs++;}}
  if(i%20===0)await new Promise(r=>setTimeout(r,0));
  if(moved>100&&count>200&&pairs>100){actor=actors.filter(a=>a.speed>1&&near(a.pose,p)<75).sort((a,b)=>near(a.pose,p)-near(b.pose,p))[0];if(actor)break;}
 }
 assert(moved>100&&count>200&&pairs>100);assert(actor);
 const route=layer.routes.find(r=>r.id===actor.route),ahead=route.closed?(actor.d+6)%route.length:Math.min(route.length-1,actor.d+6),q=route.points.reduce((a,b)=>Math.abs(a.d-ahead)<Math.abs(b.d-ahead)?a:b);
 p={x:q.x,z:q.z,rideMode:'walk'};p.y=sample(p.x,p.z)?.y??actor.pose.y;
 let stopped=false;for(let i=0;i<160;i++){layer.update(p,time+=1/30,{heightAboveGround:0});const live=layer.snapshot().find(a=>a.id===actor.id);if(!live)continue;stopped||=live.speed===0;assert(!overlap(live.box,{minX:p.x-.3,maxX:p.x+.3,minY:p.y,maxY:p.y+1.7,minZ:p.z-.3,maxZ:p.z+.3}));if(i%10===0)await new Promise(r=>setTimeout(r,4));}
 assert(stopped);assert(loads===1);assert(layer.stats.real>0);layer.update(p,time+=.2,{quality:'low',heightAboveGround:0});assert(layer.stats.active<=3);layer.update(p,time+=.2,{heightAboveGround:200});assert.equal(layer.stats.active,0);layer.dispose();
 console.log({actualMovingVehicleSamples:moved,vehiclePoseSamples:count,pairChecks:pairs,peak,stopped,originalFleetLoad:loads});
});
await test('Cedar schedule paths stay on actual sidewalk, move and reverse, stop for physical obstruction',()=>{
 const paths=planCedarWalkRoutes(cedar);assert.equal(paths.length,3);let samples=0;
 for(const path of paths){for(let d=0;d<=path.length;d+=.25){const q=cedarWalkPoint(path,d),floor=cedarResidentFloor(cedar,q.x,q.z);assert(Number.isFinite(floor));assert.equal(cedar.localSample(q.x,q.z).kind,'sidewalk');samples++;}
  const q=cedarWalkPoint(path,2);let actor={...q,cedarPath:path,walkAlong:2,walkDir:1,dwell:0},player={x:0,z:0};for(let i=0;i<500;i++)actor=advanceCedarWalker(actor,.1,player,{cedar});assert(actor.walkAlong>2);let stop=advanceCedarWalker(actor,.1,player,{cedar,nearObstacles:(x,z)=>[{minX:x-.5,maxX:x+.5,minZ:z-.5,maxZ:z+.5,minY:actor.y,maxY:actor.y+2}]});assert.equal(stop.speed,0);assert.equal(stop.walkAlong,actor.walkAlong);
  const end=cedarWalkPoint(path,path.length-.035);actor={...actor,...end,walkAlong:path.length-.035,walkDir:1,dwell:0};actor=advanceCedarWalker(actor,.1,player,{cedar});assert.equal(actor.walkDir,-1);assert(actor.dwell>0);
 }console.log({physicalSidewalkSamples:samples,paths:paths.map(p=>[p.id,p.length])});
});
await test('actual licensed Cedar resident mounts, walks, pauses for conversation, persists response, and releases',async()=>{
 const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {createRegionalResidents}=await server.ssrLoadModule('/assets/drone/regional-residents.js'),{createHumanUpgrader}=await server.ssrLoadModule('/assets/drone/rocketbox-human.js'),{beginResidentConversation,answerResidentConversation}=await server.ssrLoadModule('/assets/drone/phase4-resident-dialogue.js');
  const ground=createContinentalTerrain(scene,{profile:cedar.profile,tier:'low'}),p={x:870,z:-1155.5,y:cedar.localSample(870,-1155.5).y,rideMode:'walk'};
  for(let i=0;i<48;i++){ground.prepare(p,{frameToken:i});ground.update(p,{frameToken:i});}
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),loads=[];
  const layer=createRegionalResidents(scene,{profile:cedar.profile,cedar,tier:'high',hasTileAt:ground.hasTileAt,upgraderFactory:options=>createHumanUpgrader({...options,enabled:true,load:async file=>{loads.push(file);const b=await fs.readFile(new URL('../assets/drone/humans/'+file,import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}})});
  layer.update(p,0,{heightAboveGround:0});for(let i=0;i<100&&layer.stats.loading;i++){await new Promise(r=>setTimeout(r,10));layer.update(p,(i+1)*.03,{heightAboveGround:0});}
  assert(layer.stats.residents>0);assert(loads.includes('Female_Adult_05.glb'));
  const obj=layer.root.children.find(o=>o.name.startsWith('Market guide'));assert(obj&&obj.userData.character.realMesh);const old=obj.position.clone();
  let samples=0;for(let i=0;i<90;i++){layer.update(p,4+i/30,{heightAboveGround:0});const w=obj.getWorldPosition(new T.Vector3());assert(Number.isFinite(cedarResidentFloor(cedar,w.x,w.z)));samples++;}
  assert(obj.position.distanceTo(old)>.02);
  const w=obj.getWorldPosition(new T.Vector3()),visitor={x:w.x+1.4,y:w.y,z:w.z,rideMode:'walk'};layer.update(visitor,8,{heightAboveGround:0});const n=layer.nearest(visitor);assert(n?.roleKey==='cedar-market');
  const progress={},conv=beginResidentConversation(n,progress);assert(conv?.profileKey==='cedar-market');assert(answerResidentConversation(conv,'city',progress).ok);assert.equal(beginResidentConversation(n,progress).visits,2);n.obj.userData.character.speak();layer.update(visitor,8.1,{heightAboveGround:0});assert.equal(n.obj.userData.character.realPose,'talk');
  assert(layer.obstacles(visitor).length);layer.update(visitor,8.2,{heightAboveGround:200});assert.equal(layer.stats.residents,0);layer.dispose();ground.dispose();console.log({loadedLicensedHumanFiles:loads,actualWalkerFootSamples:samples,role:conv.profileKey});
 }finally{await server.close()}
});
cedar.dispose();capital.dispose();highway.dispose();
