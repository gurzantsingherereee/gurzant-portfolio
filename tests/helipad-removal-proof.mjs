// Actual authored GLB cleanup and original live scene destinations.
// It checks geometry, measured landing support and project/mount identity;
// no synthetic screenshot or physical device performance claim.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createServer} from 'vite';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {removeBakedHelipads,ROOF_DECAL_REGIONS} from '../assets/drone/helipad-cleanup.js';
import {resolveLandingTarget,SKID_CLEARANCE} from '../assets/drone/free-landing.js';
import {resolvePedestrianFloor,walkSurface,pedestrianClear} from '../assets/drone/pedestrian.js';
installGLTFTestTransport();
function mockCanvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},measureText(t){return{width:String(t).length*10}},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}},createLinearGradient(){return{addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return mockCanvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const raw=gunzipSync(fs.readFileSync(new URL('../assets/drone/downtown/downtown.glb.bin',import.meta.url)));
const gltf=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
let removedPaint=0,removedDeck=0,originalRoad=0,remainingRoad=0,unrelated=0;
gltf.scene.traverse(mesh=>{if(!mesh.isMesh)return;const mat=mesh.material.name,g=mesh.geometry,p=g.attributes.position,tri=g.index?.count/3||p.count/3;
 const countRoad=()=>{const ix=g.index?.array||Array.from({length:p.count},(_,i)=>i);let count=0;for(let i=0;i<ix.length;i+=3)if([ix[i],ix[i+1],ix[i+2]].every(k=>p.getY(k)<4))count++;return count};
 if(mat==='lane paint')originalRoad=countRoad();
 const removed=removeBakedHelipads(mesh);
 if(mat==='lane paint'){removedPaint+=removed;remainingRoad=countRoad();const ix=g.index.array;for(let i=0;i<ix.length;i+=3)assert([ix[i],ix[i+1],ix[i+2]].every(k=>p.getY(k)<4),'baked rooftop H survived')}
 else if(mat==='anthracite')removedDeck+=removed;
 else {assert(!removed);assert.equal(g.index?.count/3||p.count/3,tri);unrelated++;}
 assert.equal(removeBakedHelipads(mesh),0,'cleanup idempotent');g.dispose();mesh.material.dispose();
});
assert.equal(ROOF_DECAL_REGIONS.length,6);assert.equal(removedPaint,216);assert.equal(removedDeck,168);assert.equal(originalRoad,remainingRoad);assert(originalRoad>200&&unrelated>20);
console.log(JSON.stringify({bakedRooftops:6,paintTrianglesRemoved:removedPaint,deckTrianglesRemoved:removedDeck,originalRoadPaintTriangles:originalRoad,remainingRoadPaintTriangles:remainingRoad,unchangedMaterialBatches:unrelated}));
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js'),{projects}=await server.ssrLoadModule('/assets/drone/projects.js'),{DISTRICTS,LAUNCH,CONTACT}=await server.ssrLoadModule('/assets/drone/flight.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 const m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache});let clock=0;const anchors=[LAUNCH,...DISTRICTS,CONTACT],checks=[];
 for(const d of anchors){const state={x:d.x,y:10,z:d.z};m.camera.position.set(d.x,12,d.z+5);m.camera.lookAt(d.x,.4,d.z);for(let j=0;j<3;j++)m.update(state,clock+=.2,m.camera);}
 await Promise.all([m.infill.ready,m.streetDetails.ready,m.avenue.ready]);
 const downtown=m.scene.getObjectByName('coastal-downtown-stage1');for(let j=0;j<80&&downtown?.userData.roofHelipadTrianglesRemoved===undefined;j++)await new Promise(r=>setTimeout(r,45));
 assert.equal(downtown.userData.roofHelipadTrianglesRemoved,384,'loaded downtown not cleaned');
 assert.equal(m.streaming.padGroups.size,8);m.scene.traverse(o=>assert(!/(^Landing pad |helipad)/i.test(o.name),'active visible circular platform '+o.name));
 for(const d of anchors){
  const root=m.streaming.padGroups.get(d.id);assert(root?.userData.districtArrival===d.id);let n=0;root.traverse(o=>{if(o.isMesh)n++});if(d!==LAUNCH)assert.equal(n,0,'non-launch arrival anchor rendered geometry');
  const state={x:d.x,y:10,z:d.z};m.camera.position.set(d.x,12,d.z+5);m.camera.lookAt(d.x,.4,d.z);m.update(state,clock+=.2,m.camera);
  const landed=resolveLandingTarget(state,{terrain:m.terrainProfile,staticBoxes:m.colliders,pad:d,sampleRoadLayers:m.cityLife.roadSurface?.sampleLayers});
  assert.equal(landed?.kind,'pad',d.id+' lost physical logical district landing');assert.equal(landed.pad,d);assert.equal(landed.x,d.x);assert.equal(landed.z,d.z);assert(Math.abs(landed.y-landed.surfaceY-SKID_CLEARANCE)<.001);
  const floor=resolvePedestrianFloor(d.x,d.z,{priorY:landed.surfaceY+.025},{terrain:m.terrainProfile,roadSurface:m.cityLife.roadSurface,authoredSurface:m.walkSurface,fallback:walkSurface});
  assert(floor&&Math.abs(floor.y-landed.surfaceY)<.25&&pedestrianClear({x:d.x,z:d.z,y:floor.y+.025},m.colliders),d.id+' blocked street/arrival floor');
  checks.push({id:d.id,visibleArrivalMeshes:n,landing:landed.surfaceY,walk:floor.y,sign:m.districtMarkers.has(d.id)});
 }
 const village=DISTRICTS.find(d=>d.id==='village');
 assert.equal(village.name,'Heritage Quarter');
 const court=m.scene.getObjectByName('Heritage Quarter courtyard');
 assert(court&&court.children.length===1,'missing hand-laid courtyard');
 m.restoreRenderStreams();const ground=m.organicTerrain.ground;ground.updateMatrixWorld(true);court.updateMatrixWorld(true);
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);let samples=0,maxRaise=0;
 for(let x=village.x-4.5;x<=village.x+4.5;x+=1)for(let z=village.z-4.5;z<=village.z+4.5;z+=1){
  ray.set(new T.Vector3(x,8,z),down);
  const a=ray.intersectObject(ground)[0],b=ray.intersectObject(court,true)[0];
  assert(a&&b,'court does not cover surveyed land');
  const raise=b.point.y-a.point.y;assert(raise>0&&raise<.04,'court raised or below terrain: '+raise);
  maxRaise=Math.max(maxRaise,raise);samples++;
 }
 const links=[village,...DISTRICTS.filter(d=>d.id!=='village')],restored=[];
 for(const d of links){const layers=m.cityLife.roadSurface.sampleLayers(d.x,d.z,true);if(layers.some(l=>l.kind==='sidewalk'))restored.push(d.id);}
 // Inspect the actual pedestrian paving, not just the invisible destination marker.
 const layers=m.cityLife.roadSurface.sampleLayers(village.x+.10,village.z+.20,true);
 assert(layers.some(l=>l.kind==='walk' || l.kind==='sidewalk'),'restored village walk approach absent: '+JSON.stringify(layers));
 console.log(JSON.stringify({courtyardSamples:samples,courtyardMaxRaise:maxRaise,restored,centreWalkLayers:layers.map(l=>({kind:l.kind,y:l.y})),courtTriangles:court.children[0].geometry.attributes.position.count/3}));
 assert.equal(m.cityDetails.campaignMounts.length,projects.filter(p=>p.image).length);assert.equal(new Set(m.cityDetails.campaignMounts.map(p=>p.id)).size,15);assert(m.districtMarkers.size>=6);
 console.log(JSON.stringify({logicalDestinations:checks,campaigns:m.cityDetails.campaignMounts.map(p=>p.id),surveyedWayfindingSigns:m.districtMarkers.size,bakedRoofTrianglesRemoved:downtown.userData.roofHelipadTrianglesRemoved}));
 m.dispose();textures.forEach(t=>t.dispose());logo.dispose();
}finally{await server.close()}
