// Exact three surveyed Cedar mews placements; shared original collision,
// foundation, door/frontage and aerial proxy envelopes are retained.
import paths from './cedar-real/triangles.json';
import photoKitUrl from './cedar-real/cedar-real.glb.bin?url';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {fetchGLB} from './asset-transport.js';
import {createOriginalInfillAssetPool} from './infill-asset-pool.js';
export const CEDAR_REAL_PLOTS=Object.freeze({
 'cedar-mews-0-2-plot-0':'InfillTownhouse',
 'cedar-mews-0-2-plot-1':'InfillGallery',
 'cedar-mews-0-2-plot-2':'InfillBalcony'
});
export const CEDAR_REAL_TRIANGLES=Object.freeze(paths);
export function cedarRealAppearance(id,model){return CEDAR_REAL_PLOTS[id]===model?'cedar-real':null}
export const loadCedarRealAsset=async()=>new GLTFLoader().parseAsync(await fetchGLB(photoKitUrl),'');
// The overlapping physical regional districts and Capital Cedar use the same
// source, not the same mutable material or texture bindings.
export const cedarPhotoAssetPool=createOriginalInfillAssetPool(loadCedarRealAsset);
export const cedarPhotoPoolStats=()=>cedarPhotoAssetPool.stats();
// Low uses authored photo albedo only; Medium adds real ARM; High also normal.
// Keep one owned texture set with clean disposal; do not override photography
// with the city procedural facade kit or rewrite original portfolio textures.
export function createCedarPhotoKit(source,tier,{ownsOriginalMaps=true}={}){
 const photos=new Set(),mats=new Map();let bound=new Set();
 source.traverse(o=>{if(!o.isMesh)return;const m=o.material;if(!m?.isMeshStandardMaterial||mats.has(m))return;
  const normal=m.normalMap,arm=m.roughnessMap,ao=m.aoMap,metal=m.metalnessMap;
  for(const t of [m.map,normal,arm,ao,metal])if(t){t.userData.airFacadeAtlas=true;photos.add(t)}
  if(m.map)mats.set(m,{normal,arm,ao,metal});
 });
 function setTier(t){const wanted=new Set();for(const [m,p] of mats){m.normalMap=t==='high'?p.normal:null;m.roughnessMap=t==='low'?null:p.arm;m.aoMap=t==='low'?null:p.ao;m.metalnessMap=null;for(const v of [m.map,m.normalMap,m.roughnessMap,m.aoMap])if(v)wanted.add(v);m.needsUpdate=true;}for(const v of bound)if(!wanted.has(v))v.dispose();for(const v of wanted)if(!bound.has(v))v.needsUpdate=true;bound=wanted;}
 setTier(tier);
 return {setTier,stats:()=>({materials:mats.size,textures:photos.size,boundTextures:bound.size,photo:true}),dispose(){
  // A leased source's ImageBitmap is immutable shared data. Detached wrappers
  // may be retired per tier, but only the lease owns final wrapper teardown
  // and only the raw source owner closes image bytes on the final release.
  if(ownsOriginalMaps){const images=new Set();for(const t of photos){images.add(t.source?.data);t.dispose()}for(const i of images)i?.close?.()}
  bound.clear();photos.clear();mats.clear();
 }};
}
