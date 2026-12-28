// Optional source-shader payload for real WebGL verification. This extracts
// the live scene's actual shader, uses the genuine geographic profile and our
// actual installer, and serializes only input data into a test directory.
import fs from 'node:fs';import assert from 'node:assert/strict';import * as T from 'three';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {installDirectionalWater} from '../assets/drone/water-flow-material.js';
const source=fs.readFileSync(new URL('../assets/drone/scene.js',import.meta.url),'utf8');
const begin=source.indexOf('const water=new T.Mesh(new T.PlaneGeometry(5200,5200)');assert(begin>=0);
const body=source.slice(begin,source.indexOf('const organicTerrain=',begin));
const vertex=body.match(/vertexShader:'([^']+)'/)[1],fragment=body.split('fragmentShader:'+String.fromCharCode(96))[1].split(String.fromCharCode(96))[0];
const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment}),flow=installDirectionalWater(material,createOrganicTerrainProfile(ORGANIC_CITY));
assert(flow.installed,'actual scene uses the directional water hook');
const {airFlowField,airFlowBounds}=material.uniforms;
const output={vertexShader:material.vertexShader,fragmentShader:material.fragmentShader,field:Array.from(airFlowField.value.image.data),size:airFlowField.value.image.width,bounds:airFlowBounds.value.toArray()};
assert.equal(output.field.length,96*96*4);fs.writeFileSync(process.argv[2]||'/tmp/air-flow-actual-shader.json',JSON.stringify(output));flow.dispose();material.dispose();
