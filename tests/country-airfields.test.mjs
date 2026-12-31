import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createCountryAirfields,AIRFIELD_SPECS} from '../assets/drone/country-airfields.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {canOccupy,segmentHit} from '../assets/drone/collision.js';
// Isolated geometry/physical tagging + solid envelope proof. Real
// authored country and full train reservations are exercised by separate
// country-airfields-playable-proof.mjs.
test('airport geometry classifies only pavement/sidewalk as physical surfaces, not building roofs',()=>{
 const route=(dx,z)=>({sections:Array.from({length:100},(_,i)=>({d:i*1000,x:dx*i*1000,z,y:30.4,dx,dz:0})),sample:(x,Z)=>Math.abs(Z-z)<=4?{y:30.4,kind:'road'}:null});
 const west=route(-1,-4000),east=route(1,-18000),roadAt=(x,z)=>west.sample(x,z)||east.sample(x,z);
 const base={heightAt:()=>30,waterAt:()=>null,continentSample:()=>({height:30,kind:null,distance:9999}),roadAt,surfaceAt:(x,z)=>roadAt(x,z)||{kind:'ground',y:30},continentalRoadNear:(x,z,r)=>Math.abs(z+4000)<=4+r||Math.abs(z+18000)<=4+r,capitalDevelopmentNear:()=>false,groundMaterialAt:()=> 'grass',placeFlight:(p,c)=>({...p,y:30+c})};
 const scene=new T.Scene(),all=createCountryAirfields(scene,{base,west,east});
 assert.equal(all.sites.length,3);
 for(const site of all.sites){
  all.update({x:site.cx,z:site.cz,y:site.grade(0)+8});assert.equal(all.mountedCount,1);
  const root=all.root.children[0],road=root.children.filter(o=>o.userData.trafficRoadSurface),walk=root.children.filter(o=>o.userData.trafficSidewalkSurface);
  assert.equal(road.length,2);assert.equal(walk.length,1);assert(!root.children.some(o=>o.userData.trafficRoadSurface&&o.userData.trafficSidewalkSurface));
  const sampler=createRoadSurfaceSampler(scene),term=site.buildings[0],center=site.p(term.u,term.v,term.y+1.4),sidewalk=site.surfaces.find(s=>s.kind==='walk'),walkP=site.p((sidewalk.u0+sidewalk.u1)/2,(sidewalk.v0+sidewalk.v1)/2),runP=site.p(0,site.notes.rv);
  assert.deepEqual(sampler.sampleLayers(center.x,center.z),[],'no invisible drivable roof/foundation');
  assert.equal(sampler.sampleLayers(walkP.x,walkP.z)[0]?.kind,'sidewalk');
  const paved=sampler.sampleLayers(runP.x,runP.z)[0];assert.equal(paved?.kind,'road');assert(Math.abs(paved.y-site.grade(0))<.001);
  const near=all.nearObstacles(center.x,center.z,20);assert(near.length>0);assert(!canOccupy(center,near,.5),'actual terminal solid collision');
  const from=site.p(term.u,term.v-term.d/2-3,term.y+1.4);assert(near.some(b=>segmentHit([from.x,from.y,from.z],[center.x,center.y,center.z],b,.4)!==null),'terminal wall stops camera segment');
  assert.equal(all.profile.roadAt(center.x,center.z),null);
  assert.equal(all.profile.roadAt(runP.x,runP.z)?.kind,'road');
  assert(all.profile.heightAt(runP.x,runP.z)<site.grade(0)-.35);
  assert.equal(site.stats.runway,AIRFIELD_SPECS.find(s=>s.id===site.spec.id).runway);
 }
 all.update({x:0,y:32,z:0});assert.equal(all.mountedCount,0);all.dispose();assert(!scene.children.includes(all.root));
});
