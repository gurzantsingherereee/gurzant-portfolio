// Actual rendering fixture: no generated concept art, no substitute height mesh.
import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate} from '../assets/drone/southeast-geography-candidate.js';
import {createAstraPeakProfile,ASTRA_PEAK,astraTrailPoint} from '../assets/drone/astra-peak-geography.js';
import {createAstraSnowfall} from '../assets/drone/astra-peak-visual.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';
const W=960,H=600,errors=[],renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.debug.onShaderError=(gl,program,vertex,fragment)=>errors.push({program:gl.getProgramInfoLog(program),vertex:gl.getShaderInfoLog(vertex),fragment:gl.getShaderInfoLog(fragment)});document.body.append(renderer.domElement);
const scene=new T.Scene();scene.background=new T.Color('#a7bdcf');scene.fog=new T.Fog('#a7bdcf',900,5100);
scene.add(new T.HemisphereLight('#d5e9ff','#817765',1.75));
const sun=new T.DirectionalLight('#ffddb4',2.65);sun.position.set(ASTRA_PEAK.x-500,1800,ASTRA_PEAK.z-350);sun.target.position.set(ASTRA_PEAK.x,800,ASTRA_PEAK.z);scene.add(sun,sun.target);
const base=createContinentalProfile({heightAt:()=>5,waterAt:()=>null},{geography:southeastGeographyCandidate});
const profile=createAstraPeakProfile(base),terrain=createContinentalTerrain(scene,{profile,tier:'low'}),snow=createAstraSnowfall(scene,{profile,tier:'low'});
const camera=new T.PerspectiveCamera(54,W/H,.12,6500);let token=0;
function draw(){withFloatingOrigin(scene,camera,()=>renderer.render(scene,camera));}
window.sampleAstra=async(view,tier='low')=>{
 const p=astraTrailPoint(view==='summit'?28:view==='slope'?870:view==='wide'?2500:2730),g=profile.heightAt(p.x,p.z);
 terrain.setTier(tier);snow.setTier(tier);
 if(view==='summit'){camera.position.set(p.x+6,g+5,p.z+10);camera.lookAt(ASTRA_PEAK.x,1449,ASTRA_PEAK.z);}
 else if(view==='wide'){camera.position.set(p.x,g+330,p.z);camera.lookAt(ASTRA_PEAK.x,1050,ASTRA_PEAK.z);}
 else if(view==='slope'){camera.position.set(p.x+4,g+4,p.z+7);camera.lookAt(ASTRA_PEAK.x,1390,ASTRA_PEAK.z);}
 else{camera.position.set(p.x,g+12,p.z);camera.lookAt(ASTRA_PEAK.x,550,ASTRA_PEAK.z);}
 for(let i=0;i<95;i++){terrain.prepare(camera.position,{frameToken:++token});terrain.update(camera.position,{frameToken:token});}
 snow.update(camera.position,8,'clear');draw();await new Promise(r=>setTimeout(r,150));draw();
 return {view,tier,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,points:renderer.info.render.points,glError:renderer.getContext().getError(),shaderErrors:[...errors],snow:snow.stats,terrain:terrain.stats.loaded};
};
window.astraReady=true;
