import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {MOUNTAIN_ROADS,planMountainForest} from '../assets/drone/planning/mountain-geography.js';
import {organicRoadRibbon} from '../assets/drone/planning/organic-roads.js';
import {createContinentalHighway,planContinentalHighway} from '../assets/drone/continental-highway.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';

const base=createOrganicTerrainProfile(ORGANIC_CITY);
const scene=new T.Scene();
const original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
const baseline=Array.from(original.ground.geometry.attributes.position.array);
const highway=createContinentalHighway(scene,{terrain:base,groundMesh:original.ground});
const old=MOUNTAIN_ROADS.find(r=>r.id===highway.joint.oldRoad);
const originalRoad=new T.Mesh(organicRoadRibbon(old,0,old.path.length,{raise:.003+(ORGANIC_CITY.roads.length+MOUNTAIN_ROADS.indexOf(old))*.00012,depth:0}),new T.MeshBasicMaterial());
originalRoad.userData.trafficRoadSurface=true;scene.add(originalRoad);
const sampler=createRoadSurfaceSampler(scene);

test('old ring and new continental north connector form a dry graded seam',()=>{
 assert.ok(highway.length>650);assert.ok(highway.stats.maxGrade<=.10500001);
 const {x,z,y}=highway.joint;
 let prev=null;
 for(let zz=z+3;zz>=z-17;zz-=.1){
  const h=sampler.sampleLayers(x,zz)[0];assert.ok(h, 'road seam missing at '+zz);
  if(prev!==null)assert.ok(Math.abs(prev-h.y)<.028, 'stepped seam '+zz);
  prev=h.y;
 }
 for(const s of highway.sections)for(const off of [0,-2.75,2.75]){
  const px=s.x+s.dz*off,pz=s.z-s.dx*off;assert.equal(base.waterAt(px,pz,.1),null);
 }
 // Existing original tree envelopes do not intrude the traffic lanes.
 const trees=planMountainForest(base);
 for(const t of trees)assert.equal(highway.roadNear(t.x,t.z,t.radius),false,'existing tree intrudes '+t.id);
});

test('actual road triangles, collision surface and ground mesh agree through route',()=>{
 const ray=new T.Raycaster();let worst=-Infinity;
 for(const p of highway.sections)for(const off of [-2.6,0,2.6]){
  const x=p.x+p.dz*off,z=p.z-p.dx*off,logical=highway.sample(x,z),draw=sampler.sampleLayers(x,z)[0];
  assert.ok(logical&&draw);assert.ok(Math.abs(logical.y-draw.y)<.0002);
  assert.ok(Math.abs(highway.profile.surfaceAt(x,z,{priorY:logical.y}).y-logical.y)<1e-8);
  if(z>=-840){ray.set(new T.Vector3(x,100,z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(original.ground)[0];assert.ok(hit);worst=Math.max(worst,hit.point.y-draw.y);assert.ok(hit.point.y<draw.y-.002,'terrain intrudes at '+x+','+z+' by '+(hit.point.y-draw.y));}
 }
 console.log('ROAD_STATS',JSON.stringify({...highway.stats,worstTerrainProtrusion:worst}));
});

test('outside corridor remains original and dispose restores terrain exactly',()=>{
 const p=original.ground.geometry.attributes.position;
 for(let i=0;i<p.count;i++)if(p.getZ(i)>highway.joint.z||!highway.roadNear(p.getX(i),p.getZ(i),39))assert.equal(p.getY(i),baseline[i*3+1]);
 highway.dispose();assert.deepEqual(Array.from(p.array),baseline);
 originalRoad.geometry.dispose();originalRoad.material.dispose();original.dispose();
});

test('capital road PBR controller resolves to visible THREE material; borrowed material is retained',()=>{
 const scene=new T.Scene(),profile=createOrganicTerrainProfile(ORGANIC_CITY),asphalt=new T.MeshStandardMaterial({color:0x373737});
 let disposed=0;asphalt.addEventListener('dispose',()=>disposed++);
 const road=createContinentalHighway(scene,{terrain:profile,material:{material:asphalt,ready:Promise.resolve(true)}});
 assert.equal(road.mesh.material,asphalt);assert.equal(road.mesh.material.isMaterial,true);assert.equal(road.mesh.material.visible,true);
 road.dispose();assert.equal(disposed,0);asphalt.dispose();assert.equal(disposed,1);
});
