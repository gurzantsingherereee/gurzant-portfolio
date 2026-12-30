import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {MOUNTAIN_LAKE,planMountainForest} from '../assets/drone/planning/mountain-geography.js';
import {createWaterSurface} from '../assets/drone/water-surface.js';
import {createGroundPBR} from '../assets/drone/ground-materials.js';
import {citySurface} from '../assets/drone/surface-shaders.js';
import {createForestVegetation} from '../assets/drone/forest-vegetation.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1000,650);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;document.body.append(renderer.domElement);
const profile=createOrganicTerrainProfile(ORGANIC_CITY),views={aerial:[-52,86,-359,-108,6,-446],bank:[-117,7.65,-511,-104,7,-447],shore:[-172,8.2,-433,-104,6,-445]};
const camera=new T.PerspectiveCamera(64,1000/650,.06,1700);const scenes=[];
function make(enabled,lazy=false){
 const scene=new T.Scene();scene.background=new T.Color('#bfced4');scene.fog=new T.Fog('#bfced4',280,1600);
 const sky={top:{value:new T.Color('#83b7d0')},haze:{value:new T.Color('#b8ccce')},hdrSky:{value:new T.Texture()},hdrMix:{value:0},hdrRotation:{value:0},hdrExposure:{value:1}};
 const water=createWaterSurface(sky,true),w=water.uniforms;w.sun.value.set(.55,.47,.69).normalize();w.base.value.set('#277b81');w.horizon.value.set('#b7d1d2');
 const groundPBR=createGroundPBR({tier:'low'});
 const terrain=createOrganicTerrain(scene,ORGANIC_CITY,{profile,lite:true,groundTexture:groundPBR.map,waterMaterial:water.material,reservoirVisuals:enabled,lazyReservoir:lazy});
 groundPBR.bind(terrain.ground.material);const cityWet={value:0,detail:{value:0},clock:{value:0}};citySurface(terrain.ground.material,'terrain',cityWet);
 const trees=planMountainForest(profile).map(p=>({...p,y:grassMeshHeight(terrain.ground,terrain.stats.grid,p.x,p.z)}));const forest=createForestVegetation(scene,trees,{tier:'low'});
 scene.add(new T.HemisphereLight('#d6e7f9','#9f8d69',2.2));const sun=new T.DirectionalLight('#ffe8c6',2.6);sun.position.copy(w.sun.value).multiplyScalar(100);scene.add(sun);
 return{scene,water,terrain,groundPBR,cityWet,forest};
}
scenes.push(make(false),make(true),make(true,true));
window.prepareDeferred=()=>{const f=scenes[2].terrain.reservoirFinish;let i=0;while(!f.stats.ready&&i++<1800)f.update({x:0,z:0},i*.016);for(let n=0;n<25;n++)f.update({x:-116,z:-510},(++i)*.016);return f.stats;};
window.reservoirSample=(enabled,view,tier,t=1.0)=>{
 const sceneKit=scenes[enabled===2?2:enabled?1:0],{scene,water,terrain,groundPBR,cityWet,forest}=sceneKit;
 const d=tier==='low'?0:tier==='medium'?1:2;water.uniforms.detail.value=d;water.uniforms.time.value=t;cityWet.detail.value=d;cityWet.clock.value=t;groundPBR.setTier(tier);terrain.reservoirFinish?.setTier(tier);
 const v=views[view];camera.position.set(...v.slice(0,3));camera.lookAt(...v.slice(3));forest.update(camera,tier,{player:{x:v[0],y:v[1],z:v[2]},height:v[1]-profile.heightAt(v[0],v[2])});
 renderer.render(scene,camera);const gl=renderer.getContext();
 return{calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:gl.getError(),finish:terrain.reservoirFinish?.stats||null};
};window.reservoirReady=true;
