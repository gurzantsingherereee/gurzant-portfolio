import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {createDowntownBoulevard,generateBoulevardAtlas} from '../assets/drone/downtown-boulevard.js';

const layout=JSON.parse(readFileSync(new URL('../assets/drone/downtown/layout.json',import.meta.url)));
const atlas=generateBoulevardAtlas(),again=generateBoulevardAtlas();
assert.equal(atlas.width,1024);assert.equal(atlas.height,512);
for(const k of ['color','packed','normal','emission'])assert.deepEqual(atlas[k],again[k],'deterministic '+k);
assert(atlas.normal.some((n,i)=>i%4===0&&n!==128));
assert(atlas.emission.some((n,i)=>i%4===0&&n>85));
assert(atlas.packed.some((n,i)=>i%4===1&&n<135));
const model=createDowntownBoulevard(layout),{root,stats}=model;
assert.equal(stats.sections.length,8);assert.equal(stats.retailFrontages,8);assert.equal(new Set(stats.sections.map(s=>s.retailLabel)).size,8);assert.equal(new Set(stats.sections.map(s=>s.style)).size,4);
assert(stats.bays>170&&stats.bays<500);assert(stats.triangles<6000);assert.equal(root.children.length,2);
const contains=(x,y,z)=>layout.colliders.some(([cx,cz,w,d,h])=>Math.abs(x-cx)<=w/2+.002&&Math.abs(z-cz)<=d/2+.002&&y>=-.002&&y<=h+.002);
let vertices=0;
for(const mesh of root.children){const p=mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){assert(contains(p.getX(i),p.getY(i),p.getZ(i)),[p.getX(i),p.getY(i),p.getZ(i)].join(','));vertices++;}}
root.updateMatrixWorld(true);
let rays=0;
for(const section of stats.sections){
 const [x,z,w,d,h]=layout.colliders[section.index],side=x<0?1:-1;
 for(const y of [1.1,1.7,2.3,4.3,7.3,10.5])for(const offset of [-d*.23,d*.043,d*.27]){
  const eye=new T.Vector3(x+side*(w/2+5),y,z+offset),ray=new T.Raycaster(eye,new T.Vector3(-side,0,0),0,6.2);
  const hit=ray.intersectObjects(root.children,false)[0];assert(hit&&contains(hit.point.x,hit.point.y,hit.point.z),'street-facing ray '+section.index+' '+y);rays++;
 }
}
const mat=root.children[0].material;
assert(mat.normalMap&&mat.aoMap&&mat.emissiveMap&&mat.roughnessMap);
model.setTier('low');assert.equal(mat.normalMap,null);assert.equal(mat.aoMap,null);assert(mat.map&&mat.emissiveMap&&mat.roughnessMap);
model.setTier('medium');assert.equal(mat.normalMap,null);assert(mat.aoMap);
model.setTier('high');assert(mat.normalMap&&mat.aoMap);
let released=0;for(const m of [mat.map,mat.aoMap,mat.normalMap,mat.emissiveMap])m.addEventListener('dispose',()=>released++);
model.dispose();assert.equal(released,4);
console.log(JSON.stringify({...stats,containedVertices:vertices,actualStreetRayHits:rays,atlasResourcesDisposed:released}));
