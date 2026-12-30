// Actual Cedar road profile, rendered terrain triangles, original GLB meshes,
// collision envelopes and staged renderer, not a synthetic layout.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction,CEDAR_CIVIC_RESERVES} from '../assets/drone/cedar-junction.js';
import {decodeGLB} from '../assets/drone/asset-transport.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(base,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground});
const network=createCapitalNetwork(scene,{highway}),cedar=createCedarJunction(scene,{base:network});
assert(cedar,'Cedar actual connected road geometry');
const stream=createContinentalTerrain(scene,{profile:cedar.profile,tier:'low'});let layer=null,frontageLayer=null;
try{
 const {CEDAR_REAL_PLOTS,CEDAR_REAL_TRIANGLES}=await server.ssrLoadModule('/assets/drone/cedar-real-style.js');
 const {prepareCedarArchitecturePlots,createCedarFrontages}=await server.ssrLoadModule('/assets/drone/cedar-architecture.js');
 const {planCapitalArchitecture,createCapitalArchitecture,CAPITAL_ARCH_TRIANGLES,CAPITAL_ARCH_BUDGETS}=await server.ssrLoadModule('/assets/drone/capital-architecture.js');
 const enrich=prepareCedarArchitecturePlots(cedar.plots),combinedPlots=[...network.plots,...enrich],old=planCapitalArchitecture(network.plots,network.profile),logical=planCapitalArchitecture(combinedPlots,cedar.profile);
 const originalCedar=planCapitalArchitecture([...network.plots,...prepareCedarArchitecturePlots(cedar.plots.filter(p=>!p.rear))],cedar.profile);for(const p of originalCedar.placements){assert.deepEqual(logical.placements.find(v=>v.id===p.id),p,"preserve original Cedar and Capital architecture");}
 const idx=logical.placements.flatMap((p,i)=>p.architectureDistrict==='cedar-junction'?[i]:[]),newBuildings=idx.map(i=>logical.placements[i]),roles=newBuildings.reduce((a,p)=>(a[p.kind]=(a[p.kind]||0)+1,a),{});
 assert(idx.length===91&&idx.length===enrich.length,JSON.stringify(logical.skipped));assert(new Set(newBuildings.map(p=>p.model)).size>=12);assert(roles.retail>=7&&roles.residential>=10&&roles.office>=4);assert.equal(newBuildings.filter(p=>p.model==='EastBankCrown').length,1);
 const outside=(a,b,m=0)=>a.minX>=b.maxX+m||a.maxX<=b.minX-m||a.minZ>=b.maxZ+m||a.maxZ<=b.minZ-m;
 // Original model selection and source placement dimensions are unchanged
 // even if the road planner must locally regrade its approach foundations.
 for(const p of old.placements){const q=logical.placements.find(s=>s.id===p.id);assert(q,'old building preserved '+p.id);for(const k of ['x','z','yaw','scale','kind','model'])assert.equal(q[k],p[k],p.id+' '+k);}
 const oldGradeChanges=old.placements.flatMap(p=>{const q=logical.placements.find(v=>v.id===p.id);return Math.abs(q.y-p.y)>.001?[{id:p.id,delta:q.y-p.y}]:[];});assert.deepEqual(oldGradeChanges,[],'preserve old foundation levels');assert.equal(logical.placements.length-idx.length,old.placements.length,'do not add unintended previous plots');
 const infillBytes=await fs.readFile('assets/drone/infill/infill.glb'),towerBytes=await fs.readFile('assets/drone/infill/east-bank-towers.glb.bin'),towerBuffer=await new Response(new Blob([towerBytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const actualGltf=await new GLTFLoader().parseAsync(infillBytes.buffer.slice(infillBytes.byteOffset,infillBytes.byteOffset+infillBytes.byteLength),'');
 const actualTower=await new GLTFLoader().parseAsync(towerBuffer,'');const cedarBuffer=await decodeGLB(await fs.readFile('assets/drone/cedar-real/cedar-real.glb.bin')),actualCedar=await new GLTFLoader().parseAsync(cedarBuffer,'');actualGltf.scene.updateMatrixWorld(true);actualTower.scene.updateMatrixWorld(true);actualCedar.scene.updateMatrixWorld(true);
 // Baseline original layout must be bitwise identical physically.
 const baseline=planCapitalArchitecture(combinedPlots.map(p=>({...p,appearance:undefined})),cedar.profile),pilot=logical.placements.filter(p=>p.appearance==='cedar-real');
 assert.equal(pilot.length,3);for(const p of pilot){assert.equal(CEDAR_REAL_PLOTS[p.id],p.model);const {appearance,...plain}=p;assert.deepEqual(plain,baseline.placements.find(q=>q.id===p.id))}
 assert.deepEqual(logical.colliders,baseline.colliders);assert.deepEqual(logical.foundations,baseline.foundations);

 const axis=new T.Vector3(0,1,0),mat=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(),ray=new T.Raycaster();let meshes=0,terrainProbes=0,frontages=0,maxFoundation=0,minRoadClear=Infinity;
 const frontageLengths=[];
 for(const i of idx){
  const p=logical.placements[i],b=logical.colliders[i],f=logical.foundations[i],lot=enrich.find(q=>q.id===p.id);
  assert.ok(b.minX>=lot.bounds.minX+.50&&b.maxX<=lot.bounds.maxX-.50&&b.minZ>=lot.bounds.minZ+.50&&b.maxZ<=lot.bounds.maxZ-.50,p.id+' fits approved parcel');
  for(const reserve of CEDAR_CIVIC_RESERVES)assert(outside(b,reserve,.15),p.id+' civic reserve '+reserve.id);
  for(const j of idx)if(i!==j)assert(outside(b,logical.colliders[j],.50),p.id+' overlap '+logical.colliders[j].id);
  mat.compose(v.set(p.x,p.y,p.z),q.setFromAxisAngle(axis,p.yaw),s.setScalar(p.scale));
  const src=(p.appearance==='cedar-real'?actualCedar:p.kit?actualTower:actualGltf).scene,obj=src.getObjectByName(p.model),inv=src.matrixWorld.clone().invert();assert(obj,p.model);
  let tri=0;obj.traverse(o=>{if(!o.isMesh)return;o.geometry.computeBoundingBox();const box=o.geometry.boundingBox.clone().applyMatrix4(mat.clone().multiply(inv).multiply(o.matrixWorld));assert(box.min.x>=b.minX-.035&&box.max.x<=b.maxX+.035&&box.min.y>=b.minY-.035&&box.max.y<=b.maxY+.035&&box.min.z>=b.minZ-.035&&box.max.z<=b.maxZ+.035,p.id+' actual mesh outside measured collider');meshes++;tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;});assert.equal(tri,(p.appearance==='cedar-real'?CEDAR_REAL_TRIANGLES:CAPITAL_ARCH_TRIANGLES)[p.model]);
  stream.prepare({x:f.x,y:p.y,z:f.z});stream.update({x:f.x,y:p.y,z:f.z});scene.updateMatrixWorld(true);
  const ground=[];stream.root.traverse(o=>{if(o.isMesh&&o.name==='Continental terrain (sampled physical floor)')ground.push(o)});
  for(let x=b.minX;x<=b.maxX+.001;x=Math.min(x+2,b.maxX)){
   for(let z=b.minZ;z<=b.maxZ+.001;z=Math.min(z+2,b.maxZ)){
    assert(!cedar.profile.waterAt(x,z,.10)&&!cedar.profile.continentalRoadNear(x,z,.10),p.id+' road or wet foundation');
    ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(ground,false)[0];assert(hit,p.id+' missing real rendered ground');
    assert(hit.point.y>=f.minY-.04&&hit.point.y<=f.maxY+.04,p.id+' floating or buried foundation '+hit.point.y+' '+JSON.stringify(f));
    maxFoundation=Math.max(maxFoundation,f.maxY-hit.point.y);terrainProbes++;if(z===b.maxZ)break;
   }if(x===b.maxX)break;
  }
  const fx=Math.round(Math.sin(p.yaw)),fz=Math.round(Math.cos(p.yaw)),frontX=(b.minX+b.maxX)/2+fx*((b.maxX-b.minX)/2+.03),frontZ=(b.minZ+b.maxZ)/2+fz*((b.maxZ-b.minZ)/2+.03);
  let reached=null;for(let d=.1;d<=14;d+=.10){
   const x=frontX+fx*d,z=frontZ+fz*d,patch=cedar.localSample(x,z);
   if(patch?.kind==='road')break;if(patch?.kind==='sidewalk'){reached={x,z,y:patch.y,d};break;}
   assert(!cedar.profile.waterAt(x,z,.10),p.id+' wet frontage');assert(!logical.colliders.some((c,j)=>j!==i&&x>=c.minX&&x<=c.maxX&&z>=c.minZ&&z<=c.maxZ),p.id+' other building blocks approach');
  }
  assert(reached&&reached.d>1,p.id+' not facing actual paved sidewalk');frontages++;frontageLengths.push(+reached.d.toFixed(2));minRoadClear=Math.min(minRoadClear,reached.d);
 }
 assert.equal(frontages,idx.length);
 frontageLayer=createCedarFrontages(scene,{cedar,architecture:logical,tier:'low'});assert(frontageLayer);
 assert.equal(frontageLayer.plan.ramps.length,idx.length,JSON.stringify(frontageLayer.plan.skipped));
 frontageLayer.prepare({x:780,z:-1160,y:15});scene.updateMatrixWorld(true);
 const walkMesh=frontageLayer.root.children.find(o=>o.userData.trafficSidewalkSurface);assert(walkMesh);
 let rampRays=0,walkGradeMax=0;
 for(const ramp of frontageLayer.plan.ramps){
  assert.equal(cedar.localSample(ramp.begin.x,ramp.begin.z)?.kind,'sidewalk');
  for(let row=0;row<ramp.rows.length;row++)for(const point of ramp.rows[row]){
   const sample=frontageLayer.sample(point.x,point.z);assert(sample&&Math.abs(sample.y-point.y)<.012,ramp.id+' exact walk surface');
   assert(!cedar.profile.waterAt(point.x,point.z,.10)&&cedar.localSample(point.x,point.z)?.kind!=='road');
   assert(CEDAR_CIVIC_RESERVES.every(r=>point.x<=r.minX||point.x>=r.maxX||point.z<=r.minZ||point.z>=r.maxZ),ramp.id+' path enters civic reserve');
   
  }
  // Triangle-centre rays avoid floating-point ambiguity at the exact
  // boundary of two separately uploaded Float32 triangles.
  for(const tri of ramp.tris){const point={x:tri.reduce((n,p)=>n+p.x,0)/3,y:tri.reduce((n,p)=>n+p.y,0)/3,z:tri.reduce((n,p)=>n+p.z,0)/3};ray.set(new T.Vector3(point.x,point.y+3,point.z),new T.Vector3(0,-1,0));const hit=ray.intersectObject(walkMesh,false)[0];assert(hit&&Math.abs(hit.point.y-point.y)<.025,ramp.id+' actual ramp surface ray');rampRays++;}
  for(let i=1;i<ramp.rows.length;i++)for(let j=0;j<ramp.rows[i].length;j++){const a=ramp.rows[i-1][j],b=ramp.rows[i][j];walkGradeMax=Math.max(walkGradeMax,Math.abs(b.y-a.y)/Math.hypot(b.x-a.x,b.z-a.z))}
 }
 assert(walkGradeMax<.40,'pedestrian approach ramp slope');
 let requests=0,towerRequests=0,photoRequests=0;
 layer=createCapitalArchitecture(scene,{plots:combinedPlots,profile:cedar.profile,plan:logical,tier:'low',
 load:async()=>{requests++;return new GLTFLoader().parseAsync(infillBytes.buffer.slice(infillBytes.byteOffset,infillBytes.byteOffset+infillBytes.byteLength),'')},
 loadTower:async()=>{towerRequests++;return new GLTFLoader().parseAsync(towerBuffer,'')},loadCedarReal:async()=>{photoRequests++;return new GLTFLoader().parseAsync(cedarBuffer,'')}});
 const camera=new T.PerspectiveCamera(65,16/9,.1,1600),p={x:780,z:-1160,y:cedar.profile.heightAt(780,-1160)+1.7,walking:true};
 layer.prepare({x:0,y:10,z:0},camera);assert.equal(layer.stats.loaded,false);assert.equal(photoRequests,0);
 camera.position.set(p.x,p.y+3,p.z+12);camera.lookAt(p.x-60,p.y+5,p.z-10);camera.updateMatrixWorld(true);layer.prepare(p,camera,{heightAboveGround:2});
 assert(layer.stats.loaded&&layer.stats.proxy>0,'synchronous atlas proxy visible before kit decode');assert.equal(await layer.ready,true);
 const budgets=[];for(const tier of ['low','medium','high']){
  layer.setTier(tier);layer.update(p,camera,{heightAboveGround:2});const st=layer.stats;
  assert(st.detail<=CAPITAL_ARCH_BUDGETS[tier].detail&&st.detailTriangles<=CAPITAL_ARCH_BUDGETS[tier].triangles);assert.equal(st.active,st.detail+st.proxy);assert(st.detail>0&&st.proxy>0);budgets.push({tier,active:st.active,detail:st.detail,proxy:st.proxy,detailTriangles:st.detailTriangles,proxyTriangles:st.proxyTriangles,draws:st.draws});
 }
 assert(requests===1&&towerRequests===1&&photoRequests===1,'shared original, tower and pilot source loaded once each');
 for(const i of idx){const b=logical.colliders[i],p={x:(b.minX+b.maxX)/2,z:(b.minZ+b.maxZ)/2,y:b.minY+1,walking:true};
  camera.position.set(p.x+20,p.y+4,p.z+3);camera.lookAt(p.x,p.y+2,p.z);camera.updateMatrixWorld(true);layer.prepare(p,camera,{heightAboveGround:2});
  assert(layer.nearObstacles(p.x,p.z,2).includes(b),'physical collider available before local step '+b.id);
  const visible=new Set();layer.root.traverse(o=>{if(o.isInstancedMesh&&o.visible)for(const k of o.userData.placementIndices||[])visible.add(k)});
  assert(visible.has(i),'no invisible building collider '+b.id);
 }
 assert(!layer.parkPlan.sites.some(p=>p.x>=610&&p.x<=930&&p.z>=-1287&&p.z<=-900),'legacy park must not occupy Cedar civic reserve');
 layer.prepare({x:-5000,y:20,z:-5000},camera);assert(!layer.stats.loaded&&!layer.nearObstacles(p.x,p.z,6).length);
 console.log(JSON.stringify({plots:idx.length,roles,models:new Set(newBuildings.map(p=>p.model)).size,heights:[Math.min(...newBuildings.map(p=>p.h)),Math.max(...newBuildings.map(p=>p.h))],meshes,terrainProbes,maxFoundation,frontages,frontageLengths,minRoadClear,frontageRamps:frontageLayer.plan.ramps.length,rampRays,walkGradeMax,budgets,sharedLoads:[requests,towerRequests,photoRequests],realPilot:pilot.map(p=>p.id),oldGradeChanges,oldCount:old.placements.length,oldAfter:logical.placements.length-idx.length,physicalDeviceFPS:'not tested'}));
}finally{frontageLayer?.dispose();layer?.dispose();stream.dispose();cedar.dispose();network.dispose();highway.dispose();original.dispose();await server.close();}
