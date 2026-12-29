// Actual runtime loaders over the project's genuine assets. CPU Three geometry,
// not GPU/physical device performance; texture bitmap stubs as in existing tests.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
globalThis.DecompressionStream=undefined;
const originalFetch=globalThis.fetch,requests=[];
globalThis.fetch=async(u,...args)=>{const s=typeof u==='string'?u:u.url;requests.push(s);
 if(s.endsWith('generic-fleet.glb.gz'))return new Response('corrupt compressed fixture');return originalFetch(u,...args);};
const context=()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return{addColorStop(){}}}});
globalThis.document={createElement(tag){if(tag==='canvas')return{width:640,height:144,getContext:context};return {}},createElementNS(){return{addEventListener(){},removeEventListener(){}}}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {createDowntown}=await server.ssrLoadModule('/assets/drone/downtown.js');
 const {createCityInfill}=await server.ssrLoadModule('/assets/drone/city-infill.js');
 const {loadFleet}=await server.ssrLoadModule('/assets/drone/vehicle-assets.js');
 const {DISTRICTS}=await server.ssrLoadModule('/assets/drone/flight.js'),{projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const scene=new T.Scene(),textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),water=new T.MeshStandardMaterial();
 const d=createDowntown(scene,textures,true,DISTRICTS[2],water);
 assert(await d.ready);let meshes=0;d.root.traverse(o=>{if(o.isMesh)meshes++});assert(meshes>25);
 const base={model:'InfillStudio',x:0,y:0,z:0,yaw:.73,scale:.8};
 const tower={kit:'east-bank-towers',model:'EastBankOffice',x:120,y:0,z:35,yaw:.17,scale:.85};
 const infill=createCityInfill(scene,[base,tower],true);assert(await infill.ready);assert.deepEqual(new Set(infill.stats.loadedKits),new Set(['original-infill','east-bank-towers']));
 const fleet=await loadFleet();for(const name of ['Compact','Sedan','SUV','Bus'])assert(fleet.getObjectByName(name));
 assert.equal(requests.filter(s=>s.endsWith('downtown.glb.bin')).length,1);assert.equal(requests.filter(s=>s.endsWith('east-bank-towers.glb.bin')).length,1);
 assert.equal(requests.filter(s=>s.endsWith('generic-fleet.glb.gz')).length,1);assert.equal(requests.filter(s=>s.endsWith('generic-fleet.glb')).length,1);
 console.log(JSON.stringify({nativeDecompressionAbsent:true,actualDowntownMeshes:meshes,infillKits:infill.stats.loadedKits,fleetRawAfterBadCompressed:true,requests:requests.filter(s=>s.includes('.glb'))}));
 d.dispose();infill.dispose();water.dispose();textures.forEach(t=>t.dispose());
}finally{await server.close();}
