import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {WOODLAND_SWIM_SITE} from '../assets/drone/regional-swim-site.js';
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});
renderer.setSize(390,550);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#a3bccd');scene.fog=new T.Fog('#a3bccd',170,2100);
const clock={value:0},skyUniform={clock,top:{value:new T.Color('#87b7d3')},horizon:{value:new T.Color('#d9b4a6')},sun:{value:new T.Vector3(.45,.24,.86).normalize()},night:{value:0},weather:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(1800,25,15),new T.ShaderMaterial({uniforms:skyUniform,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 top,horizon;void main(){gl_FragColor=vec4(mix(horizon,top,smoothstep(0.,.65,normalize(p).y)),1.);\n#include <colorspace_fragment>\n}'}));
scene.add(sky);scene.add(new T.HemisphereLight('#ccdce8','#7a6c50',2));const sun=new T.DirectionalLight('#fff1d3',2);sun.position.copy(skyUniform.sun.value).multiplyScalar(100);scene.add(sun);
const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),stream=createContinentalTerrain(scene,{profile,tier:'low'});
const {x,z}=WOODLAND_SWIM_SITE,level=profile.waterAt(x,z-150).level,player={x,z:z-150,y:level+.5};
stream.setOrigin(x,z);for(let i=0;i<55;i++){stream.prepare(player,{frameToken:i});stream.update(player,{frameToken:i});}
const water=[];stream.root.traverse(o=>{if(o.name==='Continental water surface')water.push(o)});const rippled=stream.regionalWaterMaterial;
const plain=new T.MeshStandardMaterial({color:0x337d87,roughness:.28,metalness:.15,side:T.DoubleSide}),camera=new T.PerspectiveCamera(66,390/550,.075,1800);
function sample(kind,t=0){
 clock.value=t;for(const o of water)o.material=kind==='baseline'?plain:rippled;
 const underwater=kind==='underwater';camera.position.set(0,level+(underwater?-.5:1.4),-150);
 camera.lookAt(10,level+(underwater?.4:0),-175);
 scene.background.set(underwater?'#276e76':'#a3bccd');scene.fog.color.copy(scene.background);scene.fog.near=underwater?0:170;scene.fog.far=underwater?26:2100;sky.visible=!underwater;sky.position.copy(camera.position);
 renderer.render(scene,camera);
 const data=new Uint8Array(390*550*4);const gl=renderer.getContext();gl.readPixels(0,0,390,550,gl.RGBA,gl.UNSIGNED_BYTE,data);
 return{data:Array.from(data),draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:gl.getError()};
}
window.airWaterSample=sample;window.airWaterReady=true;
