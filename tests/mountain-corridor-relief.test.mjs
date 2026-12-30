import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {MOUNTAIN_DETAIL_BOUNDS as B,mountainCorridorRelief} from '../assets/drone/mountain-corridor-relief.js';
const base=createOrganicTerrainProfile(ORGANIC_CITY);
test('mountain corridor lifts real dry terrain only and conserves actual water and protected routes',()=>{
 const before=createContinentalProfile(base,{mountainDetail:false}),after=createContinentalProfile(base);let peak=0,wet=0,count=0;
 for(let x=B.minX;x<=B.maxX;x+=7)for(let z=B.minZ;z<=B.maxZ;z+=7){
  const a=before.continentSample(x,z),b=after.continentSample(x,z);
  assert.equal(a.kind,b.kind);assert.equal(a.level,b.level);assert.equal(a.distance,b.distance);if(a.kind){assert.equal(a.height,b.height);wet++}
  if(x>=-185&&z>=-1360)assert.equal(a.height,b.height);
  if(Math.abs(x-B.minX)<1e-6||Math.abs(x-B.maxX)<1e-6||Math.abs(z-B.minZ)<1e-6||Math.abs(z-B.maxZ)<1e-6)assert.equal(a.height,b.height);
  peak=Math.max(peak,b.height-a.height);count++;
 }
 assert(peak>85&&peak<130);assert(wet>1500);console.log({protectedSurfaceSamples:count,wetUnchanged:wet,peakRelief:peak});
});
test('actual connected physical road network remains exactly the same in all sampled lanes and terrain raycasts match the local 7m grid',()=>{
 const sa=new T.Scene(),sb=new T.Scene();
 const ga=createOrganicTerrain(sa,ORGANIC_CITY,{profile:base,lite:true}),gb=createOrganicTerrain(sb,ORGANIC_CITY,{profile:base,lite:true});
 const ka=createContinentalProfile(base,{capitalGround:ga.ground,capitalGrid:ga.stats.grid,mountainDetail:false}),kb=createContinentalProfile(base,{capitalGround:gb.ground,capitalGrid:gb.stats.grid});
 const a=createContinentalHighway(sa,{terrain:ka,groundMesh:ga.ground}),b=createContinentalHighway(sb,{terrain:kb,groundMesh:gb.ground}),ca=createCapitalNetwork(sa,{highway:a}),cb=createCapitalNetwork(sb,{highway:b});
 assert.deepEqual(a.sections,b.sections);assert.deepEqual(a.loopSections,b.loopSections);assert.deepEqual(ca.stats,cb.stats);
 let laneProbes=0;for(const s of [...a.sections,...a.loopSections])for(const off of [-2.5,0,2.5]){const x=s.x+s.dz*off,z=s.z-s.dx*off;assert.deepEqual(a.sample(x,z),b.sample(x,z));assert.deepEqual(ca.profile.roadAt(x,z),cb.profile.roadAt(x,z));laneProbes++;}
 const p=cb.profile,layer=createContinentalTerrain(sb,{profile:p,tier:'high'}),loc={x:-245,z:-1240,y:p.heightAt(-245,-1240)+5};
 for(let i=0;i<160;i++){layer.prepare(loc,{frameToken:i});layer.update(loc,{frameToken:i});}
 sb.updateMatrixWorld(true);const ray=new T.Raycaster();let worst=0,samples=0;
 // Finer triangles are physically aligned on real western and northern
 // ridges, not an opaque overlay or hidden collision terrain.
 for(let x=-415;x<=-199;x+=22.1)for(let z=-1530;z<=-1010;z+=27.8){
  const h=p.heightAt(x,z);if(p.waterAt(x,z,.2)||p.continentalRoadNear(x,z,20))continue;
  ray.set(new T.Vector3(x,1000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(layer.root.children,true).find(o=>o.object.name==='Continental terrain (sampled physical floor)');assert(hit,JSON.stringify({x,z}));
  const e=Math.abs(hit.point.y-h);assert(e<.004,JSON.stringify({x,z,e}));worst=Math.max(worst,e);samples++;
 }
 assert(samples>45);
 console.log({laneProbes,ridgeRaycasts:samples,worstPhysicalMatch:worst,terrainStats:{tiles:layer.stats.loaded,triangles:layer.stats.triangles}});
 layer.dispose();cb.dispose();ca.dispose();b.dispose();a.dispose();ga.dispose();gb.dispose();
});
