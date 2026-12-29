import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createStaticTriangleStream, partitionStaticTriangles} from '../assets/drone/static-triangle-stream.js';

for (const indexed of [true, false]) {
 test('Static stream matches fresh bounds across motion, tier and origin changes, indexed='+indexed, () => {
  const plane = new T.PlaneGeometry(800, 640, 40, 32).rotateX(-Math.PI/2);
  const g = indexed ? plane : plane.toNonIndexed();
  const mesh = new T.Mesh(g, new T.MeshBasicMaterial());
  const parent = new T.Group();
  parent.add(mesh);
  const source = g.index, raw = source?.array;
  const {cells, packed} = partitionStaticTriangles(g);
  const stream = createStaticTriangleStream(mesh, {minTriangles:1});
  const camera = new T.PerspectiveCamera(60, 390/844, .075, 480);
  function compare() {
   parent.updateMatrixWorld(true);
   camera.updateMatrixWorld(true);
   const frustum = new T.Frustum().setFromProjectionMatrix(
    new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
   const visible = cells.filter(b => frustum.intersectsBox(
    b.box.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.08)));
   const expected = visible.flatMap(b => Array.from(packed.subarray(b.start, b.start+b.count)));
   for (let repeat=0; repeat<2; repeat++) {
    mesh.onBeforeRender(null,null,camera,g,mesh.material,null);
    assert.equal(stream.stats.selected, visible.length);
    assert.equal(stream.stats.submitted, expected.length/3);
    if (expected.length === packed.length) assert.equal(g.index,source);
    else {
     assert.equal(g.drawRange.count,expected.length);
     assert.deepEqual(Array.from(g.index.array.subarray(0,g.drawRange.count)),expected);
    }
    mesh.onAfterRender();
    assert.equal(g.index,source);
    assert.equal(g.index?.array,raw);
    assert.equal(g.drawRange.count,Infinity);
   }
  }
  camera.position.set(0,14,0);
  for(let i=0;i<=72;i++){
   const a=i*Math.PI/36;
   camera.lookAt(80*Math.sin(a),0,-80*Math.cos(a));
   compare();
  }
  camera.aspect=16/9;camera.updateProjectionMatrix();compare();
  camera.zoom=2;camera.updateProjectionMatrix();compare();
  parent.position.x=1500;compare();
  parent.position.x=10;parent.rotation.y=.7;parent.scale.set(1.2,1,.4);compare();
  stream.setTier('high');assert.equal(stream.select(camera),null);
  stream.setTier('low');compare();
  assert.equal(stream.select(null),null);compare();
  camera.position.set(0,900,0);camera.lookAt(0,0,0);
  camera.far=3000;camera.zoom=.4;camera.updateProjectionMatrix();compare();
  g.dispose();if(!indexed)plane.dispose();mesh.material.dispose();
 });
}
