import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';
const before=new URLSearchParams(location.search).has('before');
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,600);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#b9c6d1');scene.fog=new T.Fog('#b9c6d1',260,2200);scene.add(new T.HemisphereLight('#d9e8ff','#8b845f',1.65));const sun=new T.DirectionalLight('#ffdda5',2.85);sun.position.set(-300,110,-1390);sun.target.position.set(-110,10,-1210);scene.add(sun,sun.target);
const base=createOrganicTerrainProfile(ORGANIC_CITY),retained=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true}),cont=createContinentalProfile(base,{capitalGround:retained.ground,capitalGrid:retained.stats.grid,mountainDetail:!before}),highway=createContinentalHighway(scene,{terrain:cont,groundMesh:retained.ground}),capital=createCapitalNetwork(scene,{highway}),layer=createContinentalTerrain(scene,{profile:capital.profile,tier:'medium'});
const p={x:-108.25470185158186,z:-1210,y:capital.profile.heightAt(-108.25470185158186,-1210)+3};
for(let i=0;i<120;i++){layer.prepare(p,{frameToken:i});layer.update(p,{frameToken:i})}
const camera=new T.PerspectiveCamera(56,960/600,.1,2500);
window.sampleMountain=(view)=>{const v={arrival:[0,5,9,0,23,-260],aerial:[55,65,150,-120,25,-245],ridge:[0,2,0,-180,58,-260]}[view];camera.position.set(p.x+v[0],p.y+v[1],p.z+v[2]);camera.lookAt(p.x+v[3],p.y+v[4],p.z+v[5]);withFloatingOrigin(scene,camera,()=>renderer.render(scene,camera));return {draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError(),terrain:layer.stats.loaded};};
window.mountainReady=true;
