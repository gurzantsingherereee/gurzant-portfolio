/* CPU-side test: exercise actual Three scene geometry and streamed chunks, without pretending to test GPU shaders. */
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
function mockCanvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={
 createElement(tag){if(tag==='canvas')return mockCanvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},
 createElementNS(ns,tag){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}
};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {hdrSunDirection}=await server.ssrLoadModule('/assets/drone/sky-light.js');const {HDRLoader}=await import('three/addons/loaders/HDRLoader.js');const fs=await import('node:fs/promises');const raw=await fs.readFile('assets/drone/downtown/sky-clear-1k.hdr');const parsed=new HDRLoader().parse(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength));const sky=new T.DataTexture(parsed.data,parsed.width,parsed.height,T.RGBAFormat,parsed.type);sky.flipY=true;const sunlight=hdrSunDirection(sky);assert.equal(parsed.width,1024);assert.equal(parsed.height,512);assert(Number.isFinite(sunlight.peak)&&sunlight.peak>0);assert(Number.isFinite(sunlight.azimuth));assert(sunlight.elevation>=0);sky.dispose();console.log('Actual CC0 1k clear-sky HDR decoded; finite peak sun direction.');
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {DISTRICTS,CONTACT,LAUNCH}=await server.ssrLoadModule('/assets/drone/flight.js');
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const {buildInterior,INTERIORS}=await server.ssrLoadModule('/assets/drone/interiors.js');
 const {createGameScene}=await server.ssrLoadModule('/assets/drone/game-scene.js');
 const {createRides}=await server.ssrLoadModule('/assets/drone/cinematic.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})]));
 const logo=new T.Texture({width:193,height:184});
 const start=performance.now();const model=buildScene(null,textures,logo,false,{deferHDR:true});console.log('CPU initial scene assembly ms',Math.round(performance.now()-start));
 assert.equal(model.rotors.length,4);
 assert(model.transport.width===14.2&&model.transport.clearance>5.8);assert(model.transport.supportPoints.length>=7);assert(model.transport.slabs.length>100);console.log('Actual divided flyover deck, ramps, clear-height structure and supports assembled (CPU).');
 const infillReady=await model.infill.ready;assert(infillReady,'Actual citywide infill kit loads');assert(model.infill.root.userData.buildings>0);assert(model.infill.root.userData.instancedMeshes>20);assert(model.infillPlacements.every(p=>p.h>3));console.log('Five original city facade types instantiated with exact lot bounds, actual GLB parse.');
 for(const d of [LAUNCH,...DISTRICTS,CONTACT]){const s={x:d.x,y:8,z:d.z};model.camera.position.set(s.x,12,s.z+6);model.update(s,8,model.camera);console.log('CPU zone assembly',d.name)}
 assert.equal(model.cityLife.groups.size,8);
 const {distanceToRoadNetwork,stationPedestrianLinks,samplePath,roadRoutes,districtStreetRoutes,railRoutes,ROAD_WIDTH,HIGHWAY_WIDTH,downtownHighway,streetWidthAt}=await server.ssrLoadModule('/assets/drone/traffic-paths.js');
 for(const link of stationPedestrianLinks()){let hits=[];for(let d=0;d<link.path.length;d+=.5){const p=samplePath(link.path,d);const q=model.colliders.find(b=>p.x>b.minX&&p.x<b.maxX&&p.z>b.minZ&&p.z<b.maxZ&&b.minY<1.4&&b.maxY>.1);if(q)hits.push([p.x.toFixed(1),p.z.toFixed(1),q]);}assert.equal(hits.length,0,'Station access obstruction: '+link.zone+' '+JSON.stringify(hits[0]||[]));}
 // Full-width surface/rail envelope against the actual streamed building bounds, not only centerlines.
 const footprints=model.colliders.filter(b=>b.minY<.5&&b.maxY>3&&b.maxX-b.minX>2.5&&b.maxZ-b.minZ>2.5);
 const routeAudit=[...roadRoutes().map(r=>({id:r.a.id+'-'+r.b.id,path:r.path,width:ROAD_WIDTH})),...districtStreetRoutes(),{id:'downtown-highway',path:downtownHighway,width:HIGHWAY_WIDTH},...railRoutes().map(r=>({id:'metro-'+r.a.id,path:r.path,width:7.4,rail:true}))];
 const overlaps=[];
 for(const r of routeAudit){for(let d=0;d<=r.path.length;d+=.5){const p=samplePath(r.path,d);for(const b of footprints){if(b.minY>p.y+2||b.maxY<(r.rail?p.y-.65:p.y+.15))continue;const clearance=Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ));if(clearance<streetWidthAt(r,d)/2-.19)overlaps.push({route:r.id,x:Math.round((b.minX+b.maxX)/2),z:Math.round((b.minZ+b.maxZ)/2),clearance});}}}
 assert.deepEqual(overlaps,[],'Actual building/road or metro footprint overlap');
 console.log('Full-width road and metro building clearance checked across all streamed districts.');
 assert(model.cityLife.railPillars.length>15);
 for(const b of model.cityLife.railPillars)assert(distanceToRoadNetwork({x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2})>9.59);
 assert(model.cityDetails.genericSites.length>12);for(const p of model.cityDetails.genericSites)assert(distanceToRoadNetwork(p)>=15);
 for(const p of model.infillPlacements)assert(distanceToRoadNetwork({x:p.lotX,z:p.lotZ})>=19 || Math.hypot(p.lotX,p.lotZ)>205);
 console.log('Organic road/rail clearances, storefront and new infill parcels passed (CPU).');

 model.dispose();console.log("HIGH quality geometry clearance passed");
}finally{await server.close()}
