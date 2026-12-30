import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createArcadeExpressway} from '../assets/drone/arcade-expressway.js';
import {createCountryCorridor} from '../assets/drone/country-corridor.js';
import {createRegionalShuttle,createSatelliteRail,combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';
import {createEastRailCorridor} from '../assets/drone/east-rail-corridor.js';
import {mountainTrainState} from '../assets/drone/mountain-rail.js';
const scene=new T.Scene();scene.background=new T.Color('#b6ccdf');scene.fog=new T.FogExp2('#b6ccdf',.0015);scene.add(new T.HemisphereLight(0xe5efff,0x87956e,2));const sun=new T.DirectionalLight(0xffe1b0,2);sun.position.set(80,120,50);scene.add(sun);
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(960,600);r.setPixelRatio(1);r.toneMapping=T.ACESFilmicToneMapping;document.body.append(r.domElement);
const b=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:b,lite:true}),hw=createContinentalHighway(scene,{terrain:createContinentalProfile(b,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground}),net=createCapitalNetwork(scene,{highway:hw}),cedar=createCedarJunction(scene,{base:net}),apex=createArcadeExpressway(scene,{base:cedar.profile,connector:hw}),country=createCountryCorridor(scene,{base:apex.profile,cedar}),profile=country.profile,road=(x,z)=>country.sample(x,z)||apex.combinedSample(x,z)||cedar.sample(x,z)||hw.sample(x,z),solids=[...net.plots,...cedar.plots].map(p=>p.bounds);
const old=createRegionalShuttle(scene,{profile,roadSample:road,solidBounds:solids}),c=createSatelliteRail(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:old}),existing=combineRegionalShuttles(old,c),rail=createEastRailCorridor(scene,{profile,roadSample:road,countryCorridor:country,existingShuttle:existing,solidBounds:solids});if(!rail)throw Error('Actual East rail survey failed');
const combined=combineRegionalShuttles(existing,rail),prior=profile.capitalDevelopmentNear;profile.capitalDevelopmentNear=(x,z,r=0)=>!!prior?.(x,z,r)||combined.reserve(x,z,r);
const stream=createContinentalTerrain(scene,{profile,tier:'medium'}),cam=new T.PerspectiveCamera(55,960/600,.08,2000);
window.renderEast=async(view='mid')=>{
 const clock=view==='terminal'?2:7+rail.plan.travel*.55,lane=view==='terminal'?1:0,train=mountainTrainState(rail.plan,clock,lane),station=rail.stations[1],p=view==='terminal'?station:train;
 const eye={x:p.x+42,y:p.y+34,z:p.z-42},target={x:p.x-9,y:p.y+1,z:p.z+6};
 country.update(eye);for(let i=0;i<36;i++){stream.prepare(eye,{frameToken:i});stream.update(eye,{frameToken:i})}
 combined.update(clock,eye);cam.position.set(eye.x,eye.y,eye.z);cam.lookAt(target.x,target.y,target.z);
 const deadline=performance.now()+15000;while(stream.stats.terrainPBR?.photoStatus==='loading'&&performance.now()<deadline)await new Promise(a=>setTimeout(a,100));
 r.render(scene,cam);const gl=r.getContext();return{error:gl.getError(),draws:r.info.render.calls,triangles:r.info.render.triangles,rail:rail.stats,roadChunks:country.stats.activeChunks,terrain:stream.stats.loaded,train:{x:train.x,y:train.y,z:train.z},view};
};window.eastReady=true;
