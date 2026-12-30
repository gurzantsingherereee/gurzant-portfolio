import assert from 'node:assert/strict';import * as T from 'three';import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';import {createContinentalHighway} from '../assets/drone/continental-highway.js';import {createCapitalNetwork} from '../assets/drone/capital-network.js';import {createCedarJunction} from '../assets/drone/cedar-junction.js';import {createArcadeExpressway} from '../assets/drone/arcade-expressway.js';import {planCountryCorridor,createCountryCorridor} from '../assets/drone/country-corridor.js';import {createRegionalShuttle,createSatelliteRail,createRegionalInterchange,combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';import {createEastRailCorridor} from '../assets/drone/east-rail-corridor.js';
const scene=new T.Scene(),b=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:b,lite:true}),hw=createContinentalHighway(scene,{terrain:createContinentalProfile(b,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground}),net=createCapitalNetwork(scene,{highway:hw}),cedar=createCedarJunction(scene,{base:net}),apex=createArcadeExpressway(scene,{base:cedar.profile,connector:hw}),base=apex?.profile||cedar.profile,country=createCountryCorridor(scene,{base,cedar}),profile=country.profile,road=(x,z)=>country.sample(x,z)||apex?.combinedSample(x,z)||cedar.sample(x,z)||hw.sample(x,z),solids=[...net.plots,...cedar.plots].map(q=>q.bounds);
const old=createRegionalShuttle(scene,{profile,roadSample:road,solidBounds:solids}),c=createSatelliteRail(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:old});assert(old&&c);

import {createEastReachCorridor} from '../assets/drone/east-reach-corridor.js';
import {createSandstoneDistricts} from '../assets/drone/sandstone-districts.js';
import {createMountainRail,mountainTrainState} from '../assets/drone/mountain-rail.js';
import {advanceWalk,pedestrianClear} from '../assets/drone/pedestrian.js';
const m=createMountainRail(scene,{profile,roadSample:road,roadSections:hw.sections,solidBounds:solids});assert(m);
const first=combineRegionalShuttles(combineRegionalShuttles(old,c),m),inter=createRegionalInterchange(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:first});assert(inter);
const existing=combineRegionalShuttles(first,inter),east=createEastRailCorridor(scene,{profile,roadSample:road,countryCorridor:country,existingShuttle:existing,solidBounds:solids});assert(east,'surveyed first east rail segment');

import {createSandstoneRail} from '../assets/drone/sandstone-rail.js';
const combined=combineRegionalShuttles(existing,east), t=Date.now(),eastReach=createEastReachCorridor(scene,{base:profile,existing:country}),sandstone=createSandstoneDistricts(scene,{profile:eastReach.profile,tier:'low'}),finalProfile=sandstone?.profile||eastReach.profile,finalRoad=(x,z)=>{const surfaces=[road(x,z),eastReach.sample(x,z),sandstone?.sample(x,z)].filter(Boolean);return surfaces.sort((a,b)=>b.y-a.y)[0]||null};
const onward=createSandstoneRail(scene,{profile:finalProfile,roadSample:finalRoad,countryCorridor:country,eastReach,existingShuttle:combined,solidBounds:solids});

assert(onward);

import {planEastReachRail} from '../assets/drone/east-reach-rail.js';
import {planEastReachVillage} from '../assets/drone/east-reach-village-layout.js';
import {sampleCountryRailRows as at} from '../assets/drone/east-rail-corridor.js';
const prior=combineRegionalShuttles(combined,onward),village=planEastReachVillage(finalProfile,eastReach);assert(village);
const actualProfile=village.profile,actualRoad=(x,z)=>{const a=finalRoad(x,z),v=village.sample(x,z);return !a?v:!v?a:v.y>=a.y?v:a};

// The actual current long route, with identical surveyed terrain, road,
// village and prior physical rail reservations. We only plan the candidate;
// no full-world scene/renderer or unbounded regional playback is started.
const started=performance.now(),plan=planEastReachRail({profile:actualProfile,roadSample:actualRoad,eastReach,existingShuttle:prior,solidBounds:[...solids,...village.solids]}),surveyMs=performance.now()-started;
assert(plan?.complete&&plan.length>69000&&plan.roadDistanceRemaining===300);
const {createHash}=await import('node:crypto'),{surveyMs:_ignored,...exact}=plan,hash=createHash('sha256').update(JSON.stringify(exact)).digest('hex');
const expected=process.argv.find(a=>a.startsWith('--expect='))?.slice(9);if(expected)assert.equal(hash,expected);
const lines=prior.lines.filter(l=>l.plan?.rows?.length),fixtures=[],data=plan.rows;
let rng=0x7d47ec4e;const random=()=>((rng=Math.imul(rng,1664525)+1013904223>>>0)/2**32);
for(let i=0;i<40000;i++){const p=data[Math.min(data.length-1,Math.floor(random()*data.length))],o=(random()-.5)*11.6;fixtures.push([p.x+p.dz*o,p.z-p.dx*o,[0,.3,.25,8,15][i%5]])}
for(const line of lines){
 const rows=line.plan.rows,approach=line.plan.approaches.flatMap(a=>a.points);
 for(const pts of [rows,approach])for(let i=0;i<Math.min(pts.length,1200);i++){
  const p=pts[Math.floor(random()*pts.length)];for(const r of [-1,0,.3,4,8,25,NaN,-Infinity])fixtures.push([p.x+(random()-.5)*35,p.z+(random()-.5)*35,r]);
 }
 for(const p of [rows[0],rows.at(-1),approach[0],approach.at(-1)])for(const rad of [7.4,7.4-1e-8,7.4+1e-8,2.9,2.9-1e-8,2.9+1e-8])for(const m of [0,.3,8])fixtures.push([p.x+rad+m,p.z,m]);
}
// Independent old query reference, exact same ordered cells and radii.
function reference(line){const cells=new Map();for(const [items,w] of [[line.plan.rows,7.4],...line.plan.approaches.map(a=>[a.points,2.9])])for(const p of items){const k=Math.floor(p.x/20)+','+Math.floor(p.z/20),a=cells.get(k)||[];a.push({x:p.x,z:p.z,w});cells.set(k,a)}
 return(x,z,m=0)=>{const n=Math.ceil((m+8)/20),i=Math.floor(x/20),j=Math.floor(z/20);for(let a=i-n;a<=i+n;a++)for(let b=j-n;b<=j+n;b++)if((cells.get(a+','+b)||[]).some(p=>Math.hypot(x-p.x,z-p.z)<p.w+m))return true;return false};
}
const refs=lines.map(reference);let compared=0,trueCount=0;
const t0=performance.now();for(const q of fixtures)for(const line of lines)if(line.reserve(...q))trueCount++;const actualMs=performance.now()-t0;
let refCount=0;const t1=performance.now();for(const q of fixtures)for(const ref of refs)if(ref(...q))refCount++;const referenceMs=performance.now()-t1;
assert.equal(trueCount,refCount);
for(const q of fixtures)for(let i=0;i<lines.length;i++){assert.equal(lines[i].reserve(...q),refs[i](...q));compared++}
console.log(JSON.stringify({hash,surveyMs,attempts:plan.attempts,length:plan.length,probes:plan.probes,rows:plan.rows.length,pierDs:plan.pierDs.length,actualMs,referenceMs,compared,trueCount,lines:lines.map(l=>l.plan.serviceId||'mountain')}));
prior.dispose();sandstone?.dispose();eastReach.dispose();country.dispose();apex?.dispose();cedar.dispose();net.dispose();hw.dispose();original.dispose();
