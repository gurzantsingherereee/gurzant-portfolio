import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {createForestSelectionIndex,createForestVegetation,FOREST_BUDGETS,FOREST_SPATIAL_MIN,normalizeForestPlacements,selectForest} from '../assets/drone/forest-vegetation.js';
const tiers=['low','medium','high'],kinds=['pine','fir','broadleaf','fern','shrub'];
function rows(n=420,x=0,z=0){return Array.from({length:n},(_,i)=>({id:'tree-'+i,kind:kinds[i%5],x:x+((i*37)%399)-200,z:z+((i*59)%307)-150,y:3+(i%7)*.1,scale:[.62+(i%5)*.12,.93,.75+(i%7)*.08],yaw:i*.21}));}
function cam(x,y,z,h=0){const c=new T.PerspectiveCamera(61,1.8,.1,1800);c.position.set(x,y,z);c.lookAt(x+Math.sin(h)*30,y-3,z-Math.cos(h)*30);c.updateMatrixWorld(true);return c}
const hashArray=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
function snapshot(kit){const mesh=[];kit.root.traverse(o=>{if(!o.isInstancedMesh)return;mesh.push({name:o.name,count:o.count,visible:o.visible,cast:o.castShadow,receive:o.receiveShadow,geometry:o.geometry.name,vertices:o.geometry.attributes.position.count,position:hashArray(o.geometry.attributes.position.array),normal:hashArray(o.geometry.attributes.normal.array),uv:hashArray(o.geometry.attributes.uv.array),matrix:o.matrix.elements,ids:o.userData.instanceIds,matrices:hashArray(o.instanceMatrix.array.subarray(0,o.count*16)),colours:o.instanceColor?hashArray(o.instanceColor.array.subarray(0,o.count*3)):null,updates:o.instanceMatrix.version,colourUpdates:o.instanceColor?.version});});return{stats:{...kit.stats},mesh};}
test('conservative forest spatial candidates preserve exact ordered distance/frustum/mandatory boundary LODs',()=>{
 const p=normalizeForestPlacements([...rows(420),...rows(80,-1800000,1600000).map((r,i)=>({...r,id:'far-'+i}))]);
 // Exact circular radius, adjacent float-scale boundary, ties in reversed
 // source order, mandatory near tree off camera, understorey altitude cutoff.
 for(const [i,x,z] of [[0,10,0],[1,-10,0],[2,0,11],[3,0,15],[4,0,-9]]){p[i].x=x;p[i].z=z;p[i].center.x=x;p[i].center.z=z;}
 for(const [i,tier,d] of [[5,'low',0],[10,'medium',-1e-8],[15,'high',1e-8]]){
  const q=p[i],x=FOREST_BUDGETS[tier].farRadius+q.sphere.radius+d;q.x=x;q.z=0;q.center.x=x;q.center.z=0;
 }
 const index=createForestSelectionIndex(p);assert(index.cells>0);assert.throws(()=>createForestSelectionIndex(p,0));
 const heights=[undefined,NaN,-4,2,12,27,35-1e-8,35,57,140];
 for(const tier of tiers)for(const height of heights)for(const [x,z] of [[0,0],[-32,64],[320,320],[-1800000,1600000]]){
  const player={x,y:Number.isFinite(height)?height+3:3,z},context={player,height};
  for(const camera of [null,cam(x,player.y+1,z,.45),cam(x,player.y+1,z,Math.PI)]){
   const before=selectForest(p,camera,tier,context),after=selectForest(p,camera,tier,context,index);assert.deepEqual(after,before);
  }
 }
 const strange={player:{x:NaN,y:3,z:0},height:2};assert.deepEqual(selectForest(p,null,'low',strange,index),selectForest(p,null,'low',strange));
 const empty=normalizeForestPlacements([]);assert.deepEqual(selectForest(empty,null,'low',{},createForestSelectionIndex(empty)),selectForest(empty,null,'low',{}));
 const order=selectForest(p,null,'high',{player:{x:0,y:3,z:0},height:2},index).near;assert(order.includes(0)&&order.includes(1)&&order.indexOf(0)<order.indexOf(1));
});
test('live spatial forest compaction is byte-identical to exhaustive source-order writes across motion, quality, regrade and disposal',()=>{
 const treeRows=rows(),aScene=new T.Scene(),bScene=new T.Scene(),a=createForestVegetation(aScene,treeRows,{tier:'low',spatialSelection:false}),b=createForestVegetation(bScene,treeRows,{tier:'low'});assert(b.placements.length>=FOREST_SPATIAL_MIN);
 const cases=[[0,0,2,0],[-34,64,12,.7],[18,-31,26,1.6],[19,-30,27,2],[198,182,34.999,2.7],[198,182,35.001,2.7],[110,-70,80,.8],[-130,120,2,-2],[2000,2000,2,2],[0,0,2,0]];
 for(const tier of tiers)for(const [x,z,h,heading] of cases){const c=cam(x,h+4,z,heading),context={player:{x,y:h+2,z},height:h};a.update(c,tier,context);b.update(c,tier,context);assert.deepEqual(snapshot(b),snapshot(a));for(let i=0;i<5;i++){a.update(c,tier,context);b.update(c,tier,context);}assert.deepEqual(snapshot(b),snapshot(a));}
 const c=cam(3,8,-4,.1),context={player:{x:3,y:6,z:-4},height:2};a.update(c,'low',context);b.update(c,'low',context);a.setTier('high');b.setTier('high');assert.deepEqual(snapshot(b),snapshot(a));
 const accept=p=>Number(p.id.split('-').at(-1))%3===0,ground=(x,z)=>8+Math.sin(x*.13+z*.09);
 assert.equal(b.regrade(ground,accept),a.regrade(ground,accept));assert.deepEqual(b.placements.map(p=>[p.id,p.y,p.center.y,p.sphere.radius]),a.placements.map(p=>[p.id,p.y,p.center.y,p.sphere.radius]));assert.deepEqual(snapshot(b),snapshot(a));
 a.update(null,'medium',{player:{x:115,y:7,z:20},height:2});b.update(null,'medium',{player:{x:115,y:7,z:20},height:2});assert.deepEqual(snapshot(b),snapshot(a));
 for(const [kit,scene] of [[a,aScene],[b,bScene]]){const geometries=new Set(),materials=new Set();kit.root.traverse(o=>{if(o.isInstancedMesh){geometries.add(o.geometry);materials.add(o.material)}});let g=0,m=0;for(const x of geometries)x.addEventListener('dispose',()=>g++);for(const x of materials)x.addEventListener('dispose',()=>m++);kit.dispose();kit.dispose();assert.equal(g,geometries.size);assert.equal(m,materials.size);assert.equal(scene.children.length,0)}
});
test('small groups preserve old optional-camera pathway and exact source transforms',()=>{
 const input=rows(28),a=createForestVegetation(new T.Scene(),input,{spatialSelection:false}),b=createForestVegetation(new T.Scene(),input);assert(b.placements.length<FOREST_SPATIAL_MIN);
 for(const tier of tiers){const context={player:{x:-18,y:6,z:42},height:4};a.update(null,tier,context);b.update(null,tier,context);assert.deepEqual(snapshot(a),snapshot(b));}
 a.dispose();b.dispose();
});
