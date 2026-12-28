// Actual scene + authored assets; a CPU safety regression, not a WebGL benchmark.
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
function canvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 const t0=performance.now(),m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache});
 console.log('Built actual CPU scene:',Math.round(performance.now()-t0),'ms');
 assert(await m.infill.ready);assert(await m.avenueRoad.ready);assert(await m.streetDetails.ready);
 const s={x:110,y:5,z:-93};m.camera.position.set(111,5,-89);m.camera.lookAt(110,2,-125);m.camera.updateMatrixWorld();
 const head=m.scene.getObjectByName('nearby-vehicle-headlight-pools'),contact=m.scene.getObjectByName('nearby-vehicle-contact-shadows');
 assert(head?.isInstancedMesh&&contact?.isInstancedMesh);
 let elapsed=0;const output=[];for(const tier of ['low','medium','high','low']){
  m.setGraphics(tier);m.enableHDR();
  for(const [time,weather] of [['sunset','clear'],['night','rain'],['day','fog']]){
   m.environment(time,weather);let sum=0;for(let i=0;i<24;i++){const t=performance.now();m.update(s,elapsed+=1/30,m.camera);sum+=performance.now()-t}
   const state=m.visualState();assert.equal(state.quality,tier);assert.equal(state.detail,tier==='low'?0:tier==='medium'?1:2);assert.equal(state.hdr,false);
   const sun=m.scene.children.find(o=>o.isDirectionalLight),hemi=m.scene.children.find(o=>o.isHemisphereLight);assert(!sun.shadow.autoUpdate);assert.equal(sun.castShadow,tier!=='low');assert(hemi.intensity>=.83);assert(head.count<=(tier==='low'?6:tier==='medium'?9:12));if(time==='day')assert(!head.visible);
   output.push({tier,time,weather,cpuUpdateMeanMs:Math.round(sum/24*100)/100,headlightCount:head.count,ambient:hemi.intensity,shadowHz:state.budget.shadowHz,hdr:state.hdr})
  }
 }
 console.log(JSON.stringify(output,null,2));m.dispose();textures.forEach(t=>t.dispose());logo.dispose();assert(!head.parent&&!contact.parent);console.log('Actual scene day/night/weather/tier/fallback/release PASS; no browser GPU measurement.');
}finally{await server.close()}
