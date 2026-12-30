// Shared original PBR water detail for the actual streamed mesh. No extra
// water surface, render target, reflection camera, displaced geometry or
// physical changes. Integer harmonics with a wrapped tile-local UV keep
// the phase continuous even at continental coordinates and floating origin.
import * as T from 'three';
export const REGIONAL_WATER_PERIOD=256;
export function regionalWaterUV(localX,localZ,originX,originZ){
 return [(localX+originX%REGIONAL_WATER_PERIOD)/REGIONAL_WATER_PERIOD,(localZ+originZ%REGIONAL_WATER_PERIOD)/REGIONAL_WATER_PERIOD];
}
export function createRegionalWaterMaterial(scene){
 const sky=scene.children.find(o=>o.material?.uniforms?.sun&&o.material.uniforms.top&&o.material.uniforms.horizon)?.material?.uniforms;
 const uniforms={
  airWaveTime:sky?.clock||{value:0},airWaveSky:sky?.top||{value:new T.Color('#82b0c9')},
  airWaveHorizon:sky?.horizon||{value:new T.Color('#cad5d1')},
  airWaveSun:sky?.sun||{value:new T.Vector3(.62,.28,.62).normalize()},
  airWaveNight:sky?.night||{value:0},airWaveWeather:sky?.weather||{value:0},
  airWaveDetail:{value:0}
 };
 const material=new T.MeshStandardMaterial({name:'AIR regional water · original filtered reflections',color:0x337d87,roughness:.28,metalness:.15,side:T.DoubleSide});
 material.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.vertexShader='attribute vec2 airWaterUV; attribute float airCoastDepth; varying vec2 airWaterCoord; varying float airDepth;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n airWaterCoord=airWaterUV; airDepth=airCoastDepth;');
  s.fragmentShader=`
varying vec2 airWaterCoord; varying float airDepth;
uniform float airWaveTime,airWaveNight,airWaveWeather,airWaveDetail;
uniform vec3 airWaveSky,airWaveHorizon,airWaveSun;
// Derivative filtering avoids aliased hard highlights at distant/grazing
// surfaces. Integer harmonics ensure a repeated world phase every 256m.
void airRipple(vec2 q,vec2 k,float speed,float strength,inout vec2 slope,inout float crest){
 float p=6.283185307*dot(q,k)+speed*airWaveTime;
 float footprint=fwidth(p),band=1.-smoothstep(.45,2.4,footprint);
 slope+=normalize(k)*(strength*cos(p)*band);
 crest+=sin(p)*band*strength;
}
`+s.fragmentShader.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
 vec2 airSlope=vec2(0.);float airCrest=0.;
 vec2 airQ=airWaterCoord;
 // Shared low-frequency periodic wind warp avoids repetitive straight bands.
 airQ+=.004*vec2(sin(6.283185307*dot(airWaterCoord,vec2(7.,13.))+airWaveTime*.24),
                 sin(6.283185307*dot(airWaterCoord,vec2(-11.,5.))-airWaveTime*.17));
 airRipple(airQ,vec2(117.,83.),1.62,.085,airSlope,airCrest);
 airRipple(airQ,vec2(-231.,127.),2.23,.070,airSlope,airCrest);
 if(airWaveDetail>.5){
  airRipple(airQ,vec2(307.,-139.),3.70,.028,airSlope,airCrest);
  airRipple(airQ,vec2(92.,329.),-4.10,.021,airSlope,airCrest);
 }
 airSlope*=1.+airWaveWeather*.65;
 vec3 airTilt=(viewMatrix*vec4(airSlope.x,0.,airSlope.y,0.)).xyz;
 normal=normalize(normal+(gl_FrontFacing?airTilt:-airTilt));
`).replace('#include <opaque_fragment>',`
 vec3 airView=normalize(vViewPosition);
 vec3 airReflect=inverseTransformDirection(reflect(-airView,normal),viewMatrix);
 float airFresnel=pow(1.-clamp(dot(normal,airView),0.,1.),4.);
 float airDay=1.-airWaveNight*.85;
 vec3 airSkyColor=mix(airWaveHorizon,airWaveSky,smoothstep(0.,.75,max(0.,airReflect.y)));
 // Analytic local sky reflection rather than a costly mirrored scenery pass.
 float airGlint=pow(max(0.,dot(airReflect,normalize(airWaveSun))),190.)*(1.-airWaveWeather*.7)*airDay;
 float airLight=clamp(.09+airFresnel*.78,.09,.87);
 if(gl_FrontFacing){
  if(airDepth>=0.){
   // Physical lenticular beach depth, not a second transparent water plane.
   // Foam blends only on actual shore-clipped geometry (real depth = 0).
   float sandFade=1.-smoothstep(.05,1.75,airDepth);
   vec3 shallows=mix(vec3(.026,.25,.25),vec3(.32,.64,.47),sandFade);
   outgoingLight=mix(outgoingLight,shallows,.68);
   float runup=.08+.03*sin(airWaveTime*1.1+6.283*dot(airQ,vec2(7.,13.)));
   float foam=(1.-smoothstep(runup,runup+.09,airDepth))*(.55+.45*smoothstep(-.05,.06,airCrest));
   outgoingLight=mix(outgoingLight,vec3(.84,.90,.81),foam*.76);
  }
  outgoingLight=mix(outgoingLight,airSkyColor,airLight);
  outgoingLight+=vec3(.75,.59,.37)*airGlint*.85+vec3(.14,.20,.22)*(airCrest+.15)*airDay;
 }else{
  // Visible surface seen from underneath; preserved scene fog will blend it.
  float ripple=.5+.5*sin(airCrest*34.);
  vec3 underwater=mix(vec3(.026,.12,.15),vec3(.045,.28,.31),clamp(dot(normal,airView),0.,1.));
  outgoingLight=mix(outgoingLight,underwater,.75)+vec3(.024,.08,.07)*pow(ripple,4.)*airDay;
 }
 #include <opaque_fragment>`);
 };
 material.customProgramCacheKey=()=> 'air-regional-water-v2-coral';
 return{material,uniforms,update(time,tier='low'){if(!sky?.clock&&Number.isFinite(time))uniforms.airWaveTime.value=time;uniforms.airWaveDetail.value=tier==='low'?0:1;},dispose(){material.dispose()}};
}
