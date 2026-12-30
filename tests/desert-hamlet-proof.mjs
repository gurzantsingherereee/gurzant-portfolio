import assert from 'node:assert/strict';
import * as T from 'three';
import {createServer} from 'vite';
import fs from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {planContinentalHighway} from '../assets/drone/continental-highway.js';
import {continentDestination} from '../assets/drone/continent-zoning.js';
import {resolveLandingTarget} from '../assets/drone/free-landing.js';
installGLTFTestTransport();
const canvas=()=>({width:512,height:144,getContext:()=>new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient(){return{addColorStop(){}}},createLinearGradient(){return{addColorStop(){}}}}, {get(t,k){return k in t?t[k]:()=>{}}})});
globalThis.document={createElement(tag){return tag==='canvas'?canvas():{}},createElementNS(){return{addEventListener(){},removeAttribute(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {createRegionalFeatureStream}=await server.ssrLoadModule('/assets/drone/regional-feature-stream.js');
 const {createRegionalResidents,residentFloor}=await server.ssrLoadModule('/assets/drone/regional-residents.js');
 const {createHumanUpgrader}=await server.ssrLoadModule('/assets/drone/rocketbox-human.js');
 const {beginResidentConversation}=await server.ssrLoadModule('/assets/drone/phase4-resident-dialogue.js');
 const scene=new T.Scene(),profile=planContinentalHighway(createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY))).profile;
 const dest=continentDestination('sandstone-hamlet'),p={...dest,y:profile.heightAt(dest.x,dest.z)};
 assert.equal(profile.continentSample(p.x,p.z).biome,'desert');assert.equal(profile.groundMaterialAt(p.x,p.z),'sand');
 const terrain=createContinentalTerrain(scene,{profile,tier:'low'});terrain.update(p);
 for(let i=0;i<65&&terrain.stats.pending;i++)terrain.update(p);
 const features=createRegionalFeatureStream(scene,{profile,tier:'low',nearObstacles:terrain.nearPlannedObstacles,hasTileAt:terrain.hasTileAt});features.update(p);assert(await features.ready);
 const allSolids=features.nearObstacles(p.x,p.z,30),solids=allSolids.filter(q=>q.id.startsWith('desert-house-'));assert.equal(solids.length,4);assert.equal(features.stats.sandstone.buildings,6);assert(features.stats.sandstone.props>=4);assert.equal(features.stats.fields,0);
 const models=[];features.root.traverse(o=>{if(o.userData.desertOwned)models.push(o)});assert.equal(models.length,4);scene.updateMatrixWorld(true);
 let samples=0;
 for(const group of models){
  const b=new T.Box3().setFromObject(group),c=solids.find(s=>s.minX<group.getWorldPosition(new T.Vector3()).x&&s.maxX>group.getWorldPosition(new T.Vector3()).x&&s.minZ<group.getWorldPosition(new T.Vector3()).z&&s.maxZ>group.getWorldPosition(new T.Vector3()).z);
  assert(c);assert(b.min.x>=c.minX-1e-5&&b.max.x<=c.maxX+1e-5&&b.min.z>=c.minZ-1e-5&&b.max.z<=c.maxZ+1e-5&&b.max.y<=c.maxY+1e-5,JSON.stringify({b,c}));
  for(let x=c.minX;x<=c.maxX;x+=.3)for(let z=c.minZ;z<=c.maxZ;z+=.3){assert(!profile.waterAt(x,z,.2));assert(!profile.continentalRoadNear(x,z,.2));assert(profile.heightAt(x,z)>=c.minY-.001);samples++;}
 }
 const near=(x,z,r)=>[...terrain.nearObstacles(x,z,r),...features.nearObstacles(x,z,r)];
 let corridor=0;
 for(let z=p.z-17;z<p.z+17;z+=.25){const y=residentFloor(p.x,z,{profile,nearObstacles:near,hasTileAt:terrain.hasTileAt});assert(Number.isFinite(y));corridor++;}
 const landed=resolveLandingTarget({...p,y:p.y+12},{terrain:profile,staticBoxes:solids});assert(landed);
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),loadFiles=[];
 const layer=createRegionalResidents(scene,{profile,tier:'high',hasTileAt:terrain.hasTileAt,features:()=>features,nearObstacles:near,upgraderFactory:options=>createHumanUpgrader({...options,enabled:true,load:async file=>{loadFiles.push(file);const b=await fs.readFile(new URL('../assets/drone/humans/'+file,import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}})});
 layer.update(p,0,{heightAboveGround:0});
 for(let i=0;i<120&&layer.stats.loading;i++){await new Promise(r=>setTimeout(r,15));layer.update(p,(i+1)*.03,{heightAboveGround:0})}
 assert.equal(layer.stats.residents,2);let walkSamples=0;let initial=layer.root.children.map(o=>o.position.clone());
 for(let i=0;i<150;i++){layer.update(p,4+i/30,{heightAboveGround:0});for(const o of layer.root.children){const w=o.getWorldPosition(new T.Vector3());assert(Number.isFinite(residentFloor(w.x,w.z,{profile,nearObstacles:near,hasTileAt:terrain.hasTileAt})));walkSamples++;}}
 assert(layer.root.children.some((o,i)=>o.position.distanceTo(initial[i])>.1));
 let q=layer.root.children[0].getWorldPosition(new T.Vector3()),visitor=null;
 for(let k=0;k<12;k++){const a=k*Math.PI/6,x=q.x+2.2*Math.cos(a),z=q.z+2.2*Math.sin(a);if(residentFloor(x,z,{profile,nearObstacles:near,hasTileAt:terrain.hasTileAt})!==null){visitor={x,y:profile.heightAt(x,z),z};break;}}
 assert(visitor);layer.update(visitor,9,{heightAboveGround:0});const resident=layer.nearest(visitor);assert(resident);assert(beginResidentConversation(resident,{}).profileKey.startsWith('desert-'));assert(layer.obstacles(visitor).length);
 const stats={houses:models.length,solid:allSolids.length,features:features.stats,groundSamples:samples,walkCorridor:corridor,residentFootChecks:walkSamples,residents:layer.stats.residents,assets:loadFiles,physicalDeviceFPS:'not measured'};
 // Origin shift preserves geometry/obstacles without modifying physical coordinates.
 features.setOrigin(p.x,p.z);scene.updateMatrixWorld(true);assert(features.nearObstacles(p.x,p.z,30).length===allSolids.length);
 layer.update({...p,y:p.y+100},10,{heightAboveGround:100});assert.equal(layer.stats.residents,0);
 features.update({x:0,z:0});assert.equal(features.stats.solid,0);assert.equal(features.root.children.length,0);
 layer.dispose();features.dispose();terrain.dispose();console.log(JSON.stringify(stats));
}finally{await server.close()}
