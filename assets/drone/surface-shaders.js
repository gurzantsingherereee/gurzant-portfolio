// Original world-space PBR detailing. Textured assets retain their native
// albedo, normal, roughness and AO. Runtime quality gates costly fine detail,
// including when a previously High session drops to Low without rebuilding.
export function citySurface(material,kind,weather={value:0}){
 if(!material?.isMeshStandardMaterial||material.userData.citySurface)return material;
 const kindValue=kind==='road'?1:kind==='concrete'?2:kind==='glass'?3:0;
 const detail=weather.detail||{value:2};
 material.userData.citySurface=kind;material.userData.cityWeather=weather;
 const previous=material.onBeforeCompile,previousKey=material.customProgramCacheKey?.call(material)||'';
 material.onBeforeCompile=shader=>{
  previous?.call(material,shader);shader.uniforms.uCityWet=weather;shader.uniforms.uCityDetail=detail;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCityWorld;')
   .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 cityWorld=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ncityWorld=instanceMatrix*cityWorld;\n#endif\nvCityWorld=(modelMatrix*cityWorld).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vCityWorld; uniform float uCityWet,uCityDetail;
// Cheap, stable bounded arithmetic hash (no high-frequency sin hash/8-corner 3D noise).
float cityHash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float cityNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cityHash(i),cityHash(i+vec2(1,0)),f.x),mix(cityHash(i+vec2(0,1)),cityHash(i+vec2(1,1)),f.x),f.y);}
`)
   .replace('#include <color_fragment>',`#include <color_fragment>
float fine=.5,coarse=.5,cityPuddle=0.;
if(uCityDetail>.5){
 vec2 cityUV=${kindValue===1?'vCityWorld.xz':'vec2(vCityWorld.x+vCityWorld.z*.618,vCityWorld.y+vCityWorld.z*.147)'};
 float pixelFade=1.-smoothstep(.06,.22,max(length(dFdx(cityUV)),length(dFdy(cityUV))));
 coarse=mix(.5,cityNoise(cityUV*2.8),pixelFade);
 if(uCityDetail>1.5)fine=mix(.5,cityNoise(cityUV*22.),pixelFade*(1.-smoothstep(17.,55.,length(vCityWorld-cameraPosition))));
 if(uCityWet>.01)cityPuddle=smoothstep(.42,.68,cityNoise(vCityWorld.xz*.32))*uCityWet;
}else cityPuddle=uCityWet*.55;
${kindValue===1?'diffuseColor.rgb*=.90+.12*fine+.09*coarse;diffuseColor.rgb*=mix(1.,.76,cityPuddle);':kindValue===2?'diffuseColor.rgb*=.93+.10*coarse+.04*fine;':kindValue===3?'diffuseColor.rgb*=.95+.10*coarse;':''}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
${kindValue===1?'roughnessFactor=mix(clamp(roughnessFactor+(.5-fine)*.10,.48,.98),.19,cityPuddle);':kindValue===2?'roughnessFactor=mix(roughnessFactor,.42,cityPuddle*.30);':kindValue===3?'roughnessFactor=clamp(roughnessFactor+(.5-coarse)*.035,.14,.62);':''}`);
 };
 material.customProgramCacheKey=()=>previousKey+`-city-material-${kindValue}-v2`;material.needsUpdate=true;return material;
}
