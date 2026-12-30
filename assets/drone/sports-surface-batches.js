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
function mergedSolids(parts,materialIds,width){
 let n=0,ni=0;for(const o of parts){n+=o.geometry.attributes.position.count;ni+=o.geometry.index.count}
 const positions=new Float32Array(n*3),normals=new Float32Array(n*3),colors=new Float32Array(n*3),uvs=new Float32Array(n*2),indices=n>65535?new Uint32Array(ni):new Uint16Array(ni),ranges=[];
 let base=0,index=0;
 for(const o of parts){const g=o.geometry,p=g.attributes.position,a=g.attributes.normal,m=o.material,v=p.count,k=materialIds.get(m),u=(k+.5)/width;
  for(let i=0;i<v;i++){let q=(base+i)*3,j=(base+i)*2;positions[q]=p.getX(i);positions[q+1]=p.getY(i);positions[q+2]=p.getZ(i);normals[q]=a.getX(i);normals[q+1]=a.getY(i);normals[q+2]=a.getZ(i);colors[q]=m.color.r;colors[q+1]=m.color.g;colors[q+2]=m.color.b;uvs[j]=u;uvs[j+1]=.5;}
  for(let i=0;i<g.index.count;i++)indices[index+i]=base+g.index.getX(i);
  ranges.push({name:o.name,material:m.name,base,vertices:v,index,indices:g.index.count,texel:k});
  base+=v;index+=g.index.count;
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(positions,3));g.setAttribute('normal',new T.BufferAttribute(normals,3));g.setAttribute('color',new T.BufferAttribute(colors,3));g.setAttribute('uv',new T.BufferAttribute(uvs,2));g.setIndex(new T.BufferAttribute(indices,1));g.computeBoundingBox();g.computeBoundingSphere();g.userData.airOriginalRanges=ranges;return g;
}
export function createSportsSurfaceBatches(root){
 const plans=[],materialIds=new Map(),materials=[];
 for(const name of pivots){const pivot=root.getObjectByName(name);if(!pivot)continue;const parts=pivot.children.filter(canBatch);if(parts.length<2)continue;plans.push({pivot,parts});for(const o of parts){const m=o.material;if(!materialIds.has(m)){materialIds.set(m,materials.length);materials.push(m)}}}
 if(!plans.length)return {setEnabled(){},dispose(){},get stats(){return {batches:0,sourceDraws:0,savedDraws:0,triangles:0}}};
 const data=new Float32Array(materials.length*4);
 materials.forEach((m,i)=>{data[i*4]=1;data[i*4+1]=m.roughness;data[i*4+2]=m.metalness;data[i*4+3]=1});
 const orm=new T.DataTexture(data,materials.length,1,T.RGBAFormat,T.FloatType);orm.name='AIR licensed solid surfaces exact linear roughness & metalness';orm.magFilter=orm.minFilter=T.NearestFilter;orm.generateMipmaps=false;orm.colorSpace=T.NoColorSpace;orm.needsUpdate=true;
 const mat=new T.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:1,metalness:1,roughnessMap:orm,metalnessMap:orm,side:T.DoubleSide});
 mat.name='AIR licensed opaque original PBR surface batch';
 let disposed=false,enabled=false,triangles=0,sourceDraws=0;
 for(const p of plans){const g=mergedSolids(p.parts,materialIds,materials.length),batch=p.batch=new T.Mesh(g,mat);batch.name=p.pivot.name+'-air-solid-batch';batch.visible=false;p.pivot.add(batch);triangles+=count(g);sourceDraws+=p.parts.length}
 function setEnabled(on,shadows){if(disposed)return;enabled=!!on;for(const p of plans){for(const o of p.parts){o.visible=!enabled;o.castShadow=shadows;o.receiveShadow=shadows}p.batch.visible=enabled;p.batch.castShadow=shadows;p.batch.receiveShadow=shadows}}
 function dispose(){if(disposed)return;setEnabled(false,false);disposed=true;for(const p of plans){p.batch.removeFromParent();p.batch.geometry.dispose()}mat.dispose();orm.dispose()}
 return {setEnabled,dispose,get stats(){return {enabled,batches:plans.length,sourceDraws,savedDraws:sourceDraws-plans.length,triangles}}};
}
// Original cockpit uses only three shared material objects. Merge each group
// without material approximation or world transforms, preserve its protected
// cabin ancestor so original damage/driver fit behavior stays untouched.
export function mergeSharedCockpitMaterials(cabin){
 const bins=new Map();for(const o of cabin.children){if(!o.isMesh||Array.isArray(o.material))continue;if(!bins.has(o.material))bins.set(o.material,[]);bins.get(o.material).push(o)}
 for(const [mat,parts] of bins){if(parts.length<2)continue;const gs=parts.map(o=>{o.updateMatrix();return o.geometry.clone().applyMatrix4(o.matrix)}),g=mergeGeometries(gs,false);gs.forEach(g=>g.dispose());if(!g)continue;g.computeBoundingBox();g.computeBoundingSphere();const batch=new T.Mesh(g,mat);batch.name='AIR original cockpit material batch';for(const o of parts){o.removeFromParent();o.geometry.dispose()}cabin.add(batch)}
}

