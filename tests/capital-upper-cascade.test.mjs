import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {ORGANIC_CITY as plan} from '../assets/drone/planning/organic-plan.js';
import {upperPoint,upperAlong,upperAcross,upperLevelAt,upperScope,inNorthReach} from '../assets/drone/planning/organic-geography-v3.js';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createNorthRenderedWater,NORTH_WATER_Y} from '../assets/drone/planning/north-rendered-water.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
for(const lite of [true,false])test('real connected upper pool and inclined cascade with exact physical bank and planar reflection partitions '+(lite?'Low':'High'),()=>{
 const scene=new T.Scene(),p=createOrganicTerrainProfile(plan),t=createOrganicTerrain(scene,plan,{profile:p,lite,reservoirVisuals:false}),names=['Upper Capital river continuous terrain-clipped reach','Capital mountain cascade physical water','Capital upper mountain pool physical water'],meshes=names.map(n=>t.root.getObjectByName(n)),grid=t.stats.grid;
 const f=createNorthRenderedWater(t.ground),cast=new T.Raycaster();
 try{
  assert(meshes.every(Boolean));scene.updateMatrixWorld(true);
  const ray=(x,z,objects)=>{cast.set(new T.Vector3(x,40,z),new T.Vector3(0,-1,0));return cast.intersectObjects(objects,false)[0]?.point.y};
  let wet=0,minDepth=Infinity,error=0,cols=0,area=0;const parents=[],vertices=new Map();
  for(let s=-14;s<=68;s+=.5){const [x,z]=upperPoint(s),w=p.waterAt(x,z),y=ray(x,z,meshes);assert(w?.kind==='river'&&Number.isFinite(y),JSON.stringify({s,x,z,w,y,lite}));const ground=grassMeshHeight(t.ground,grid,x,z);assert(y>=ground-1e-4);error=Math.max(error,Math.abs(y-(w.level-.012)));minDepth=Math.min(minDepth,y-ground);wet++;}
  assert(error<.00003);assert(minDepth>0);
  for(let s=-4;s<=72;s++)for(let n=-29;n<=29;n++){const [x,z]=upperPoint(s,n),w=p.waterAt(x,z),y=ray(x,z,meshes);assert.equal(!!w,Number.isFinite(y),JSON.stringify({s,n,w,y,lite}));const h=grassMeshHeight(t.ground,grid,x,z);if(inNorthReach(x,z))assert(Math.abs(p.heightAt(x,z)-h)<1e-6,JSON.stringify({s,n,x,z,h,profile:p.heightAt(x,z)}));if(w){assert(inNorthReach(x,z));assert(Math.abs(y-(w.level-.012))<.00003);assert(y>=h-1e-4);cols++;}}
  const add=(k)=>{parents.push(k);return k};const root=k=>{while(parents[k]!==k){parents[k]=parents[parents[k]];k=parents[k]}return k;};
  let triangles=0;
  for(const [i,m] of meshes.entries()){
   m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;auditBox(i,b);
   const a=m.geometry.attributes.position.array;
   for(let k=0;k<a.length;k+=9){const tid=add(parents.length);for(let j=0;j<9;j+=3){const key=[a[k+j],a[k+j+1],a[k+j+2]].join(':');if(vertices.has(key))parents[root(tid)]=root(vertices.get(key));else vertices.set(key,tid);}
    if(i===2){const ax=a[k+3]-a[k],az=a[k+5]-a[k+2],bx=a[k+6]-a[k],bz=a[k+8]-a[k+2];area+=Math.abs(ax*bz-az*bx)*.5;}triangles++;
   }
  }
  function auditBox(i,b){if(i===1){assert(b.max.y-b.min.y>5.3);assert(b.min.y<NORTH_WATER_Y+.02);assert(b.max.y>5.27)}else{assert(b.max.y-b.min.y<.0001);assert(Math.abs(b.min.y-(i===0?NORTH_WATER_Y:5.288))<.0001);}}
  assert.equal(new Set(parents.map((_,i)=>root(i))).size,1);assert.equal(triangles,f.triangles);assert(area>1600&&area<1800);
  // Flat lower and upper surfaces are independently eligible for the real
  // planar reflection system; actual waterfall is not a mirror plane.
  assert.equal(p.waterAt(...upperPoint(8)).level,-.04);assert.equal(p.waterAt(...upperPoint(40)).level,5.3);
  console.log({lite,wet,minDepth,error,cols,triangles,area});
 }finally{f.geometry.dispose();t.dispose();}
 assert.equal(scene.children.length,0);
});
