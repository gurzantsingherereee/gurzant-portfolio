// Avenue and surveyed city lamps consume the same licensed full GLB. Share its
// decoded geometry and textures, but lease each consumer its own node tree and
// material instances (the surveyed lenses have a different emissive setting).
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

async function loadFullLamp(url){
 const response=await fetch(url);
 if(!response.ok)throw Error('Street lamp unavailable');
 return (await new GLTFLoader().parseAsync(await response.arrayBuffer(),'')).scene;
}
function disposeDecoded(root){
 const geometries=new Set(),materials=new Set(),textures=new Set(),images=new Set();
 root.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of [].concat(o.material)){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value)}}});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 textures.forEach(t=>{if(t.source?.data?.close)images.add(t.source.data);t.dispose()});
 images.forEach(bitmap=>bitmap.close());
}
export function createStreetLampAssetPool(load=loadFullLamp){
 const entries=new Map();
 function retire(url,entry){
  if(entry.refs||entry.pending)return;
  if(entries.get(url)===entry)entries.delete(url);
  if(entry.source){disposeDecoded(entry.source);entry.source=null}
 }
 function acquire(url){
  let entry=entries.get(url);
  if(!entry){
   entry={source:null,pending:true,refs:0,promise:null};
   entries.set(url,entry);
   entry.promise=Promise.resolve().then(()=>load(url)).then(asset=>{
    const source=asset.scene||asset;entry.source=source;entry.pending=false;
    retire(url,entry);return source;
   }).catch(error=>{
    entry.pending=false;
    if(entries.get(url)===entry)entries.delete(url);
    retire(url,entry);throw error;
   });
  }
  entry.refs++;
  let closed=false;
  const materials=new Map();
  const ready=entry.promise.then(source=>{
   if(closed)return null;
   const clone=source.clone(true);
   function localMaterial(material){
    if(!materials.has(material))materials.set(material,material.clone());
    return materials.get(material);
   }
   clone.traverse(o=>{if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(localMaterial):localMaterial(o.material)});
   return clone;
  });
  return{ready,dispose(){
   if(closed)return;closed=true;
   materials.forEach(m=>m.dispose());materials.clear();
   entry.refs--;retire(url,entry);
  }};
 }
 return {acquire};
}
const pool=createStreetLampAssetPool();
export const acquireStreetLampAsset=url=>pool.acquire(url);
