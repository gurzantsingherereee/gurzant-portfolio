// Preview only: reuse current original road ride models/finishes, never load
// a new car, buy/upgrade, change damage, mutate shared asset materials or
// make claims about actual user-owned vehicles beyond the established models.
import * as T from 'three';
const CATALOG=Object.freeze([
 {mode:'car',name:'Sports car',description:'Existing licensed sports-car model (source vehicle livery).',sourceFinish:'Original source finish',swatches:[{name:'Source purple accent',color:'#9500da'},{name:'Source dark trim',color:'#000000'}]},
 {mode:'bike',name:'Personal roadster',description:'Existing original photo-based motorcycle; not official manufacturer CAD.',sourceFinish:'Original grey / silver / red',swatches:[{name:'Grey tank',color:'#808b95'},{name:'Silver panel',color:'#d4d9dc'},{name:'Red accent',color:'#c52726'}]},
 {mode:'jeep',name:'Off-road 4×4',description:'Original civilian all-terrain utility SUV with distinct wheel and driver rig.',sourceFinish:'Original trail finish',swatches:[{name:'Utility body',color:'#819080'},{name:'Dark trim',color:'#273137'}]},
 {mode:'dirtbike',name:'Dirt bike',description:'Original lightweight trail motorcycle with independent front fork and wheels.',sourceFinish:'Original trail finish',swatches:[{name:'Trail livery',color:'#e76b22'},{name:'Dark trim',color:'#151a1e'}]},
 {mode:'cycle',name:'Bicycle',description:'Existing original orange bicycle.',sourceFinish:'Original orange frame',swatches:[{name:'Orange frame',color:'#ff752f'},{name:'Dark seat',color:'#181f24'}]}
].map(v=>Object.freeze({...v,swatches:Object.freeze(v.swatches.map(Object.freeze)),previewOnly:true,finish:'original'})));
export function garageCatalog(){return CATALOG.map(v=>({...v,swatches:v.swatches.map(s=>({...s}))}));}
function excluded(o,root){
 for(let p=o;p&&p!==root;p=p.parent){if(!p.visible||p.userData?.character||/AIR-approved-Gurzant-player|Resident player|player-walk/i.test(p.name))return true;}
 return false;
}
/**
 * Optional isolated Three preview of an ALREADY LOADED existing ride.
 * Materials and geometry are local clones; textures remain read-only shared
 * resources. A host must close/dispose it before disposing the live source.
 */
export function createGaragePreview(scene,mode,{finish='original'}={}){
 const selection=garageCatalog().find(v=>v.mode===mode);
 if(!selection||finish!=='original')return{ok:false,reason:'unsupported-model-or-finish'};
 const source=scene?.getObjectByName?.('player-'+mode);
 if(!source)return{ok:false,reason:'model-not-loaded',selection};
 source.updateWorldMatrix(true,true);
 const root=new T.Group();root.name='AIR garage · original '+mode+' preview';
 const inverse=source.matrixWorld.clone().invert(),geometries=new Set(),materials=new Set(),sources=new Map(),clones=new Map();let meshCount=0,triangles=0;
 const modelStatus=mode==='car'&&!source.getObjectByName('licensed-mclaren')?'temporary-original-fallback':'existing-original';
 if(modelStatus==='temporary-original-fallback'){selection.sourceFinish='Temporary existing orange proxy';selection.swatches=[{name:'Original fallback paint',color:'#d16c38'}];}
 function dispose(){root.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();root.clear();geometries.clear();materials.clear();sources.clear();clones.clear();}
 try{
  source.traverse(o=>{
   if(!o.isMesh||o.isSkinnedMesh||o.isInstancedMesh||excluded(o,source)||!o.geometry?.attributes?.position)return;
   const n=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;triangles+=n;meshCount++;
   if(meshCount>256||triangles>350000)throw Error('preview budget');
   let geo=sources.get(o.geometry);if(!geo){geo=o.geometry.clone();sources.set(o.geometry,geo);geometries.add(geo)}
   const mat=m=>{if(!clones.has(m)){const own=m.clone();clones.set(m,own);materials.add(own)}return clones.get(m);};
   const clone=new T.Mesh(geo,Array.isArray(o.material)?o.material.map(mat):mat(o.material));clone.name=o.name;clone.matrix.copy(inverse).multiply(o.matrixWorld);clone.matrixAutoUpdate=false;clone.castShadow=false;clone.receiveShadow=false;clone.renderOrder=o.renderOrder;root.add(clone);
  });
  if(!meshCount){dispose();return{ok:false,reason:'model-not-loaded',selection};}
  root.updateMatrixWorld(true);
  return{ok:true,root,dispose,modelStatus,selection,meshCount,triangles};
 }catch{dispose();return{ok:false,reason:'preview-budget-or-source-unavailable',selection};}
}
