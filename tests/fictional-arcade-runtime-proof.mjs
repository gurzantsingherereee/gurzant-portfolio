// Assembled Three.js city proof, not browser UI or GPU benchmarking.
import assert from 'node:assert/strict';
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
import * as T from 'three';import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const context=()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return{addColorStop(){}}}});
globalThis.document={createElement(tag){if(tag==='canvas')return{width:640,height:144,getContext:context};if(tag==='video')return{muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});let m,arcade;
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js'),{projects}=await server.ssrLoadModule('/assets/drone/projects.js'),{DISTRICTS}=await server.ssrLoadModule('/assets/drone/flight.js');
 const {resolvePedestrianFloor,safeWalkSpawn,pedestrianClear,walkSurface}=await server.ssrLoadModule('/assets/drone/pedestrian.js');
 const {createArcadeRuntime}=await server.ssrLoadModule('/assets/drone/fictional-arcade-runtime.js');
 const {vehicleOverlap}=await server.ssrLoadModule('/assets/drone/planning/organic-lane-network.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache});
 for(let i=0;i<3;i++)m.update({x:0,y:10,z:5,walking:false,rideMode:'drone'},i*.2,m.camera);
 await Promise.all([m.infill.ready,m.avenue.ready,m.roadMaterial.ready,m.streetDetails.ready]);
 function floor(x,z,opts){return resolvePedestrianFloor(x,z,opts,{terrain:m.terrainProfile,roadSurface:m.cityLife.roadSurface,authoredSurface:m.walkSurface,fallback:walkSurface})}
 function boxes(p){return [...m.colliders.filter(b=>b.minX<=p.x+5&&b.maxX>=p.x-5&&b.minZ<=p.z+5&&b.maxZ>=p.z-5),...m.cityLife.pedestrianObstacles(p)]}
 function canRespawn(p){const f=floor(p.x,p.z,{priorY:p.y});return !!f&&Math.abs(f.y+.025-p.y)<.15&&pedestrianClear(p,boxes(p));}
 let checkpointPermitted=true,actorMovePermitted=true;arcade=createArcadeRuntime(m,{canRespawn:p=>checkpointPermitted&&canRespawn(p),canOccupy:()=>actorMovePermitted});assert(arcade);assert.equal(arcade.snapshot().phase,'inactive');assert.equal(m.scene.getObjectByName('AIR purely fictional arcade patrols'),undefined);
 const starts=[],tested=[];let lastPlayer;let totalDistance=0,maxDelta=0;
 for(const district of DISTRICTS.filter(d=>['studio','drinks'].includes(d.id))){
  // Real music facility districts; use actual local floor verified near the
  // landing pads just as exiting a selected interior into walking would.
  const initial={x:district.x,y:4.4,z:district.z,rideMode:'drone',walking:false,yaw:0};
  const spawn=safeWalkSpawn(initial,boxes(initial),floor,4);assert(spawn,'actual local spawn available '+district.id);const player={...initial,...spawn,rideMode:'walk',walking:true};
  m.camera.position.set(player.x,player.y+2,player.z+4);
  m.update(player,2+tested.length,m.camera);
  lastPlayer=player;assert(canRespawn(player),'actual local pedestrian spawn '+district.id);
  assert.equal(arcade.start({fictionalConsent:false,shop:'music',player,safeCheckpoint:player,difficulty:3}).ok,false);
  assert.equal(arcade.start({fictionalConsent:true,shop:'retail-demo',player,safeCheckpoint:player,difficulty:3}).ok,false);
  for(const level of [1,2,3]){
    const attempt=arcade.start({fictionalConsent:true,shop:'music',player,safeCheckpoint:player,difficulty:level});
    assert(attempt.ok,JSON.stringify({district:district.id,level,attempt}));
    const g=m.scene.getObjectByName('AIR purely fictional arcade patrols');assert.equal(g.children.length,3);assert.equal(g.children.filter(c=>c.visible).length,level);
    const previous=arcade.snapshot();assert.equal(arcade.update(.25,{player,paused:true}).remainingSeconds,previous.remainingSeconds);
    for(let n=0;n<32;n++){
     const old=arcade.snapshot(),s=arcade.update(.13,{player});assert.equal(s.phase,'active');
     assert.equal(arcade.traffic().length,level);assert.equal(arcade.externalTraffic().length,level);
     for(const v of s.patrols){const before=old.patrols.find(p=>p.id===v.id),d=Math.hypot(v.pose.x-before.pose.x,v.pose.z-before.pose.z);totalDistance+=d;maxDelta=Math.max(maxDelta,d);assert(d<1.45);assert(m.organicLaneNetwork.paved(v.pose));
      assert(!vehicleOverlap(v.pose,{...player,visible:true},v.shape,{w:.8,l:.8,h:1.8}));
      for(const q of s.patrols.filter(q=>q.id!==v.id))assert(!vehicleOverlap(v.pose,q.pose,v.shape,q.shape));
     }
    }
    starts.push({district:district.name,level,remaining:arcade.snapshot().remainingSeconds,visuals:g.children.filter(c=>c.visible).length});
    arcade.reset();assert.equal(arcade.traffic().length,0);assert.equal(g.children.filter(c=>c.visible).length,0);
  }tested.push(district.id);
 }

 // Controlled same-floor proximity test: pause actor motion after a real
 // road spawn, position the CPU test-only walker at a verified clear spot,
 // and check the actual adapter's line-of-sight and safe checkpoint return.
 const {segmentHit}=await server.ssrLoadModule('/assets/drone/collision.js');
 const attempt=arcade.start({fictionalConsent:true,shop:'music',player:lastPlayer,safeCheckpoint:lastPlayer,difficulty:1});
 assert(attempt.ok);actorMovePermitted=false;const patrol=arcade.snapshot().patrols[0].pose;let visitor=null;
 for(let i=0;i<24;i++){const angle=i*2*Math.PI/24,x=patrol.x+4.15*Math.cos(angle),z=patrol.z+4.15*Math.sin(angle),f=floor(x,z,{priorY:patrol.y+.025});if(!f)continue;const p={x,z,y:f.y+.025,yaw:0,rideMode:'walk',walking:true};
  const a={x:patrol.x,y:patrol.y+1.1,z:patrol.z},b={x,y:p.y+.9,z};if(canRespawn(p)&&!m.colliders.some(q=>segmentHit(a,b,q,.08)!==null)){visitor=p;break;}
 }
 assert(visitor,'same-grade visible real test spot near virtual patrol');
 for(let i=0;i<20&&arcade.snapshot().phase==='active';i++)arcade.update(.13,{player:visitor});
 assert.equal(arcade.snapshot().outcome,'tagged');assert.equal(arcade.safeRespawn().x,lastPlayer.x);assert.equal(arcade.safeRespawn().z,lastPlayer.z);
 checkpointPermitted=false;assert.equal(arcade.safeRespawn(),null,'no automatic unsafe return');checkpointPermitted=true;
 assert(totalDistance>25,'actual meshes patrols moved on measured roads');
 arcade.dispose();assert.equal(m.scene.getObjectByName('AIR purely fictional arcade patrols'),undefined);arcade=null;
 console.log(JSON.stringify({actualScene:true,roadTriangles:m.cityLife.roadSurface.count,starts,totalDistance,maxDelta,defaultOff:true,resetAndDispose:true,taggedAndCheckpointRevalidation:true,physicalGpuTest:false}));
 m.dispose();m=null;textures.forEach(t=>t.dispose());logo.dispose();
}finally{arcade?.dispose();m?.dispose();await server.close()}
