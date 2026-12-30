// Isolated visual inspection of actual surveyed station plans. This is NOT a
// full gameplay/world screenshot; a neutral backdrop exposes each shelter.
// Prepare fixture: AIR_STATION_PLAN_EXPORT=tests/actual-station-plans.local.json
// node tests/regional-station-architecture-proof.mjs; then open this page locally.
import * as T from 'three';import {createMountainRail} from '../assets/drone/mountain-rail.js';import {withFloatingOrigin} from '../assets/drone/world-origin.js';
const response=await fetch('/tests/actual-station-plans.local.json');const plans=await response.json(),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(1100,700);renderer.setPixelRatio(1);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;document.body.append(renderer.domElement);
let last=null;
// Exact prior station visuals, copied into this comparison harness only. Old
// physical island, track and train geometry come from the SAME real factory.
function before(scene,station,visual){
 visual.root.visible=false;const root=new T.Group();scene.add(root);root.position.set(station.x,station.platformY,station.z);root.rotation.y=Math.atan2(-station.dz,station.dx);const g=new T.BoxGeometry(1,1,1),blue=new T.MeshStandardMaterial({color:0x214d7c,roughness:.45,metalness:.25}),rail=new T.MeshStandardMaterial({color:0x909a9e,roughness:.32,metalness:.72,side:T.DoubleSide});const box=(x,y,z,w,h,d,m)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);root.add(o)};for(const x of [-9,9])box(x,1.55,1.34,.18,3.1,.18,rail);box(0,3.15,0,24,.18,3.55,blue);box(0,2.78,0,7,.48,.14,blue);const c=document.createElement('canvas');c.width=512;c.height=100;const ctx=c.getContext('2d');ctx.fillStyle='#194364';ctx.fillRect(0,0,512,100);ctx.fillStyle='#fff6de';ctx.textAlign='center';ctx.font='bold 30px sans-serif';ctx.fillText(station.name.replace(/ rail station$/i,'').toUpperCase(),256,48,496);ctx.font='17px sans-serif';ctx.fillText('AIR REGIONAL RAIL · OPEN GUIDEWAY',256,77,496);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}),plane=new T.PlaneGeometry(7,.68),o=new T.Mesh(plane,m);o.position.set(0,2.78,0);root.add(o);return{root,dispose(){root.removeFromParent();g.dispose();blue.dispose();rail.dispose();tex.dispose();m.dispose();plane.dispose()}};
}
const entries=plans.flatMap((plan,i)=>plan.stations.map(s=>({plan,s,i}))),ids=['rail-north-ridge-road','rail-east-country-railhead','rail-west-ridge-market','rail-sandstone-approach','rail-sandstone-east-interchange','rail-east-reach-approach'];if(!ids.every(id=>entries.some(e=>e.s.id===id)))throw Error('Missing surveyed station plans');
window.stationComparison=async(id,old=false,close=false)=>{
 const {plan,s}=entries.find(e=>e.s.id===id);last?.dispose();const scene=new T.Scene();scene.background=new T.Color('#d9e3e6');scene.add(new T.HemisphereLight('#fff7e8','#8f9c97',2.3));const sun=new T.DirectionalLight('#ffdfab',2.8);sun.position.set(-40,90,55);scene.add(sun);
 // Station canopy, rail/deck and buffer geometry are exact source plan;
 // omit surrounding terrain and piers here rather than inventing terrain.
 const p={...plan,streamRail:true,pierDs:[]},rail=createMountainRail(scene,{plan:p,profile:{heightAt:()=>s.platformY-1.2}});rail.update(plan.travel*.5+7,s);const root=rail.root.getObjectByName('Regional station architectural shelter: '+s.name);let previous=null;if(old)previous=before(scene,s,{root});
 const cam=new T.PerspectiveCamera(close?48:53,1100/700,.05,120),local=(x,y,z)=>new T.Vector3(s.x+s.dx*x-s.dz*z,s.platformY+y,s.z+s.dz*x+s.dx*z);
 cam.position.copy(close?local(0,1.65,15.2):local(16,4.3,13.5));cam.lookAt(close?local(0,2.75,0):local(-1,1.8,0));
 withFloatingOrigin(scene,cam,()=>renderer.render(scene,cam));const visualDraws=old?previous.root.children.length:root.children.length,result={id,old,close,draws:renderer.info.render.calls,triangles:renderer.info.render.triangles,visualDraws,error:renderer.getContext().getError(),station:s.name};last={dispose(){previous?.dispose();rail.dispose()}};return result;
};
window.stationNativeReady=true;
