// CPU proof against actual complete city/metro scene and real scheduled trains.
// This is a world-geometry/near-plane test, not a physical phone FPS claim.
import assert from 'node:assert/strict';
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
import * as T from 'three';import {createColliderQuery} from '../assets/drone/spatial-colliders.js';import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const gradient=()=>({addColorStop(){}});
globalThis.document={createElement(tag){if(tag==='canvas')return{width:512,height:512,getContext(){return new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(){return{width:120}}},{get:(o,k)=>k in o?o[k]:()=>{}})}};if(tag==='video')return {play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v;},get src(){return this._src;}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz')));
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'}),load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
let world;
try{
 const [{buildScene},{projects},{LAUNCH,DISTRICTS,CONTACT},{METRO_TRACKS,METRO_STATIONS,metroSample,metroTrain},{scenicMetroPose,SCENIC_VIEWS,scenicExteriorPose}]=await Promise.all(['scene','projects','flight','metro-network','scenic-transit'].map(load));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 world=buildScene(null,textures,logo,true,{deferHDR:true,laneCache});let t=0;
 for(const s of [LAUNCH,...DISTRICTS,CONTACT]){const p={x:s.x,y:7.52,z:s.z};world.camera.position.set(p.x,p.y,p.z);world.camera.lookAt(p.x,p.y,p.z-30);for(let i=0;i<5;i++)world.update(p,t+=.15,world.camera)}
 await Promise.all([world.infill.ready,world.streetDetails.ready,world.avenueRoad.ready,world.roadMaterial.ready]);world.scene.updateMatrixWorld(true);
 const solids=[...world.colliders,...world.cameraSolids,...(world.cityDetails?.cameraSolids||[])],buckets=new Map(),cell=6;
 for(const b of solids){if(b.maxY<7.25||b.minY>7.82)continue;
  for(let i=Math.floor(b.minX/cell);i<=Math.floor(b.maxX/cell);i++)for(let j=Math.floor(b.minZ/cell);j<=Math.floor(b.maxZ/cell);j++){
   const key=i+','+j;if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(b);
  }
 }
 let samples=0,probes=0;const found=[];
 for(const track of METRO_TRACKS){
  const positions=Array.from({length:Math.ceil(track.path.length/.7)},(_,i)=>i*.7);
  for(const s of track.stops)positions.push(s.along,s.along-.35,s.along+.35);
  for(const along of positions)for(const view of SCENIC_VIEWS){
   const p=scenicMetroPose({track,train:{along,open:false},view}),eye=new T.Vector3(...p.position),f=new T.Vector3(...p.target).sub(eye).normalize(),r=new T.Vector3().crossVectors(f,new T.Vector3(0,1,0)).normalize(),u=new T.Vector3().crossVectors(r,f).normalize();
   // Check exact eye plus portrait and wide near plane corners (the game
   // uses .075m near plane). Colliders are conservative authored solids.
   const points=[eye];for(const aspect of [390/844,16/9])for(const a of [-1,0,1])for(const b of [-1,0,1])points.push(eye.clone().addScaledVector(f,.075).addScaledVector(r,a*.075*Math.tan(Math.PI/6)*aspect).addScaledVector(u,b*.075*Math.tan(Math.PI/6)));
   for(const q of points){
    const near=buckets.get(Math.floor(q.x/cell)+','+Math.floor(q.z/cell))||[];
    for(const b of near){probes++;if(q.x>b.minX&&q.x<b.maxX&&q.y>b.minY&&q.y<b.maxY&&q.z>b.minZ&&q.z<b.maxZ&&found.length<20)found.push({track:track.id,along,view,point:q.toArray(),b});}
   }samples++;
  }
 }
 // The new outside view uses the same actual complete city collision
 // volumes and terrain/water height, sampled along both whole loops.
 const broad=createColliderQuery();broad.sync(solids);let exteriorSamples=0,exteriorProbes=0,maxLift=0;
 const floorAt=(x,z)=>Math.max(world.terrainProfile.heightAt(x,z),world.terrainProfile.waterAt(x,z)?.level??-Infinity);
 for(const track of METRO_TRACKS){
  for(let along=0;along<track.path.length;along+=.65){
   const train={...metroSample(track.path,along),along,open:false},front=scenicMetroPose({track,train}),p=scenicExteriorPose({train,front,floorAt,boxesNear:([x,y,z])=>broad.near(x,z,1)});
   assert(p.position[1]>=floorAt(p.position[0],p.position[2])+.499);
   maxLift=Math.max(maxLift,p.position[1]-train.y-6.8);
   const eye=new T.Vector3(...p.position),f=new T.Vector3(...p.target).sub(eye).normalize(),r=new T.Vector3().crossVectors(f,new T.Vector3(0,1,0)).normalize(),u=new T.Vector3().crossVectors(r,f).normalize(),points=[eye];
   for(const aspect of [390/844,21/9])for(const a of [-1,0,1])for(const b of [-1,0,1])points.push(eye.clone().addScaledVector(f,.075).addScaledVector(r,a*.075*Math.tan(Math.PI/5)*aspect).addScaledVector(u,b*.075*Math.tan(Math.PI/5)));
   for(const q of points){for(const b of broad.near(q.x,q.z,.1)){exteriorProbes++;assert(!(q.x>b.minX&&q.x<b.maxX&&q.y>b.minY&&q.y<b.maxY&&q.z>b.minZ&&q.z<b.maxZ),'outside view near-plane clips actual scene solid');}}
   exteriorSamples++;
  }
 }
 assert(exteriorSamples>500);console.log(JSON.stringify({exteriorSamples,exteriorProbes,maxLift,physicalDeviceFPS:'not measured'}));
 // Actual scene live render/update at every station and sampled running
 // pose, not a teleported location. Check the camera and train are both
 // attached to the real scene and their positions fit physical route.
 let visits=0;
 for(const track of METRO_TRACKS){const period=metroTrain(track,0).period;
  for(let time=0;time<period;time+=3.1){
   const train=world.cityLife.trains.find(v=>v.track.id===track.id);
   const actual=metroTrain(track,time,train.offset),p=scenicMetroPose({track,train:actual});
   world.camera.position.fromArray(p.position);world.camera.lookAt(...p.target);
   world.update({x:p.position[0],y:p.position[1],z:p.position[2]},time,world.camera);
   const leading=train.cars.find(v=>v.k===1),expected=metroSample(track.path,actual.along+4.05*track.direction);
   assert(leading.car.position.distanceTo(new T.Vector3(expected.x,expected.y,expected.z))<1e-7);
   assert(world.camera.position.distanceTo(leading.car.position)<2.9);
   assert(train.train.visible&&world.camera.position.toArray().every(Number.isFinite));visits++;
  }
 }
 console.log(JSON.stringify({actualScene:true,solidCount:solids.length,samples,probes,visits,found,physicalDeviceFPS:'not measured'}));
 assert.equal(found.length,0,'Cam near-plane intersects authored solid; inspect before claiming safe: '+JSON.stringify(found));
}finally{world?.dispose();await server.close()}
