// Original reversible AIR winter preset. Bounded, shared material decoration
// only on explicitly registered travel surfaces and known ground/grass meshes.
// No extra terrain mesh, texture load, collision change, or per-frame upload.
import * as T from 'three';
const KINDS=new Set(['terrain','road','paving','grass']);
const budgets=Object.freeze({low:48,medium:112,high:192});
const capacity=budgets.high;
const quality=t=>Object.hasOwn(budgets,t)?t:'low';
const seed=n=>{const f=Math.sin(n*127.1+31.17)*43758.5453;return f-Math.floor(f)};
const list=x=>typeof x==='function'?x()||[]:x||[];
const asMaterial=m=>m?.isMaterial?m:m?.material?.isMaterial?m.material:null;
// Deliberately narrow semantic selectors. The parent passes just known roots;
// never classify a random facade, vehicle or ocean by a broad name substring.
export function snowSurfaceKind(mesh){
 if(!mesh?.isMesh)return null;
 if(mesh.userData?.trafficRoadSurface===true)return 'road';
 if(mesh.userData?.trafficSidewalkSurface===true)return 'paving';
 if(mesh.name==='Continental terrain (sampled physical floor)'||mesh.name==='Continental aerial horizon (render only)')return 'terrain';
 if(mesh.name==='Procedural grass blade clumps'||mesh.name==='Instanced regional grass blades'||mesh.name==='Grounded original verge ornamental grass')return 'grass';
 return null;
}
// Add after the complete existing diffuse/vertex/texture chain. Keeping the
// authored maps (including asphalt/paver normals and packed ARM) intact allows
// their grain to show through residual slush instead of white flat blocks.
function decorate(shader,kind,amount){
 shader.uniforms.uAirSnowAmount=amount;
 shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAirSnowWorld;')
  .replace('#include <worldpos_vertex>',`#include <worldpos_vertex>
 vec4 airSnowWorld=vec4(transformed,1.0);
 #ifdef USE_INSTANCING
 airSnowWorld=instanceMatrix*airSnowWorld;
 #endif
 vAirSnowWorld=(modelMatrix*airSnowWorld).xyz;`);
 const base=kind==='road'?'.66':kind==='paving'?'.78':kind==='grass'?'.58':'.88';
 const patch=kind==='road'?'.27':kind==='grass'?'.15':'.11';
 // World floating origin moves in 1024m steps. Periodic 64m value noise
 // keeps the irregular accumulation phase intact across rebasing.
 shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
 varying vec3 vAirSnowWorld; uniform float uAirSnowAmount;
 float airSnowHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
 float airSnowPatch(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,32.),b=mod(i+1.,32.);return mix(mix(airSnowHash(a),airSnowHash(vec2(b.x,a.y)),f.x),mix(airSnowHash(vec2(a.x,b.y)),airSnowHash(b),f.x),f.y);}
 `)
  .replace('#include <alphahash_fragment>',`#include <alphahash_fragment>
 float airSnowCover=0.;
 if(uAirSnowAmount>.001){
  vec2 snowXZ=mod(vAirSnowWorld.xz,64.)*.5;
  float snowPatch=airSnowPatch(snowXZ)*2.-1.;
  ${kind==='grass'?'float snowSlope=1.;':`vec3 snowN=cross(dFdx(vAirSnowWorld),dFdy(vAirSnowWorld));
  // Correct upward-facing surface, never a kerb/façade or bridge underside.
  float snowUp=snowN.y*(gl_FrontFacing?1.:-1.)*inversesqrt(max(dot(snowN,snowN),1.e-18));
  float snowSlope=smoothstep(.28,.88,snowUp);`}
  airSnowCover=clamp(${base}+${patch}*snowPatch,.03,.98)*snowSlope*uAirSnowAmount;
  float snowGrain=clamp(dot(diffuseColor.rgb,vec3(.2126,.7152,.0722)),0.,1.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.79,.88,.95)*(.88+.12*snowGrain),airSnowCover);
 }
 `)
  .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
 roughnessFactor=mix(roughnessFactor,${kind==='road'?'.76':'.91'},airSnowCover);
 metalnessFactor=mix(metalnessFactor,0.,airSnowCover);`);
}
function snowfall(scene){
 const clock={value:0},geometry=new T.BufferGeometry(),material=new T.PointsMaterial({color:'#eef7ff',size:.105,sizeAttenuation:true,depthWrite:false,transparent:true,opacity:.69});
 // GPU-only movement, a static point buffer generated only on first snowfall.
 material.onBeforeCompile=s=>{
  s.uniforms.uAirFlakeTime=clock;
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uAirFlakeTime;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
   float t=uAirFlakeTime, p=position.y*.17;
   transformed.y=12.-mod(position.y+t*.95,24.);
   transformed.x+=.55*sin(p+t*.52)+.24*cos(p*2.7+t*.91);
   transformed.z+=.38*cos(p+t*.63)+.20*sin(p*2.1+t*.45);`)
   .replace('#include <logdepthbuf_vertex>','gl_PointSize=clamp(gl_PointSize,1.,6.);\n#include <logdepthbuf_vertex>');
  s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   float flake=dot(gl_PointCoord-.5,gl_PointCoord-.5);
   diffuseColor.a*=1.-smoothstep(.04,.25,flake);
   if(diffuseColor.a<.02)discard;`);
 };
 material.customProgramCacheKey=()=> 'AIR bounded snowfall v1';
 geometry.setDrawRange(0,0);
 const mesh=new T.Points(geometry,material);mesh.name='AIR bounded winter flurries';mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
 function prepare(){if(geometry.hasAttribute('position'))return;const pos=new Float32Array(capacity*3);for(let i=0,j=0;i<capacity;i++,j+=3){pos[j]=(seed(i+22)-.5)*32;pos[j+1]=seed(i+231)*24;pos[j+2]=(seed(i+477)-.5)*32}geometry.setAttribute('position',new T.BufferAttribute(pos,3));}
 return{mesh,set(active,tier){if(active)prepare();mesh.visible=!!active;geometry.setDrawRange(0,active?budgets[tier]:0)},update(eye,t){if(mesh.visible&&Number.isFinite(eye?.x)&&Number.isFinite(eye?.y)&&Number.isFinite(eye?.z)){mesh.position.set(eye.x,eye.y,eye.z);clock.value=(Number.isFinite(t)?t:0)%2400}},dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}};
}
/**
 * `roots` is a small list of travel-world groups, or lazy function returning it.
 * Existing shared materials are hooked once while active. Streamed terrain and
 * grass register on a throttled root scan; snow OFF restores exact old hooks.
 */
export function createWinterSurface(scene,{terrainMaterials=[],roadMaterials=[],pavingMaterials=[],grassMaterials=[],roots=[],tier='low'}={}){
 const amount={value:0},records=new Map(),flakes=snowfall(scene);let active=false,closed=false,current=quality(tier),lastScan=-Infinity,scans=0;
 function register(source,kind){
  const m=asMaterial(source);if(!m?.isMeshStandardMaterial||!KINDS.has(kind)||records.has(m))return;
  const prev=m.onBeforeCompile,prevKey=m.customProgramCacheKey;
  const hook=function(shader,renderer){prev?.call(this,shader,renderer);decorate(shader,kind,amount)};
  const key=function(){const old=prevKey===T.Material.prototype.customProgramCacheKey?(prev?.toString()||''):(prevKey?.call(this)||'');return old+'|air-winter-v1-'+kind};
  records.set(m,{kind,prev,prevKey,hook,key});m.onBeforeCompile=hook;m.customProgramCacheKey=key;m.needsUpdate=true;
 }
 function scan(){
  scans++;for(const [sources,kind] of [[terrainMaterials,'terrain'],[roadMaterials,'road'],[pavingMaterials,'paving'],[grassMaterials,'grass']])for(const m of list(sources))register(m,kind);
  for(const root of list(roots))root?.traverse?.(mesh=>{const kind=snowSurfaceKind(mesh);if(!kind)return;for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material])register(material,kind)});
 }
 function restore(){
  amount.value=0;for(const [m,r] of records){if(m.onBeforeCompile===r.hook)m.onBeforeCompile=r.prev;if(m.customProgramCacheKey===r.key)m.customProgramCacheKey=r.prevKey;m.needsUpdate=true;}records.clear();lastScan=-Infinity;
 }
 function setWeather(weather){if(closed)return;const next=weather==='snow';if(next===active)return;active=next;if(active){amount.value=1;scan();}else restore();flakes.set(active,current);}
 function setTier(t){if(closed)return;const q=quality(t);if(q===current)return;current=q;flakes.set(active,current);}
 function update(eye,t=0){if(closed||!active)return;flakes.update(eye,t);if(lastScan===-Infinity||t<lastScan||t-lastScan>=.50){lastScan=t;scan();}}
 return{setWeather,setTier,update,get stats(){return{active,tier:current,surfaces:records.size,scans,flakes:active?budgets[current]:0,draws:active?1:0}},dispose(){if(closed)return;closed=true;active=false;restore();flakes.dispose()}};
}
