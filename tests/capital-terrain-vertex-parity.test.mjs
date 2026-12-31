// Actual city terrain exact fingerprints after the scoped upper pool and cascade.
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
for(const [lite,expected] of [[true,{digest:'9a904d27cd84444171e31bffd80f5c0261b9f17713045c5b667d9309fa9f46e2',meshes:15,verts:90234,indices:497478}],[false,{digest:'5b253808fbcc10700e8f2c2a798b1488d6e6ceac120cee8ed3578dde54a4ef04',meshes:15,verts:172186,indices:971892}]]){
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
