import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createMountainRail,mountainTrainState} from '../assets/drone/mountain-rail.js';
const scene=new T.Scene();scene.background=new T.Color('#acc9df');scene.fog=new T.FogExp2('#acc9df',.002);scene.add(new T.HemisphereLight(0xe1ecff,0x8d997a,2));const sun=new T.DirectionalLight(0xffe4b1,2.1);sun.position.set(100,150,-25);scene.add(sun);
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,600);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
const baseCity=createOrganicTerrainProfile(ORGANIC_CITY),organic=createOrganicTerrain(scene,ORGANIC_CITY,{profile:baseCity,lite:true}),base=createContinentalProfile(baseCity,{capitalGround:organic.ground,capitalGrid:organic.stats.grid}),highway=createContinentalHighway(scene,{terrain:base,groundMesh:organic.ground}),network=createCapitalNetwork(scene,{highway}),cedar=createCedarJunction(scene,{base:network}),profile=cedar.profile,rail=createMountainRail(scene,{profile,roadSample:(x,z)=>cedar.sample(x,z)||highway.sample(x,z),roadSections:highway.sections,solidBounds:[...network.plots,...cedar.plots].map(p=>p.bounds)});
if(!rail)throw Error('Real mountain rail survey unavailable');const old=profile.capitalDevelopmentNear;profile.capitalDevelopmentNear=(x,z,r=0)=>!!old?.(x,z,r)||rail.reserve(x,z,r);
const stream=createContinentalTerrain(scene,{profile,tier:'medium'}),camera=new T.PerspectiveCamera(54,960/600,.08,1900);
window.scenic=async(view='train')=>{
 const t=7+rail.plan.travel*.43,train=mountainTrainState(rail.plan,t,0);
 const pos=view==='station'?{x:rail.stations[0].x+10,y:rail.stations[0].y+7,z:rail.stations[0].z+13}:view==='aerial'?{x:train.x+135,y:train.y+85,z:train.z+68}:{x:train.x+42,y:train.y+31,z:train.z+28};
 const target=view==='station'?rail.stations[0]:{x:train.x-8,y:train.y+2,z:train.z-4};
 for(let i=0;i<24;i++){stream.prepare(pos,{frameToken:i});stream.update(pos,{frameToken:i});}
 rail.update(view==='station'?2:t,pos);camera.position.set(pos.x,pos.y,pos.z);camera.lookAt(target.x,target.y,target.z);
 const deadline=performance.now()+15000;while(stream.stats.terrainPBR?.photoStatus==='loading'&&performance.now()<deadline)await new Promise(r=>setTimeout(r,100));
 renderer.render(scene,camera);const gl=renderer.getContext();return{error:gl.getError(),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,stats:rail.stats,stream:stream.stats.terrainPBR,position:pos};
};window.scenicReady=true;
