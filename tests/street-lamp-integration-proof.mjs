// Actual Avenue and surveyed city lamp constructors, same GLTF source and
// unchanged material variants/placement. CPU-only GLTF transport; native
// decoded texture/pixel equality is separately tested in the native fixture.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const transport=globalThis.fetch;let fullRequests=0;
globalThis.fetch=(input,init)=>{const raw=typeof input==='string'?input:input.url||String(input);if(new URL(raw,'https://air.test').pathname.endsWith('/avenue/street-lamp.glb'))fullRequests++;return transport(input,init)};
globalThis.document={createElement(tag){if(tag==='canvas')return{width:1,height:1,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return{addColorStop(){}}}})};return{}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
let avenue,survey;
try{
 const [{createPalmAvenue},{createSurveyedStreetLamps},{planSurveyedLamps,surveyPlacement,LAMP_BOUNDS},{ORGANIC_CITY},{createOrganicTerrainProfile}]=await Promise.all(['palm-avenue','organic-street-lamps','organic-placement','planning/organic-plan','planning/organic-terrain'].map(name=>server.ssrLoadModule('/assets/drone/'+name+'.js')));
 const scene=new T.Scene(),terrain=createOrganicTerrainProfile(ORGANIC_CITY),plan=planSurveyedLamps(ORGANIC_CITY,surveyPlacement({graph:ORGANIC_CITY,terrain}),{terrain,limit:180});
 avenue=createPalmAvenue(scene,true,[]);survey=createSurveyedStreetLamps(scene,plan,{lite:true});
 const p=plan.placements[0];survey.update(new T.Vector3(p.x,p.y+LAMP_BOUNDS.headY,p.z));
 const [avenueOk,surveyOk]=await Promise.all([avenue.ready,survey.ready]);
 assert(avenueOk);assert(surveyOk);assert(survey.root.userData.actual);assert(survey.root.userData.lodReady);
 assert.equal(fullRequests,1,'both actual consumers trigger one full-lamp fetch');
 const a=[],b=[];avenue.root.traverse(o=>{if(o.isInstancedMesh&&o.name==='avenue-__full__-instances')a.push(o)});survey.root.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('surveyed-lamp-actual-')&&o.count>0)b.push(o)});
 const lensA=a.find(o=>o.material.name==='street_lamp_01_glass'),lensB=b.find(o=>o.material.name==='street_lamp_01_glass');
 assert(lensA&&lensB);assert.equal(lensA.geometry,lensB.geometry);assert.notEqual(lensA.material,lensB.material);assert.equal(lensB.material.emissiveIntensity,.55);assert.notEqual(lensA.material.emissiveIntensity,.55);
 const poleA=a.find(o=>o.material.map&&b.some(x=>x.material.name===o.material.name&&x.geometry===o.geometry)),poleB=b.find(o=>o.geometry===poleA?.geometry);
 assert(poleA&&poleB);assert.equal(poleA.material.map,poleB.material.map);assert.equal(poleA.material.normalMap,poleB.material.normalMap);
 let destroyed=0;poleB.geometry.addEventListener('dispose',()=>destroyed++);
 avenue.dispose();avenue=null;assert.equal(destroyed,0);survey.update(new T.Vector3(p.x,p.y+LAMP_BOUNDS.headY,p.z));assert(lensB.count>0);
 survey.dispose();survey=null;assert.equal(destroyed,1);
 console.log(JSON.stringify({actualAvenue:true,actualSurveyed:true,fullRequests,sharedGeometry:true,sharedPBR:true,independentLens:true,oneOwnerExitIntact:true,finalGeometryDisposals:destroyed,surveyedPlacements:plan.placements.length}));
}finally{avenue?.dispose();survey?.dispose();await server.close()}
