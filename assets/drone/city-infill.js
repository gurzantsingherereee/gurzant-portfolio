import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {fetchGLB} from './asset-transport.js';
import infillGzip from './infill-transport-url.js';
import infillUrl from './infill/infill.glb?url';
import towerUrl from './infill/east-bank-towers.glb.bin?url';
import EAST_BANK_TOWERS from './infill/east-bank-tower-bounds.json';
import {INFILL_MODELS} from './infill-layout.js';
import {createInfillProxyGeometry,createInfillProxyMaterial,INFILL_PROXY_ATLAS_BYTES,INFILL_PROXY_GPU_MIP_BYTES,INFILL_PROXY_FALLBACK_BYTES,INFILL_PROXY_FALLBACK_GPU_MIP_BYTES} from './infill-proxy.js';
import {cedarPhotoAssetPool,createCedarPhotoKit} from './cedar-real-style.js';
import {createFacadeMaterialKit} from './facade-materials.js';
import {createOriginalInfillAssetPool} from './infill-asset-pool.js';
import {CITY_CHUNK_METRES,STREAM_BUDGETS,streamBudget,altitudeDetail} from './streaming-policy.js';

// Real model transforms stay invariant. 60m chunks select candidates cheaply;
// near detail is independently limited by player distance, altitude and budget.
export const INFILL_BUCKET_METRES=CITY_CHUNK_METRES;
export const INFILL_CULL_PROFILES=STREAM_BUDGETS;
export const CITY_INFILL_MODELS={...INFILL_MODELS,...EAST_BANK_TOWERS};
const kitFor=p=>p.appearance==='cedar-real'?'cedar-real':p.kit==='east-bank-towers'?'east-bank-towers':'original-infill';
const modelFor=p=>kitFor(p)==='east-bank-towers'?EAST_BANK_TOWERS[p.model]:INFILL_MODELS[p.model];
const scaleFor=p=>[p.sx??p.scale,p.sy??p.scale,p.sz??p.scale];
const pos=new T.Vector3(),quat=new T.Quaternion(),scale=new T.Vector3(),axis=new T.Vector3(0,1,0);
function matrixFor(p){return new T.Matrix4().compose(pos.set(p.x,p.y,p.z),quat.setFromAxisAngle(axis,p.yaw),scale.set(...scaleFor(p)))}
export function buildInfillBuckets(placements,cellSize=INFILL_BUCKET_METRES){
 if(!Number.isFinite(cellSize)||cellSize<=0)throw Error('Invalid infill bucket size');
 const buckets=new Map(),matrices=[],placementBounds=[];
 for(let i=0;i<placements.length;i++){
  const p=placements[i],model=modelFor(p),dims=scaleFor(p);if(!model||![p.x,p.y,p.z,p.yaw,...dims].every(Number.isFinite)||dims.some(x=>x<=0))throw Error('Invalid original facade placement '+i);
  const m=matrixFor(p);matrices.push(m);
  const x=Math.floor((p.lotX??p.x)/cellSize),z=Math.floor((p.lotZ??p.z)/cellSize),id=x+','+z;
  if(!buckets.has(id))buckets.set(id,{id,indices:[],bounds:new T.Box3()});
  const b=buckets.get(id),box=new T.Box3(new T.Vector3(...model.min),new T.Vector3(...model.max)).applyMatrix4(m);placementBounds.push(box);b.indices.push(i);b.bounds.union(box);
 }
 return{buckets:[...buckets.values()],placementMatrices:matrices,placementBounds};
}
const frustum=new T.Frustum(),viewProjection=new T.Matrix4(),expanded=new T.Box3(),eye=new T.Vector3();
export function selectInfillBuckets(buckets,camera,tier='high',{farCity=false}={}){
 if(!camera?.isCamera)return buckets;
 const p=streamBudget(tier);camera.updateWorldMatrix(true,false);camera.getWorldPosition(eye);viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(viewProjection);
 const radius=farCity?Math.min(4000,camera.far+32):p.proxyRadius;
 return buckets.filter(b=>b.bounds.distanceToPoint(eye)<=radius&&(frustum.intersectsBox(expanded.copy(b.bounds).expandByScalar(p.padding))||(!farCity&&p.shadowRadius>0&&b.bounds.distanceToPoint(eye)<=p.shadowRadius)));
}
const horizontalBoxDistance=(p,b)=>Math.hypot(Math.max(b.min.x-p.x,0,p.x-b.max.x),Math.max(b.min.z-p.z,0,p.z-b.max.z));
export function selectInfillLOD(grid,placements,camera,tier='low',{player=null,height=null,farCity=false}={}){
 if(!camera?.isCamera){const ids=placements.map((_,i)=>i);return{buckets:grid.buckets,visible:ids,detail:ids,proxy:[],radius:Infinity,cap:placements.length};}
 const p=streamBudget(tier),picked=selectInfillBuckets(grid.buckets,camera,tier,{farCity});
 const c=camera.getWorldPosition(eye),origin=player||{x:c.x,y:c.y,z:c.z},heightAbove=height??Math.max(0,origin.y),budget=farCity?{radius:0,cap:0}:altitudeDetail(tier,heightAbove,{walking:!!player?.walking});
 const radius=farCity?Math.min(4000,camera.far+32):p.proxyRadius;
 const visible=new Set(picked.flatMap(b=>b.indices).filter(i=>{const box=grid.placementBounds[i];return box.distanceToPoint(c)<=radius&&(frustum.intersectsBox(expanded.copy(box).expandByScalar(p.padding))||(!farCity&&p.shadowRadius>0&&box.distanceToPoint(c)<=p.shadowRadius));}));
 // A tiny mandatory neighborhood survives a quick camera swing while offscreen
 // distant chunks do not consume the detailed geometry budget.
 if(budget.cap)for(let i=0;i<grid.placementBounds.length;i++)if(horizontalBoxDistance(origin,grid.placementBounds[i])<11)visible.add(i);
 const near=[...visible].map(i=>({i,d:horizontalBoxDistance(origin,grid.placementBounds[i])})).filter(v=>v.d<=budget.radius&&budget.cap>0).sort((a,b)=>a.d-b.d||a.i-b.i).slice(0,budget.cap);
 const detail=near.map(v=>v.i),set=new Set(detail),active=[...visible].sort((a,b)=>a-b);
 return{buckets:picked,visible:active,detail,proxy:active.filter(i=>!set.has(i)),radius:budget.radius,cap:budget.cap};
}
function disposeSource(source){const g=new Set(),m=new Set(),t=new Set();source?.traverse(o=>{if(!o.isMesh)return;g.add(o.geometry);for(const material of [].concat(o.material)){m.add(material);for(const v of Object.values(material))if(v?.isTexture&&!v.userData?.airFacadeAtlas)t.add(v)}});g.forEach(o=>o.dispose());m.forEach(o=>o.dispose());t.forEach(o=>{o.source?.data?.close?.();o.dispose()})}
async function loadTowerAsset(){
 const data=await fetchGLB(towerUrl);
 return new GLTFLoader().parseAsync(data,'');
}
const originalInfillAssetPool=createOriginalInfillAssetPool(()=>fetchGLB([infillGzip,infillUrl]).then(data=>new GLTFLoader().parseAsync(data,'')));
export const originalInfillPoolStats=()=>originalInfillAssetPool.stats();
export function createCityInfill(scene,placements,lite,{load=null,loadTower=null,loadCedarReal=null,originalAssetPool=originalInfillAssetPool,cedarAssetPool=cedarPhotoAssetPool,cellSize=INFILL_BUCKET_METRES,deferKits=false,selectionPolicy=null,registerDetailedBatch=null}={}){
 const root=new T.Group();root.name='original-citywide-infill';scene.add(root);
 let closed=false,tier=lite?'low':'high',lastCamera=null,lastContext={},lastSelection=null;
 const facadeKits=new Map(),sources=new Map(),leases=new Map(),loading=new Map(),failed=new Set(),batches=[],proxies=[],slot=new Map(),grid=buildInfillBuckets(placements,cellSize),{buckets,placementMatrices}=grid;
 for(let i=0;i<placements.length;i++){const p=placements[i];const key=kitFor(p)+':'+p.model;if(!slot.has(key))slot.set(key,{name:p.model,kit:kitFor(p),indices:[]});slot.get(key).indices.push(i)}
 const stat={buildings:placements.length,buckets:buckets.length,instancedMeshes:0,proxyMeshes:0,totalTriangles:0,activeBuckets:0,activeBuildings:0,fullDetailBuildings:0,proxyBuildings:0,detailBudget:0,detailRadius:0,activeTriangles:0,activeDetailedTriangles:0,activeProxyTriangles:0,activeMeshes:0,matrixUpdates:0,loadedKits:[],requestedKits:[],failedKits:[]};
 Object.assign(root.userData,stat);
 const proxyStyle=createInfillProxyMaterial(),proxyMaterial=proxyStyle.material;
 stat.proxyTextureBytes=INFILL_PROXY_ATLAS_BYTES;stat.proxyMipmappedGPUBytes=INFILL_PROXY_GPU_MIP_BYTES;stat.proxyFallbackTextureBytes=INFILL_PROXY_FALLBACK_BYTES;stat.proxyFallbackMipmappedGPUBytes=INFILL_PROXY_FALLBACK_GPU_MIP_BYTES;
 for(const {name,indices} of slot.values()){const geometry=createInfillProxyGeometry(name,CITY_INFILL_MODELS[name]),mesh=new T.InstancedMesh(geometry,proxyMaterial,indices.length);mesh.name='infill-silhouette-'+name;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.userData.proxyLOD=true;mesh.userData.allPlacementIndices=indices;mesh.userData.placementIndices=[];mesh.count=0;mesh.visible=false;root.add(mesh);proxies.push({mesh,indices,triangles:geometry.attributes.position.count/3,matrices:indices.map(i=>placementMatrices[i])});}
 stat.proxyMeshes=proxies.length;
 function apply(batch,allowed){let n=0;const ids=[];for(let i=0;i<batch.indices.length;i++){const id=batch.indices[i];if(!allowed.has(id))continue;batch.mesh.setMatrixAt(n++,batch.matrices[i]);ids.push(id)}
  batch.mesh.count=n;batch.mesh.visible=n>0;batch.mesh.userData.placementIndices=ids;
  if(n){batch.mesh.instanceMatrix.clearUpdateRanges();batch.mesh.instanceMatrix.addUpdateRange(0,n*16);batch.mesh.instanceMatrix.needsUpdate=true;}return n;
 }
 function select(camera=lastCamera,context=lastContext,allowRequests=true){
  if(closed)return;
  const baseSelection=selectInfillLOD(grid,placements,camera,tier,context),selection=selectionPolicy?.(baseSelection,{grid,placements,camera,tier,context})??baseSelection,visible=new Set(selection.visible),detail=new Set(selection.detail.filter(i=>sources.has(kitFor(placements[i])))),proxy=new Set(selection.visible.filter(i=>!detail.has(i)));
  stat.detailBudget=selection.cap;stat.detailRadius=selection.radius;root.userData.detailBudget=selection.cap;root.userData.detailRadius=selection.radius;
  const key=selection.visible.join(',')+';'+[...detail].join(',')+';'+tier;
  if(key!==lastSelection){lastSelection=key;let dtri=0,ptri=0,draws=0;
   for(const batch of batches){const n=apply(batch,detail);dtri+=n*batch.triangles;if(n)draws++}
   for(const batch of proxies){const n=apply(batch,proxy);ptri+=n*batch.triangles;if(n)draws++}
   Object.assign(stat,{activeBuckets:selection.buckets.length,activeBuildings:visible.size,fullDetailBuildings:detail.size,proxyBuildings:proxy.size,detailBudget:selection.cap,detailRadius:selection.radius,activeDetailedTriangles:dtri,activeProxyTriangles:ptri,activeTriangles:dtri+ptri,activeMeshes:draws,matrixUpdates:stat.matrixUpdates+1});
   Object.assign(root.userData,stat);
  }
  if(allowRequests&&camera?.isCamera){const kits=new Set(selection.detail.map(i=>kitFor(placements[i])));for(const k of kits)requestKit(k)}
 }
 function setTier(next){if(!STREAM_BUDGETS[next]||next===tier)return;tier=next;for(const kit of facadeKits.values())kit.setTier(tier);for(const b of batches)b.mesh.castShadow=tier!=='low';lastSelection=null;select()}
 function releaseLease(kit){const l=leases.get(kit);if(!l)return;leases.delete(kit);l.dispose();}
 function requestKit(kit){
  if(closed||failed.has(kit))return Promise.resolve(false);if(sources.has(kit))return Promise.resolve(true);if(loading.has(kit))return loading.get(kit);
  stat.requestedKits.push(kit);Object.assign(root.userData,stat);
  // Original and photographic kits have distinct shared raw source leases.
  // Explicitly injected loaders and the separate tower kit keep old ownership.
  const lease=kit==='original-infill'&&!load?originalAssetPool.acquire():kit==='cedar-real'&&!loadCedarReal?cedarAssetPool.acquire():null;if(lease)leases.set(kit,lease);
  const promise=Promise.resolve().then(()=>lease?lease.ready:kit==='cedar-real'?loadCedarReal():kit==='east-bank-towers'?(loadTower?loadTower():loadTowerAsset()):load()).then(asset=>{
   const source=asset?.scene||asset;if(closed){if(!lease)disposeSource(source);return false}if(!source)throw Error('Original infill lease closed before mount');
   let facadeKit=null;const created=[];
   try{
    facadeKit=kit==='cedar-real'?createCedarPhotoKit(source,tier,{ownsOriginalMaps:!lease}):createFacadeMaterialKit({tier,ownsOriginalMaps:!lease});if(kit!=='cedar-real')facadeKit.apply(source);facadeKits.set(kit,facadeKit);source.updateMatrixWorld(true);const inv=source.matrixWorld.clone().invert();
    for(const v of slot.values())if(v.kit===kit&&(!source.getObjectByName(v.name)||!CITY_INFILL_MODELS[v.name]))throw Error('Missing original facade '+v.name);
    for(const {name,kit:assetKit,indices} of slot.values()){if(assetKit!==kit)continue;source.getObjectByName(name).traverse(node=>{if(!node.isMesh)return;const relative=inv.clone().multiply(node.matrixWorld),mesh=new T.InstancedMesh(node.geometry,node.material,indices.length);mesh.name='infill-'+name;mesh.castShadow=tier!=='low';mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);const matrices=indices.map(i=>placementMatrices[i].clone().multiply(relative)),triangles=(node.geometry.index?.count??node.geometry.attributes.position.count)/3;
     mesh.count=0;mesh.visible=false;mesh.userData.allPlacementIndices=indices;mesh.userData.placementIndices=[];mesh.userData.assetKit=kit;created.push({mesh,triangles,indices,matrices});});}
    sources.set(kit,source);for(const b of created){root.add(b.mesh);batches.push(b);registerDetailedBatch?.(b.mesh);stat.totalTriangles+=b.triangles*b.indices.length}
    stat.instancedMeshes=batches.length;stat.loadedKits=[...sources.keys()];lastSelection=null;select(lastCamera,lastContext,false);return true;
   }catch(err){created.forEach(b=>b.mesh.dispose());if(lease){facadeKit?.dispose();releaseLease(kit)}else{disposeSource(source);facadeKit?.dispose()}facadeKits.delete(kit);throw err}
  }).catch(e=>{if(lease)releaseLease(kit);if(!closed)console.warn('City chunk original model fallback:',e?.message);failed.add(kit);stat.failedKits=[...failed];return false}).finally(()=>loading.delete(kit));
  loading.set(kit,promise);return promise;
 }
 const kits=[...new Set([...slot.values()].map(v=>v.kit))];let allReady=null;
 function readyAll(){return allReady??=(Promise.all(kits.map(requestKit)).then(r=>r.every(Boolean)))}
 select(null,{},false);
 if(!deferKits)readyAll();
 return{root,proxyAtlasReady:proxyStyle.ready,get proxyAtlasQuality(){return proxyStyle.quality},get ready(){return readyAll()},stats:stat,get facadeMaterials(){return Object.fromEntries([...facadeKits].map(([name,kit])=>[name,kit.stats()]))},buckets,placementBounds:grid.placementBounds,update(camera,nextTier=tier,context={}){if(closed)return;lastCamera=camera||lastCamera;lastContext=context;if(STREAM_BUDGETS[nextTier]&&nextTier!==tier)setTier(nextTier);else select(lastCamera,lastContext)},setTier,
  // Original geometry remains inspectable, independent of which instances are submitted.
  forEachPlacementMesh(fn){for(const b of batches)fn(b.mesh,b.indices,b.matrices)},
  dispose(){if(closed)return;closed=true;root.removeFromParent();for(const b of batches){b.mesh.removeFromParent();b.mesh.dispose()}for(const p of proxies){p.mesh.removeFromParent();p.mesh.geometry.dispose();p.mesh.dispose()}proxyStyle.dispose();for(const [kit,s] of sources){if(leases.has(kit)){facadeKits.get(kit)?.dispose();releaseLease(kit)}else{disposeSource(s);facadeKits.get(kit)?.dispose()}}sources.clear();facadeKits.clear();for(const kit of [...leases.keys()])releaseLease(kit);batches.length=0;proxies.length=0}};
}
