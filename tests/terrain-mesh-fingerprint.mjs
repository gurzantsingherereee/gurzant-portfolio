// Actual Low/High city terrain meshes, without constructing the full game.
// --module=... can select a baseline module in the planning directory.
import * as T from 'three';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {ORGANIC_CITY as plan} from '../assets/drone/planning/organic-plan.js';
const filename=process.argv.find(a=>a.startsWith('--module='))?.slice(9)||'organic-terrain.js';
const {createOrganicTerrainProfile:P,createOrganicTerrain:M}=await import(new URL('../assets/drone/planning/'+filename,import.meta.url));
const h=createHash('sha256'),result=[];
const append=v=>h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));
for(const lite of [true,false]){
 const scene=new T.Scene(),profile=P(plan),start=performance.now(),terrain=M(scene,plan,{profile,lite,reservoirVisuals:false,includeRetainedRiverSurface:true});
 const ms=performance.now()-start;
 let vertices=0,indices=0,meshes=0;
 terrain.root.traverse(o=>{
  if(!o.isMesh)return;
  meshes++;h.update(o.name);append(new Float64Array(o.position.toArray()));append(new Float64Array(o.quaternion.toArray()));append(new Float64Array(o.scale.toArray()));
  const g=o.geometry;
  for(const k of Object.keys(g.attributes).sort()){h.update(k);append(g.attributes[k].array);}
  if(g.index){append(g.index.array);indices+=g.index.count;}
  if(o.isInstancedMesh)append(o.instanceMatrix.array);
  vertices+=g.attributes.position.count;
 });
 h.update(JSON.stringify(terrain.stats));result.push({lite,ms,vertices,indices,meshes,stats:terrain.stats});terrain.dispose();
 assert.equal(scene.children.length,0);
}
const digest=h.digest('hex'),expected=process.argv.find(a=>a.startsWith('--expect='))?.slice(9);
if(expected)assert.equal(digest,expected);
console.log(JSON.stringify({digest,result}));
