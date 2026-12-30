import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {DESERT_SITE} from '../assets/drone/continent-zoning.js';
import {createRegionalFeatureStream} from '../assets/drone/regional-feature-stream.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,600);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#d7c0ad');scene.fog=new T.Fog('#d7c0ad',180,850);scene.add(new T.HemisphereLight('#e2edff','#98694b',1.75));const sun=new T.DirectionalLight('#ffcd9d',3.2);sun.position.set(DESERT_SITE.x+55,120,DESERT_SITE.z-35);sun.target.position.set(DESERT_SITE.x,73,DESERT_SITE.z);sun.castShadow=true;sun.shadow.camera.left=-26;sun.shadow.camera.right=26;sun.shadow.camera.top=26;sun.shadow.camera.bottom=-26;sun.shadow.camera.far=180;sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.0002;scene.add(sun,sun.target);
const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),terrain=createContinentalTerrain(scene,{profile,tier:'medium'}),dest={...DESERT_SITE,y:profile.heightAt(DESERT_SITE.x,DESERT_SITE.z)};
for(let i=0;i<90;i++){terrain.prepare(dest,{frameToken:i});terrain.update(dest,{frameToken:i})}
const features=createRegionalFeatureStream(scene,{profile,tier:'medium',nearObstacles:terrain.nearPlannedObstacles,hasTileAt:terrain.hasTileAt});features.update(dest);await features.ready;
const camera=new T.PerspectiveCamera(55,960/600,.075,1000),{x,z,y}=dest;
window.sampleDesert=(view)=>{const v={street:[.3,1.7,29,0,2.5,-8],aerial:[35,24,42,0,1,-1],approach:[0,4,76,0,9,-20]}[view];camera.position.set(x+v[0],profile.heightAt(x+v[0],z+v[2])+v[1],z+v[2]);camera.lookAt(x+v[3],y+v[4],z+v[5]);withFloatingOrigin(scene,camera,()=>renderer.render(scene,camera));return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError(),...features.stats}};
window.desertReady=true;
