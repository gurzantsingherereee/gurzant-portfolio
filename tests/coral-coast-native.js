import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createRegionalHotel} from '../assets/drone/regional-hotel.js';
import {CORAL_COVE} from '../assets/drone/coral-coast-geography.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1000,650);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#a7c8dd');scene.fog=new T.Fog('#a7c8dd',480,1500);
const skyUniform={clock:{value:0},top:{value:new T.Color('#83b5d4')},horizon:{value:new T.Color('#ebc9a8')},sun:{value:new T.Vector3(.56,.41,.65).normalize()},night:{value:0},weather:{value:0}};
const sky=new T.Mesh(new T.SphereGeometry(2500,32,18),new T.ShaderMaterial({uniforms:skyUniform,side:T.BackSide,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 top,horizon;void main(){gl_FragColor=vec4(mix(horizon,top,smoothstep(0.,.68,normalize(p).y)),1.);\n#include <colorspace_fragment>\n}'}));scene.add(sky);
scene.add(new T.HemisphereLight('#d2e8ff','#9c9671',2));const sun=new T.DirectionalLight('#ffe8bb',2.0);sun.position.copy(skyUniform.sun.value).multiplyScalar(100);scene.add(sun);
const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),terrain=createContinentalTerrain(scene,{profile,tier:'low'}),{x,z}=CORAL_COVE,hotel=createRegionalHotel(scene,{profile,tier:'low',physicalTileAt:terrain.physicalTileAt,nearObstacles:terrain.nearPlannedObstacles});
const camera=new T.PerspectiveCamera(64,1000/650,.075,3500);
function frame(pos,t){
 for(let i=0;i<60;i++){terrain.prepare(pos,{frameToken:i});terrain.update(pos,{frameToken:i});terrain.update(pos,{frameToken:i,elapsed:t});}hotel.update(pos);sky.position.set(pos.x,pos.y,pos.z);skyUniform.clock.value=t;
}
window.coastSample=(view,t=0,tier='low')=>{terrain.setTier(tier);const v={aerial:[240,166,128,-100,10,-30],beach:[0,2.7,0,-100,12,-35],offshore:[175,11,86,-20,15,-15],island:[410,68,-110,306,12,-200]}[view];const pos={x:x+v[0],y:v[1],z:z+v[2]};frame(pos,t);camera.position.set(pos.x,pos.y,pos.z);camera.lookAt(x+v[3],v[4],z+v[5]);withFloatingOrigin(scene,camera,()=>renderer.render(scene,camera));return {calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError(),stats:terrain.stats,hotel:hotel.stats,spray:terrain.coralSprayCount};};
window.coastReady=true;
