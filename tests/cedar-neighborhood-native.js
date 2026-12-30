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
import {createCedarCivic} from '../assets/drone/cedar-civic.js';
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
const originalPilot=new URLSearchParams(location.search).get('appearance')==='original';const plots=prepareCedarArchitecturePlots(cedar.plots).map(p=>originalPilot?{...p,appearance:undefined}:p);
const profile=cedar.profile,terrain=createContinentalTerrain(scene,{profile,tier:'low'}),architecture=createCapitalArchitecture(scene,{plots:[...network.plots,...plots],profile,tier:'high'}),frontages=createCedarFrontages(scene,{cedar,architecture,tier:'high'}),civic=createCedarCivic(scene,{profile,tier:'high',physicalTileAt:(x,z)=>terrain.hasTileAt(x,z)});
const camera=new T.PerspectiveCamera(65,1000/640,.075,1600),origin={x:780,z:-1000,y:profile.heightAt(780,-1000)+2.2,walking:true};
for(let i=0;i<45;i++){terrain.prepare(origin,{frameToken:i});terrain.update(origin,{frameToken:i});}
camera.position.set(780,origin.y+2,-998);camera.lookAt(650,origin.y+5,-1000);camera.updateMatrixWorld(true);architecture.prepare(origin,camera,{heightAboveGround:2});await architecture.ready;
const hdr=await loadDowntownHDR(renderer).catch(()=>null);if(hdr){scene.environment=hdr.target.texture;scene.environmentIntensity=.61;}
window.sampleCedarNeighborhood=(view='street',tier='high')=>{
 const ground=(x,z)=>profile.heightAt(x,z),specs={
 pilot:{x:850,z:-1209,y:ground(850,-1209)+2.25,t:[889,17,-1193],h:2.25},
 pilotMid:{x:846,z:-1221,y:ground(846,-1221)+16,t:[872,16,-1191],h:16},
 mews:{x:840,z:-1206,y:ground(840,-1206)+2.25,t:[908,16,-1206],h:2.25},
 main:{x:748,z:-1000,y:ground(748,-1000)+2.45,t:[910,14,-1000],h:2.45},
 market:{x:780,z:-989,y:ground(780,-989)+2.0,t:[780,11,-941],h:2.0},
 park:{x:680,z:-1059,y:ground(680,-1059)+2.1,t:[680,12,-1022],h:2.1},
 residential:{x:641,z:-1080,y:ground(641,-1080)+2.4,t:[810,15,-1080],h:2.4},
 overview:{x:982,z:-860,y:ground(910,-920)+139,t:[755,18,-1085],h:139}
 }[view];
 const p={x:specs.x,z:specs.z,y:specs.y,walking:specs.h<4};
 camera.position.set(p.x,p.y,p.z);camera.lookAt(...specs.t);camera.updateMatrixWorld(true);wet.detail.value=tier==='low'?0:tier==='medium'?1:2;renderer.shadowMap.enabled=tier!=='low';
 terrain.setTier(tier);for(let i=0;i<20;i++){terrain.prepare(p,{frameToken:100+i});terrain.update(p,{frameToken:100+i});}
 architecture.setTier(tier);architecture.prepare(p,camera,{heightAboveGround:specs.h});frontages?.setTier(tier);frontages?.prepare(p);civic.setTier(tier);civic.update(p);
 sun.target.position.set(specs.t[0],15,specs.t[2]);sun.position.set(specs.t[0]-58,64,specs.t[2]+35);scene.updateMatrixWorld(true);
 renderer.render(scene,camera);return{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError(),architecture:architecture.stats,frontageRamps:frontages?.stats.ramps,landmarks:frontages.landmarks.stats,civic:civic.stats,townBuildings:architecture.plan.placements.filter(p=>p.architectureDistrict==='cedar-junction').length};
};
window.cedarNeighborhoodReady=true;
