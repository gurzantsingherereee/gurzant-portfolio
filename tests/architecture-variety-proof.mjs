import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {INFILL_MODELS,INFILL_VARIANTS} from '../assets/drone/infill-layout.js';
installGLTFTestTransport()
async function load(p){const raw=await fs.readFile(p);return(await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')).scene;}
const kit=await load('assets/drone/infill/infill.glb'),venue=await load('assets/drone/bazaar/architecture.glb');
const stats={};
for(const [base,alias] of Object.entries(INFILL_VARIANTS)){
 const source=kit.getObjectByName(base),next=kit.getObjectByName(alias),b=new T.Box3().setFromObject(next),d=INFILL_MODELS[base];assert(source&&next);
 for(let i=0;i<3;i++){assert(Math.abs(b.min.getComponent(i)-d.min[i])<.006,alias+' min '+b.min.toArray());assert(Math.abs(b.max.getComponent(i)-d.max[i])<.006,alias+' max '+b.max.toArray());}
 const tris=obj=>{let n=0;obj.traverse(o=>{if(o.isMesh)n+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3});return n};
 assert(tris(next)<tris(source));stats[alias]={triangles:tris(next),baseTriangles:tris(source),bounds:[b.min.toArray(),b.max.toArray()]};
}
for(const name of ['House_Studio','House_Disco','House_Cafe','House_Dhaba','House_Rooftop']){
 const o=venue.getObjectByName(name),b=new T.Box3().setFromObject(o);assert(o);assert(b.min.x>=-4.545&&b.max.x<=4.545&&b.min.y>=0&&b.max.y<=7.86&&b.min.z>=-3.425&&b.max.z<=5.131);let triangles=0;o.traverse(n=>{if(n.isMesh)triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3});stats[name]={triangles,bounds:[b.min.toArray(),b.max.toArray()]};
}
const a=JSON.parse(await fs.readFile('assets/drone/planning/organic-architecture-data.json'));let alternate=0;const names=new Set();for(const l of a.lots){names.add(l.building.model);if(Object.values(INFILL_VARIANTS).includes(l.building.model))alternate++}assert.equal(alternate,137);assert.equal(a.clearanceRemoved.filter(l=>Object.values(INFILL_VARIANTS).includes(l.model)).length,33);assert(names.size===13);
console.log(JSON.stringify({lots:a.lots.length,alternate,models:names.size,assets:stats},null,2))
