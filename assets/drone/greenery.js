import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import tropicalUrl from './greenery/tropical-greenery.glb?url';
import licenseUrl from './greenery/MODELS-AND-LICENSES.md?url';

// Shared single-request, scene-owned GLB source. This module is only loaded by Drone Mode.
export const GREENERY_ROOTS=['PalmCoconut','PalmRoyal','BanyanCanopy','NeemCanopy','BougainvilleaHedge','PottedTropical','FlowerVerge'];
export const GREENERY_CREDITS=[
 {name:'Original tropical landscaping',source:licenseUrl,license:'Original geometry and botanical cluster textures',changes:'Dense curved palm leaflets, trees, hedge, planter and verge; meshopt compressed'},
 {name:'Palm Tree Bark PBR',source:'https://polyhaven.com/a/palm_tree_bark',license:'CC0 / Poly Haven',changes:'Dimitrios Savva photography, Rico Cilliers processing; verified 512 px derivatives'}
];
function disposeSource(source){
 const gs=new Set(),ms=new Set(),ts=new Set();
 source?.traverse(o=>{if(o.isMesh){gs.add(o.geometry);for(const m of [].concat(o.material)){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v)}}});
 gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>{t.source?.data?.close?.();t.dispose()});
}
export function createGreeneryAssets(){
 let alive=true,source=null;
 const ready=fetch(tropicalUrl).then(r=>{if(!r.ok)throw Error('Tropical greenery unavailable');return r.arrayBuffer()})
 .then(data=>new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(data,''))
 .then(asset=>{
  const s=asset.scene;
  if(!alive){disposeSource(s);return null}
  if(GREENERY_ROOTS.some(name=>!s.getObjectByName(name))){disposeSource(s);throw Error('Missing tropical greenery root')}
  // A failed alpha texture would turn a leafy canopy into opaque rectangular cards.
  // GLTFLoader may tolerate a failed image, so explicitly keep the old LOD unless
  // the core photographic PBR and masked foliage actually decoded.
  let palmMapped=0,masked=0,missingMask=false;
  s.getObjectByName('PalmCoconut').traverse(o=>{if(o.isMesh&&o.material.map&&o.material.normalMap&&o.material.roughnessMap)palmMapped++});
  for(const name of ['BanyanCanopy','NeemCanopy','BougainvilleaHedge'])s.getObjectByName(name).traverse(o=>{if(o.isMesh&&o.material.alphaTest>.1){if(o.material.map)masked++;else missingMask=true}});
  if(!palmMapped||masked<3||missingMask){disposeSource(s);throw Error('Tropical greenery textures incomplete')}
  source=s;return source;
 }).catch(e=>{if(alive)console.warn('Tropical greenery fallback:',e?.message);return null});
 return{ready,dispose(){alive=false;if(source){disposeSource(source);source=null}}};
}

// Every prototype primitive is instanced once. Selection compacts the active instance
// matrices rather than drawing invisible zero-scale geometry. Full GLB local transforms
// are multiplied into placement matrices (quantized roots are never reset).
export function createPlacementBatch(target,source,placements,{prefix='greenery',tier='high'}={}){
 const group=new T.Group();group.name=prefix;const batches=[];const slots=new Map();
 source.updateMatrixWorld(true);const inv=source.matrixWorld.clone().invert();
 const ids=new Set();for(const p of placements){if(ids.has(p.id))throw Error('Duplicate vegetation slot '+p.id);ids.add(p.id);if(!slots.has(p.name))slots.set(p.name,[]);slots.get(p.name).push(p)}
 // Check all names before mounting any mesh so there can never be a partial replacement.
 for(const name of slots.keys())if(!source.getObjectByName(name))throw Error('Missing greenery model '+name);
 const pos=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3(),axis=new T.Vector3(0,1,0),mat=new T.Matrix4();
 for(const [name,items] of slots){
  const proto=source.getObjectByName(name);
  proto.traverse(o=>{
   if(!o.isMesh)return;
   const relative=inv.clone().multiply(o.matrixWorld);
   const mesh=new T.InstancedMesh(o.geometry,o.material,items.length);mesh.name=prefix+'-'+name;mesh.count=0;mesh.visible=false;mesh.castShadow=tier!=='low';mesh.receiveShadow=tier!=='low';
   const matrices=items.map(p=>mat.compose(pos.set(p.x,p.y||0,p.z),rot.setFromAxisAngle(axis,p.yaw||0),Array.isArray(p.scale)?scale.set(...p.scale):scale.setScalar(p.scale||1)).clone().multiply(relative));
   batches.push({mesh,items,matrices});group.add(mesh);
  })
 }
 target.add(group);
 const setVisibleIds=active=>{
  for(const b of batches){let count=0;b.items.forEach((p,i)=>{if(active.has(p.id))b.mesh.setMatrixAt(count++,b.matrices[i])});b.mesh.count=count;b.mesh.visible=count>0;if(count){b.mesh.instanceMatrix.needsUpdate=true;b.mesh.computeBoundingSphere();b.mesh.computeBoundingBox()}}
  group.userData.visiblePlacements=active.size;
 };
 return{root:group,setVisibleIds,setTier(v){for(const b of batches){b.mesh.castShadow=v!=='low';b.mesh.receiveShadow=v!=='low'}},dispose(){for(const b of batches)b.mesh.dispose();group.removeFromParent()}};
}

// Deterministic quality caps keep near geometry rich without rendering all 17k-tri
// palms around the entire map. Far and low-tier sites retain their older cheap LOD.
export const GREENERY_BUDGETS={
 avenue:{high:{radius:80,palm:7,tree:2,hedge:20,accent:10},medium:{radius:56,palm:4,tree:1,hedge:12,accent:5},low:{radius:31,palm:2,tree:1,hedge:4,accent:2}},
 beach:{high:{radius:66,palm:4,tree:0,hedge:0,accent:0},medium:{radius:48,palm:2,tree:0,hedge:0,accent:0},low:{radius:27,palm:1,tree:0,hedge:0,accent:0}},
 city:{high:{radius:83,palm:2,tree:12,hedge:0,accent:0},medium:{radius:60,palm:1,tree:6,hedge:0,accent:0},low:{radius:34,palm:1,tree:3,hedge:0,accent:0}}
};
export function selectGreenery(placements,point,tier='high',kind='city'){
 const limits=GREENERY_BUDGETS[kind][tier]||GREENERY_BUDGETS[kind].low;
 const count={palm:0,tree:0,hedge:0,accent:0},selected=new Set();
 for(const {p,d} of placements.map(p=>({p,d:Math.hypot(p.x-point.x,p.z-point.z)})).filter(o=>o.d<=limits.radius).sort((a,b)=>a.d-b.d||a.p.id.localeCompare(b.p.id))){
  if(count[p.kind]<limits[p.kind]){count[p.kind]++;selected.add(p.id)}
 }
 return selected;
}
export function createGreeneryLayer(target,assets,placements,{kind='city',lite=false,onSelection=()=>{}}={}){
 const root=new T.Group();root.name=kind+'-greenery-detail';target.add(root);
 let alive=true,batch=null,tier=lite?'low':'high',lastPoint=null,lastX=Infinity,lastZ=Infinity,selected=new Set();
 const apply=(force=false)=>{
  if(!alive||!batch||!lastPoint)return;
  if(!force&&Math.hypot(lastPoint.x-lastX,lastPoint.z-lastZ)<3.0)return;
  lastX=lastPoint.x;lastZ=lastPoint.z;
  const next=selectGreenery(placements,lastPoint,tier,kind);
  if(!force&&next.size===selected.size&&[...next].every(id=>selected.has(id)))return;
  selected=next;batch.setVisibleIds(selected);root.userData.detailCount=selected.size;onSelection(new Set(selected));
 };
 const ready=assets.ready.then(source=>{
  if(!alive||!source)return false;
  try{batch=createPlacementBatch(root,source,placements,{prefix:kind+'-tropical',tier});root.userData.loaded=true;apply(true);return true}
  catch(e){console.warn('Greenery LOD fallback:',e?.message);return false}
 });
 return{root,ready,placements,get selected(){return new Set(selected)},update(p){lastPoint={x:p.x,z:p.z};apply()},setTier(v){if(!['low','medium','high'].includes(v)||v===tier)return;tier=v;batch?.setTier(v);apply(true)},dispose(){alive=false;batch?.dispose();root.removeFromParent()}};
}
