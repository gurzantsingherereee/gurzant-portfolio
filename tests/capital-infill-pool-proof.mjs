// Real original Capital assets/placements, two independent live render
// streams, exact CPU mesh/material/LOD parity and lease lifecycle. No GPU FPS.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate} from '../assets/drone/southeast-geography-candidate.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createOriginalInfillAssetPool} from '../assets/drone/infill-asset-pool.js';
import {fetchGLB} from '../assets/drone/asset-transport.js';
installGLTFTestTransport();
const sha=v=>createHash('sha256').update(v).digest('hex'),hashArray=a=>sha(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const imageCounts={decode:0,close:0},images=new Set();
// This CPU transport records the exact embedded original PNG bytes and
// dimensions before mock bitmap creation; generated texture data remains real.
globalThis.createImageBitmap=async blob=>{const b=Buffer.from(await blob.arrayBuffer());if(b.subarray(1,4).toString()!=='PNG')return{width:256,height:256,close(){}};const img={width:b.readUInt32BE(16),height:b.readUInt32BE(20),sourceHash:sha(b),close(){assert(!this.closed,'image closed twice');this.closed=true;imageCounts.close++;}};imageCounts.decode++;images.add(img);return img;};
const json=n=>fs.readFile('assets/drone/planning/'+n+'.json','utf8').then(JSON.parse);
const [a,b]=await Promise.all([json('organic-architecture-data'),json('organic-backlot-data')]);
const core=[...a.lots,...b.lots].map(l=>l.building).filter(p=>!p.kit&&!p.appearance);
const raw=await fs.readFile('assets/drone/infill/infill.glb'),gzip=gzipSync(raw,{level:6,mtime:0});
assert.equal(raw.length,3436312);assert.equal(gzip.length,812454);
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
let terrainScene;
try{
 const {createCityInfill}=await server.ssrLoadModule('/assets/drone/city-infill.js'),{planCapitalArchitecture}=await server.ssrLoadModule('/assets/drone/capital-architecture.js'),{prepareCedarArchitecturePlots}=await server.ssrLoadModule('/assets/drone/cedar-architecture.js');
 terrainScene=new T.Scene();const organicProfile=createOrganicTerrainProfile(ORGANIC_CITY),organic=createOrganicTerrain(terrainScene,ORGANIC_CITY,{profile:organicProfile,lite:true}),terrain=createContinentalProfile(organicProfile,{geography:southeastGeographyCandidate,capitalGround:organic.ground,capitalGrid:organic.stats.grid}),hwy=createContinentalHighway(terrainScene,{terrain,groundMesh:organic.ground}),net=createCapitalNetwork(terrainScene,{highway:hwy}),cedar=createCedarJunction(terrainScene,{base:net});assert(net&&cedar);
 const expansionPlan=planCapitalArchitecture([...net.plots,...prepareCedarArchitecturePlots(cedar.plots)],cedar.profile),expansion=expansionPlan.placements.filter(p=>!p.kit&&!p.appearance);assert(core.length===368&&expansion.length>45,JSON.stringify({core:core.length,expansion:expansion.length}));
 const actualSolids=expansionPlan.colliders.map(b=>({...b}));const views=[[0,8,14,0,3,-30],[-140,8,40,-118,5,13],[113,10,-85,95,4,-115],[0,110,186,0,0,0],[0,18,-1280,0,8,-1450],[780,18,-1140,720,8,-1165],[600,12,600,900,1,900]];
 const bySite=[core,expansion],snapshotProps=['activeBuckets','activeBuildings','fullDetailBuildings','proxyBuildings','detailBudget','detailRadius','activeTriangles','activeDetailedTriangles','activeProxyTriangles','activeMeshes','totalTriangles'];
 function attrs(g){const record={index:g.index?{data:hashArray(g.index.array),type:g.index.array.constructor.name,count:g.index.count}:null,attributes:{},groups:g.groups,drawRange:g.drawRange};for(const [k,v] of Object.entries(g.attributes)){const arr=v.isInterleavedBufferAttribute?v.data.array:v.array;record.attributes[k]={data:hashArray(arr),type:arr.constructor.name,itemSize:v.itemSize,normalized:v.normalized,count:v.count,stride:v.data?.stride,offset:v.offset};}return record;}
 function tex(t){if(!t)return null;const im=t.source.data;return{name:t.name,format:t.format,type:t.type,colorSpace:t.colorSpace,wrapS:t.wrapS,wrapT:t.wrapT,minFilter:t.minFilter,magFilter:t.magFilter,anisotropy:t.anisotropy,flipY:t.flipY,repeat:t.repeat.toArray(),offset:t.offset.toArray(),rotation:t.rotation,channel:t.channel,width:im?.width,height:im?.height,bytes:im?.data?hashArray(im.data):im?.sourceHash||null};}
 function mat(m){const shader={uniforms:{},vertexShader:'#include <common>\n#include <worldpos_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <lights_fragment_end>'};m.onBeforeCompile(shader,null);return{name:m.name,color:m.color?.toArray(),emissive:m.emissive?.toArray(),roughness:m.roughness,metalness:m.metalness,emissiveIntensity:m.emissiveIntensity,envMapIntensity:m.envMapIntensity,opacity:m.opacity,transparent:m.transparent,side:m.side,depthWrite:m.depthWrite,alphaTest:m.alphaTest,vertexColors:m.vertexColors,normalScale:m.normalScale?.toArray(),aoMapIntensity:m.aoMapIntensity,cacheKey:m.customProgramCacheKey(),shader:[shader.vertexShader,shader.fragmentShader,shader.uniforms.uAirFacadeDetail?.value],maps:Object.fromEntries(['map','normalMap','roughnessMap','aoMap','metalnessMap','emissiveMap'].map(k=>[k,tex(m[k])]))};}
 const camera=new T.PerspectiveCamera(60,16/9,.1,1600);function pose(v){camera.position.set(...v.slice(0,3));camera.lookAt(...v.slice(3));camera.updateMatrixWorld(true);}
 function staticDigest(kit){const result=[];kit.forEachPlacementMesh((mesh,ids,matrices)=>{result.push({name:mesh.name,ids:[...ids],matrices:matrices.map(m=>m.elements),geometry:attrs(mesh.geometry),material:mat(mesh.material)});});return sha(JSON.stringify(result));}
 function stateDigest(kit){const result=[];kit.root.traverse(o=>{if(!o.isInstancedMesh)return;result.push({name:o.name,count:o.count,visible:o.visible,castShadow:o.castShadow,receiveShadow:o.receiveShadow,ids:o.userData.placementIndices,matrices:hashArray(o.instanceMatrix.array.subarray(0,o.count*16)),material:o.userData.proxyLOD?null:mat(o.material)});});return{renderHash:sha(JSON.stringify(result)),stats:Object.fromEntries(snapshotProps.map(k=>[k,kit.stats[k]]))};}
 function sourceRecord(root){
  const geometry=new Set(),sourceMat=new Set(),texture=new Set(),image=new Set(),released={geometry:0};root.traverse(o=>{if(!o.isMesh)return;geometry.add(o.geometry);sourceMat.add(o.material);for(const v of Object.values(o.material))if(v?.isTexture){texture.add(v);image.add(v.source);}});
  for(const g of geometry)g.addEventListener('dispose',()=>released.geometry++);
  assert.equal(geometry.size,207);assert.equal(image.size,17);assert([...geometry].every(g=>g.hasAttribute('uv')));
  return{root,geometry,sourceMat,texture,image,released};
 }
 async function run(shared){
  const records=[],counts={requests:0,bytes:0,parses:0},startImages={...imageCounts},start=performance.now(),scene=new T.Scene();
  const load=async()=>{const data=await fetchGLB('https://air.test/original-infill.glb.gz',{fetchImpl:async()=>{counts.requests++;counts.bytes+=gzip.length;return new Response(gzip,{status:200,headers:{'content-length':String(gzip.length)}});}});counts.parses++;const asset=await new GLTFLoader().parseAsync(data,'');records.push(sourceRecord(asset.scene));return asset;};
  const pool=shared?createOriginalInfillAssetPool(load):null,opts=shared?{originalAssetPool:pool}:{load};
  const kits=bySite.map(p=>createCityInfill(scene,p,true,opts));assert((await Promise.all(kits.map(k=>k.ready))).every(Boolean));
  const mountMS=performance.now()-start,geometries=new Set(),rawImages=new Set();for(const r of records){for(const g of r.geometry)geometries.add(g);for(const t of r.image)rawImages.add(t);}
  assert.equal(counts.requests,shared?1:2);assert.equal(counts.parses,shared?1:2);assert.equal(geometries.size,shared?207:414);assert.equal(rawImages.size,shared?17:34);assert.equal(imageCounts.decode-startImages.decode,shared?17:34);
  const staticHashes=kits.map(staticDigest),render=[],firstMaterials=kits.map(k=>{let found=null;k.forEachPlacementMesh(m=>{if(!found&&m.material.userData.airFacadeFamily&&m.material.userData.airFacadeFamily!=='metal')found=m.material});return found;});assert(firstMaterials.every(Boolean));assert.notEqual(firstMaterials[0],firstMaterials[1]);
  // Keep two separate facade uniforms even when source texture objects and
  // geometry are reused. One layer changes quality, the other remains low.
  const shader=m=>{const s={uniforms:{},vertexShader:'#include <common>',fragmentShader:'#include <common>'};m.onBeforeCompile(s,null);return s.uniforms.uAirFacadeDetail;};
  const u0=shader(firstMaterials[0]),u1=shader(firstMaterials[1]);assert(u0&&u1&&u0!==u1);kits[0].setTier('high');assert.equal(u0.value,2);assert.equal(u1.value,0);kits[0].setTier('low');
  for(const tier of['low','medium','high'])for(const v of views){pose(v);for(const k of kits)k.update(camera,tier,{player:{x:v[0],y:v[1],z:v[2],walking:true},height:v[1]});render.push(kits.map(stateDigest));}
  pose(views[0]);kits[0].update(camera,'high',{player:{x:0,y:8,z:14,walking:true},height:8});const before=stateDigest(kits[0]);kits[1].dispose();
  if(shared){assert.equal(pool.stats().refs,1);assert.equal(records[0].released.geometry,0);assert.equal(imageCounts.close-startImages.close,0);}else assert.equal(records.reduce((n,r)=>n+r.released.geometry,0),207);
  const after=stateDigest(kits[0]);assert.deepEqual(after,before,'remaining Capital renderer unchanged after adjacent layer released');
  kits[0].dispose();assert.equal(scene.children.length,0);const closedImages=imageCounts.close-startImages.close;if(shared)assert.equal(closedImages,17);else assert(closedImages<=34);assert(records.every(r=>r.released.geometry===207));
  if(shared){assert.equal(pool.stats().refs,0);assert.equal(pool.stats().releases,1);}
  if(shared)assert([...images].every(image=>image.closed));
  const value={counts,uniqueGeometry:geometries.size,uniqueImageSources:rawImages.size,decodes:imageCounts.decode-startImages.decode,closedImages,sourceGeometryReleases:records.map(r=>r.released.geometry),mountMS,staticHashes,render};
  // The old disposer may leave displaced GLTF images unclosed; record its
  // observed real disposal first, then close mock CPU bitmaps for test isolation.
  if(!shared)for(const image of images)if(!image.closed)image.close();
  return value;
 }
 const baseline=await run(false),pooled=await run(true);assert.deepEqual(pooled.staticHashes,baseline.staticHashes);assert.deepEqual(pooled.render,baseline.render);assert.deepEqual(expansionPlan.colliders,actualSolids);
 // Real createCityInfill consumer fallback still exposes exactly the
 // silhouette plan if one shared fetch fails, and retires both leases.
 const failingPool=createOriginalInfillAssetPool(async()=>{throw Error('fixture pooled source unavailable')}),sc=new T.Scene(),failKits=bySite.map(p=>createCityInfill(sc,p,true,{originalAssetPool:failingPool}));assert.deepEqual(await Promise.all(failKits.map(k=>k.ready)),[false,false]);assert(failKits.every(k=>k.stats.proxyBuildings>0&&k.stats.fullDetailBuildings===0));failKits.forEach(k=>k.dispose());assert.equal(failingPool.stats().loads,1);assert.equal(failingPool.stats().refs,0);
 const concise=r=>Object.fromEntries(Object.entries(r).filter(([k])=>k!=='render'));
 console.log(JSON.stringify({corePlacements:core.length,expansionPlacements:expansion.length,oldCapitalSolids:actualSolids.length,baseline:concise(baseline),pooled:concise(pooled),identicalViewTierPairs:baseline.render.length*2,identicalActualStaticMeshesAndMaterialMatrices:true,identicalLODAndSubmittedTrianglesAndDraws:true,noAssetOrCollisionChanges:true,fallback:true,hardwareFPS:'not tested'}));
 cedar.dispose();net.dispose();hwy.dispose();
}finally{await server.close();}

