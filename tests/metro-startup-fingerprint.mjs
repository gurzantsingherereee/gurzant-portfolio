// Real standalone metro construction, not a GPU or hardware FPS benchmark.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {metroMaterials,buildMetroInfrastructure} from '../assets/drone/metro-detail.js';
globalThis.document={createElement(){return {width:640,height:160,getContext:()=>new Proxy({measureText:s=>({width:String(s).length*10})},{get:(o,k)=>k in o?o[k]:()=>{}})}}};
const expected=process.argv.find(a=>a.startsWith('--expect='))?.slice(9);
const times=[],digests=[];
const {Session}=await import('node:inspector'),session=new Session();session.connect();const post=(name,params={})=>new Promise((resolve,reject)=>session.post(name,params,(e,v)=>e?reject(e):resolve(v)));await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:500});await post('Profiler.start');
for(const lite of [true,false]){
 for(let run=0;run<3;run++){
  const scene=new T.Scene(),root=new T.Group(),M=metroMaterials(),colliders=[],railPillars=[],signTextures=[];scene.add(root);
  const t=performance.now(),model=buildMetroInfrastructure({scene,root,lite,materials:M,colliders,railPillars,signTextures});const elapsed=performance.now()-t;
  const h=createHash('sha256'),append=v=>h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));let meshes=0,vertices=0,indices=0;
  scene.traverse(o=>{if(!o.isMesh)return;meshes++;h.update(o.name);for(const k of ['position','quaternion','scale'])append(new Float64Array(o[k].toArray()));
   const g=o.geometry;for(const key of Object.keys(g.attributes).sort()){h.update(key);const a=g.attributes[key].array;append(a)}if(g.index){h.update(g.index.array.constructor.name);append(g.index.array);indices+=g.index.count}if(o.isInstancedMesh)append(o.instanceMatrix.array);vertices+=g.attributes.position.count});
  h.update(JSON.stringify([colliders,railPillars,model.stats]));const digest=h.digest('hex');digests.push(digest);times.push({lite,run,elapsed,meshes,vertices,indices,colliders:colliders.length,piers:railPillars.length,digest});
  model.dispose();scene.traverse(o=>{if(o.isMesh)o.geometry.dispose()});Object.values(M).forEach(m=>m.dispose());signTextures.forEach(t=>t.dispose());
 }
}
const {profile}=await post('Profiler.stop');session.disconnect();const nodes=new Map(profile.nodes.map(n=>[n.id,n])),total=new Map(),self=new Map(),parents=new Map();for(const n of profile.nodes)for(const id of n.children||[])parents.set(id,n.id);
for(let i=0;i<profile.samples.length;i++){const dt=profile.timeDeltas[i],id=profile.samples[i];self.set(id,(self.get(id)||0)+dt);for(let n=id;n;n=parents.get(n))total.set(n,(total.get(n)||0)+dt)}
const data=[...total].sort((a,b)=>b[1]-a[1]).slice(0,15).map(([id,us])=>({fn:nodes.get(id).callFrame.functionName,file:nodes.get(id).callFrame.url.split('/').at(-1),ms:Math.round(us/1000),selfMs:Math.round((self.get(id)||0)/1000)}));
assert(digests.slice(0,3).every(s=>s===digests[0]));assert(digests.slice(3).every(s=>s===digests[3]));const digest=createHash('sha256').update(digests[0]+digests[3]).digest('hex');if(expected)assert.equal(digest,expected);
console.log(JSON.stringify({digest,times,profile:data}));
