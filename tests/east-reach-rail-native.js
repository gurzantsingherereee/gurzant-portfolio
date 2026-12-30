const assert=(ok,msg='Physical rail fixture rejected')=>{if(!ok)throw new Error(msg)};import * as T from 'three';import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';import {createContinentalHighway} from '../assets/drone/continental-highway.js';import {createCapitalNetwork} from '../assets/drone/capital-network.js';import {createCedarJunction} from '../assets/drone/cedar-junction.js';import {createArcadeExpressway} from '../assets/drone/arcade-expressway.js';import {planCountryCorridor,createCountryCorridor} from '../assets/drone/country-corridor.js';import {createRegionalShuttle,createSatelliteRail,createRegionalInterchange,combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';import {createEastRailCorridor} from '../assets/drone/east-rail-corridor.js';
const scene=new T.Scene();scene.background=new T.Color('#d9d6c8');scene.fog=new T.FogExp2('#d9d6c8',.00135);scene.add(new T.HemisphereLight(0xe8eaff,0x8d9473,2));const sun=new T.DirectionalLight(0xffdfab,2.4);sun.position.set(-80,95,60);scene.add(sun);
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1000,660);r.setPixelRatio(1);r.toneMapping=T.ACESFilmicToneMapping;document.body.append(r.domElement);
const b=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:b,lite:true}),hw=createContinentalHighway(scene,{terrain:createContinentalProfile(b,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground}),net=createCapitalNetwork(scene,{highway:hw}),cedar=createCedarJunction(scene,{base:net}),apex=createArcadeExpressway(scene,{base:cedar.profile,connector:hw}),base=apex?.profile||cedar.profile,country=createCountryCorridor(scene,{base,cedar}),profile=country.profile,road=(x,z)=>country.sample(x,z)||apex?.combinedSample(x,z)||cedar.sample(x,z)||hw.sample(x,z),solids=[...net.plots,...cedar.plots].map(q=>q.bounds);
const old=createRegionalShuttle(scene,{profile,roadSample:road,solidBounds:solids}),c=createSatelliteRail(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:old});assert(old&&c);

import {createEastReachCorridor} from '../assets/drone/east-reach-corridor.js';
import {createSandstoneDistricts} from '../assets/drone/sandstone-districts.js';
import {upgradeRegionalRailcars} from '../assets/drone/regional-railcar-visual.js';
import {createMountainRail,mountainTrainState} from '../assets/drone/mountain-rail.js';

const m=createMountainRail(scene,{profile,roadSample:road,roadSections:hw.sections,solidBounds:solids});assert(m);
const first=combineRegionalShuttles(combineRegionalShuttles(old,c),m),inter=createRegionalInterchange(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:first});assert(inter);
const existing=combineRegionalShuttles(first,inter),east=createEastRailCorridor(scene,{profile,roadSample:road,countryCorridor:country,existingShuttle:existing,solidBounds:solids});assert(east,'surveyed first east rail segment');

import {createSandstoneRail} from '../assets/drone/sandstone-rail.js';
const combined=combineRegionalShuttles(existing,east), t=Date.now(),eastReach=createEastReachCorridor(scene,{base:profile,existing:country}),sandstone=createSandstoneDistricts(scene,{profile:eastReach.profile,tier:'low'}),finalProfile=sandstone?.profile||eastReach.profile,finalRoad=(x,z)=>{const surfaces=[road(x,z),eastReach.sample(x,z),sandstone?.sample(x,z)].filter(Boolean);return surfaces.sort((a,b)=>b.y-a.y)[0]||null};
const onward=createSandstoneRail(scene,{profile:finalProfile,roadSample:finalRoad,countryCorridor:country,eastReach,existingShuttle:combined,solidBounds:solids});
console.log('onward',Date.now()-t,onward?.stats,onward?.plan?.stations,onward?.plan?.firstD,onward?.plan?.lastD,onward?.plan?.complete);
assert(onward);

import {createEastReachRail} from '../assets/drone/east-reach-rail.js';
import {planEastReachVillage} from '../assets/drone/east-reach-village-layout.js';
import {sampleCountryRailRows as at} from '../assets/drone/east-rail-corridor.js';
const prior=combineRegionalShuttles(combined,onward),village=planEastReachVillage(finalProfile,eastReach);assert(village);
const actualProfile=village.profile,actualRoad=(x,z)=>{const a=finalRoad(x,z),v=village.sample(x,z);return !a?v:!v?a:v.y>=a.y?v:a};
const started=Date.now(),extended=createEastReachRail(scene,{profile:actualProfile,roadSample:actualRoad,eastReach,existingShuttle:prior,solidBounds:[...solids,...village.solids]});
assert(extended);const plan=extended.plan,network=combineRegionalShuttles(prior,extended),[a,terminal]=extended.stations;console.log('Actual East Reach rail survey',JSON.stringify({length:plan.length,serviceLength:plan.serviceLength,travel:plan.travel,surveyMs:plan.surveyMs,attempts:plan.attempts,remaining:plan.roadDistanceRemaining,stations:plan.stations,probes:plan.probes,minRadius:1/plan.maxCurvature,maxSupport:plan.maxSupport}));
assert(plan.complete&&plan.length>69000&&plan.roadDistanceRemaining===300&&extended.stats.activeChunks===0);

const oldReserve=actualProfile.capitalDevelopmentNear;actualProfile.capitalDevelopmentNear=(x,z,r=0)=>!!oldReserve?.(x,z,r)||network.reserve(x,z,r);
const railcarVisuals=upgradeRegionalRailcars(network);assert(railcarVisuals?.stats?.carriages>=2,'actual game railcar upgrade applied');
const stream=createContinentalTerrain(scene,{profile:actualProfile,tier:'medium'}),cam=new T.PerspectiveCamera(58,1000/660,.08,2200);
window.renderEastReachRail=async(view='mid')=>{
 const stationView=view!=='mid',clock=stationView?2:7+plan.travel*.54,lane=stationView?1:0,train=mountainTrainState(plan,clock,lane),p=stationView?terminal:train;
 const along=view==='platform'?-9:view==='terminal'?-38:-27,side=view==='platform'?8.5:58,eye={x:p.x+p.dx*along+p.dz*side,y:p.y+(view==='platform'?3.9:37),z:p.z+p.dz*along-p.dx*side},target=view==='platform'?{x:p.x,y:p.y+1.6,z:p.z}:{x:p.x+p.dx*19-p.dz*12,y:p.y+1,z:p.z+p.dz*19+p.dx*12};
 country.update(eye);eastReach.update(eye);for(let i=0;i<36;i++){stream.prepare(eye,{frameToken:i});stream.update(eye,{frameToken:i})}network.update(clock,eye);
 cam.position.set(eye.x,eye.y,eye.z);cam.lookAt(target.x,target.y,target.z);
 const deadline=performance.now()+15000;while(stream.stats.terrainPBR?.photoStatus==='loading'&&performance.now()<deadline)await new Promise(a=>setTimeout(a,100));
 r.render(scene,cam);const gl=r.getContext();return{error:gl.getError(),draws:r.info.render.calls,triangles:r.info.render.triangles,rail:{...extended.stats},railcarVisuals:railcarVisuals.stats,roadChunks:eastReach.stats.activeChunks,terrain:stream.stats.loaded,train:{x:train.x,y:train.y,z:train.z},view};
};window.eastReachRailReady=true;
