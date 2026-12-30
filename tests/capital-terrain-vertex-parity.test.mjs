// Actual city terrain exact fingerprints after the scoped north reach addition.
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
for(const [lite,expected] of [[true,{digest:'dec1bec47117826719cb0cbaee701cd392dcdf23377501af4c07535bf2c64fd6',meshes:13,verts:88241,indices:496140}],[false,{digest:'f80025b09910732218d6cb760460deea3495dedcadbef506533425aaddac1c52',meshes:13,verts:169380,indices:969852}]]){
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
