import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
import {advanceWalk,WALK_SPEED} from '../assets/drone/pedestrian.js';
import {CONTINENT_DESTINATIONS,CONTINENT_RIVERS,CONTINENT_LAKES} from '../assets/drone/continent-zoning.js';
import {CONTINENT_BOUNDS,CAPITAL_TERRAIN_EDGE,createContinentalProfile,createContinentalTerrain,inCapitalTerrain} from '../assets/drone/planning/continental-terrain.js';
const base=createOrganicTerrainProfile(ORGANIC_CITY);
const p=createContinentalProfile(base);
const close=(a,b,e=1e-6)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);
const settle=(layer,point)=>{for(let i=0;i<150;i++){layer.update(point);if(!layer.stats.pending)break;}};
const floorRay=(layer,scene,x,z,originX=0,originZ=0)=>{
 scene.updateMatrixWorld(true);const ray=new T.Raycaster(new T.Vector3(x-originX,3000,z-originZ),new T.Vector3(0,-1,0));
 return ray.intersectObjects(layer.root.children,true).find(h=>h.object.name==='Continental terrain (sampled physical floor)')?.point.y;
};

test('extent matches atlas and preserves actual capital terrain',()=>{
 close(CONTINENT_BOUNDS.maxX-CONTINENT_BOUNDS.minX,2720000);close(CONTINENT_BOUNDS.maxZ-CONTINENT_BOUNDS.minZ,2800000);
 for(const x of [-840,-248,-140,-4,137,200,840])for(const z of [-840,-445,-80,0,91,840]){
  assert.equal(p.heightAt(x,z),base.heightAt(x,z));assert.deepEqual(p.waterAt(x,z),base.waterAt(x,z));assert.deepEqual(p.roadAt(x,z,{}),base.roadAt(x,z,{}));
  assert.equal(p.groundMaterialAt(x,z),base.groundMaterialAt(x,z));
 }
 assert.equal(p.cfg,base.cfg);assert.equal(p._roadIndex,base._roadIndex);
});

test('capital-to-country perimeter is continuous, without altitude jumps',()=>{
 let maxError=0;for(const t of [-840,-600,-280,0,280,600,840])for(const [x,z,dx,dz] of [[840,t,1,0],[-840,t,-1,0],[t,840,0,1],[t,-840,0,-1]]){
  const at=base.heightAt(x,z),next=p.heightAt(x+dx*.01,z+dz*.01);maxError=Math.max(maxError,Math.abs(at-next));
 }
 assert.ok(maxError<.19,`max ${maxError}m / 1cm crossing`);
});

test('real atlas sites have finite deterministic terrain and dry anchors',()=>{
 const second=createContinentalProfile(base);
 for(const s of CONTINENT_DESTINATIONS){assert.ok(Number.isFinite(p.heightAt(s.x,s.z)),s.id);assert.equal(p.heightAt(s.x,s.z),second.heightAt(s.x,s.z));assert.equal(p.waterAt(s.x,s.z),null,s.id);}
 const [x,z]=CONTINENT_RIVERS[0].points[5];const water=p.waterAt(x,z);assert.equal(water?.kind,'river');assert.ok(p.heightAt(x,z)<water.level);assert.equal(p.surfaceAt(x,z),null);
 const lake=CONTINENT_LAKES[0];assert.equal(p.waterAt(lake.x,lake.z)?.kind,'lake');assert.ok(p.heightAt(lake.x,lake.z)<p.waterAt(lake.x,lake.z).level);
 const sea=p.waterAt(CONTINENT_BOUNDS.minX+1000,CONTINENT_BOUNDS.maxZ-1000);assert.equal(sea?.kind,'sea');
 assert.equal(p.surfaceAt(CONTINENT_BOUNDS.maxX+1,0),null);assert.ok(p.placeFlight({x:lake.x,z:lake.z,y:0,height:0}).y>=p.waterAt(lake.x,lake.z).level+2.6);
});

test('central city allocates no chunks; roaming loads a bounded neighborhood and releases on return',()=>{
 const scene=new T.Scene(),layer=createContinentalTerrain(scene,{profile:p});
 layer.update({x:0,z:0});assert.equal(layer.stats.loaded,0);assert.equal(layer.stats.pending,0);
 layer.update({x:904,z:21});assert.ok(layer.stats.keys.includes('3:0'), 'physical current tile synchronously ready');assert.ok(layer.stats.loaded<=2);
 settle(layer,{x:904,z:21});assert.equal(layer.stats.pending,0);assert.ok(layer.stats.loaded<=49);assert.ok(layer.stats.triangles<150000);
 for(const k of layer.stats.keys){const [i,j]=k.split(':').map(Number);assert.ok(i<-3||i>=3||j<-3||j>=3,'never overlap city mesh');}
 const before=layer.stats.built;layer.update({x:180000,z:-275000});assert.ok(layer.stats.loaded<=2);assert.ok(layer.stats.disposed>0);assert.ok(layer.stats.built>before);
 settle(layer,{x:180000,z:-275000});assert.ok(layer.stats.loaded<=49);assert.ok(layer.stats.triangles<200000);assert.ok(layer.stats.trees>0);
 layer.update({x:0,z:0});assert.equal(layer.stats.loaded,0);assert.equal(layer.stats.pending,0);
 layer.dispose();assert.equal(scene.children.length,0);assert.equal(p.continentalCacheSize,0);
});

test('rendered near-floor triangles equal physical height including origin rebasing',()=>{
 const scene=new T.Scene(),layer=createContinentalTerrain(scene,{profile:p});let worst=0;for(const [x,z] of [[904,20],[180012,-275043]]){
  settle(layer,{x,z});const ox=Math.floor(x/1000)*1000,oz=Math.floor(z/1000)*1000;layer.setOrigin(ox,oz);
  for(let i=0;i<45;i++){const xx=x+(i%9-4)*3.17+.034,zz=z+(Math.floor(i/9)-2)*4.81+.076,r= floorRay(layer,scene,xx,zz,ox,oz);assert.ok(Number.isFinite(r),`no floor at ${xx}, ${zz}`);worst=Math.max(worst,Math.abs(r-p.heightAt(xx,zz)));}
 }
 assert.ok(worst<.002,`render/physics max ${worst}m`);layer.dispose();
});

test('old ocean plane is not redrawn by new sea surface; inland water has actual geometry',()=>{
 const scene=new T.Scene(),layer=createContinentalTerrain(scene,{profile:p});settle(layer,{x:-1000,z:0});let wet=0;
 for(const child of layer.root.children)for(const m of child.children)if(m.name==='Continental water surface'){
  const arr=m.geometry.attributes.position;for(let i=0;i<arr.count;i++){const x=arr.getX(i)+child.position.x,z=arr.getZ(i)+child.position.z,y=arr.getY(i);if(Math.abs(y+.346)<.009)assert.ok(Math.abs(x)>=2599.999||Math.abs(z)>=2599.999,'coplanar old ocean overlap');wet++;}
 }
 const lake=CONTINENT_LAKES[0];settle(layer,{x:lake.x,z:lake.z});assert.ok(layer.root.children.some(t=>t.children.some(m=>m.name==='Continental water surface')));layer.dispose();
});


test('actual retained city mesh joins new physical landscape at arbitrary coast and ridge points',()=>{
 const scene=new T.Scene(),retained=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
 const full=createContinentalProfile(base,{capitalGround:retained.ground,capitalGrid:retained.stats.grid});let max=0;
 for(let t=-839.74;t<840;t+=2.417)for(const [x,z,dx,dz] of [[840,t,1,0],[-840,t,-1,0],[t,840,0,1],[t,-840,0,-1]]){
  max=Math.max(max,Math.abs(full.heightAt(x+dx*.001,z+dz*.001)-full.heightAt(x,z)));
 }
 assert.ok(max<.005,`actual perimeter seam ${max}m`);
 const layer=createContinentalTerrain(scene,{profile:full});settle(layer,{x:-230,z:-842});assert.ok(layer.hasTileAt(-230,-842));assert.equal(layer.hasTileAt(0,0),false);
 let error=0;for(let i=0;i<100;i++){const x=-320+i*1.8,z=-841.1,r=floorRay(layer,scene,x,z);assert.ok(Number.isFinite(r));error=Math.max(error,Math.abs(r-full.heightAt(x,z)));}
 assert.ok(error<.002,`coastal render/physics seam ${error}m`);layer.dispose();retained.dispose();
});

test('woodland reserve uses dense botanical LOD and textured terrain, never toy cone trees',()=>{
 const scene=new T.Scene(),layer=createContinentalTerrain(scene,{profile:p}),d=CONTINENT_DESTINATIONS.find(s=>s.id==='woodland-reserve');
 const pos={x:d.x,z:d.z,y:p.heightAt(d.x,d.z)+3.5};settle(layer,pos);const s=layer.stats;
 assert.ok(s.trees>1800,`tree site count ${s.trees}`);assert.ok(s.visibleForest.active>320,'dense visible tree selection');
 assert.ok(s.visibleForest.near>0&&s.visibleForest.mid>0&&s.visibleForest.far>0&&s.visibleForest.under>0,'all near/mid/far and understory tiers');
 assert.ok(s.visibleForest.draws<=17&&s.visibleForest.triangles<65000,'bounded instanced rendering');assert.ok(layer.nearObstacles(d.x,d.z,45).length>5,'physical trunks near player');
 let botanical=0,ground=0;layer.root.traverse(o=>{if(o.isMesh&&o.name.startsWith('Continental forest ')){assert.ok(o.isInstancedMesh);assert.notEqual(o.geometry.type,'ConeGeometry');if(o.visible&&o.material.map)botanical++;}if(o.isMesh&&o.name==='Continental terrain (sampled physical floor)'){assert.ok(o.geometry.attributes.uv&&o.material.map);ground++;}});
 assert.ok(botanical>=5&&ground===s.loaded);layer.dispose();assert.equal(scene.children.length,0);
});

test('regional procedural PBR textures have correct UVs, color spaces, channels, tiers and release',()=>{
 const scene=new T.Scene(),layer=createContinentalTerrain(scene,{profile:p}),d=CONTINENT_DESTINATIONS.find(s=>s.id==='woodland-reserve');
 assert.equal(layer.stats.terrainPBR,null,'no regional texture allocated at capital startup');
 layer.update({x:d.x,z:d.z,y:p.heightAt(d.x,d.z)+4});
 let mesh;layer.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')mesh=o;});assert.ok(mesh);
 const m=mesh.material,uv=mesh.geometry.attributes.uv;assert.ok(m.isMeshStandardMaterial&&uv&&uv.count===mesh.geometry.attributes.position.count);
 assert.equal(m.map.colorSpace,T.SRGBColorSpace);assert.equal(m.normalMap,null);assert.equal(m.roughnessMap,null);assert.equal(m.aoMap,null);
 assert.equal(layer.stats.terrainPBR.activeGPUTextures,1);assert.equal(layer.stats.terrainPBR.tileMetres,8);
 layer.setTier('medium');const normal=m.normalMap,arm=m.roughnessMap,albedo=m.map;assert.ok(normal&&arm&&m.aoMap===arm);
 assert.equal(normal.colorSpace,T.NoColorSpace);assert.equal(arm.colorSpace,T.NoColorSpace);assert.equal(arm.channel,0);assert.equal(normal.channel,0);
 const varied=(data,channel)=>{let min=255,max=0;for(let i=channel;i<data.length;i+=4){min=Math.min(min,data[i]);max=Math.max(max,data[i]);}return max-min;};
 assert.ok(varied(normal.image.data,0)>10&&varied(normal.image.data,1)>10,'non-flat procedural tangent normals');
 assert.ok(varied(arm.image.data,0)>5&&varied(arm.image.data,1)>5,'nonconstant AO and roughness');
 assert.equal(varied(arm.image.data,2),0);assert.equal(arm.image.data[2],0,'dielectric nonmetal ground');assert.equal(m.metalness,0);
 assert.equal(layer.stats.terrainPBR.activeGPUTextures,3);assert.ok(layer.stats.terrainPBR.normalLinear&&layer.stats.terrainPBR.roughnessLinear&&layer.stats.terrainPBR.aoLinear&&layer.stats.terrainPBR.packedAOAndRoughness);
 // Regional StandardMaterial deliberately inherits the active scene IBL,
 // not an invented local sky. Actual HDRI asset loading is integration QA.
 const env=new T.Texture();scene.environment=env;assert.equal(m.envMap,null);assert.equal(layer.stats.terrainPBR.sceneEnvironment,true);
 layer.setTier('high');assert.equal(m.normalMap,normal);assert.equal(m.aoMap,arm);
 let normalReleased=0,armReleased=0,albedoReleased=0;normal.addEventListener('dispose',()=>normalReleased++);arm.addEventListener('dispose',()=>armReleased++);albedo.addEventListener('dispose',()=>albedoReleased++);
 layer.setTier('low');assert.equal(m.normalMap,null);assert.equal(m.roughnessMap,null);assert.equal(m.aoMap,null);assert.equal(normalReleased,1);assert.equal(armReleased,1);assert.equal(layer.stats.terrainPBR.activeGPUTextures,1);
 layer.setTier('high');assert.equal(m.normalMap,normal);layer.dispose();assert.equal(layer.stats.terrainPBR,null);assert.ok(normalReleased>=2&&armReleased>=2&&albedoReleased===1);assert.equal(scene.children.length,0);env.dispose();
});

test('continental ground and botanical soft-shadow flags are tier-bounded',()=>{
 const scene=new T.Scene(),layer=createContinentalTerrain(scene,{profile:p}),d=CONTINENT_DESTINATIONS.find(s=>s.id==='woodland-reserve'),pos={x:d.x,z:d.z,y:p.heightAt(d.x,d.z)+3.5};
 assert.equal(layer.foliageMaterial,null);settle(layer,pos);assert.ok(layer.foliageMaterial?.isMeshStandardMaterial);assert.ok(layer.foliageMaterial.alphaTest>0);
 function audit(tier){let ground=0,casters=0,triangles=0,draws=0;layer.root.traverse(m=>{
  if(!m.isMesh)return;if(m.name==='Continental terrain (sampled physical floor)'){assert.equal(m.castShadow,false);if(m.receiveShadow){ground++;assert.notEqual(tier,'low');assert.ok(m.parent.name.endsWith('L1'));}}
  if(m.name.startsWith('Continental forest ')){if(m.castShadow){assert.equal(tier,'high');assert.ok(m.name.includes(' near '));if(m.visible){casters+=m.count;triangles+=m.count*(m.geometry.index?.count??m.geometry.attributes.position.count)/3;draws++;}}
   if(m.receiveShadow){assert.notEqual(tier,'low');assert.ok(m.name.includes(' near '));}}
 });return{ground,casters,triangles,draws};}
 assert.deepEqual(audit('low'),{ground:0,casters:0,triangles:0,draws:0});
 layer.setTier('medium');let medium=audit('medium');assert.ok(medium.ground>0&&medium.casters===0);
 layer.setTier('high');let high=audit('high');assert.ok(high.ground>0&&high.casters>0&&high.casters<=36,'wood/leaf pairs for at most 18 detailed trees');assert.ok(high.draws<=6&&high.triangles<65000);assert.equal(layer.stats.visibleForest.shadowTriangles,high.triangles);
 layer.setTier('low');assert.equal(audit('low').casters,0);assert.equal(layer.stats.visibleForest.shadowTriangles,0);layer.dispose();assert.equal(layer.foliageMaterial,null);
});

test('accepted RAF token shares one regular chunk budget and manual walking crosses a chunk seam',()=>{
 const scene=new T.Scene(),layer=createContinentalTerrain(scene,{profile:p}),d=CONTINENT_DESTINATIONS.find(s=>s.id==='woodland-reserve'),seam=Math.ceil(d.x/280)*280;
 const center={x:seam-5,z:d.z,y:p.heightAt(seam-5,d.z)+.025};settle(layer,center);
 let chosen=null;for(let dz=-30;dz<=30;dz+=1.5){const z=d.z+dz,boxes=layer.nearPlannedObstacles(seam,z,20);if(boxes.some(b=>b.minX<seam+10&&b.maxX>seam-6&&b.minZ<z+.45&&b.maxZ>z-.45))continue;
  if(Array.from({length:32},(_,i)=>seam-5+i*.5).some(x=>p.waterAt(x,z,.34)))continue;chosen=z;break;}
 assert.ok(Number.isFinite(chosen),'survey found clear actual 15m manual walking corridor');let player={x:seam-5,z:chosen,y:p.heightAt(seam-5,chosen)+.025,vx:0,vz:0,yaw:-Math.PI/2};
 const start=player.x,physical=(x,z,opts)=>p.waterAt(x,z,.34)?null:{y:p.heightAt(x,z),kind:'ground'};
 // Preserve the original 14m nominal travel budget after adopting a realistic
 // 1.7m/s default walk, keeping each accepted RAF and collision assertion.
 const frames=Math.ceil(14/(WALK_SPEED*.05));
 for(let f=0;f<frames;f++){const token=f+1000;layer.prepare(player,{frameToken:token});advanceWalk(player,{forward:1},.05,layer.nearObstacles(player.x,player.z,4),physical);layer.update(player,{frameToken:token});layer.update(player,{frameToken:token});
  const s=layer.stats.scheduling;assert.ok(s.lastRegular<=1&&s.lastEssential<=4);assert.ok(!s.lastEssential||!s.lastRegular,'synchronous safety work replaces regular loading budget');assert.ok(layer.hasTileAt(player.x,player.z));
  const collision=layer.nearObstacles(player.x,player.z,24),planned=layer.nearPlannedObstacles(player.x,player.z,24);assert.equal(collision.length,planned.length,'all trees near walker are visibly selected');
 }
 assert.ok(player.x>seam+5&&player.x-start>12,'manual input traversed actual chunk boundary');
 const s=layer.stats.scheduling;assert.ok(s.maxRegular<=1&&s.prepares===frames);layer.dispose();
});

test('split preparation/RAF updates keep synchronous current tile but spend at most one Low regular load',()=>{
 const scene=new T.Scene(),layer=createContinentalTerrain(scene,{profile:p}),d=CONTINENT_DESTINATIONS.find(s=>s.id==='woodland-reserve');let before=0;
 for(let f=0;f<100;f++){
  const x=d.x+Math.floor(f/8)*280+10,z=d.z+3,p0={x,z,y:p.heightAt(x,z)+4},p1={...p0,x:x+.2};
  layer.prepare(p0,{frameToken:f});assert.ok(layer.hasTileAt(x,z),'pre-physics current tile mounted');const afterPre=layer.stats.scheduling.regularBuilds;assert.equal(afterPre,before,'prepare never spends regular budget');
  layer.update(p1,{frameToken:f});const afterPost=layer.stats.scheduling.regularBuilds;assert.ok(afterPost-before<=1);layer.update(p1,{frameToken:f});assert.equal(layer.stats.scheduling.regularBuilds,afterPost);before=afterPost;
 }
 assert.equal(layer.stats.scheduling.frames,100);assert.ok(layer.stats.scheduling.regularBuilds<100);assert.ok(layer.stats.scheduling.maxRegular<=1);
 // Far loaded potential trees are planning-only when omitted by the actual
 // selected forest draw batches, not invisible collision blockers.
 settle(layer,{x:d.x,z:d.z,y:p.heightAt(d.x,d.z)+4});let found=false;
 for(const k of layer.stats.keys){const [i,j]=k.split(':').map(Number),x=(i+.5)*280,z=(j+.5)*280;if(Math.hypot(x-d.x,z-d.z)<660)continue;const planned=layer.nearPlannedObstacles(x,z,45);if(planned.length){assert.equal(layer.nearObstacles(x,z,45).length,0);found=true;break;}}
 assert.ok(found,'test surveyed loaded but visually omitted far tree site');layer.dispose();
});

test('high-altitude coarse horizon covers 4.2km without adding physical tiles or frame budget',()=>{
 const scene=new T.Scene(),layer=createContinentalTerrain(scene,{profile:p}),d=CONTINENT_DESTINATIONS.find(s=>s.id==='woodland-reserve'),high={x:d.x,z:d.z,y:p.heightAt(d.x,d.z)+3400};
 for(let f=0;f<20;f++){layer.prepare(high,{frameToken:f});layer.update(high,{frameToken:f});assert.ok(layer.stats.scheduling.lastHorizon+layer.stats.scheduling.lastRegular<=1);assert.ok(!layer.stats.scheduling.lastEssential||!layer.stats.scheduling.lastHorizon);}
 const h=layer.stats.horizon;assert.equal(h.loaded,4);assert.equal(h.pending,0);assert.ok(h.draws<=8&&h.triangles<13000);assert.ok(h.renderOnly);
 scene.updateMatrixWorld(true);let region=new T.Box3();for(const g of layer.root.children)if(g.name.startsWith('Continental aerial horizon strip'))region.union(new T.Box3().setFromObject(g));
 assert.ok(region.min.x<d.x-4000&&region.max.x>d.x+4000&&region.min.z<d.z-4000&&region.max.z>d.z+4000,'horizon extends beyond camera far limit');
 assert.equal(layer.hasTileAt(d.x+2600,d.z),false);assert.equal(layer.nearObstacles(d.x+2600,d.z,20).length,0);assert.equal(layer.nearPlannedObstacles(d.x+2600,d.z,20).length,0);
 layer.update({...high,y:p.heightAt(d.x,d.z)+40},{frameToken:21});assert.equal(layer.stats.horizon.loaded,0);assert.equal(layer.stats.horizon.active,false);layer.dispose();assert.equal(scene.children.length,0);
});
