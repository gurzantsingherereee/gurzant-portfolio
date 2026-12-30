// Inspect generated physical paving and rendered terrain at the surveyed village.
import assert from 'node:assert/strict';
import * as T from 'three';
import {DISTRICTS} from '../assets/drone/flight.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createOrganicRoads} from '../assets/drone/planning/organic-roads.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
import {createHarvestCourtyard} from '../assets/drone/harvest-courtyard.js';
import {resolveLandingTarget,SKID_CLEARANCE} from '../assets/drone/free-landing.js';
const town=DISTRICTS.find(d=>d.id==='village'),anchor=ORGANIC_CITY.anchors.find(a=>a.id==='village');
// Display identity belongs to DISTRICTS; immutable authored anchor is kept for validated lane cache.
assert.equal(town.name,'Heritage Quarter');assert.equal(anchor.id,town.id);assert.equal(anchor.x,town.x);assert.equal(anchor.z,town.z);
const scene=new T.Scene(),profile=createOrganicTerrainProfile(ORGANIC_CITY);
const terrain=createOrganicTerrain(scene,ORGANIC_CITY,{profile,lite:true});
const court=createHarvestCourtyard(scene,(x,z)=>grassMeshHeight(terrain.ground,terrain.stats.grid,x,z));
scene.updateMatrixWorld(true);
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);let samples=0,maxRaise=0;
for(let x=town.x-4.5;x<=town.x+4.5;x++)for(let z=town.z-4.5;z<=town.z+4.5;z++){
 ray.set(new T.Vector3(x,8,z),down);const a=ray.intersectObject(terrain.ground)[0],b=ray.intersectObject(court,true)[0];
 assert(a&&b,'court does not cover surveyed land');const raise=b.point.y-a.point.y;assert(raise>0&&raise<.04,'court raised/below ground '+raise);
 maxRaise=Math.max(maxRaise,raise);samples++;
}
const M=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow','paver'].map(k=>[k,new T.MeshStandardMaterial({name:k})]));
const roads=createOrganicRoads(scene,ORGANIC_CITY,M,[],{lite:true,terrain:profile}),sampler=createRoadSurfaceSampler(roads.group);
const layers=sampler.sampleLayers(town.x+.10,town.z+.20,true);assert(layers.some(l=>l.kind==='sidewalk'),'walk has no physical paving at anchor: '+JSON.stringify(layers));
const landing=resolveLandingTarget({x:town.x,y:10,z:town.z},{terrain:profile,staticBoxes:[],pad:town,sampleRoadLayers:sampler.sampleLayers});
assert.equal(landing.kind,'pad');assert.equal(landing.pad,town);assert(Math.abs(landing.y-landing.surfaceY-SKID_CLEARANCE)<.001);
console.log(JSON.stringify({name:town.name,x:town.x,z:town.z,courtyardSamples:samples,courtyardMaxRaise:maxRaise,walk:layers.map(l=>({kind:l.kind,y:l.y})),triangles:court.children[0].geometry.attributes.position.count/3,logicalLanding:landing.kind}));
