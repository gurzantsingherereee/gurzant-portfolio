// Optional small flow-field texture. Sample once per water fragment; no
// per-pixel path search, cube capture, additional layer or reflection render.
import * as T from 'three';
import {waterFlowAt,WATER_FLOW_GLSL} from './water-flow.js';
import {PROPOSED_WATER_BOUNDS} from './boat-navigation.js';
const legacyNormalSource='vec3 n=normalize(vec3((a*.075+b*.035+c*.013)*(1.+weather),1.,(a*.043-b*.047+c*.012)*(1.+weather)));';
const currentNormalSource='slope*=1.+rain*.36;vec3 n=normalize(vec3(-slope.x,1.,-slope.y));';
export function createWaterFlowField(terrain,bounds=PROPOSED_WATER_BOUNDS,size=96){
 const width=bounds.maxX-bounds.minX,height=bounds.maxZ-bounds.minZ,bytes=new Uint8Array(size*size*4);
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const x=bounds.minX+(i+.5)/size*width,z=bounds.minZ+(j+.5)/size*height,f=waterFlowAt(terrain,x,z)||{x:.16,z:.10,wave:.65},k=(j*size+i)*4;
  bytes[k]=Math.round((.5+.5*Math.max(-1,Math.min(1,f.x)))*255);
  bytes[k+1]=Math.round((.5+.5*Math.max(-1,Math.min(1,f.z)))*255);
  bytes[k+2]=Math.round(Math.max(0,Math.min(1,f.wave))*255);bytes[k+3]=255;
 }
 const tex=new T.DataTexture(bytes,size,size,T.RGBAFormat,T.UnsignedByteType);tex.name='Original AIR river / sea / lake directional flow field';
 tex.colorSpace=T.NoColorSpace;tex.magFilter=tex.minFilter=T.LinearFilter;tex.generateMipmaps=false;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.needsUpdate=true;
 return{texture:tex,bounds:new T.Vector4(bounds.minX,bounds.minZ,width,height),bytes};
}
export function installDirectionalWater(material,terrain){
 if(!material?.isShaderMaterial||material.uniforms?.airFlowField)return{installed:false,dispose(){}};
 const original=material.fragmentShader||'',current=original.includes(currentNormalSource),hook=current?currentNormalSource:legacyNormalSource;
 if(!original.includes(hook))return{installed:false,dispose(){}};
 const field=createWaterFlowField(terrain),header='uniform sampler2D airFlowField; uniform vec4 airFlowBounds;\n'+WATER_FLOW_GLSL+'\n';
 const suffix=current?`
 // Restore the actual directional currents in the newer derivative-filtered
 // PBR wave model. Preserve its normal, elevation, Fresnel, HDR and optional
 // planar reflection. Only one small lookup near the original wet geography;
 // no extra texture read far beyond this local flow-field rectangle.
 vec2 airFlowUV=(p.xz-airFlowBounds.xy)/airFlowBounds.zw;
 if(all(greaterThanEqual(airFlowUV,vec2(0.)))&&all(lessThanEqual(airFlowUV,vec2(1.)))&&pixel<3.0){
  vec4 airFlow=texture2D(airFlowField,airFlowUV);
  vec3 dirN=airDirectionalWaterNormal(q,time,airFlow.xy*2.-1.,airFlow.z);
  vec2 flowSlope=-dirN.xz/max(.1,dirN.y);
  float currentBand=1.-smoothstep(.35,3.0,pixel);
  slope=mix(slope,flowSlope,.42*currentBand);
 }
 `+currentNormalSource:`
 vec2 airFlowUV=clamp((q-airFlowBounds.xy)/airFlowBounds.zw,0.,1.);
 vec4 airFlow=texture2D(airFlowField,airFlowUV);
 vec3 dirN=airDirectionalWaterNormal(q,time,airFlow.xy*2.-1.,airFlow.z*(1.+weather*.65));
 vec3 n=normalize(dirN+vec3(c*.012,0.,c*.008));`;
 material.uniforms.airFlowField={value:field.texture};material.uniforms.airFlowBounds={value:field.bounds};
 material.fragmentShader=header+original.replace(hook,suffix);material.needsUpdate=true;
 let closed=false;return{installed:true,bytes:field.bytes.byteLength,dispose(){if(closed)return;closed=true;
  // Remove only this installer’s own exact snippets; leave any later
  // optional reflection shader modification intact.
  material.fragmentShader=material.fragmentShader.replace(header,'').replace(suffix,hook);
  delete material.uniforms.airFlowField;delete material.uniforms.airFlowBounds;material.needsUpdate=true;field.texture.dispose()}};
}
