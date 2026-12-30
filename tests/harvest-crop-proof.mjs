import assert from 'node:assert/strict';import * as T from 'three';import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {HARVEST_VILLAGE as SITE,HARVEST_WALK_PATHS} from '../assets/drone/harvest-village-site.js';
import {createHarvestCropField,surveyHarvestCropSites,createHarvestCropArtwork} from '../assets/drone/harvest-crop-field.js';
import {advanceWalk,pedestrianClear} from '../assets/drone/pedestrian.js';
installGLTFTestTransport();const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:String(t).length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx}),createElementNS(){return{addEventListener(){},removeAttribute(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
try{
 const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),scene=new T.Scene(),terrain=createContinentalTerrain(scene,{profile,tier:'low'});
 const {createRegionalFeatureStream,planRegionalFeatures}=await server.ssrLoadModule('/assets/drone/regional-feature-stream.js');const plan=planRegionalFeatures(SITE,profile,{tier:'low',hasTileAt:()=>true,nearObstacles:()=>[]});assert.equal(plan.fields.length,2);const cropPlans=surveyHarvestCropSites(plan.fields,profile);assert(cropPlans.every(p=>p.sites.length>1200));
 for(let i=0;i<55;i++)terrain.update(SITE,{frameToken:i});const features=createRegionalFeatureStream(scene,{profile,tier:'low',hasTileAt:terrain.hasTileAt,nearObstacles:terrain.nearPlannedObstacles});features.update(SITE);assert(await features.ready);
 assert.deepEqual(features.layout.fields,plan.fields);assert.equal(features.layout.cottages.length,14);assert.equal(features.layout.paths.length,17);assert.deepEqual(features.layout.paths.slice(0,6),HARVEST_WALK_PATHS.slice(0,6),"existing six original footpaths retained");
 const stats=features.stats.crops;assert(stats&&stats.clusters>1200&&stats.draws===3&&stats.triangles<18000);assert(!scene.getObjectByName('Original local crop leaf clumps'),'duplicate legacy sparse field crop not mounted in Harvest');
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),grounds=[];scene.updateMatrixWorld(true);terrain.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')grounds.push(o)});
 let probes=0,max=0;for(const plan of cropPlans)for(const s of plan.sites){const b=plan.field.bounds;assert(s.x>b.minX+.40&&s.x<b.maxX-.40&&s.z>b.minZ+.4&&s.z<b.maxZ-.4);assert(Math.abs(s.z-plan.field.z)>=.55&&!profile.waterAt(s.x,s.z,.12)&&!profile.continentalRoadNear?.(s.x,s.z,.12));if(++probes%17!==0)continue;ray.set(new T.Vector3(s.x,s.y+4,s.z),down);const hit=ray.intersectObjects(grounds,false)[0];assert(hit);max=Math.max(max,Math.abs(hit.point.y-s.y));}
 assert(max<.001);
 for(const kind of ['green','gold','paddy']){const tex=createHarvestCropArtwork(kind,923),d=tex.image.data,alpha=[];for(let i=3;i<d.length;i+=4)alpha.push(d[i]);const coverage=alpha.filter(v=>v>90).length/alpha.length;assert(coverage>.07&&coverage<.65,kind+' cutout coverage '+coverage);tex.dispose();}
 const standalone=createHarvestCropField(new T.Scene(),{fields:plan.fields,profile,anchor:SITE,tier:'low'}),f=plan.fields[0];
 const low=standalone.stats;standalone.update(1,f);assert.equal(standalone.stats.near,0);standalone.setTier('medium');standalone.update(2,f);const medium=standalone.stats;assert(medium.near>0&&medium.near<=120);standalone.setTier('high');standalone.update(3,f);const high=standalone.stats;assert(high.near>0&&high.near<=220&&high.clusters>=medium.clusters);standalone.setTier('low');standalone.update(4,{...f,y:profile.heightAt(f.x,f.z)+36});const aerial=standalone.stats;assert(aerial.aerialCanopy&&aerial.aerialOnly&&aerial.draws===2&&aerial.triangles<low.triangles+1000);standalone.update(5,{...f,y:profile.heightAt(f.x,f.z)+2});assert(!standalone.stats.aerialCanopy&&!standalone.stats.aerialOnly&&standalone.stats.draws===3);standalone.dispose();
 // Crops are soft non-solid foliage; actual pedestrian controller can enter
 // via farm margin and traverse its 1.1m service aisle without phantom walls.
 const b=f.bounds,start={x:b.maxX+1.15,z:f.z,y:profile.heightAt(b.maxX+1.15,f.z)+.025,yaw:Math.PI/2,vx:0,vz:0};const p={...start};
 for(let i=0;i<42;i++){advanceWalk(p,{forward:1},.1,features.nearObstacles(p.x,p.z,4),(x,z,opts)=>profile.surfaceAt(x,z,opts));assert(pedestrianClear(p,features.nearObstacles(p.x,p.z,4)));}
 assert(start.x-p.x>8&&p.x>b.minX&&p.x<b.maxX,'walk through actual crop service aisle');
 console.log(JSON.stringify({fields:cropPlans.map(p=>({id:p.field.id,kind:p.kind,bounds:p.field.bounds,possible:p.sites.length})),surveyed:probes,maxRootError:max,low,medium,high,aerial,walkMetres:start.x-p.x,existingPaths:features.layout.paths.length,features:features.stats}));
 features.dispose();terrain.dispose();
}finally{await server.close()}
