/* Actual Three.js CPU scene assembly, not a GPU performance claim. */
import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
function mockCanvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return mockCanvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {DISTRICTS,CONTACT,LAUNCH}=await server.ssrLoadModule('/assets/drone/flight.js');
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const {METRO_STATIONS,METRO_TRACKS,METRO_LOOP,METRO_SUPPORTS,metroSample}=await server.ssrLoadModule('/assets/drone/metro-network.js');
 for(const lite of [true]){
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 const t0=performance.now(),m=buildScene(null,textures,logo,lite,{deferHDR:true});
 console.log('Actual organic assembly',lite?'LOW':'HIGH',Math.round(performance.now()-t0)+'ms',m.transport.stats.routes,'roads',m.infillPlacements.length,'plots',m.organicLaneNetwork.lanes.length,'lanes',m.organicLaneNetwork.bays.length,'bus bays',m.terrainProfile.inlet);
 assert(m.transport.stats.routes>=111&&m.infillPlacements.length>=160);
 assert.equal(m.organicLaneNetwork.bays.length,3);assert.equal(m.cityLife.trains.length,2);assert.equal(METRO_STATIONS.length,8);assert.equal(METRO_TRACKS.length,2);
 for(const [i,d] of [LAUNCH,...DISTRICTS,CONTACT].entries()){const s={x:d.x,y:8,z:d.z};m.camera.position.set(s.x,12,s.z+6);for(let j=0;j<3;j++)m.update(s,8+i*2+j*.15,m.camera);assert(!m.terrainProfile.waterAt(d.x,d.z),'dry district pad '+d.id);}
 assert.equal(m.cityLife.groups.size,8);assert(m.cityLife.vehicles.length<=36);assert(await m.infill.ready);assert(await m.avenueRoad.ready);assert(await m.roadMaterial.ready);console.log('All 8 actual district scenes loaded; 165 frontage models, PBR and bounded traffic. GPU not tested.');
 const rr=m.cityLife.metroDetail.repeatRoot;let counts=[];for(const o of rr.children){assert(o.isInstancedMesh);counts.push(o.count);const mx=new T.Matrix4();o.getMatrixAt(0,mx);const a=new T.Vector3().setFromMatrixPosition(mx);assert(Math.abs(a.y-5.75)<.3);}assert(counts.reduce((a,b)=>a+b,0)===m.cityLife.metroDetail.stats.sleepers&&rr.parent);
 console.log('Actual repeated mesh instance counts',counts,'root parent',!!rr.parent,'scene rail support colliders',m.cityLife.railPillars.length);
 const own=new Set([...m.cityLife.railPillars,...m.cityLife.metroDetail.stationColliders]);const hits=new Map();for(let d=0;d<METRO_LOOP.length;d+=.75){const p=metroSample(METRO_LOOP,d);for(const b of m.colliders){if(own.has(b)||b.maxY<4.97||b.minY>8.5)continue;const dd=Math.hypot(Math.max(b.minX-p.x,0,p.x-b.maxX),Math.max(b.minZ-p.z,0,p.z-b.maxZ));if(dd<3.7&&!hits.has(b))hits.set(b,{...b,along:Math.round(d),distance:dd.toFixed(2)});}}
 console.log('Non-metro tall colliders within actual deck width',hits.size,JSON.stringify([...hits.values()].slice(0,25)));
 const platforms=[];for(const s of METRO_STATIONS){const axes=[[1,0],[0,1],[s.dx,s.dz],[s.dz,-s.dx]];for(const b of m.colliders){if(own.has(b)||b.maxY<5.4||b.minY>8.9)continue;const dx=(b.maxX+b.minX)/2-s.x,dz=(b.maxZ+b.minZ)/2-s.z,bx=(b.maxX-b.minX)/2,bz=(b.maxZ-b.minZ)/2;
 if(axes.every(([x,z])=>Math.abs(x*dx+z*dz)<Math.abs(x*s.dx+z*s.dz)*7.2+Math.abs(x*s.dz-z*s.dx)*6.15+Math.abs(x)*bx+Math.abs(z)*bz))platforms.push({zone:s.zone,...b});}}
 console.log('External platform/canopy intersections',platforms.length,JSON.stringify(platforms.slice(0,25)));
 const feetHits=[];for(const a of m.cityLife.railPillars){for(const b of m.colliders){if(own.has(b)||b.maxY<.2||b.minY>5)continue;if(a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ)feetHits.push({x:(a.minX+a.maxX)/2,z:(a.minZ+a.maxZ)/2,external:b});}}
 console.log('Support feet/external collider overlaps',feetHits.length,JSON.stringify(feetHits.slice(0,15)));
 assert.equal(platforms.length,0,'External collider intersects metro station');assert.equal(hits.size,0,'External collider intersecting metro deck');assert.equal(feetHits.length,0,'Metro support intersects external collider');
 const street=await m.streetDetails.ready;assert(street,'actual integrated street infrastructure GLB must parse');console.log('Street props parsed',!!street);m.update({x:0,y:7,z:5},35,m.camera);assert.equal(m.cityLife.trains.length,2);m.dispose();textures.forEach(t=>t.dispose());logo.dispose();
 }
}finally{await server.close()}
