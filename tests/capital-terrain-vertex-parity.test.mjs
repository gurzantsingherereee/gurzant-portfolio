// Actual western dam spillway in exact base tree 4335d230: independent prior comparison
// preserves 82,565 Low / 161,147 High original vertices outside damScope(...,30),
// all 16,244 dry/wet/height samples outside that scope and seven original water meshes.
// Actual city terrain exact fingerprints after scoped tributary.
// Previous upper pool tree 34db5bd88 was independently compared on all original
// vertices outside tributaryScope(...,30): 81,574 Low / 159,521 High, zero
// position, normal, colour or UV changes; existing upper pool and cascade meshes identical.
// Previous 69306732 lower reach was independently compared on all original
// vertices outside upperScope(...,30): 82,070 Low / 160,937 High, zero
// missing and zero different position, normal, color or UV components.
// Prior 0a47fa production was independently compared byte-for-byte outside
// the new reach (78,552 Low / 154,595 High original vertices unchanged).
// The new full digest deliberately includes only the approved added river and
// adaptive shoreline mesh; custom height override fallback remains exact.
import * as T from 'three';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import test from 'node:test';
import {ORGANIC_CITY as plan} from '../assets/drone/planning/organic-plan.js';
import architecture from '../assets/drone/planning/organic-architecture-data.json' with {type:'json'};
import backlot from '../assets/drone/planning/organic-backlot-data.json' with {type:'json'};
import metro from '../assets/drone/planning/metro-station-ground-protected.json' with {type:'json'};
import {createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
const graded=architecture.lots.map(l=>({...l.bounds,y:l.building.y}));
for(const l of architecture.clearanceRemoved||[])graded.splice(l.gradeOrder,0,{...l.bounds,y:l.y});
const opts={plots:[...graded,...backlot.lots.map(l=>({...l.bounds,y:l.building.y}))],protectedBounds:[...architecture.fixed,...metro]};
const hashField=(h,v)=>{if(v)h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength))};
function fingerprint(terrain){
 const h=createHash('sha256');let meshes=0,verts=0,indices=0;
 terrain.root.traverse(o=>{if(!o.isMesh)return;meshes++;h.update(o.name);hashField(h,new Float64Array([...o.position.toArray(),...o.quaternion.toArray(),...o.scale.toArray()]));const g=o.geometry;
  for(const k of Object.keys(g.attributes).sort()){h.update(k);hashField(h,g.attributes[k].array)}
  if(g.index){hashField(h,g.index.array);indices+=g.index.count}if(o.isInstancedMesh)hashField(h,o.instanceMatrix.array);verts+=g.attributes.position.count;
 });
 h.update(JSON.stringify(terrain.stats));return{digest:h.digest('hex'),meshes,verts,indices};
}
for(const [lite,expected] of [[true,{digest:'432480c7cc7562fdb798e0b3374e657b18fb92593d234fa6813f4586651e42e0',meshes:18,verts:95304,indices:505254}],[false,{digest:'52aee2a8e442821f9bebf12be4f2c331304b6048e1ee08f6ed00b6aa874cdf37',meshes:18,verts:182287,indices:988182}]]){
 test('capital terrain exact scoped river mesh and custom height override fallback '+(lite?'Low':'High'),()=>{
  const scene=new T.Scene(),profile=createOrganicTerrainProfile(plan,opts);
  assert.deepEqual(profile.diagnostics,{plotInletConflicts:[],leftmost:-265,forced:false,inlet:true,roadSegments:8956});
  const a=createOrganicTerrain(scene,plan,{profile,lite,lazyReservoir:true});
  try{assert.deepEqual(fingerprint(a),expected);}finally{a.dispose()}
  const height=profile.heightAt;let calls=0;profile.heightAt=(x,z)=>{calls++;return height(x,z)};
  const b=createOrganicTerrain(scene,plan,{profile,lite,lazyReservoir:true});
  try{assert(calls>=b.stats.vertices,'custom sampler was not called for every actual vertex');assert.deepEqual(fingerprint(b),expected)}
  finally{b.dispose();profile.heightAt=height}
  assert.equal(scene.children.length,0,'all meshes disposed');
 });
}
