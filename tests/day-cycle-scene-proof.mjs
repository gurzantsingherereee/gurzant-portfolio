// Exact scene graph CPU proof of the animated lighting states. WebGL and
// elapsed hardware frame rates are covered by the separate native review.
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';import {cycleSample} from '../assets/drone/day-cycle.js';import {moodFor} from '../assets/drone/visual-quality.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const cv=()=>{const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}};
globalThis.document={createElement(tag){return tag==='canvas'?cv():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz')));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});let m;
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js'),{projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})]));m=buildScene(null,textures,new T.Texture(),true,{deferHDR:true,laneCache:cache});
 const key=m.scene.children.find(o=>o.isDirectionalLight),hemi=m.scene.children.find(o=>o.isHemisphereLight);assert(key&&hemi);
 const check=(s,w)=>{const a=moodFor(s.from,w,'low'),b=moodFor(s.to,w,'low'),n=s.mix;assert(Math.abs(key.intensity-(a.direct+(b.direct-a.direct)*n))<.00001);assert(Math.abs(hemi.intensity-(a.ambient+(b.ambient-a.ambient)*n))<.00001);assert(Math.abs(m.scene.fog.density-(a.fogDensity+(b.fogDensity-a.fogDensity)*n))<1e-8);assert(key.position.toArray().every(Number.isFinite))};
 let samples=0;
 for(const w of ['clear','rain','fog']){let stage=null;for(const t of [0,300,310,335,350,399,400,710,750,799,800,1110,1150,1199,1200]){
  const s=cycleSample(t);if(stage!==s.preset){m.environment(s.preset,w);stage=s.preset}m.setDayCycleBlend(s,w);check(s,w);assert.equal(m.scene.environment,null);samples++;
 }}
 m.environment('day','clear');assert.equal(key.intensity,moodFor('day','clear','low').direct);
 console.log(JSON.stringify({sceneLightSamples:samples,actualPresetRestored:true,lowEnvironmentTargets:0}));
}finally{m?.dispose();await server.close()}
