import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const cv=()=>{const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}};
globalThis.document={createElement(tag){return tag==='canvas'?cv():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz')));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');const [{buildScene},{projects},ped,boats,{createColliderQuery},ride]=await Promise.all(['scene','projects','pedestrian','boat-runtime','spatial-colliders','manual-traffic'].map(load));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})])),logo=new T.Texture(),m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache:cache});
 const v=m.villa;assert(v,'actual surveyed coastal villa must mount');const s=v.site,t=m.terrainProfile;
 console.log(JSON.stringify({villa:[s.x,s.y,s.z],gate:s.gate,dock:s.berth,moored:s.moored,approach:s.access.length,finish:s.access.at(-1),solids:v.solids.length}));
 assert(await v.vegetation.ready,'coastal palm asset ready');assert(await v.loadMoored(),'actual static large yacht mounted');
 const floor=(x,z,opts={})=>v.walkSurface(x,z,opts)??ped.resolvePedestrianFloor(x,z,opts,{terrain:t,roadSurface:m.cityLife.roadSurface});
 const pool=v.solids.find(b=>b.id==='villa-decorative-plunge-pool');assert(pool&&pool.maxZ<s.z-2.6&&pool.minZ>s.bounds.minZ&&pool.minX>s.bounds.minX&&pool.maxX<s.bounds.maxX,'small pool stays inside lot off dock path');
 assert(!t.waterAt((pool.minX+pool.maxX)/2,(pool.minZ+pool.maxZ)/2),'decorative pool does not modify geography/boat navigation');
 assert.equal(s.parking.length,10);assert.equal(new Set(s.parking.map(p=>p.id)).size,10);assert.equal(v.parkedCars.length,3);
 assert.equal(v.yacht.dimensions.pilotable,false);assert(s.minYachtDepth>.9);
 for(const p of s.parking){assert(p.w>=ride.groundShape('car').w+.65&&p.l>=ride.groundShape('car').l+.80);const f=v.vehicleSurface(s.x+p.x,s.z+p.z,{priorY:s.y+.12});assert(f&&f.kind==='plaza');}
 assert.equal(s.bounds.maxX-s.bounds.minX,45);assert.equal(s.bounds.maxZ-s.bounds.minZ,24);
 assert(t.seaSigned(s.bounds.minX,s.bounds.maxZ)>=12);
 const probe={x:s.x+6,y:3,z:s.z};v.setTier('high');v.update(probe,2,'sunset');assert(v.warmLights.filter(l=>l.visible).length===3&&v.warmLights.every(l=>!l.castShadow));
 v.setTier('medium');v.update(probe,2,'night');assert.equal(v.warmLights.filter(l=>l.visible).length,1);
 v.setTier('low');v.update(probe,2,'night');assert.equal(v.warmLights.filter(l=>l.visible).length,0);v.setTier('high');v.update(probe,2,'day');assert.equal(v.warmLights.filter(l=>l.visible).length,0);v.setTier('low');
 const spatial=createColliderQuery({projectBatch:ped.prepareWalkObstacles});spatial.sync(m.colliders);
 const obstacleAt=(a,b)=>spatial.movement(a,b,1.0);
 let walkSamples=0;
 for(let i=1;i<s.access.length;i++){const a=s.access[i-1],b=s.access[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.2);for(let k=0;k<=n;k++){const x=a.x+(b.x-a.x)*k/n,z=a.z+(b.z-a.z)*k/n,f=floor(x,z,{priorY:t.heightAt(x,z)+.025});assert(f,'approach floor');if(!ped.pedestrianClear({x,z,y:f.y+.025},spatial.near(x,z,.8))){console.log('blocked',x,z,f,spatial.near(x,z,.8).filter(b=>!ped.pedestrianClear({x,z,y:f.y+.025},[b])));throw Error('approach blocked')}walkSamples++}}
 // Enter on foot from outside the gated driveway, walk through the open house,
 // pass out the rear door, then traverse the genuine private dock.
 const begin={x:s.drivewayRamp.x1+.1,z:s.z},start=floor(begin.x,begin.z,{});assert(start);let walker={...begin,y:start.y+.025,yaw:Math.PI/2,vx:0,vz:0,walking:true,rideMode:'walk'};
 let reached=false;for(let i=0;i<750;i++){const next={x:walker.x-.42,z:walker.z};ped.advanceWalk(walker,{forward:1},.10,obstacleAt(walker,next),floor);if(walker.x<s.pier.minX+.65){reached=true;break}}
 assert(reached,'walk gate→living room→rear terrace→pier: '+JSON.stringify(walker));
 // Validate actual staircase. Walk up its 17 physical treads from lower floor.
 walker={x:s.x-13.89,z:s.z+6.1,y:s.y+.145,yaw:-Math.PI/2,vx:0,vz:0,walking:true};
 for(let i=0;i<65;i++){ped.advanceWalk(walker,{forward:1},.07,obstacleAt(walker,{x:walker.x+.35,z:walker.z}),floor);if(walker.x>s.x-6.05)break}
 assert(walker.y>s.y+3.3&&walker.x>s.x-6.5,'actual stair reached middle storey '+JSON.stringify(walker));
 walker={x:s.x-5.90,z:s.z-6.1,y:s.y+3.495,yaw:Math.PI/2,vx:0,vz:0,walking:true};
 for(let i=0;i<65;i++){ped.advanceWalk(walker,{forward:1},.07,obstacleAt(walker,{x:walker.x-.35,z:walker.z}),floor);if(walker.x<s.x-13.75)break}
 assert(walker.y>s.y+6.6&&walker.x<s.x-13.25,'actual stair reached third storey '+JSON.stringify(walker));
 const roof=floor(s.x-9,s.z,{spawnFromY:s.y+14});assert.equal(roof.kind,'villa roof');assert(Math.abs(roof.y-s.y-10.14)<.001,'airborne entry remains on actual roof');
 const visitor={x:s.x-7.2,y:s.y+.145,z:s.z,yaw:Math.PI/2,walking:true,rideMode:'walk'};
 for(let i=0;i<5;i++)m.cityLife.update(visitor,i*.12,{quality:'low',heightAboveGround:0,npcBudget:10});
 const goldie=m.cityLife.goldie;await goldie.userData.character.load();
 assert(goldie.visible&&Math.hypot(goldie.position.x-visitor.x,goldie.position.z-visitor.z)<1.9,'Goldie shares real living room floor');
 assert(Math.abs(goldie.position.y-s.y-.12)<.07,'Goldie paws not inside base slab');
 // Real ground-car source query, body collision, wheel contact, and
 // entrance ramp. Each empty bay is traversed with genuine throttle.
 const surfaceAt=(x,z,y)=>ride.resolveGroundRideSurface(x,z,y,{surface:m.cityLife.roadSurface,terrain:t,authored:v.vehicleSurface});
 const ground=ride.groundShape('car'),block=(p)=>spatial.near(p.x,p.z,7);
 function driveLine(start,goal,yaw){const q=ride.safeGroundSpawn({...start,yaw,exact:true},'car',{surfaceAt,staticBoxes:block(start)});assert(q,'actual car spawn '+JSON.stringify(start));let n=0;
  while(Math.hypot(q.x-goal.x,q.z-goal.z)>.18&&n++<220){ride.advanceGroundRide(q,{forward:.28},.075,{mode:'car',surfaceAt,staticBoxes:block(q),onImpact:e=>console.log('car wall',e.wall?.bounds)});if(q.rideCollision)throw Error('car collision '+JSON.stringify(q))}
  assert(Math.hypot(q.x-goal.x,q.z-goal.z)<.32,'real car line '+JSON.stringify(q));return q
 }
 const {ORGANIC_CITY,planNearest}=await server.ssrLoadModule('/assets/drone/planning/organic-plan.js');
 const endpoint=s.access.at(-1),near=ORGANIC_CITY.roads.filter(r=>r.kind==='local'&&!r.grade&&!r.authored).map(r=>planNearest(endpoint,r)).sort((a,b)=>a.distance-b.distance)[0];
 const routePoints=[{x:near.x,z:near.z},...s.access.slice().reverse(),{x:s.x+17,z:s.z}],arc=[0];
 for(let i=1;i<routePoints.length;i++)arc.push(arc.at(-1)+Math.hypot(routePoints[i].x-routePoints[i-1].x,routePoints[i].z-routePoints[i-1].z));
 function pt(d){let i=1;while(i<arc.length-1&&arc[i]<d)i++;const f=Math.min(1,Math.max(0,(d-arc[i-1])/(arc[i]-arc[i-1]||1))),a=routePoints[i-1],b=routePoints[i];return{x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f}}
 const carStart={...routePoints[0],y:near.y,yaw:Math.atan2(near.x-endpoint.x,near.z-endpoint.z),exact:true};
 const q=ride.safeGroundSpawn(carStart,'car',{surfaceAt,staticBoxes:block(carStart)});assert(q,'actual local road driveway start');
 let progress=0,stalled=0,nearDist=Infinity;
 for(let i=0;i<2000&&progress<arc.at(-1)-.65;i++){
  let best=Infinity,along=progress;for(let d=Math.max(0,progress-1);d<=Math.min(arc.at(-1),progress+3);d+=.1){const p=pt(d),dist=Math.hypot(q.x-p.x,q.z-p.z);if(dist<best){best=dist;along=d}}progress=Math.max(progress,along);nearDist=best;
  const aim=pt(Math.min(progress+2.2,arc.at(-1))),a=Math.atan2(q.x-aim.x,q.z-aim.z),error=Math.atan2(Math.sin(a-q.yaw),Math.cos(a-q.yaw)),last={x:q.x,z:q.z};
  ride.advanceGroundRide(q,{forward:.25,turn:Math.min(1,Math.max(-1,error*2.8))},.075,{mode:'car',surfaceAt,staticBoxes:block(q),onImpact:e=>console.log('approach car wall',e.wall?.bounds)});
  assert(!q.rideCollision,'real local road approach hit '+JSON.stringify(q));
  if(Math.hypot(q.x-last.x,q.z-last.z)<.002)stalled++;else stalled=0;
  assert(stalled<50,'real local road approach stalled '+JSON.stringify({q,progress,nearDist}));
 }
 assert(progress>=arc.at(-1)-.65,'real local road to mansion approach failed '+JSON.stringify({q,progress,total:arc.at(-1)}));
 console.log('actual continuous street→mansion route car metres',arc.at(-1));
 const outside={x:s.drivewayRamp.x1+2,z:s.z};driveLine({...outside,y:t.heightAt(outside.x,outside.z)},{x:s.x+17,z:s.z},Math.PI/2);
 let parked=0;for(const p of s.parking.filter(p=>!v.parkedCars.some(c=>c.space.id===p.id))){driveLine({x:s.x+p.x,z:s.z,y:s.y+.12},{x:s.x+p.x,z:s.z+p.z},p.yaw);parked++}assert.equal(parked,7);
 const runtime=boats.createBoatRuntime(m,{tier:'low',queryBoxes:b=>spatial.rect(b.minX,b.minZ,b.maxX,b.maxZ)});assert(await runtime.ready);assert(runtime.berths.length===2);
 assert(runtime.nav.inspect(s.berth.boat).ok,'villa guest berth is physically deep/open');assert(runtime.nav.inspect(s.moored).why==='solid','parked private boat collision registered');
 const initial=runtime.layout.boat,boarded=runtime.board({...runtime.layout.walk,walking:true});assert(boarded);
 const route=[initial,...runtime.layout.route.slice(1,6).map(p=>({x:p[0],z:p[1],yaw:Math.PI/2})),{x:s.berth.boat.x-10,z:s.berth.boat.z,yaw:Math.PI/2},s.berth.boat];
 let minDepth=Infinity,sweepSteps=0;
 for(let i=1;i<route.length;i++){const from=route[i-1],to=route[i],q=runtime.nav.sweep(from,to);assert(q.ok,'coastal route '+i+': '+JSON.stringify(q.blocked));minDepth=Math.min(minDepth,q.minDepth);sweepSteps+=q.steps}
 const state={...boarded,...s.berth.boat,speed:0,vx:0,vz:0};runtime.advance(state,{throttle:0,turn:0},.001,0);const ashore=runtime.disembark(state,floor);assert(ashore?.walking&&Math.abs(ashore.x-s.berth.walk.x)<.01);
 assert(runtime.board(ashore),'second boarding from guest berth works');
 console.log(JSON.stringify({walkSamples,walkedThrough:true,poolDetached:true,parkingBays:10,occupiedBays:3,drivenEmptyBays:parked,driveRamp:true,boundedLights:true,upperStorey:true,thirdStorey:true,yachtDepth:s.minYachtDepth,goldieInside:true,marinaToVillaSweptSteps:sweepSteps,minDepth,guestBerth:'board/disembark',parkedBoat:'solid',coreDistricts:m.cityLife.groups.size}));
 runtime.dispose();m.dispose();textures.forEach(t=>t.dispose());logo.dispose();
}finally{await server.close()}
