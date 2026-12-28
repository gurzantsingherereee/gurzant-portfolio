import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import infillUrl from './infill/infill.glb?url';
import towerUrl from './infill/east-bank-towers.glb.bin?url';
import EAST_BANK_TOWERS from './infill/east-bank-tower-bounds.json';
import {INFILL_MODELS} from './infill-layout.js';

// A 56m grid gives coarse spatial rejection without multiplying draw calls by
// the 23–28 material primitives in every authored building. Each primitive still
// uses exactly one InstancedMesh, but only the matrices from selected spatial
// buckets are uploaded. Original geometry, materials, UVs and hierarchy remain intact.
export const INFILL_BUCKET_METRES=56;
export const INFILL_CULL_PROFILES={
 high:{padding:12,shadowRadius:70,detailRadius:190},medium:{padding:10,shadowRadius:50,detailRadius:130},low:{padding:8,shadowRadius:0,detailRadius:90}
};
const SMALL_PLANTER_MATERIALS=new Set(['pot','soil','leaves','leaves-light','leaves-dark']);
export const CITY_INFILL_MODELS={...INFILL_MODELS,...EAST_BANK_TOWERS};
const kitFor=p=>p.kit==='east-bank-towers'?'east-bank-towers':'original-infill';
const modelFor=p=>kitFor(p)==='east-bank-towers'?EAST_BANK_TOWERS[p.model]:INFILL_MODELS[p.model];
const scaleFor=p=>[p.sx??p.scale,p.sy??p.scale,p.sz??p.scale];
const pos=new T.Vector3(),quat=new T.Quaternion(),scale=new T.Vector3(),axis=new T.Vector3(0,1,0);
function matrixFor(p){return new T.Matrix4().compose(pos.set(p.x,p.y,p.z),quat.setFromAxisAngle(axis,p.yaw),scale.set(...scaleFor(p)))}
export function buildInfillBuckets(placements,cellSize=INFILL_BUCKET_METRES){
 if(!Number.isFinite(cellSize)||cellSize<=0)throw Error('Invalid infill bucket size');
 const buckets=new Map(),matrices=[];
 for(let i=0;i<placements.length;i++){
  const p=placements[i],model=modelFor(p),dims=scaleFor(p);if(!model||![p.x,p.y,p.z,p.yaw,...dims].every(Number.isFinite)||dims.some(x=>x<=0))throw Error('Invalid original facade placement '+i);
  const m=matrixFor(p);matrices.push(m);
  const x=Math.floor((p.lotX??p.x)/cellSize),z=Math.floor((p.lotZ??p.z)/cellSize),id=x+','+z;
  if(!buckets.has(id))buckets.set(id,{id,indices:[],bounds:new T.Box3()});
  const b=buckets.get(id),box=new T.Box3(new T.Vector3(...model.min),new T.Vector3(...model.max)).applyMatrix4(m);b.indices.push(i);b.bounds.union(box);
 }
 return{buckets:[...buckets.values()],placementMatrices:matrices};
}
const frustum=new T.Frustum(),viewProjection=new T.Matrix4(),expanded=new T.Box3(),eye=new T.Vector3();
export function selectInfillBuckets(buckets,camera,tier='high'){
 if(!camera?.isCamera)return buckets;
 const profile=INFILL_CULL_PROFILES[tier]||INFILL_CULL_PROFILES.low;
 camera.updateWorldMatrix(true,false);camera.getWorldPosition(eye);viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(viewProjection);
 // Keep off-camera buildings which can contribute to a nearby shadow map;
 // padded edge bounds prevent pop-in when the camera rotates quickly.
 return buckets.filter(b=>frustum.intersectsBox(expanded.copy(b.bounds).expandByScalar(profile.padding))||(profile.shadowRadius>0&&b.bounds.distanceToPoint(eye)<=profile.shadowRadius));
}
function disposeSource(source){const g=new Set(),m=new Set(),t=new Set();source?.traverse(o=>{if(!o.isMesh)return;g.add(o.geometry);for(const material of [].concat(o.material)){m.add(material);for(const v of Object.values(material))if(v?.isTexture)t.add(v)}});g.forEach(o=>o.dispose());m.forEach(o=>o.dispose());t.forEach(o=>{o.source?.data?.close?.();o.dispose()})}
async function loadTowerAsset(){
 const r=await fetch(towerUrl);if(!r.ok)throw Error('East bank tower kit unavailable');
 const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 return new GLTFLoader().parseAsync(data,'');
}
export function createCityInfill(scene,placements,lite,{load=null,loadTower=null,cellSize=INFILL_BUCKET_METRES}={}){
 const root=new T.Group();root.name='original-citywide-infill';scene.add(root);
 let closed=false,tier=lite?'low':'high',lastCamera=null,lastSelection=null,loaded=false;
 const sources=new Map(),batches=[],slot=new Map(),{buckets,placementMatrices}=buildInfillBuckets(placements,cellSize);
 for(let i=0;i<placements.length;i++){const p=placements[i];if(!slot.has(p.model))slot.set(p.model,{kit:kitFor(p),indices:[]});slot.get(p.model).indices.push(i)}
 const stat={buildings:placements.length,buckets:buckets.length,instancedMeshes:0,totalTriangles:0,activeBuckets:0,activeBuildings:0,fullDetailBuildings:0,activeTriangles:0,activeMeshes:0,matrixUpdates:0};
 Object.assign(root.userData,stat);
 function select(camera=lastCamera){
  if(!loaded||closed)return;
  const picked=selectInfillBuckets(buckets,camera,tier);
  // Far LOD excludes only entire small planter groups (leaves + pot + soil);
  // the original detailed architecture, sign, trim, glazing and façade stay intact.
  const cameraEye=camera?.isCamera?camera.getWorldPosition(eye):null;
  const detail=cameraEye?picked.filter(b=>b.bounds.distanceToPoint(cameraEye)<=INFILL_CULL_PROFILES[tier].detailRadius):picked;
  const key=picked.map(b=>b.id).join('|')+';'+detail.map(b=>b.id).join('|');
  if(key===lastSelection)return;lastSelection=key;
  const active=new Set(picked.flatMap(b=>b.indices)),fullDetail=new Set(detail.flatMap(b=>b.indices));let tris=0,meshCount=0;
  for(const b of batches){
   const ids=[];let n=0;
   for(let i=0;i<b.indices.length;i++){const id=b.indices[i];if(!active.has(id)||(b.planter&&!fullDetail.has(id)))continue;b.mesh.setMatrixAt(n++,b.matrices[i]);ids.push(id)}
   b.mesh.count=n;b.mesh.visible=n>0;b.mesh.userData.placementIndices=ids;
   if(n){b.mesh.instanceMatrix.clearUpdateRanges();b.mesh.instanceMatrix.addUpdateRange(0,n*16);b.mesh.instanceMatrix.needsUpdate=true;meshCount++}
   tris+=n*b.triangles;
  }
  Object.assign(stat,{activeBuckets:picked.length,activeBuildings:active.size,fullDetailBuildings:fullDetail.size,activeTriangles:tris,activeMeshes:meshCount,matrixUpdates:stat.matrixUpdates+1});
  Object.assign(root.userData,stat);
 }
 function setTier(next){if(!INFILL_CULL_PROFILES[next]||next===tier)return;tier=next;for(const b of batches)b.mesh.castShadow=tier!=='low';lastSelection=null;select()}
 // Request only assets with placements. Wait for both successful and failed
 // loads so a partially decoded source is always disposed on fallback/Exit.
 const kits=[...new Set([...slot.values()].map(v=>v.kit))];
 const ready=Promise.allSettled(kits.map(kit=>Promise.resolve().then(()=>{
  if(kit==='east-bank-towers')return loadTower?loadTower():loadTowerAsset();
  return load?load():fetch(infillUrl).then(r=>{if(!r.ok)throw Error('Citywide facade kit unavailable');return r.arrayBuffer()}).then(data=>new GLTFLoader().parseAsync(data,''));
 }))).then(results=>{
  for(let i=0;i<results.length;i++)if(results[i].status==='fulfilled'){const asset=results[i].value,s=asset.scene||asset;sources.set(kits[i],s)}
  if(closed){for(const s of sources.values())disposeSource(s);sources.clear();return false}
  const failure=results.find(v=>v.status==='rejected');if(failure)throw failure.reason;
  const inverseRoots=new Map();for(const [kit,s] of sources){s.updateMatrixWorld(true);inverseRoots.set(kit,s.matrixWorld.clone().invert())}
  // Validate every referenced root before mounting anything; keep legacy fallback
  // visible when either kit is missing rather than partially replacing landmarks.
  for(const [name,{kit}] of slot)if(!sources.get(kit)?.getObjectByName(name)||!CITY_INFILL_MODELS[name])throw Error('Missing original facade '+name);
  for(const [name,{kit,indices}] of slot){
   const source=sources.get(kit),obj=source.getObjectByName(name),inv=inverseRoots.get(kit);
   obj.traverse(node=>{if(!node.isMesh)return;const relative=inv.clone().multiply(node.matrixWorld);
    const mesh=new T.InstancedMesh(node.geometry,node.material,indices.length);mesh.name='infill-'+name;mesh.castShadow=tier!=='low';mesh.receiveShadow=true;
    mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    const matrices=indices.map(i=>placementMatrices[i].clone().multiply(relative));
    const triangles=(node.geometry.index?.count??node.geometry.attributes.position.count)/3;
    mesh.count=0;mesh.visible=false;mesh.userData.allPlacementIndices=indices;mesh.userData.placementIndices=[];mesh.userData.assetKit=kit;
    root.add(mesh);batches.push({mesh,triangles,indices,matrices,planter:SMALL_PLANTER_MATERIALS.has(node.material.name)});stat.totalTriangles+=triangles*indices.length;
   });
  }
  loaded=true;stat.instancedMeshes=batches.length;stat.loadedKits=kits;select();return true;
 }).catch(e=>{if(!closed)console.warn('Citywide original infill fallback:',e?.message);for(const b of batches){b.mesh.removeFromParent();b.mesh.dispose()}batches.length=0;for(const s of sources.values())disposeSource(s);sources.clear();loaded=false;return false});
 return{root,ready,stats:stat,buckets,update(camera,nextTier=tier){if(closed)return;lastCamera=camera||lastCamera;if(INFILL_CULL_PROFILES[nextTier]&&nextTier!==tier)setTier(nextTier);else select(lastCamera)},setTier,
  // Full source matrices remain available for placement/collision QA regardless of
  // current draw selection; off-camera objects still occupy their real footprints.
  forEachPlacementMesh(fn){for(const b of batches)fn(b.mesh,b.indices,b.matrices)},
  dispose(){if(closed)return;closed=true;root.removeFromParent();for(const b of batches){b.mesh.removeFromParent();b.mesh.dispose()}batches.length=0;for(const s of sources.values())disposeSource(s);sources.clear();loaded=false}};
}
