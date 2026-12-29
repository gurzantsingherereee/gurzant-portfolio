import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createStaticTriangleStream,partitionStaticTriangles} from '../assets/drone/static-triangle-stream.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';
import {removeLegacyHighway} from '../assets/drone/transport.js';
import {DISTRICTS} from '../assets/drone/flight.js';
import {originalDowntownHighway} from '../assets/drone/traffic-paths.js';

function proof(mesh,camera,stream,source,raw,partition){
 mesh.updateWorldMatrix(true,false);camera.updateWorldMatrix(true,false);
 const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 const selected=partition.cells.filter(c=>f.intersectsBox(c.box.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.08)));
 const expected=selected.flatMap(c=>Array.from(partition.packed.subarray(c.start,c.start+c.count)));
 const g=mesh.geometry;
 mesh.onBeforeRender(null,mesh.parent,camera,g,mesh.material,null);
 assert.equal(stream.stats.selected,selected.length);
 assert.equal(stream.stats.submitted,expected.length/3);
 if(expected.length===partition.packed.length)assert.equal(g.index,source);
 else{
  assert.equal(g.drawRange.count,expected.length);
  assert.deepEqual(Array.from(g.index.array.subarray(0,g.drawRange.count)),expected);
 }
 mesh.onAfterRender();assert.equal(g.index,source);assert.equal(g.index?.array,raw);assert.equal(g.drawRange.count,Infinity);
 return expected;
}
for(const indexed of [true,false]){
 test('Actual render-only origin scope keeps cached static triangle selections exact, indexed='+indexed,()=>{
  const plane=new T.PlaneGeometry(2000,1600,40,32).rotateX(-Math.PI/2);
  const g=indexed?plane:plane.toNonIndexed(),mesh=new T.Mesh(g,new T.MeshBasicMaterial());
  const scene=new T.Scene(),chunk=new T.Group();scene.add(chunk);chunk.add(mesh);
  chunk.position.set(998500,0,-560000);
  const camera=new T.PerspectiveCamera(65,.75,.15,460);
  const source=g.index,raw=source?.array,partition=partitionStaticTriangles(g),stream=createStaticTriangleStream(mesh,{minTriangles:1});
  const positions=[[998520,-560020],[999030,-560020],[999035,-559895],[999600,-560980],[998495,-560010]];
  const origins=new Set();let nonempty=0;
  for(const [x,z] of positions){
   camera.position.set(x,25,z);camera.lookAt(x+130,-1,z-160);
   scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
   const before=mesh.matrixWorld.clone(),projection=camera.matrixWorld.clone();
   const absolute=proof(mesh,camera,stream,source,raw,partition);
   withFloatingOrigin(scene,camera,o=>{
    origins.add(o.x+':'+o.z);
    const a=proof(mesh,camera,stream,source,raw,partition),b=proof(mesh,camera,stream,source,raw,partition);
    assert.deepEqual(a,absolute);assert.deepEqual(b,absolute);
    if(a.length)nonempty++;
   });
   assert.deepEqual(mesh.matrixWorld.elements,before.elements);
   assert.deepEqual(camera.matrixWorld.elements,projection.elements);
   assert.deepEqual(proof(mesh,camera,stream,source,raw,partition),absolute);
  }
  assert(origins.size>=3&&nonempty>=3,'crossed several real snapped origins');
  g.dispose();if(!indexed)plane.dispose();mesh.material.dispose();
 });
}
test('Actual authored highway pruning precedes stream partition; compact draw never resurrects removed source triangles',()=>{
 const district=DISTRICTS.find(d=>d.id==='tech'),point=originalDowntownHighway.points[0],x=point.x-district.x,z=point.z-district.z;
 const vertices=[],triangle=(a,b,y)=>vertices.push(a,y,b,a+.05,y,b,a,y,b+.05);
 // A genuine local strip at the old authored flyover height, followed by
 // legitimate ground triangles spanning enough cells for an active stream.
 triangle(x,z,2.45);
 for(let i=0;i<40;i++)triangle(-300+(i%8)*85,-180+Math.floor(i/8)*85,.01);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(Array.from({length:vertices.length/3},(_,i)=>i));
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial({name:'warm limestone'}));
 assert.equal(removeLegacyHighway(mesh,district),1);
 assert.equal(g.index.count,120);assert(!Array.from(g.index.array).includes(0));
 const source=g.index,raw=source.array,partition=partitionStaticTriangles(g),stream=createStaticTriangleStream(mesh,{minTriangles:1}),camera=new T.PerspectiveCamera(65,1,.15,200);
 const scene=new T.Scene();scene.add(mesh);let found=0;
 for(let i=0;i<12;i++){
  camera.position.set(-300+(i%8)*85,24,-160+Math.floor(i/8)*85);camera.lookAt(camera.position.x,0,camera.position.z-30);
  scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
  const a=proof(mesh,camera,stream,source,raw,partition);found+=a.length;
  assert(a.every(n=>n>=3),'removed highway vertices must never enter compact draws');
 }
 assert(found>0);assert.equal(stream.stats.full,40);
 g.dispose();mesh.material.dispose();
});

import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';

test('Actual northern highway regrades a previously partitioned city terrain; cached AABBs follow its vertex version and restore',()=>{
 const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),terrain=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true}),mesh=terrain.ground,g=mesh.geometry,source=g.index,raw=source.array;
 const stream=createStaticTriangleStream(mesh,{tier:'low',size:64}),before=partitionStaticTriangles(g,64);
 const p=g.attributes.position,initialY=Float32Array.from({length:p.count},(_,i)=>p.getY(i));
 const camera=new T.PerspectiveCamera(10,1,.15,95);
 scene.updateMatrixWorld(true);camera.position.set(-112,12,-650);camera.lookAt(-112,11,-700);
 // Populate the exact cache before the actual game mutates the shared mesh.
 proof(mesh,camera,stream,source,raw,before);
 const road=createContinentalHighway(scene,{terrain:createContinentalProfile(base),groundMesh:mesh});
 assert(road.stats.terrainChangedVertices>300,'actual city-ground cut/fill occurred after stream attachment');
 const changed=[];for(let i=0;i<p.count;i++)if(Math.abs(p.getY(i)-initialY[i])>.1)changed.push({i,delta:Math.abs(p.getY(i)-initialY[i])});
 changed.sort((a,b)=>b.delta-a.delta);
 const after=partitionStaticTriangles(g,64);
 assert.deepEqual(after.packed,before.packed,'vertex Y-only mutation preserves spatial triangle packing');
 let different=0;
 const counts=(partition)=>{
  camera.updateMatrixWorld(true);
  const f=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  return partition.cells.filter(c=>f.intersectsBox(c.box.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.08))).map(c=>c.key).join('|');
 };
 // Skim either side of the altered elevation range to deliberately produce
 // changed AABB/frustum membership. Repeated calls ensure the cached view
 // remains exact, not merely a once-per-frame recomputation.
 for(const {i} of changed.slice(0,12)){
  const x=p.getX(i),z=p.getZ(i),lo=Math.min(p.getY(i),initialY[i]),hi=Math.max(p.getY(i),initialY[i]);
  for(const height of [lo+.2,(lo+hi)/2,hi-.1]){
   camera.position.set(x-10,height,z+8);camera.lookAt(x,height,z);
   if(counts(before)!==counts(after))different++;
   const a=proof(mesh,camera,stream,source,raw,after),b=proof(mesh,camera,stream,source,raw,after);
   assert.deepEqual(a,b);
  }
 }
 // Even if a specific camera path does not straddle a cell frustum, the
 // actual changed local bounds must differ somewhere, which validates why the
 // position-version invalidation is needed.
 const changedBounds=before.cells.filter((c,i)=>!c.box.equals(after.cells[i].box)).length;
 assert(changedBounds>0,'actual cut/fill changes terrain cell bounds');
 road.dispose();assert.deepEqual(Float32Array.from({length:p.count},(_,i)=>p.getY(i)),initialY);
 for(const {i} of changed.slice(0,8)){const x=p.getX(i),z=p.getZ(i),y=p.getY(i);camera.position.set(x-10,y+2,z+8);camera.lookAt(x,y,z);proof(mesh,camera,stream,source,raw,before);}
 console.log({terrainChangedVertices:road.stats.terrainChangedVertices,changedBounds,frustaAffected:different});
 terrain.dispose();
});

test('A same-camera vertex Y change actually crosses frustum and invalidates cached selection',()=>{
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([
  -1,200,-1, 1,200,-1, 0,200,1,
  100,0,0, 101,0,0, 100,0,1,
  200,0,0, 201,0,0, 200,0,1
 ],3));
 // First triangle straddles a centroid cell boundary only in its bounds; the
 // packed index assignment is unaffected by Y-only highway-like edits.
 g.setIndex([0,1,2,3,4,5,6,7,8]);
 const mesh=new T.Mesh(g,new T.MeshBasicMaterial()),scene=new T.Scene();scene.add(mesh);
 const camera=new T.PerspectiveCamera(40,1,.15,100);camera.position.set(0,10,20);camera.lookAt(0,0,0);
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const source=g.index,raw=source.array,stream=createStaticTriangleStream(mesh,{minTriangles:1,size:48});
 const original=partitionStaticTriangles(g,48);
 assert.deepEqual(proof(mesh,camera,stream,source,raw,original),[]);
 const p=g.attributes.position;for(let i=0;i<3;i++)p.setY(i,0);p.needsUpdate=true;g.computeBoundingSphere();
 const newPartition=partitionStaticTriangles(g,48);
 assert.deepEqual(proof(mesh,camera,stream,source,raw,newPartition),[0,1,2]);
 assert.deepEqual(proof(mesh,camera,stream,source,raw,newPartition),[0,1,2]);
 for(let i=0;i<3;i++)p.setY(i,200);p.needsUpdate=true;g.computeBoundingSphere();
 assert.deepEqual(proof(mesh,camera,stream,source,raw,original),[]);
 g.dispose();mesh.material.dispose();
});
