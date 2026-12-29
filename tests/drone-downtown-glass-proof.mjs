// Actual shipped compressed original GLB, real decoded meshes, Downtown only.
// Material changes allowed solely in documented facade categories. No new
// artwork, road, roof, collider or helipad substitution.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const bytes=gunzipSync(readFileSync(new URL('../assets/drone/downtown/downtown.glb.bin',import.meta.url))),layout=JSON.parse(readFileSync(new URL('../assets/drone/downtown/layout.json',import.meta.url)));
const before=new Map(JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString()).materials.map(m=>[m.name,m]));
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
try{
 const {createDowntown,downtownColliders}=await server.ssrLoadModule('/assets/drone/downtown.js');
 for(const lite of [true,false]){
  const scene=new T.Scene(),model=createDowntown(scene,new Map(),lite,{x:113,z:-90},null,{value:0});
  assert(await model.ready);const materials=new Map(),glazingMeshes=[];
  model.root.traverse(o=>{if(o.isMesh&&before.has(o.material.name)){materials.set(o.material.name,o.material);if(/^glass [0-3]$|^occupied warm window$/.test(o.material.name))glazingMeshes.push(o)}});
  const glass=[...materials.values()].filter(m=>/^glass [0-3]$/.test(m.name));assert.equal(glass.length,4);
  for(const m of glass){assert(m.roughness>=.44&&m.roughness<=.53);assert(m.metalness<.025&&m.envMapIntensity<=.7);assert(m.vertexColors);}
  const warm=materials.get('occupied warm window');assert(warm.emissiveIntensity<.25&&warm.emissiveIntensity>0);assert(warm.vertexColors);
  for(const g of glazingMeshes){const c=g.geometry.attributes.color;assert.equal(c.count,g.geometry.attributes.position.count);assert(c.array.every(Number.isFinite));assert(new Set(c.array).size>3);}
  const street=model.root.getObjectByName('Downtown architectural podium frontage'),boxes=downtownColliders({x:113,z:-90});assert(street);
  assert.equal(street.userData.frontages.length,12);assert(street.children.length<=5);assert(street.userData.triangles<3000);
  // Each added physical vertex remains in one of the exact original tower
  // body colliders, preventing any new blocked road/sidewalk. No new colliders.
  let vertices=0;for(const o of street.children){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+113,y=p.getY(i)-.25,z=p.getZ(i)-90;assert(boxes.some(b=>x>=b.minX-.005&&x<=b.maxX+.005&&z>=b.minZ-.005&&z<=b.maxZ+.005&&y>=b.minY-.005&&y<=b.maxY+.005),'added frontage outside original solid');vertices++;}}
  assert.equal(model.root.children.filter(o=>o.name.startsWith('Supported campaign')).length,layout.billboards.length);
  assert(model.root.userData.roofHelipadTrianglesRemoved>=0);
  let disposed=0;for(const o of street.children)o.material.addEventListener('dispose',()=>disposed++);
  model.dispose();assert(!model.root.parent);assert.equal(disposed,street.children.length);
  console.log(JSON.stringify({tier:lite?'Low':'High',glassMaterials:glass.length,occupiedWindowEmission:warm.emissiveIntensity,streetfronts:street.userData.frontages.length,newDraws:street.children.length,addedTriangles:street.userData.triangles,containedVertices:vertices,originalCampaignHosts:layout.billboards.length,materialDisposals:disposed}));
 }
}finally{await server.close()}
