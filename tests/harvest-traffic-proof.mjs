import assert from 'node:assert/strict';import * as T from 'three';
import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {HARVEST_VILLAGE as SITE} from '../assets/drone/harvest-village-site.js';import {HARVEST_TOWN} from '../assets/drone/harvest-town-layout.js';
import {createRegionalTraffic} from '../assets/drone/regional-traffic.js';
installGLTFTestTransport();
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:String(t).length*12})},{get(t,k){return k in t?t[k]:()=>{}}});
globalThis.document={createElement(tag){return tag==='canvas'?{width:512,height:144,getContext:()=>ctx}:{}},createElementNS(){return{addEventListener(){},removeAttribute(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
try{
 const {createHarvestTown}=await server.ssrLoadModule('/assets/drone/harvest-town.js'),{planRegionalFeatures}=await server.ssrLoadModule('/assets/drone/regional-feature-stream.js');
 const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),scene=new T.Scene(),terrain=createContinentalTerrain(scene,{profile,tier:'low'});
 const existing=planRegionalFeatures(SITE,profile,{tier:'low',hasTileAt:()=>true,nearObstacles:()=>[]}),town=createHarvestTown(scene,{profile,tier:'low',physicalTileAt:terrain.physicalTileAt,occupied:existing.occupied});
 const layer=createRegionalTraffic(scene,{harvestTown:town,tier:'high',sample:town.sample,nearObstacles:town.nearObstacles});let time=0;
 let p={...HARVEST_TOWN,y:profile.heightAt(HARVEST_TOWN.x,HARVEST_TOWN.z)+4,rideMode:'drone'};
 layer.update(p,time,{heightAboveGround:4});assert.equal(layer.routes.length,0);
 for(let i=0;i<55;i++)terrain.update(p,{frameToken:i});town.update(p);assert(await town.ready);assert(town.stats.loaded);
 p.y=town.sample(p.x,p.z).y+4;
 let samples=0,moved=0,pairs=0;const overlap=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ&&a.minY<b.maxY&&a.maxY>b.minY;
 for(let i=0;i<1000;i++){
  layer.update(p,time+=1/24,{heightAboveGround:4});const actors=layer.snapshot();
  for(let j=0;j<actors.length;j++){const a=actors[j];assert(a.route.startsWith('harvest-'));assert(a.pose.contact);assert.equal(town.sample(a.pose.x,a.pose.z)?.kind,'road');assert(!town.nearObstacles(a.pose.x,a.pose.z,1).length);samples++;if(a.speed>.1)moved++;for(const b of actors.slice(j+1)){assert(!overlap(a.box,b.box));pairs++;}}
 }
 assert(layer.routes.length>0);assert(moved>100&&samples>200);const routes=layer.routes.map(r=>({id:r.id,length:r.length,variants:r.variants,probes:r.probes}));console.log({routes,moved,samples,pairs,active:layer.stats.active});
 town.update({x:0,z:0});layer.update(p,time+=.1,{heightAboveGround:4});assert.equal(layer.stats.active,0);layer.dispose();town.dispose();terrain.dispose();
}finally{await server.close()}
