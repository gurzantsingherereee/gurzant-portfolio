// Export the exact current PBR water source with both optional planar and
// directional-flow shader hooks installed. No hand-copied test shader.
import fs from 'node:fs';import assert from 'node:assert/strict';import * as T from 'three';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {installDirectionalWater} from '../assets/drone/water-flow-material.js';
import {createWaterSurface} from '../assets/drone/water-surface.js';
import {createPlanarWaterReflection} from '../assets/drone/planar-water-reflection.js';
const sky={top:{value:new T.Color()},haze:{value:new T.Color()},hdrSky:{value:null},hdrMix:{value:0},hdrRotation:{value:0},hdrExposure:{value:1}};
const surface=createWaterSurface(sky,false),material=surface.material,scene=new T.Scene();
const renderer={capabilities:{isWebGL2:true,maxTextureSize:4096},extensions:{has:()=>true}};
const planar=createPlanarWaterReflection(renderer,scene,material);
assert(planar.stats.supported,'current water planar hook installed');
const reflected=material.fragmentShader,flow=installDirectionalWater(material,createOrganicTerrainProfile(ORGANIC_CITY));
assert(flow.installed,'actual current water shader uses directional water hook');assert(material.fragmentShader.includes('airPlanarReflectionMap'));
const {airFlowField,airFlowBounds,coastLookup}=material.uniforms;
const output={vertexShader:material.vertexShader,fragmentShader:material.fragmentShader,field:Array.from(airFlowField.value.image.data),size:airFlowField.value.image.width,bounds:airFlowBounds.value.toArray(),coast:Array.from(coastLookup.value.image.data),coastSize:coastLookup.value.image.width};
assert.equal(output.field.length,96*96*4);fs.writeFileSync(process.argv[2]||'/tmp/air-flow-actual-shader.json',JSON.stringify(output));
flow.dispose();assert.equal(material.fragmentShader,reflected);planar.dispose();surface.dispose();
