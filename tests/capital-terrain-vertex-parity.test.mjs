// Actual city terrain, exact fingerprints from the pristine prior production
// revision, plus override fallback (no stale profile cache). CPU fixture only.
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
for(const [lite,expected] of [[true,{digest:'82c9d672ce773419c08d3ad1b88422880909b0df5f2e5a62b08f8521c3f2dd6c',meshes:12,verts:82530,indices:487710}],[false,{digest:'e17afc47e48a81c9269e50e3a04f24c8a50581c281639bf505bc03c7d7fe8443',meshes:12,verts:160985,indices:957090}]]){
 test('capital terrain exact pristine mesh and custom height override fallback '+(lite?'Low':'High'),()=>{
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
