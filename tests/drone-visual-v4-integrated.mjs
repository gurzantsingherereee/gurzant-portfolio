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
 const avenueM=m.avenueRoad.material,avenueShader={...T.ShaderLib.standard,uniforms:{}};
 avenueM.onBeforeCompile(avenueShader);assert.equal(avenueM.userData.citySurface,'road');assert.equal(avenueM.metalnessMap,null);
 assert(avenueShader.fragmentShader.includes('texelRoughness.r'));assert.equal(avenueM.roughnessMap,avenueM.aoMap);
 const {LAMP_PLACEMENTS,toWorld}=await server.ssrLoadModule('/assets/drone/avenue/layout.js');
 const physical=toWorld(LAMP_PLACEMENTS[0].x,LAMP_PLACEMENTS[0].z,3.7);
 const lampActions=m.avenue.interactionPoints.filter(p=>p.type==='lamp');assert.equal(lampActions.length,6);assert(Math.hypot(lampActions[0].x-physical.x,lampActions[0].z-physical.z)<.001);
 const stray=[];m.avenue.root.traverse(o=>{if(o.isPointLight)stray.push(o)});assert.equal(stray.length,0,'Palm must not contribute duplicate scene-wide lights');
 for(const tier of ['low','high','low']){
  m.setGraphics(tier);m.environment('night','rain');m.cityLighting.update(physical,10);
  assert.equal(avenueShader.uniforms.uCityWet.value,1);assert.equal(avenueShader.uniforms.uCityDetail.value,tier==='low'?0:2);
  const nearest=m.cityLighting.lights[0];assert(nearest.visible&&nearest.intensity>0);assert(nearest.position.distanceTo(new T.Vector3(physical.x,physical.y,physical.z))<.001);
  assert.equal(m.cityLighting.lights.filter(l=>l.visible).length,tier==='low'?2:5);
 }
 m.environment('day','clear');m.cityLighting.update(physical,11);assert(m.cityLighting.lights.every(l=>!l.visible));
 console.log('Actual Palm route & six existing lamp interactions retained: 2 Low / 5 High pooled lights, no duplicate globals, no day lights.');
 const s={x:110,y:5,z:-93};m.camera.position.set(111,5,-89);m.camera.lookAt(110,2,-125);m.camera.updateMatrixWorld();
 const head=m.scene.getObjectByName('nearby-vehicle-headlight-pools'),contact=m.scene.getObjectByName('nearby-vehicle-contact-shadows');
 assert(head?.isInstancedMesh&&contact?.isInstancedMesh);
 let elapsed=0;const output=[];for(const tier of ['low','medium','high','low']){
  m.setGraphics(tier);m.enableHDR();
  for(const [time,weather] of [['sunset','clear'],['night','rain'],['day','fog']]){
   m.environment(time,weather);let sum=0;for(let i=0;i<24;i++){const t=performance.now();m.update(s,elapsed+=1/30,m.camera);sum+=performance.now()-t}
   const rain=m.scene.getObjectByName('city-camera-rain');assert(rain?.isLineSegments);assert.equal(rain.visible,weather==='rain');assert.equal(rain.geometry.drawRange.count,weather==='rain'?2*(tier==='low'?240:tier==='medium'?420:850):0);
   if(weather==='rain'){assert(rain.position.equals(m.camera.position));assert.equal(rain.geometry.attributes.position.version,0)}
   const state=m.visualState();assert.equal(state.quality,tier);assert.equal(state.detail,tier==='low'?0:tier==='medium'?1:2);assert.equal(state.hdr,false);
   const sun=m.scene.children.find(o=>o.isDirectionalLight),hemi=m.scene.children.find(o=>o.isHemisphereLight);
   const sky=m.scene.children.find(o=>o.material?.uniforms?.hdrMix),skyU=sky.material.uniforms;
   assert(skyU.haze.value.equals(m.scene.fog.color),'horizon haze must equal the world fog colour');
   assert(sun.position.clone().sub(sun.target.position).normalize().distanceTo(skyU.sun.value)<.00001,'visible/reflection sun matches the directional key');
   assert.equal(skyU.hdrMix.value,0,'CPU or unsupported HDR remains genuine analytic sky');
   assert.equal(m.scene.environmentRotation.y,0,'no photo reflection rotation on analytic fallback');
   assert(!sun.shadow.autoUpdate);assert.equal(sun.castShadow,tier!=='low');assert(hemi.intensity>=.83);assert(head.count<=(tier==='low'?6:tier==='medium'?9:12));if(time==='day')assert(!head.visible);
   output.push({tier,time,weather,cpuUpdateMeanMs:Math.round(sum/24*100)/100,headlightCount:head.count,ambient:hemi.intensity,shadowHz:state.budget.shadowHz,hdr:state.hdr})
  }
 }
 const {balloonPose,BALLOON_PROJECT}=await server.ssrLoadModule('/assets/drone/campaign-balloon.js');
 const {LIMITS}=await server.ssrLoadModule('/assets/drone/flight.js');
 const balloon=m.scene.getObjectByName('waterfront campaign balloon'),art=textures.get(BALLOON_PROJECT);
 assert(balloon&&!balloon.visible&&!balloon.children.length,'no scenic allocation on pending artwork or Low');
 // Match the real 512px artwork stream's portrait-sized canvas.
 art.image={width:410,height:512};art.userData.campaignReady=true;const t=190,pose=balloonPose(t);
 m.setGraphics('high');m.environment('sunset','clear');m.camera.position.set(pose.x,45,pose.z+118);m.camera.lookAt(pose.x,pose.y,pose.z);m.camera.updateMatrixWorld();
 m.update({x:m.camera.position.x,y:m.camera.position.y,z:m.camera.position.z},t,m.camera);assert(balloon.visible&&balloon.children.length===2);
 const altitude=new T.Box3().setFromObject(balloon).min.y-balloon.position.y;let clearance=Infinity;
 for(let i=0;i<=190;i++){const p=balloonPose(i);for(const b of m.colliders){if(p.x+10<b.minX||p.x-10>b.maxX||p.z+10<b.minZ||p.z-10>b.maxZ)continue;clearance=Math.min(clearance,p.y+altitude-b.maxY);}}
 assert(clearance>10,'balloon rig clears every intersecting survey collider along its entire route');
 assert(altitude+balloon.position.y>LIMITS.high+30);assert(!m.colliders.some(x=>String(x.id||'').includes('balloon')));
 m.setGraphics('low');m.update({x:m.camera.position.x,y:m.camera.position.y,z:m.camera.position.z},t+1,m.camera);assert(!balloon.visible);
 console.log('Actual scene campaign balloon: two draws, no collider/texture allocation on Low; 190-s route clearance:',Number.isFinite(clearance)?clearance.toFixed(2)+' m':'no intersecting physical geometry');
 console.log(JSON.stringify(output,null,2));m.dispose();assert(!balloon.parent);textures.forEach(t=>t.dispose());logo.dispose();assert(!head.parent&&!contact.parent);console.log('Actual scene day/night/weather/tier/fallback/release PASS; no browser GPU measurement.');
}finally{await server.close()}
