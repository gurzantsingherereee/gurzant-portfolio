// CPU proof of the real shared AIR scene, not a WebGL hardware benchmark.
// The extension profile is synthetic here to isolate the scene update boundary
// and verify that the original Goldie model uses the injected ground sampler.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
function canvas(){const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}
globalThis.document={createElement(tag){return tag==='canvas'?canvas():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const [{buildScene},{projects},{LAUNCH}]=await Promise.all(['scene','projects','flight'].map(n=>server.ssrLoadModule('/assets/drone/'+n+'.js')));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})]));
 const model=buildScene(null,textures,new T.Texture(),true,{deferHDR:true,laneCache});
 const original=model.terrainProfile,city={x:LAUNCH.x,y:4.4,z:LAUNCH.z,walking:false,rideMode:'drone'};
 model.camera.position.set(city.x,5,city.z+6);model.camera.lookAt(city.x,3,city.z);
 let t=0;model.update(city,t+=.2,model.camera);
 assert.deepEqual(model.continentalUpdateStats,{remote:false,cityUpdates:1,remoteUpdates:0});
 let samples=0,obstacleQueries=0;
 const remoteProfile={heightAt(x,z){samples++;return 42;},waterAt(){return null;},roadAt(){return null;},
   surfaceAt(){return{y:42,kind:'ground'};}};
 const nearObstacles=(x,z,r)=>{obstacleQueries++;return x>9998.4?[{minX:9998.5,maxX:10000.5,minY:41.5,maxY:46,minZ:-10002,maxZ:-9999}]:[];};
 model.setContinentalProfile(remoteProfile,{nearObstacles});assert.equal(model.terrainProfile,original,'authored terrain reference unchanged');
 const remote={x:9997.8,y:42.025,z:-10000,walking:true,rideMode:'walk',yaw:0};
 model.camera.position.set(remote.x,remote.y+2,remote.z+4);model.camera.lookAt(remote.x,remote.y+1,remote.z);
 const pet=model.cityLife.goldie;await pet.userData.character.load();
 for(let i=0;i<8;i++)model.update(remote,t+=.2,model.camera);
 assert.deepEqual(model.continentalUpdateStats,{remote:true,cityUpdates:1,remoteUpdates:8});
 assert.equal(model.cityLife.pedestrianStats().visible,0,'no city NPCs wake outside city');
 assert(pet.visible,'the same loaded Goldie remained with the remote player');assert(Math.abs(pet.position.y-42)<.06);
 assert(pet.position.x<remote.x,'near trunk obstacle forced safe companion side');assert(obstacleQueries>0&&samples>=8);
 assert(model.cityLife.goldieContext(remote),'Goldie remains interactable in the streamed region');
 assert(model.cityLife.commandGoldie(remote,'hop'),'actual dog interaction uses remote dry floor');
 const sun=model.scene.children.find(o=>o.isDirectionalLight);
 model.setGraphics('high');model.update(remote,t+=.2,model.camera);
 assert(Math.abs(sun.target.position.y-42)<1e-7,'regional shadow follows sampled elevation');
 const cityCount=model.continentalUpdateStats.cityUpdates;
 model.setGraphics('low');model.camera.position.set(city.x,5,city.z+6);model.camera.lookAt(city.x,3,city.z);
 model.update(city,t+=.2,model.camera);
 assert.equal(model.continentalUpdateStats.remote,false);assert.equal(model.continentalUpdateStats.cityUpdates,cityCount+1);
 assert.equal(model.terrainProfile,original);
 console.log(JSON.stringify({status:'pass',stats:model.continentalUpdateStats,remoteHeightSamples:samples,remoteObstacleQueries:obstacleQueries,realGoldie:pet.userData.character.status,capitalTerrainIdentityPreserved:true}));
 model.dispose();
}finally{await server.close()}
