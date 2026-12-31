import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {ORGANIC_CITY as plan} from '../assets/drone/planning/organic-plan.js';
import architecture from '../assets/drone/planning/organic-architecture-data.json' with {type:'json'};
import backlot from '../assets/drone/planning/organic-backlot-data.json' with {type:'json'};
import metro from '../assets/drone/planning/metro-station-ground-protected.json' with {type:'json'};
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
import {FOREST_PLANT_DIMENSIONS as D,createForestVegetation} from '../assets/drone/forest-vegetation.js';
import {planUpperRiparian,createUpperRiparianGround} from '../assets/drone/upper-riparian.js';
import {CAPITAL_UPPER_POOL_BANK as bank} from '../assets/drone/capital-river-swim.js';
const grade=architecture.lots.map(l=>({...l.bounds,y:l.building.y}));for(const l of architecture.clearanceRemoved||[])grade.splice(l.gradeOrder,0,{...l.bounds,y:l.y});
const opts={plots:[...grade,...backlot.lots.map(l=>({...l.bounds,y:l.building.y}))],protectedBounds:[...architecture.fixed,...metro]};
const solids=[...opts.plots,...opts.protectedBounds,...(architecture.colliders||[])];
for(const lite of [true,false])test('actual rendered cascade bank foliage dry anchors, clear player entry, bounded LOD and disposal '+(lite?'Low':'High'),()=>{
 const scene=new T.Scene(),profile=createOrganicTerrainProfile(plan,opts),terrain=createOrganicTerrain(scene,plan,{profile,lite,reservoirVisuals:false}),tier=lite?'low':'high';
 const placed=planUpperRiparian(profile,terrain.ground,terrain.stats.grid,{solids});
 const forest=createForestVegetation(scene,[...placed.trees,...placed.under],{tier}),detail=createUpperRiparianGround(scene,placed,{tier}),ray=new T.Raycaster();
 try{
  assert(placed.trees.length>=24&&placed.trees.length<=26);assert(placed.under.length>=38&&placed.under.length<=42);assert(placed.rocks.length>=48&&placed.rocks.length<=54);
  assert.equal(new Set([...placed.trees,...placed.under].map(t=>t.id)).size,placed.trees.length+placed.under.length);
  scene.updateMatrixWorld(true);
  let checks=0,maxError=0;
  for(const [arr,kind] of [[placed.trees,'tree'],[placed.under,'under'],[placed.rocks,'rock']])for(const q of arr){const r=kind==='tree'?D[q.kind].radius*q.scale+.45:kind==='under'?D[q.kind].radius*q.scale+.25:q.scale*1.35+.16;assert(!profile.waterAt(q.x,q.z,r));assert(Math.hypot(q.x-bank.x,q.z-bank.z)>r+7);const y=grassMeshHeight(terrain.ground,terrain.stats.grid,q.x,q.z);assert.equal(y,q.y);ray.set(new T.Vector3(q.x,y+10,q.z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(terrain.ground,false)[0];assert(hit);maxError=Math.max(maxError,Math.abs(hit.point.y-y));assert(Math.abs(hit.point.y-y)<1e-5);checks++;}
  const cam=new T.PerspectiveCamera(60,1.6,.1,800);cam.position.set(bank.x,7.5,bank.z);cam.lookAt(583,5.3,-558);cam.updateMatrixWorld(true);forest.update(cam,tier,{player:{x:bank.x,y:7.5,z:bank.z},height:2});assert(forest.stats.active>0&&forest.stats.active<=68);assert(forest.stats.triangles<45000);
  detail.update(bank,2);assert(detail.root.visible&&detail.stones.visible&&detail.grass.visible);assert(detail.stones.count<=36&&detail.grass.count<=18);detail.update(bank,70);assert(detail.root.visible&&!detail.grass.visible);detail.update({x:0,z:0},0);assert(!detail.root.visible);
  console.log({tier,trees:placed.trees.length,under:placed.under.length,rocks:placed.rocks.length,checks,maxError,forestTriangles:forest.stats.triangles,active:forest.stats.active});
 }finally{detail.dispose();forest.dispose();terrain.dispose()}
 assert.equal(scene.children.length,0);
});
