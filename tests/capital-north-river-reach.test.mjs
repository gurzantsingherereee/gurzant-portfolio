// Actual rendered water and terrain share the upstream river query. No
// arbitrary horizontal "lake plane" is allowed above dry land.
import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {ORGANIC_CITY as plan} from '../assets/drone/planning/organic-plan.js';
import {NORTH_SAMPLES,NORTH_SEAM_INDEX,NORTH_REACH,inNorthReach,upperAlong,upperScope} from '../assets/drone/planning/organic-geography-v3.js';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createNorthRenderedWater,NORTH_WATER_Y} from '../assets/drone/planning/north-rendered-water.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
import {tributaryScope} from '../assets/drone/planning/north-tributary-geography.js';
for(const lite of [true,false])test('continuous physical upstream channel rendered water and exact dry bank '+(lite?'Low':'High'),()=>{
 const scene=new T.Scene(),p=createOrganicTerrainProfile(plan),t=createOrganicTerrain(scene,plan,{profile:p,lite,reservoirVisuals:false}),mesh=t.root.getObjectByName('Upper Capital river continuous terrain-clipped reach'),old=t.root.getObjectByName('North winding river extension'),grid=t.stats.grid,cast=new T.Raycaster(),f=createNorthRenderedWater(t.ground);
 scene.updateMatrixWorld(true);
 const ray=(x,z,meshes)=>{cast.set(new T.Vector3(x,140,z),new T.Vector3(0,-1,0));return cast.intersectObjects(meshes,false)[0]?.point.y};
 try{
  assert(mesh&&old&&f.triangles>1000);
  let centers=0,minDepth=Infinity,comparisons=0,actualRays=0;
  const points=NORTH_SAMPLES.slice(NORTH_SEAM_INDEX).filter(p=>upperAlong(p[0],p[1])<=12);
  for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1]));for(let k=0;k<=n;k++){const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;
   assert.equal(p.waterAt(x,z)?.kind,'river',JSON.stringify({x,z,lite}));const y=grassMeshHeight(t.ground,grid,x,z);assert(y<NORTH_WATER_Y-.02,JSON.stringify({x,z,y,lite}));minDepth=Math.min(minDepth,NORTH_WATER_Y-y);centers++;
   if(centers%5===0){const water=ray(x,z,[old,mesh]);assert(Number.isFinite(water)&&Math.abs(water-NORTH_WATER_Y)<.0001);const ground=ray(x,z,[t.ground]);assert(Math.abs(ground-y)<.0001);actualRays+=2}
  }}
  for(let z=-575;z<-330;z+=1.2)for(let x=345;x<591;x+=1.2){if(!inNorthReach(x,z)||upperScope(x,z)||tributaryScope(x,z,16))continue; /* separately ray-tested high tributary scope */const y=grassMeshHeight(t.ground,grid,x,z);assert(Math.abs(p.heightAt(x,z)-y)<1e-6);assert.equal(p.waterAt(x,z)?.kind==='river',f.wetAt(x,z));assert.equal(f.wetAt(x,z),y<NORTH_WATER_Y-1e-7,'actual terrain crossing '+x+','+z+' y='+y);comparisons++}
  const uv=mesh.geometry.attributes.uv,normal=mesh.geometry.attributes.normal;for(let i=0;i<normal.count;i++){assert.equal(normal.getY(i),1);assert(Number.isFinite(uv.getX(i)))}
  // Shore classification and road graph unchanged in the authored city.
  for(const q of [[0,0],[-140,-69],[147,-98]])assert.equal(p.waterAt(...q)?.kind,[undefined,'lake','river'][[[0,0],[-140,-69],[147,-98]].findIndex(x=>x[0]===q[0]&&x[1]===q[1])]);
  console.log({lite,centers,minDepth,comparisons,actualRays,waterTriangles:f.triangles});
 }finally{f.geometry.dispose();t.dispose()}
 assert.equal(scene.children.length,0)
});

test('render-only ridge never obscures the playable northern river corridor',async()=>{
 const {vistaElevation}=await import('../assets/drone/environment-vista.js');
 const p=createOrganicTerrainProfile(plan),dry={...p,waterAt:()=>null,riverSigned:()=>200,seaSigned:()=>200};
 for(let x=295;x<=645;x+=10)for(let z=-630;z<=-280;z+=10)assert.equal(vistaElevation(dry,x,z),0);
 // Distant ridge art remains away from the actual river.
 assert(vistaElevation(dry,738,-185)>20);
});
