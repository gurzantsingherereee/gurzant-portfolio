import test from 'node:test';
import assert from 'node:assert/strict';
import {CONTINENT_BOUNDS,continentBoundsContains} from '../assets/drone/continent-zoning.js';
import {capitalBayGeography} from '../assets/drone/capital-bay-geography.js';
import {SOUTHEAST_COUNTRY_BOUNDS,SOUTHEAST_MAINLAND,SOUTHEAST_ISLANDS,SOUTHEAST_DESTINATIONS,SOUTHEAST_AIRPORT_SURVEYS,isProtectedSoutheastPhysical,southeastCoast,southeastGeographyCandidate,SOUTHEAST_RIVERS} from '../assets/drone/southeast-geography-candidate.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
test('actual country bounds, southeast Capital and real offshore geographic union',()=>{
 assert.equal(SOUTHEAST_COUNTRY_BOUNDS,CONTINENT_BOUNDS);assert.equal(CONTINENT_BOUNDS.width,2720000);assert.equal(CONTINENT_BOUNDS.depth,2800000);
 assert.ok(-CONTINENT_BOUNDS.minX/CONTINENT_BOUNDS.width>.8);assert.equal(-CONTINENT_BOUNDS.minZ/CONTINENT_BOUNDS.depth,.8);
 assert.ok(southeastCoast(0,0).inside);assert.ok(southeastCoast(431110,287924).inside);
 assert.equal(southeastCoast(50000,180000).inside,false);assert.equal(southeastGeographyCandidate(50000,180000).waterKind,'ocean');
 assert.equal(SOUTHEAST_ISLANDS.length,3);assert.ok(SOUTHEAST_MAINLAND.length>200);
 assert.ok(continentBoundsContains(-1800000,-1700000));assert.equal(southeastGeographyCandidate(-1800000,-1700000).isLand,true);
 for(const s of SOUTHEAST_DESTINATIONS)assert.ok(southeastGeographyCandidate(s.x,s.z).isLand,s.id);
});
test('protected Capital, actual regional terrain and three airport envelopes reuse exact original geography',()=>{
 const base={heightAt:()=>2,waterAt:()=>null},old=createContinentalProfile(base,{geography:capitalBayGeography}),now=createContinentalProfile(base,{geography:southeastGeographyCandidate});
 for(const [x,z]of [[0,0],[-416923,-78462],[-52308,-395385],[76288,-23000],[20000,20000],[-20500,-8110],[431110,287924],...SOUTHEAST_AIRPORT_SURVEYS.map(s=>[s.x,s.z])]){
  for(let dx=-1500;dx<=1500;dx+=300)for(let dz=-1500;dz<=1500;dz+=300){const a=x+dx,b=z+dz;assert.ok(isProtectedSoutheastPhysical(a,b));assert.deepEqual(southeastGeographyCandidate(a,b),capitalBayGeography(a,b));assert.equal(now.heightAt(a,b),old.heightAt(a,b));assert.deepEqual(now.waterAt(a,b),old.waterAt(a,b));}
 }
});
test('new north-west land, curved rivers and ocean genuinely sample through the physical terrain profile',()=>{
 const p=createContinentalProfile({heightAt:()=>2,waterAt:()=>null},{geography:southeastGeographyCandidate});
 const newRiver=SOUTHEAST_RIVERS.find(r=>r.id==='northwest-sylvan');assert.ok(newRiver.points.length>10);
 const [x,z]=newRiver.points[20];assert.equal(p.waterAt(x,z)?.kind,'river');assert.ok(p.heightAt(x,z)<p.waterAt(x,z).level);
 assert.equal(p.waterAt(-1800000,-1700000),null);assert.ok(p.surfaceAt(-1800000,-1700000));
 assert.equal(p.waterAt(50000,180000)?.kind,'sea');assert.equal(p.surfaceAt(50000,180000),null);
});
