import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createRegionalFeatureStream} from '../assets/drone/regional-feature-stream.js';
import {HARVEST_VILLAGE as site} from '../assets/drone/harvest-village-site.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,600);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#b7cad3');scene.fog=new T.Fog('#b7cad3',140,900);scene.add(new T.HemisphereLight('#d9e6ed','#bba477',2.1));const sun=new T.DirectionalLight('#ffddb0',3.1);sun.position.set(site.x+55,site.z*0+285,site.z-40);sun.target.position.set(site.x,219,site.z);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-47,right:47,top:47,bottom:-47,near:1,far:160});sun.shadow.bias=-.00015;sun.shadow.normalBias=.025;
const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),terrain=createContinentalTerrain(scene,{profile,tier:'low'});
for(let i=0;i<55;i++){terrain.prepare(site,{frameToken:i});terrain.update(site,{frameToken:i});}
const features=createRegionalFeatureStream(scene,{profile,tier:'medium',hasTileAt:terrain.hasTileAt,nearObstacles:terrain.nearPlannedObstacles});features.update({...site,y:profile.heightAt(site.x,site.z)+2.4});await features.ready;
const camera=new T.PerspectiveCamera(61,960/600,.08,1100);
window.harvestStats=()=>features.stats;
window.sampleVillage=(view)=>{const data={street:[0,3.3,10,2,2,-20],courtyard:[-3,7,1,2,1.6,-21],aerial:[31,28,25,-4,0,-9],fields:[-6,3,11,-19,1.5,4]}[view],v=data;
camera.position.set(site.x+v[0],profile.heightAt(site.x+v[0],site.z+v[2])+v[1],site.z+v[2]);camera.lookAt(site.x+v[3],profile.heightAt(site.x+v[3],site.z+v[5])+v[4],site.z+v[5]);withFloatingOrigin(scene,camera,()=>renderer.render(scene,camera));return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError()}};
window.harvestReady=true;window.sampleVillage('street');
