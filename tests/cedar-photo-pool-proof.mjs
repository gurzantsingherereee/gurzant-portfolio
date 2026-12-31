// Real surveyed East Reach / Works / Capital Cedar source identity and independent tier A/B. CPU scene only.
import {chooseRegionalTravelSurface} from '../assets/drone/regional-travel-surface.js';import {safeGroundSpawn,advanceGroundRide} from '../assets/drone/manual-traffic.js';import {safeWalkSpawn} from '../assets/drone/pedestrian.js';
import {activateSandstoneEastThrough,planSandstoneEastThrough} from '../assets/drone/sandstone-east-through.js';import {southeastGeographyCandidate as capitalBayGeography} from '../assets/drone/southeast-geography-candidate.js';import assert from 'node:assert/strict';import * as T from 'three';import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';import {createContinentalHighway} from '../assets/drone/continental-highway.js';import {createCapitalNetwork} from '../assets/drone/capital-network.js';import {createCedarJunction} from '../assets/drone/cedar-junction.js';import {createArcadeExpressway} from '../assets/drone/arcade-expressway.js';import {planCountryCorridor,createCountryCorridor} from '../assets/drone/country-corridor.js';import {createRegionalShuttle,createSatelliteRail,createRegionalInterchange,combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';import {createEastRailCorridor} from '../assets/drone/east-rail-corridor.js';
const scene=new T.Scene(),b=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:b,lite:true}),hw=createContinentalHighway(scene,{terrain:createContinentalProfile(b,{capitalGround:original.ground,capitalGrid:original.stats.grid,geography:capitalBayGeography}),groundMesh:original.ground}),net=createCapitalNetwork(scene,{highway:hw}),cedar=createCedarJunction(scene,{base:net}),apex=createArcadeExpressway(scene,{base:cedar.profile,connector:hw}),base=apex?.profile||cedar.profile,country=createCountryCorridor(scene,{base,cedar}),profile=country.profile,road=(x,z)=>country.sample(x,z)||apex?.combinedSample(x,z)||cedar.sample(x,z)||hw.sample(x,z),solids=[...net.plots,...cedar.plots].map(q=>q.bounds);
const old=createRegionalShuttle(scene,{profile,roadSample:road,solidBounds:solids}),c=createSatelliteRail(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:old});assert(old&&c);

import {createEastReachCorridor} from '../assets/drone/east-reach-corridor.js';
import {createSandstoneDistricts} from '../assets/drone/sandstone-districts.js';
import {createMountainRail,mountainTrainState} from '../assets/drone/mountain-rail.js';
import {advanceWalk,pedestrianClear} from '../assets/drone/pedestrian.js';
const m=createMountainRail(scene,{profile,roadSample:road,roadSections:hw.sections,solidBounds:solids});assert(m);
const first=combineRegionalShuttles(combineRegionalShuttles(old,c),m),inter=createRegionalInterchange(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:first});assert(inter);
const existing=combineRegionalShuttles(first,inter),east=createEastRailCorridor(scene,{profile,roadSample:road,countryCorridor:country,existingShuttle:existing,solidBounds:solids});assert(east,'surveyed first east rail segment');

import {createSandstoneRail} from '../assets/drone/sandstone-rail.js';
const combined=combineRegionalShuttles(existing,east), t=Date.now(),eastReach=createEastReachCorridor(scene,{base:profile,existing:country}),sandstone=createSandstoneDistricts(scene,{profile:eastReach.profile,tier:'low'}),finalProfile=sandstone?.profile||eastReach.profile,finalRoad=(x,z)=>{const surfaces=[road(x,z),eastReach.sample(x,z),sandstone?.sample(x,z)].filter(Boolean);return surfaces.sort((a,b)=>b.y-a.y)[0]||null};
const onward=createSandstoneRail(scene,{profile:finalProfile,roadSample:finalRoad,countryCorridor:country,eastReach,existingShuttle:combined,solidBounds:solids});

assert(onward);

import {createEastReachRail} from '../assets/drone/east-reach-rail.js';
import {planEastReachVillage} from '../assets/drone/east-reach-village-layout.js';
import {sampleCountryRailRows as at} from '../assets/drone/east-rail-corridor.js';
const prior=combineRegionalShuttles(combined,onward),village=planEastReachVillage(finalProfile,eastReach);assert(village);
const actualProfile=village.profile,actualRoad=(x,z)=>{const a=finalRoad(x,z),v=village.sample(x,z);return !a?v:!v?a:v.y>=a.y?v:a};
const started=Date.now(),extended=createEastReachRail(scene,{profile:actualProfile,roadSample:actualRoad,eastReach,existingShuttle:prior,solidBounds:[...solids,...village.solids]});
assert(extended);const plan=extended.plan,network=combineRegionalShuttles(prior,extended),[a,terminal]=extended.stations;console.log('Actual East Reach rail survey',JSON.stringify({length:plan.length,serviceLength:plan.serviceLength,travel:plan.travel,surveyMs:plan.surveyMs,attempts:plan.attempts,remaining:plan.roadDistanceRemaining,stations:plan.stations,probes:plan.probes,minRadius:1/plan.maxCurvature,maxSupport:plan.maxSupport}));


import {activateCedarThroughRail} from '../assets/drone/cedar-through-rail.js';import {regionalDisembarkPoint} from '../assets/drone/rail-travel.js';
const debug=[],opts={profile:actualProfile,roadSample:actualRoad,solidBounds:[...solids,...village.solids],debug};activateSandstoneEastThrough(network,opts);const line=network.sandstoneEastThrough;assert(line,JSON.stringify(debug));const merged=line.plan;assert(merged.length>96800&&merged.length<96810);assert.equal(merged.stations.length,4);assert(network.mapPaths.includes(merged.rows)&&!network.lines.includes(onward)&&!network.lines.includes(extended));activateCedarThroughRail(network,opts);assert(network.cedarThrough?.plan?.longConsist?.coachCount===3,'existing actual three-coach Cedar line preserved');assert.equal(network.planJourney(network.stationNear(network.cedarThrough.plan.stations.at(-1).arrival),merged.stations[0].id,0),null,'no fake cross-service Cedar ticket');console.log('JOIN survey',JSON.stringify({length:merged.length,join:merged.sandstoneEastJoin,travel:merged.multiStop.travel,period:merged.period}));
import {createCountryAirfields} from '../assets/drone/country-airfields.js';
import {planWestHarvestCorridor} from '../assets/drone/west-harvest-corridor.js';
import {planEastReachFarms} from '../assets/drone/east-reach-farms.js';
import {planEastReachIndustry} from '../assets/drone/east-reach-industry.js';
import {planEastWorkyard,EAST_WORKYARD} from '../assets/drone/east-reach-workyard-layout.js';
import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const farm=planEastReachFarms(village);assert(farm);village.profile=farm.profile;const industry=planEastReachIndustry(village);assert(industry);
const west=planWestHarvestCorridor(industry.profile,hw),air=createCountryAirfields(scene,{base:industry.profile,west,east:eastReach,railReserve:(x,z,r)=>network.reserve(x,z,r),solidBounds:solids});assert.equal(air.sites.length,3);
const oldSolids=[...village.solids,...farm.solids,...industry.solids,...eastReach.service.solids];
const reserve={railReserve:(x,z,r)=>network.reserve(x,z,r),airfieldReserve:(x,z,r)=>air.near(x,z,r),oldSolids};
const surveyDebug=[],planned=planEastWorkyard(air.profile,village,{...reserve,debug:surveyDebug});assert(planned,JSON.stringify(surveyDebug));console.log('Works Quarter actual reserved survey',JSON.stringify({stats:planned.stats,airports:air.sites.map(s=>({id:s.spec.id,bounds:s.bounds}))}));
const gradient=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createLinearGradient:gradient,createRadialGradient:gradient,measureText:t=>({width:String(t).length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement:()=>({width:1024,height:512,getContext:()=>ctx}),createElementNS(){return{addEventListener(){},removeAttribute(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {createOriginalInfillAssetPool} from '../assets/drone/infill-asset-pool.js';
import {fetchGLB} from '../assets/drone/asset-transport.js';
import {EAST_REACH_VILLAGE as V} from '../assets/drone/east-reach-village-layout.js';
const sha=v=>createHash('sha256').update(v).digest('hex'),hashArray=a=>sha(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
const gzip=await fs.readFile('assets/drone/cedar-real/cedar-real.glb.bin'),raw=gunzipSync(gzip);assert.equal(gzip.length,1928134);assert.equal(raw.length,3760620);
const jlen=raw.readUInt32LE(12),schema=JSON.parse(raw.subarray(20,20+jlen)),bin=raw.subarray(20+jlen+8),imageHashes=new Set(schema.images.map(i=>{const v=schema.bufferViews[i.bufferView];return sha(bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength))}));
const cedarImages=[],otherImages=[];
globalThis.createImageBitmap=async blob=>{const b=Buffer.from(await blob.arrayBuffer()),sourceHash=sha(b),png=b.subarray(1,4).toString()==='PNG',image={sourceHash,width:png?b.readUInt32BE(16):256,height:png?b.readUInt32BE(20):256,close(){assert(!this.closed,'bitmap closed twice');this.closed=true;}};
 (imageHashes.has(sourceHash)?cedarImages:otherImages).push(image);return image;};
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
try{
 const {createEastReachArchitecture,eastReachPhotoPlacements}=await server.ssrLoadModule('/assets/drone/east-reach-architecture.js'),{createBazaarFrontage}=await server.ssrLoadModule('/assets/drone/old-bazaar.js'),{createCityInfill}=await server.ssrLoadModule('/assets/drone/city-infill.js'),{prepareCedarArchitecturePlots}=await server.ssrLoadModule('/assets/drone/cedar-architecture.js'),{planCapitalArchitecture}=await server.ssrLoadModule('/assets/drone/capital-architecture.js');
 const cap=planCapitalArchitecture([...net.plots,...prepareCedarArchitecturePlots(cedar.plots)],cedar.profile),photoCapital=cap.placements.filter(p=>p.appearance==='cedar-real');
 assert.equal(village.homes.length,29);assert.equal(planned.homes.length,16);assert.equal(photoCapital.length,3);
 assert.equal(eastReachPhotoPlacements(village.homes).length,7);const photoWorks=eastReachPhotoPlacements(planned.homes).length;assert(photoWorks>0);
 const oldBounds=JSON.stringify([village.solids,planned.solids,cap.colliders]);
 const tiers=['low','medium','high'],byVillage=[village,planned],anchors=[V,EAST_WORKYARD];
 function attrs(g){const record={index:g.index?{data:hashArray(g.index.array),type:g.index.array.constructor.name,count:g.index.count}:null,attributes:{},groups:g.groups,drawRange:g.drawRange};for(const [k,v] of Object.entries(g.attributes)){const arr=v.isInterleavedBufferAttribute?v.data.array:v.array;record.attributes[k]={data:hashArray(arr),type:arr.constructor.name,itemSize:v.itemSize,normalized:v.normalized,count:v.count,stride:v.data?.stride,offset:v.offset};}return record;}
 function texture(t){if(!t)return null;const im=t.source?.data;return{name:t.name,format:t.format,type:t.type,colorSpace:t.colorSpace,wrapS:t.wrapS,wrapT:t.wrapT,minFilter:t.minFilter,magFilter:t.magFilter,anisotropy:t.anisotropy,flipY:t.flipY,repeat:t.repeat.toArray(),offset:t.offset.toArray(),rotation:t.rotation,channel:t.channel,width:im?.width,height:im?.height,bytes:im?.data?hashArray(im.data):im?.sourceHash||null};}
 function material(m){const sh={uniforms:{},vertexShader:'#include <common>\n#include <worldpos_vertex>',fragmentShader:'#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <lights_fragment_end>'};m.onBeforeCompile(sh,null);return{name:m.name,color:m.color?.toArray(),emissive:m.emissive?.toArray(),roughness:m.roughness,metalness:m.metalness,emissiveIntensity:m.emissiveIntensity,envMapIntensity:m.envMapIntensity,opacity:m.opacity,transparent:m.transparent,side:m.side,depthWrite:m.depthWrite,alphaTest:m.alphaTest,vertexColors:m.vertexColors,normalScale:m.normalScale?.toArray(),aoMapIntensity:m.aoMapIntensity,cacheKey:m.customProgramCacheKey(),shader:[sh.vertexShader,sh.fragmentShader,sh.uniforms.uAirFacadeDetail?.value],maps:Object.fromEntries(['map','normalMap','roughnessMap','aoMap','metalnessMap','emissiveMap'].map(k=>[k,texture(m[k])]))};}
 function digest(root){root.updateWorldMatrix(true,true);const rows=[];let draws=0,triangles=0;root.traverse(o=>{if(!o.isInstancedMesh)return;const count=o.count,visible=o.visible;rows.push({name:o.name,count,visible,castShadow:o.castShadow,receiveShadow:o.receiveShadow,matrix:o.matrixWorld.elements,instances:hashArray(o.instanceMatrix.array.subarray(0,count*16)),colours:o.instanceColor?hashArray(o.instanceColor.array.subarray(0,count*3)):null,ids:o.userData.placementIds||o.userData.placementIndices||null,geometry:attrs(o.geometry),material:o.userData.proxyLOD?null:material(o.material)});if(visible&&count){draws++;triangles+=count*(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});return{hash:sha(JSON.stringify(rows)),draws,triangles,meshes:rows.length};}
 function sourceRecord(root){const geometry=new Set(),materials=new Set(),textures=new Set(),images=new Set(),releases={geometry:0};root.traverse(o=>{if(!o.isMesh)return;geometry.add(o.geometry);materials.add(o.material);for(const v of Object.values(o.material))if(v?.isTexture){textures.add(v);images.add(v.source.data);}});for(const g of geometry)g.addEventListener('dispose',()=>releases.geometry++);assert.equal(geometry.size,56);assert.equal(images.size,7);assert([...geometry].every(g=>g.hasAttribute('uv')));return{geometry,materials,textures,images,releases};}
 const camera=new T.PerspectiveCamera(62,16/9,.1,1600),pilot=photoCapital[0];
 camera.position.set(pilot.x,pilot.y+5,pilot.z+10);camera.lookAt(pilot.x,pilot.y+3,pilot.z);camera.updateMatrixWorld(true);
 const capContext={player:{x:pilot.x,y:pilot.y+2,z:pilot.z,walking:true},height:2};
 function capState(kit,t){kit.update(camera,t,capContext);return{...digest(kit.root),detail:kit.stats.fullDetailBuildings,proxy:kit.stats.proxyBuildings,trianglesSubmitted:kit.stats.activeTriangles,drawsSubmitted:kit.stats.activeMeshes};}
 function photoMeshes(kit){const a=[];kit.root.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('east-photo-instance-'))a.push(o)});return a}
 function checkBounds(kit,plan){let n=0;const matrix=new T.Matrix4(),world=new T.Matrix4(),box=new T.Box3();kit.root.updateWorldMatrix(true,true);for(const o of photoMeshes(kit)){o.geometry.computeBoundingBox();for(let i=0;i<o.count;i++){const h=plan.homes.find(q=>q.id===o.userData.placementIds[i]);assert(h);o.getMatrixAt(i,matrix);world.multiplyMatrices(o.matrixWorld,matrix);box.copy(o.geometry.boundingBox).applyMatrix4(world);const b=h.bounds;for(const d of ['x','y','z']){const D=d.toUpperCase();assert(box.min[d]>=b['min'+D]-.015&&box.max[d]<=b['max'+D]+.015,h.id+' '+d)}n++;}}return n;}
 async function run(shared){
  const counts={requests:0,bytes:0,parses:0},records=[],start=cedarImages.length,renderScene=new T.Scene();
  const load=async()=>{const data=await fetchGLB('https://air.test/cedar-real.glb.bin',{fetchImpl:async()=>{counts.requests++;counts.bytes+=gzip.length;return new Response(gzip,{status:200,headers:{'content-length':String(gzip.length)}});}});counts.parses++;const asset=await new GLTFLoader().parseAsync(data,'');records.push(sourceRecord(asset.scene));return asset;};
  const pool=shared?createOriginalInfillAssetPool(load):null;
  function mount(i,tier='low'){const parent=new T.Group();parent.position.set(anchors[i].x,0,anchors[i].z);renderScene.add(parent);const kit=createEastReachArchitecture(parent,byVillage[i],{tier,frontageFactory:createBazaarFrontage,anchor:anchors[i],...(shared?{cedarAssetPool:pool}:{loadPhoto:load})});return{kit,parent,dispose(){kit.dispose();parent.removeFromParent()}};}
  const t0=performance.now(),A=mount(0),B=mount(1);assert((await Promise.all([A.kit.ready,B.kit.ready])).every(Boolean));const pairMS=performance.now()-t0;
  assert(!A.kit.stat.photoFallback&&!B.kit.stat.photoFallback);assert.equal(A.kit.stat.photoBuildings,7);assert.equal(B.kit.stat.photoBuildings,photoWorks);
  const pair={...counts,geometry:records.reduce((n,r)=>n+r.geometry.size,0),images:cedarImages.length-start};assert.deepEqual(pair,{requests:shared?1:2,bytes:gzip.length*(shared?1:2),parses:shared?1:2,geometry:shared?56:112,images:shared?7:14});
  const pa=photoMeshes(A.kit),pb=photoMeshes(B.kit),am=new Map(pa.map(o=>[o.geometry,o.material]));if(shared){const some=pb.filter(o=>am.has(o.geometry));assert(some.length>0&&some.every(o=>o.material!==am.get(o.geometry)));}
  const geometryChecks=[checkBounds(A.kit,village),checkBounds(B.kit,planned)],C=createCityInfill(renderScene,photoCapital,true,shared?{cedarAssetPool:pool}:{loadCedarReal:load});assert(await C.ready);assert(C.stats.loadedKits.includes('cedar-real'));
  const capInitial=capState(C,'low');assert(capInitial.detail>0&&capInitial.drawsSubmitted>0,JSON.stringify(capInitial));const triple={...counts,geometry:records.reduce((n,r)=>n+r.geometry.size,0),images:cedarImages.length-start};assert.equal(triple.requests,shared?1:3);
  const signatures=[];
  for(const a of tiers)for(const b of tiers){A.kit.setTier(a);B.kit.setTier(b);for(const c of tiers){const before=[digest(A.kit.root),digest(B.kit.root)],capital=capState(C,c);assert.deepEqual([digest(A.kit.root),digest(B.kit.root)],before,'Capital tier changed other physical district');signatures.push({a,b,c,regional:before,capital});}}
  A.kit.setTier('high');B.kit.setTier('medium');const keepB=digest(B.kit.root),keepC=capState(C,'high');A.dispose();
  if(shared){assert.equal(pool.stats().refs,2);assert.equal(records[0].releases.geometry,0);assert(cedarImages.slice(start).every(im=>!im.closed))}else assert.equal(records.reduce((n,r)=>n+r.releases.geometry,0),56);
  assert.deepEqual(digest(B.kit.root),keepB);assert.deepEqual(capState(C,'high'),keepC);
  const A2=mount(0,'low');assert(await A2.kit.ready);A2.kit.setTier('high');const reentry=digest(A2.kit.root);assert.equal(counts.requests,shared?1:4);assert.deepEqual(digest(B.kit.root),keepB);A2.dispose();B.dispose();
  assert.deepEqual(capState(C,'high'),keepC);if(shared){assert.equal(pool.stats().refs,1);assert.equal(records[0].releases.geometry,0);assert(cedarImages.slice(start).every(im=>!im.closed))}C.dispose();assert.equal(renderScene.children.length,0);
  if(shared){assert.equal(pool.stats().refs,0);assert.equal(pool.stats().releases,1);assert.equal(records[0].releases.geometry,56)}else assert(records.every(r=>r.releases.geometry===56));
  const closes=cedarImages.slice(start).filter(im=>im.closed).length;assert.equal(closes,shared?7:28);
  return{pair,triple,pairMS,geometryChecks,signatures,reentry,closes,final:{...counts},rawGeometryReleases:records.map(r=>r.releases.geometry)};
 }
 const baseline=await run(false),pooled=await run(true);assert.deepEqual(pooled.geometryChecks,baseline.geometryChecks);assert.deepEqual(pooled.signatures,baseline.signatures);assert.deepEqual(pooled.reentry,baseline.reentry);assert.equal(JSON.stringify([village.solids,planned.solids,cap.colliders]),oldBounds);
 const concise=r=>({...Object.fromEntries(Object.entries(r).filter(([k])=>k!=='signatures')),tierHash:sha(JSON.stringify(r.signatures))});
 console.log(JSON.stringify({actualEastVillageHomes:village.homes.length,actualWorksHomes:planned.homes.length,actualRegionalPhotoPlacements:[7,photoWorks],capitalCedarPhotoPlacements:photoCapital.length,regionalTierPairs:9,mixedCapitalTierTriples:27,baseline:concise(baseline),pooled:concise(pooled),exactMeshMaterialTextureGeometryMatrixInstanceColourLODParity:true,actualExistingCollisionEnvelopes:true,actualOverlapMetres:Math.hypot(V.x-EAST_WORKYARD.x,V.z-EAST_WORKYARD.z),hardwareFPS:'not tested'}));
}finally{await server.close()}
