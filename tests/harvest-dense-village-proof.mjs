// Actual streamed rural lane, original town roads, home/crop placement and
// real horizontal walker. No mock visual or new physical world.
import assert from 'node:assert/strict';import * as T from 'three';import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {HARVEST_VILLAGE as SITE,HARVEST_WALK_PATHS} from '../assets/drone/harvest-village-site.js';import {surveyHarvestTown,harvestRoadNear} from '../assets/drone/harvest-town-layout.js';
import {advanceWalk,pedestrianClear} from '../assets/drone/pedestrian.js';
installGLTFTestTransport();
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:String(t).length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement(){return{width:1024,height:896,getContext:()=>ctx}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
try{
 const {createHarvestTown}=await server.ssrLoadModule('/assets/drone/harvest-town.js'),{createRegionalFeatureStream,planRegionalFeatures}=await server.ssrLoadModule('/assets/drone/regional-feature-stream.js');
 const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),scene=new T.Scene(),layout=planRegionalFeatures(SITE,profile,{tier:'low'});
 assert.equal(layout.fields.length,2);assert.equal(layout.cottages.length,14);assert.equal(layout.paths.length,HARVEST_WALK_PATHS.length);
 assert(layout.cottages.some(c=>c.id==='north-cottage'));assert.equal(surveyHarvestTown(profile,layout.occupied)?.houses.length,14);
 const town=createHarvestTown(scene,{profile,tier:'low',occupied:layout.occupied,physicalTileAt:()=>true});
 const decorated={...profile,harvestBaseProfile:profile,capitalDevelopmentNear:(x,z,r)=>!!profile.capitalDevelopmentNear?.(x,z,r)||town.developmentNear(x,z,r),continentalRoadNear:(x,z,r)=>!!profile.continentalRoadNear?.(x,z,r)||town.roadNear(x,z,r)};
 const terrain=createContinentalTerrain(scene,{profile:decorated,tier:'low'}),village=createRegionalFeatureStream(scene,{profile:decorated,tier:'low',hasTileAt:terrain.hasTileAt,nearObstacles:terrain.nearPlannedObstacles});
 const start={...SITE,y:profile.heightAt(SITE.x,SITE.z)+2};for(let i=0;i<55;i++)terrain.update(start,{frameToken:i});village.update(start);town.update(start);assert(await village.ready);assert(await town.ready);
 const low=JSON.parse(JSON.stringify(village.stats));assert(low.village.cottages===14&&low.village.trees>=38&&low.village.palms>=4&&low.village.gardenTriangles>400);
 const basin=village.layout.basin;assert.equal(basin.fields.length,6);assert(low.basin.area>16000&&low.basin.probes>4000&&low.basin.draws===2&&basin.accesses.length===1&&basin.tractor);
 const solids=village.nearObstacles(SITE.x,SITE.z,150),ids=solids.map(s=>s.id).sort();let roadProbes=0,treeProbes=0,pathProbes=0;
 for(const b of solids){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;
  for(const xx of [b.minX,x,b.maxX])for(const zz of [b.minZ,z,b.maxZ]){assert(!harvestRoadNear(xx,zz,1.40),'solid enters actual road/sidewalk '+b.id);assert(!profile.waterAt(xx,zz,.2));roadProbes++;}
  if(b.id.startsWith('harvest-oak-')||b.id.startsWith('harvest-palm-')){assert(Math.abs(b.minY-profile.heightAt(x,z))<.04,'tree floats');treeProbes++;}
 }
 const floor=(x,z,opts)=>town.sample(x,z)||profile.surfaceAt(x,z,opts),near=(x,z,r=4)=>[...village.nearObstacles(x,z,r),...town.nearObstacles(x,z,r)];
 // Physical clearance along every surveyed path and three original urban
 // transition entry walks, including the real sidewalk connection.
 for(const path of layout.paths)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)*2);for(let j=0;j<=steps;j++){const x=a.x+(b.x-a.x)*j/steps,z=a.z+(b.z-a.z)*j/steps,p={x,z,y:floor(x,z)?.y+.025};assert(Number.isFinite(p.y)&&pedestrianClear(p,near(x,z,4)),'path blocked '+x+' '+z);pathProbes++;}}
 let walker={x:SITE.x,z:SITE.z,y:profile.heightAt(SITE.x,SITE.z)+.025,yaw:0,vx:0,vz:0};
 for(let k=0;k<330;k++)advanceWalk(walker,{forward:1},.1,near(walker.x,walker.z),floor);
 assert(walker.z<SITE.z-80&&walker.z>SITE.z-99,'existing connected town walk lost');
 const outer={x:SITE.x-46.7,z:SITE.z-12,y:town.sample(SITE.x-46.7,SITE.z-12).y+.025,yaw:Math.PI/2,vx:0,vz:0};
 for(let k=0;k<12;k++)advanceWalk(outer,{forward:1},.1,near(outer.x,outer.z),floor);
 assert(outer.x<SITE.x-49.2,'outer home walkway inaccessible');
 // Actual manual player controller from the existing sidewalk to the field service edge.
 const access=basin.accesses[0],farmWalker={x:access.a.x,z:access.a.z,y:floor(access.a.x,access.a.z)?.y+.025,yaw:-Math.PI/2,vx:0,vz:0};
 for(let k=0;k<105;k++)advanceWalk(farmWalker,{forward:1},.1,near(farmWalker.x,farmWalker.z),floor);
 assert(farmWalker.x>=access.b.x-1.0,'actual physical field access blocked');
 const machinery=solids.find(q=>q.id==='harvest-basin-tractor');assert(machinery&&machinery.maxX-machinery.minX>3.5&&machinery.maxZ-machinery.minZ>1.6);
 assert(!pedestrianClear({x:basin.tractor.x,z:basin.tractor.z,y:profile.heightAt(basin.tractor.x,basin.tractor.z)+.025},[machinery]),'tractor collision absent');
 village.setTier('high');village.update(start);await village.ready;const high=JSON.parse(JSON.stringify(village.stats));
 assert.deepEqual(village.nearObstacles(SITE.x,SITE.z,150).map(s=>s.id).sort(),ids,'physical home/tree locations shifted with graphics tier');
 assert(low.draws<80&&low.triangles<130000&&high.triangles<220000,'bounded local geometry');
 console.log(JSON.stringify({homes:layout.cottages.length,fields:layout.fields.length,paths:layout.paths.length,roadProbes,treeProbes,pathProbes,farmWalk:Math.hypot(farmWalker.x-access.a.x,farmWalker.z-access.a.z),walked:Math.hypot(walker.x-SITE.x,walker.z-SITE.z),outerDistance:Math.abs(outer.x-(SITE.x-46.7)),low,high}));
 village.dispose();town.dispose();terrain.dispose();
}finally{await server.close();}
