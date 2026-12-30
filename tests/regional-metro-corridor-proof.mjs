// Actual CPU scene geometry survey; deliberately does NOT build or advertise
// the disconnected concept as a finished rail line.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';
import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {studyRegionalRail,REGIONAL_RAIL_LIMITS} from '../assets/drone/regional-metro-study.js';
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
 const study=studyRegionalRail({terrain:network.profile,roadSample:(x,z)=>roads.sampleLayers(x,z),solidBounds:solids});
 const {metrics:m,points}=study;
 assert.equal(study.serviceReady,false);assert.equal(study.turnout.connectedForService,false);
 assert(m.length>1000&&m.sampled>6000&&m.roadIntersections>0&&m.solidIntersections>0);
 assert(m.maxGrade<=REGIONAL_RAIL_LIMITS.maxGrade+1e-8);assert(m.minRadius>=REGIONAL_RAIL_LIMITS.minRadius);
 assert(m.minTerrainClear>=.35-1e-7&&m.minRoadClear>=REGIONAL_RAIL_LIMITS.roadEnvelope-1e-7&&m.minSolidClear>=.35-1e-7);
 assert(m.startHeightDeficit>0,'a proposed grade envelope cannot jump up from the existing rail');
 assert(m.supportCandidates>30);assert(study.stationSites.length===2);
 // Validate every engineered foot against actual rendered road triangles,
 // terrain water footprint and live nonmetro solid envelopes, including
 // a margin around each support foundation.
 let feet=0;
 for(const s of study.supports)for(const f of s.feet){
  for(const dx of [-.9,-.6,-.3,0,.3,.6,.9])for(const dz of [-.9,-.6,-.3,0,.3,.6,.9]){
   const x=f.x+dx,z=f.z+dz;
   assert(!network.profile.waterAt(x,z,.35));assert.equal(roads.sampleLayers(x,z).length,0);
   assert(!solids.some(b=>x>=b.minX-.3&&x<=b.maxX+.3&&z>=b.minZ-.3&&z<=b.maxZ+.3));feet++;
  }
  assert(Math.abs(f.y-network.profile.heightAt(f.x,f.z)+.25)<1e-7);
 }
 assert.equal(points[0].z,-211);
 console.log(JSON.stringify({status:'STUDY ONLY: no operational extension',...m,feetProbes:feet,solids:solids.length,stations:study.stationSites,unsupportedSpans:study.unsupportedSpans,turnout:study.turnout.conflicts}));
 textures.forEach(t=>t.dispose());logo.dispose();
}finally{network?.dispose();highway?.dispose();model?.dispose();await server.close();await fs.rm(cache,{recursive:true,force:true});}
