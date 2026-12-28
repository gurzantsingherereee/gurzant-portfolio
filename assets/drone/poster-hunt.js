// Take a snapshot of the actual outdoor frame, not an inferred district coordinate.
// Invoked only when the visitor presses the shutter, never from the frame loop.
import {Vector3,Raycaster,DoubleSide,Sphere} from 'three';
import {segmentHit} from './collision.js';
const solidMaterial=m=>m?.visible!==false&&m?.depthWrite!==false&&!m?.transparent&&!m?.alphaTest;
function insideFootprint(x,z,points){
 let inside=false;for(let i=0,j=points.length-1;i<points.length;j=i++){
  const a=points[j],b=points[i];if((a.z>z)!==(b.z>z)&&x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x)inside=!inside;
 }return inside;
}
function maskedByCity(from,to,length,city,host){
 const start=from.toArray(),end=to.toArray(),steps=Math.ceil(length/.35);
 const dx=to.x-from.x,dy=to.y-from.y,dz=to.z-from.z;
 // Test the local segment against registered physical objects, including the
 // real road/bridge/rail bounds, not millions of distant city triangles.
 for(const b of city.boxes||[]){
  if(host&&b.id===host)continue;
  if(b.maxX<Math.min(from.x,to.x)||b.minX>Math.max(from.x,to.x)||b.maxZ<Math.min(from.z,to.z)||b.minZ>Math.max(from.z,to.z)||
     b.maxY<Math.min(from.y,to.y)||b.minY>Math.max(from.y,to.y))continue;
  const hit=segmentHit(start,end,b,0);
  if(hit===null||hit*length>length-.35||hit===0)continue;
  if(!b.corners?.length)return true;
  // A diagonal building's enclosing rectangle is not its physical wall.
  for(let t=hit;t<1-.35/length;t+=.20/length){
   const y=from.y+t*dy;if(y>=b.minY&&y<=b.maxY&&insideFootprint(from.x+t*dx,from.z+t*dz,b.corners))return true;
  }
 }
 if(city.ground)for(let i=1;i<steps;i++){const t=i/steps;if(from.y+dy*t<city.ground(from.x+t*dx,from.z+t*dz))return true}
 return false;
}

export function framedPoster(scene,camera,posters,progress,{maxDistance=22,city=null}={}){
 if(!scene||!camera)return null;
 const wanted=new Set(posters.map(p=>p.id).filter(id=>!progress.posters.includes(id)));
 if(!wanted.size)return null;
 camera.updateWorldMatrix(true,false);
 const eye=camera.getWorldPosition(new Vector3()),center=new Vector3(),dir=new Vector3(),screen=new Vector3(),normal=new Vector3();
 const cards=[],opaque=[],ray=new Raycaster(),sphere=new Sphere(),hits=[];
 scene.traverseVisible(mesh=>{
  if(!mesh.isMesh||!camera.layers.test(mesh.layers))return;
  const mat=mesh.material;
  if(!mat)return;
  // Use only rendered, depth-writing geometry as obstructions. Ignore alpha
  // foliage/cards because a CPU triangle hit does not account for texture alpha.
  if(Array.isArray(mat)?mat.every(solidMaterial):solidMaterial(mat)){
   if(!city)opaque.push(mesh);
   else if(!mesh.isInstancedMesh&&mesh.geometry.attributes?.position?.count<=2500){
    // Physical batches/terrain were covered by the city's occupancy data.
    // Actual nearby small foreground props can still block a shot (a lamp,
    // shop shutter, etc.). Reject far objects before calling any raycast.
    const geom=mesh.geometry;if(!geom.boundingSphere)geom.computeBoundingSphere();
    if(geom.boundingSphere){sphere.copy(geom.boundingSphere).applyMatrix4(mesh.matrixWorld);if(sphere.radius<26&&sphere.center.distanceToSquared(eye)<(maxDistance+sphere.radius)**2)opaque.push(mesh)}
   }
  }
  const id=mesh.userData?.campaignPoster;
  if(!wanted.has(id)||!mat.map||mat.visible===false||mat.map.userData?.campaignReady===false)return;
  mesh.getWorldPosition(center);dir.subVectors(eye,center);const distance=dir.length();
  if(distance<.05||distance>maxDistance)return;
  normal.set(0,0,1).transformDirection(mesh.matrixWorld);
  if(mat.side!==DoubleSide&&normal.dot(dir)<=0)return;
  screen.copy(center).project(camera);
  if(screen.z<=-1||screen.z>=1||Math.abs(screen.x)>1||Math.abs(screen.y)>1)return;
  cards.push({id,mesh,center:center.clone(),distance,aim:screen.x**2+screen.y**2});
 });
 // Prefer the actual composition: a centred subject beats a nearer edge-of-frame poster.
 cards.sort((a,b)=>a.aim-b.aim||a.distance-b.distance);
 for(const c of cards){
  if(city&&maskedByCity(eye,c.center,c.distance,city,c.mesh.userData.campaignHost))continue;
  ray.set(eye,dir.subVectors(c.center,eye).normalize());ray.near=camera.near;ray.far=c.distance-.045;
  let blocked=false;
  for(const blocker of opaque){
   if(blocker===c.mesh)continue;
   // Stock Three raycast uses geometry bounds before testing triangles. Early
   // out at the first opaque obstruction; do not sort hits from the whole city.
   hits.length=0;blocker.raycast(ray,hits);
   if(hits.length){blocked=true;break;}
  }
  if(!blocked)return c.id;
 }
 return null;
}
