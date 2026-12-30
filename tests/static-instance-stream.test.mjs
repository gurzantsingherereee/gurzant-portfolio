import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {createStaticInstanceStream} from '../assets/drone/static-instance-stream.js';
function fixture(){
 const scene=new T.Scene(),mesh=new T.InstancedMesh(new T.BoxGeometry(1.8,2,1.8),new T.MeshStandardMaterial(),40),m=new T.Matrix4();
 for(let i=0;i<40;i++)mesh.setMatrixAt(i,m.makeTranslation((i-20)*4,0,0));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);
 const camera=new T.PerspectiveCamera(50,1,.1,100),aim=x=>{camera.position.set(x,2,8);camera.lookAt(x,0,0);scene.updateMatrixWorld(true);camera.updateMatrixWorld(true)};aim(0);
 const stream=createStaticInstanceStream(scene,{minTriangles:1});assert(stream.add(mesh));return{scene,mesh,m,camera,aim,stream};
}
test('visible exact matrices compact and full physical source restores; reuse and teleport',()=>{
 const {mesh,camera,aim,stream}=fixture(),source=mesh.instanceMatrix.array,original=source.slice(),base=mesh.count;
 for(const x of [0,-55,55,-55,600]){
  aim(x);stream.prepare({},camera);assert(mesh.count<base);assert.equal(stream.stats.submitted,mesh.count*12);
  const compact=mesh.instanceMatrix.array,proj=new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),frustum=new T.Frustum().setFromProjectionMatrix(proj),box=new T.Box3(),m=new T.Matrix4();mesh.geometry.computeBoundingBox();
  const kept=new Set(Array.from({length:mesh.count},(_,i)=>compact[i*16+12]));
  for(let i=0;i<base;i++){m.fromArray(original,i*16);box.copy(mesh.geometry.boundingBox).applyMatrix4(m);if(frustum.intersectsBox(box))assert(kept.has(original[i*16+12]),'missing visible source geometry')}
  stream.restore();assert.equal(mesh.count,base);assert.equal(mesh.instanceMatrix.array,source);assert.deepEqual(source,original);
 }
 aim(0);stream.prepare({},camera);stream.restore();const uploads=stream.stats.uploads;stream.prepare({},camera);stream.restore();assert.equal(stream.stats.uploads,uploads);
 stream.setTier('high');stream.prepare({},camera);assert.equal(mesh.count,base);assert.deepEqual(source,original);stream.restore();stream.dispose();
});
test('changed source transforms, geometry and count are never stale; Medium shadow casters preserve full set',()=>{
 const {mesh,m,camera,aim,stream}=fixture(),source=mesh.instanceMatrix.array;
 stream.prepare({},camera);stream.restore();
 mesh.setMatrixAt(0,m.makeTranslation(0,0,0));mesh.count=2;mesh.computeBoundingSphere();mesh.instanceMatrix.needsUpdate=true;aim(0);stream.prepare({},camera);assert.equal(mesh.count,1);assert.equal(mesh.instanceMatrix.array[12],0);stream.restore();assert.equal(mesh.count,2);assert.equal(mesh.instanceMatrix.array,source);
 stream.setTier('medium');mesh.castShadow=true;stream.prepare({shadowMap:{enabled:true}},camera);assert.equal(mesh.count,2);stream.restore();
 mesh.castShadow=false;stream.prepare({shadowMap:{enabled:true}},camera);assert.equal(mesh.count,1);stream.restore();
 mesh.geometry=new T.BoxGeometry(300,2,1.8);mesh.computeBoundingSphere();stream.prepare({},camera);assert.equal(mesh.count,2);stream.restore();stream.dispose();
});
test('scene hooks restore source even when camera differs for reflected pass or scene rebases',()=>{
 const {scene,mesh,camera,aim,stream}=fixture(),source=mesh.instanceMatrix.array;
 for(const x of [10,-10]){aim(x);scene.onBeforeRender({},scene,camera);assert(mesh.count<40);scene.onAfterRender({},scene,camera);assert.equal(mesh.count,40);assert.equal(mesh.instanceMatrix.array,source)}
 scene.position.x=1000;camera.position.x+=1000;scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);scene.onBeforeRender({},scene,camera);assert(mesh.count>0&&mesh.count<40);stream.restore();assert.equal(mesh.count,40);
 stream.dispose();assert.equal(mesh.instanceMatrix.array,source);
});
test('register streamed empty batches at capacity; preserve updated placement bytes after exact submission',()=>{
 const scene=new T.Scene(),mesh=new T.InstancedMesh(new T.BoxGeometry(1,2,1),new T.MeshStandardMaterial(),32),m=new T.Matrix4();
 mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;scene.add(mesh);
 const camera=new T.PerspectiveCamera(50,1,.1,100);camera.position.set(0,0,8);camera.lookAt(0,0,0);camera.updateMatrixWorld();scene.updateMatrixWorld();
 const stream=createStaticInstanceStream(scene,{minTriangles:1,minInstances:1}),source=mesh.instanceMatrix.array;
 assert(!stream.add(mesh));assert(stream.add(mesh,{capacity:true}));stream.prepare({},camera);assert.equal(mesh.count,0);stream.restore();
 for(const points of [[75],[0,75],[75,0],[75,80],[0]]){
  mesh.visible=true;mesh.count=points.length;for(let i=0;i<points.length;i++)mesh.setMatrixAt(i,m.makeTranslation(points[i],0,0));mesh.instanceMatrix.needsUpdate=true;
  const original=source.slice();stream.prepare({},camera);assert.equal(mesh.count,points.filter(x=>x===0).length);if(mesh.count)assert.equal(mesh.instanceMatrix.array[12],0);
  stream.restore();assert.equal(mesh.count,points.length);assert.equal(mesh.instanceMatrix.array,source);assert.deepEqual(source,original);
 }
 stream.setTier('high');stream.prepare({},camera);assert.equal(mesh.count,1);stream.restore();stream.dispose();
});
