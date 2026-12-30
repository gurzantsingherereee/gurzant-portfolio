// Render-only floating origin. The persistent world coordinates, collision,
// navigation, save data and camera control remain in double-precision JS.
// Regional mesh vertices MUST be tile-local; rebasing a baked Float32 vertex
// attribute cannot recover precision that was already lost.
//
// Only use with a detached camera or a camera inside the scene. The scene root
// and camera must use automatic matrices (the normal AIR scene does). Execute
// the complete renderer/composer pass synchronously inside draw, after world
// simulation/selection and before any gameplay raycasts.
const defaults = Object.freeze({threshold:8192,grid:1024});
const active = new WeakSet();
const finitePositive=(x,fallback)=>Number.isFinite(x)&&x>0?x:fallback;

export function floatingOriginFor(position,options={}){
 const x=position?.x,z=position?.z,threshold=finitePositive(options.threshold,defaults.threshold),grid=finitePositive(options.grid,defaults.grid);
 if(!Number.isFinite(x)||!Number.isFinite(z)||Math.max(Math.abs(x),Math.abs(z))<threshold)return {x:0,y:0,z:0};
 // Snap both horizontal axes so origin changes only at coarse grid boundaries.
 // Symmetric rounding on either side of zero prevents signed-zero leakage.
 const snap=v=>Math.sign(v)*Math.round(Math.abs(v)/grid)*grid||0;
 return {x:snap(x),y:0,z:snap(z)};
}

function isDescendant(object,root){
 for(let parent=object?.parent;parent;parent=parent.parent)if(parent===root)return true;
 return false;
}

export function withFloatingOrigin(scene,camera,draw,options={}){
 if(typeof draw!=='function')throw new TypeError('withFloatingOrigin requires a synchronous render callback');
 if(!scene?.isScene||!camera?.isCamera||active.has(scene))return draw();
 const inside=isDescendant(camera,scene);
 // AIR owns an unparented scene and a detached PerspectiveCamera. Never shift
 // the local coordinates of a camera in another hierarchy, nor double-shift
 // camera descendants, because that would alter the visible position.
 if(scene.parent||(!inside&&camera.parent)||scene.matrixAutoUpdate===false||camera.matrixAutoUpdate===false)return draw();
 // Fast path is allocation-free for the normal city and all interiors. For a
 // camera within the scene, inspect its actual world position first.
 if(!inside&&Math.max(Math.abs(camera.position.x),Math.abs(camera.position.z))<finitePositive(options.threshold,defaults.threshold))return draw();
 let actual=camera.position;
 if(inside){
  camera.updateWorldMatrix(true,false);
  actual=camera.getWorldPosition(camera.position.clone());
 }
 const origin=floatingOriginFor(actual,options);
 if(!origin.x&&!origin.z)return draw();
 const oldScene=scene.position.clone(),oldCamera=camera.position.clone();
 active.add(scene);
 try{
  scene.position.x-=origin.x;scene.position.z-=origin.z;
  if(!inside){camera.position.x-=origin.x;camera.position.z-=origin.z;}
  // Ensure a callback that performs frustum setup or secondary passes prior
  // to renderer.render sees the shifted matrices, regardless of renderer flags.
  // The native direct renderer updates the scene tree before projection.
  // An explicitly opted-in callback must not read scene world matrices
  // before that render. AIR uses this only for direct Low/Medium render,
  // without a mirror/composer/attached camera or other pre-render queries.
  // Generic callbacks retain their original eager matrix contract.
  const rendererPrepares=options.rendererOwnsSceneMatrices===true&&!inside&&scene.matrixWorldAutoUpdate===true;
  if(!rendererPrepares)scene.updateMatrixWorld(true);
  if(!inside)camera.updateMatrixWorld(true);
  return draw(origin);
 }finally{
  scene.position.copy(oldScene);
  if(!inside)camera.position.copy(oldCamera);
  // The caller performs photo/collision/landing raycasts against absolute
  // coordinates after rendering. Refresh the full world matrix tree and
  // Camera.matrixWorldInverse so no relative matrix can escape this scope.
  try{
   scene.updateMatrixWorld(true);
   if(!inside)camera.updateMatrixWorld(true);
  }finally{active.delete(scene);}
 }
}
