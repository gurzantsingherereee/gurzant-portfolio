import {activateSandstoneEastThrough} from '../assets/drone/sandstone-east-through.js';import {capitalBayGeography} from '../assets/drone/capital-bay-geography.js';import {activateCedarThroughRail} from '../assets/drone/cedar-through-rail.js';const assert=(ok,msg='Physical rail fixture rejected')=>{if(!ok)throw new Error(msg)};import * as T from 'three';import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';import {createContinentalHighway} from '../assets/drone/continental-highway.js';import {createCapitalNetwork} from '../assets/drone/capital-network.js';import {createCedarJunction} from '../assets/drone/cedar-junction.js';import {createArcadeExpressway} from '../assets/drone/arcade-expressway.js';import {planCountryCorridor,createCountryCorridor} from '../assets/drone/country-corridor.js';import {createRegionalShuttle,createSatelliteRail,createRegionalInterchange,combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';import {createEastRailCorridor} from '../assets/drone/east-rail-corridor.js';
const scene=new T.Scene();scene.background=new T.Color('#d9d6c8');scene.fog=new T.FogExp2('#d9d6c8',.00135);scene.add(new T.HemisphereLight(0xe8eaff,0x8d9473,2));const sun=new T.DirectionalLight(0xffdfab,2.4);sun.position.set(-80,95,60);scene.add(sun);
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(1000,660);r.setPixelRatio(1);r.toneMapping=T.ACESFilmicToneMapping;document.body.append(r.domElement);
const b=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:b,lite:true}),hw=createContinentalHighway(scene,{terrain:createContinentalProfile(b,{capitalGround:original.ground,capitalGrid:original.stats.grid,geography:capitalBayGeography}),groundMesh:original.ground}),net=createCapitalNetwork(scene,{highway:hw}),cedar=createCedarJunction(scene,{base:net}),apex=createArcadeExpressway(scene,{base:cedar.profile,connector:hw}),base=apex?.profile||cedar.profile,country=createCountryCorridor(scene,{base,cedar}),profile=country.profile,road=(x,z)=>country.sample(x,z)||apex?.combinedSample(x,z)||cedar.sample(x,z)||hw.sample(x,z),solids=[...net.plots,...cedar.plots].map(q=>q.bounds);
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
assert(extended);const network=combineRegionalShuttles(prior,extended),opts={profile:actualProfile,roadSample:actualRoad,solidBounds:[...solids,...village.solids],debug:[]};activateSandstoneEastThrough(network,opts);const joined=network.sandstoneEastThrough;assert(joined,JSON.stringify(opts.debug));activateCedarThroughRail(network,opts);assert(network.cedarThrough?.plan?.longConsist?.coachCount===3);const plan=joined.plan;
const oldReserve=actualProfile.capitalDevelopmentNear;actualProfile.capitalDevelopmentNear=(x,z,r=0)=>!!oldReserve?.(x,z,r)||network.reserve(x,z,r);
const railcarVisuals=upgradeRegionalRailcars(network);assert(railcarVisuals?.stats?.carriages>=2,'actual game railcar upgrade applied');
const stream=createContinentalTerrain(scene,{profile:actualProfile,tier:'medium'}),cam=new T.PerspectiveCamera(58,1000/660,.08,2200);
let tick=0;window.renderSandstoneEastTie=async(view='connector')=>{
 const a=plan.stations[1],b=plan.stations[2],event=plan.multiStop.events[1],lane=0,clock=view==='south'?event.start+3:view==='east'?event.arrive+3:(event.depart+event.arrive)/2,train=mountainTrainState(plan,clock,lane);let eye,target;
 if(view==='south'){eye={x:a.x-52,y:a.y+24,z:a.z+38};target={x:a.x+8,y:a.y-3,z:a.z-10};}
 else if(view==='east'){eye={x:b.x-20,y:b.y+30,z:b.z+65};target={x:b.x+6,y:b.y-4,z:b.z-14};}
 else if(view==='street'){eye={x:20091,y:76,z:19612};target={x:train.x,y:train.y+1.5,z:train.z};}
 else {eye={x:20088,y:130,z:19665};target={x:20098,y:69,z:19546};}
 country.update(eye);eastReach.update(eye);for(let i=0;i<36;i++){stream.prepare(eye,{frameToken:++tick});stream.update(eye,{frameToken:++tick})}network.update(clock,eye);
 cam.position.set(eye.x,eye.y,eye.z);cam.lookAt(target.x,target.y,target.z);
 const deadline=performance.now()+15000;while(stream.stats.terrainPBR?.photoStatus==='loading'&&performance.now()<deadline)await new Promise(a=>setTimeout(a,100));
 r.render(scene,cam);const gl=r.getContext();return{error:gl.getError(),draws:r.info.render.calls,triangles:r.info.render.triangles,rail:{...joined.stats},railcarVisuals:railcarVisuals.stats,roadChunks:eastReach.stats.activeChunks,terrain:stream.stats.loaded,train:{x:train.x,y:train.y,z:train.z},view};
};window.sandstoneEastTieReady=true;
