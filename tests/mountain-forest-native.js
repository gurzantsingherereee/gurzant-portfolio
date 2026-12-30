import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createRegionalGrass} from '../assets/drone/regional-grass.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,600);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#a7c2d3');scene.fog=new T.Fog('#a7c2d3',95,460);scene.add(new T.HemisphereLight('#d7e3ec','#746c48',1.35));
const sun=new T.DirectionalLight('#ffe0ad',2.6);scene.add(sun,sun.target);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-55,right:55,top:55,bottom:-55,near:1,far:180});sun.shadow.bias=-.0001;sun.shadow.normalBias=.04;
const base=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),road=createContinentalHighway(scene,{terrain:base}),profile=road.profile,terrain=createContinentalTerrain(scene,{profile,tier:'high'});
const q=road.sections.reduce((a,b)=>Math.abs(a.z+1200)<Math.abs(b.z+1200)?a:b),p={x:q.x,y:q.y+1.8,z:q.z},grass=createRegionalGrass(scene,{profile,tier:'high',nearObstacles:(p,r)=>terrain.nearObstacles(p.x,p.z,r)});
for(let i=0;i<50;i++){terrain.prepare(p,{frameToken:i});terrain.update(p,{frameToken:i});}
for(let i=50;i<120&&!terrain.stats.visibleForest.mountain?.ferns;i++){await new Promise(r=>setTimeout(r,50));terrain.update(p,{frameToken:i})}
grass.update(p,5,{heightAboveGround:2});
const camera=new T.PerspectiveCamera(64,960/600,.08,720);
window.forestStats=()=>terrain.stats.visibleForest;
window.sampleMountain=(view)=>{const v={road:[0,1.9,0,-5,4,-45],verge:[12,2.3,-3,34,4,-15],aerial:[75,39,45,-23,0,-65]}[view],x=p.x+v[0],z=p.z+v[2];
camera.position.set(x,Math.max(profile.heightAt(x,z),road.sample(x,z)?.y??-100)+v[1],z);camera.lookAt(p.x+v[3],profile.heightAt(p.x+v[3],p.z+v[5])+v[4],p.z+v[5]);sun.position.set(p.x+55,p.y+65,p.z+25);sun.target.position.set(p.x,p.y,p.z);renderer.render(scene,camera);return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError()}};
window.forestReady=true;window.sampleMountain('road');
