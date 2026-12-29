// Bounded original High-quality light accents. This is a depth-tested
// crepuscular streak / thin-leaf transmission approximation, NOT a true
// participating-media volumetric raymarch or physically measured SSS model.
// No depth texture, reflection camera, extra render target, or external asset.
import * as T from 'three';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/Math.max(1e-8,b-a));return t*t*(3-2*t);};
const scalar=(input,fallback=0)=>{const v=input?.value??input;return Number.isFinite(v)?clamp(v):fallback;};
const MAX_TRANSMISSION=.12;
export const ATMOSPHERIC_LIGHT_BUDGET=Object.freeze({draws:1,triangles:2,renderTargets:0,sunAngularRadius:Math.PI*14/180});
export function atmosphericLightWeights({tier='low',enabled=true,night=0,weather=0,warm=1,sunY=1}={}){
 if(tier!=='high'||!enabled||!Number.isFinite(sunY)||sunY<=-.01)return {shafts:0,transmission:0};
 night=scalar(night);weather=scalar(weather);warm=scalar(warm,1);
 // Shared weather blend; rain=1 fully disables the accents, dense fog dims
 // them, and the smooth auto-cycle cannot create sudden bright moonbeams.
 const daylight=(1-night)**2,clear=(1-weather)**1.55,solar=smooth(-.01,.07,sunY);
 return {shafts:clamp(daylight*clear*solar*(.55+.45*warm)),
  transmission:MAX_TRANSMISSION*daylight*solar*(1-weather*.78)};
}

// Insert inside the existing directional-light loop, after its stock shadow
// attenuation, rather than resampling a shadow map or adding emissive foliage.
const chunk=T.ShaderChunk.lights_fragment_begin;
const directionalAt=chunk.indexOf('getDirectionalLightInfo( directionalLight, directLight );');
const directCall='RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );';
const injectAt=chunk.indexOf(directCall,directionalAt)+directCall.length;
const canPatch=directionalAt>=0&&injectAt>=directionalAt+directCall.length;
const leafCode=`
  // AIR thin-leaf translucency approximation. The same incident colour has
  // already been shadowed by the stock directional-light path above.
  if(uAirLeafTransmission>0.0001 && directLight.visible){
    float airLeafBack = max(0.0,dot(-geometryNormal,directLight.direction));
    float airLeafScatter = max(0.0,dot(geometryViewDir,-directLight.direction));
    vec3 airLeafTint = vec3(1.03,1.0,0.73);
    reflectedLight.directDiffuse += diffuseColor.rgb * airLeafTint *
      min(directLight.color,vec3(4.0)) * (airLeafBack*(0.22+0.78*airLeafScatter*airLeafScatter)*uAirLeafTransmission);
  }
`;
const directionalChunk=canPatch?chunk.slice(0,injectAt)+leafCode+chunk.slice(injectAt):chunk;
// Shared uniform applies only to explicitly selected existing foliage mats.
// Previous shader callback/cache key are preserved and restored on cleanup.
export function bindLeafTransmission(material,uniform){
 if(!canPatch||!material?.isMeshStandardMaterial||!uniform||!Number.isFinite(uniform.value))return null;
 const previousCompile=material.onBeforeCompile,previousKey=material.customProgramCacheKey;
 const key=previousKey?.call(material)||'';
 const compile=function(shader,renderer){
  previousCompile?.call(this,shader,renderer);
  if(!shader.fragmentShader.includes('#include <lights_fragment_begin>'))return;
  shader.uniforms.uAirLeafTransmission=uniform;
  shader.fragmentShader=shader.fragmentShader
    .replace('#include <common>','#include <common>\nuniform float uAirLeafTransmission;')
    .replace('#include <lights_fragment_begin>',directionalChunk);
 };
 const cacheKey=()=>key+'-air-thin-leaf-surface-v1';
 material.onBeforeCompile=compile;material.customProgramCacheKey=cacheKey;material.needsUpdate=true;
 let released=false;
 return {material,uniform,restore(){if(released)return;released=true;
  // Do not overwrite any subsequent unrelated shader customization.
  if(material.onBeforeCompile===compile){material.onBeforeCompile=previousCompile;material.customProgramCacheKey=previousKey;material.needsUpdate=true;}
 }};
}
const shaftVertex=`
 varying vec2 vUvShaft;
 void main(){vUvShaft=uv*2.0-1.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;
const shaftFragment=`
 varying vec2 vUvShaft;
 uniform float uShaftIntensity,uShaftTime;
 uniform vec3 uShaftColor;
 void main(){
  vec2 p=vUvShaft;float r=length(p);
  if(r>=0.99)discard;
  float a=atan(p.y,p.x);
  // An irregular, feathered set of faint directional streaks. The sun disc
  // and existing atmospheric halo are unchanged; the centre is suppressed.
  float w1=sin(a*9.0+sin(a*3.0)*1.20+uShaftTime*0.018);
  float w2=sin(a*17.0+sin(a*5.0)*0.60-uShaftTime*0.013);
  float w3=sin(a*5.0+0.8);
  float beams=smoothstep(0.48,0.93,w1*0.57+w2*0.30+w3*0.13);
  float envelope=smoothstep(0.075,0.19,r)*(1.0-smoothstep(0.35,0.98,r));
  float alpha=min(0.12,uShaftIntensity*envelope*(0.008+0.112*beams));
  if(alpha<0.001)discard;
  gl_FragColor=vec4(uShaftColor,alpha);
  #include <colorspace_fragment>
 }
`;
/**
 * Camera-relative, depth-tested solar streak billboard. It resides behind
 * nearby opaque buildings/terrain so they naturally mask it; it is not a
 * depth-buffer occlusion or shadow-volumetric reconstruction. Use the live
 * sky direction/time/weather uniforms already owned by the scene.
 */
export function createAtmosphericEffects(scene,{tier='low',sun=null,night=null,weather=null,warm=null,enabled=true}={}){
 const uniforms={uShaftIntensity:{value:0},uShaftTime:{value:0},uShaftColor:{value:new T.Color('#ffd7a5')}};
 const geo=new T.PlaneGeometry(2,2),mat=new T.ShaderMaterial({
  uniforms,vertexShader:shaftVertex,fragmentShader:shaftFragment,
  transparent:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,side:T.FrontSide,
 });
 const mesh=new T.Mesh(geo,mat);mesh.name='AIR High subtle depth-tested atmospheric light streaks';
 mesh.visible=false;mesh.castShadow=false;mesh.receiveShadow=false;mesh.frustumCulled=true;mesh.renderOrder=2;
 scene.add(mesh);
 const leafUniform={value:0},bindings=new Map(),position=new T.Vector3(),forward=new T.Vector3(),direction=new T.Vector3(),quaternion=new T.Quaternion(),projected=new T.Vector3(),day=new T.Color('#f4f4dd'),gold=new T.Color('#ffd7a5');
 let closed=false,quality=tier,on=!!enabled;
 function disable(){mesh.visible=false;leafUniform.value=0;uniforms.uShaftIntensity.value=0;}
 function setTier(v){quality=v;if(v!=='high')disable();}
 function setEnabled(v){on=!!v;if(!on)disable();}
 function unbindFoliage(material){
  const b=bindings.get(material);if(!b)return false;
  material.removeEventListener('dispose',b.onDispose);b.binding.restore();bindings.delete(material);return true;
 }
 function bindFoliage(material){
  if(closed||bindings.has(material))return bindings.has(material);
  const b=bindLeafTransmission(material,leafUniform);if(!b)return false;
  const onDispose=()=>{bindings.delete(material);material.removeEventListener('dispose',onDispose);b.restore();};
  material.addEventListener('dispose',onDispose);bindings.set(material,{binding:b,onDispose});return true;
 }
 function update(camera,elapsed){
  if(closed||quality!=='high'||!on){disable();return;}
  const s=sun?.value??sun;
  if(!s||![s.x,s.y,s.z].every(Number.isFinite)||!camera?.isPerspectiveCamera){disable();return;}
  direction.set(s.x,s.y,s.z);if(direction.lengthSq()<.1){disable();return;}direction.normalize();
  const n=scalar(night),w=scalar(weather),g=scalar(warm,1);
  const weight=atmosphericLightWeights({tier:quality,enabled:on,night:n,weather:w,warm:g,sunY:direction.y});
  leafUniform.value=weight.transmission;
  uniforms.uShaftIntensity.value=weight.shafts;uniforms.uShaftTime.value=Number.isFinite(elapsed)?elapsed:0;
  uniforms.uShaftColor.value.copy(day).lerp(gold,g);
  if(weight.shafts<.008){mesh.visible=false;return;}
  camera.updateWorldMatrix(true,false);camera.getWorldPosition(position);camera.getWorldDirection(forward);camera.getWorldQuaternion(quaternion);
  if(forward.dot(direction)<.08){mesh.visible=false;return;}
  const distance=Math.min(920,camera.far*.36),radius=Math.tan(ATMOSPHERIC_LIGHT_BUDGET.sunAngularRadius)*distance;
  if(!Number.isFinite(radius)||radius<=camera.near*2){mesh.visible=false;return;}
  mesh.position.copy(position).addScaledVector(direction,distance);
  mesh.quaternion.copy(quaternion);mesh.scale.set(radius,radius,1);
  // Avoid off-screen draw submissions. Conservative extra NDC extent keeps
  // a shaft fringe visible just beyond the screen edge.
  projected.copy(mesh.position).project(camera);
  const fov=T.MathUtils.degToRad(camera.getEffectiveFOV()),ndcMargin=1+Math.tan(ATMOSPHERIC_LIGHT_BUDGET.sunAngularRadius)/Math.tan(fov/2)*2/Math.max(.2,Math.min(1,camera.aspect));
  mesh.visible=Number.isFinite(projected.x)&&Number.isFinite(projected.y)&&Math.abs(projected.x)<ndcMargin&&Math.abs(projected.y)<ndcMargin&&projected.z<1;
 }
 return {mesh,update,setTier,setEnabled,bindFoliage,unbindFoliage,
  get stats(){return {tier:quality,enabled:on,shafts:mesh.visible?1:0,triangles:mesh.visible?2:0,
   transmission:leafUniform.value,foliageMaterials:bindings.size,renderTargets:0};},
  dispose(){if(closed)return;closed=true;disable();for(const m of [...bindings.keys()])unbindFoliage(m);mesh.removeFromParent();geo.dispose();mat.dispose();}
 };
}
