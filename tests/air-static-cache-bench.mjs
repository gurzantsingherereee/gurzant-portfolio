// CPU microbenchmark only, using synthetic geometry. No GPU, assets or gameplay FPS.
// Run on this branch: node tests/air-static-cache-bench.mjs
// For comparison: git show 6513b4e:assets/drone/static-triangle-stream.js > baseline.js
// node tests/air-static-cache-bench.mjs ../baseline.js
import * as T from 'three';
import assert from 'node:assert/strict';
const modules = [await import('../assets/drone/static-triangle-stream.js')];
if(process.argv[2]) modules.unshift(await import(process.argv[2]));
const geo = new T.PlaneGeometry(1200,960,240,192).rotateX(-Math.PI/2);
const camera=new T.PerspectiveCamera(66,390/844,.075,800);
const streams=modules.map(m=>m.createStaticTriangleStream(new T.Mesh(geo.clone(),new T.MeshBasicMaterial())));
function run(s,moving,n) {
 let sum=0;
 const start=performance.now();
 for(let i=0;i<n;i++){
  const t=moving?i*.002:0;
  camera.position.set(180*Math.sin(t),15,180*Math.cos(t));
  camera.rotation.set(-.08,t,0,'YXZ');
  sum+=s.select(camera)??geo.index.count;
 }
 return {us:(performance.now()-start)*1000/n,sum};
}
for(const moving of [true,false]){
 const times=streams.map(()=>[]);
 for(const s of streams)run(s,moving,1000);
 for(let r=0;r<9;r++){
  const order=[...streams.keys()];if(r%2)order.reverse();
  const sums=order.map(i=>{const result=run(streams[i],moving,3000);times[i].push(result.us);return result.sum});
  assert.equal(new Set(sums).size,1);
 }
 console.log({moving,cells:streams[0].stats.cells,triangles:streams[0].stats.full,medianMicroseconds:times.map(t=>t.sort((a,b)=>a-b)[4])});
}
