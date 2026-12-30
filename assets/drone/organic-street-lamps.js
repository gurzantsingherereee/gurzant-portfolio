import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {acquireStreetLampAsset} from './street-lamp-asset.js';
import lampUrl from './avenue/street-lamp.glb?url';
import lampLODUrl from './avenue/street-lamp-lod.glb?url';
import {LAMP_BOUNDS} from './organic-placement.js';
// Existing licensed Poly Haven CC0 street lamp. Every visual instance and physical pole uses
// the same independently surveyed placement. The derived distant mesh has identical UV material
// assignments, reuses the real PBR textures and preserves the source silhouette and footprint.
export const SURVEY_LAMP_EXACT_RADIUS=Object.freeze({low:26,medium:40,high:55});
export function createSurveyedStreetLamps(scene,plan,{lite=false,load=null,loadLOD=null,registerBatch=null}={}){
 const root=new T.Group();root.name='Surveyed street lamps';scene.add(root);root.userData.placements=plan.placements;
 const fallback=new T.Group();fallback.name='Surveyed street lamp geometry fallback';root.add(fallback);
 const owned=[],batches=[],v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(1,1,1),axis=new T.Vector3(0,1,0),matrix=new T.Matrix4(),eye=new T.Vector3();
 let closed=false,source=null,farSource=null,tier=lite?'low':'high',hasEye=false,hasLOD=false,sourceReady=false;
 const groups=new Map(),nearSet=new Set(),stats={exact:0,far:0,partitionUpdates:0};
 for(const p of plan.placements){const k=Math.floor(p.x/72)+':'+Math.floor(p.z/72);if(!groups.has(k))groups.set(k,{list:[],exact:[],far:[],signature:null});groups.get(k).list.push(p)}
 function writeBatch(b,list){
  const {mesh:o,relative}=b;
  for(let i=0;i<list.length;i++){const p=list[i];o.setMatrixAt(i,matrix.compose(v.set(p.x,p.y,p.z),q.setFromAxisAngle(axis,p.yaw),s).multiply(relative))}
  o.count=list.length;o.visible=list.length>0;
  if(list.length){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere()}
 }
 function batch(geo,mat,relative,target,list,name){const o=new T.InstancedMesh(geo,mat,list.length);o.name=name;o.castShadow=tier!=='low';o.receiveShadow=true;target.add(o);batches.push(o);
  const b={mesh:o,relative};writeBatch(b,list);registerBatch?.(o);return b}
 const post=new T.CylinderGeometry(.061,.148,LAMP_BOUNDS.headY-.08,9),head=new T.BoxGeometry(LAMP_BOUNDS.w,.16,LAMP_BOUNDS.d),metal=new T.MeshStandardMaterial({color:'#40545a',metalness:.65,roughness:.42}),glow=new T.MeshStandardMaterial({name:'street_lamp_01_glass',color:'#ffe5b4',emissive:'#ffcc82',emissiveIntensity:.55});
 owned.push(post,head,metal,glow);
 for(const [k,{list}] of groups){batch(post,metal,new T.Matrix4().makeTranslation(0,(LAMP_BOUNDS.headY-.08)/2,0),fallback,list,'surveyed-lamp-fallback-post-'+k);batch(head,glow,new T.Matrix4().makeTranslation(0,LAMP_BOUNDS.headY,0),fallback,list,'surveyed-lamp-fallback-head-'+k)}
 function update(camera,force=false){
  if(camera){eye.copy(camera.position||camera);hasEye=true}
  if(closed||!sourceReady)return;
  const radius=SURVEY_LAMP_EXACT_RADIUS[tier]||SURVEY_LAMP_EXACT_RADIUS.low;let exactCount=0,farCount=0;
  for(const row of groups.values()){
   const exact=[],far=[];
   for(const p of row.list){
    // Distance is true 3D camera distance to the head: aerial views cannot
    // unnecessarily wake the full high-poly model underneath the drone.
    const r=radius+(nearSet.has(p.id)&&!force?6:0),isNear=!hasLOD||!hasEye||eye.distanceToSquared(v.set(p.x,p.y+LAMP_BOUNDS.headY,p.z))<=r*r;
    if(isNear){exact.push(p);nearSet.add(p.id)}else{far.push(p);nearSet.delete(p.id)}
   }
   exactCount+=exact.length;farCount+=far.length;
   const signature=exact.map(p=>p.id).join('|');
   if(force||signature!==row.signature){row.signature=signature;for(const b of row.exact)writeBatch(b,exact);for(const b of row.far)writeBatch(b,far);stats.partitionUpdates++}
  }
  Object.assign(stats,{exact:exactCount,far:farCount});
 }
 const fetchModel=url=>fetch(url).then(r=>{if(!r.ok)throw Error('street lamp unavailable');return r.arrayBuffer()}).then(b=>new GLTFLoader().parseAsync(b,''));
 const lampLease=load?null:acquireStreetLampAsset(lampUrl);
 const disposeExact=()=>lampLease?lampLease.dispose():disposeSource(source);
 const ready=Promise.allSettled([load?Promise.resolve().then(load):lampLease.ready,loadLOD?Promise.resolve().then(loadLOD):fetchModel(lampLODUrl)]).then(([full,reduced])=>{
  source=full.status==='fulfilled'?(full.value?.scene||full.value):null;farSource=reduced.status==='fulfilled'?(reduced.value.scene||reduced.value):null;
  if(closed){disposeExact();disposeSource(farSource);return false}
  if(!source){console.warn('Street lamp geometry fallback:',full.reason?.message||'source unavailable');return root}
  source.updateMatrixWorld(true);const inv=source.matrixWorld.clone().invert(),materials=new Map();
  source.traverse(m=>{if(!m.isMesh)return;const rel=inv.clone().multiply(m.matrixWorld);
   // Original CC0 glass has no emission channel. Attach the same warm
   // luminous lens to both exact/LOD primitives; cityLighting switches it
   // according to the existing day/sunset/night settings.
   if(m.material.name==='street_lamp_01_glass'&&m.material.isMeshStandardMaterial){m.material.emissive.set('#ffcc82');m.material.emissiveIntensity=.55;}
   materials.set(m.material.name,m.material);for(const [k,row] of groups)row.exact.push(batch(m.geometry,m.material,rel,root,row.list,'surveyed-lamp-actual-'+k))});
  if(farSource){
   farSource.updateMatrixWorld(true);const invFar=farSource.matrixWorld.clone().invert(),primitives=[];
   farSource.traverse(m=>{if(m.isMesh)primitives.push({mesh:m,material:materials.get(m.material.name),rel:invFar.clone().multiply(m.matrixWorld)})});
   hasLOD=primitives.length>0&&primitives.every(p=>!!p.material);
   if(hasLOD)for(const {mesh:m,material,rel} of primitives)for(const [k,row] of groups)row.far.push(batch(m.geometry,material,rel,root,row.list,'surveyed-lamp-lod-'+k));
  }
  fallback.visible=false;sourceReady=true;root.userData.actual=true;root.userData.lodReady=hasLOD;update(null,true);return root;
 });
 function disposeSource(src){const gs=new Set(),ms=new Set(),ts=new Set();src?.traverse(o=>{if(o.isMesh){gs.add(o.geometry);for(const m of [].concat(o.material)){ms.add(m);for(const x of Object.values(m))if(x?.isTexture)ts.add(x)}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())}
 return {root,ready,stats,placements:plan.placements,update,setTier(t){tier=t;for(const o of batches)o.castShadow=t!=='low';update(null,true)},dispose(){if(closed)return;closed=true;root.removeFromParent();batches.forEach(o=>o.dispose());owned.forEach(o=>o.dispose());disposeExact();disposeSource(farSource)}};
}
