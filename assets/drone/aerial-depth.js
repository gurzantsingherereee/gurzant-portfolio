// The near plane is intentionally conservative for the existing street and
// interior camera safety system. A distant, stable drone-only exterior boom
// may use 1m near depth: measured native 16-bit z precision improvement while
// leaving the entire far plane, FOV and nearby collision safety unchanged.
export const DEFAULT_NEAR=.075;
export const HIGH_AERIAL_NEAR=1;
export const AERIAL_DEPTH_ENTER=90;
export const AERIAL_DEPTH_EXIT=70;
const finitePoint=p=>p?.length===3&&Array.from(p).every(Number.isFinite);
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

export function aerialDepthNear({previous=DEFAULT_NEAR,phase,mode,cameraMode,transitioning=false,pose,player,agl,cameraAGL,fov=72,aspect=1,boxes=[]}={}){
 if(phase!=='flying'||mode!=='drone'||cameraMode!==0||transitioning||!pose||pose.hideOwn||
   !finitePoint(pose.position)||!finitePoint(pose.target)||!finitePoint(player)||!Number.isFinite(agl)||!Number.isFinite(cameraAGL))return DEFAULT_NEAR;
 const held=previous===HIGH_AERIAL_NEAR;
 if(agl<(held?AERIAL_DEPTH_EXIT:AERIAL_DEPTH_ENTER)||cameraAGL<40||!held&&pose.shortened)return DEFAULT_NEAR;
 const eye=pose.position;
 // A normal follow camera is >7m behind the craft. Do not clip a protected
 // close-up or a smoothed emergency camera near its own model or target.
 if(distance(eye,player)<4.5||distance(eye,pose.target)<5)return DEFAULT_NEAR;
 if(!Number.isFinite(fov)||fov<=0||fov>=120||!Number.isFinite(aspect)||aspect<=0)return DEFAULT_NEAR;
 // Bound the entire prospective 1m near-plane corner volume, including
 // very wide displays, with a conservative spherical exclusion margin.
 const tangent=Math.tan(fov*Math.PI/360),radius=HIGH_AERIAL_NEAR*Math.hypot(1,tangent,tangent*aspect)+.35;
 for(const b of boxes){
  if(!b||![b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ].every(Number.isFinite))continue;
  const d=Math.hypot(Math.max(b.minX-eye[0],0,eye[0]-b.maxX),Math.max(b.minY-eye[1],0,eye[1]-b.maxY),Math.max(b.minZ-eye[2],0,eye[2]-b.maxZ));
  if(d<=radius)return DEFAULT_NEAR;
 }
 return HIGH_AERIAL_NEAR;
}
