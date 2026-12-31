import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate as geography} from '../assets/drone/southeast-geography-candidate.js';
import {retainedTravelFloor,regionalFallbackZone} from '../assets/drone/travel-ground.js';
const zoneProfile=createOrganicTerrainProfile(ORGANIC_CITY);

test('retained regional outskirts use actual visible triangles, not absent continental chunks or theoretical elevations',()=>{
 const scene=new T.Scene(),city=createOrganicTerrain(scene,ORGANIC_CITY,{profile:zoneProfile,lite:true,reservoirVisuals:false});
 try{
  const terrain=createContinentalProfile(zoneProfile,{capitalGround:city.ground,capitalGrid:city.stats.grid,geography});
  scene.updateMatrixWorld(true);
  const ray=new T.Raycaster(),outside=[[-65,335],[-70,335],[-80,340],[-5,325],[335,-375],[555,-325],[80,-780]];
  let maxOld=0;
  const continent={renderedHeightAt(){throw new Error('retained terrain has no continental tile');}};
  for(const [x,z] of outside){
   ray.set(new T.Vector3(x,180,z),new T.Vector3(0,-1,0));
   const hit=ray.intersectObject(city.ground,false)[0];
   assert(hit&&Number.isFinite(hit.point.y));
   assert.equal(terrain.waterAt(x,z,.34),null);
   const draw=retainedTravelFloor(x,z,{city,continent,terrain});
   assert(Math.abs(draw-hit.point.y)<.002,JSON.stringify({x,z,draw,ray:hit.point.y}));
   maxOld=Math.max(maxOld,Math.abs(terrain.heightAt(x,z)-hit.point.y));
  }
  assert(maxOld>5,'regression must exercise the old multi-metre collision mismatch');
  assert.equal(retainedTravelFloor(840.01,0,{city,terrain,continent:{renderedHeightAt:()=>123}}),123);
  assert.equal(retainedTravelFloor(840.01,0,{city,terrain:{heightAt:()=>456},continent:{renderedHeightAt:()=>null}}),456);
  for(const [x,z] of [[-1000,1200],[-3000,4000],[-2000,1500],[-1200,1300]]){
   assert.equal(geography(x,z).regionName,'Capital Metro District');
   assert.equal(terrain.waterAt(x,z).kind,'sea');
   assert.equal(regionalFallbackZone(x,z,{terrain,geography}),'Coastal waters');
  }
  assert.equal(regionalFallbackZone(-65,335,{terrain,geography}),'Capital outskirts');
  console.log('Old max analytical error:',maxOld);
 }finally{city.dispose();}
});
test('fallback names actual water first, never conceptual capital downtown outside developed nodes',()=>{
 const at=kind=>({waterAt:()=>({kind})});
 const macro=()=>({regionId:'capital',regionName:'Capital Metro District',biome:'urban'});
 assert.equal(regionalFallbackZone(1,1,{terrain:at('river'),geography:macro}),'River waters');
 assert.equal(regionalFallbackZone(1,1,{terrain:at('lake'),geography:macro}),'Lake waters');
 assert.equal(regionalFallbackZone(1,1,{terrain:{waterAt:()=>null},geography:macro}),'Capital outskirts');
 assert.equal(regionalFallbackZone(1,1,{terrain:{waterAt:(_x,_z,r)=>r>0?{kind:'sea'}:null},geography:macro}),'Coastal shore');
 assert.equal(regionalFallbackZone(1,1,{terrain:{waterAt:()=>null},geography:()=>({regionId:'sylvan',regionName:'Riverside Trade Metro'})}),'Riverside Trade Metro');
});

test('Goldie keeps original side formation, falls back to a collision-checked narrow shelf and rejects wet or steep alternatives',async()=>{
 const {companionSpot}=await import('../assets/drone/companion-navigation.js');
 const player={x:0,y:1.025,z:0,yaw:-Math.PI/2};
 const floor=(x,z)=>Math.abs(z)<.30?{x,z,y:1,kind:'ground'}:null;
 const q=companionSpot(player,1,floor,{kind:'ground'});
 assert(q&&q.x>1.3&&Math.abs(q.z)<.30);
 const broad=companionSpot(player,1,(x,z)=>({x,z,y:1,kind:'ground'}),{kind:'ground'});
 assert(Math.abs(broad.z)>.8,'original side formation remains first');
 assert.equal(companionSpot(player,1,(x,z)=>({...floor(x,z),x,z,y:2,kind:'ground'}),{kind:'ground'}),null);
 assert.equal(companionSpot(player,1,()=>null,{kind:'ground'}),null);
});
