// Original world-space PBR detail: preserves physically based direct and environment lighting.
// Stable across merged meshes that do not have authored UVs; wetness changes roughness.
export function citySurface(material,kind,weather={value:0}){
 if(!material?.isMeshStandardMaterial||material.userData.citySurface)return material;
 const kindValue=kind==='road'?1:kind==='concrete'?2:kind==='glass'?3:0;
 material.userData.citySurface=kind;material.userData.cityWeather=weather;
 const previous=material.onBeforeCompile;
 material.onBeforeCompile=shader=>{
  previous?.call(material,shader);shader.uniforms.uCityWet=weather;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vCityWorld;')
   .replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 cityWorld=vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ncityWorld=instanceMatrix*cityWorld;\n#endif\nvCityWorld=(modelMatrix*cityWorld).xyz;');
  shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vCityWorld; uniform float uCityWet;
float cityHash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float cityNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(cityHash(i),cityHash(i+vec3(1,0,0)),f.x),mix(cityHash(i+vec3(0,1,0)),cityHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(cityHash(i+vec3(0,0,1)),cityHash(i+vec3(1,0,1)),f.x),mix(cityHash(i+vec3(0,1,1)),cityHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
`)
   .replace('#include <color_fragment>',`#include <color_fragment>
float fine=cityNoise(vCityWorld*83.0);float coarse=cityNoise(vCityWorld*3.7);
float stain=cityNoise(vCityWorld*.38);float cityPuddle=smoothstep(.42,.66,stain)*uCityWet;
${kindValue===1?'diffuseColor.rgb*=.76+.28*fine+.19*coarse;diffuseColor.rgb*=mix(1.,.67,cityPuddle);':kindValue===2?'diffuseColor.rgb*=.88+.16*coarse+.08*fine;':kindValue===3?'diffuseColor.rgb*=.91+.13*coarse;':''}`)
   .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
${kindValue===1?'roughnessFactor=mix(clamp(roughnessFactor+(.5-fine)*.16,.5,.98),.13,cityPuddle);':kindValue===2?'roughnessFactor=mix(roughnessFactor,.36,cityPuddle*.35);':kindValue===3?'roughnessFactor=clamp(roughnessFactor+(.5-coarse)*.05,.1,.5);':''}`);
 };
 material.customProgramCacheKey=()=>`city-material-${kindValue}-v1`;material.needsUpdate=true;return material;
}
