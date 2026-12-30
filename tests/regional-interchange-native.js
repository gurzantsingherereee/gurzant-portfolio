// Actual integrated road/rail planner and streamed terrain, independent
// visual QA fixture. No painted concept image or injected fake bridge.
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createArcadeExpressway} from '../assets/drone/arcade-expressway.js';
import {createRegionalShuttle,createSatelliteRail,createRegionalInterchange,combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';
import {createMountainRail} from '../assets/drone/mountain-rail.js';
const scene=new T.Scene();scene.background=new T.Color('#acc9df');scene.fog=new T.FogExp2('#acc9df',.00165);scene.add(new T.HemisphereLight(0xe1ebff,0x8e977a,2));const sun=new T.DirectionalLight(0xffe5b8,2.0);sun.position.set(100,150,-25);scene.add(sun);
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setSize(960,600);r.setPixelRatio(1);r.toneMapping=T.ACESFilmicToneMapping;document.body.append(r.domElement);
const b=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:b,lite:true}),hw=createContinentalHighway(scene,{terrain:createContinentalProfile(b,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground}),net=createCapitalNetwork(scene,{highway:hw}),cedar=createCedarJunction(scene,{base:net}),apex=createArcadeExpressway(scene,{base:cedar.profile,connector:hw}),profile=apex.profile,road=(x,z)=>apex.combinedSample(x,z)||cedar.sample(x,z)||hw.sample(x,z),solids=[...net.plots,...cedar.plots].map(q=>q.bounds);
const old=createRegionalShuttle(scene,{profile,roadSample:road,solidBounds:solids}),c=createSatelliteRail(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:old}),m=createMountainRail(scene,{profile,roadSample:road,roadSections:hw.sections,solidBounds:solids}),all=combineRegionalShuttles(combineRegionalShuttles(old,c),m),link=createRegionalInterchange(scene,{profile,roadSample:road,solidBounds:solids,existingShuttle:all});
if(!link)throw Error('Real interchange survey unavailable');
const combined=combineRegionalShuttles(all,link),prior=profile.capitalDevelopmentNear;profile.capitalDevelopmentNear=(x,z,r=0)=>!!prior?.(x,z,r)||combined.reserve(x,z,r);
const stream=createContinentalTerrain(scene,{profile,tier:'medium'}),camera=new T.PerspectiveCamera(54,960/600,.08,1900),Z=link.plan.config.Z,rx=apex.x;
window.runInterchange=async(view='bridge')=>{
 const pos=view==='aerial'?{x:rx+95,y:link.plan.railY+62,z:Z+85}:view==='station'?{x:link.stations[0].x-18,y:link.plan.railY+18,z:Z+15}:{x:rx+36,y:link.plan.railY+15,z:Z+30};
 const target=view==='station'?link.stations[0]:{x:rx,y:link.plan.railY-1,z:Z};
 for(let i=0;i<37;i++){stream.prepare(pos,{frameToken:i});stream.update(pos,{frameToken:i});}
 combined.update(view==='station'?2:7+link.plan.config.TRAVEL*.22,pos);camera.position.set(pos.x,pos.y,pos.z);camera.lookAt(target.x,target.y,target.z);
 const deadline=performance.now()+15000;while(stream.stats.terrainPBR?.photoStatus==='loading'&&performance.now()<deadline)await new Promise(resolve=>setTimeout(resolve,100));
 r.render(scene,camera);const gl=r.getContext();return{error:gl.getError(),draws:r.info.render.calls,triangles:r.info.render.triangles,link:link.stats,stream:stream.stats.terrainPBR,position:pos,minRoadClearance:link.plan.minClearance,config:link.plan.config};
};window.interchangeReady=true;
