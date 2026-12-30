import {createSylvanEastRail} from '../assets/drone/sylvan-east-rail.js';
import assert from 'node:assert/strict';import * as T from 'three';import {createServer} from 'vite';import {setupWestRail} from './west-foothill-rail-fixture.js';import {createWestFoothillRail} from '../assets/drone/west-foothill-rail.js';import {createWestRidgeRail} from '../assets/drone/west-ridge-rail.js';import {combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';import {createCountryCorridor} from '../assets/drone/country-corridor.js';import {createSylvanWestbankRoad} from '../assets/drone/sylvan-westbank-road.js';import {createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});try{const {planWestRidgeMarket}=await server.ssrLoadModule('/assets/drone/west-ridge-market.js'),f=setupWestRail(),oldRail=createWestFoothillRail(f.scene,f.opts),old=combineRegionalShuttles(f.ra,oldRail),market=planWestRidgeMarket(f.west),profile=market.profile,roadSample=(x,z)=>market.sample(x,z)||f.opts.roadSample(x,z),rail=createWestRidgeRail(f.scene,{...f.opts,profile,roadSample,existingShuttle:old,westCorridor:f.west,westMarket:market});assert(rail);let network=combineRegionalShuttles(old,rail),{scene}=f,west=createCountryCorridor(scene,{plan:f.west}),road=createSylvanWestbankRoad(scene,{base:profile,market,existingWest:f.west,railReserve:(x,z,r)=>network.reserve(x,z,r),oldSolids:market.solids});assert(road,'surveyed route + bridge');const eastBankRail=createSylvanEastRail(scene,{profile:road.profile,roadSample:(x,z)=>road.sample(x,z)||roadSample(x,z),sylvanRoad:road,westMarket:market,westCorridor:f.west,existingShuttle:network,solidBounds:market.solids});assert(eastBankRail,'Sylvan rail exists');network=combineRegionalShuttles(network,eastBankRail);

const {planSylvanRiverside}=await server.ssrLoadModule('/assets/drone/sylvan-riverbank-town.js');const village=planSylvanRiverside(road.profile,road,{railReserve:(x,z,r)=>network.reserve(x,z,r)});console.log('town',village?.stats);assert(village);assert.equal(village.homes.length,21);assert.equal(village.stats.roadLength,380);assert.equal(village.stats.innerJunctions,2);console.log('combined plan rail',eastBankRail.plan.length);
const surfaceAt=(x,z)=>village.sample(x,z)||road.sample(x,z)||null;
const {planSylvanTraffic,createRegionalTraffic}=await import('../assets/drone/regional-traffic.js');
const sample=(x,z)=>[village.sample(x,z),road.sample(x,z)].filter(Boolean).sort((a,b)=>b.y-a.y)[0]||null;
const underRoad=(x,z)=>[village.sample(x,z),road.sample(x,z)].filter(q=>q?.kind==='road').sort((a,b)=>b.y-a.y)[0]||null;
const paths=planSylvanTraffic({sylvanTown:village,sylvanRoad:road,sample,underRoad});
console.log('PHYSICAL SYLVAN ROUTES',paths.map(p=>({id:p.id,length:p.length,variants:p.variants,probes:p.probes})));
assert.equal(paths.length,4);assert(paths.every(p=>p.closed&&p.variants.length===3));
 // Independently raycast the exact triangles used to render the town and the
 // actual streamed highway mesh, including both highway connection ramps.
 const centre={x:-23100,z:-8065,y:village.grade(-23100,-8065)+2,rideMode:'drone'};
 road.update(centre);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(village.parts.road.flatMap(([a,b,c])=>((b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>=0?[a,b,c]:[a,c,b]).flatMap(p=>[p.x-centre.x,p.y,p.z-centre.z])),3));
 const mesh=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide}));mesh.position.set(centre.x,0,centre.z);mesh.userData.trafficRoadSurface=true;scene.add(mesh);scene.updateMatrixWorld(true);
 const sampler=createRoadSurfaceSampler(scene);
 let meshProbes=0,maxDelta=0;
 for(const r of paths)for(const p of r.points){const v=sample(p.x,p.z);assert.equal(v?.kind,'road');const actual=sampler.sample(p.x,p.z,v.y);assert(Number.isFinite(actual));maxDelta=Math.max(maxDelta,Math.abs(actual-v.y));meshProbes++;}
 assert(maxDelta<.005);
 // Verify straight street opposing lane centres stay at the left-hand offset.
 for(const r of paths){const p=r.points.find(q=>Math.abs(q.x+23100)<.5&&Math.abs(q.z+8044)<3);if(p)assert(Math.abs(Math.abs(p.z+8044)-1.8)<.05);}
 const town={...village,stats:{...village.stats,loaded:true}};
 const obstacles=(x,z,r)=>village.solids.filter(b=>x+r>b.minX&&x-r<b.maxX&&z+r>b.minZ&&z-r<b.maxZ);
 const fakeVisuals=()=>({proxy:()=>new T.Group(),closeModel:async()=>null,dispose(){}});
 const layer=createRegionalTraffic(scene,{highway:west,sylvanTown:town,sylvanRoad:road,sample,tier:'high',nearObstacles:obstacles,visualFactory:fakeVisuals});
 const overlap=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ&&a.minY<b.maxY&&a.maxY>b.minY;
 let time=0,peak=0,moving=0,pairs=0,solidChecks=0,service=new Set(),travel=new Map(),previous=new Map();
 for(let i=0;i<2000;i++){
  layer.update(centre,time+=.1,{heightAboveGround:2});
  const actors=layer.snapshot();assert(actors.length<=8);peak=Math.max(peak,actors.length);
  for(let j=0;j<actors.length;j++){
   const a=actors[j];service.add(a.route);assert(a.pose.contact);const y=sampler.sample(a.pose.x,a.pose.z,a.pose.roadY);assert(Number.isFinite(y)&&Math.abs(y-a.pose.roadY)<.005);
   if(a.speed>.1)moving++;
   for(const b of actors.slice(j+1)){assert(!overlap(a.box,b.box));pairs++;}
   for(const b of village.solids){assert(!overlap(a.box,b));solidChecks++;}
   if(previous.has(a.id)){const {actor:b,frame}=previous.get(a.id);if(frame===i-1)travel.set(a.id,(travel.get(a.id)||0)+Math.hypot(a.pose.x-b.pose.x,a.pose.z-b.pose.z));}previous.set(a.id,{actor:a,frame:i});
  }
 }
 assert.equal(layer.routes.length,4);assert(peak===4&&moving>100);assert.equal(service.size,4);assert(Math.max(...travel.values())>340);
 // Stationary manual car on the opposing lane must not become an invisible
 // roadblock. Select a real straight-route moving actor and put the manual
 // car on the opposite lane's surveyed centre, ahead of it (3.6m lateral).
 let adjacent;
 for(let i=0;i<700&&!adjacent;i++){
  layer.update(centre,time+=.1,{heightAboveGround:2});
  adjacent=layer.snapshot().find(a=>a.speed>2&&a.pose.x>-23130&&a.pose.x<-23070&&Math.abs(Math.cos(a.pose.yaw))<.001&&(Math.abs(Math.abs(a.pose.z+8090)-1.8)<.02||Math.abs(Math.abs(a.pose.z+8044)-1.8)<.02));
 }
 assert(adjacent);
 const q0=adjacent.pose,forward={x:-Math.sin(q0.yaw),z:-Math.cos(q0.yaw)},right={x:Math.cos(q0.yaw),z:-Math.sin(q0.yaw)};
 const car={x:q0.x+forward.x*9+right.x*3.6,z:q0.z+forward.z*9+right.z*3.6,y:sample(q0.x,q0.z).y+.1,yaw:q0.yaw+Math.PI,rideMode:'car'};
 assert.equal(sample(car.x,car.z)?.kind,'road');
 let passed=false;
 for(let i=0;i<150;i++){
  layer.update(car,time+=.1,{heightAboveGround:0});const actor=layer.snapshot().find(a=>a.id===adjacent.id);if(!actor)break;
  const ahead=(actor.pose.x-car.x)*forward.x+(actor.pose.z-car.z)*forward.z;
  if(ahead>4){passed=true;break;}
  assert(!overlap(actor.box,{minX:car.x-2.325,maxX:car.x+2.325,minZ:car.z-1.075,maxZ:car.z+1.075,minY:car.y-.1,maxY:car.y+1.55}));
 }
 assert(passed,'oncoming traffic passed adjacent stationary manual car');
 // A real near rear bumper must not freeze the NPC in place. Stay in the
 // same lane with a small but positive physical gap and allow it to pull away.
 let rear;
 for(let i=0;i<700&&!rear;i++){
  layer.update(centre,time+=.1,{heightAboveGround:2});
  rear=layer.snapshot().find(a=>a.speed>2&&a.pose.x>-23130&&a.pose.x<-23070&&Math.abs(Math.cos(a.pose.yaw))<.001);
 }
 assert(rear);
 const rearDir=-Math.sin(rear.pose.yaw),rearGap=(rear.box.maxX-rear.box.minX)/2+2.325+.12;
 const following={x:rear.pose.x-rearDir*rearGap,z:rear.pose.z,y:rear.pose.roadY+.1,yaw:rear.pose.yaw,rideMode:'car'};
 let departed=false;
 for(let i=0;i<100;i++){
  layer.update(following,time+=.1,{heightAboveGround:0});const actor=layer.snapshot().find(a=>a.id===rear.id);if(!actor)break;
  assert(!overlap(actor.box,{minX:following.x-2.325,maxX:following.x+2.325,minZ:following.z-1.075,maxZ:following.z+1.075,minY:following.y-.1,maxY:following.y+1.55}));
  if((actor.pose.x-rear.pose.x)*rearDir>2){departed=true;break;}
 }
 assert(departed,'NPC safely opened a short rear-bumper gap');
 for(let i=0;i<70;i++)layer.update(centre,time+=.1,{heightAboveGround:2});
 // Freeze a moving lane with a virtual nearby pedestrian: same physics bounds
 // contract that the actual regional NPC system uses.
 const selected=layer.snapshot().find(a=>a.speed>.1);assert(selected);
 const p={x:selected.pose.x-Math.sin(selected.pose.yaw)*4,z:selected.pose.z-Math.cos(selected.pose.yaw)*4,rideMode:'walk',y:selected.pose.y};
 let stopped=false;for(let i=0;i<30;i++){layer.update(p,time+=.1,{heightAboveGround:0});const a=layer.snapshot().find(a=>a.id===selected.id);if(a){stopped ||=a.speed===0;assert(!overlap(a.box,{minX:p.x-.3,maxX:p.x+.3,minZ:p.z-.3,maxZ:p.z+.3,minY:p.y,maxY:p.y+1.7}));}}
 assert(stopped);
 layer.update(centre,time+=.1,{quality:'low',heightAboveGround:2,force:true});assert(layer.stats.active<=2);
 town.stats.loaded=false;layer.update(centre,time+=.1,{force:true});assert.equal(layer.stats.active,0);
 layer.dispose();assert.equal(layer.root.parent,null);console.log(JSON.stringify({meshProbes,maxDelta,peak,moving,pairs,solidChecks,service:[...service],maxTravel:Math.max(...travel.values()),passed,departed,stopped}));
 mesh.removeFromParent();geo.dispose();mesh.material.dispose();west.dispose();road.dispose();network.dispose();
}finally{await server.close()}
