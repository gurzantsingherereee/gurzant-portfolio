import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createRegionalFeatureStream} from '../assets/drone/regional-feature-stream.js';
import {HARVEST_VILLAGE as site} from '../assets/drone/harvest-village-site.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,600);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#d8b69d');scene.fog=new T.Fog('#d8b69d',87,780);scene.add(new T.HemisphereLight('#efd9b7','#8a7940',1.65));const sun=new T.DirectionalLight('#ffcf91',2.4);sun.position.set(site.x-55,241,site.z-40);sun.target.position.set(site.x,219,site.z);scene.add(sun,sun.target);
const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),terrain=createContinentalTerrain(scene,{profile,tier:'low'});for(let i=0;i<55;i++){terrain.prepare(site,{frameToken:i});terrain.update(site,{frameToken:i})}
const features=createRegionalFeatureStream(scene,{profile,tier:'low',hasTileAt:terrain.hasTileAt,nearObstacles:terrain.nearPlannedObstacles});features.update({...site,y:profile.heightAt(site.x,site.z)+2.4});await features.ready;
const camera=new T.PerspectiveCamera(56,960/600,.05,1100);
const field=features.layout.fields.find(f=>f.tint==='green'),gold=features.layout.fields.find(f=>f.tint==='gold');
function yawView(f,close=false){return [f.bounds.minX+(close?1.2:-.35),close?.75:1.64,f.z-3.4,f.x+1.0,.60,f.z+3.4]}
window.cropSample=async(view,tier='low',time=1.0)=>{
 features.setTier(tier);let v=view==='green'?yawView(field):view==='gold'?yawView(gold):view==='close'?yawView(field,true):[site.x+38,36,site.z+24,site.x,0,site.z];
 const [x,h,z,tx,th,tz]=v,py=profile.heightAt(x,z)+h,p={x,y:py,z};features.update(p);await features.ready;for(let i=0;i<7;i++)features.update(p);
 camera.position.set(x,py,z);camera.lookAt(tx,profile.heightAt(tx,tz)+th,tz);withFloatingOrigin(scene,camera,()=>renderer.render(scene,camera));
 return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError(),crops:features.stats.crops,old:features.stats.village};
};window.cropReady=true;
