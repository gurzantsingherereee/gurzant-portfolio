// CPU/actual decoded geometry + physical rendered terrain proof. No FPS
// claim; native browser rendering is a separate integration acceptance test.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createServer} from 'vite';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const cache=await fs.mkdtemp(path.join(os.tmpdir(),'capital-architecture-'));
const server=await createServer({root:process.cwd(),configFile:false,cacheDir:cache,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(base,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground});
const network=createCapitalNetwork(scene,{highway}),{plots,profile}=network;assert.equal(network.plans.length,2);
const stream=createContinentalTerrain(scene,{profile,tier:'low'});
let layer=null;
try {
 const {planCapitalArchitecture,createCapitalArchitecture,CAPITAL_ARCH_TRIANGLES,CAPITAL_ARCH_BUDGETS}=await server.ssrLoadModule('/assets/drone/capital-architecture.js');
 const logical=planCapitalArchitecture(plots,profile),repeat=planCapitalArchitecture(plots,profile);
 assert.deepEqual(logical.placements,repeat.placements);
 assert.ok(logical.placements.length>=45,JSON.stringify(logical.skipped));
 assert.ok(new Set(logical.placements.map(p=>p.model)).size>=7);
 assert.equal(logical.placements.length+logical.skipped.length,plots.length);
 const overlap=(a,b)=>a.minX<b.maxX+.59&&a.maxX>b.minX-.59&&a.minZ<b.maxZ+.59&&a.maxZ>b.minZ-.59;
 const types=new Set(logical.placements.map(p=>p.model));
 const old=logical.placements.filter(p=>p.id.startsWith('north-quarter-')),east=logical.placements.filter(p=>p.id.startsWith('east-gardens-'));assert(old.length>=25&&east.length>=20);assert(new Set(east.map(p=>p.model)).size>=7);assert.equal(new Set(logical.placements.map(p=>p.id)).size,logical.placements.length);
 const sourceBytes=await fs.readFile('assets/drone/infill/infill.glb'),towerBytes=await fs.readFile('assets/drone/infill/east-bank-towers.glb.bin');
 const source=await new GLTFLoader().parseAsync(sourceBytes.buffer.slice(sourceBytes.byteOffset,sourceBytes.byteOffset+sourceBytes.byteLength),'');
 const tower=await new GLTFLoader().parseAsync(await new Response(new Blob([towerBytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),'');
 source.scene.updateMatrixWorld(true);tower.scene.updateMatrixWorld(true);
 for(const model of types){
  const obj=(model.startsWith('EastBank')?tower:source).scene.getObjectByName(model);assert.ok(obj,model);
  let count=0;obj.traverse(o=>{if(o.isMesh)count+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});
  assert.equal(count,CAPITAL_ARCH_TRIANGLES[model],model);
 }
 // Compare actual decoded GLB bounds transformed from source matrices
 // against conservative per-building solids, not only declared metadata.
 const q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(),axis=new T.Vector3(0,1,0),mat=new T.Matrix4();
 let sourceMeshBounds=0,groundSamples=0,maxExposedFoundation=0;
 const ray=new T.Raycaster();
 for(let i=0;i<logical.placements.length;i++){
  const p=logical.placements[i],b=logical.colliders[i],f=logical.foundations[i],lot=plots.find(x=>String(x.id)===p.id).bounds;
  assert.ok(b.minX>=lot.minX+.50&&b.maxX<=lot.maxX-.50&&b.minZ>=lot.minZ+.50&&b.maxZ<=lot.maxZ-.50,'actual envelope inside plot '+p.id);
  for(let j=i+1;j<logical.colliders.length;j++)assert.ok(!overlap(b,logical.colliders[j]),'neighbor overlap '+p.id);
  mat.compose(v.set(p.x,p.y,p.z),q.setFromAxisAngle(axis,p.yaw),s.setScalar(p.scale));
  const root=(p.kit?tower:source).scene,inv=root.matrixWorld.clone().invert(),obj=root.getObjectByName(p.model);
  obj.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();const a=o.geometry.boundingBox.clone().applyMatrix4(mat.clone().multiply(inv).multiply(o.matrixWorld));
   assert.ok(a.min.x>=b.minX-.035&&a.max.x<=b.maxX+.035&&a.min.z>=b.minZ-.035&&a.max.z<=b.maxZ+.035&&a.min.y>=b.minY-.035&&a.max.y<=b.maxY+.035,p.id+' '+o.name);sourceMeshBounds++;});
  stream.prepare({x:f.x,y:p.y,z:f.z});stream.update({x:f.x,y:p.y,z:f.z});scene.updateMatrixWorld(true);
  const ground=[];stream.root.traverse(o=>{if(o.isMesh&&o.name==='Continental terrain (sampled physical floor)')ground.push(o)});
  for(let x=b.minX;x<=b.maxX+.001;x=Math.min(x+2,b.maxX)){
   for(let z=b.minZ;z<=b.maxZ+.001;z=Math.min(z+2,b.maxZ)){
    assert.ok(!profile.waterAt(x,z,.1)&&!profile.continentalRoadNear(x,z,.1),p.id+' road/water');
    ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(ground,false)[0];
    assert.ok(hit,p.id+' missing ground');assert.ok(hit.point.y>=f.minY-.04&&hit.point.y<=f.maxY+.04,p.id+' floating/embedded foundation: '+hit.point.y+' vs '+f.minY+', '+f.maxY);
    maxExposedFoundation=Math.max(maxExposedFoundation,f.maxY-hit.point.y);groundSamples++;
    if(z===b.maxZ)break;
   }if(x===b.maxX)break;
  }
 }
 // Exercise lazy creation, exact representation/collision correspondence,
 // all quality tiers, high flight, remote release, and return.
 const cam=new T.PerspectiveCamera(70,16/9,.1,1200),first=east[Math.floor(east.length/2)],p={x:first.lotX,y:first.y+2,z:first.lotZ,walking:true};
 let sourceLoads=0,towerLoads=0;
 layer=createCapitalArchitecture(scene,{profile,plots,plan:logical,tier:'low',
  load:async()=>{sourceLoads++;return new GLTFLoader().parseAsync(sourceBytes.buffer.slice(sourceBytes.byteOffset,sourceBytes.byteOffset+sourceBytes.byteLength),'')},
  loadTower:async()=>{towerLoads++;return new GLTFLoader().parseAsync(await new Response(new Blob([towerBytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(),'')}});
 layer.prepare({x:0,y:6,z:0},cam);assert.equal(layer.stats.loaded,false);assert.equal(layer.stats.active,0);
 cam.position.set(p.x,p.y+4,p.z+5);cam.lookAt(p.x,p.y,p.z-40);cam.updateMatrixWorld(true);
 layer.prepare(p,cam,{heightAboveGround:2});
 assert.equal(layer.stats.loaded,true);assert.ok(layer.stats.active>0);
 assert.ok(layer.nearObstacles(p.x,p.z,3).length,'synchronous original atlas fallback provides visible collision');
 assert.ok(layer.stats.proxy>0);
 assert.equal(await layer.ready,true);
 const park=layer.parkPlan;assert.ok(park.sites.filter(t=>t.kind==='broadleaf').length>=20,JSON.stringify(park.sites));assert.equal(park.districts.length,2);assert(park.districts[1].sites.filter(p=>p.kind==='broadleaf').length>=10);
 for(const t of park.sites){assert.ok(layer.parkGrassAllowed(t.x,t.z));assert.ok(!profile.waterAt(t.x,t.z,t.radius)&&!profile.continentalRoadNear(t.x,t.z,t.radius+1.5));
   for(const b of logical.colliders)assert.ok(Math.hypot(Math.max(b.minX-t.x,0,t.x-b.maxX),Math.max(b.minZ-t.z,0,t.z-b.maxZ))>t.radius);
   stream.prepare(t);stream.update(t);scene.updateMatrixWorld(true);const ground=[];stream.root.traverse(o=>{if(o.isMesh&&o.name==='Continental terrain (sampled physical floor)')ground.push(o)});
   ray.set(new T.Vector3(t.x,2000,t.z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(ground,false)[0];assert.ok(hit&&Math.abs(hit.point.y-t.y)<.12,t.id+' ungrounded park plant');
 }
 const budgets=[];
 for(const tier of ['low','medium','high']){
  layer.setTier(tier);layer.update(p,cam,{heightAboveGround:2});
  const stat=layer.stats;assert.ok(stat.detail<=CAPITAL_ARCH_BUDGETS[tier].detail&&stat.detailTriangles<=CAPITAL_ARCH_BUDGETS[tier].triangles);
  assert.equal(stat.active,stat.detail+stat.proxy);assert.ok(stat.detail>0);
  const visibleIds=new Set();let actualTriangles=0,draws=0;
  layer.root.traverse(o=>{if(!o.isInstancedMesh||!o.visible||o.name.startsWith('forest-'))return;draws++;actualTriangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*o.count;
   for(const i of o.userData.placementIndices||[])visibleIds.add(i);
  });
  assert.equal(visibleIds.size,stat.active);assert.equal(actualTriangles,stat.detailTriangles+stat.proxyTriangles+stat.foundationTriangles);assert.equal(draws,stat.draws);
  for(const a of layer.nearObstacles(p.x,p.z,20))if(logical.colliders.includes(a))assert.ok(visibleIds.has(logical.colliders.indexOf(a)));
  const counter=stat.matrixUpdates;for(let i=0;i<25;i++)layer.update(p,cam,{heightAboveGround:2});
  assert.equal(layer.stats.matrixUpdates,counter,'stationary camera causes no buffer upload');
  budgets.push(stat);
 }
 // A real street-level park view must submit the original geometry, and
 // currently visible woody trunks have exact conservative lower-stem boxes.
 const tree=park.districts[1].sites.find(t=>t.kind==='broadleaf'),parkPlayer={x:tree.x,y:tree.y+1.7,z:tree.z+4,walking:true};
 cam.position.set(parkPlayer.x,parkPlayer.y+.7,parkPlayer.z+4);cam.lookAt(tree.x,tree.y+3,tree.z);cam.updateMatrixWorld(true);
 layer.setTier('low');layer.update(parkPlayer,cam,{heightAboveGround:1.7});
 const parkView={...layer.stats.park};assert.ok(parkView.near>0&&parkView.solidStems>0&&parkView.triangles>0);
 assert.ok(layer.nearObstacles(tree.x,tree.z,1).some(b=>b.id===tree.id+':stem'), 'actual visible tree stem missing');
 layer.setTier('high');
 // Switch to aerial; same textured architecture footprint, no near GLB submission.
 cam.position.set(p.x,p.y+150,p.z+110);cam.lookAt(p.x,p.y,p.z);cam.updateMatrixWorld(true);
 layer.update({...p,walking:false},cam,{heightAboveGround:150});
 assert.equal(layer.stats.detail,0);assert.equal(layer.stats.detailTriangles,0);assert.ok(layer.stats.proxy>0);
 const aerial={...layer.stats};assert.ok(aerial.park.far>0&&aerial.park.near===0&&aerial.park.mid===0);
 layer.prepare({x:-8000,y:100,z:0},cam);assert.equal(layer.stats.loaded,false);assert.equal(layer.nearObstacles(p.x,p.z,999).length,0);
 layer.prepare(p,cam,{heightAboveGround:2});assert.ok(layer.nearObstacles(p.x,p.z,5).length);assert.equal(layer.stats.loads,2);
 layer.dispose();layer=null;assert.ok(!scene.getObjectByName('Streamed original Capital expansion architecture'));
 console.log(JSON.stringify({status:'PASS',plots:plots.length,architecture:logical.placements.length,eastBuildings:east.length,northBuildings:old.length,eastTrees:park.districts[1].sites.filter(p=>p.kind==='broadleaf').length,eastShrubs:park.districts[1].sites.filter(p=>p.kind==='shrub').length,eastModels:[...new Set(east.map(p=>p.model))],models:[...types],skipped:logical.skipped,sourceMeshBounds,groundSamples,maxExposedFoundation,parkSites:park.sites.length,parkView,budgets,aerial,sourceLoads,towerLoads,FPS:'not tested'},null,2));
} finally {layer?.dispose();stream.dispose();network.dispose();highway.dispose();original.dispose();await server.close();await fs.rm(cache,{recursive:true,force:true});}
