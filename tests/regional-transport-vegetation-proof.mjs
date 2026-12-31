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
const {surveyContinentalTreeSites:treeSites}=await server.ssrLoadModule('/assets/drone/planning/continental-terrain.js'),{FOREST_PLANT_DIMENSIONS}=await server.ssrLoadModule('/assets/drone/forest-vegetation.js');
const profile=trunk.profile;let examples=[];for(const route of [f.h,f.west,sylvan,trunk]){const cells=new Map();for(const p of route.sections.filter((p,i)=>i%40===0||i===route.sections.length-1)){const ix=Math.floor(p.x/280),iz=Math.floor(p.z/280);for(const dx of [-1,0,1])for(const dz of [-1,0,1])cells.set((ix+dx)+':'+(iz+dz),[ix+dx,iz+dz]);}let row={route:route.root?.name||'West plan',cells:cells.size,count:0,trunk:0,crown:0,rail:0};let scanned=0;for(const [i,j] of cells.values()){if(scanned++>90)break;const sites=treeSites({r:{minX:i*280,maxX:(i+1)*280,minZ:j*280,maxZ:(j+1)*280},lod:1},profile);for(const p of sites){row.count++;const crown=FOREST_PLANT_DIMENSIONS[p.kind].radius*p.scale,near=route.nearest?.(p.x,p.z,crown+10);if(!near)continue;const r=p.radius;if(route.roadNear(p.x,p.z,r+.05)){row.trunk++;examples.push({row:row.route,p,nearest:near.distance});}if(route.roadNear(p.x,p.z,crown+.05)){row.crown++;if(examples.length<8)examples.push({crown:p,near:near.distance});}if(network.reserve(p.x,p.z,r+.1))row.rail++;}}console.log(JSON.stringify(row));assert.equal(row.trunk,0);assert.equal(row.crown,0);assert.equal(row.rail,0);}console.log('examples',JSON.stringify(examples.slice(0,8)));trunk.dispose();sylvan.dispose();harvest.dispose();network.dispose();
}finally{await server.close();}
