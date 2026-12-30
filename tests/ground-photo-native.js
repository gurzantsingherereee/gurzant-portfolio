import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createWinterSurface} from '../assets/drone/winter-surface.js';
const scene=new T.Scene();scene.background=new T.Color('#a5c6dc');
scene.add(new T.HemisphereLight(0xdfeaff,0x8e806a,2));const sun=new T.DirectionalLight(0xffedc2,2);sun.position.set(30,65,40);scene.add(sun);
const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});r.setPixelRatio(1);r.setSize(640,400);r.toneMapping=T.ACESFilmicToneMapping;
document.body.append(r.domElement);
const p=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),terrain=createContinentalTerrain(scene,{profile:p,tier:'low'});
const x=100,z=-1260,pos={x,y:p.heightAt(x,z)+7,z};
for(let i=0;i<8;i++){terrain.prepare(pos,{frameToken:i});terrain.update(pos,{frameToken:i})}
const cam=new T.PerspectiveCamera(64,640/400,.1,300);cam.position.set(x,pos.y,z);cam.lookAt(x+14,p.heightAt(x+14,z-18)+1,z-18);
const winter=createWinterSurface(scene,{roots:[terrain.root],tier:'low'});
window.groundPhoto=async(tier='low',snow=false)=>{
 terrain.setTier(tier);winter.setTier(tier);winter.setWeather(snow?'snow':'clear');
 const deadline=performance.now()+20000;
 while(terrain.stats.terrainPBR?.photoStatus!=='ready'&&performance.now()<deadline)await new Promise(a=>setTimeout(a,100));
 r.render(scene,cam);const gl=r.getContext(),pixels=new Uint8Array(32*32*4);gl.readPixels(304,25,32,32,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
 return {stats:terrain.stats.terrainPBR,glError:gl.getError(),pixelVariations:new Set(Array.from(pixels).filter((v,i)=>i%4===0)).size,draws:r.info.render.calls,triangles:r.info.render.triangles};
};
window.fixtureReady=true;
