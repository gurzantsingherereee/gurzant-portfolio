import assert from 'node:assert/strict';
import * as T from 'three';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {planContinentalHighway} from '../assets/drone/continental-highway.js';
import {CONTINENT_DESTINATIONS} from '../assets/drone/continent-zoning.js';
import {HARVEST_VILLAGE,HARVEST_WALK_PATHS,namedHarvestDestination} from '../assets/drone/harvest-village-site.js';
installGLTFTestTransport();
const canvas=()=>({width:512,height:144,getContext:()=>new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient(){return{addColorStop(){}}},createLinearGradient(){return{addColorStop(){}}}}, {get(t,k){return k in t?t[k]:()=>{}}})});
globalThis.document={createElement(tag){return tag==='canvas'?canvas():{}},createElementNS(){return{addEventListener(){},removeAttribute(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {createRegionalFeatureStream,planRegionalFeatures}=await server.ssrLoadModule('/assets/drone/regional-feature-stream.js');
 const base=createOrganicTerrainProfile(ORGANIC_CITY),continental=createContinentalProfile(base),highway=planContinentalHighway(continental);
 const scene=new T.Scene(),terrain=createContinentalTerrain(scene,{profile:highway.profile,tier:'low'});
 const features=createRegionalFeatureStream(scene,{profile:highway.profile,tier:'low',nearObstacles:terrain.nearObstacles,hasTileAt:terrain.hasTileAt});
 for(const id of ['central-basin','west-farms','delta-farms','north-road']){
  const p=id==='north-road'?{x:highway.last.x+18,z:highway.last.z+25}:namedHarvestDestination(CONTINENT_DESTINATIONS.find(p=>p.id===id));
  terrain.update(p);for(let i=0;i<55&&terrain.stats.pending;i++)terrain.update(p);
  features.update(p);await features.ready;
  let checks=0,violations=0;
  for(const b of features.layout?.occupied||[])for(let x=b.minX;x<=b.maxX;x+=.5)for(let z=b.minZ;z<=b.maxZ;z+=.5){
   checks++;if(highway.profile.waterAt(x,z,.3)||highway.roadNear(x,z,.3))violations++;
  }
  assert.ok(features.stats.fields>0&&features.stats.settlements>0&&features.stats.solid>0,id);
  assert.equal(violations,0,id);assert.ok(checks>1000,id);
  for(const b of features.layout?.occupied||[]){
   const cx=(b.minX+b.maxX)*.5,cz=(b.minZ+b.maxZ)*.5,r=Math.hypot(b.maxX-b.minX,b.maxZ-b.minZ)*.5+2;
   for(const t of terrain.nearObstacles(cx,cz,r)){assert.ok(b.maxX+.69<=t.minX||t.maxX+.69<=b.minX||b.maxZ+.69<=t.minZ||t.maxZ+.69<=b.minZ,id+' tree overlap');}
  }
  if(id==='central-basin'){
   assert.equal(features.layout.site.id,HARVEST_VILLAGE.id);
   assert.equal(features.layout.paths.length,17,'all original and new farmhouse, field and cottage footpaths must be surveyed dry');
   assert.equal(highway.profile.continentSample(p.x,p.z).biome,'farmland');assert(!highway.profile.waterAt(p.x,p.z,3));
   const ids=q=>[...q.fields.map(f=>f.id),...q.settlements.map(h=>h.id)];
   assert.deepEqual(ids(planRegionalFeatures({x:p.x+20,z:p.z+10},highway.profile,{tier:'high'})),ids(features.layout),'named hamlet reshuffles while walking');
   const mesh=scene.getObjectByName('Harvest Village dry farmyard footpaths');assert(mesh&&mesh.geometry.attributes.position.count>300);
   const clear=features.layout.occupied.every(b=>Math.hypot(Math.max(b.minX-p.x,p.x-b.maxX,0),Math.max(b.minZ-p.z,p.z-b.maxZ,0))>6);assert(clear,'arrival collides with farmland objects');
   console.log(JSON.stringify({namedSite:p.name,distFromCapital:Math.hypot(p.x,p.z),paths:features.layout.paths.length,meshTriangles:mesh.geometry.attributes.position.count/3,layout:ids(features.layout)}));
  }
  console.log(JSON.stringify({id,profile:highway.profile.continentSample(p.x,p.z),stats:features.stats,checks,violations}));
 }
 features.dispose();terrain.dispose();
}finally{await server.close()}
