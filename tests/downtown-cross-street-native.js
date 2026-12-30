// Controlled same-camera actual authored Downtown/CC0 model fixture.
// It does not mount the complete city, player or CPU/GPU traffic simulation.
import * as T from 'three';
import {createGreeneryAssets} from '../assets/drone/greenery.js';
import {createDowntown,loadDowntownHDR} from '../assets/drone/downtown.js';
import {planDowntownStreetFurniture} from '../assets/drone/downtown-street-furniture.js';
import {surveyPlacement} from '../assets/drone/organic-placement.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {originalPaverPBR} from '../assets/drone/road-materials.js';
import {citySurface} from '../assets/drone/surface-shaders.js';
import {districtProjects} from '../assets/drone/projects.js';
import archive from '../assets/drone/planning/organic-architecture-data.json';
import asphaltAlbedo from '../assets/drone/avenue/asphalt_diff_512.webp?url';
import asphaltNormal from '../assets/drone/avenue/asphalt_normal_512.webp?url';
import asphaltARM from '../assets/drone/avenue/asphalt_arm_512.webp?url';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(960,620);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const d={x:113,z:-90};
const scene=new T.Scene();scene.background=new T.Color('#bfc3c0');scene.fog=new T.Fog('#bfc3c0',55,190);scene.add(new T.HemisphereLight('#ffe6c8','#82796a',1.24));
const sun=new T.DirectionalLight('#ffd4a0',3.1);sun.position.set(d.x-22,34,d.z+38);sun.target.position.set(d.x,0,d.z);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-36,right:36,top:36,bottom:-36,near:1,far:110});sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;scene.add(sun,sun.target);
const camera=new T.PerspectiveCamera(57,960/620,.07,210);
const texLoader=new T.TextureLoader(),textures=new Map(),wet={value:0,detail:{value:2},clock:{value:0}};
async function tile(url,srgb=false){const t=await texLoader.loadAsync(url);t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
const [albedo,normal,arm]=await Promise.all([tile(asphaltAlbedo,true),tile(asphaltNormal),tile(asphaltARM)]);
const road=new T.MeshStandardMaterial({color:'#d5d5d5',map:albedo,normalMap:normal,roughnessMap:arm,aoMap:arm,aoMapIntensity:.53,metalness:0,roughness:1,normalScale:new T.Vector2(.48,.48)});
citySurface(road,'road',wet);
const paver=originalPaverPBR(),paving=new T.MeshStandardMaterial({color:'#dedbd2',map:paver.map,normalMap:paver.normal,roughnessMap:paver.arm,aoMap:paver.arm,aoMapIntensity:.45,metalness:0,roughness:.88,normalScale:new T.Vector2(.53,.53)});
paving.userData.cityNearNormal=true;citySurface(paving,'concrete',wet);
for(const item of districtProjects.tech){if(!item.image)continue;try{const t=await texLoader.loadAsync(item.image);t.colorSpace=T.SRGBColorSpace;textures.set(item.id,t)}catch{}}
const terrain=createOrganicTerrainProfile(ORGANIC_CITY,{plots:archive.lots.map(l=>({...l.bounds,y:l.building.y})),protectedBounds:archive.fixed});
const survey=surveyPlacement({graph:ORGANIC_CITY,fixed:archive.fixed,terrain}),plan=planDowntownStreetFurniture(d,survey,{terrain,graph:ORGANIC_CITY});
const model=createDowntown(scene,textures,false,d,new T.MeshStandardMaterial({color:'#466a72',roughness:.36}),wet,{furniturePlan:plan,sharedRoad:road,sharedPaving:paving,greeneryAssets:createGreeneryAssets()});
await model.ready;const photo=model.photographicFacade;if(!await photo.ready)throw Error('Photo material failed: '+JSON.stringify(photo.stats));const trees=model.root.getObjectByName('Downtown surveyed neem row');if(!trees)throw Error('No tree row '+JSON.stringify(model.root.userData.curbTrees));
const hdr=await loadDowntownHDR(renderer).catch(()=>null);if(hdr){scene.environment=hdr.target.texture;scene.environmentIntensity=.6;}
const cross=model.root.getObjectByName('Downtown cross-street inhabited facade');if(!cross)throw Error('No cross street');
const props=model.root.getObjectByName('Poly Haven Downtown street furniture');
if(!props)throw Error('Licensed street furniture did not mount: '+JSON.stringify(model.root.userData.streetFurniture));
window.sampleDowntownCrossStreet=(view='street',mode='after',tier='high')=>{
 model.setRenderTier(tier);model.restoreRenderStreams();props.visible=true;photo.setEnabled(true);trees.visible=true;cross.visible=mode==='after';wet.detail.value=tier==='low'?0:tier==='medium'?1:2;
 const v={street:[-37,1.85,-1,-6,4,0],window:[-20.9,1.72,.9,-20.9,1.5,9],overview:[-39,11,0,-5,12,0]}[view];
 camera.position.set(v[0]+d.x,v[1],v[2]+d.z);camera.lookAt(v[3]+d.x,v[4],v[5]+d.z);
 renderer.render(scene,camera);const gl=renderer.getContext();
 return{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:gl.getError(),stats:props.userData,photo:photo.stats,trees:trees.userData,crossStreet:cross.userData};
};
window.downtownCrossStreetReady=true;
