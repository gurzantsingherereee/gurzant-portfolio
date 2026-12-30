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
const surfaceAt=(x,z)=>[trunk.sample(x,z),sylvan.sample(x,z),harvest.sample(x,z)].filter(Boolean).sort((a,b)=>b.y-a.y)[0]||null;
const terrain=createContinentalTerrain(scene,{profile:trunk.profile,tier:'low'}),ray=new T.Raycaster();
let minClearance=Infinity,maxError=0,n=0,maxRoad=0,frame=0;
for(const [id,rows] of trunk.chunks){if(id%10!==0&&id!==trunk.terminalChunk&&id!==0)continue;const checkPoints=id===trunk.terminalChunk?rows.slice(-14).map(r=>r.a):[rows[Math.floor(rows.length/2)].a];for(const p of checkPoints){trunk.update(p);sylvan.update(p);terrain.prepare(p,{frameToken:++frame});terrain.update(p,{frameToken:frame});scene.updateMatrixWorld(true);maxRoad=Math.max(maxRoad,trunk.stats.activeChunks);const sampler=createRoadSurfaceSampler(scene),ground=[];terrain.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')ground.push(o)});
for(const o of id===trunk.terminalChunk?[-3.7,-2.8,0,2.8,3.7]:[-2.8,0,2.8]){const x=p.x+p.dz*o,z=p.z-p.dx*o,q=surfaceAt(x,z),draw=sampler.sampleLayers(x,z)[0];assert(q&&draw);maxError=Math.max(maxError,Math.abs(q.y-draw.y));ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(ground,false)[0];assert(hit);minClearance=Math.min(minClearance,draw.y-hit.point.y);assert(draw.y>hit.point.y+.008,JSON.stringify({x,z,road:draw.y,ground:hit.point.y}));n++;}}}
console.log('actual mesh parity',JSON.stringify({minClearance,maxError,n,maxRoad}));assert(maxError<.005&&maxRoad<=9);
assert(trunk.length>375000); assert(trunk.stats.waterCrossings===0);
for(const b of harvest.plotBounds) for(const x of [b.minX,b.maxX])for(const z of [b.minZ,b.maxZ])assert.equal(trunk.profile.heightAt(x,z),sylvan.profile.heightAt(x,z));
const nearEnd=trunk.sections.slice(-12),end=trunk.terminal;harvest.update({x:end.x,z:end.z,y:end.y+2});console.log('join samples',[-6,-4,-2,0,2,4,6].map(o=>({o,q:surfaceAt(end.x,end.z+o)})));
function drive(targets,{local=false,limit=2200,stream=false,dt=1/30,precision=false}={}){const a=targets[0],b=targets[1],s=safeGroundSpawn({...a,yaw:Math.atan2(-(b.x-a.x),-(b.z-a.z)),exact:true},'car',{surfaceAt});assert(s);let i=1,t=0,collisions=0,metres=0;while(i<targets.length&&t<limit){const p=targets[i],dist=Math.hypot(p.x-s.x,p.z-s.z);if(dist<(local?(precision?.7:1.7):8)){i++;continue;}const y=Math.atan2(-(p.x-s.x),-(p.z-s.z)),a=Math.atan2(Math.sin(y-s.yaw),Math.cos(y-s.yaw)),old={x:s.x,z:s.z};advanceGroundRide(s,{forward:local?(s.groundSpeed>(precision?2.8:5)?-.2:Math.abs(a)>.3?.4:.55):Math.abs(a)>.22?.4:1,turn:Math.max(-1,Math.min(1,a*2.8)),boost:!local},dt,{mode:'car',surfaceAt,nearestRoad:p=>trunk.nearestRoad(p)||sylvan.nearestRoad(p)||harvest.nearestRoad(p),staticBoxes:Math.hypot(s.x-end.x,s.z-end.z)<400?harvest.nearObstacles(s.x,s.z,18):[],now:t,weather:'clear'});t+=dt;metres+=Math.hypot(s.x-old.x,s.z-old.z);if(s.rideCollision)collisions++;if(stream)trunk.update(s);}assert(i>=targets.length-1,JSON.stringify({i,total:targets.length,s,t,collisions,metres}));assert.equal(collisions,0);return{metres,seconds:t,end:{x:s.x,z:s.z}};}
const start=sylvan.sections.slice(-10);console.log('actual westbank tie drive',drive([...start,...trunk.sections.slice(1,12)],{local:true,limit:150}));const local=harvest.plan.roads.find(q=>q.id==='harvest-residential-loop').points.filter(q=>q.z===end.z&&q.x>=end.x&&q.x<end.x+35).sort((a,b)=>a.x-b.x);
const turn=Array.from({length:13},(_,i)=>{const a=Math.PI-i*Math.PI/24;return{x:end.x+5+5*Math.cos(a),z:end.z-5+5*Math.sin(a)}});console.log('actual Harvest join drive',drive([...nearEnd.slice(0,-1),...turn,...local.filter(p=>p.x>end.x+6)],{local:true,limit:230,precision:true}));
console.log('controller long sample',drive(trunk.sections.slice(100,900).filter((p,i)=>i%4===0),{limit:1000,stream:true}));
if(process.argv.includes('--full')){for(const reverse of [false,true]){const pts=trunk.sections.filter((p,i)=>i===0||i===trunk.sections.length-1||p.d<120||trunk.length-p.d<4000||i%4===0);if(reverse)pts.reverse();console.time('full physical controller '+reverse);const result=drive(pts,{limit:30000,stream:true,dt:.12});console.timeEnd('full physical controller '+reverse);assert(result.metres>376000);console.log('full physical controller',JSON.stringify({reverse,...result}));}}
terrain.dispose();trunk.dispose();sylvan.dispose();harvest.dispose();network.dispose();console.log('PASS actual Harvest trunk, terrain parity and physical old/new joints');
}finally{await server.close();}
