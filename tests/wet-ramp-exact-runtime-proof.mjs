// Run against an untouched exact baseline checkout. This verifies actual
// runtime mesh arrays, not screenshots or hardware/device frame rates.
// OLD_GAME_CHECKOUT=../air-coral-access node tests/wet-ramp-exact-runtime-proof.mjs [--ramps|--low|--high]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {performance} from 'node:perf_hooks';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
import {createServer} from 'vite';
import * as T from 'three';
import {createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate,SOUTHEAST_LAKES,SOUTHEAST_RIVERS} from '../assets/drone/southeast-geography-candidate.js';
import {CORAL_COVE} from '../assets/drone/coral-coast-geography.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {planCapitalRoadsidePolish} from '../assets/drone/capital-roadside-polish.js';
import {createWaterNavigationDomain} from '../assets/drone/water-navigation-domain.js';
import {createBoatWaterQuery} from '../assets/drone/boat-navigation.js';
import {createBoatRideState,stepBoatRide} from '../assets/drone/boat-ride.js';
import {createSwimNavigation} from '../assets/drone/swim-navigation.js';
const old=process.env.OLD_GAME_CHECKOUT;
assert(old,'provide exact unchanged baseline checkout');
const oldModule=await import(pathToFileURL(path.resolve(old,'assets/drone/planning/continental-terrain.js')));
const oldRoadside=await import(pathToFileURL(path.resolve(old,'assets/drone/capital-roadside-polish.js')));
const sha=a=>createHash('sha256').update(Buffer.from(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
const attrs=g=>Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,[v.array.constructor.name,v.itemSize,v.normalized,v.count,sha(v.array)]]));
const setup=(mod=createContinentalProfile)=>{const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),retained=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true}),profile=mod(base,{capitalGround:retained.ground,capitalGrid:retained.stats.grid,geography:southeastGeographyCandidate});return {scene,base,profile,retained};};
const arg=process.argv[2]||'--low';
if(arg==='--ramps'){
 const {scene,profile,retained}=setup(),highway=createContinentalHighway(scene,{terrain:profile,groundMesh:retained.ground}),expansion=createCapitalNetwork(scene,{highway}),cache=await fs.mkdtemp(path.join(os.tmpdir(),'ramp-parity-')),server=await createServer({root:process.cwd(),configFile:false,cacheDir:cache,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
 try{
  const {planCapitalArchitecture}=await server.ssrLoadModule('/assets/drone/capital-architecture.js'),arch=planCapitalArchitecture(expansion.plots,expansion.profile);
  const previous=oldRoadside.planCapitalRoadsidePolish(expansion,arch),current=planCapitalRoadsidePolish(expansion,arch);
  assert(current.ramps.length>=40);const strip=({sample,ground,grassAllowed,...d})=>d;assert.deepEqual(strip(current),strip(previous));
  const probes=[],add=(x,z)=>probes.push([x,z]);for(const r of current.ramps){for(const t of r.tris){for(const p of t)add(p.x,p.z);add(t.reduce((a,p)=>a+p.x,0)/3,t.reduce((a,p)=>a+p.z,0)/3);for(let i=0;i<3;i++)add((t[i].x+t[(i+1)%3].x)/2,(t[i].z+t[(i+1)%3].z)/2);}
   for(const x of [r.bounds.minX-.001-1e-10,r.bounds.minX-.001,r.bounds.minX,r.bounds.maxX,r.bounds.maxX+.001,r.bounds.maxX+.001+1e-10])for(const z of [r.bounds.minZ-.001-1e-10,r.bounds.minZ-.001,r.bounds.minZ,r.bounds.maxZ,r.bounds.maxZ+.001,r.bounds.maxZ+.001+1e-10])add(x,z);}
  for(const p of expansion.paths)for(const q of p){add(q.x,q.z);add(q.x+q.dz*5.8,q.z-q.dx*5.8);}
  let seed=98761;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let n=0;n<10000;n++){const span=n%2?1e6:4000;add((rand()-.5)*span,(rand()-.5)*span);}
  for(const a of [NaN,Infinity,-Infinity]){add(a,0);add(0,a);}
  const b=current.ramps.reduce((b,r)=>({minX:Math.min(b.minX,r.bounds.minX),maxX:Math.max(b.maxX,r.bounds.maxX),minZ:Math.min(b.minZ,r.bounds.minZ),maxZ:Math.max(b.maxZ,r.bounds.maxZ)}),{minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity});
  const inside=(x,z)=>x>=b.minX-.001&&x<=b.maxX+.001&&z>=b.minZ-.001&&z<=b.maxZ+.001;
  let hits=0,oldVisits=0,newVisits=0,remote=0;for(const [x,z] of probes){const a=previous.sample(x,z),c=current.sample(x,z);assert.deepEqual(c,a);if(a)hits++;
   // Remote rejects always scan all old ramps and zero of the candidate.
   if(!inside(x,z)){oldVisits+=current.ramps.length;remote++;continue;}
   // Exact ordered loop count. The accepted ramps do not overlap; a hit
   // belongs to the first qualifying bounds whose triangle matches.
   const i=a?current.ramps.findIndex(r=>x>=r.bounds.minX-.001&&x<=r.bounds.maxX+.001&&z>=r.bounds.minZ-.001&&z<=r.bounds.maxZ+.001):-1,n=i<0?current.ramps.length:i+1;oldVisits+=n;newVisits+=n;
  }
  const run=f=>{const t=performance.now();let n=0;for(let i=0;i<4;i++)for(const [x,z] of probes){if(f(x,z))n++;}assert.equal(n,hits*4);return performance.now()-t;};
  run(previous.sample);run(current.sample);const oldMs=[],newMs=[];for(let i=0;i<5;i++){if(i%2){newMs.push(run(current.sample));oldMs.push(run(previous.sample));}else{oldMs.push(run(previous.sample));newMs.push(run(current.sample));}}
  const split={remote:probes.filter(([x,z])=>!inside(x,z)&&Number.isFinite(x)&&Number.isFinite(z)),local:probes.filter(([x,z])=>inside(x,z))};
  const timings={};
  for(const [name,points] of Object.entries(split)){
   const expected=points.reduce((n,[x,z])=>n+Number(!!previous.sample(x,z)),0),loops=name==='remote'?60:4;
   const sample=f=>{let n=0;const t=performance.now();for(let i=0;i<loops;i++)for(const [x,z] of points)n+=Number(!!f(x,z));assert.equal(n,expected*loops);return performance.now()-t;};
   sample(previous.sample);sample(current.sample);const baseline=[],candidate=[];for(let i=0;i<7;i++){if(i%2){candidate.push(sample(current.sample));baseline.push(sample(previous.sample));}else{baseline.push(sample(previous.sample));candidate.push(sample(current.sample));}}
   timings[name]={probes:points.length,loops,baseline,candidate};
  }
  console.log(JSON.stringify({status:'PASS',ramps:current.ramps.length,probes:probes.length,hits,remote,oldVisits,newVisits,oldMs,newMs,timings}));
 }finally{expansion.dispose();highway.dispose();retained.dispose();await server.close();await fs.rm(cache,{recursive:true,force:true});}
}else if(arg==='--nav'){
 const current={createContinentalProfile,createContinentalTerrain};
 function run(mod,tier){const {scene,base,profile,retained}=setup(mod.createContinentalProfile),layer=mod.createContinentalTerrain(scene,{profile,tier});
  try{
   const launch={x:-1570,z:2590,yaw:Math.PI},end={...launch,z:2610},p={...launch,y:4};let token=0;
   do{layer.prepare(p,{frameToken:++token});layer.update(p,{frameToken:token});assert(token<200);}while(layer.stats.pending);
   scene.updateMatrixWorld(true);
   const domain=createWaterNavigationDomain({terrainProfile:base,organicTerrain:retained},layer);assert(domain);
   const boat=createBoatWaterQuery({terrain:domain.terrain,bounds:domain.bounds}),swim=createSwimNavigation({terrain:domain.terrain,bounds:domain.bounds});
   assert.equal(domain.ownerAt(launch.x,launch.z),'capital-sea');assert.equal(domain.ownerAt(end.x,end.z),'regional-water');
   const hull=boat.sweep(launch,end);assert(hull.ok);const s=createBoatRideState(launch,boat);assert(s);
   const boatFrames=[],swimFrames=[],q={...launch,y:-1,waterline:-.35};
   for(let i=0;i<150;i++){stepBoatRide(s,{throttle:1,turn:0},.1,boat,{time:i*.1});boatFrames.push({...s});swim.step(q,{forward:1,boost:true},.1);swimFrames.push({...q});}
   assert(s.z>2610&&!s.blocked);assert(q.z>2610&&q.y<-.35);
   const samples=[];for(let x=-1580;x<=-1560;x+=2)for(let z=2560;z<=2640;z+=2)samples.push([domain.terrain.sampleAt(x,z),boat.inspect({x,z,yaw:Math.PI}),swim.column(x,z)]);
   return {samples,hull,boatFrames,swimFrames};
  }finally{layer.dispose();retained.dispose();}}
 for(const tier of ['low','high']){const a=run(oldModule,tier),b=run(current,tier);assert.deepEqual(a,b);console.log(JSON.stringify({status:'PASS',tier,waterNavigationProbes:a.samples.length,boatFrames:a.boatFrames.length,swimFrames:a.swimFrames.length,boatEnd:a.boatFrames.at(-1),swimEnd:a.swimFrames.at(-1),ownerSeamHull:a.hull}));}
}else{
 const tier=arg==='--high'?'high':'low';
 const lake=SOUTHEAST_LAKES[0],river=SOUTHEAST_RIVERS[0].points[5];
 const places=[['legacy-sea',-900,1100,4],['south-seam',-1570,2600,120],['west-seam',-2600,2500,4],['outside-corner',-2600,2640,120],['dry',3900,-2000,4],['lake',lake.x,lake.z,4],['river',...river,4],['coral',CORAL_COVE.x,CORAL_COVE.z,120],['offshore',-1600,4200,120]];
 function snap(layer){const meshes=[],bytes=[];layer.root.traverse(m=>{if(!m.isMesh||!m.name.startsWith('Continental ')||!['Continental terrain (sampled physical floor)','Continental water surface','Continental aerial horizon (render only)','Continental aerial water horizon (render only)'].includes(m.name))return;
  for(const [k,v] of Object.entries(m.geometry.attributes))bytes.push([m.parent.name,m.name,k,Buffer.from(new Uint8Array(v.array.buffer,v.array.byteOffset,v.array.byteLength))]);
  if(m.geometry.index){const a=m.geometry.index.array;bytes.push([m.parent.name,m.name,'index',Buffer.from(new Uint8Array(a.buffer,a.byteOffset,a.byteLength))]);}
  meshes.push({parent:m.parent.name,position:m.parent.position.toArray(),name:m.name,attributes:attrs(m.geometry),index:m.geometry.index?[m.geometry.index.array.constructor.name,m.geometry.index.count,sha(m.geometry.index.array)]:null});});
  return {bytes,meshes,loaded:layer.stats.loaded,horizon:layer.stats.horizon,triangles:layer.stats.triangles,keys:layer.stats.keys};}
 function same(a,b,label){assert.equal(a.bytes.length,b.bytes.length,label);for(let i=0;i<a.bytes.length;i++){const x=a.bytes[i],y=b.bytes[i];assert.deepEqual(x.slice(0,3),y.slice(0,3));assert(x[3].equals(y[3]),label+' '+x.slice(0,3).join('/'));}const {bytes:ab,...aa}=a,{bytes:bb,...ba}=b;assert.deepEqual(aa,ba,label);}
 function run(mod,place){const {scene,profile,retained}=setup(mod.createContinentalProfile),[id,x,z,alt]=place,layer=mod.createContinentalTerrain(scene,{profile,tier});
  try{const p={x,z,y:Math.max(profile.heightAt(x,z),profile.waterAt(x,z)?.level??-Infinity)+alt};let frames=0;const start=performance.now();do{layer.prepare(p,{frameToken:++frames});layer.update(p,{frameToken:frames});assert(frames<250);}while(layer.stats.pending||layer.stats.horizon.pending);const coldMs=performance.now()-start;
   const snapshot=snap(layer);assert(snapshot.loaded>0);if(alt>90)assert.equal(snapshot.horizon.loaded,4);
   const t=performance.now();for(let i=0;i<10;i++){layer.prepare(p,{frameToken:++frames});layer.update(p,{frameToken:frames});}const warmMs=performance.now()-t;same(snap(layer),snapshot,'stationary warm mesh');
   const scalars=[];for(let dx=-35;dx<=35;dx+=7)for(let dz=-35;dz<=35;dz+=7)scalars.push([profile.heightAt(x+dx,z+dz),profile.waterAt(x+dx,z+dz),profile.continentSample(x+dx,z+dz)]);return {snapshot,scalars,coldMs,warmMs};
  }finally{layer.dispose();retained.dispose();}}
 const current={createContinentalProfile,createContinentalTerrain},select=process.env.WATER_PROOF_CASE;
 for(const [i,place] of places.entries()){if(select&&select!==place[0])continue;let a,b;if(i%2){b=run(current,place);a=run(oldModule,place);}else{a=run(oldModule,place);b=run(current,place);}
  same(b.snapshot,a.snapshot,place[0]);assert.deepEqual(b.scalars,a.scalars,place[0]);const water=a.snapshot.meshes.filter(m=>m.name.includes('water')),waterVertices=water.reduce((v,m)=>v+m.attributes.position[3],0);console.log(JSON.stringify({status:'PASS',tier,place:place[0],physicalTiles:a.snapshot.loaded,horizon:a.snapshot.horizon,meshCount:a.snapshot.meshes.length,waterMeshes:water.length,waterVertices,arrayBytes:a.snapshot.bytes.reduce((n,v)=>n+v[3].length,0),geometryHash:createHash('sha256').update(JSON.stringify({...a.snapshot,bytes:undefined})).digest('hex'),scalarChecks:a.scalars.length,oldColdMs:a.coldMs,newColdMs:b.coldMs,oldWarmMs:a.warmMs,newWarmMs:b.warmMs}));}
}
