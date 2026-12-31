import {createServer} from 'vite';
import {setupWestRail} from './west-foothill-rail-fixture.js';
import {createWestFoothillRail} from '../assets/drone/west-foothill-rail.js';
import {createWestRidgeRail} from '../assets/drone/west-ridge-rail.js';
import {combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';
import {createCountryAirfields} from '../assets/drone/country-airfields.js';
import assert from 'node:assert/strict';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';
import {advanceWalk,safeWalkSpawn,pedestrianClear} from '../assets/drone/pedestrian.js';
installGLTFTestTransport();
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:String(t).length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement:()=>({width:1024,height:512,getContext:()=>ctx}),createElementNS(){return{addEventListener(){},removeAttribute(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};

const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
try {const {planWestRidgeMarket}=await server.ssrLoadModule('/assets/drone/west-ridge-market.js'),{createRidgeGreen,planRidgeGreen,RIDGE_GREEN:S}=await server.ssrLoadModule('/assets/drone/ridge-green-village.js');const f=setupWestRail(),oldRail=createWestFoothillRail(f.scene,f.opts),old=combineRegionalShuttles(f.ra,oldRail),market=planWestRidgeMarket(f.west),p=market.profile;const ridge=createWestRidgeRail(f.scene,{...f.opts,profile:p,roadSample:(x,z)=>market.sample(x,z)||f.opts.roadSample(x,z),existingShuttle:old,westCorridor:f.west,westMarket:market});assert(ridge);const net=combineRegionalShuttles(old,ridge),air=createCountryAirfields(f.scene,{base:p,west:f.west,railReserve:(x,z,r)=>net.reserve(x,z,r),solidBounds:market.solids});assert(air.sites.some(s=>s.spec.id==='west-ridge-airfield'));const debug=[];const v=planRidgeGreen(air.profile,f.west,{railReserve:(x,z,r)=>net.reserve(x,z,r),airfieldReserve:(x,z,r)=>air.near(x,z,r),oldSolids:market.solids,debug});console.log(JSON.stringify({stats:v?.stats,debug}));assert(v,JSON.stringify(debug));
const town=createRidgeGreen(f.scene,{base:air.profile,road:f.west,railReserve:(x,z,r)=>net.reserve(x,z,r),airfieldReserve:(x,z,r)=>air.near(x,z,r),oldSolids:market.solids,tier:'low'});assert(town);
assert.equal(town.stats.homes,30);assert(town.stats.shops>=6&&town.stats.walkways>=31&&town.stats.marketStalls===2);
const pos={x:S.x,z:S.z,y:town.grade(S.x,S.z)+2},terrain=createContinentalTerrain(f.scene,{profile:town.profile,tier:'low'});
for(let i=0;i<60;i++){terrain.prepare(pos,{frameToken:i});terrain.update(pos,{frameToken:i})}town.update(pos,0,{quality:'low',heightAboveGround:2});assert(await town.ready);assert.equal(town.stats.detailedHomes,30);assert.equal(town.stats.photoBuildings,4);assert.equal(town.stats.photoFallback,false);f.scene.updateMatrixWorld(true);
const models=new Set();town.root.traverse(o=>{if(o.isInstancedMesh&&(o.name.startsWith('bazaar-instance-House_')||o.name.startsWith('east-photo-instance-')))models.add(o.name)});
assert.equal(models.size,6,'six actually rendered distinct source architecture kits');

let minClearance=Infinity,maxMeshError=0,probes=0;
const roadMesh=town.root.getObjectByName('East Reach village actual road surface'),walkMesh=town.root.getObjectByName('East Reach village actual walk surface'),floorMeshes=[];assert(roadMesh&&walkMesh);terrain.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')floorMeshes.push(o)});
const ray=new T.Raycaster();
for(const path of town.paths){const a=path[0],b=path.at(-1),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);for(let d=7;d<l-7;d+=3)for(const side of [-2.9,0,2.9]){const x=a.x+dx*d/l+dz/l*side,z=a.z+dz*d/l-dx/l*side,q=town.sample(x,z);if(f.west.sample(x,z))continue;assert(q,JSON.stringify({id:path.id,x,z}));ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects([roadMesh,walkMesh],false)[0],g=ray.intersectObjects(floorMeshes,false)[0];assert(hit&&g,JSON.stringify({x,z,hit:!!hit,g:!!g}));maxMeshError=Math.max(maxMeshError,Math.abs(q.y-hit.point.y));minClearance=Math.min(minClearance,q.y-g.point.y);assert(!town.profile.waterAt(x,z,.1));assert(!net.reserve(x,z,1));assert(!air.near(x,z,1));assert.equal(town.nearObstacles(x,z,.6).filter(o=>o.kind!=='regional-resident').length,0);probes++;}}
assert(maxMeshError<.005&&minClearance>.01,JSON.stringify({minClearance,maxMeshError}));
let invariant=0;
for(const p of f.west.sections.filter(p=>p.d>=19320&&p.d<=19700))for(const o of [-3.8,0,3.8]){const x=p.x+p.dz*o,z=p.z-p.dx*o;assert.equal(town.profile.heightAt(x,z),air.profile.heightAt(x,z));assert.deepEqual(town.profile.roadAt(x,z),air.profile.roadAt(x,z));invariant++;}
for(const b of town.solids){assert(!market.solids.some(q=>b.minX<q.maxX&&b.maxX>q.minX&&b.minZ<q.maxZ&&b.maxZ>q.minZ));for(const x of [b.minX,(b.minX+b.maxX)/2,b.maxX])for(const z of [b.minZ,(b.minZ+b.maxZ)/2,b.maxZ]){assert(!net.reserve(x,z,.5));assert(!air.near(x,z,.5));assert(!f.west.roadNear(x,z,.1));assert(!town.profile.waterAt(x,z,.1));}}
const sample=(x,z)=>f.west.sample(x,z)||town.sample(x,z),section=f.west.sections.reduce((a,b)=>Math.abs(a.d-19505)<Math.abs(b.d-19505)?a:b),roadZ=x=>section.z+(x-section.x)*section.dz/section.dx;
const route=[[-17220,roadZ(-17220)],[-17255,roadZ(-17255)],[-17255,-7760],[-17255,-7828],[-17305,-7828],[-17305,-7760],[-17355,-7760],[-17355,-7828],[-17405,-7828],[-17405,-7760],[-17405,roadZ(-17405)],[-17435,roadZ(-17435)]];
function drive(points){const a=points[0],b=points[1],r=safeGroundSpawn({x:a[0],z:a[1],yaw:Math.atan2(-(b[0]-a[0]),-(b[1]-a[1])),exact:true},'car',{surfaceAt:sample});assert(r);let t=0,i=1,collisions=0,metres=0;while(i<points.length&&t<450){const p=points[i],d=Math.hypot(p[0]-r.x,p[1]-r.z);if(d<2.0){i++;continue;}const yaw=Math.atan2(-(p[0]-r.x),-(p[1]-r.z)),angle=Math.atan2(Math.sin(yaw-r.yaw),Math.cos(yaw-r.yaw)),old={x:r.x,z:r.z};const throttle=r.groundSpeed>(d<10?2.4:4.5)?-.25:Math.abs(angle)>.35?.22:.55;advanceGroundRide(r,{forward:throttle,turn:Math.max(-1,Math.min(1,angle*2.8))},1/60,{mode:'car',surfaceAt:sample,nearestRoad:p=>town.nearestRoad(p)||f.west.nearestRoad(p),staticBoxes:town.nearObstacles(r.x,r.z,8).filter(o=>o.kind!=='regional-resident'),now:t});t+=1/60;metres+=Math.hypot(r.x-old.x,r.z-old.z);if(r.rideCollision)collisions++;}assert.equal(i,points.length,JSON.stringify({i,r,collisions,t}));assert.equal(collisions,0);return{metres,seconds:t,collisions};}
const forward=drive(route),reverse=drive(route.slice().reverse());
let walks=0,walkMetres=0;
for(const path of town.footways){const[a,b]=path.points,yaw=Math.atan2(-(b.x-a.x),-(b.z-a.z)),start=safeWalkSpawn({...a,yaw},town.solids,town.profile.surfaceAt);assert(start,path.id);start.yaw=yaw;let t=0;while(Math.hypot(b.x-start.x,b.z-start.z)>.85&&t<70){const old={x:start.x,z:start.z};advanceWalk(start,{forward:1},1/60,town.solids,town.profile.surfaceAt);walkMetres+=Math.hypot(start.x-old.x,start.z-old.z);t+=1/60;}assert(Math.hypot(b.x-start.x,b.z-start.z)<.95,JSON.stringify({id:path.id,start,b,t}));assert(pedestrianClear(start,town.solids));walks++;}
assert(town.interactionAt({x:town.market.x,z:town.market.z})?.name==='Ridge Green village square');
function meshStats(){let draws=0,triangles=0;town.root.traverse(o=>{if(o.isMesh&&o.visible){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1)}});return {draws,triangles};}
const low=meshStats();town.setTier('high');town.update(pos,0,{quality:'high',heightAboveGround:2});const high=meshStats();console.log(JSON.stringify({stats:town.stats,probes,minClearance,maxMeshError,invariant,models:[...models],forward,reverse,walks,walkMetres,low,high}));town.update({x:-18578,z:-8020,y:90},0);assert(!town.stats.loaded);assert.equal(town.nearObstacles(S.x,S.z,100).length,0);town.dispose();terrain.dispose();net.dispose();air.dispose();
}finally{await server.close()}
