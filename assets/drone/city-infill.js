import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import infillUrl from './infill/infill.glb?url';
import towerUrl from './infill/east-bank-towers.glb.bin?url';
import EAST_BANK_TOWERS from './infill/east-bank-tower-bounds.json';
import {INFILL_MODELS} from './infill-layout.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {CITY_CHUNK_METRES,STREAM_BUDGETS,streamBudget,altitudeDetail} from './streaming-policy.js';

// Real model transforms stay invariant. 60m chunks select candidates cheaply;
// near detail is independently limited by player distance, altitude and budget.
export const INFILL_BUCKET_METRES=CITY_CHUNK_METRES;
export const INFILL_CULL_PROFILES=STREAM_BUDGETS;
export const CITY_INFILL_MODELS={...INFILL_MODELS,...EAST_BANK_TOWERS};
const kitFor=p=>p.kit==='east-bank-towers'?'east-bank-towers':'original-infill';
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
export function selectInfillBuckets(buckets,camera,tier='high'){
 if(!camera?.isCamera)return buckets;
 const p=streamBudget(tier);camera.updateWorldMatrix(true,false);camera.getWorldPosition(eye);viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(viewProjection);
 return buckets.filter(b=>b.bounds.distanceToPoint(eye)<=p.proxyRadius&&(frustum.intersectsBox(expanded.copy(b.bounds).expandByScalar(p.padding))||(p.shadowRadius>0&&b.bounds.distanceToPoint(eye)<=p.shadowRadius)));
}
const horizontalBoxDistance=(p,b)=>Math.hypot(Math.max(b.min.x-p.x,0,p.x-b.max.x),Math.max(b.min.z-p.z,0,p.z-b.max.z));
export function selectInfillLOD(grid,placements,camera,tier='low',{player=null,height=null}={}){
 if(!camera?.isCamera){const ids=placements.map((_,i)=>i);return{buckets:grid.buckets,visible:ids,detail:ids,proxy:[],radius:Infinity,cap:placements.length};}
 const p=streamBudget(tier),picked=selectInfillBuckets(grid.buckets,camera,tier);
 const c=camera.getWorldPosition(eye),origin=player||{x:c.x,y:c.y,z:c.z},heightAbove=height??Math.max(0,origin.y),budget=altitudeDetail(tier,heightAbove,{walking:!!player?.walking});
 const visible=new Set(picked.flatMap(b=>b.indices).filter(i=>{const box=grid.placementBounds[i];return box.distanceToPoint(c)<=p.proxyRadius&&(frustum.intersectsBox(expanded.copy(box).expandByScalar(p.padding))||(p.shadowRadius>0&&box.distanceToPoint(c)<=p.shadowRadius));}));
 // A tiny mandatory neighborhood survives a quick camera swing while offscreen
 // distant chunks do not consume the detailed geometry budget.
 if(budget.cap)for(let i=0;i<grid.placementBounds.length;i++)if(horizontalBoxDistance(origin,grid.placementBounds[i])<11)visible.add(i);
 const near=[...visible].map(i=>({i,d:horizontalBoxDistance(origin,grid.placementBounds[i])})).filter(v=>v.d<=budget.radius&&budget.cap>0).sort((a,b)=>a.d-b.d||a.i-b.i).slice(0,budget.cap);
 const detail=near.map(v=>v.i),set=new Set(detail),active=[...visible].sort((a,b)=>a-b);
 return{buckets:picked,visible:active,detail,proxy:active.filter(i=>!set.has(i)),radius:budget.radius,cap:budget.cap};
}
// Cheap roof/profile/window-band silhouettes derived from actual model envelopes.
// Every vertex stays inside the source model's measured local bounds and receives
// the exact placement yaw + per-axis scale. They never become new colliders.
const MODEL_TINT={
 InfillTownhouse:'#e5dbcb',InfillHaveli:'#d5bc92',InfillGallery:'#9ba8a9',InfillScreenOffice:'#a29e84',InfillTerrace:'#c6957e',InfillDecoCafe:'#c4a483',InfillHeritage:'#b7a08c',InfillStudio:'#9ba5a3',InfillOffice:'#829b9f',InfillBalcony:'#d0ba99',
 EastBankResidential:'#97a6a4',EastBankOffice:'#6e9d9b',EastBankTerraced:'#acb0a2',EastBankCrown:'#8faaa6'
};
function proxyGeometry(name){
 const model=CITY_INFILL_MODELS[name],a=model.min,b=model.max,w=b[0]-a[0],h=b[1]-a[1],d=b[2]-a[2],cx=(a[0]+b[0])/2,cz=(a[2]+b[2])/2,parts=[];
 const tint=new T.Color(MODEL_TINT[name]||'#a8a39c'),windowColor=new T.Color('#52696c'),roof=tint.clone().multiplyScalar(.85);
 function colored(g,color){const n=g.attributes.position.count,colors=new Float32Array(n*3);for(let i=0;i<n;i++){const c=color.clone();if(g.attributes.normal)c.multiplyScalar(g.attributes.normal.getY(i)>.7?1.10:g.attributes.normal.getX(i)>.7?.93:1);colors.set([c.r,c.g,c.b],3*i)}g.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(g);}
 const high=name.startsWith('EastBank'),cap=high?.10:.09,bodyH=h*(1-cap);
 const body=new T.BoxGeometry(w,bodyH,d);body.translate(cx,a[1]+bodyH/2,cz);colored(body,tint);
 const upper=new T.BoxGeometry(w*(high?.75:.86),h*cap,d*(high?.74:.83));upper.translate(cx,b[1]-h*cap/2,cz);colored(upper,roof);
 // Four-sided facade banding, no expensive windows/planters or asset-specific decals.
 const rows=high?5:3,eps=.001;
 for(let j=0;j<rows;j++){const yy=a[1]+bodyH*(.23+.61*(j+.5)/rows),hh=bodyH/(rows*3.5);
  for(const s of [-1,1]){
   const zBand=new T.PlaneGeometry(w*.80,hh);if(s<0)zBand.rotateY(Math.PI);zBand.translate(cx,yy,s>0?b[2]-eps:a[2]+eps);colored(zBand,windowColor);
   const xBand=new T.PlaneGeometry(d*.78,hh);xBand.rotateY(s*Math.PI/2);xBand.translate(s>0?b[0]-eps:a[0]+eps,yy,cz);colored(xBand,windowColor);
  }
 }
 // Vertex layers within the exact outer envelope; move the matching body wall
 // fractionally inward so the colored bands stay visible without protruding.
 for(let i=0;i<parts[0].attributes.position.count;i++){const p=parts[0].attributes.position,x=p.getX(i),z=p.getZ(i);p.setXYZ(i,cx+(x-cx)*.998,p.getY(i),cz+(z-cz)*.998);}
 const nonIndexed=parts.map(x=>x.index?x.toNonIndexed():x),g=mergeGeometries(nonIndexed,false);new Set([...parts,...nonIndexed]).forEach(x=>x.dispose());g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function disposeSource(source){const g=new Set(),m=new Set(),t=new Set();source?.traverse(o=>{if(!o.isMesh)return;g.add(o.geometry);for(const material of [].concat(o.material)){m.add(material);for(const v of Object.values(material))if(v?.isTexture)t.add(v)}});g.forEach(o=>o.dispose());m.forEach(o=>o.dispose());t.forEach(o=>{o.source?.data?.close?.();o.dispose()})}
async function loadTowerAsset(){
 const r=await fetch(towerUrl);if(!r.ok)throw Error('East bank tower kit unavailable');
 const data=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 return new GLTFLoader().parseAsync(data,'');
}
export function createCityInfill(scene,placements,lite,{load=null,loadTower=null,cellSize=INFILL_BUCKET_METRES,deferKits=false}={}){
 const root=new T.Group();root.name='original-citywide-infill';scene.add(root);
 let closed=false,tier=lite?'low':'high',lastCamera=null,lastContext={},lastSelection=null;
 const sources=new Map(),loading=new Map(),failed=new Set(),batches=[],proxies=[],slot=new Map(),grid=buildInfillBuckets(placements,cellSize),{buckets,placementMatrices}=grid;
 for(let i=0;i<placements.length;i++){const p=placements[i];if(!slot.has(p.model))slot.set(p.model,{kit:kitFor(p),indices:[]});slot.get(p.model).indices.push(i)}
 const stat={buildings:placements.length,buckets:buckets.length,instancedMeshes:0,proxyMeshes:0,totalTriangles:0,activeBuckets:0,activeBuildings:0,fullDetailBuildings:0,proxyBuildings:0,detailBudget:0,detailRadius:0,activeTriangles:0,activeDetailedTriangles:0,activeProxyTriangles:0,activeMeshes:0,matrixUpdates:0,loadedKits:[],requestedKits:[],failedKits:[]};
 Object.assign(root.userData,stat);
 const proxyMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.86,metalness:0,side:T.FrontSide});
 for(const [name,{indices}] of slot){const geometry=proxyGeometry(name),mesh=new T.InstancedMesh(geometry,proxyMaterial,indices.length);mesh.name='infill-silhouette-'+name;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);mesh.userData.proxyLOD=true;mesh.userData.allPlacementIndices=indices;mesh.userData.placementIndices=[];mesh.count=0;mesh.visible=false;root.add(mesh);proxies.push({mesh,indices,triangles:geometry.attributes.position.count/3,matrices:indices.map(i=>placementMatrices[i])});}
 stat.proxyMeshes=proxies.length;
 function apply(batch,allowed){let n=0;const ids=[];for(let i=0;i<batch.indices.length;i++){const id=batch.indices[i];if(!allowed.has(id))continue;batch.mesh.setMatrixAt(n++,batch.matrices[i]);ids.push(id)}
  batch.mesh.count=n;batch.mesh.visible=n>0;batch.mesh.userData.placementIndices=ids;
  if(n){batch.mesh.instanceMatrix.clearUpdateRanges();batch.mesh.instanceMatrix.addUpdateRange(0,n*16);batch.mesh.instanceMatrix.needsUpdate=true;}return n;
 }
 function select(camera=lastCamera,context=lastContext,allowRequests=true){
  if(closed)return;
  const selection=selectInfillLOD(grid,placements,camera,tier,context),visible=new Set(selection.visible),detail=new Set(selection.detail.filter(i=>sources.has(kitFor(placements[i])))),proxy=new Set(selection.visible.filter(i=>!detail.has(i)));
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
 function setTier(next){if(!STREAM_BUDGETS[next]||next===tier)return;tier=next;for(const b of batches)b.mesh.castShadow=tier!=='low';lastSelection=null;select()}
 function requestKit(kit){
  if(closed||failed.has(kit))return Promise.resolve(false);if(sources.has(kit))return Promise.resolve(true);if(loading.has(kit))return loading.get(kit);
  stat.requestedKits.push(kit);Object.assign(root.userData,stat);
  const promise=Promise.resolve().then(()=>kit==='east-bank-towers'?(loadTower?loadTower():loadTowerAsset()):(load?load():fetch(infillUrl).then(r=>{if(!r.ok)throw Error('Citywide facade kit unavailable');return r.arrayBuffer()}).then(data=>new GLTFLoader().parseAsync(data,'')))).then(asset=>{
   const source=asset.scene||asset;if(closed){disposeSource(source);return false}source.updateMatrixWorld(true);const inv=source.matrixWorld.clone().invert(),created=[];
   try{
    for(const [name,v] of slot)if(v.kit===kit&&(!source.getObjectByName(name)||!CITY_INFILL_MODELS[name]))throw Error('Missing original facade '+name);
    for(const [name,{kit:assetKit,indices}] of slot){if(assetKit!==kit)continue;source.getObjectByName(name).traverse(node=>{if(!node.isMesh)return;const relative=inv.clone().multiply(node.matrixWorld),mesh=new T.InstancedMesh(node.geometry,node.material,indices.length);mesh.name='infill-'+name;mesh.castShadow=tier!=='low';mesh.receiveShadow=true;mesh.frustumCulled=false;mesh.matrixAutoUpdate=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);const matrices=indices.map(i=>placementMatrices[i].clone().multiply(relative)),triangles=(node.geometry.index?.count??node.geometry.attributes.position.count)/3;
     mesh.count=0;mesh.visible=false;mesh.userData.allPlacementIndices=indices;mesh.userData.placementIndices=[];mesh.userData.assetKit=kit;created.push({mesh,triangles,indices,matrices});});}
    sources.set(kit,source);for(const b of created){root.add(b.mesh);batches.push(b);stat.totalTriangles+=b.triangles*b.indices.length}
    stat.instancedMeshes=batches.length;stat.loadedKits=[...sources.keys()];lastSelection=null;select(lastCamera,lastContext,false);return true;
   }catch(err){created.forEach(b=>b.mesh.dispose());disposeSource(source);throw err}
  }).catch(e=>{if(!closed)console.warn('City chunk original model fallback:',e?.message);failed.add(kit);stat.failedKits=[...failed];return false}).finally(()=>loading.delete(kit));
  loading.set(kit,promise);return promise;
 }
 const kits=[...new Set([...slot.values()].map(v=>v.kit))];let allReady=null;
 function readyAll(){return allReady??=(Promise.all(kits.map(requestKit)).then(r=>r.every(Boolean)))}
 select(null,{},false);
 if(!deferKits)readyAll();
 return{root,get ready(){return readyAll()},stats:stat,buckets,placementBounds:grid.placementBounds,update(camera,nextTier=tier,context={}){if(closed)return;lastCamera=camera||lastCamera;lastContext=context;if(STREAM_BUDGETS[nextTier]&&nextTier!==tier)setTier(nextTier);else select(lastCamera,lastContext)},setTier,
  // Original geometry remains inspectable, independent of which instances are submitted.
  forEachPlacementMesh(fn){for(const b of batches)fn(b.mesh,b.indices,b.matrices)},
  dispose(){if(closed)return;closed=true;root.removeFromParent();for(const b of batches){b.mesh.removeFromParent();b.mesh.dispose()}for(const p of proxies){p.mesh.removeFromParent();p.mesh.geometry.dispose();p.mesh.dispose()}proxyMaterial.dispose();for(const s of sources.values())disposeSource(s);sources.clear();batches.length=0;proxies.length=0}};
}
