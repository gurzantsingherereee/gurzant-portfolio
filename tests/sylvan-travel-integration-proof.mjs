import {createSylvanEastRail} from '../assets/drone/sylvan-east-rail.js';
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
let network=combineRegionalShuttles(old,rail);const sylvan=createSylvanWestbankRoad(scene,{base,market,existingWest:f.west,railReserve:(x,z,r)=>network.reserve(x,z,r),oldSolids:market.solids});assert(sylvan);
const railNew=createSylvanEastRail(scene,{profile:sylvan.profile,roadSample:(x,z)=>sylvan.sample(x,z)||roadSample(x,z),sylvanRoad:sylvan,westMarket:market,westCorridor:f.west,existingShuttle:network,solidBounds:market.solids});assert(railNew);
const {planSylvanRiverside}=await server.ssrLoadModule('/assets/drone/sylvan-riverbank-town.js');
const before=planSylvanRiverside(sylvan.profile,sylvan,{railReserve:(x,z,r)=>network.reserve(x,z,r)});assert(before);
network=combineRegionalShuttles(network,railNew);
const riverside=planSylvanRiverside(sylvan.profile,sylvan,{railReserve:(x,z,r)=>network.reserve(x,z,r)});assert(riverside);
for(const k of ['stats','homes','solids','footways','paths','props'])assert.deepEqual(riverside[k],before[k],k+' preserved');

const existing=planRegionalFeatures(H,sylvan.profile,{tier:'low',hasTileAt:()=>true,nearObstacles:()=>[]});
const harvest=createHarvestTown(scene,{profile:sylvan.profile,tier:'low',occupied:existing.occupied,physicalTileAt:()=>true,frontageFactory:()=>({dispose(){},ready:Promise.resolve(true)})});assert(harvest.plan);
const routeHeapBefore=process.memoryUsage().heapUsed;console.time('actual survey');const trunk=createHarvestTrunkRoad(scene,{base:riverside.profile,sylvan,harvest,railReserve:(x,z,r)=>network.reserve(x,z,r),oldSolids:[...harvest.plotBounds,...existing.occupied]});console.timeEnd('actual survey');assert(trunk);console.log('actual survey',JSON.stringify({...trunk.stats,heapDeltaBytes:process.memoryUsage().heapUsed-routeHeapBefore}));
// The later grade profiles must not deform the earlier rail formation and
// bridge wet bed. Probe every sampled rail center and both formation edges,
// both before and after town and trunk profile composition.
let probes=0,maxHeightDelta=0,minClearance=Infinity;
for(const row of railNew.plan.rows)for(const offset of [-4.5,0,4.5]){
 const x=row.x+row.dz*offset,z=row.z-row.dx*offset;
 const prior=sylvan.profile.heightAt(x,z),final=trunk.profile.heightAt(x,z);maxHeightDelta=Math.max(maxHeightDelta,Math.abs(final-prior));
 assert.equal(final,prior,'rail grade changed');assert.deepEqual(trunk.profile.waterAt(x,z,.45),sylvan.profile.waterAt(x,z,.45),'rail water changed');
 minClearance=Math.min(minClearance,row.y-final);probes++;
}
let waterProbes=0;for(const row of sylvan.bridge.rows.filter((_,i)=>i%10===0))for(const o of [-50,0,50]){const x=row.x+row.dz*o,z=row.z-row.dx*o;assert.equal(trunk.profile.heightAt(x,z),sylvan.profile.heightAt(x,z));assert.deepEqual(trunk.profile.waterAt(x,z),sylvan.profile.waterAt(x,z));waterProbes++;}
assert(minClearance>.65&&maxHeightDelta===0&&probes>6000&&waterProbes>100);
console.log(JSON.stringify({status:'PASS',railLength:railNew.plan.length,trunkLength:trunk.plan?.length||trunk.stats.length,unchangedTown:riverside.stats,probes,maxHeightDelta,minClearance,waterProbes}));
}finally{await server.close()}
