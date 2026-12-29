import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {createStaticTriangleStream,partitionStaticTriangles} from '../assets/drone/static-triangle-stream.js';
function sample(indexed){const n=24,p=[];for(let i=-n;i<n;i++){const x=i*30;p.push(x,0,-100,x+1,0,-100,x,1,-100)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(indexed)g.setIndex([...Array(p.length/3).keys()].reverse());g.computeBoundingSphere();return g;}
for(const indexed of [false,true])test('exact visible cells and physics source restore '+indexed,()=>{
 const g=sample(indexed),original=g.index,raw=original?.array,originalValues=raw?.slice(),mesh=new T.Mesh(g,new T.MeshBasicMaterial()),camera=new T.PerspectiveCamera(45,1,.1,400);camera.position.set(0,3,0);camera.lookAt(0,0,-100);mesh.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 const part=partitionStaticTriangles(g,32),s=createStaticTriangleStream(mesh,{size:32,minTriangles:1});assert(s);
 assert.equal(part.packed.length,g.attributes.position.count);assert.deepEqual([...part.packed].sort((a,b)=>a-b),[...Array(g.attributes.position.count).keys()]);
 const count=s.select(camera);assert(count>0&&count<part.packed.length);
 mesh.onBeforeRender(null,null,camera,g,mesh.material,null);assert(g.index);assert.equal(g.drawRange.count,count);
 const visible=new Set([...g.index.array.slice(0,count)]),v=new T.Vector3();
 // Every vertex in camera clip space must belong to a selected triangle.
 for(let i=0;i<g.attributes.position.count;i++){v.fromBufferAttribute(g.attributes.position,i).project(camera);if(Math.abs(v.x)<=1&&Math.abs(v.y)<=1&&Math.abs(v.z)<=1)assert(visible.has(i))}
 mesh.onAfterRender();assert.equal(g.index,original);assert.equal(g.drawRange.count,Infinity);if(indexed){assert.equal(g.index.array,raw);assert.deepEqual(raw,originalValues)}
 // Simulate an exception / render finally: source immediately restored.
 camera.lookAt(300,0,-100);camera.updateMatrixWorld(true);mesh.onBeforeRender(null,null,camera,g,mesh.material,null);s.restore();assert.equal(g.index,original);assert.equal(g.drawRange.count,Infinity);
 s.setTier('high');mesh.onBeforeRender(null,null,camera,g,mesh.material,null);assert.equal(g.index,original);assert.equal(g.drawRange.count,Infinity);if(indexed)assert.deepEqual(original.array,originalValues);
 g.dispose();assert(g.index,'GPU stream index included in disposal');mesh.material.dispose();
});
