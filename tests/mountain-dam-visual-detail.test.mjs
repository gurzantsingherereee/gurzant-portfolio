// Exact pre-enhancement physical dam data measured from parent combined
// tree 7e7875c5; the first original vertices in each of four batches are
// bit-identical. New trim never registers a collision or changes a road.
import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {createHash} from 'node:crypto';import {ORGANIC_CITY as plan} from '../assets/drone/planning/organic-plan.js';import {createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';import {createMountainDamStructure} from '../assets/drone/mountain-dam-structure.js';import {createMountainDamStructure as beforeStructure} from './fixtures/dam-structure-before.js';import {damConcretePixels} from '../assets/drone/mountain-dam-material.js';import {planDamScenery,createDamScenicGround,DAM_SCENIC_BUDGETS} from '../assets/drone/mountain-dam-scenery.js';import {planMountainForest,mountainRoadHit} from '../assets/drone/planning/mountain-geography.js';import {DAM_CREST} from '../assets/drone/planning/mountain-dam-geography.js';import {grassMeshHeight} from '../assets/drone/grass-detail.js';
const H=v=>createHash('sha256').update(typeof v==='string'?v:Buffer.from(v.buffer,v.byteOffset,v.byteLength)).digest('hex');
const originalPositions=[[3312,'2626cc81827e5ecc7fe86de76d4a2b4100506e45c2996834fbe8aa3e8dfc5a92'],[5184,'f54d88909d6b4782a9145c854a6c805512a4e5b37c92a7313d41de63e13204ee'],[144,'53dff9b469e741de8c57f39f1128ee46e367fcc55592d943dcecff93c5d8a655'],[864,'5e585b587e2ed588cafa3bb15c95c09a96969addfdebf209f1c5f223f52a993f']];
const originalColliders='7bbd9f3deeca125736139dab90968624ccfc78d726c1febad793fae12b147bc2';
test('original cast concrete maps deterministic and correctly encoded',()=>{
 const a=damConcretePixels(),b=damConcretePixels();for(const k of ['color','normal','arm'])assert.deepEqual(a[k],b[k]);assert.equal(a.size,192);
 for(let i=0;i<a.arm.length;i+=4){assert.equal(a.arm[i+2],0);assert(a.arm[i]>120&&a.arm[i+1]>210);assert(a.normal[i+2]>190);assert.equal(a.color[i+3],255)}
 assert(new Set(a.color.filter((_,i)=>i%4===0)).size>40);
});
for(const lite of [true,false])test('actual dam geometry, all physical solids and safe surveyed detail '+(lite?'Low':'High'),()=>{
 const scene=new T.Scene(),profile=createOrganicTerrainProfile(plan),terrain=createOrganicTerrain(scene,plan,{profile,lite,reservoirVisuals:false}),dam=createMountainDamStructure(scene,profile,{lite}),old=beforeStructure(scene,profile,{lite});let dressing;
 try{
  assert.equal(dam.solids.length,132);assert.deepEqual(dam.solids,old.solids);if(lite)assert.equal(H(JSON.stringify(dam.solids)),originalColliders);assert.equal(dam.root.children.length,4);
  for(const [i,[len,hash]] of originalPositions.entries()){const g=dam.root.children[i].geometry,prior=old.root.children[i].geometry.attributes.position.array;assert.deepEqual(g.attributes.position.array.slice(0,prior.length),prior);if(lite)assert.equal(H(prior),hash);assert.equal(g.attributes.uv.count,g.attributes.position.count);assert.equal(g.attributes.color.count,g.attributes.position.count)}
  const concrete=dam.root.children.map(o=>o.material).filter(m=>m.map);assert.equal(concrete.length,2);assert.equal(concrete[0].map.colorSpace,T.SRGBColorSpace);assert.equal(dam.materials.normal.colorSpace,T.NoColorSpace);
  dam.setTier('low');assert(concrete.every(m=>!m.normalMap&&!m.aoMap&&!m.roughnessMap));dam.setTier('high');assert(concrete.every(m=>m.normalMap&&m.aoMap===m.roughnessMap));dam.setTier('low');
  const forest=planMountainForest(profile),args={solids:dam.solids,forest},detail=planDamScenery(profile,terrain.ground,terrain.stats.grid,args);assert.deepEqual(detail,planDamScenery(profile,terrain.ground,terrain.stats.grid,args));
  assert(detail.under.length>=12&&detail.stones.length>=12&&detail.tufts.length>=40);
  for(const p of detail.accepted){assert.equal(p.y,grassMeshHeight(terrain.ground,terrain.stats.grid,p.x,p.z));assert(!profile.waterAt(p.x,p.z,p.radius+.30));assert((mountainRoadHit(p.x,p.z)?.edge??Infinity)>=p.radius+1.45);assert(!dam.solids.some(b=>p.x>b.minX-p.radius-.25&&p.x<b.maxX+p.radius+.25&&p.z>b.minZ-p.radius-.25&&p.z<b.maxZ+p.radius+.25))}
  dressing=createDamScenicGround(scene,detail,{tier:lite?'low':'high'});for(const tier of ['low','medium','high']){dressing.setTier(tier);dressing.update(DAM_CREST,0);const b=DAM_SCENIC_BUDGETS[tier],s=dressing.stats;assert(s.draws<=2&&s.tufts<=b.tufts&&s.stones<=b.stones);assert(s.triangles<=b.tufts*30+b.stones*80);console.log({lite,tier,planned:{under:detail.under.length,stones:detail.stones.length,tufts:detail.tufts.length},draws:s.draws,triangles:s.triangles});dressing.update({x:1000,z:1000},0);assert.equal(dressing.stats.draws,0)}
  assert.deepEqual(dam.solids,old.solids);
 }finally{dressing?.dispose();dam.dispose();old.dispose();terrain.dispose()}assert.equal(scene.children.length,0);
});
