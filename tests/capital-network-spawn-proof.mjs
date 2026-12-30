import assert from 'node:assert/strict';import * as T from 'three';import {createServer} from 'vite';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {resolveGroundRideSurface,safeGroundSpawn,advanceGroundRide} from '../assets/drone/manual-traffic.js';
import {resolveLandingTarget} from '../assets/drone/free-landing.js';
import {highestRegionalSurface,matchRegionalRideSurface,regionalAirSpawnHint} from '../assets/drone/regional-travel-surface.js';
import {planCapitalRoadsidePolish} from '../assets/drone/capital-roadside-polish.js';
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {planCapitalArchitecture}=await server.ssrLoadModule('/assets/drone/capital-architecture.js');
 const base=createOrganicTerrainProfile(ORGANIC_CITY),scene=new T.Scene(),orig=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true}),highway=createContinentalHighway(scene,{terrain:createContinentalProfile(base,{capitalGround:orig.ground,capitalGrid:orig.stats.grid}),groundMesh:orig.ground}),e=createCapitalNetwork(scene,{highway}),arch=planCapitalArchitecture(e.plots,e.profile),rs=planCapitalRoadsidePolish(e,arch),t=e.profile;
 const origSurface=t.surfaceAt,origGround=t.groundMaterialAt;
 t.surfaceAt=(x,z,opts={})=>{const r=rs.sample(x,z),b=origSurface(x,z,opts);if(r&&(!b||b.kind==='ground'||r.y>=b.y))return !Number.isFinite(opts.priorY)||Math.abs(opts.priorY-r.y)<.75?r:null;return b};
 t.groundMaterialAt=(x,z)=>rs.sample(x,z)?.material??origGround(x,z);
 const boxes=[...arch.colliders,...rs.solids],top=(x,z)=>highestRegionalSurface(e.sample(x,z),highway.sample(x,z),rs.sample(x,z));
 const ground=(x,z,y,mode)=>{const q=top(x,z);return q?matchRegionalRideSurface(q,y):resolveGroundRideSurface(x,z,y,{terrain:t,mode})};
 let refusedBelow=0,topSpawn=0,topRefused=0,roadSpawn=0,landingOK=0,landingRefused=0;
 for(const ramp of rs.ramps)for(let i=2;i<ramp.rows.length-2;i++){
  const p=ramp.rows[i][2],deck=top(p.x,p.z);assert(deck);const low=t.heightAt(p.x,p.z);
  if(deck.y-low>.42+1e-6){assert.equal(ground(p.x,p.z,low,'jeep'),null);refusedBelow++;}
  const hint=regionalAirSpawnHint(deck,deck.y+8,low);assert.equal(hint,deck.y);
  for(const mode of ['car','bike','cycle','jeep','dirtbike']){
   const surfaceAt=(x,z,y)=>ground(x,z,y,mode),start={x:p.x,z:p.z,y:hint,yaw:0,exact:true},s=safeGroundSpawn(start,mode,{surfaceAt,staticBoxes:boxes});
   if(s){topSpawn++;assert(s.y>=deck.y-.19,JSON.stringify({mode,ramp:ramp.id,p,s,deck}));}else topRefused++;
  }
 }
 const x=54,z=-1111.9495405593195,deck=top(x,z),low=t.heightAt(x,z);assert(deck.y-low>.42);assert.equal(ground(x,z,low,'jeep'),null);assert.equal(regionalAirSpawnHint(deck,deck.y+8,low),deck.y);
 for(const mode of ['car','bike','cycle','jeep','dirtbike']){
  for(const [dx,dz] of [[78,-1214],[300,-1190]]){const q=top(dx,dz);assert(q.kind==='road');const s=safeGroundSpawn({x:dx,z:dz,y:regionalAirSpawnHint(q,q.y+5,t.heightAt(dx,dz)),yaw:-Math.PI/2,exact:true},mode,{surfaceAt:(x,z,y)=>ground(x,z,y,mode),staticBoxes:boxes});assert(s&&Math.abs(s.y-q.y-.1)<.12,mode);roadSpawn++;}
 }
 for(const ramp of rs.ramps)for(let i=2;i<ramp.rows.length-2;i+=2){const p=ramp.rows[i][2],h=top(p.x,p.z).y;const hit=resolveLandingTarget({x:p.x,z:p.z,y:h+8},{terrain:t,staticBoxes:boxes});if(hit){assert(hit.surfaceY>=h-.001);landingOK++;}else landingRefused++;}
 for(const q of rs.lamps)assert.equal(resolveLandingTarget({x:q.x,z:q.z,y:t.heightAt(q.x,q.z)+12},{terrain:t,staticBoxes:boxes}),null);
 assert(refusedBelow>100&&topSpawn>0&&topRefused>0&&roadSpawn===10&&landingOK>100&&landingRefused>0);
 // Full manual ride controller with real original architecture bounds and
 // roadside colliders included; no vehicle or building overlap is hidden.
 const east=e.plans[1],perimeter=east.paths[0],cross=east.paths[1];
 const arc=(cx,cz,r,first,last)=>Array.from({length:14},(_,i)=>{const a=first+(last-first)*i/13;return{x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r,slow:true}});
 function drive(start,targets,mode){
  const surfaceAt=(x,z,y)=>ground(x,z,y,mode),p=top(start.x,start.z);
  let s=safeGroundSpawn({...start,y:p.y,exact:true},mode,{surfaceAt,staticBoxes:boxes});assert(s);
  let now=0,n=0,hits=0,distance=0;
  while(now<220&&n<targets.length){
   const q=targets[n],dist=Math.hypot(q.x-s.x,q.z-s.z);if(dist<1.4){n++;continue}
   const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),old={x:s.x,z:s.z};
   const throttle=q.slow?(s.groundSpeed>2.8?-.25:.43):Math.abs(angle)>.32?.45:1;
   const staticBoxes=boxes.filter(b=>b.minX<s.x+18&&b.maxX>s.x-18&&b.minZ<s.z+18&&b.maxZ>s.z-18);
   advanceGroundRide(s,{forward:throttle,turn:Math.max(-1,Math.min(1,angle*2.8))},1/60,{mode,surfaceAt,nearestRoad:p=>e.nearestRoad(p),staticBoxes,now});
   now+=1/60;distance+=Math.hypot(s.x-old.x,s.z-old.z);if(s.rideCollision)hits++;
  }
  assert.equal(n,targets.length,JSON.stringify({mode,x:s.x,z:s.z,next:targets[n],hits}));assert.equal(hits,0);return{mode,seconds:now,waypoints:n,distance,collisions:hits};
 }
 const loopTargets=[{x:232,z:-1194,slow:true},...arc(237,-1195,5,Math.PI,Math.PI/2),...perimeter.filter(p=>p.d>6&&p.d<perimeter.at(-1).d-6),...arc(237,-1125,5,-Math.PI/2,-Math.PI),{x:232,z:-1124,slow:true}];
 const crossTargets=[{x:328,z:-1190,slow:true},...arc(331,-1185,5,-Math.PI/2,0),...cross.filter(p=>p.d>6&&p.d<cross.at(-1).d-6),...arc(331,-1135,5,0,Math.PI/2),{x:316,z:-1130,slow:true}];
 const drives=[];
 for(const mode of ['car','bike','cycle','jeep','dirtbike']){
  drives.push(drive({x:232,z:-1195,yaw:Math.PI},loopTargets,mode));
  drives.push(drive({x:316,z:-1190,yaw:-Math.PI/2},crossTargets,mode));
 }
 console.log(JSON.stringify({status:'PASS',refusedBelow,topSpawn,topRefused,roadSpawn,landingOK,landingRefused,lampsRejected:rs.lamps.length,drives}));
 highway.dispose();e.dispose();orig.dispose();
}finally{await server.close()}
