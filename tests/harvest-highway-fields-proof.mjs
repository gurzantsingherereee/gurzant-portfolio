import assert from 'node:assert/strict';
import * as T from 'three';
import {createServer} from 'vite';
import {setupWestRail} from './west-foothill-rail-fixture.js';
import {createWestFoothillRail} from '../assets/drone/west-foothill-rail.js';
import {createWestRidgeRail} from '../assets/drone/west-ridge-rail.js';
import {combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';
import {createCountryCorridor} from '../assets/drone/country-corridor.js';
import {createSylvanWestbankRoad} from '../assets/drone/sylvan-westbank-road.js';
import {createHarvestTrunkRoad} from '../assets/drone/harvest-trunk-road.js';
import {HARVEST_VILLAGE as H} from '../assets/drone/harvest-village-site.js';
import {createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
try{
const {planWestRidgeMarket}=await server.ssrLoadModule('/assets/drone/west-ridge-market.js');
const {planRegionalFeatures}=await server.ssrLoadModule('/assets/drone/regional-feature-stream.js');
const {createHarvestTown}=await server.ssrLoadModule('/assets/drone/harvest-town.js');
const f=setupWestRail(),scene=f.scene,oldRail=createWestFoothillRail(scene,f.opts),old=combineRegionalShuttles(f.ra,oldRail),market=planWestRidgeMarket(f.west),base=market.profile,roadSample=(x,z)=>market.sample(x,z)||f.opts.roadSample(x,z),rail=createWestRidgeRail(scene,{...f.opts,profile:base,roadSample,existingShuttle:old,westCorridor:f.west,westMarket:market});assert(rail);
const network=combineRegionalShuttles(old,rail),sylvan=createSylvanWestbankRoad(scene,{base,market,existingWest:f.west,railReserve:(x,z,r)=>network.reserve(x,z,r),oldSolids:market.solids});assert(sylvan);
const existing=planRegionalFeatures(H,sylvan.profile,{tier:'low',hasTileAt:()=>true,nearObstacles:()=>[]});
const harvest=createHarvestTown(scene,{profile:sylvan.profile,tier:'low',occupied:existing.occupied,physicalTileAt:()=>true,frontageFactory:()=>({dispose(){},ready:Promise.resolve(true)})});assert(harvest.plan);
const routeHeapBefore=process.memoryUsage().heapUsed;console.time('actual survey');const trunk=createHarvestTrunkRoad(scene,{base:sylvan.profile,sylvan,harvest,railReserve:(x,z,r)=>network.reserve(x,z,r),oldSolids:[...harvest.plotBounds,...existing.occupied]});console.timeEnd('actual survey');assert(trunk);console.log('actual survey',JSON.stringify({...trunk.stats,heapDeltaBytes:process.memoryUsage().heapUsed-routeHeapBefore}));
const fields=trunk.agriculture;assert(fields,'real Harvest farmland strip survey');console.log('field plan',JSON.stringify(fields.stats));assert(fields.stats.plots>=90&&fields.stats.hectares>33&&fields.stats.approachMetres>5400&&fields.stats.minRoadCentreDistance>17);let geometryProbes=0;for(const f of fields.plots){for(let u=-f.halfL;u<=f.halfL+.001;u+=3.5)for(let v=-f.halfW;v<=f.halfW+.001;v+=3.5){const x=f.x+u*f.dx+v*f.dz,z=f.z+u*f.dz-v*f.dx;assert.equal(trunk.profile.continentSample(x,z).biome,'farmland');assert(!trunk.profile.waterAt(x,z,.15));assert(!trunk.roadNear(x,z,3));assert(!network.reserve(x,z,.4));assert(fields.plotNear(x,z,.002));geometryProbes++;}}
for(const b of [...harvest.plotBounds,...existing.occupied])for(const x of [b.minX,b.maxX])for(const z of [b.minZ,b.maxZ]){assert(!fields.plotNear(x,z,1));assert.equal(trunk.profile.heightAt(x,z),sylvan.profile.heightAt(x,z));}
const terrain=createContinentalTerrain(scene,{profile:trunk.profile,tier:'low'}),ray=new T.Raycaster();let min=Infinity,max=-Infinity,roadClear=Infinity,meshProbes=0,roadProbes=0,activeMax=0,drawMax=0,trisMax=0,frame=0;const sampled=[fields.plots[0],fields.plots[Math.floor(fields.plots.length/3)],fields.plots[Math.floor(fields.plots.length*2/3)],fields.plots.at(-1)];
for(const f of sampled){const p={x:f.x,z:f.z,y:trunk.profile.heightAt(f.x,f.z)+2};trunk.update(p);for(let i=0;i<65;i++){terrain.prepare(p,{frameToken:++frame});terrain.update(p,{frameToken:frame});}scene.updateMatrixWorld(true);const root=trunk.root.getObjectByName('Harvest highway agricultural field strips');assert(root);const fm=[],ground=[];root.traverse(o=>{if(o.isMesh&&o.name.startsWith('Harvest highway terrain-following'))fm.push(o)});terrain.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')ground.push(o)});assert(fm.length);
 for(const u of [-24,-10,0,10,24])for(const v of [-16,-8,0,8,16]){const x=f.x+u*f.dx+v*f.dz,z=f.z+u*f.dz-v*f.dx;ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const a=ray.intersectObjects(fm,false)[0],b=ray.intersectObjects(ground,false)[0];assert(a&&b,JSON.stringify({x,z,id:f.id}));min=Math.min(min,a.point.y-b.point.y);max=Math.max(max,a.point.y-b.point.y);meshProbes++;}
 const row=trunk.nearest(f.x,f.z,100),roadMeshes=[];trunk.root.traverse(o=>{if(o.name==='Actual streamed country asphalt')roadMeshes.push(o)});for(const o of [-3.7,-1.5,0,1.5,3.7]){const x=row.x+row.dz*o,z=row.z-row.dx*o;ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const road=ray.intersectObjects(roadMeshes,false)[0];assert(road);assert.equal(ray.intersectObjects(fm,false).length,0);assert(!fields.plotNear(x,z,1));roadClear=Math.min(roadClear,road.point.y-trunk.profile.heightAt(x,z));roadProbes++;}
 const s=trunk.stats.agriculture;activeMax=Math.max(activeMax,s.activePlots);drawMax=Math.max(drawMax,s.draws);trisMax=Math.max(trisMax,s.activeTriangles);console.log('active field view',f.id,JSON.stringify(s));
}
assert(min>.025&&max<.065,JSON.stringify({min,max}));assert(drawMax<=5&&activeMax<40&&trisMax<25000);trunk.update({x:0,z:0,y:5});assert.equal(trunk.stats.agriculture.activePlots,0);assert.equal(trunk.stats.agriculture.activeCrops,0);console.log(JSON.stringify({status:'PASS',plan:fields.stats,geometryProbes,meshProbes,minGroundClearance:min,maxGroundClearance:max,roadProbes,minRoadClearance:roadClear,activeMax,drawMax,trisMax}));terrain.dispose();trunk.dispose();sylvan.dispose();harvest.dispose();network.dispose();
}finally{await server.close();}
