/* Actual Three.js CPU scene assembly, not a GPU performance claim. */
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
function mockCanvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return mockCanvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {DISTRICTS,CONTACT,LAUNCH}=await server.ssrLoadModule('/assets/drone/flight.js');
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const {METRO_STATIONS,METRO_TRACKS}=await server.ssrLoadModule('/assets/drone/metro-network.js');
 for(const lite of [true,false]){
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 const t0=performance.now(),m=buildScene(null,textures,logo,lite,{deferHDR:true,laneCache});
 console.log('Actual organic assembly',lite?'LOW':'HIGH',Math.round(performance.now()-t0)+'ms',m.transport.stats.routes,'roads',m.infillPlacements.length,'plots',m.organicLaneNetwork.lanes.length,'lanes',m.organicLaneNetwork.bays.length,'bus bays',m.terrainProfile.inlet);
 assert(m.organicLaneNetwork.cacheHit,'exact hosted lane cache must hydrate');assert.equal(m.transport.stats.routes,292);assert.equal(m.infillPlacements.length,371);
 assert.equal(m.organicLaneNetwork.bays.length,3);assert.equal(m.cityLife.trains.length,2);assert.equal(METRO_STATIONS.length,8);assert.equal(METRO_TRACKS.length,2);
 for(const [i,d] of [LAUNCH,...DISTRICTS,CONTACT].entries()){const s={x:d.x,y:8,z:d.z};m.camera.position.set(s.x,12,s.z+6);for(let j=0;j<3;j++)m.update(s,8+i*2+j*.15,m.camera);assert(!m.terrainProfile.waterAt(d.x,d.z),'dry district pad '+d.id);}
 assert.equal(m.cityLife.groups.size,8);assert(m.cityLife.vehicles.length<=36);assert(await m.infill.ready);assert(await m.avenueRoad.ready);assert(await m.roadMaterial.ready);console.log('All 8 actual V3 district scenes loaded; 371 retained detailed infill models, PBR and bounded traffic. GPU not tested.');
 const street=await m.streetDetails.ready;assert(street,'actual integrated street infrastructure GLB must parse');console.log('Street props parsed',!!street);m.update({x:0,y:7,z:5},35,m.camera);assert.equal(m.cityLife.trains.length,2);m.dispose();textures.forEach(t=>t.dispose());logo.dispose();
 }
}finally{await server.close()}
