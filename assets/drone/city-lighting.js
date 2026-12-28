import * as T from 'three';
import {tierBudget,makeVisualReadability} from './visual-quality.js';
// Real authored window emissions are varied by time. Preserve artwork, sign pixels, vehicle textures.
export function windowIntensity(time,baseline=1){return baseline*(time==='night'?2.85:time==='day'?.24:1.05)}
export function lightLevel(time){return time==='night'?1:time==='sunset'?.36:0}
export function collectWindowMaterials(root,registry=new Map()){
 root?.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [].concat(o.material||[])){
   if(!m?.isMeshStandardMaterial||!m.emissive||registry.has(m))continue;
   if(!/window|glass.*warm|glass.*bright|warm.*glass|lit.?pane|^headlamp$|^tail$/i.test(m.name||''))continue;
   if(m.emissive.r+m.emissive.g+m.emissive.b<.001)continue;
   registry.set(m,Number.isFinite(m.emissiveIntensity)?m.emissiveIntensity:1);
  }
 });return registry;
}
export function updateWindowMaterials(registry,time){for(const [m,base] of registry)m.emissiveIntensity=windowIntensity(time,base)}
// Lights remain fixed at actual lamp heads; nearest pool avoids adding hundreds of costly globals.
export function nearestLampPositions(positions,s,limit=6,radius=68){
 return positions.map(p=>({p,d:(s.x-p.x)**2+(s.z-p.z)**2})).filter(o=>o.d<radius*radius)
  .sort((a,b)=>a.d-b.d).slice(0,limit).map(o=>o.p);
}
export function createCityLighting(scene,positions,{lite=false}={}){
 const root=new T.Group();root.name='city-lighting-nearest-pool';scene.add(root);
 const lights=Array.from({length:5},()=>{const l=new T.PointLight('#ffddb3',0,13,2);l.castShadow=false;root.add(l);return l;});
 const materials=new Map(),readability=makeVisualReadability();let time='sunset',weather='clear',tier=lite?'low':'high',lastScan=-Infinity,lastLight=-Infinity,dirty=true;
 function set(t,w){time=t;weather=w;dirty=true;updateWindowMaterials(materials,time)}
 function setTier(t){tier=t;lastLight=-Infinity;dirty=true}
 function update(s,elapsed){
  if(dirty||elapsed-lastScan>5||elapsed<lastScan){collectWindowMaterials(scene,materials);updateWindowMaterials(materials,time);readability.scan(scene);lastScan=elapsed;dirty=false;}
  if(elapsed-lastLight<.34&&elapsed>=lastLight)return;lastLight=elapsed;
  const b=tierBudget(tier),near=nearestLampPositions(positions,s,b.lamps,b.lampRadius),level=lightLevel(time)*(weather==='rain'?1.10:1);
  // Stable active pool: don't recompile every mesh when a lamp enters/leaves the radius.
  // Day disables the pool once; night keeps the tier's fixed count with spare intensity 0.
  lights.forEach((l,i)=>{const p=near[i];l.visible=i<b.lamps&&level>.01;if(p){l.position.set(p.x,p.y,p.z);l.intensity=(tier==='low'?17:23)*level;}else l.intensity=0});
 }
 return{set,setTier,setEnvironment(value){readability.setEnvironment(value);dirty=true},update,materials,lights,dispose(){materials.clear();readability.dispose();root.removeFromParent();lights.forEach(l=>l.dispose?.())}};
}
