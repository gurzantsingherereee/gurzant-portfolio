import * as T from 'three';
// Real authored window emissions are varied by time. Preserve artwork, sign pixels, vehicle textures.
export function windowIntensity(time,baseline=1){return baseline*(time==='night'?2.85:time==='day'?.24:1.05)}
export function lightLevel(time){return time==='night'?1:time==='sunset'?.36:0}
export function collectWindowMaterials(root,registry=new Map()){
 root?.traverse(o=>{
  if(!o.isMesh)return;
  for(const m of [].concat(o.material||[])){
   if(!m?.isMeshStandardMaterial||!m.emissive||registry.has(m))continue;
   if(!/window|glass.*warm|glass.*bright|warm.*glass|lit.?pane/i.test(m.name||''))continue;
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
 const limit=lite?3:6,lights=Array.from({length:limit},()=>{const l=new T.PointLight('#ffd39e',0,13,2);l.castShadow=false;root.add(l);return l;});
 const materials=new Map();let time='sunset',weather='clear',lastScan=-Infinity,lastLight=-Infinity,dirty=true;
 function set(t,w){time=t;weather=w;dirty=true;updateWindowMaterials(materials,time)}
 function update(s,elapsed){
  if(dirty||elapsed-lastScan>4){collectWindowMaterials(scene,materials);updateWindowMaterials(materials,time);lastScan=elapsed;dirty=false;}
  if(elapsed-lastLight<.27)return;lastLight=elapsed;
  const near=nearestLampPositions(positions,s,limit),level=lightLevel(time)*(weather==='rain'?1.15:1);
  lights.forEach((l,i)=>{const p=near[i];l.visible=!!p&&level>.01;if(p){l.position.set(p.x,p.y,p.z);l.intensity=(lite?16:24)*level;}else l.intensity=0});
 }
 return{set,update,materials,lights,dispose(){materials.clear();root.removeFromParent();lights.forEach(l=>l.dispose?.())}};
}
