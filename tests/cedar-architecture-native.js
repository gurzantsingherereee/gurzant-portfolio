// Actual connected Cedar road plan, source kit geometry/LOD, terrain and ramps.
// Isolated native renderer fixture: no full player/traffic/civic subsystems.
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {prepareCedarArchitecturePlots,createCedarFrontages} from '../assets/drone/cedar-architecture.js';
import {createCapitalArchitecture} from '../assets/drone/capital-architecture.js';
import {loadDowntownHDR} from '../assets/drone/downtown.js';
import {citySurface} from '../assets/drone/surface-shaders.js';
import asphaltAlbedo from '../assets/drone/avenue/asphalt_diff_512.webp?url';
import asphaltNormal from '../assets/drone/avenue/asphalt_normal_512.webp?url';
import asphaltARM from '../assets/drone/avenue/asphalt_arm_512.webp?url';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1000,640);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#d0cab8');scene.fog=new T.FogExp2('#d0cab8',.0018);scene.add(new T.HemisphereLight('#f5e0d1','#8a9687',1.55));
const sun=new T.DirectionalLight('#ffd3a1',3.1);sun.position.set(710,60,-1110);sun.target.position.set(780,15,-1160);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-52,right:52,top:52,bottom:-52,near:.5,far:200});sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;scene.add(sun,sun.target);
const texLoader=new T.TextureLoader(),wet={value:0,detail:{value:2},clock:{value:0}};
async function tile(url,srgb=false){const t=await texLoader.loadAsync(url);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
const [albedo,normal,arm]=await Promise.all([tile(asphaltAlbedo,true),tile(asphaltNormal),tile(asphaltARM)]);
const road=new T.MeshStandardMaterial({color:'#d5d5d5',map:albedo,normalMap:normal,roughnessMap:arm,aoMap:arm,aoMapIntensity:.53,metalness:0,roughness:1,normalScale:new T.Vector2(.48,.48)});citySurface(road,'road',wet);
const base=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(base,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground,material:road});
const network=createCapitalNetwork(scene,{highway,material:road}),cedar=createCedarJunction(scene,{base:network,material:road});
if(!cedar)throw Error('Actual connected Cedar road plan failed');
const profile=cedar.profile,terrain=createContinentalTerrain(scene,{profile,tier:'low'}),architecture=createCapitalArchitecture(scene,{plots:[...network.plots,...prepareCedarArchitecturePlots(cedar.plots)],profile,tier:'high'}),frontages=createCedarFrontages(scene,{cedar,architecture,tier:'high'});
const camera=new T.PerspectiveCamera(65,1000/640,.075,1600),origin={x:780,z:-1160,y:profile.heightAt(780,-1160)+1.7,walking:true};
for(let i=0;i<45;i++){terrain.prepare(origin,{frameToken:i});terrain.update(origin,{frameToken:i});}
camera.position.set(780,origin.y+2,-1158);camera.lookAt(650,origin.y+5,-1160);camera.updateMatrixWorld(true);architecture.prepare(origin,camera,{heightAboveGround:2});await architecture.ready;
const hdr=await loadDowntownHDR(renderer).catch(()=>null);if(hdr){scene.environment=hdr.target.texture;scene.environmentIntensity=.61;}
window.sampleCedarArchitecture=(view='street',tier='high')=>{
 const specs={street:{x:790,z:-1159.8,y:profile.heightAt(790,-1160)+2.5,t:[650,21,-1160],h:2.5},
 east:{x:842,z:-1160,y:profile.heightAt(842,-1160)+3.1,t:[905,22,-1160],h:3.1},
 commercial:{x:750,z:-1240,y:profile.heightAt(750,-1240)+3.6,t:[810,24,-1223],h:3.6},
 overview:{x:955,z:-1034,y:profile.heightAt(910,-1080)+92,t:[760,18,-1160],h:92},
 mid:{x:790,z:-1107,y:profile.heightAt(790,-1107)+31,t:[770,17,-1225],h:31}}[view];
 const p={x:specs.x,z:specs.z,y:specs.y,walking:specs.h<4};
 camera.position.set(p.x,p.y,p.z);camera.lookAt(...specs.t);camera.updateMatrixWorld(true);wet.detail.value=tier==='low'?0:tier==='medium'?1:2;renderer.shadowMap.enabled=tier!=='low';
 terrain.setTier(tier);for(let i=0;i<20;i++){terrain.prepare(p,{frameToken:100+i});terrain.update(p,{frameToken:100+i});}
 architecture.setTier(tier);architecture.prepare(p,camera,{heightAboveGround:specs.h});frontages?.setTier(tier);frontages?.prepare(p);
 sun.target.position.set(specs.t[0],15,specs.t[2]);sun.position.set(specs.t[0]-58,64,specs.t[2]+35);scene.updateMatrixWorld(true);
 renderer.render(scene,camera);return{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError(),architecture:architecture.stats,frontageRamps:frontages?.stats.ramps,townBuildings:architecture.plan.placements.filter(p=>p.architectureDistrict==='cedar-junction').length};
};
window.cedarArchitectureReady=true;
