import assert from 'node:assert/strict';import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {MOUNTAIN_LAKE,RESERVOIR_BOUNDS,reservoirSigned,mountainRoadHit,MOUNTAIN_ROADS} from '../assets/drone/planning/mountain-geography.js';
import {createWaterSurface} from '../assets/drone/water-surface.js';
import {createRenderedBedSampler,createSwimNavigation} from '../assets/drone/swim-navigation.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
const sky={top:{value:new T.Color('#89bad1')},haze:{value:new T.Color('#abc4cc')},hdrSky:{value:new T.Texture()},hdrMix:{value:0},hdrRotation:{value:0},hdrExposure:{value:1}};
const scene=new T.Scene(),profile=createOrganicTerrainProfile(ORGANIC_CITY),water=createWaterSurface(sky,true),terrain=createOrganicTerrain(scene,ORGANIC_CITY,{profile,lite:true,waterMaterial:water.material}),finish=terrain.reservoirFinish;
assert(finish);const {field,sites}=finish;assert(field.stats.wet>5000&&field.stats.bank>500&&field.stats.maxDepth>7);
const bed=createRenderedBedSampler(terrain.ground,terrain.stats.grid,profile);
let checks=0,depthError=0,roadClearance=Infinity,grounding=0;
for(let j=0;j<field.height;j+=3)for(let i=0;i<field.width;i+=3){
 const b=field.bounds,x=b.x+(i+.5)*b.z/field.width,z=b.y+(j+.5)*b.w/field.height,k=(j*field.width+i)*4;
 const d=reservoirSigned(x,z);if(d<0){const h=grassMeshHeight(terrain.ground,terrain.stats.grid,x,z),expected=Math.max(0,MOUNTAIN_LAKE.level-h);depthError=Math.max(depthError,Math.abs(expected-field.bytes[k]*8/255));checks++}
 if(field.bytes[k+2]>0){assert(d>=-.1);assert((mountainRoadHit(x,z)?.edge??Infinity)>=1.45);}
}
assert(depthError<.0162);for(const a of [...sites.rocks,...sites.plants]){assert(!profile.waterAt(a.x,a.z,.18));roadClearance=Math.min(roadClearance,mountainRoadHit(a.x,a.z)?.edge??Infinity);grounding=Math.max(grounding,Math.abs(a.y-grassMeshHeight(terrain.ground,terrain.stats.grid,a.x,a.z)));}
assert(roadClearance>1.53&&grounding<.00001);
const low=finish.stats;assert(low.stones<=180&&low.plants<=70&&low.draws<=2);finish.setTier('high');const high=finish.stats;assert(high.stones>=low.stones&&high.plants>=low.plants&&high.draws<=2);finish.setTier('low');assert.deepEqual(finish.stats,low);
// Real actual bed, route and geometry. Find dry low approach with actual
// swim entry and then dive, swim across, surface/reverse to dry bank.
const nav=createSwimNavigation({terrain:profile,bounds:{minX:-265,maxX:310,minZ:-575,maxZ:262},bedAt:bed,walkFloor:(x,z,opts)=>profile.surfaceAt(x,z,opts),minWetDepth:.25});
let entry=null,walker=null;
for(let z=RESERVOIR_BOUNDS.minZ-4;z<RESERVOIR_BOUNDS.maxZ+4&&!entry;z+=.5)for(let x=RESERVOIR_BOUNDS.minX-4;x<RESERVOIR_BOUNDS.maxX+4&&!entry;x+=.5){
 const d=reservoirSigned(x,z);if(d<.35||d>1.7||profile.waterAt(x,z,.35)||!profile.surfaceAt(x,z))continue;
 const y=profile.heightAt(x,z);if(Math.abs(y-MOUNTAIN_LAKE.level)>.65)continue;
 const yaw=Math.atan2(x-MOUNTAIN_LAKE.x,z-MOUNTAIN_LAKE.z),p={x,y:y+.025,z,yaw};const s=nav.entry(p);if(s){entry=s;walker=p;}
}
assert(entry&&walker,'physical reservoir bank swim entry exists');let s={...entry},dist=0,deepest=0;for(let i=0;i<200;i++){const before={...s};nav.step(s,{forward:1,vertical:-1},.1);assert(nav.inspect(s));dist+=Math.hypot(s.x-before.x,s.z-before.z);deepest=Math.max(deepest,s.waterline-s.y)}assert(dist>20&&deepest>2);
for(let i=0;i<100;i++)nav.step(s,{vertical:1},.1);
for(let i=0;i<200;i++)nav.step(s,{forward:-1},.1);assert(nav.exit(s));
const baselineScene=new T.Scene(),baseline=createOrganicTerrain(baselineScene,ORGANIC_CITY,{profile,lite:true,reservoirVisuals:false});
assert.deepEqual(terrain.ground.geometry.attributes.position.array,baseline.ground.geometry.attributes.position.array);assert.deepEqual(terrain.ground.geometry.index.array,baseline.ground.geometry.index.array);
const baselineWater=baselineScene.getObjectByName('Northern mountain reservoir');assert.deepEqual(scene.getObjectByName('Northern mountain reservoir').geometry.attributes.position.array,baselineWater.geometry.attributes.position.array);assert.deepEqual(scene.getObjectByName('Northern mountain reservoir').geometry.index.array,baselineWater.geometry.index.array);baseline.dispose();
const reservoir=scene.getObjectByName('Northern mountain reservoir');assert(reservoir.geometry.attributes.position.count===192);assert(reservoir.material===water.material);assert(water.material.fragmentShader.includes('airResDepth'));
console.log(JSON.stringify({field:field.stats,depthProbes:checks,maxDepthQuantizationError:depthError,safeDetailSites:sites.rocks.length+sites.plants.length,roadClearance,grounding,low,high,swimRoute:{walker,entry,distance:dist,deepest,exit:nav.exit(s)}}));terrain.dispose();water.dispose();
