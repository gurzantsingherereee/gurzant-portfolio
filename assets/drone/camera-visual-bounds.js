// Camera-only bounds for genuine opaque static authored solids, captured before
// merging geometry. Never feed these conservative render envelopes to player
// movement or landing: physical walk/support surfaces remain authoritative.
import {Box3,Vector3} from 'three';
const size=new Vector3(),world=new Box3();
export function collectCameraVisualSolids(root,out,{prefix='authored-camera'}={}){
 root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh||o.isInstancedMesh||!o.geometry||Array.isArray(o.material)||o.material?.transparent||o.material?.alphaTest>0||o.material?.colorWrite===false)return;
  if(!['BoxGeometry','CylinderGeometry','RoundedBoxGeometry','PlaneGeometry'].includes(o.geometry.type))return;
  o.geometry.computeBoundingBox();if(!o.geometry.boundingBox)return;
  world.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);world.getSize(size);
  // Skip kerbs, markings and low surface layers. Slabs, canopy and other
  // visible structural solids above pedestrian height remain protected.
  if(![size.x,size.y,size.z,world.min.x,world.min.y,world.min.z].every(Number.isFinite)||world.max.y<.55)return;
  if(o.geometry.type==='PlaneGeometry'){if(size.y<.65||Math.max(size.x,size.z)<1.6||size.y*Math.max(size.x,size.z)<1.4)return;world.expandByScalar(.035)}
  else if(size.x<.10||size.y<.10||size.z<.10||Math.max(size.x,size.z)<.70||Math.max(size.x*size.y,size.z*size.y,size.x*size.z)<1.0)return;
  out.push({minX:world.min.x,maxX:world.max.x,minY:world.min.y,maxY:world.max.y,minZ:world.min.z,maxZ:world.max.z,id:prefix+':'+out.length,kind:'camera-visual-only'});
 });
 return out;
}
