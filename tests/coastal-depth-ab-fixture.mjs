// Test-only actual terrain geometry diagnostic; no production edits.
import * as T from 'three';
import fs from 'node:fs';import {resolve} from 'node:path';import assert from 'node:assert/strict';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate as geography} from '../assets/drone/southeast-geography-candidate.js';
import {createDistantVista} from '../assets/drone/environment-vista.js';
import {retainedTravelFloor} from '../assets/drone/travel-ground.js';
import {cameraPose,freshFlight} from '../assets/drone/flight.js';import {cameraFov} from '../assets/drone/camera-profiles.js';import {moodFor} from '../assets/drone/visual-quality.js';
const path=resolve(process.argv[2]||'/tmp/air-coast-depth-diagnostic');fs.mkdirSync(path,{recursive:true});
const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),city=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true,reservoirVisuals:false});
const profile=createContinentalProfile(base,{capitalGround:city.ground,capitalGrid:city.stats.grid,geography});
const sea=city.root.getObjectByName('Western sea'),distant=createDistantVista(scene,base,{lite:true});assert(sea?.isMesh);
const colors={'legacy-sea':[.19,.46,.73],'retained-floor':[.18,.68,.19],'continental-floor':[.65,.45,.14],'regional-water':[.64,.77,.88],'horizon-floor':[.55,.22,.65],'horizon-water':[.23,.7,.71],'vista':[.86,.25,.19]};
const names={'Continental terrain (sampled physical floor)':'continental-floor','Continental water surface':'regional-water','Continental aerial horizon (render only)':'horizon-floor','Continental aerial water horizon (render only)':'horizon-water'};
function writeGroup(name,meshes,id){
 const parts=[];for(const o of meshes){const a=o.geometry.attributes.position,ix=o.geometry.index?.array,n=ix?.length??a.count,b=new Float32Array(n*3),v=new T.Vector3();for(let i=0;i<n;i++){v.fromBufferAttribute(a,ix?ix[i]:i).applyMatrix4(o.matrixWorld);b.set(v.toArray(),i*3)}parts.push(Buffer.from(b.buffer))}
 const data=Buffer.concat(parts),file=id+'-'+name+'.f32';fs.writeFileSync(resolve(path,file),data);return{owner:name,file,vertices:data.length/12,triangles:data.length/36,color:colors[name]};
}
function triangleSurvey(meshes){
 let overlap=0,tiny=0,area=0,minDelta=Infinity,maxDelta=-Infinity;
 for(const mesh of meshes){const a=mesh.geometry.attributes.position,m=mesh.matrixWorld,ix=mesh.geometry.index?.array,v=[new T.Vector3(),new T.Vector3(),new T.Vector3()];
 for(let i=0;i<(ix?.length??a.count);i+=3){for(let j=0;j<3;j++)v[j].fromBufferAttribute(a,ix?ix[i+j]:i+j).applyMatrix4(m);
 const [p,q,r]=v,x=(p.x+q.x+r.x)/3,z=(p.z+q.z+r.z)/3,y=(p.y+q.y+r.y)/3;if(Math.max(Math.abs(x),Math.abs(z))>=2600)continue;overlap++;const delta=y+.35;minDelta=Math.min(minDelta,delta);maxDelta=Math.max(maxDelta,delta);if(Math.abs(delta)<=.1){tiny++;area+=Math.abs((q.x-p.x)*(r.z-p.z)-(r.x-p.x)*(q.z-p.z))/2;}}}
 return{insideLegacyTriangleBarycentres:overlap,within10cm:tiny,approxOverlapArea10cm:area,minDelta:Number.isFinite(minDelta)?minDelta:null,maxDelta:Number.isFinite(maxDelta)?maxDelta:null};
}
const width=393,height=722;
function proj(pose,near){
 const cam=new T.PerspectiveCamera(cameraFov('drone',0,{portrait:true,speed:0}),width/height,near,3800);cam.position.fromArray(pose.position);cam.lookAt(...pose.target);cam.updateMatrixWorld(true);cam.updateProjectionMatrix();return{near,far:cam.far,fov:cam.fov,eye:cam.position.toArray(),target:pose.target,mvp:new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse).toArray()};
}
function aces(c){const A=[[.59719,.35458,.04823],[.076,.90834,.01566],[.0284,.13383,.83777]],B=[[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]],map=(m,v)=>m.map(r=>r.reduce((s,k,i)=>s+k*v[i],0));return map(B,map(A,c.map(v=>v*1.08/.6)).map(v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081))).map(v=>Math.min(1,Math.max(0,v)))}
const srgb=c=>new T.Color().setRGB(...c).getRGB(new T.Color(),T.SRGBColorSpace).toArray(),mood=moodFor('sunset','clear','low'),linear=new T.Color(mood.fogColor).toArray(),legacy=srgb(aces(linear)),regional=srgb(linear);
const views=[{id:'inside-bay-low',x:-1000,z:1200,y:9,yaw:Math.PI},{id:'legacy-edge-low',x:-2000,z:1500,y:9,yaw:Math.PI},{id:'outside-bay-low',x:-3000,z:4000,y:9,yaw:Math.PI},{id:'legacy-edge-high',x:-2000,z:1500,y:120,yaw:Math.PI},{id:'retained-vista-high',x:80,z:-780,y:120,yaw:0}],records=[];
for(const v of views){
 const s=createContinentalTerrain(scene,{profile,tier:'low',photoFoliage:false}),p={...freshFlight(),...v,rideMode:'drone'};
 for(let i=0;i<75;i++){s.prepare(p,{frameToken:i+1});s.update(p,{frameToken:i+1})}
 scene.updateMatrixWorld(true);
 const found=Object.fromEntries(Object.keys(colors).map(k=>[k,[]]));found['legacy-sea'].push(sea);found['retained-floor'].push(city.ground);found.vista.push(distant.mesh);s.root.traverse(o=>{if(o.isMesh&&names[o.name])found[names[o.name]].push(o)});
 const draw=Object.entries(found).filter(([,a])=>a.length).map(([k,a])=>writeGroup(k,a,v.id));
 const survey=triangleSurvey([...found['regional-water'],...found['horizon-water']]),rec={id:v.id,state:p,water:profile.waterAt(v.x,v.z),terrain:profile.heightAt(v.x,v.z),actualFloor:retainedTravelFloor(v.x,v.z,{city,continent:s,terrain:profile}),draws:draw,survey,horizon:s.stats.horizon,projections:[.075,.5,1].map(n=>proj(cameraPose(p,0),n))};
 records.push(rec);console.log(v.id,JSON.stringify({water:rec.water,floor:rec.actualFloor,draws:draw.map(a=>[a.owner,a.triangles]),survey,horizon:rec.horizon}));s.dispose();
}
const aglSamples=[[-65,335],[-70,335],[335,-375],[80,-780]].map(([x,z])=>{const actualFloor=retainedTravelFloor(x,z,{city,terrain:profile}),oldFloor=base.heightAt(x,z),water=profile.waterAt(x,z),poseY=actualFloor+3,oldClearance=poseY-oldFloor,actualClearance=poseY-actualFloor,visible=c=>!water&&c>.18&&c<18;return{x,z,poseY,actualFloor,oldFloor,oldClearance,actualClearance,oldShadowY:oldFloor+.085,correctedShadowY:actualFloor+.085,oldShadowVisible:visible(oldClearance),correctedShadowVisible:visible(actualClearance)}});
const proof={width,height,views:records,aglSamples,fog:{mood:mood.fogColor,legacyToneMappedSRGB:legacy,standardFogSRGB:regional,absoluteDifferenceRGB:legacy.map((c,i)=>Math.abs(c-regional[i])*255)}};
fs.writeFileSync(resolve(path,'fixture.json'),JSON.stringify(proof,null,2));console.log('Far haze:',JSON.stringify(proof.fog),'AGL:',JSON.stringify(aglSamples));distant.dispose();city.dispose();
