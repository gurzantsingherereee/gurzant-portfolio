// Original world-space PBR detailing. No reflection camera, depth buffer or
// post-processing pass; live tier uniforms gate the expensive near detail.
import {ShaderChunk} from 'three';
const projectedAO=ShaderChunk.aomap_fragment.replace('texture2D( aoMap, vAoMapUv ).r','texelRoughness.r');
export function citySurface(material,kind,weather={value:0}){
 if(!material?.isMeshStandardMaterial||material.userData.citySurface)return material;
 const road=kind==='road',concrete=kind==='concrete',glass=kind==='glass',terrain=kind==='terrain';
 if(!road&&!concrete&&!glass&&!terrain)return material;
 const detail=weather.detail||{value:2},clock=weather.clock||{value:0},nearNormal=!!material.userData.cityNearNormal;
 material.userData.citySurface=kind;material.userData.cityWeather=weather;
 // Same texture object = same source, UV channel and transform; only this
 // exact packed ARM case reuses an existing roughness sample for AO.
 const packed=()=>(road||concrete||terrain)&&material.roughnessMap&&material.roughnessMap===material.aoMap;
 const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey?.call(material)||'';
 material.onBeforeCompile=(shader,renderer)=>{
  previous?.call(material,shader,renderer);shader.uniforms.uCityWet=weather;shader.uniforms.uCityDetail=detail;shader.uniforms.uCityClock=clock;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCityWorld;')
   .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 cityWorld=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ncityWorld=instanceMatrix*cityWorld;\n#endif\nvCityWorld=(modelMatrix*cityWorld).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vCityWorld; uniform float uCityWet,uCityDetail,uCityClock;
float cityHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float cityNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cityHash(i),cityHash(i+vec2(1,0)),f.x),mix(cityHash(i+vec2(0,1)),cityHash(i+vec2(1,1)),f.x),f.y);}
`)
   .replace('#include <color_fragment>',`#include <color_fragment>
float fine=.5,coarse=.5,cityPuddle=0.,cityFootprint=100.;
if(uCityDetail>.5){
 vec2 cityUV=${road||terrain?'vCityWorld.xz':'vec2(vCityWorld.x+vCityWorld.z*.618,vCityWorld.y+vCityWorld.z*.147)'};
 // Derivative-filtered broad wear breaks the repeating four-metre asphalt
 // sample; near fine aggregate is supplemental, not another texture fetch.
 cityFootprint=max(length(dFdx(cityUV)),length(dFdy(cityUV)));
 float wearWeight=1.-smoothstep(.22,2.4,cityFootprint);
 if(wearWeight>.001)coarse=mix(.5,cityNoise(cityUV*${road?'.43':terrain?'.78':'1.8'}),wearWeight);
 ${!glass?`if(uCityDetail>1.5){
  vec3 eye=vCityWorld-cameraPosition;
  float fineWeight=(1.-smoothstep(196.,2025.,dot(eye,eye)))*(1.-smoothstep(.012,.065,cityFootprint));
  if(fineWeight>.001)fine=mix(.5,cityNoise(cityUV*${terrain?'11.':'21.'}),fineWeight);
 }`:''}
 ${road||concrete?`if(uCityWet>.01){
  float cover=.22;
  float poolWeight=1.-smoothstep(.55,2.7,cityFootprint);
  if(poolWeight>.001){
   float depth=cityNoise(vCityWorld.xz*vec2(.21,.31)+vec2(1.3,6.2));
   // Continuous feathered boundaries leave damp, rough aggregate between
   // irregular shallow films instead of coating the entire street in lacquer.
   cover=mix(cover,smoothstep(.44,.70,depth+(.5-coarse)*.17),poolWeight);
  }
  cityPuddle=uCityWet*cover;
 }`:''}
}${road?'else cityPuddle=uCityWet*.22;':''}
${road||concrete?`// Bridge undersides, façades and kerb faces may get damp; no horizontal
 // water film can accumulate on a vertical face.
 if(cityPuddle>.001){
  vec3 ng=cross(dFdx(vCityWorld),dFdy(vCityWorld));
  float uphill=ng.y*inversesqrt(max(dot(ng,ng),1.e-18));
  cityPuddle*=smoothstep(.66,.93,uphill);
 }`:''}
${road?`diffuseColor.rgb*=.86+.24*coarse+.05*fine;
 diffuseColor.rgb*=mix(1.,.79,uCityWet)*mix(1.,.78,cityPuddle);`:concrete?`diffuseColor.rgb*=.93+.12*coarse+.028*fine;diffuseColor.rgb*=mix(1.,.83,uCityWet)*mix(1.,.89,cityPuddle);`:terrain?`diffuseColor.rgb*=.88+.19*coarse+.035*fine;diffuseColor.rgb*=mix(1.,.74,uCityWet);`:'diffuseColor.rgb*=.95+.10*coarse;'}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
${road?`// Nonmetal asphalt remains rough even when only damp. In true pooled
 // patches the water film smooths asperities and the PBR environment/light
 // specular lobe becomes narrower rather than globally shiny.
 float cityDry=clamp(.74+(roughnessFactor-.55)*.26+(.5-fine)*.085,.63,.94);
 float cityDamp=mix(cityDry,max(.39,cityDry*.68),uCityWet);
 roughnessFactor=mix(cityDamp,mix(.21,.095,cityPuddle),cityPuddle);`:concrete?`roughnessFactor=clamp(mix(roughnessFactor,.72,uCityWet*.32),.50,1.);roughnessFactor=mix(roughnessFactor,.27,cityPuddle*.57);`:terrain?`roughnessFactor=uCityDetail>.5?clamp(.89+(roughnessFactor-.86)*.52+(fine-.5)*.09+(coarse-.5)*.06-uCityWet*.15,.65,.99):clamp(.91+(fine-.5)*.09+(coarse-.5)*.06-uCityWet*.15,.70,.99);`:'roughnessFactor=clamp(roughnessFactor+(.5-coarse)*.035,.14,.62);'}`);
  if(road||concrete||terrain){
   shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`${nearNormal?'if(uCityDetail>.5){\n#include <normal_fragment_maps>\n}':'#include <normal_fragment_maps>'}
#if defined(USE_NORMALMAP) || defined(USE_BUMPMAP)
 if(uCityWet>.01)normal=normalize(mix(normal,nonPerturbedNormal,${terrain?'uCityWet*.16':`cityPuddle*${road?'.86':'.45'}`}));
#endif
 ${road?`// Close rain ripples: tiny view-space normal shifts in actual horizontal
 // film, absent at a distance or Low/Medium. No extra texture or screen pass.
 if(uCityDetail>1.5&&cityPuddle>.60&&cityFootprint<.075){
  vec3 eye=vCityWorld-cameraPosition;
  if(dot(eye,eye)<100.){
   float w1=cos(dot(vCityWorld.xz,vec2(23.7,29.1))-uCityClock*5.8);
   float w2=cos(dot(vCityWorld.xz,vec2(-27.8,20.4))+uCityClock*4.9);
   vec3 ripple=mat3(viewMatrix)*vec3(w1*.006,0.,w2*.006)*cityPuddle*(1.-smoothstep(.025,.075,cityFootprint));
   normal=normalize(normal+ripple);
  }
 }`:''}`);
   if(packed())shader.fragmentShader=shader.fragmentShader.replace('#include <aomap_fragment>',projectedAO);
  }
 };
 material.customProgramCacheKey=()=>previousKey+`-city-material-${kind}-v6-${packed()?1:0}-${nearNormal?1:0}`;
 material.needsUpdate=true;return material;
}
