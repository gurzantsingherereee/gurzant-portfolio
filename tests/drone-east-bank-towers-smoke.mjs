// Actual gzip + GLTFLoader CPU proof. Test placements are synthetic geometry probes,
// not fabricated public portfolio projects or new city data. No browser FPS claim.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {createServer} from 'vite';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();const native=globalThis.fetch,requests=[];globalThis.fetch=(u,...args)=>{requests.push(typeof u==='string'?u:u.url);return native(u,...args)};
const cache=await fs.mkdtemp(path.join(os.tmpdir(),'eastbank-lod-qa-')),server=await createServer({root:process.cwd(),configFile:false,cacheDir:cache,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
try{
 const {createCityInfill,buildInfillBuckets,CITY_INFILL_MODELS}=await server.ssrLoadModule('/assets/drone/city-infill.js');
 const base={model:'InfillStudio',x:0,y:0,z:0,yaw:.73,scale:.8,sx:.67,sy:.90,sz:.72};
 const names=['EastBankResidential','EastBankOffice','EastBankTerraced','EastBankCrown'];
 const towers=names.map((model,i)=>({kit:'east-bank-towers',model,x:120+i*18,y:.1*i,z:35+i*9,yaw:.17+i*.3,scale:.85,sx:.7+i*.03,sy:.83+i*.02,sz:.68+i*.05}));
 let scene=new T.Scene();
 let kit=createCityInfill(scene,[base],false);assert(await kit.ready);assert.equal(requests.filter(x=>x.includes('east-bank-towers')).length,0);assert.deepEqual(kit.stats.loadedKits,['original-infill']);kit.dispose();
 // Lazy gzip parse from bundled binary; no original GLB download for tower-only.
 requests.length=0;kit=createCityInfill(scene,towers,true);assert(await kit.ready);assert.deepEqual(kit.stats.loadedKits,['east-bank-towers']);assert.equal(requests.filter(x=>x.includes('east-bank-towers')).length,1);assert.equal(requests.filter(x=>x.includes('/infill.glb')).length,0);kit.dispose();
 const placements=[base,...towers];requests.length=0;kit=createCityInfill(scene,placements,false);assert(await kit.ready);assert.deepEqual(new Set(kit.stats.loadedKits),new Set(['original-infill','east-bank-towers']));assert.equal(requests.filter(x=>x.includes('east-bank-towers')).length,1);assert.equal(requests.filter(x=>x.includes('/infill.glb')).length,1);
 const raw=await fs.readFile('assets/drone/infill/east-bank-towers.glb.bin'),decoded=await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();assert.equal(decoded.byteLength,2456148);const src=(await new GLTFLoader().parseAsync(decoded,'' )).scene;src.updateMatrixWorld(true);
 const inv=src.matrixWorld.clone().invert(),observed=placements.map(()=>new T.Box3()),triangleCounts=placements.map(()=>0),sourceBounds={},vec=new T.Vector3();
 for(const n of names){const o=src.getObjectByName(n);assert(o);const bb=new T.Box3().setFromObject(o,true),meta=CITY_INFILL_MODELS[n];sourceBounds[n]={min:bb.min.toArray(),max:bb.max.toArray()};assert(bb.min.distanceTo(new T.Vector3(...meta.min))<.0002);assert(bb.max.distanceTo(new T.Vector3(...meta.max))<.0002)}
 kit.forEachPlacementMesh((mesh,indices,matrices)=>{for(let i=0;i<indices.length;i++){const idx=indices[i],p=placements[idx],m=matrices[i],original=src.getObjectByName(p.model);if(idx>0){
  let primitive=null;original.traverse(o=>{if(o.isMesh&&o.material.name===mesh.material.name&&o.geometry.attributes.position.count===mesh.geometry.attributes.position.count)primitive=o});assert(primitive,'actual matching source primitive');
  const expected=new T.Matrix4().compose(new T.Vector3(p.x,p.y,p.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),p.yaw),new T.Vector3(p.sx,p.sy,p.sz)).multiply(inv.clone().multiply(primitive.matrixWorld));
  assert(expected.elements.every((x,k)=>Math.abs(x-m.elements[k])<1e-8),'actual tower hierarchy/per-axis scale matrix exact');
 }
 const triangle=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;triangleCounts[idx]+=triangle;
 const pos=mesh.geometry.attributes.position;for(let v=0;v<pos.count;v++)observed[idx].expandByPoint(vec.fromBufferAttribute(pos,v).applyMatrix4(m));
 }});
 for(let i=1;i<placements.length;i++)assert.equal(triangleCounts[i],CITY_INFILL_MODELS[placements[i].model].triangles);
 const grid=buildInfillBuckets(placements);for(const b of grid.buckets)for(const i of b.indices)assert(b.bounds.clone().expandByScalar(.0002).containsBox(observed[i]),'Measured geometry must fit bucket bounds');
 const camera=new T.PerspectiveCamera(65,1.7,.1,500);camera.position.set(-200,8,-200);camera.lookAt(-350,5,-350);kit.update(camera,'low');assert(kit.stats.activeBuildings===0);camera.position.set(137,12,42);camera.lookAt(175,8,60);kit.update(camera,'high');assert(kit.stats.activeBuildings>=2);
 kit.dispose();assert.equal(scene.children.length,0);
 // Failed optional tower load never mounts incomplete replacement; fallback caller
 // receives false, source assets are released when the pending counterpart resolves.
 kit=createCityInfill(scene,placements,false,{loadTower:()=>Promise.reject(new Error('fixture tower unavailable'))});assert.equal(await kit.ready,false);assert(kit.stats.proxyBuildings>0,'failed optional tower retains its surveyed silhouette');kit.dispose();
 console.log(JSON.stringify({gzipBytes:raw.byteLength,decodedBytes:decoded.byteLength,baseOnly:'one kit',towerOnly:'one kit',mixed:'both exact kits',modelBounds:sourceBounds,actualTriangleCounts:triangleCounts,perAxisScale:'exact',culling:'pass',fallback:'pass',gpuOrFPS:'not tested'},null,2));
}finally{await server.close();await fs.rm(cache,{recursive:true,force:true})}
