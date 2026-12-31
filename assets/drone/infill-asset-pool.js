// Only the original static Capital infill GLB is leased. Consumers keep
// independent object trees, material bindings and tier uniforms. The raw
// decoded source owns shared geometry and image data until the last lease.
function resources(root){
 const geometry=new Set(),materials=new Set(),textures=new Set();
 root?.traverse(o=>{if(!o.isMesh)return;geometry.add(o.geometry);for(const m of [].concat(o.material)){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}});
 return{geometry,materials,textures};
}
function disposeDecoded(root){
 const {geometry,materials,textures}=resources(root),images=new Set();
 for(const g of geometry)g.dispose();for(const m of materials)m.dispose();
 for(const t of textures){if(t.source?.data?.close)images.add(t.source.data);t.dispose();}
 for(const image of images)image.close();
}
export function createOriginalInfillAssetPool(load){
 if(typeof load!=='function')throw new TypeError('original infill asset loader is required');
 let current=null,loads=0,releases=0;
 function retire(entry){
  if(entry.refs||entry.pending)return;
  if(current===entry)current=null;
  if(entry.source){disposeDecoded(entry.source);entry.source=null;releases++;}
 }
 function acquire(){
  let e=current;
  if(!e){
   e={source:null,pending:true,refs:0,promise:null};current=e;loads++;
   e.promise=Promise.resolve().then(load).then(asset=>{
    const root=asset?.scene||asset;
    if(!root?.isObject3D)throw Error('Invalid original infill source');
    e.source=root;e.pending=false;retire(e);return root;
   }).catch(error=>{
    e.pending=false;if(current===e)current=null;retire(e);throw error;
   });
  }
  e.refs++;
  let closed=false;
  const materials=new Map(),textures=new Map(),ownedGeometries=new Map();
  function texture(t){
   if(!textures.has(t))textures.set(t,t.clone());
   return textures.get(t);
  }
  function material(m){
   if(!materials.has(m)){
    const q=m.clone();
    for(const [key,v] of Object.entries(m))if(v?.isTexture)q[key]=texture(v);
    materials.set(m,q);
   }
   return materials.get(m);
  }
  const ready=e.promise.then(source=>{
   if(closed)return null;
   const clone=source.clone(true);
   clone.traverse(o=>{
    if(!o.isMesh)return;
    // Existing original infill has UV on every primitive. Guard future
    // no-UV assets: the local facade kit can add UV without mutating shared
    // source geometry or affecting any other consumer.
    if(!o.geometry.hasAttribute('uv')){
     if(!ownedGeometries.has(o.geometry))ownedGeometries.set(o.geometry,o.geometry.clone());
     o.geometry=ownedGeometries.get(o.geometry);
    }
    o.material=Array.isArray(o.material)?o.material.map(material):material(o.material);
   });
   return clone;
  });
  return{ready,dispose(){
   if(closed)return;closed=true;
   for(const g of ownedGeometries.values())g.dispose();
   for(const m of materials.values())m.dispose();
   // Texture wrappers are owned by this lease. ImageBitmap/source data is
   // shared with leases and never closed here; Three's renderer may share
   // GPU texture data by Source+cache key, preserving independent wrappers.
   for(const t of textures.values())t.dispose();
   ownedGeometries.clear();materials.clear();textures.clear();
   e.refs--;retire(e);
  }};
 }
 return{acquire,stats:()=>({loads,releases,refs:current?.refs||0,pending:!!current?.pending,decoded:!!current?.source})};
}

