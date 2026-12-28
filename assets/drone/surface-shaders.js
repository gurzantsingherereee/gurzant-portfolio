// World-space PBR detailing, not a reflection camera/post effect. Wet asphalt
// uses the existing light sources and filtered environment; Low never needs an
// HDR target. Visual detail is a live uniform, no program on tier changes.
import {ShaderChunk} from 'three';
const projectedAO=ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r','texelRoughness.r');
export function citySurface(material,kind,weather={value:0}){
 if(!material?.isMeshStandardMaterial||material.userData.citySurface)return material;
 const road=kind==='road',concrete=kind==='concrete',glass=kind==='glass';
 if(!road&&!concrete&&!glass)return material;
 const detail=weather.detail||{value:2};
 material.userData.citySurface=kind;material.userData.cityWeather=weather;
 // Identical texture object means identical source AND UV channel/transform.
 // Never merge unrelated AO, different UV sets or custom authored maps.
 const packed=()=>road&&material.roughnessMap&&material.roughnessMap===material.aoMap;
 const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey?.call(material)||'';
 material.onBeforeCompile=(shader,renderer)=>{
  previous?.call(material,shader,renderer);shader.uniforms.uCityWet=weather;shader.uniforms.uCityDetail=detail;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCityWorld;')
   .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 cityWorld=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ncityWorld=instanceMatrix*cityWorld;\n#endif\nvCityWorld=(modelMatrix*cityWorld).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vCityWorld; uniform float uCityWet,uCityDetail;
float cityHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float cityNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cityHash(i),cityHash(i+vec2(1,0)),f.x),mix(cityHash(i+vec2(0,1)),cityHash(i+vec2(1,1)),f.x),f.y);}
`)
   .replace('#include <color_fragment>',`#include <color_fragment>
float fine=.5,coarse=.5,cityPuddle=0.;
if(uCityDetail>.5){
 vec2 cityUV=${road?'vCityWorld.xz':'vec2(vCityWorld.x+vCityWorld.z*.618,vCityWorld.y+vCityWorld.z*.147)'};
 // Compute derivatives before any spatially varying branch. Skip the hash
 // itself once detail is subpixel instead of sampling it and mixing by zero.
 float footprint=max(length(dFdx(cityUV)),length(dFdy(cityUV)));
 float grainWeight=1.-smoothstep(.05,.25,footprint);
 if(grainWeight>.001)coarse=mix(.5,cityNoise(cityUV*2.8),grainWeight);
 ${!glass?`if(uCityDetail>1.5){
  vec3 eye=vCityWorld-cameraPosition;
  float fineWeight=(1.-smoothstep(289.,3025.,dot(eye,eye)))*(1.-smoothstep(.012,.055,footprint));
  if(fineWeight>.001)fine=mix(.5,cityNoise(cityUV*22.),fineWeight);
 }`:''}
 ${!glass?`if(uCityWet>.01){
  float cover=.45;
  float poolWeight=1.-smoothstep(.8,3.,footprint);
  if(poolWeight>.001){
   float depth=cityNoise(vCityWorld.xz*vec2(.21,.31)+vec2(1.3,6.2));
   cover=mix(cover,smoothstep(.38,.71,depth),poolWeight);
  }
  cityPuddle=uCityWet*cover;
 }`:''}
}else cityPuddle=uCityWet*.45;
${road?`// Only upward-facing pavement holds pooled water; bridge fascias and
 // undersides may be damp but must not look like horizontal puddles.
 if(uCityWet>.01){
  vec3 ng=cross(dFdx(vCityWorld),dFdy(vCityWorld));
  float uphill=ng.y*inversesqrt(max(dot(ng,ng),1.e-18));
  cityPuddle*=smoothstep(.66,.93,uphill);
 }
 diffuseColor.rgb*=.90+.12*fine+.09*coarse;
 // Damp aggregate darkens; pooled water darkens further rather than turning
 // the entire carriageway into one uniformly glossy mirror.
 diffuseColor.rgb*=mix(1.,.89,uCityWet)*mix(1.,.69,cityPuddle);`:concrete?'diffuseColor.rgb*=.93+.10*coarse+.04*fine;':'diffuseColor.rgb*=.95+.10*coarse;'}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
${road?`float cityDry=clamp(roughnessFactor+(.5-fine)*.10,.48,.98);
 // Existing rain preset lowers the base roughness. Preserve grain between
 // pools and give the thin water surface genuinely smoother specular lighting.
 roughnessFactor=mix(cityDry,mix(.235,.125,cityPuddle),cityPuddle);`:concrete?'roughnessFactor=mix(roughnessFactor,.42,cityPuddle*.30);':'roughnessFactor=clamp(roughnessFactor+(.5-coarse)*.035,.14,.62);'}`);
  if(road){
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
#if defined(USE_NORMALMAP) || defined(USE_BUMPMAP)
 if(uCityWet>.01)normal=normalize(mix(normal,nonPerturbedNormal,cityPuddle*.86));
#endif`);
   if(packed())shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',projectedAO);
  }
 };
 material.customProgramCacheKey=()=>previousKey+`-city-material-${kind}-v3-${packed()?1:0}`;
 material.needsUpdate=true;return material;
}
