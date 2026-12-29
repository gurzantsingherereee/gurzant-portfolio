// Actual source and CC0 decimated GLBs, real city placement, geometry/material and
// camera distance transitions. This CPU proof is not a physical-device FPS claim.
import assert from 'node:assert/strict';
import * as T from 'three';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
let lamps;
try{
 const [{createSurveyedStreetLamps,SURVEY_LAMP_EXACT_RADIUS},{planSurveyedLamps,surveyPlacement},{ORGANIC_CITY},{createOrganicTerrainProfile},{LAMP_BOUNDS}]=await Promise.all(['organic-street-lamps','organic-placement','planning/organic-plan','planning/organic-terrain','organic-placement'].map(n=>server.ssrLoadModule('/assets/drone/'+n+'.js')));
 const terrain=createOrganicTerrainProfile(ORGANIC_CITY),plan=planSurveyedLamps(ORGANIC_CITY,surveyPlacement({graph:ORGANIC_CITY,terrain}),{terrain,limit:180}),scene=new T.Scene(),camera=new T.PerspectiveCamera();
 assert.equal(plan.placements.length,180);const p=plan.placements[0],at=(d,y=p.y+LAMP_BOUNDS.headY)=>camera.position.set(p.x+d,y,p.z);
 lamps=createSurveyedStreetLamps(scene,plan,{lite:true});at(0);lamps.update(camera);await lamps.ready;assert(lamps.root.userData.lodReady,'real reduced GLB must decode and share source materials');
 const local=new T.Matrix4(),exact=[],far=[];
 const lens=lamps.root.children.find(o=>o.isInstancedMesh&&o.material.name==='street_lamp_01_glass'&&o.count>0);assert(lens&&lens.material.emissiveIntensity>.5,'decoded actual lens glows');lens.geometry.computeBoundingBox();lens.getMatrixAt(0,local);const glass=lens.geometry.boundingBox.clone().applyMatrix4(local),c=glass.getCenter(new T.Vector3()),head=plan.placements.reduce((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)<Math.hypot(b.x-c.x,b.z-c.z)?a:b);assert(Math.abs(c.y-(head.y+LAMP_BOUNDS.headY))<.025,'direct light aligns to actual glass');
 const {createCityLighting}=await server.ssrLoadModule('/assets/drone/city-lighting.js'),lighting=createCityLighting(scene,plan.placements.map(p=>({x:p.x,y:p.y+LAMP_BOUNDS.headY,z:p.z})),{lite:true});
 for(const [time,elapsed,expected] of [['day',0,0],['sunset',25,.55*2.85*.36],['night',50,.55*2.85]]){lighting.set(time,'clear');for(let i=0;i<16;i++)lighting.update({...p,y:p.y+.8},elapsed+i*.1);assert(Math.abs(lens.material.emissiveIntensity-expected)<1e-8,'street lens '+time);if(time==='night'){const light=lighting.lights[0];assert(light.intensity>0&&Math.abs(light.position.y-p.y-LAMP_BOUNDS.headY)<.025);}}lighting.dispose();
 const classify=()=>{
  exact.length=far.length=0;const materialExact=new Set(),materialFar=new Set(),tri={exact:0,far:0};scene.updateMatrixWorld(true);const nearIDs=new Set(),farIDs=new Set();
  for(const mesh of lamps.root.children.filter(o=>o.isInstancedMesh)){
   const isFar=mesh.name.includes('-lod-'),rows=isFar?far:exact,idset=isFar?farIDs:nearIDs,mats=isFar?materialFar:materialExact;
   mats.add(mesh.material);rows.push(mesh);assert(mesh.visible===mesh.count>0);mesh.geometry.computeBoundingBox();
   for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,local);const box=mesh.geometry.boundingBox.clone().applyMatrix4(local),c=box.getCenter(new T.Vector3()),lamp=plan.placements.reduce((a,b)=>Math.hypot(a.x-c.x,a.z-c.z)<=Math.hypot(b.x-c.x,b.z-c.z)?a:b);idset.add(lamp.id);
    assert(box.min.x>=lamp.bounds.minX-.025&&box.max.x<=lamp.bounds.maxX+.025&&box.min.z>=lamp.bounds.minZ-.025&&box.max.z<=lamp.bounds.maxZ+.025,'model exceeds actual surveyed footprint');
   }
   tri[isFar?'far':'exact']+=(mesh.geometry.index?.count||mesh.geometry.attributes.position.count)*mesh.count/3;
  }
  assert.equal(nearIDs.size+farIDs.size,plan.placements.length,'every pole drawn exactly once');for(const id of nearIDs)assert(!farIDs.has(id),'doubled lamp LOD');assert.equal(lamps.stats.exact,nearIDs.size);assert.equal(lamps.stats.far,farIDs.size);
  for(const mat of materialFar){assert(materialExact.has(mat));assert(mat.map&&mat.normalMap,'distant asset must use exact original source PBR materials')}
  return {nearIDs,farIDs,tri}
 };
 lamps.setTier('low');let a=classify();assert(a.nearIDs.has(p.id));const nearTri=a.tri.exact/a.nearIDs.size,farTri=a.tri.far/a.farIDs.size;assert.equal(nearTri,9945);assert.equal(farTri,1092);
 at(SURVEY_LAMP_EXACT_RADIUS.low+3);lamps.update(camera);assert(classify().nearIDs.has(p.id),'six metre hysteresis prevents flicker');
 at(SURVEY_LAMP_EXACT_RADIUS.low+7);lamps.update(camera);assert(classify().farIDs.has(p.id));at(SURVEY_LAMP_EXACT_RADIUS.low+3);lamps.update(camera);assert(classify().farIDs.has(p.id),'reentry threshold must remain lower');
 lamps.setTier('high');assert(classify().nearIDs.has(p.id),'quality change immediately chooses right actual geometry');assert(exact.every(m=>m.castShadow)&&far.every(m=>m.castShadow));
 at(0,p.y+130);lamps.update(camera);a=classify();assert.equal(a.nearIDs.size,0);assert.equal(a.farIDs.size,180);assert.equal(a.tri.far,180*1092);
 at(0);lamps.update(camera);assert(classify().nearIDs.has(p.id),'return from aerial immediately restores exact source');
 const n=lamps.stats.partitionUpdates;lamps.update(camera);assert.equal(lamps.stats.partitionUpdates,n,'stationary camera must not upload instance matrices again');
 lamps.setTier('low');assert(exact.every(m=>!m.castShadow)&&far.every(m=>!m.castShadow));
 console.log(JSON.stringify({lamps:180,nearTriangleCount:nearTri,farTriangleCount:farTri,aerialTrianglesBefore:180*nearTri,aerialTrianglesAfter:180*farTri,farReductionPercent:+(100*(1-farTri/nearTri)).toFixed(2),lodAssetBytes:(await fs.stat('assets/drone/avenue/street-lamp-lod.glb')).size,allPlacementsCovered:true,sourcePBRShared:true,qualityHysteresisTeleportReturn:'PASS'}));
}finally{lamps?.dispose();await server.close()}
