// One real offscreen mirror pass for the existing AIR water shader. No new
// water planes, land overlays, or reflection geometry are created. Only
// genuinely horizontal portions of the original water surface are eligible.
//
// Call update immediately BEFORE the outdoor main render, INSIDE its optional
// floating-origin render scope. All camera/mesh matrices and shader world
// positions then use the same origin. update is synchronous (milliseconds).
import * as T from 'three';

const bias=new T.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1);
const normal=new T.Vector3(0,1,0);
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const finite=v=>Number.isFinite(v);

export function buildPlanarMirror(camera,level,{mirror=new T.PerspectiveCamera(),textureMatrix=new T.Matrix4(),clipBias=.0015}={}){
 if(!camera?.isPerspectiveCamera||!finite(level))return null;
 camera.updateWorldMatrix(true,false);
 const eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld);
 if(eye.y<=level+.18)return null;
 const rotation=new T.Matrix4().extractRotation(camera.matrixWorld),direction=new T.Vector3(0,0,-1).applyMatrix4(rotation);
 mirror.position.copy(eye);mirror.position.y=2*level-eye.y;
 mirror.up.set(0,1,0).applyMatrix4(rotation).reflect(normal);
 mirror.lookAt(mirror.position.clone().add(direction.reflect(normal)));
 mirror.near=camera.near;mirror.far=camera.far;mirror.aspect=camera.aspect;mirror.fov=camera.fov;mirror.layers.mask=camera.layers.mask;
 mirror.updateMatrixWorld(true);mirror.projectionMatrix.copy(camera.projectionMatrix);
 // The reflected texture is projected onto the actual water world position,
 // not onto a second rectangle. Oblique clipping changes depth only; keep
 // the ordinary projection for projective UV mapping.
 textureMatrix.copy(bias).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
 const plane=new T.Plane(normal.clone(),-level).applyMatrix4(mirror.matrixWorldInverse);
 const clip=new T.Vector4(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
 const p=mirror.projectionMatrix.elements;
 const q=new T.Vector4((Math.sign(clip.x)+p[8])/p[0],(Math.sign(clip.y)+p[9])/p[5],-1,(1+p[10])/p[14]);
 const dot=clip.dot(q);if(!finite(dot)||Math.abs(dot)<1e-6)return null;
 clip.multiplyScalar(2/dot);
 p[2]=clip.x;p[6]=clip.y;p[10]=clip.z+1-clipBias;p[14]=clip.w;
 mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
 return {camera:mirror,textureMatrix};
}

function eligibleWaterMeshes(scene,waterMaterial){
 const water=[],surfaces=[],bounds=new T.Box3();
 scene.traverse(o=>{
  if(!o.isMesh||o.material!==waterMaterial)return;
  water.push(o);
  // The original river estuary is physically graded and cannot be treated
  // as one mirror plane. Select exact flat sea/lake geometry only.
  for(let n=o;n&&n!==scene;n=n.parent)if(!n.visible)return;
  const g=o.geometry;if(!g?.attributes?.position)return;if(!g.boundingBox)g.computeBoundingBox();
  bounds.copy(g.boundingBox).applyMatrix4(o.matrixWorld);
  if(bounds.max.y-bounds.min.y>.035||!finite(bounds.min.y))return;
  surfaces.push({mesh:o,level:(bounds.min.y+bounds.max.y)*.5,bounds:bounds.clone()});
 });
 return {water,surfaces};
}

function chooseSurface(camera,scene,surfaces,waterAt,maxDistance=115){
 if(!surfaces.length||typeof waterAt!=='function')return null;
 const eye=new T.Vector3().setFromMatrixPosition(camera.matrixWorld),view=new T.Vector3();
 camera.getWorldDirection(view);
 if(eye.y>190)return null;
 const fx=Math.hypot(view.x,view.z),forwardX=fx>.001?view.x/fx:0,forwardZ=fx>.001?view.z/fx:-1;
 const dx=-forwardZ,dz=forwardX,originX=scene.position.x,originZ=scene.position.z;
 const frustum=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
 let best=null;
 for(const distance of [0,8,18,32,52,78,maxDistance]){
  for(const sideways of distance===0?[0]:[0,-Math.min(distance*.52,26),Math.min(distance*.52,26)]){
   const x=eye.x+forwardX*distance+dx*sideways,z=eye.z+forwardZ*distance+dz*sideways;
   const sample=waterAt(x-originX,z-originZ);if(!sample||!finite(sample.level))continue;
   for(const s of surfaces){
    if(Math.abs(s.level-sample.level)>.085||eye.y<=s.level+.18||eye.y-s.level>100)continue;
    if(x<s.bounds.min.x-.5||x>s.bounds.max.x+.5||z<s.bounds.min.z-.5||z>s.bounds.max.z+.5)continue;
    // Test an actual small wet location; the giant ocean bounding box alone
    // would be visible even when the user was looking away on dry land.
    const patch=new T.Box3(new T.Vector3(x-3,s.level-.1,z-3),new T.Vector3(x+3,s.level+.1,z+3));
    if(!frustum.intersectsBox(patch))continue;
    const score=distance+Math.abs(sideways)*.75;
    if(!best||score<best.score)best={...s,score};
   }
  }
  if(best&&best.score<=distance)break;
 }
 return best;
}

const declaration='uniform sampler2D airPlanarReflectionMap;\nuniform mat4 airPlanarReflectionMatrix;\nuniform float airPlanarReflectionEnabled,airPlanarReflectionLevel;';
const sampleCode=`
 // Optional local planar reflection. Actual wave slope warps the projective
 // sample slightly; Fresnel and transmission remain the original water model.
 if(detail>1.5&&airPlanarReflectionEnabled>.5&&abs(p.y-airPlanarReflectionLevel)<.045){
  vec4 rcoord=airPlanarReflectionMatrix*vec4(p,1.);
  vec2 ruv=rcoord.xy/max(rcoord.w,.0001)+slope*.026;
  if(rcoord.w>.0&&all(greaterThan(ruv,vec2(.015)))&&all(lessThan(ruv,vec2(.985)))){
   float edgeFade=smoothstep(.015,.075,min(min(ruv.x,ruv.y),min(1.-ruv.x,1.-ruv.y)));
   vec3 actual=texture2D(airPlanarReflectionMap,ruv).rgb;
   environment=mix(environment,actual,edgeFade*.88);
  }
 }
`;

function installShader(material){
 if(!material?.isShaderMaterial||!material.uniforms||!material.fragmentShader?.includes('float coastCoord(')||!material.fragmentShader.includes('environment=mix(environment,horizon*.62,weather*.33);'))return null;
 const before=material.fragmentShader;
 const uniforms={
  airPlanarReflectionMap:{value:null},airPlanarReflectionMatrix:{value:new T.Matrix4()},
  airPlanarReflectionEnabled:{value:0},airPlanarReflectionLevel:{value:0}
 };
 Object.assign(material.uniforms,uniforms);
 material.fragmentShader=before.replace('float coastCoord(',declaration+'\nfloat coastCoord(')
  .replace('environment=mix(environment,horizon*.62,weather*.33);',sampleCode+'\n environment=mix(environment,horizon*.62,weather*.33);');
 material.needsUpdate=true;
 return {uniforms,undo(){material.fragmentShader=before;for(const k in uniforms)delete material.uniforms[k];material.needsUpdate=true;}};
}

export function createPlanarWaterReflection(renderer,scene,waterMaterial,{waterAt=null,sky=null,restoreRenderStreams=()=>{},size=512,intervalMs=200}={}){
 const capable=!!renderer?.capabilities?.isWebGL2&&!!renderer.extensions?.has?.('EXT_color_buffer_float')&&renderer.capabilities.maxTextureSize>=256;
 const patch=capable?installShader(waterMaterial):null,uniforms=patch?.uniforms,supported=!!patch;
 const cap=size<=256?256:512,interval=Math.max(120,intervalMs);
 let target=null,lastCheck=-Infinity,lastOrigin=null,closed=false,failed=false,rendering=false;
 const mirror=new T.PerspectiveCamera(),matrix=new T.Matrix4(),stats={supported,passes:0,failed:0,level:null,width:0,height:0,reason:supported?'not yet captured':'unsupported'};
 function disable(reason='disabled'){if(uniforms)uniforms.airPlanarReflectionEnabled.value=0;stats.reason=reason;}
 function release(reason='disabled'){
  disable(reason);target?.dispose();target=null;lastOrigin=null;lastCheck=-Infinity;
  if(uniforms)uniforms.airPlanarReflectionMap.value=null;stats.width=stats.height=0;stats.level=null;
 }
 function setTier(tier){if(tier!=='high')release('High graphics only');}
 function ensureTarget(camera){
  const aspect=finite(camera.aspect)&&camera.aspect>0?camera.aspect:1;
  const width=aspect>=1?cap:Math.max(128,Math.round(cap*aspect)),height=aspect>=1?Math.max(128,Math.round(cap/aspect)):cap;
  if(target&&(target.width!==width||target.height!==height)){target.dispose();target=null;}
  if(!target){
   target=new T.WebGLRenderTarget(width,height,{type:T.HalfFloatType,depthBuffer:true,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
   target.texture.name='AIR bounded planar water mirror';target.texture.colorSpace=T.NoColorSpace;
   stats.width=width;stats.height=height;
  }
  return target;
 }
 function update(camera,{tier='low',now=performance.now()}={}){
  if(closed||rendering)return false;if(tier!=='high'){setTier(tier);return false;}
  if(!supported||failed||typeof waterAt!=='function'){disable(failed?'mirror failed':'unsupported or no physical water query');return false;}
  if(!camera?.isPerspectiveCamera)return false;
  const origin={x:scene.position.x,z:scene.position.z};
  const originChanged=lastOrigin&&(origin.x!==lastOrigin.x||origin.z!==lastOrigin.z);
  if(!originChanged&&now>=lastCheck&&now-lastCheck<interval)return false;
  lastCheck=now;
  scene.updateMatrixWorld(true);camera.updateWorldMatrix(true,false);
  const {water,surfaces}=eligibleWaterMeshes(scene,waterMaterial),surface=chooseSurface(camera,scene,surfaces,waterAt);
  if(!surface){disable('no visible horizontal water nearby');lastOrigin=origin;return false;}
  const pose=buildPlanarMirror(camera,surface.level,{mirror,textureMatrix:matrix});if(!pose){disable('mirror view unavailable');return false;}
  const currentTarget=renderer.getRenderTarget(),currentFace=renderer.getActiveCubeFace?.(),currentMip=renderer.getActiveMipmapLevel?.();
  const autoClear=renderer.autoClear,xr=renderer.xr?.enabled,shadowAuto=renderer.shadowMap?.autoUpdate,shadowNeeds=renderer.shadowMap?.needsUpdate;
  let depthMask=null;try{const gl=renderer.getContext?.();if(gl)depthMask=gl.getParameter(gl.DEPTH_WRITEMASK)}catch{}
  const visibility=water.map(o=>[o,o.visible]),skyPosition=sky?.position.clone();
  rendering=true;disable('capturing');
  try{
   const rt=ensureTarget(camera);
   for(const [o] of visibility)o.visible=false;
   if(sky&&sky.parent){sky.position.copy(sky.parent.worldToLocal(mirror.position.clone()));sky.updateWorldMatrix(true,false);}
   if(renderer.xr)renderer.xr.enabled=false;
   if(renderer.shadowMap){renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=false;}
   renderer.autoClear=true;
   // WebGLRenderTarget owns its physical-pixel viewport/scissor. Do not call
   // setViewport, which would multiply it by the renderer DPR again.
   renderer.setRenderTarget(rt);
   renderer.state?.buffers?.depth?.setMask?.(true);
   renderer.render(scene,mirror);
   uniforms.airPlanarReflectionMap.value=rt.texture;uniforms.airPlanarReflectionMatrix.value.copy(matrix);
   uniforms.airPlanarReflectionLevel.value=surface.level;uniforms.airPlanarReflectionEnabled.value=1;
   lastOrigin=origin;stats.passes++;stats.level=surface.level;stats.reason='captured';
   return true;
  }catch(error){failed=true;stats.failed++;release('mirror render failed');return false;}
  finally{
   try{restoreRenderStreams();}
   finally{
    for(const [o,v] of visibility)o.visible=v;
    if(skyPosition){sky.position.copy(skyPosition);sky.updateWorldMatrix(true,false);}
    renderer.autoClear=autoClear;if(renderer.xr)renderer.xr.enabled=xr;
    if(renderer.shadowMap){renderer.shadowMap.autoUpdate=shadowAuto;renderer.shadowMap.needsUpdate=shadowNeeds;}
    try{renderer.setRenderTarget(currentTarget,currentFace??0,currentMip??0);if(typeof depthMask==='boolean')renderer.state?.buffers?.depth?.setMask?.(depthMask);}finally{rendering=false;}
   }
  }
 }
 return {update,setTier,suspend(reason='temporarily suspended'){if(!closed)release(reason);},stats,get target(){return target},dispose(){if(closed)return;closed=true;release('disposed');patch?.undo();}};
}
