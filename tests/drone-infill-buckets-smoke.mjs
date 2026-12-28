// CPU-only real GLTFLoader/geometry audit. No browser/GPU/FPS claim.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import {createServer} from 'vite';import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const cache=await fs.mkdtemp(path.join(os.tmpdir(),'infill-bucket-qa-'));
const server=await createServer({root:process.cwd(),configFile:false,cacheDir:cache,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
const read=async(n)=>JSON.parse(await fs.readFile('assets/drone/planning/'+n+'.json','utf8'));
const [arch,back]=await Promise.all(['organic-architecture-data','organic-backlot-data'].map(read)),placements=[...arch.lots,...back.lots].map(l=>l.building);
const raw=await fs.readFile('assets/drone/infill/infill.glb'),buffer=()=>raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength);
try{
 const {createCityInfill,buildInfillBuckets,selectInfillBuckets,INFILL_CULL_PROFILES,CITY_INFILL_MODELS:INFILL_MODELS}=await server.ssrLoadModule('/assets/drone/city-infill.js');
 const grid=buildInfillBuckets(placements);assert(grid.buckets.length>8);assert.equal(grid.buckets.flatMap(b=>b.indices).length,placements.length);assert.equal(new Set(grid.buckets.flatMap(b=>b.indices)).size,placements.length);
 const scene=new T.Scene(),source=(await new GLTFLoader().parseAsync(buffer(),'')).scene;source.updateMatrixWorld(true);
 const towerSource=placements.some(p=>p.kit==='east-bank-towers')?(await new GLTFLoader().parseAsync(await new Response(new Blob([await fs.readFile('assets/drone/infill/east-bank-towers.glb.bin')]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),'' )).scene:null;
 towerSource?.updateMatrixWorld(true);
 const start=performance.now(),kit=createCityInfill(scene,placements,false,{load:()=>source,loadTower:()=>towerSource});assert(await kit.ready);
 const initialMs=performance.now()-start;assert.equal(kit.stats.buildings,placements.length);assert.equal(kit.stats.activeBuildings,placements.length);
 let meshes=0,refTriangles=0,materialRefs=0,all=new Set();
 const q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(),axis=new T.Vector3(0,1,0),expected=new T.Matrix4();
 kit.forEachPlacementMesh((mesh,indices,matrices)=>{
  meshes++;assert(mesh.isInstancedMesh);assert.equal(indices.length,matrices.length);const name=mesh.name.slice(7),kitSource=mesh.userData.assetKit==='east-bank-towers'?towerSource:source,obj=kitSource.getObjectByName(name),inv=kitSource.matrixWorld.clone().invert();let ref;
  obj.traverse(n=>{if(n.isMesh&&n.geometry===mesh.geometry&&n.material===mesh.material)ref=n});assert(ref,'unchanged original material + geometry');materialRefs++;
  refTriangles+=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3*indices.length;
  const relative=inv.clone().multiply(ref.matrixWorld);
  for(let i=0;i<indices.length;i++){const p=placements[indices[i]];assert.equal(p.model,name);all.add(indices[i]);expected.compose(v.set(p.x,p.y,p.z),q.setFromAxisAngle(axis,p.yaw),s.set(p.sx??p.scale,p.sy??p.scale,p.sz??p.scale)).multiply(relative);assert(expected.elements.every((x,k)=>Math.abs(x-matrices[i].elements[k])<1e-8),'source world matrix exact');}
 });
 assert.equal(all.size,placements.length);assert.equal(refTriangles,kit.stats.totalTriangles);assert.equal(meshes,kit.stats.instancedMeshes);assert.equal(meshes,materialRefs);
 const camera=new T.PerspectiveCamera(60,16/9,.1,800),frustum=new T.Frustum(),vp=new T.Matrix4(),box=new T.Box3();
 const views=[{eye:[0,8,14],at:[0,3,-30]},{eye:[-140,8,40],at:[-118,5,13]},{eye:[113,10,-85],at:[95,4,-115]},{eye:[-60,14,128],at:[-16,4,99]},{eye:[141,6,32],at:[118,3,58]},{eye:[0,110,186],at:[0,0,0]},{eye:[0,8,14],at:[60,3,15]},{eye:[600,12,600],at:[900,1,900]}];
 const result=[];let selectionMs=0,updateMs=0,steadyMs=0;
 for(const tier of ['high','low'])for(const [idx,view] of views.entries()){
  camera.position.set(...view.eye);camera.lookAt(...view.at);camera.updateMatrixWorld(true);
  let t=performance.now();const selected=selectInfillBuckets(grid.buckets,camera,tier);selectionMs+=performance.now()-t;
  const active=new Set(selected.flatMap(b=>b.indices)),detail=new Set(selected.filter(b=>b.bounds.distanceToPoint(camera.position)<=INFILL_CULL_PROFILES[tier].detailRadius).flatMap(b=>b.indices));t=performance.now();kit.update(camera,tier);updateMs+=performance.now()-t;
  assert.equal(kit.stats.activeBuildings,active.size);assert.equal(kit.stats.fullDetailBuildings,detail.size);
  frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(let i=0;i<placements.length;i++){const m=INFILL_MODELS[placements[i].model];box.set(new T.Vector3(...m.min),new T.Vector3(...m.max)).applyMatrix4(grid.placementMatrices[i]);if(frustum.intersectsBox(box))assert(active.has(i),'Culled genuinely visible placement '+i)}
  let counted=0,expectedTriangles=0,beforePlanterTriangles=0,activeDraws=0;const tiny=new Set(['pot','soil','leaves','leaves-light','leaves-dark']);kit.root.traverse(node=>{if(!node.isInstancedMesh)return;assert.equal(node.count,node.userData.placementIndices.length);const expected=node.userData.allPlacementIndices.filter(i=>active.has(i)&&(!tiny.has(node.material.name)||detail.has(i)));assert.deepEqual(node.userData.placementIndices,expected,'exact source matrix IDs retained, only far planter groups omitted');const tris=(node.geometry.index?.count??node.geometry.attributes.position.count)/3;expectedTriangles+=tris*expected.length;beforePlanterTriangles+=tris*node.userData.allPlacementIndices.filter(i=>active.has(i)).length;if(node.visible)activeDraws++;counted+=(node.geometry.index?.count??node.geometry.attributes.position.count)/3*node.count;assert.equal(node.castShadow,tier!=='low');});
  assert.equal(counted,expectedTriangles);assert.equal(counted,kit.stats.activeTriangles);assert.equal(activeDraws,kit.stats.activeMeshes);assert(activeDraws<=meshes);
  const before=kit.stats.matrixUpdates;t=performance.now();for(let i=0;i<40;i++)kit.update(camera,tier);steadyMs+=performance.now()-t;assert.equal(kit.stats.matrixUpdates,before,'camera stationary must not reupload matrices');
  result.push({tier,view:idx,activeBuildings:active.size,activeBuckets:selected.length,fullDetailBuildings:detail.size,expectedTriangles,actualSubmittedTriangleEstimate:counted,beforePlanterTriangles,estimatedSubmittedTriangles:counted,referenceUnculledTriangles:refTriangles,drawBatches:activeDraws});
 }
 const visible=result.filter(v=>v.view<7);assert(visible.some(v=>v.estimatedSubmittedTriangles<refTriangles*.5));assert(visible.some(v=>v.beforePlanterTriangles>v.actualSubmittedTriangleEstimate));assert(result.find(v=>v.tier==='low'&&v.view===7).activeBuildings===0);
 kit.dispose();assert.equal(scene.children.length,0);
 const failed=createCityInfill(scene,placements,true,{load:()=>Promise.reject(new Error('fixture unavailable'))});assert.equal(await failed.ready,false);failed.dispose();assert.equal(scene.children.length,0);
 const avg=(v)=>Math.round(v.reduce((a,b)=>a+b,0)/v.length);
 console.log(JSON.stringify({sourceBuildingCount:placements.length,buckets:grid.buckets.length,oldPrimitiveDrawBatches:meshes,newMaximumDrawBatches:meshes,referenceUnculledTriangles:refTriangles,averageHighBeforePlanter:avg(visible.filter(v=>v.tier==='high').map(v=>v.beforePlanterTriangles)),averageLowBeforePlanter:avg(visible.filter(v=>v.tier==='low').map(v=>v.beforePlanterTriangles)),averageHighSelectedTriangles:avg(visible.filter(v=>v.tier==='high').map(v=>v.estimatedSubmittedTriangles)),averageLowSelectedTriangles:avg(visible.filter(v=>v.tier==='low').map(v=>v.estimatedSubmittedTriangles)),CPU:{assemblyMs:+initialMs.toFixed(2),coarseBucketSelectionMeanMs:+(selectionMs/result.length).toFixed(4),changingCameraFullUpdateMeanMs:+(updateMs/result.length).toFixed(4),stationaryUpdateMeanMs:+(steadyMs/(result.length*40)).toFixed(5)},views:result,gpuOrFPS:'not tested'},null,2));
} finally{await server.close();await fs.rm(cache,{recursive:true,force:true})}
