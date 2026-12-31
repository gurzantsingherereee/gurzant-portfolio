// Original architectural PBR surfaces. No downloaded art, normal maps or shaders.
// Tiled, mipmapped 128/256 px textures are generated once per decoded building kit.
// Color-only architectural materials are allowed; artwork and signs never enter this classifier.
import * as T from 'three';
const sat=x=>Math.max(0,Math.min(1,x));
const byte=x=>Math.max(0,Math.min(255,Math.round(x)));
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=x=>{const t=sat(x);return t*t*(3-2*t)};
const mod=(x,n)=>((x%n)+n)%n;
function hash(x,y,seed=0){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1442695041);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967295;}
function tileNoise(u,v,n,seed){const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);return lerp(lerp(hash(mod(i,n),mod(j,n),seed),hash(mod(i+1,n),mod(j,n),seed),a),lerp(hash(mod(i,n),mod(j+1,n),seed),hash(mod(i+1,n),mod(j+1,n),seed),a),b)}
// Exact allowlist by authored material name. Project image maps, logo planes, fictional
// bilingual signs, vegetation, roadway, skin, glass-warm/occupied panes and water stay untouched.
export function facadeFamily(name=''){
 const n=name.toLowerCase().trim().replace(/_/g,'-');
 if(/^glass(?: [0-3]|-blue|-smoke)?$/.test(n))return 'glass';
 if(['brick','brick-dark'].includes(n))return n;
 if(/^plaster-|^stucco-|^(ivory|ochre|sage|cream|aged-plaster|faded-mortar)$/.test(n))return 'plaster';
 if(/^(dark-stone|warm-stone|sandstone|limestone|warm limestone|pale concrete|concrete|tile|tile-black|roof|parapet|anthracite)$/.test(n))return 'stone';
 if(/^(wood|wood-dark|dark-wood|teal-wood|red-wood|blue-shutter|shutter|shutter-warm)$/.test(n))return 'wood';
 if(/^(iron|black-iron|steel|metal|brass|brushed bronze|steel mullions|ac-case|ac-dark)$/.test(n))return 'metal';
 return null;
}
const mapFamilies={plaster:{size:128,rough:.88,normal:.26},'brick':{size:256,rough:.84,normal:.42},'brick-dark':{size:256,rough:.87,normal:.38},stone:{size:128,rough:.82,normal:.22},wood:{size:128,rough:.68,normal:.26},metal:{size:128,rough:.52,normal:.09}};
function makeTex(data,N,name,linear=false){
 const map=new T.DataTexture(data,N,N,T.RGBAFormat,T.UnsignedByteType);
 map.name='AIR facade original '+name;map.userData.airFacadeAtlas=true;map.colorSpace=linear?T.NoColorSpace:T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;map.generateMipmaps=true;map.anisotropy=2;map.needsUpdate=true;return map;
}
// One physical tile per material family. Conventional PBR: neutral sRGB albedo
// for tintable surfaces; brick has separately colored clay/mortar; R=AO/G=roughness,
// B=0 for dielectrics; normals from periodic height finite differences (no seams).
export function generateFacadeTile(kind){
 const cfg=mapFamilies[kind];if(!cfg)throw Error('Unknown original facade tile '+kind);
 const N=cfg.size,count=N*N,H=new Float32Array(count),ao=new Float32Array(count),rough=new Float32Array(count);
 const color=new Uint8Array(count*4),normal=new Uint8Array(count*4),packed=new Uint8Array(count*4);
 const brick=kind.startsWith('brick'),seed={plaster:21,brick:64,'brick-dark':94,stone:57,wood:76,metal:111}[kind];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,u=(x+.5)/N,v=(y+.5)/N;
  const coarse=tileNoise(u,v,5,seed),medium=tileNoise(u,v,18,seed+5),fine=tileNoise(u,v,48,seed+9),grain=hash(x,y,seed+12);
  let h=.48+(medium-.5)*.12+(fine-.5)*.055,brightness=232+12*(coarse-.5)+8*(medium-.5)+5*(grain-.5),r=brightness,g=brightness,b=brightness,shadow=.96,rr=cfg.rough;
  if(brick){
   // Staggered hand-fired masonry. At the authored 0.51 UV/metre tile scale,
   // each of the nine columns and twenty-four rows is approximately 218 × 82 mm.
   const rows=24,cols=9,row=Math.floor(v*rows),xx=u*cols+(row%2)*.5,cell=Math.floor(xx),fx=mod(xx,1),fy=mod(v*rows,1);
   const edgeJitter=(tileNoise(u,v,31,seed)-.5)*.055,edge=Math.min(fx,1-fx,fy*.62,(1-fy)*.62)+edgeJitter;
   const body=smooth((edge-.032)/.058),clay=hash(mod(cell,cols),row,seed+27),stain=(coarse-.5)*16+(medium-.5)*10+(grain-.5)*8;
   const base=kind==='brick'?[157,92,72]:[117,77,65];r=lerp(166+stain*.55,base[0]+(clay-.5)*32+stain,body);g=lerp(152+stain*.55,base[1]+(clay-.5)*19+stain,body);b=lerp(132+stain*.5,base[2]+(clay-.5)*15+stain,body);
   h=.22+body*.48+(fine-.5)*.10;shadow=.75+.23*body;rr=lerp(.95,.76+(clay-.5)*.11,body);
  }else if(kind==='plaster'){
   const damp=smooth((.40-coarse)*3.0),speck=grain<.035?14:0;r=brightness-damp*12-speck;g=brightness-damp*11-speck;b=brightness-damp*8-speck;h=.48+(medium-.5)*.19+(fine-.5)*.08+(grain-.5)*.045;shadow=.91+.07*medium;rr=.84+medium*.10;
  }else if(kind==='stone'){
   const pits=grain<.05?.06:0,cloud=(tileNoise(u,v,9,seed+17)-.5)*11;r=brightness+cloud-pits*110;g=brightness+cloud-2-pits*110;b=brightness+cloud-4-pits*110;h=.52+(medium-.5)*.10+(fine-.5)*.055-pits;shadow=.93+.06*medium;rr=.76+medium*.16;
  }else if(kind==='wood'){
   // Toroidally periodic long fibres, timber tint remains the authored color.
   const fibre=tileNoise(u,0,32,seed+18),wave=Math.sin(2*Math.PI*(u*30+coarse*1.8))* .5+.5,knots=tileNoise(u,v,7,seed+19);
   const striation=.58*fibre+.30*wave+.12*knots;r=218+striation*34;g=r-3;b=r-7;h=.40+striation*.20+(grain-.5)*.02;shadow=.96;rr=.64+striation*.16;
  }else if(kind==='metal'){
   const brushed=tileNoise(u,0,64,seed+19);r=222+brushed*25;g=r;b=r;h=.49+(brushed-.5)*.04;shadow=.98;rr=.44+brushed*.18;
  }
  H[i]=h;ao[i]=shadow;rough[i]=rr;const j=i*4;color.set([byte(r),byte(g),byte(b),255],j);
 }
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const i=y*N+x,j=i*4,dx=(H[y*N+mod(x+1,N)]-H[y*N+mod(x-1,N)])*(brick?2.3:1.3),dy=(H[mod(y+1,N)*N+x]-H[mod(y-1,N)*N+x])*(brick?2.3:1.3),length=Math.hypot(dx,dy,1);
  normal.set([byte(127.5*(1-dx/length)),byte(127.5*(1-dy/length)),byte(127.5*(1+1/length)),255],j);
  packed.set([byte(ao[i]*255),byte(rough[i]*255),0,255],j);
 }
 return{size:N,color,normal,packed,normalStrength:cfg.normal,roughness:cfg.rough};
}
function textureSet(kind){const tile=generateFacadeTile(kind),N=tile.size;return{base:makeTex(tile.color,N,kind+' albedo'),normal:makeTex(tile.normal,N,kind+' normal',true),arm:makeTex(tile.packed,N,kind+' AO/roughness',true),normalStrength:tile.normalStrength,roughness:tile.roughness,bytes:N*N*4*3};}
// All architecture assets reuse exactly one atlas per family. Refcounts belong
// to GLTF source lifetimes, not instanced meshes. A cached Bazaar source can
// retain its lease across re-entry without duplicating any generated pixels.
const atlasCache=new Map();
function acquireSet(kind){let entry=atlasCache.get(kind);if(!entry){entry={set:textureSet(kind),refs:0};atlasCache.set(kind,entry);}entry.refs++;return entry.set;}
function releaseSet(kind){const entry=atlasCache.get(kind);if(!entry)return;if(--entry.refs<=0){for(const texture of [entry.set.base,entry.set.normal,entry.set.arm])texture.dispose();atlasCache.delete(kind);}}
export function facadeAtlasStats(){return{families:atlasCache.size,textures:atlasCache.size*3,cpuBytes:[...atlasCache.values()].reduce((n,e)=>n+e.set.bytes,0),estimatedMipmappedGPUBytes:Math.round([...atlasCache.values()].reduce((n,e)=>n+e.set.bytes,0)*4/3),leases:Object.fromEntries([...atlasCache].map(([k,e])=>[k,e.refs]))};}

// Missing UV in original plain imported downtown/tower geometry: add only the
// texture attribute. Position/normal/triangle indices, geometry bounds and real
// model/socket transforms stay invariant. The named GLB kits use metre geometry.
function addFacadeUV(geometry){
 if(!geometry||geometry.hasAttribute('uv'))return !!geometry?.hasAttribute('uv');
 const p=geometry.getAttribute('position'),n=geometry.getAttribute('normal');if(!p||!n)return false;
 const uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));const wall=nz>=nx&&nz>=ny,side=nx>=ny;uv[2*i]=(wall||!side?x:z)*.7;uv[2*i+1]=(wall||side?y:z)*.7;}
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2));return true;
}
const detailFor=tier=>tier==='high'?2:tier==='medium'?1:0;
// A cheap macro weathering layer (non-glass) fades spatial detail before subpixel
// aliasing; the texture maps supply microstructure on all tiers. All shaders
// compile once per family; Low branch performs no procedural hash/noise.
function weatherShader(material,kind,detail){
 const glass=kind==='glass',previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey?.call(material)||'';
 material.onBeforeCompile=(shader,renderer)=>{
  previous?.call(material,shader,renderer);shader.uniforms.uAirFacadeDetail=detail;
  if(!glass){
   shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAirFacadeWorld;')
   .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 airF=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nairF=instanceMatrix*airF;\n#endif\nvAirFacadeWorld=(modelMatrix*airF).xyz;');
   shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vAirFacadeWorld;uniform float uAirFacadeDetail;
float facadeHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
float facadeNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(facadeHash(i),facadeHash(i+vec2(1,0)),f.x),mix(facadeHash(i+vec2(0,1)),facadeHash(i+vec2(1,1)),f.x),f.y);}
`).replace('#include <color_fragment>',`#include <color_fragment>
float airWeather=.5;
if(uAirFacadeDetail>.5){
 vec2 airUV=vec2(vAirFacadeWorld.x+vAirFacadeWorld.z*.63,vAirFacadeWorld.y);
 float footprint=max(length(dFdx(airUV)),length(dFdy(airUV)));
 float fade=1.-smoothstep(.12,.7,footprint);
 if(fade>.001)airWeather=mix(.5,facadeNoise(airUV*vec2(.71,.37)),fade);
}
// Existing original texture supplies micro pores; this broad vertical
// weathering varies wall panels without adding a texture lookup.
// Lower street-level bands become subtly darker with plausible accumulation.
float airWallWeather=.95+.08*airWeather;
if(uAirFacadeDetail>1.5){
 float wallY=vAirFacadeWorld.y;
 float facadeBase=1.-smoothstep(.35,2.6,wallY);
 float runoff=smoothstep(.32,.72,airWeather);
 airWallWeather*=1.-.065*facadeBase-.045*runoff;
}
diffuseColor.rgb*=airWallWeather;
`).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
roughnessFactor=clamp(roughnessFactor+(.5-airWeather)*.07,.32,.98);`);
  }else{
   // Dielectric window reflection fallback for Low (or unsupported HDR).
   // Uses Schlick Fresnel and view/world normal, a weak analytic sky/horizon only.
   // Actual HDRI environment when available remains exclusively authoritative.
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#ifndef USE_ENVMAP
 vec3 airEye=normalize(vViewPosition);
 vec3 airReflect=inverseTransformDirection(reflect(-airEye,normal),viewMatrix);
 float airSky=smoothstep(-.22,.8,airReflect.y);
 vec3 airSkyColor=mix(vec3(.30,.32,.31),vec3(.30,.51,.67),airSky);
 #if NUM_HEMI_LIGHTS > 0
 // Follow the existing live day/night hemisphere palette and intensity;
 // no independent fake daytime sky at night, no extra scene probe.
 vec3 airLiveSky=clamp(hemisphereLights[0].skyColor,vec3(.018),vec3(1.));
 airSkyColor*=airLiveSky;
 #endif
 float airHorizon=pow(1.-abs(clamp(airReflect.y,-1.,1.)),6.);
 airSkyColor+=vec3(.16,.12,.07)*airHorizon;
 float airFresnel=.04+.96*pow(1.-clamp(dot(normal,airEye),0.,1.),5.);
 reflectedLight.indirectSpecular+=airSkyColor*airFresnel*.44;
#endif
`);
  }
 };
 material.customProgramCacheKey=()=>previousKey+'-air-facade-v6-'+(glass?'glass':'wall');
 material.needsUpdate=true;
}
// Own resources per GLTF asset source, never per building instance. Keep displaced
// authored textures until the GLTF source is disposed, preserving art/sign bindings.
export function createFacadeMaterialKit({tier='high',detail=null,ownsOriginalMaps=true}={}){
 const u=detail||{value:detailFor(tier)},sets=new Map(),originalMaps=new Set(),applied=new Set();let addedUV=0;
 function applyMesh(mesh){
  const m=mesh?.material;if(!mesh?.isMesh||!m?.isMeshStandardMaterial||applied.has(m))return false;
  const k=facadeFamily(m.name);if(!k)return false;
  if(k==='glass'){
   m.roughness=T.MathUtils.clamp(Math.max(m.roughness,.32),.32,.55);
   // Glazing is dielectric rather than polished metal; preserve the original
   // colored transmission/backing appearance, no fake mirror or new transparent draw.
   m.metalness=.035;m.color.lerp(new T.Color('#537284'),.18);
   m.envMapIntensity=.85;weatherShader(m,k,u);
  }else if(k==='metal'){
   // Small mullions and rails retain single-sample stock PBR, not redundant
   // micro-textures at pixel-sized screen scale. Use a plausible brushed roughness.
   m.roughness=T.MathUtils.clamp(m.roughness,.43,.70);m.metalness=T.MathUtils.clamp(m.metalness,.12,.68);
  }else{
   if(!mesh.geometry?.hasAttribute('uv')){if(!addFacadeUV(mesh.geometry))return false;addedUV++;}
   if(!sets.has(k))sets.set(k,acquireSet(k));const s=sets.get(k);
   for(const old of [m.map,m.normalMap,m.aoMap,m.roughnessMap,m.metalnessMap])if(old)originalMaps.add(old);
   m.map=s.base;m.normalMap=s.normal;m.normalScale.set(s.normalStrength,s.normalStrength);
   m.roughnessMap=s.arm;m.aoMap=s.arm;m.aoMapIntensity=.34;m.metalnessMap=null;
   m.roughness=1.;if(k.startsWith('brick'))m.color.setHex(0xffffff);
   m.metalness=0;
   weatherShader(m,k,u);
  }
  m.userData.airFacadeFamily=k;applied.add(m);m.needsUpdate=true;return true;
 }
 // Several meshes share a material; generate UVs on every affected no-UV mesh
 // even if installing its material only once. UV generation does not alter vertices.
 function apply(root){root?.traverse(mesh=>{if(!mesh.isMesh)return;const m=mesh.material,k=facadeFamily(m?.name);if(k&&k!=='glass'&&k!=='metal'&&!mesh.geometry?.hasAttribute('uv')&&applied.has(m)){if(addFacadeUV(mesh.geometry))addedUV++;}applyMesh(mesh);});return stats()}
 function stats(){return{materials:applied.size,textureFamilies:sets.size,uvGeometries:addedUV,textureBytes:[...sets.values()].reduce((n,s)=>n+s.bytes,0),detail:u.value};}
 return{apply,applyMesh,stats,setTier(t){u.value=detailFor(t)},dispose(){for(const k of sets.keys())releaseSet(k);sets.clear();/* This is called only after the owning GLTF source is removed. */if(ownsOriginalMaps)for(const t of originalMaps)t.dispose();originalMaps.clear();applied.clear();}};
}
