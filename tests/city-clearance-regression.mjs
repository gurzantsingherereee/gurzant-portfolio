/* Actual Three.js clearance regression, no device FPS claim. */
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
function mockCanvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return mockCanvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {DISTRICTS,CONTACT,LAUNCH}=await server.ssrLoadModule('/assets/drone/flight.js');
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const {METRO_STATIONS,METRO_TRACKS}=await server.ssrLoadModule('/assets/drone/metro-network.js');
 for(const lite of [true,false]){
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 const t0=performance.now(),m=buildScene(null,textures,logo,lite,{deferHDR:true,laneCache});
 console.log('Actual organic assembly',lite?'LOW':'HIGH',Math.round(performance.now()-t0)+'ms',m.transport.stats.routes,'roads',m.infillPlacements.length,'plots',m.organicLaneNetwork.lanes.length,'lanes',m.organicLaneNetwork.bays.length,'bus bays',m.terrainProfile.inlet);
 for(const [i,d] of [LAUNCH,...DISTRICTS,CONTACT].entries()){const s={x:d.x,y:8,z:d.z};m.camera.position.set(s.x,12,s.z+6);for(let j=0;j<3;j++)m.update(s,8+i*2+j*.15,m.camera);assert(!m.terrainProfile.waterAt(d.x,d.z),'dry district pad '+d.id);}

 const arch=JSON.parse(fs.readFileSync('assets/drone/planning/organic-architecture-data.json'));
 const retained=new Map(arch.lots.map(l=>[l.id,l])),removed=new Map(arch.clearanceRemoved.map(l=>[l.id,l]));assert.equal(retained.size,371);assert.equal(removed.size,86);assert.equal(retained.size+removed.size,457);assert.equal([...removed.values()].filter(l=>l.phase==='lake-expansion-v496').length,5);assert.equal([...removed.values()].filter(l=>l.phase==='coastal-setback-v497').length,32);assert.equal(arch.lots.filter(l=>l.row===0).length,202);
 await m.infill.ready;await m.streetDetails.ready;await m.avenue.ready;assert(m.organicLaneNetwork.cacheHit);
 const frozen=new Set([...m.transport.colliders,...m.cityLife.railPillars]),substantial=m.colliders.filter(b=>!retained.has(b.id)&&!frozen.has(b)&&b.maxY-b.minY>2.5&&b.maxX-b.minX>2&&b.maxZ-b.minZ>2);
 const overlap=(a,b)=>Math.min(Math.min(a.maxX,b.maxX)-Math.max(a.minX,b.minX),Math.min(a.maxZ,b.maxZ)-Math.max(a.minZ,b.minZ),Math.min(a.maxY,b.maxY)-Math.max(a.minY,b.minY))>.10;
 assert(m.colliders.every(b=>!removed.has(b.id)),'removed invisible collision boxes');assert.equal(m.colliders.filter(b=>retained.has(b.id)).length,371);
 assert.equal(m.infillPlacements.length,371);assert.deepEqual(m.infillPlacements.map(p=>[p.x,p.y,p.z,p.model]),arch.lots.map(l=>[l.building.x,l.building.y,l.building.z,l.building.model]));
 const expected=new Set(arch.lots.map((_,i)=>i)),seen=new Set();m.infill.forEachPlacementMesh((node,indices)=>indices.forEach(i=>seen.add(i)));assert.deepEqual(seen,expected,'exact original meshes for every remaining plot');
 const proxy=m.infill.root.children.filter(n=>n.userData.proxyLOD);const proxyIndices=proxy.flatMap(n=>n.userData.allPlacementIndices);assert.equal(proxyIndices.length,371);assert.deepEqual(new Set(proxyIndices),expected,'no stale distant silhouette index');
 const conflicts=[];for(const a of m.colliders.filter(b=>retained.has(b.id)))for(const b of substantial)if(overlap(a,b))conflicts.push([a.id,b.id??[b.minX,b.minZ,b.maxX,b.maxZ]]);assert.deepEqual(conflicts,[]);
 const originalDhaba=m.colliders.find(b=>Math.abs(b.minX+53.545)<.001&&Math.abs(b.maxX+44.455)<.001&&Math.abs(b.minZ-117.575)<.001&&Math.abs(b.maxZ-126.131)<.001);assert(originalDhaba,'original Dhaba venue envelope');assert(m.cityDetails.interactionPoints.some(p=>p.name==='PUNJABI DHABA'&&p.room==='cafe'&&p.door));
 const hosts=[
 ["haldirams","v3-existing-bazaar-perimeter-north--1:19.60:1:0"],["act-ii","v3-existing-bazaar-perimeter-north--1:9.20:1:0"],["zydus","v3-existing-bazaar-south-cross-1:24.80:1:0"],["khoob","v3-lake-edge-north:14.40:-1:0"],["nat-habit","v3-v3-local-014-027:4.00:-1:0"],["everyuth","v3-v3-local-006-008:4.00:-1:0"],["lloyd","v3-existing-downtown-north-west:50.80:-1:0"],["havells","v3-existing-downtown-east-bank:40.40:1:0"],["bestor","v3-tower-v3-local-076-155-tower-33--1"],["mutantishere","v3-downtown-east-inner-road:24.80:-1:0"],["28-black","v3-v3-local-023-025:14.40:1:0"],["newatoms","v3-v3-v3-local-023-025:14.40:1:0-gap-1-0"],["haldirams-motion","v3-creative-arterial:71.60:-1:0"],["gan-charger","v3-studio-west-collector:14.40:-1:0"],["studies","v3-studio-west-collector:24.80:-1:0"]];
 assert.deepEqual(new Map(m.cityDetails.campaignMounts.map(c=>[c.id,c.lot])),new Map(hosts),'every campaign still on its original host');
 assert.equal(m.homeSite.x,-113.43267496214025);assert.equal(m.homeSite.z,196.96812313578647);assert.equal(m.homeSite.door.x,-112.49275905913021);
 for(const quality of lite?['low']:['high','medium']){m.setGraphics(quality);for(const d of [LAUNCH,...DISTRICTS,CONTACT]){const s={x:d.x,y:8,z:d.z};m.camera.position.set(s.x,12,s.z+6);m.update(s,13,m.camera);assert(m.infill.stats.activeBuildings<=371);assert(m.infill.stats.fullDetailBuildings<=m.infill.stats.detailBudget);assert(m.infill.root.children.filter(n=>n.isInstancedMesh).every(n=>n.userData.placementIndices?.every(i=>expected.has(i))));}console.log(JSON.stringify({quality,retained:retained.size,removed:removed.size,actualReferenceIndices:seen.size,proxyIndices:proxyIndices.length,campaignHosts:hosts.length,staticIntersections:conflicts.length,dhabaDoor:true,houseUnchanged:true}));}
 m.dispose();
 }
}finally{await server.close()}
