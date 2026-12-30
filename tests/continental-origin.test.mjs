import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {floatingOriginFor,withFloatingOrigin} from '../assets/drone/world-origin.js';

const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<tol,`${a} != ${b}`);
const vectorNear=(a,b,tol)=>a.toArray().forEach((v,i)=>near(v,b.toArray()[i],tol));

test('absolute continental origin snaps symmetrically and city is a no-op',()=>{
 assert.deepEqual(floatingOriginFor({x:350,z:-600}),{x:0,y:0,z:0});
 assert.deepEqual(floatingOriginFor({x:Infinity,z:2}),{x:0,y:0,z:0});
 assert.deepEqual(floatingOriginFor({x:999991,z:-562488}),{x:1000448,y:0,z:-562176});
 assert.deepEqual(floatingOriginFor({x:-999991,z:562488}),{x:-1000448,y:0,z:562176});
 const low=floatingOriginFor({x:8191,z:-8191});assert.deepEqual(low,{x:0,y:0,z:0});
});

function fixture(){
 const scene=new T.Scene();
 const chunk=new T.Group();chunk.position.set(998400,0,-561152);scene.add(chunk);
 const mesh=new T.Mesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial());
 mesh.position.set(591.37,12,147.44);chunk.add(mesh);
 const camera=new T.PerspectiveCamera(52,1.3,.15,3800);
 camera.position.set(998991.37,12,-561001.56);
 camera.lookAt(998991.37,12,-561004.56);
 const light=new T.DirectionalLight();light.position.set(998992,60,-561002);light.target.position.set(998991,12,-561005);
 scene.add(light,light.target);
 scene.updateMatrixWorld(true);camera.updateMatrixWorld(true);
 return {scene,camera,mesh,light};
}

test('real THREE projection and raycast preserved at continental coordinates',()=>{
 const {scene,camera,mesh,light}=fixture(),cameraSaved=camera.position.clone(),projSaved=camera.projectionMatrix.clone();
 const target=mesh.getWorldPosition(new T.Vector3());
 const projected=target.clone().project(camera);
 const originalLightDirection=light.position.clone().sub(light.target.position);
 const ray0=new T.Raycaster();ray0.setFromCamera(new T.Vector2(projected.x,projected.y),camera);const hit0=ray0.intersectObject(mesh)[0];assert.ok(hit0);
 const returned=withFloatingOrigin(scene,camera,origin=>{
  assert.ok(Math.abs(camera.position.x)<512&&Math.abs(camera.position.z)<512);
  const shifted=mesh.getWorldPosition(new T.Vector3());
  vectorNear(shifted,target.clone().sub(new T.Vector3(origin.x,origin.y,origin.z)),1e-8);
  vectorNear(shifted.clone().project(camera),projected,1e-7);
  vectorNear(light.getWorldPosition(new T.Vector3()).sub(light.target.getWorldPosition(new T.Vector3())),originalLightDirection,1e-7);
  const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(projected.x,projected.y),camera);const hit=ray.intersectObject(mesh)[0];assert.ok(hit);near(hit.distance,hit0.distance,1e-7);
  return 42;
 });
 assert.equal(returned,42);vectorNear(camera.position,cameraSaved);
 assert.deepEqual(camera.projectionMatrix.elements,projSaved.elements);
 vectorNear(mesh.getWorldPosition(new T.Vector3()),target,1e-9);
 const ray1=new T.Raycaster();ray1.setFromCamera(new T.Vector2(projected.x,projected.y),camera);const hit1=ray1.intersectObject(mesh)[0];assert.ok(hit1);vectorNear(hit1.point,hit0.point,1e-8);
 mesh.geometry.dispose();mesh.material.dispose();
});

test('render exception restores matrices before subsequent renders',()=>{
 const {scene,camera,mesh}=fixture(),before=mesh.matrixWorld.clone(),cam=camera.matrixWorld.clone(),inv=camera.matrixWorldInverse.clone();
 assert.throws(()=>withFloatingOrigin(scene,camera,()=>{throw Error('synthetic draw failure')}),/synthetic draw failure/);
 assert.deepEqual(mesh.matrixWorld.elements,before.elements);
 assert.deepEqual(camera.matrixWorld.elements,cam.elements);
 assert.deepEqual(camera.matrixWorldInverse.elements,inv.elements);
 assert.equal(withFloatingOrigin(scene,camera,o=>o.x!==0),true);
 mesh.geometry.dispose();mesh.material.dispose();
});

test('scene-attached camera is shifted only once; nested pass not shifted again',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();const p=new T.Group();p.position.set(999999,20,-561234);scene.add(p);p.add(camera);camera.position.set(1,2,3);
 scene.updateMatrixWorld(true);const before=camera.getWorldPosition(new T.Vector3()),local=camera.position.clone();
 withFloatingOrigin(scene,camera,o=>{
  vectorNear(camera.position,local);
  vectorNear(camera.getWorldPosition(new T.Vector3()),before.clone().sub(new T.Vector3(o.x,0,o.z)));
  withFloatingOrigin(scene,camera,()=>vectorNear(camera.getWorldPosition(new T.Vector3()),before.clone().sub(new T.Vector3(o.x,0,o.z))));
 });
 vectorNear(camera.getWorldPosition(new T.Vector3()),before);
});

test('city renders without full-tree update; unsupported camera hierarchy unchanged',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera();
 const update=scene.updateMatrixWorld;scene.updateMatrixWorld=()=>{throw Error('unexpected tree update')};
 assert.equal(withFloatingOrigin(scene,camera,()=>7),7);
 scene.updateMatrixWorld=update;
 const external=new T.Group();external.add(camera);camera.position.set(999999,3,999999);
 assert.equal(withFloatingOrigin(scene,camera,()=>camera.position.x),999999);
});


test('native direct render opt-in avoids one redundant full scene update, preserves every matrix and exception restoration',()=>{
 const {scene,camera,mesh}=fixture(),before=mesh.matrixWorld.clone(),projection=mesh.getWorldPosition(new T.Vector3()).project(camera),expected=scene.updateMatrixWorld.bind(scene);let updates=0;
 scene.updateMatrixWorld=(...args)=>{updates++;return expected(...args)};
 // Generic eager and renderer-owned paths both render the identical
 // relative geometry. The direct callback's first operation is the same
 // matrix update that WebGLRenderer automatically performs.
 const draw=()=>{scene.updateMatrixWorld();vectorNear(mesh.getWorldPosition(new T.Vector3()).project(camera),projection,1e-7);};
 withFloatingOrigin(scene,camera,draw);assert.equal(updates,3);
 updates=0;withFloatingOrigin(scene,camera,draw,{rendererOwnsSceneMatrices:true});assert.equal(updates,2);assert.deepEqual(mesh.matrixWorld.elements,before.elements);
 assert.throws(()=>withFloatingOrigin(scene,camera,()=>{throw Error('early renderer failure')},{rendererOwnsSceneMatrices:true}),/early renderer failure/);
 assert.deepEqual(mesh.matrixWorld.elements,before.elements);
 mesh.geometry.dispose();mesh.material.dispose();
});
