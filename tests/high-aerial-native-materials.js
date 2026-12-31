// Scoped native browser rendering of actual retained/streamed terrain owners.
// Not the complete world controller or a physical iPhone benchmark.
import * as T from 'three';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate as geography} from '../assets/drone/southeast-geography-candidate.js';
import {createDistantVista} from '../assets/drone/environment-vista.js';
import {cameraPose,freshFlight} from '../assets/drone/flight.js';
import {cameraFov} from '../assets/drone/camera-profiles.js';
import {moodFor} from '../assets/drone/visual-quality.js';
const out=document.querySelector('#result'),messages=[],oldError=console.error;
console.error=(...args)=>{messages.push(args.map(String).join(' '));oldError(...args)};
window.addEventListener('error',e=>messages.push(e.message));
window.addEventListener('unhandledrejection',e=>messages.push(String(e.reason)));
try{
 const w=393,h=722,renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:false});renderer.setSize(w,h,false);renderer.setPixelRatio(1);
 document.body.insertBefore(renderer.domElement,out);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 renderer.debug.onShaderError=(gl,program,vs,fs)=>{throw Error([gl.getProgramInfoLog(program),gl.getShaderInfoLog(vs),gl.getShaderInfoLog(fs)].join('\n'))};
 const scene=new T.Scene(),mood=moodFor('sunset','clear','low');scene.background=new T.Color(mood.fogColor);scene.fog=new T.FogExp2(mood.fogColor,.00045);
 const sun=new T.DirectionalLight(0xffdfb5,2.7);sun.position.set(-400,600,350);scene.add(sun,new T.HemisphereLight(0xc1d5ed,0x697b44,2.2));
 const base=createOrganicTerrainProfile(ORGANIC_CITY),city=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true,reservoirVisuals:false}),distant=createDistantVista(scene,base,{lite:true});
 const profile=createContinentalProfile(base,{capitalGround:city.ground,capitalGrid:city.stats.grid,geography}),tiles=createContinentalTerrain(scene,{profile,tier:'low',photoFoliage:false});
 const s={...freshFlight(),x:-2000,z:1500,y:120,yaw:Math.PI,rideMode:'drone'};
 for(let i=0;i<75;i++){tiles.prepare(s,{frameToken:i+1});tiles.update(s,{frameToken:i+1});}
 const pose=cameraPose(s,0),cam=new T.PerspectiveCamera(cameraFov('drone',0,{portrait:true,speed:0}),w/h,.075,3800);cam.position.fromArray(pose.position);cam.lookAt(...pose.target);
 const report={scope:'retained/streamed actual material smoke only',renderer:renderer.getContext().getParameter(renderer.getContext().VERSION),pictures:{},frames:[]};
 for(const near of [.075,1]){cam.near=near;cam.updateProjectionMatrix();renderer.render(scene,cam);const gl=renderer.getContext(),err=gl.getError();if(err)throw Error('native GL error '+err);
  const pixels=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError())throw Error('read error');
  let variation=0;for(let i=4;i<pixels.length;i+=4)if(pixels[i]!==pixels[0]||pixels[i+1]!==pixels[1]||pixels[i+2]!==pixels[2])variation++;
  if(variation<100)throw Error('blank terrain frame');report.frames.push({near,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,nonuniformPixels:variation});report.pictures['near-'+near]=renderer.domElement.toDataURL('image/png');}
 report.consoleErrors=messages;if(messages.length)throw Error(messages.join('\n'));out.textContent=JSON.stringify(report);document.title='PASS';tiles.dispose();distant.dispose();city.dispose();renderer.dispose();
}catch(e){out.textContent=JSON.stringify({error:e.stack||String(e),messages});document.title='FAIL';}
