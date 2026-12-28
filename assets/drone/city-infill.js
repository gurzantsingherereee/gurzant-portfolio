import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import infillUrl from './infill/infill.glb?url';
import {INFILL_MODELS} from './infill-layout.js';
// Preserve authored quantized hierarchy transforms. Per-model mesh batching with shared geometry/materials.
export function createCityInfill(scene,placements,lite){
 const root=new T.Group();root.name='original-citywide-infill';scene.add(root);
 let closed=false,source=null;const instanced=[],slot=new Map();
 for(const p of placements){if(!slot.has(p.model))slot.set(p.model,[]);slot.get(p.model).push(p)}
 const ready=fetch(infillUrl).then(r=>{if(!r.ok)throw Error('Citywide facade kit unavailable');return r.arrayBuffer()}).then(data=>new GLTFLoader().parseAsync(data,'')).then(asset=>{
  source=asset.scene;if(closed){disposeSource(source);return false}source.updateMatrixWorld(true);const inv=source.matrixWorld.clone().invert();
  const matrix=new T.Matrix4(),quat=new T.Quaternion(),pos=new T.Vector3(),scale=new T.Vector3(),axis=new T.Vector3(0,1,0);
  for(const [name,list] of slot){
   const obj=source.getObjectByName(name);if(!obj||!INFILL_MODELS[name])throw Error('Missing original facade '+name);
   obj.traverse(node=>{if(!node.isMesh)return;const relative=inv.clone().multiply(node.matrixWorld);
    const mesh=new T.InstancedMesh(node.geometry,node.material,list.length);mesh.name='infill-'+name;mesh.castShadow=!lite;mesh.receiveShadow=true;
    for(let k=0;k<list.length;k++){const p=list[k];matrix.compose(pos.set(p.x,p.y,p.z),quat.setFromAxisAngle(axis,p.yaw),scale.setScalar(p.scale));mesh.setMatrixAt(k,matrix.clone().multiply(relative))}
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);instanced.push(mesh);
   })
  }
  root.userData.buildings=placements.length;root.userData.instancedMeshes=instanced.length;
  return true;
 }).catch(e=>{console.warn('Citywide original infill fallback:',e?.message);return false});
 return{root,ready,dispose(){closed=true;root.removeFromParent();if(source)disposeSource(source)}};
}
function disposeSource(source){const g=new Set(),m=new Set(),t=new Set();source.traverse(o=>{if(!o.isMesh)return;g.add(o.geometry);for(const mat of [].concat(o.material)){m.add(mat);for(const v of Object.values(mat))if(v?.isTexture)t.add(v)}});g.forEach(o=>o.dispose());m.forEach(o=>o.dispose());t.forEach(o=>o.dispose())}
