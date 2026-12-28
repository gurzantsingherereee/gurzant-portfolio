/* Actual Three.js CPU scene assembly, not a GPU performance claim. */
import {verifySpatialWork} from './drone-spatial-proof.mjs';
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
function mockCanvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return mockCanvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js'),{projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const {resolveLandingTarget,createRoofLandingProbe}=await server.ssrLoadModule('/assets/drone/free-landing.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 const m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache});
 const launch={x:0,y:10,z:5,walking:false,rideMode:'drone'};m.camera.position.set(0,13,10);
 for(let i=0;i<4;i++)m.update(launch,i*.2,m.camera);
 await Promise.all([m.infill.ready,m.avenue.ready,m.roadMaterial.ready,m.streetDetails.ready]);
 const nearest=m.colliders.filter(b=>b.id&&b.maxY>5&&b.maxY<35&&b.minY<1.6&&b.maxX-b.minX>4&&b.maxZ-b.minZ>4&&!b.kind&&Math.hypot((b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2-5)<125).sort((a,b)=>Math.hypot((a.minX+a.maxX)/2,(a.minZ+a.maxZ)/2-5)-Math.hypot((b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2-5));
 const probe=createRoofLandingProbe({getScene:()=>m.scene,getDrone:()=>m.drone});let verified=null;const inspected=[];
 for(const b of nearest.slice(0,16)){const s={x:(b.minX+b.maxX)/2,y:b.maxY+4,z:(b.minZ+b.maxZ)/2,rideMode:'drone'};m.camera.position.set(s.x,s.y+2,s.z+4);m.update(s,20+inspected.length*.18,m.camera);const landed=resolveLandingTarget(s,{terrain:m.terrainProfile,staticBoxes:m.colliders,probeRoof:probe});inspected.push({id:b.id,roof:b.maxY,surface:landed?.surfaceY,kind:landed?.kind});if(landed?.kind==='roof'){verified={id:b.id,x:s.x,z:s.z,y:landed.y,surfaceY:landed.surfaceY,takeoffY:landed.takeoffY};break}}
 console.log('Actual rendered city-rooftop candidates',JSON.stringify(inspected));console.log('Verified actual city roof',JSON.stringify(verified));assert(verified,'At least one existing lit city building has real validated roof landing');
 await verifySpatialWork(m,server);
 m.dispose();textures.forEach(t=>t.dispose());logo.dispose();
}finally{await server.close()}
