// Same deterministic triangulation and real survey/geometry, full-metadata
// reference path retained solely to make scalar-query parity auditable.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {CONTINENT_BOUNDS,CONTINENT_DESTINATIONS,CONTINENT_RIVERS,CONTINENT_LAKES} from '../assets/drone/continent-zoning.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {planCountryCorridor,countryRoutePoints} from '../assets/drone/country-corridor.js';
import {planEastReachConnector} from '../assets/drone/east-reach-corridor.js';

test('scalar-only height, water and material queries match full metadata on real terrain, seams and mountain detail',()=>{
 const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),retained=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
 const opts={capitalGround:retained.ground,capitalGrid:retained.stats.grid},p=createContinentalProfile(base,opts),q=createContinentalProfile(base,{...opts,scalarSamples:false});
 const points=[];
 for(let t=-839;t<840;t+=23.81)for(const d of [-.001,0,.001,14.25])points.push([840+d,t],[-840-d,t],[t,840+d],[t,-840-d]);
 for(let x=-720;x<180;x+=43.5)for(let z=-2520;z<-1050;z+=47.7)points.push([x,z]);
 for(const s of CONTINENT_DESTINATIONS)for(const o of [-27.813,0,.000000004,14,32.8])points.push([s.x+o,s.z-o], [Math.floor(s.x/14)*14+o,Math.floor(s.z/14)*14]);
 for(const r of CONTINENT_RIVERS)for(const [x,z] of r.points)for(const o of [-22.18,0,17.3])points.push([x,z+o]);
 for(const l of CONTINENT_LAKES)for(let i=0;i<12;i++){const a=i*Math.PI/6;for(const f of [.98,1,1.02])points.push([l.x+l.rx*Math.cos(a)*f,l.z+l.rz*Math.sin(a)*f]);}
 for(const z of [CONTINENT_BOUNDS.minZ,CONTINENT_BOUNDS.maxZ])for(const x of [CONTINENT_BOUNDS.minX,CONTINENT_BOUNDS.maxX])points.push([x,z],[x+1,z-1]);
 for(const r of countryRoutePoints().filter((_,i)=>i%9===0))points.push([r.x,r.z],[r.x+4.123,r.z-2.39]);
 let checked=0;
 for(const [x,z] of points){
  const sample=p.continentSample(x,z),whole=q.continentSample(x,z);assert.deepEqual(sample,whole);
  assert.equal(p.heightAt(x,z),q.heightAt(x,z));assert.equal(p.naturalHeightAt(x,z),q.naturalHeightAt(x,z));
  assert.equal(p.groundMaterialAt(x,z),q.groundMaterialAt(x,z));
  for(const r of [0,.34,2,9,22])assert.deepEqual(p.waterAt(x,z,r),q.waterAt(x,z,r));
  assert.deepEqual(p.surfaceAt(x,z),q.surfaceAt(x,z));
  checked+=10;
 }
 assert(checked>30000);console.log({scalarParitySamples:points.length,exactComparisons:checked,fieldsAndWaterRadii:true});
 retained.dispose();
});

function actualPlan(scalarSamples){
 const scene=new T.Scene(),base=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY),{scalarSamples}),
 h=createContinentalHighway(scene,{terrain:base}),c=createCapitalNetwork(scene,{highway:h}),cedar=createCedarJunction(scene,{base:c});
 try{
  const country=planCountryCorridor(cedar.profile,cedar),east=planEastReachConnector(country.profile,country);assert(country&&east);
  const stream=createContinentalTerrain(scene,{profile:east.profile,tier:'low'}),p=east.sections[Math.floor(east.sections.length/2)],pos={x:p.x,z:p.z,y:p.y+4};
  try{
   stream.prepare(pos,{frameToken:1});stream.update(pos,{frameToken:1});
   const geometry=[];stream.root.traverse(o=>{if(o.isMesh&&(o.name==='Continental terrain (sampled physical floor)'||o.name==='Continental water surface'))geometry.push({name:o.name,position:Array.from(o.geometry.attributes.position.array),index:o.geometry.index?Array.from(o.geometry.index.array):null});});
   const trees=stream.nearPlannedObstacles(pos.x,pos.z,1000);
   return {sections:country.sections.concat(east.sections),stats:[country.stats,east.stats],terrainGeometry:geometry,trees,keys:stream.stats.keys};
  }finally{stream.dispose();}
 }finally{cedar.dispose();c.dispose();h.dispose();}
}
test('99km of physical road planning and streamed first regional terrain tile are bit-identical',()=>{
 const a=actualPlan(true),b=actualPlan(false);assert(a.sections.length>12000&&a.terrainGeometry.length>0);assert.deepEqual(a,b);
 console.log({exactRouteSections:a.sections.length,exactTerrainMeshes:a.terrainGeometry.length,exactTreeBounds:a.trees.length});
});
