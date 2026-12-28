import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {STREET_ASSET_BOUNDS,planOrganicStreetDetails,trafficSignalObstacles} from './organic-street-details-layout.js';
export {planOrganicStreetDetails,STREET_ASSET_BOUNDS,trafficSignalObstacles};
const kitUrl=new URL('./street-infrastructure/urban-infrastructure-lite.glb',import.meta.url).href;
export const STREET_DETAIL_LICENSES=new URL('./street-infrastructure/MODELS-AND-LICENSES.md',import.meta.url).href;
export const STREET_DETAIL_BUDGETS={high:{radius:95,count:92},medium:{radius:62,count:56},low:{radius:38,count:30}};
export function selectStreetDetails(placements,point,tier='high'){
 const b=STREET_DETAIL_BUDGETS[tier]||STREET_DETAIL_BUDGETS.low;
 return placements.map(p=>[p,Math.hypot(p.x-point.x,p.z-point.z)]).filter(([p,d])=>d<=b.radius&&(p.kind!=='surface'||d<=b.radius*.72)).sort((a,b)=>Number(b[0].kind==='signal'&&b[1]<30)-Number(a[0].kind==='signal'&&a[1]<30)||a[1]-b[1]||a[0].id.localeCompare(b[0].id)).slice(0,b.count).map(([p])=>p);
}
function disposeSource(source){
 const g=new Set(),m=new Set(),t=new Set();source?.traverse(o=>{if(o.isMesh){g.add(o.geometry);for(const mat of [].concat(o.material)){m.add(mat);for(const v of Object.values(mat))if(v?.isTexture)t.add(v)}}});
 g.forEach(v=>v.dispose());m.forEach(v=>v.dispose());t.forEach(v=>{v.source?.data?.close?.();v.dispose()});
}
// Single loaded kit, instanced meshes by root primitive. Signal lens groups use
// separate state materials and compact instance matrices independently; no new light
// per pole. Caller can synchronize with traffic signal controller using signalState.
export function mountStreetDetailBatch(target,source,placements,{tier='high'}={}){
 const root=new T.Group();root.name='Organic street details';const batches=[],tempMat=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),one=new T.Vector3(1,1,1),axis=new T.Vector3(0,1,0);
 const ids=new Set();source.updateMatrixWorld(true);const inv=source.matrixWorld.clone().invert(),byName=new Map();
 for(const p of placements){if(ids.has(p.id))throw Error('duplicate infrastructure slot '+p.id);ids.add(p.id);if(!source.getObjectByName(p.name))throw Error('missing prototype '+p.name);if(!byName.has(p.name))byName.set(p.name,[]);byName.get(p.name).push(p);}
 for(const [name,items] of byName){const proto=source.getObjectByName(name);proto.traverse(o=>{
  if(!o.isMesh)return;const relative=inv.clone().multiply(o.matrixWorld),optic=o.material.name.startsWith('lens-')?o.material.name.slice(5):null,lens=optic==='amber'?'yellow':optic;
  const matrices=items.map(p=>tempMat.compose(v.set(p.x,p.y,p.z),q.setFromAxisAngle(axis,p.yaw),one).clone().multiply(relative));
  for(const state of lens?['on','off']:['base']){
   const m=lens?o.material.clone():o.material;
   if(lens){m.emissiveIntensity=state==='on'?2.5:.035; if(state==='off')m.color.multiplyScalar(.30)}
   const mesh=new T.InstancedMesh(o.geometry,m,items.length);mesh.name='infrastructure-'+name+(lens?'-'+lens+'-'+state:'');mesh.count=0;mesh.visible=false;mesh.castShadow=tier!=='low'&&!lens;mesh.receiveShadow=tier!=='low';root.add(mesh);batches.push({mesh,items,matrices,lens,state,owned:!!lens});
  }
 })}
 target.add(root);
 return{root,update(active,signalState=()=>null){
  const chosen=new Set(active.map(p=>p.id)),states=new Map(active.filter(p=>p.junction).map(p=>[p.id,signalState(p)]));
  for(const b of batches){let count=0;for(let i=0;i<b.items.length;i++){const p=b.items[i];if(!chosen.has(p.id))continue;if(b.lens&&((states.get(p.id)===b.lens)!==(b.state==='on')))continue;b.mesh.setMatrixAt(count++,b.matrices[i]);}b.mesh.count=count;b.mesh.visible=count>0;if(count){b.mesh.instanceMatrix.needsUpdate=true;b.mesh.computeBoundingSphere();}}
  root.userData.visiblePlacements=chosen.size;
 },setTier(t){for(const b of batches){b.mesh.castShadow=t!=='low'&&!b.lens;b.mesh.receiveShadow=t!=='low'}},dispose(){for(const b of batches){b.mesh.dispose();if(b.owned)b.mesh.material.dispose()}root.removeFromParent()}};
}
export function createOrganicStreetDetails(scene,plan,{lite=false,load=null,signalState=()=>null,subscribeSignals=null}={}){
 let chosen=[],alive=true,source=null,batch=null,tier=lite?'low':'high',lastPoint={x:0,z:0},lastUpdate=-Infinity,needsUpdate=true;
 // Colours must follow the actual traffic phase even when the observer is
 // stationary and street-furniture spatial selection has not refreshed.
 const unsubscribe=subscribeSignals?.(()=>{if(alive&&batch&&chosen.some(p=>p.kind==='signal'))batch.update(chosen,signalState)});
 const refresh=()=>{chosen=selectStreetDetails(plan.placements,lastPoint,tier);batch.update(chosen,signalState)};
 const ready=(load?Promise.resolve().then(load):fetch(kitUrl).then(r=>{if(!r.ok)throw Error('street kit not available');return r.arrayBuffer()}).then(b=>new GLTFLoader().parseAsync(b,''))).then(asset=>{
  const s=asset.scene||asset;if(!alive){disposeSource(s);return null}
  for(const p of plan.placements){const o=s.getObjectByName(p.name);if(!o){disposeSource(s);throw Error('missing '+p.name)}}
  source=s;batch=mountStreetDetailBatch(scene,source,plan.placements,{tier});refresh();return batch.root;
 }).catch(e=>{if(alive)console.warn('Street kit fallback:',e.message);return null});
 return{ready,placements:plan.placements,update(point,time=0,quality=tier){if(!alive)return;lastPoint=point;if(tier!==quality){tier=quality;batch?.setTier(quality);needsUpdate=true}if(batch&&(needsUpdate||time-lastUpdate>.25||time<lastUpdate)){lastUpdate=time;needsUpdate=false;refresh()}},dispose(){if(!alive)return;alive=false;unsubscribe?.();batch?.dispose();disposeSource(source);source=null;batch=null}};
}
