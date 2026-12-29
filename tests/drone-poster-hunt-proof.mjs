/* CPU integration using the actual Three.js scene, streamed campaign faces and
   surveyed street viewing points. This does not measure a phone GPU or native FPS. */
import assert from 'node:assert/strict';import {createRequire} from 'node:module';import fs from 'node:fs';import path from 'node:path';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();function canvas(){const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(s){return{width:String(s).length*12}}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
// Real city, original project identifiers, real rendered meshes and camera, no GPU.
const [{buildScene},{districtProjects,projects},{DISTRICTS,LAUNCH,CONTACT},{framedPoster},{makePosters,readProgress,photograph}]=await Promise.all(['scene','projects','flight','poster-hunt','games'].map(load));
const targets=makePosters(districtProjects),progress=readProgress({getItem:()=>null});
const {objectivePosterViewpoints,getGameObjective,gameScore,GAME_POINTS}=await load('game-objective');
let textures,logo,sourceStream=null;
// Optional native CPU run decodes the actual project originals rather than
// just constructing a texture-sized test double. Optional dev dependency:
// @napi-rs/canvas (only for the --decoded proof; not shipped by the game).
if(process.argv.includes('--decoded')){
 const {createCanvas,Image:CpuImage}=createRequire(import.meta.url)('@napi-rs/canvas');
 const oldCreate=document.createElement,oldImage=globalThis.Image;
 try{
  document.createElement=tag=>tag==='canvas'?createCanvas(1,1):oldCreate(tag);
  globalThis.Image=class extends CpuImage{set src(url){if(!url)return;if(typeof url!=='string'||!url.startsWith('/assets/')||url.includes('..'))throw Error('Unexpected nonlocal original');super.src=fs.readFileSync(path.resolve(process.cwd(),'.'+decodeURIComponent(url)))}};
  const {createArtworkStream}=await load('artwork-stream');sourceStream=createArtworkStream({limit:3,size:384});
  sourceStream.prioritize(projects.filter(p=>p.image).map(p=>p.id));sourceStream.start();
  const end=Date.now()+10000;while(sourceStream.status().some(p=>p.state!=='ready')&&Date.now()<end)await new Promise(r=>setTimeout(r,10));
  assert(sourceStream.status().every(p=>p.state==='ready'),'actual original WebP decode failed');
  textures=sourceStream.textures;logo=sourceStream.logo;for(const [id,t] of textures){assert.equal(t.userData.campaignReady,true,id);const image=t.image,pixels=image.getContext('2d').getImageData(0,0,image.width,image.height).data,colors=new Set();for(let i=0;i<pixels.length;i+=4*541)colors.add(pixels[i]+','+pixels[i+1]+','+pixels[i+2]);assert(colors.size>8,'original decodes with varied pixels: '+id)}
  console.log('Native CPU decode: 15 checked-in original pictures via the production artwork stream; every texture ready and non-uniform.');
 }finally{document.createElement=oldCreate;if(oldImage===undefined)delete globalThis.Image;else globalThis.Image=oldImage}
}else{textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:384})]));logo=new T.Texture({width:193,height:184})}
try{const m=buildScene(null,textures,logo,true,{deferHDR:true});try{
 let time=0;for(const zone of [LAUNCH,...DISTRICTS,CONTACT]){m.camera.position.set(zone.x,12,zone.z+4);for(let i=0;i<4;i++)m.update({x:zone.x,y:10,z:zone.z},time+=.2,m.camera)}
 await Promise.all([m.infill.ready,m.avenue.ready,m.streetDetails.ready,m.greenery.city.ready]);
 const cam=new T.PerspectiveCamera(53,16/9,.075,1500),center=new T.Vector3(),eye=new T.Vector3(),aim=new T.Vector3();
 const {prepareWalkObstacles}=await load('pedestrian');const city={boxes:prepareWalkObstacles(m.colliders),ground:m.terrainProfile.heightAt};
 const viewpoints=objectivePosterViewpoints(m.cityDetails.campaignMounts,targets);assert.equal(new Set(viewpoints.map(p=>p.id)).size,10,'every actual target has a surveyed street viewpoint');
 const shot=()=>framedPoster(m.scene,cam,targets,progress,{city});let oldMiss=0,maxCost=0;
 for(const p of targets){
  const c=m.cityDetails.campaignMounts.find(c=>c.id===p.id);assert(c,p.id+' physical mount');
  for(let i=0;i<4;i++){m.camera.position.set(c.eye.x,c.eye.y,c.eye.z);m.update({x:c.eye.x,y:3,z:c.eye.z},time+=.2,m.camera)}
  m.scene.updateMatrixWorld(true);c.face.getWorldPosition(center);eye.set(c.eye.x,c.eye.y,c.eye.z);cam.position.copy(eye);cam.lookAt(center);cam.updateMatrixWorld();
  const d=DISTRICTS.find(d=>d.id===p.zone),items=districtProjects[p.zone],idx=items.findIndex(x=>x.id===p.id);
  if(Math.hypot(eye.x-d.x-(idx-(items.length-1)/2)*13,eye.z-d.z+21)>=22)oldMiss++;
  const goal=getGameObjective({state:c.eye,posters:targets,posterLocations:viewpoints,progress,hunt:true});assert.equal(goal.id,p.id,'nearby real photo viewpoint guides to the actual work');assert.equal(goal.distance,0);assert.equal(goal.areaOnly,false);
  const start=performance.now(),captured=shot();maxCost=Math.max(maxCost,performance.now()-start);
  assert.equal(captured,p.id,'real street-eye billboard '+p.id);
  cam.lookAt(aim.copy(eye).sub(center).add(eye));assert.notEqual(shot(),p.id,'behind the camera is not a picture');
  cam.position.copy(eye);cam.lookAt(center);
  // The ID was fixed at shutter time, not where a visitor happens to save the file.
  assert.equal(photograph(progress,targets,captured)?.id,p.id);
  assert.equal(photograph(progress,targets,captured),null,'same poster twice');
 }
 assert.equal(gameScore(progress).points,10*GAME_POINTS.poster,'all ten unique poster scores exactly once');assert.equal(getGameObjective({state:{x:0,y:0,z:0},hunt:true,posters:targets,progress,posterLocations:viewpoints}).completed,true);
 assert.equal(new Set(progress.posters).size,10);assert(oldMiss>=5,'old arrival-centre proxy was meaningfully different');
 console.log('PASS: all 10 real street-front posters framed and collected, reverse views rejected, duplicate saves rejected. Old hotspots missed '+oldMiss+'/10 source views; max observed CPU shutter query '+maxCost.toFixed(1)+' ms (cloud, not device FPS).');
}finally{m.dispose()}}finally{if(sourceStream)sourceStream.dispose();else textures.forEach(t=>t.dispose());logo.dispose();await server.close()}
