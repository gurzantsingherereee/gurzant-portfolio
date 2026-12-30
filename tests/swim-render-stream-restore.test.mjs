import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {createSwimVisuals} from '../assets/drone/swim-visuals.js';
import {createStaticInstanceStream} from '../assets/drone/static-instance-stream.js';
import {createStaticTriangleStream} from '../assets/drone/static-triangle-stream.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';

test('underwater render, throw, and shore return preserve sky, fog, water, floating origin and exact physical sources',()=>{
 const scene=new T.Scene(),x=138240,z=-573440;scene.fog=new T.FogExp2('#aabacc',.0018);scene.background=new T.Color('#a9b9bf');
 const sky=new T.Object3D(),sea=new T.Object3D(),water=new T.ShaderMaterial({side:T.FrontSide});sea.name='Western sea';scene.add(sky,sea);
 const group=new T.Group();group.position.set(x,0,z);scene.add(group);const mat=new T.MeshBasicMaterial(),instances=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,40),matrix=new T.Matrix4();
 for(let i=0;i<40;i++)instances.setMatrixAt(i,matrix.makeTranslation((i-20)*5,-1,-20));instances.instanceMatrix.needsUpdate=true;instances.computeBoundingSphere();group.add(instances);const source=instances.instanceMatrix.array,values=source.slice();
 const rows=[];for(let i=0;i<50;i++)rows.push((i-25)*4,-2,-25,(i-25)*4+.9,-2,-25,(i-25)*4,-1,-25);
 const geom=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(rows,3));geom.setIndex(Array.from({length:rows.length/3},(_,i)=>i));const sourceIndex=geom.index,idx=sourceIndex.array,oldIdx=idx.slice();const terrain=new T.Mesh(geom,mat);group.add(terrain);
 const camera=new T.PerspectiveCamera(50,1,.1,200);camera.position.set(x,-.5,z);camera.lookAt(x,-.6,z-20);
 const instanceStream=createStaticInstanceStream(scene,{minTriangles:1}),triangleStream=createStaticTriangleStream(terrain,{minTriangles:1,size:8});assert(instanceStream.add(instances));assert(triangleStream);
 const visuals=createSwimVisuals(scene,{column:()=>null,solid:()=>false}),before={fog:scene.fog,background:scene.background,position:camera.position.clone()},renderer={shadowMap:{enabled:false}};
 function intact(){assert.equal(scene.fog,before.fog);assert.equal(scene.background,before.background);assert.equal(sky.visible,true);assert.equal(sea.visible,true);assert.equal(water.side,T.FrontSide);assert.deepEqual(camera.position.toArray(),before.position.toArray());assert.deepEqual(scene.position.toArray(),[0,0,0]);assert.equal(instances.count,40);assert.equal(instances.instanceMatrix.array,source);assert.deepEqual(source,values);assert.equal(geom.index,sourceIndex);assert.equal(geom.index.array,idx);assert.deepEqual(idx,oldIdx);assert.equal(geom.drawRange.count,Infinity);}
 function draw({underwater=true,fail=false,kind='lake',tier='low'}={}){
  instanceStream.setTier(tier);triangleStream.setTier(tier);
  return visuals.render(()=>withFloatingOrigin(scene,camera,()=>{
   try{
    if(underwater){assert.notEqual(scene.fog,before.fog);assert.notEqual(scene.background,before.background);assert.equal(sky.visible,false);assert.equal(sea.visible,kind==='sea');assert.equal(water.side,T.DoubleSide)}
    assert(Math.abs(camera.position.x)<1000);scene.onBeforeRender(renderer,scene,camera);terrain.onBeforeRender(renderer,scene,camera,geom,mat,null);
    if(tier!=='high'){assert(instances.count>0&&instances.count<40);assert(geom.drawRange.count<oldIdx.length)}else{assert.equal(instances.count,40);assert.equal(geom.drawRange.count,Infinity)}
    if(fail)throw Error('simulated failed underwater GPU render');
    terrain.onAfterRender();scene.onAfterRender(renderer,scene,camera);
   }finally{instanceStream.restore();triangleStream.restore()}
  }),{sky,waterMaterial:water,underwater,waterKind:kind})
 }
 draw();intact();assert.throws(()=>draw({tier:'medium',fail:true,kind:'sea'}),/failed underwater/);intact();draw({tier:'medium',kind:'sea'});intact();draw({underwater:false,tier:'high'});intact();draw({underwater:false,tier:'low'});intact();
 visuals.dispose();instanceStream.dispose();geom.dispose();instances.geometry.dispose();instances.dispose();mat.dispose();water.dispose();
});
