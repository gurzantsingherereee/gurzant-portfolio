// Exact existing East Reach lot envelopes, with genuine original architectural
// geometry and existing Poly Haven CC0 photo PBR from Cedar's licensed pilot.
// Nothing is moved, resized outside a collision envelope, or replaced by boxes.
import * as T from 'three';
import {INFILL_MODELS} from './infill-layout.js';
import {cedarPhotoAssetPool,createCedarPhotoKit} from './cedar-real-style.js';
const Y=new T.Vector3(0,1,0);
export function eastReachPhotoPlacements(homes){
 return homes.filter(h=>h.model==='House_3'||h.model==='House_4').map(h=>{
  const model=h.model==='House_4'?'InfillBalcony':'InfillTownhouse',b=h.bounds,{min,max}=INFILL_MODELS[model],c=Math.cos(h.yaw),sign=c<0?-1:1;
  const sx=(b.maxX-b.minX-.04)/(max[0]-min[0]),sz=(b.maxZ-b.minZ-.04)/(max[2]-min[2]),sy=(b.maxY-h.y-.04)/(max[1]-min[1]);
  const x=(b.minX+b.maxX)/2-sign*sx*(min[0]+max[0])/2,z=(b.minZ+b.maxZ)/2-sign*sz*(min[2]+max[2])/2;
  return {id:h.id,model,x,y:h.y,z,yaw:h.yaw,sx,sy,sz,bounds:b,original:h};
 });
}
function disposeSource(root){const geo=new Set(),mats=new Set(),tex=new Set();root?.traverse(o=>{if(!o.isMesh)return;geo.add(o.geometry);for(const m of [].concat(o.material)){mats.add(m);for(const v of Object.values(m))if(v?.isTexture&&!v.userData?.airFacadeAtlas)tex.add(v)}});geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());tex.forEach(t=>{t.source?.data?.close?.();t.dispose()})}
const masonry=/^(brick|brick-dark|ochre|sage|sandstone|aged-plaster|cream|faded-mortar|tile)$/;
function photoFamily(name){return /brick/.test(name)?'brick':'stone'}
function styleTint(name,i){const palettes={brick:['#ffffff','#dfd5c8','#e5c4b4','#ccccbf'],stone:['#e5dac4','#f1ece2','#d3d8d3','#c9c1ad']};return new T.Color(palettes[photoFamily(name)][i%4])}
export function createEastReachArchitecture(parent,plan,{tier='low',frontageFactory,loadPhoto=null,cedarAssetPool=cedarPhotoAssetPool,anchor}={}){
 const root=new T.Group();root.name='East Reach varied original architecture';parent.add(root);
 const photo=eastReachPhotoPlacements(plan.homes),ids=new Set(photo.map(p=>p.id)),local=p=>({...p,x:p.x-anchor.x,z:p.z-anchor.z});
 const original=frontageFactory(root,plan.homes.filter(p=>!ids.has(p.id)).map(local),tier==='low');
 const props=frontageFactory(root,(plan.archProps||[]).map(local),true);
 // The exact original detailed GLBs cover all selected plots during photo
 // decoding as well as on fetch/parse failure. No blank lots or hidden walls.
 const fallback=frontageFactory(root,photo.map(p=>local(p.original)),tier==='low');
 const cloned=new Map(),stat={photoRequested:photo.length,photoBuildings:0,photoMaterials:0,photoBatches:0,originalBuildings:plan.homes.length,propInstances:(plan.archProps||[]).length,photoFallback:false};
 let closed=false,source=null,photoKit=null,photoLease=null,current=tier;
 const photoRoot=new T.Group();photoRoot.name='East Reach photographic masonry';root.add(photoRoot);
 const mats=new Set(),sourceMaps=new Map();
 function applyPhotoFinish(){
  // Clone only this town's material bindings. The shared Old Bazaar/other
  // regional GLB materials are never mutated and artwork/signage is excluded.
  const rollback=[];
  try{original.root.traverse(o=>{
   if(!o.isInstancedMesh||!masonry.test(o.material?.name||''))return;
   const base=o.material,key=base.name;if(!cloned.has(base)){cloned.set(base,base.clone());mats.add(cloned.get(base));}
   const mat=cloned.get(base),ref=sourceMaps.get(photoFamily(key));if(!ref)return;
   mat.map=ref.map;mat.normalMap=current==='high'?ref.normalMap:null;mat.roughnessMap=current==='low'?null:ref.roughnessMap;mat.aoMap=current==='low'?null:ref.aoMap;mat.metalnessMap=null;
   // If finish installation fails, restore the existing actual fallback
   // model bindings and exact prior instance colour data before lease release.
   rollback.push({o,base,colour:o.instanceColor,values:o.instanceColor?.array.slice()});
   mat.color.set('#ffffff');mat.roughness=.85;mat.metalness=0;mat.needsUpdate=true;o.material=mat;
   for(let i=0;i<o.count;i++)o.setColorAt(i,styleTint(key,i+Math.round(o.count*7)));
   if(o.instanceColor)o.instanceColor.needsUpdate=true;
  });}catch(error){for(const {o,base,colour,values} of rollback){o.material=base;o.instanceColor=colour;if(colour){colour.array.set(values);colour.needsUpdate=true}}throw error}
  stat.photoMaterials=mats.size;
 }
 function installPhoto(asset){
  source=asset.scene||asset;source.updateMatrixWorld(true);photoKit=createCedarPhotoKit(source,current,{ownsOriginalMaps:!photoLease});
  source.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(m?.name==='cedar-real-brick')sourceMaps.set('brick',m);if(m?.name==='cedar-real-stone')sourceMaps.set('stone',m)});
  const inverse=source.matrixWorld.clone().invert(),byName=new Map();
  for(const p of photo){if(!byName.has(p.model))byName.set(p.model,[]);byName.get(p.model).push(p)}
  for(const [name,items] of byName){
   const model=source.getObjectByName(name);if(!model)throw Error('Missing existing photographic architecture '+name);
   const measured=new T.Box3().setFromObject(model,true),expected=INFILL_MODELS[name];
   // The existing photo source has independently audited exact same envelopes.
   for(const k of [0,1,2]){const axis=['x','y','z'][k];if(measured.min[axis]<expected.min[k]-.015||measured.max[axis]>expected.max[k]+.015)throw Error('Actual photo geometry exceeds original envelope '+name)}
   model.traverse(o=>{if(!o.isMesh)return;const relative=inverse.clone().multiply(o.matrixWorld),mesh=new T.InstancedMesh(o.geometry,o.material,items.length);mesh.name='east-photo-instance-'+name;mesh.castShadow=current!=='low';mesh.receiveShadow=true;mesh.userData.placementIds=items.map(p=>p.id);
    for(let i=0;i<items.length;i++){const p=items[i],m=new T.Matrix4().compose(new T.Vector3(p.x-anchor.x,p.y,p.z-anchor.z),new T.Quaternion().setFromAxisAngle(Y,p.yaw),new T.Vector3(p.sx,p.sy,p.sz));mesh.setMatrixAt(i,m.multiply(relative));}
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();photoRoot.add(mesh);stat.photoBatches++;
   });
  }
  stat.photoBuildings=photo.length;applyPhotoFinish();
 }
 function clearPhoto(){
  for(const o of [...photoRoot.children]){o.removeFromParent();o.dispose?.()}
  // The town's own cloned finish materials also reference leased bindings;
  // clear them before retiring the lease, not after closing shared images.
  for(const m of mats){m.map=m.normalMap=m.roughnessMap=m.aoMap=m.metalnessMap=null;m.dispose()}
  mats.clear();cloned.clear();sourceMaps.clear();photoKit?.dispose();photoKit=null;
  if(photoLease){photoLease.dispose();photoLease=null}else disposeSource(source);
  source=null;stat.photoBuildings=0;stat.photoMaterials=0;stat.photoBatches=0;
 }
 const initialReady=Promise.all([original.ready,props.ready,fallback.ready]).then(()=>!closed);
 const ready=initialReady.then(async(on)=>{
  if(!on||closed)return false;
  try{
   // Capture ownership across a pending stream unload; never traverse/dispose
   // a leased clone or raw source from a consumer that was already abandoned.
   const lease=loadPhoto?null:cedarAssetPool.acquire();photoLease=lease;
   const asset=await (lease?lease.ready:loadPhoto());
   if(closed){if(!lease)disposeSource(asset?.scene||asset);return false}
   if(!asset)throw Error('Cedar photo source lease closed before mount');
   installPhoto(asset);fallback.dispose();stat.originalBuildings=plan.homes.length-photo.length;return true;
  }
  catch(e){if(closed)return false;clearPhoto();stat.photoFallback=true;stat.originalBuildings=plan.homes.length;return true;}
 });
 function setTier(next){if(next===current)return;current=next;photoKit?.setTier(next);for(const o of photoRoot.children)o.castShadow=next!=='low';for(const [base,m] of cloned){const ref=sourceMaps.get(photoFamily(base.name));if(!ref)continue;m.normalMap=next==='high'?ref.normalMap:null;m.roughnessMap=next==='low'?null:ref.roughnessMap;m.aoMap=next==='low'?null:ref.aoMap;m.needsUpdate=true}}
 return{root,ready,initialReady,stat,photoPlacements:photo,setTier,dispose(){if(closed)return;closed=true;original.dispose();props.dispose();fallback?.dispose();clearPhoto();root.removeFromParent()}};
}
