import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(960,600);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#d8d5c0');scene.fog=new T.FogExp2('#d8d5c0',.0024);scene.add(new T.HemisphereLight('#e6edf5','#8a775d',2));const sun=new T.DirectionalLight('#ffd4aa',3.2);sun.position.set(-300,80,-950);scene.add(sun);
const loader=new T.TextureLoader(),urls=['asphalt_diff_512.webp','asphalt_normal_512.webp','asphalt_arm_512.webp'];const [map,normalMap,arm]=await Promise.all(urls.map(s=>loader.loadAsync('/assets/drone/avenue/'+s)));for(const t of [map,normalMap,arm])t.wrapS=t.wrapT=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
const material=new T.MeshStandardMaterial({color:0xd5d5d5,map,normalMap,roughnessMap:arm,aoMap:arm,roughness:.92,metalness:0});material.normalScale.set(.48,.48);
const profile=createOrganicTerrainProfile(ORGANIC_CITY),old=createOrganicTerrain(scene,ORGANIC_CITY,{profile,lite:true}),road=createContinentalHighway(scene,{terrain:createContinentalProfile(profile,{capitalGround:old.ground,capitalGrid:old.stats.grid}),groundMesh:old.ground,material}),stream=createContinentalTerrain(scene,{profile:road.profile,tier:'medium'});
const q=road.sections.find(p=>p.z<-930),ahead=road.sections.find(p=>p.z<-965);for(let i=0;i<90;i++){stream.prepare(q,{frameToken:i});stream.update(q,{frameToken:i});}
const camera=new T.PerspectiveCamera(59,960/600,.05,1300);camera.position.set(q.x+1.15,q.y+1.75,q.z);camera.lookAt(ahead.x,ahead.y+1,ahead.z);window.renderNorth=visible=>{road.finish.root.visible=visible;renderer.render(scene,camera);return{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,glError:renderer.getContext().getError(),finish:road.finish.stats,maps:[map.image.width,normalMap.image.width,arm.image.width]};};window.northResult=window.renderNorth(true);
