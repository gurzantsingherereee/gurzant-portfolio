// AIR licensed-car batching. The source model remains untouched; only original
// untextured opaque solid surfaces are merged per rigid wheel/body pivot.
// Vertex colors preserve original linear baseColor; a tiny Float32 nearest
// texture holds the exact roughness and metalness values (G/B respectively).
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const pivots=['body','front_L','front_R','rear_L','rear_R'];
const protectedMaterials=new Set(['_011','_018','_004','_030','_031']);
const identity=new T.Matrix4();
const count=g=>(g.index?.count??g.attributes.position.count)/3;
function canBatch(o){
 const m=o.material,g=o.geometry;
 if(!o.isMesh||o.isSkinnedMesh||!o.visible||!g?.attributes?.normal||!g.attributes.position||!g.index||Array.isArray(m)||!m?.isMeshStandardMaterial||m.isMeshPhysicalMaterial||m.transparent||m.opacity!==1||m.alphaTest||m.side!==T.DoubleSide||m.vertexColors||m.flatShading||m.wireframe||m.emissive?.getHex()!==0||protectedMaterials.has(m.name)||g.attributes.uv||g.attributes.color||Object.keys(g.attributes).some(k=>k!=='position'&&k!=='normal')||Object.keys(g.morphAttributes).length||g.drawRange.start!==0||g.drawRange.count<g.index.count)return false;
 if(Object.values(m).some(v=>v?.isTexture)||!m.depthWrite||!m.depthTest||m.blending!==T.NormalBlending||m.polygonOffset||m.clippingPlanes?.length)return false;
 o.updateMatrix();return o.matrix.equals(identity);
}
// Low tier consumes precomputed, source-addressed indices, not a slow runtime
// simplifier. Compact only actually referenced vertices; no texture conversion,
// source normals, material values, or pivot coordinates are touched.
function partGeometry(o,reducedParts){
 const g=o.geometry,rec=reducedParts?.[o.name];
 if(!rec||rec.count!==g.attributes.position.count||rec.sourceIndices!==g.index.count)return null;
 let raw;try{raw=atob(rec.base64)}catch{return null}
 const indices=new Uint16Array(raw.length/2),vertices=[],seen=new Map();
 if(raw.length%6||indices.length!==rec.triangles*3)return null;
 for(let i=0;i<indices.length;i++){
  const src=raw.charCodeAt(i*2)|(raw.charCodeAt(i*2+1)<<8);
  if(src>=rec.count)return null;
  if(!seen.has(src)){seen.set(src,vertices.length);vertices.push(src)}
  indices[i]=seen.get(src);
 }
 return {vertices,indices};
}
function mergedSolids(parts,materialIds,width,reducedParts=null){
 const inputs=parts.map(o=>({o,low:partGeometry(o,reducedParts)}));
 let n=0,ni=0;for(const {o,low} of inputs){n+=low?.vertices.length??o.geometry.attributes.position.count;ni+=low?.indices.length??o.geometry.index.count}
 const positions=new Float32Array(n*3),normals=new Float32Array(n*3),colors=new Float32Array(n*3),uvs=new Float32Array(n*2),indices=n>65535?new Uint32Array(ni):new Uint16Array(ni),ranges=[];
 let base=0,index=0;
 for(const {o,low} of inputs){const g=o.geometry,p=g.attributes.position,a=g.attributes.normal,m=o.material,v=low?.vertices.length??p.count,k=materialIds.get(m),u=(k+.5)/width,ni=low?.indices.length??g.index.count;
  for(let i=0;i<v;i++){let q=(base+i)*3,j=(base+i)*2,src=low?.vertices[i]??i;positions[q]=p.getX(src);positions[q+1]=p.getY(src);positions[q+2]=p.getZ(src);normals[q]=a.getX(src);normals[q+1]=a.getY(src);normals[q+2]=a.getZ(src);colors[q]=m.color.r;colors[q+1]=m.color.g;colors[q+2]=m.color.b;uvs[j]=u;uvs[j+1]=.5;}
  for(let i=0;i<ni;i++)indices[index+i]=base+(low?.indices[i]??g.index.getX(i));
  ranges.push({name:o.name,material:m.name,base,vertices:v,index,indices:ni,texel:k,...(low?{sourceVertices:low.vertices}:null)});
  base+=v;index+=ni;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setAttribute('normal',new T.BufferAttribute(normals,3));g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('uv',new T.BufferAttribute(uvs,2));g.setIndex(new T.BufferAttribute(indices,1));g.computeBoundingBox();g.computeBoundingSphere();g.userData.airOriginalRanges=ranges;return g;
}
export function createSportsSurfaceBatches(root,reducedParts=null,{initialLow=false}={}){
 const plans=[],materialIds=new Map(),materials=[];
 for(const name of pivots){const pivot=root.getObjectByName(name);if(!pivot)continue;const parts=pivot.children.filter(canBatch);if(parts.length<2)continue;plans.push({pivot,parts});for(const o of parts){const m=o.material;if(!materialIds.has(m)){materialIds.set(m,materials.length);materials.push(m)}}}
 if(!plans.length)return {setEnabled(){},dispose(){},get stats(){return {batches:0,sourceDraws:0,savedDraws:0,triangles:0}}};
 const data=new Float32Array(materials.length*4);
 materials.forEach((m,i)=>{data[i*4]=1;data[i*4+1]=m.roughness;data[i*4+2]=m.metalness;data[i*4+3]=1});
 const orm=new T.DataTexture(data,materials.length,1,T.RGBAFormat,T.FloatType);orm.name='AIR licensed solid surfaces exact linear roughness & metalness';orm.magFilter=orm.minFilter=T.NearestFilter;orm.generateMipmaps=false;orm.colorSpace=T.NoColorSpace;orm.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,metalness:1,roughnessMap:orm,metalnessMap:orm,side:T.DoubleSide});
 mat.name='AIR licensed opaque original PBR surface batch';
 let disposed=false,enabled=false,triangles=0,sourceDraws=0,lowEnabled=false;
 for(const p of plans){
  // Low-only phones do not build a second full-size batch until Medium is
  // actually requested. Original High source geometry is always intact.
  const g=initialLow&&reducedParts?(p.low=mergedSolids(p.parts,materialIds,materials.length,reducedParts)):(p.full=mergedSolids(p.parts,materialIds,materials.length)),batch=p.batch=new T.Mesh(g,mat);
  batch.name=p.pivot.name+'-air-solid-batch';batch.visible=false;p.pivot.add(batch);triangles+=p.parts.reduce((n,o)=>n+count(o.geometry),0);sourceDraws+=p.parts.length;
 }
 function setEnabled(on,shadows,low=false){if(disposed)return;enabled=!!on;lowEnabled=enabled&&low&&!!reducedParts;
  for(const p of plans){
   if(lowEnabled&&!p.low)p.low=mergedSolids(p.parts,materialIds,materials.length,reducedParts);
   if(enabled&&!lowEnabled&&!p.full)p.full=mergedSolids(p.parts,materialIds,materials.length);
   p.batch.geometry=lowEnabled?p.low:(p.full||p.low);
   for(const o of p.parts){o.visible=!enabled;o.castShadow=shadows;o.receiveShadow=shadows}p.batch.visible=enabled;p.batch.castShadow=shadows;p.batch.receiveShadow=shadows;
  }
 }
 function dispose(){if(disposed)return;setEnabled(false,false);disposed=true;for(const p of plans){p.batch.removeFromParent();p.full?.dispose();p.low?.dispose()}mat.dispose();orm.dispose()}
 return {setEnabled,dispose,get stats(){return {enabled,batches:plans.length,sourceDraws,savedDraws:sourceDraws-plans.length,triangles:lowEnabled?plans.reduce((n,p)=>n+count(p.low),0):triangles}}};
}
// Original cockpit uses only three shared material objects. Merge each group
// without material approximation or world transforms, preserve its protected
// cabin ancestor so original damage/driver fit behavior stays untouched.
export function mergeSharedCockpitMaterials(cabin){
 const bins=new Map();for(const o of cabin.children){if(!o.isMesh||Array.isArray(o.material))continue;if(!bins.has(o.material))bins.set(o.material,[]);bins.get(o.material).push(o)}
 for(const [mat,parts] of bins){if(parts.length<2)continue;const gs=parts.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)}),g=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());if(!g)continue;g.computeBoundingBox();g.computeBoundingSphere();const batch=new T.Mesh(g,mat);batch.name='AIR original cockpit material batch';for(const o of parts){o.removeFromParent();o.geometry.dispose()}cabin.add(batch)}
}

