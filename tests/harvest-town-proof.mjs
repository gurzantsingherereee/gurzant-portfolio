import assert from 'node:assert/strict';import * as T from 'three';
import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {HARVEST_VILLAGE as SITE} from '../assets/drone/harvest-village-site.js';import {HARVEST_TOWN,surveyHarvestTown} from '../assets/drone/harvest-town-layout.js';
import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';import {advanceWalk,safeWalkSpawn,pedestrianClear} from '../assets/drone/pedestrian.js';
installGLTFTestTransport();const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:String(t).length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});globalThis.document={createElement:()=>({width:1024,height:896,getContext:()=>ctx}),createElementNS(){return{addEventListener(){},removeAttribute(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
try{
 const {createHarvestTown}=await server.ssrLoadModule('/assets/drone/harvest-town.js'),{planRegionalFeatures}=await server.ssrLoadModule('/assets/drone/regional-feature-stream.js');
 const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),scene=new T.Scene(),terrain=createContinentalTerrain(scene,{profile,tier:'low'});
 const existing=planRegionalFeatures(SITE,profile,{tier:'low',hasTileAt:()=>true,nearObstacles:()=>[]});
 const plan=surveyHarvestTown(profile,existing.occupied);assert(plan&&plan.houses.length===44&&plan.houses.slice(0,14).every(h=>!h.id.includes('-home-')),'retained market and added separate residential houses');assert(existing.cottages.length===14&&existing.fields.length===2);
 const town=createHarvestTown(scene,{profile,tier:'low',physicalTileAt:terrain.physicalTileAt,occupied:existing.occupied});
 const decorated={...profile,harvestBaseProfile:profile,capitalDevelopmentNear:(x,z,r)=>!!profile.capitalDevelopmentNear?.(x,z,r)||town.developmentNear(x,z,r),continentalRoadNear:(x,z,r)=>!!profile.continentalRoadNear?.(x,z,r)||town.roadNear(x,z,r)};
 const after=planRegionalFeatures(SITE,decorated,{tier:'low',hasTileAt:()=>true,nearObstacles:()=>[]});assert.deepEqual(after.occupied,existing.occupied,'profile wrapper preserves exact old Harvest sites');assert.deepEqual(after.paths,existing.paths);
 town.update(HARVEST_TOWN);assert(!town.stats.loaded);for(let i=0;i<55;i++)terrain.update(HARVEST_TOWN,{frameToken:i});town.update(HARVEST_TOWN);assert(await town.ready);assert.equal(town.stats.frontages,44);assert.equal(town.stats.props,6);
 const road=scene.getObjectByName('Harvest two-loop arterial pavement'),floors=[];terrain.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')floors.push(o)});scene.updateMatrixWorld(true);
 let probes=0,maxError=0,minGap=Infinity,maxGap=0,metres=0;const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 for(const r of plan.roads){for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz);metres+=n;for(const f of [-.7,0,.7]){
  const x=a.x+dz/n*r.width/2*f,z=a.z-dx/n*r.width/2*f,p=town.sample(x,z);assert(p&&p.kind==='road');assert(!profile.waterAt(x,z,.34));assert(!town.nearObstacles(x,z,.7).length,'no road encroachment');ray.set(new T.Vector3(x,p.y+3,z),down);const hit=ray.intersectObject(road,false)[0],base=ray.intersectObjects(floors,false)[0];assert(hit&&base);maxError=Math.max(maxError,Math.abs(hit.point.y-p.y));minGap=Math.min(minGap,hit.point.y-base.point.y);maxGap=Math.max(maxGap,hit.point.y-base.point.y);probes++;
 }}}
 assert(minGap>0&&maxGap<.22&&maxError<.04);
 const surface=(x,z,y)=>{const p=town.sample(x,z);return p&&(!Number.isFinite(y)||Math.abs(p.y-y)<.42)?p:null;},near=p=>town.nearObstacles(p.x,p.z,8);
 // Real manual controller continuously drives both loops and connector.
 const ang=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 const paths=plan.roads;function rotateAt(path,z){const pts=path.points.slice(0,-1),i=pts.findIndex(p=>Math.abs(p.x-SITE.x)<.01&&Math.abs(p.z-(SITE.z+z))<.01);assert(i>=0);return [...pts.slice(i),...pts.slice(0,i),pts[i]];}
 const townLoop=paths[1].points, villageLoop=paths[0].points;
 function drive(pts){const a=pts[0],b=pts[1],yaw=Math.atan2(a.x-b.x,a.z-b.z),s=safeGroundSpawn({...a,y:town.sample(a.x,a.z).y,yaw,exact:true},'car',{surfaceAt:surface,staticBoxes:near(a)});assert(s);let i=1,moved=0,blocked=0,frames=0;
  for(;frames<6500;frames++){while(i<pts.length-1&&Math.hypot(s.x-pts[i].x,s.z-pts[i].z)<2.2)i++;const p=pts[i],d=Math.hypot(s.x-p.x,s.z-p.z);if(i===pts.length-1&&d<1.7)break;const want=Math.atan2(s.x-p.x,s.z-p.z),delta=ang(want,s.yaw),before={...s};advanceGroundRide(s,{forward:Math.abs(delta)>.5?.35:.65,turn:Math.max(-1,Math.min(1,delta*2.5))},.1,{mode:'car',surfaceAt:surface,nearestRoad:town.nearestRoad,staticBoxes:near(s),traffic:[],now:frames*.1,onRule:r=>{if(r==='surface'||r==='step')blocked++}});moved+=Math.hypot(s.x-before.x,s.z-before.z);}
  assert(i===pts.length-1&&Math.hypot(s.x-pts.at(-1).x,s.z-pts.at(-1).z)<1.8);assert(!s.rideCollision);return{moved,frames,blocked};
 }
 const routes=[drive(townLoop),drive(villageLoop),drive(paths[2].points),drive(paths[3].points),drive(paths[4].points),drive(paths[5].points),drive(paths[6].points),drive(paths[7].points)];
 // Join the real two loops without resetting player state or teleporting.
 const joined=[];const w=(x,z)=>({x:SITE.x+x,z:SITE.z+z});
 for(let x=25;x>=3;x-=.5)joined.push(w(x,-35));
 for(let i=1;i<=12;i++){const a=Math.PI/2+i*Math.PI/24;joined.push(w(3+3*Math.cos(a),-38+3*Math.sin(a)));}
 for(let z=-38.5;z>=-56;z-=.5)joined.push(w(0,z));
 for(let i=1;i<=16;i++){const a=Math.PI+i*Math.PI/32;joined.push(w(4+4*Math.cos(a),-56+4*Math.sin(a)));}
 const loopIndex=townLoop.findIndex(p=>p.x>=SITE.x+4&&Math.abs(p.z-(SITE.z-60))<.001);assert(loopIndex>=0);
 joined.push(...townLoop.slice(loopIndex),...townLoop.slice(1,loopIndex+1));
 routes.push(drive(joined));
 // Continuously drive market north edge -> west connector -> full third loop.
 const linked=[];for(let x=-5;x>=-25;x-=.5)linked.push(w(x,-142));
 for(let i=1;i<=16;i++){const a=Math.PI/2+i*Math.PI/32;linked.push(w(-25+4*Math.cos(a),-146+4*Math.sin(a)));}
 for(let z=-146.5;z>=-162;z-=.5)linked.push(w(-29,z));
 for(let i=1;i<=16;i++){const a=Math.PI+i*Math.PI/32;linked.push(w(-25+4*Math.cos(a),-162+4*Math.sin(a)));}
 const third=paths[3].points,j3=third.findIndex(p=>p.x>=SITE.x-24.5&&p.x<=SITE.x-23.4&&Math.abs(p.z-(SITE.z-166))<.001);assert(j3>0);linked.push(...third.slice(j3),...third.slice(1,j3+1));
 routes.push(drive(linked));assert(routes.every(r=>r.blocked===0));
 const floor=(x,z,opts)=>town.sample(x,z)||profile.surfaceAt(x,z,opts),start={x:SITE.x,z:SITE.z,y:profile.heightAt(SITE.x,SITE.z)+.025,yaw:0,vx:0,vz:0};
 let p={...start};for(let i=0;i<330;i++){advanceWalk(p,{forward:1},.1,town.nearObstacles(p.x,p.z,5),floor);assert(pedestrianClear(p,town.nearObstacles(p.x,p.z,4)));}
 assert(p.z<SITE.z-80&&p.z>SITE.z-99,'walk connected old village to market square');const walk=Math.hypot(p.x-start.x,p.z-start.z);
 let north={x:SITE.x,z:SITE.z-139,y:town.sample(SITE.x,SITE.z-139).y,yaw:0,vx:0,vz:0};const startNorth={...north};for(let i=0;i<460;i++){advanceWalk(north,{forward:1},.1,town.nearObstacles(north.x,north.z,5),floor);assert(pedestrianClear(north,town.nearObstacles(north.x,north.z,4)));}const northWalk=Math.hypot(north.x-startNorth.x,north.z-startNorth.z);assert(northWalk>120&&north.z<SITE.z-260,'walk market to new residential green and beyond continuously');
 console.log(JSON.stringify({northWalk,houses:town.stats.frontages,props:town.stats.props,roadMetres:metres,probes,maxError,minGap,maxGap,routes,walk,stats:town.stats}));
 town.dispose();terrain.dispose();assert(!town.root.parent);
}finally{await server.close()}
