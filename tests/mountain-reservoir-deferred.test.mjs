import assert from 'node:assert/strict';import test from 'node:test';import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createWaterSurface} from '../assets/drone/water-surface.js';
test('reservoir prep starts small, advances in accepted-frame slices and reveals without changing terrain',()=>{
 const sky={top:{value:new T.Color('#89bad1')},haze:{value:new T.Color('#abc4cc')},hdrSky:{value:new T.Texture()},hdrMix:{value:0},hdrRotation:{value:0},hdrExposure:{value:1}};
 const scene=new T.Scene(),profile=createOrganicTerrainProfile(ORGANIC_CITY),water=createWaterSurface(sky,true),terrain=createOrganicTerrain(scene,ORGANIC_CITY,{profile,lite:true,waterMaterial:water.material,lazyReservoir:true}),finish=terrain.reservoirFinish;
 const original=new Float32Array(terrain.ground.geometry.attributes.position.array),initialTriangles=terrain.stats.triangles;
 assert.deepEqual([finish.stats.ready,finish.stats.textureBytes,finish.stats.draws],[false,8,0]);assert.equal(water.material.uniforms.airReservoirStrength.value,0);
 for(let i=0;i<10;i++)finish.update({x:10000,z:10000},i*.016);assert.equal(finish.stats.prepareFrames,0);
 let maxUpdate=0,i=0;while(!finish.stats.ready&&i++<1800){const now=performance.now();finish.update({x:0,z:0},i*.016);maxUpdate=Math.max(maxUpdate,performance.now()-now);}
 assert(finish.stats.ready);assert(finish.stats.prepareFrames>10);assert.equal(water.material.uniforms.airReservoirStrength.value,0);assert.equal(finish.stats.stones,0);
 for(let n=0;n<25;n++)finish.update({x:-116,z:-510},(++i)*.016);
 assert.equal(water.material.uniforms.airReservoirStrength.value,1);assert.equal(finish.stats.stones,180);assert.equal(finish.stats.plants,70);assert.equal(finish.stats.draws,2);
 assert.deepEqual(terrain.ground.geometry.attributes.position.array,original);assert.equal(terrain.stats.triangles,initialTriangles);
 console.log(JSON.stringify({maxUpdateMs:maxUpdate,...finish.stats}));terrain.dispose();water.dispose();
});
