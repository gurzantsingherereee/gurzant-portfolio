import * as T from 'three';
import {createDowntown,loadDowntownHDR} from '../assets/drone/downtown.js';
import {districtProjects} from '../assets/drone/projects.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(950,600);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;renderer.outputColorSpace=T.SRGBColorSpace;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#c9d3d7');scene.fog=new T.Fog('#c9d3d7',55,170);scene.add(new T.HemisphereLight('#fff0d1','#b2a087',1.5));
const sun=new T.DirectionalLight('#ffcf92',2.75);sun.position.set(-22,30,35);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-42,right:42,top:42,bottom:-42,near:1,far:125});sun.shadow.normalBias=.025;sun.shadow.bias=-.00015;scene.add(sun);
const camera=new T.PerspectiveCamera(60,950/600,.1,200);
const texLoader=new T.TextureLoader(),textures=new Map();
for(const item of districtProjects.tech){if(!item.image)continue;try{const t=await texLoader.loadAsync(item.image);t.colorSpace=T.SRGBColorSpace;textures.set(item.id,t)}catch{}}
const model=createDowntown(scene,textures,false,{x:0,z:0},new T.MeshStandardMaterial({color:'#466a72',roughness:.36}),{value:0,detail:{value:2}});
await model.ready;
const hdr=await loadDowntownHDR(renderer).catch(()=>null);if(hdr){scene.environment=hdr.target.texture;scene.environmentIntensity=.65;}
const facade=model.root.getObjectByName('Downtown boulevard authored architecture');
window.sampleDowntown=(view='street',mode='after',tier='high')=>{
 model.setRenderTier(tier);model.restoreRenderStreams();facade.visible=mode==='after';
 const v={street:[-5,3.3,24,-5,7,-26],side:[-5,2.6,24,-18,2.8,29],north:[-5,7,-37,-4,8,23],close:[-8,3.5,25,-18,7,30]}[view];
 camera.position.set(...v.slice(0,3));camera.lookAt(...v.slice(3));
 renderer.render(scene,camera);return{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError(),stats:facade.userData};
};
window.downtownReady=true;
