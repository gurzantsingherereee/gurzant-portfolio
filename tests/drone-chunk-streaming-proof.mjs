// Actual CPU Three city, GLTF parse, exact lot collisions, near-camera LOD,
// altitude, lazy kits, authored road fallback, district teleport and re-entry.
// This is geometry submission accounting, not GPU/mobile FPS measurement.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {createServer} from 'vite';import * as T from 'three';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText:t=>({width:String(t).length*12})};
globalThis.document={createElement(tag){if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=await fs.mkdtemp(path.join(os.tmpdir(),'chunk-qa-')),server=await createServer({root:process.cwd(),configFile:false,cacheDir:cache,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'}),load=id=>server.ssrLoadModule('/assets/drone/'+id+'.js');
let m;
try{
 const [{buildScene},{projects},{LAUNCH,DISTRICTS,CONTACT},{streamBudget},arch,back]=await Promise.all([load('scene'),load('projects'),load('flight'),load('streaming-policy'),fs.readFile('assets/drone/planning/organic-architecture-data.json','utf8').then(JSON.parse),fs.readFile('assets/drone/planning/organic-backlot-data.json','utf8').then(JSON.parse)]);
 let lots=[...arch.lots,...back.lots],ids=new Set(lots.map(p=>p.id));const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:1200,height:800})])),logo=new T.Texture({width:193,height:184});
 const t0=performance.now();m=buildScene(null,textures,logo,true,{deferHDR:true});lots=lots.filter(p=>!m.campusSite?.replace.includes(p.id));ids=new Set(lots.map(p=>p.id));let t=0;
 function camera(state,target=[state.x,state.y,state.z-35],dt=.18){m.camera.position.set(state.x,state.y+2,state.z+5);m.camera.lookAt(...target);m.camera.updateMatrixWorld(true);m.update(state,t+=dt,m.camera)}
 const verifyColliders=()=>{const actual=m.colliders.filter(p=>ids.has(p.id));assert.equal(actual.length,lots.length);assert.equal(new Set(actual.map(p=>p.id)).size,lots.length);};
 const snapshot=()=>({loaded:m.streaming.loadedBase,detailChunks:m.cityDetails.streaming.constructed,detail:m.infill.stats.fullDetailBuildings,proxy:m.infill.stats.proxyBuildings,triangles:m.infill.stats.activeTriangles,draws:m.infill.stats.activeMeshes,requested:[...m.infill.stats.requestedKits],sourceColliders:m.colliders.filter(p=>ids.has(p.id)).length});
 verifyColliders();assert.equal(m.streaming.chunkMetres,60);assert.equal(m.streaming.padGroups.size,8);assert(m.streaming.authoredFallbacks.get('food').visible&&m.streaming.authoredFallbacks.get('tech').visible);
 assert.equal(m.infill.stats.requestedKits.length,0,'no eager detailed building kit before an actual view');
 assert(!m.scene.getObjectByName('coastal-downtown-stage1'),'no far authored Downtown GLB at initial build');
 for(const id of ['food','tech']){
  const g=m.streaming.authoredFallbacks.get(id).getObjectByName('Measured distant envelope '+id).geometry,normal=g.attributes.normal,color=g.attributes.color,facadeFaces=new Set();
  for(let i=0;i<normal.count;i++){
   if(color.getX(i)<.15&&Math.abs(normal.getY(i))<.01)facadeFaces.add(Math.round(normal.getX(i))+','+Math.round(normal.getZ(i)));
  }
  assert.equal(facadeFaces.size,4,id+' cheap façade has dark window planes on all four sides');
 }

 const launch={x:LAUNCH.x,y:4.4,z:LAUNCH.z};camera(launch);for(let i=0;i<20&&m.infill.stats.loadedKits.length===0;i++)await new Promise(r=>setTimeout(r,40));
 camera(launch);const initial=snapshot();assert(initial.requested.includes('original-infill'));assert(!initial.requested.includes('east-bank-towers'),'far tower kit must not fetch at Low launch');assert(initial.loaded.length<=2);assert(initial.detailChunks<=2);assert(initial.detail<=streamBudget('low').maxDetail);
 const sky={x:0,y:112,z:186};m.camera.fov=60;m.camera.updateProjectionMatrix();camera(sky,[0,0,0]);const aerial=snapshot();assert.equal(aerial.detail,0);assert(aerial.proxy>150&&aerial.triangles<40000,JSON.stringify(aerial));verifyColliders();
 for(const d of [DISTRICTS.find(x=>x.id==='food'),DISTRICTS.find(x=>x.id==='tech'),DISTRICTS.find(x=>x.id==='beauty'),...DISTRICTS.filter(x=>!['food','tech','beauty'].includes(x.id)),CONTACT]){
  const s={x:d.x,y:4.4,z:d.z};camera(s);camera(s);camera(s);assert(m.streaming.loadedBase.includes(d.id),'critical destination did not stream immediately: '+d.id);assert(m.cityDetails.chunks.has(d.id));verifyColliders();
 }
 const authored=m.scene.getObjectByName('coastal-downtown-stage1');for(let i=0;i<100&&authored?.userData.legacyHighwayTrianglesRemoved===undefined;i++)await new Promise(r=>setTimeout(r,40));
 assert(authored?.userData.legacyHighwayTrianglesRemoved!==undefined,'actual authored GLB never replaces proxy');
 const tech=DISTRICTS.find(d=>d.id==='tech');camera({x:tech.x,y:4.4,z:tech.z});assert(authored.visible&&!m.streaming.authoredFallbacks.get('tech').visible,'near exact Downtown replaces visual fallback without holes');
 assert(authored.userData.bakedSkylineTrianglesRemoved>1000,'actual baked detached backdrop geometry removed');
 authored.traverse(o=>{if(!o.isMesh||!o.geometry.attributes.position||!o.geometry.index)return;const p=o.geometry.attributes.position,ix=o.geometry.index.array;for(let i=0;i<ix.length;i+=3)assert(!(p.getZ(ix[i])<-49&&p.getZ(ix[i+1])<-49&&p.getZ(ix[i+2])<-49),'no detached indexed skyline faces');});
 camera({x:tech.x,y:63,z:tech.z},[tech.x,4,tech.z-10]);assert(authored.visible&&!m.streaming.authoredFallbacks.get('tech').visible,'drone directly above Downtown must retain actual detailed towers');

 const towers=lots.find(p=>p.building.kit==='east-bank-towers').building;
 camera({x:towers.x-15,y:8,z:towers.z+10},[towers.x,6,towers.z]);assert(m.infill.stats.requestedKits.includes('east-bank-towers'),'actual nearby model requests its distinct source kit');assert(await m.infill.ready);
 const local=snapshot();assert(local.detail>0&&local.detail<=streamBudget('low').maxDetail);
 // Existing campaign hosts are actual source geometry when visited on the road.
 let nearHosts=0;
 for(const c of m.cityDetails.campaignMounts){
  const i=lots.findIndex(p=>p.id===c.lot);if(i<0)continue;
  const s={x:c.eye.x,z:c.eye.z,y:c.eye.y,walking:true};camera(s,[c.x,c.y,c.z]);
  let selected=false;m.infill.forEachPlacementMesh(o=>{if(o.userData.placementIndices.includes(i))selected=true});assert(selected,'visited campaign street host incorrectly left at proxy LOD '+c.id);nearHosts++;
 }
 assert.equal(nearHosts,projects.filter(p=>p.image).length);
 m.setGraphics('high');camera(sky,[0,0,0]);const highAir=snapshot();assert.equal(highAir.detail,0);assert(highAir.proxy>150&&highAir.triangles<40000);verifyColliders();
 m.setGraphics('low');camera(launch);const returnState=snapshot();assert(returnState.detail>0&&returnState.detail<=streamBudget('low').maxDetail);assert.equal(m.streaming.padGroups.size,8);verifyColliders();
 let proxyMaterialDisposals=0;for(const [id,group] of m.streaming.authoredFallbacks)group.getObjectByName('Measured distant envelope '+id).material.addEventListener('dispose',()=>proxyMaterialDisposals++);m.dispose();assert.equal(proxyMaterialDisposals,2,'both independent authored proxy materials disposed on Exit');m=null;
 const fresh=buildScene(null,textures,logo,true,{deferHDR:true});assert.equal(fresh.infill.stats.requestedKits.length,0);assert.equal(fresh.streaming.loadedBase.length,1);fresh.dispose();textures.forEach(t=>t.dispose());logo.dispose();
 console.log(JSON.stringify({graph:'actual compressed coastal city',chunks:60,sourceBuildings:lots.length,initial,aerial,local,highAir,returnState,exactNearCampaignHosts:nearHosts,reentry:'fresh lazy reset',cpuElapsedMs:Math.round(performance.now()-t0),gpuOrFPS:'not measured'},null,2));
}finally{m?.dispose();await server.close();await fs.rm(cache,{recursive:true,force:true});}
