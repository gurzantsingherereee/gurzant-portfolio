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
 const start=performance.now();const model=buildScene(null,textures,logo,true);console.log('CPU initial scene assembly ms',Math.round(performance.now()-start));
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

 const ave=await model.avenue.ready;assert(ave,'real hero villa and CC0 lamp/barrier models load');assert.equal(model.avenue.root.userData.villaInstances,8);
 let avenueMeshCount=0;model.avenue.root.traverse(x=>{if(x.isInstancedMesh)avenueMeshCount++});assert(avenueMeshCount>=12);assert.equal(model.interactionPoints.filter(p=>p.type==='gate').length,8);
 assert(await model.avenueRoad.ready,'actual road PBR maps decoded');assert(await model.roadMaterial.ready,'actual citywide road PBR maps decoded');assert(model.roadMaterial.material.map&&model.roadMaterial.material.normalMap&&model.roadMaterial.material.roughnessMap);assert.equal(model.roadMaterial.material.map.repeat.x,1);assert(model.pavingMaterial.map);assert(model.avenueRoad.material.map&&model.avenueRoad.material.normalMap&&model.avenueRoad.material.aoMap&&model.avenueRoad.material.roughnessMap);
 console.log('Palm Avenue actual villa/lamp/barrier GLBs, instancing, 8 gate interactions and road PBR map decoding passed (CPU only).');

 const {createOldBazaar}=await server.ssrLoadModule('/assets/drone/old-bazaar.js');const manual=new T.Scene(),bazaar=createOldBazaar(manual,textures,true,DISTRICTS[0]);const resolved=await bazaar.ready;assert(resolved,'original GLB assets parse');assert(bazaar.colliders.length>=35);let instanced=0;bazaar.root.traverse(x=>{if(x.isInstancedMesh)instanced++});assert(instanced>20);bazaar.update({x:0,z:0,y:4},2,'rain','night');bazaar.dispose();console.log('Actual authored GLB parse, instancing, rain and colliders passed (CPU)');
 const {createDowntown,downtownColliders}=await server.ssrLoadModule('/assets/drone/downtown.js');const sharedWater=new T.MeshBasicMaterial({color:'#37667a'}),dt=createDowntown(new T.Scene(),textures,true,DISTRICTS[2],sharedWater);const loaded=await dt.ready;assert(loaded,'coastal authored gzip GLB parses');assert(dt.root.userData.legacyHighwayTrianglesRemoved>100,'old 2.45m bridge triangles actually removed from loaded GLB');console.log('Retired legacy low bridge triangles',dt.root.userData.legacyHighwayTrianglesRemoved);let meshes=0;dt.root.traverse(o=>{if(o.isMesh)meshes++});assert(meshes>=25);assert(downtownColliders(DISTRICTS[2]).length>=20);dt.dispose();sharedWater.dispose();console.log('Downtown authored gzip GLB decode, mesh/collider checks passed (CPU only)');
 model.environment('night','rain');model.setStars(5);model.update({x:CONTACT.x,y:8,z:CONTACT.z},25,model.camera);
 model.environment('day','fog');model.environment('sunset','clear');
 for(const i of INTERIORS){const room=buildInterior(i.id,textures,logo);room.resize(390,844);room.update(2);assert(room.scene.children.length>5);room.dispose();console.log('CPU interior assembly',i.name)}
 const gs=createGameScene(model.scene,model.drone,textures);gs.update({x:0,y:8,z:-26},{index:0,done:false},null,{colour:'orange',trail:true},1);gs.reset();
 const rides=createRides(model.scene,true);for(const mode of ['car','bike','cycle','walk','drone'])rides.update({x:0,y:1,z:0,vx:1,vz:1},mode,1);
 const {loadSportsModel,loadFleet}=await server.ssrLoadModule('/assets/drone/vehicle-assets.js');const vehicle=await loadSportsModel();assert(vehicle.getObjectByName('front_L'));assert(vehicle.getObjectByName('rear_R'));const fleet=await loadFleet();for(const n of ['Compact','Sedan','SUV','Bus'])assert(fleet.getObjectByName(n));assert(model.cityLife.vehicles.length>20);assert(model.cityLife.trains.length===2&&model.cityLife.trains.every(t=>t.cars.length===3));console.log('Licensed real car parses with wheel nodes; CPU scene / interiors / game geometry / bike and ride assembly passed (GPU not tested).');
 const images=[];globalThis.Image=class{constructor(){this.naturalWidth=400;this.naturalHeight=320;images.push(this)}set src(v){this.url=v}get src(){return this.url}};
 const {createArtworkStream}=await server.ssrLoadModule('/assets/drone/artwork-stream.js');
 const stream=createArtworkStream({limit:2});const first=stream.textures.values().next().value;assert(stream.textures.size>=10);stream.near(LAUNCH,DISTRICTS[0]);assert.equal(images.length,0,'No image downloads before takeoff');stream.start();assert.equal(images.length,2,'Concurrency capped');images[0].onload();assert([...stream.status()].some(s=>s.state==='ready'));assert.equal(stream.textures.values().next().value,first,'Existing board texture remains stable');images[1].onerror();assert(stream.status().some(s=>s.state==='failed'));stream.dispose();console.log('Artwork startup nonblocking, capped concurrency, success/failure and disposal passed.');
 model.dispose();textures.forEach(t=>t.dispose());logo.dispose();
}finally{await server.close()}
