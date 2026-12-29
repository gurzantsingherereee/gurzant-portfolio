// AIR drone landing: exact local position, physically supported footprint and clear
// vertical approach. The virtual craft has scaled propellers ~1.1m radial extent.
import * as T from 'three';
import {segmentHit} from './collision.js';
export const LANDING_RADIUS=1.12,FOOTPRINT_RADIUS=.80,SKID_CLEARANCE=.23;
const EPS=.045;
const finite=(...a)=>a.every(Number.isFinite);
const nearBox=(p,b,r=LANDING_RADIUS)=>p.x>b.minX-r&&p.x<b.maxX+r&&p.z>b.minZ-r&&p.z<b.maxZ+r;
const inside=(p,b,r=FOOTPRINT_RADIUS)=>p.x>=b.minX+r&&p.x<=b.maxX-r&&p.z>=b.minZ+r&&p.z<=b.maxZ-r;
const validBox=b=>b&&finite(b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ);
const samples=(p,r=FOOTPRINT_RADIUS)=>[[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.707,r*.707],[-r*.707,r*.707],[r*.707,-r*.707],[-r*.707,-r*.707]].map(([dx,dz])=>({x:p.x+dx,z:p.z+dz}));
const roofLike=b=>b.kind!=='transport-deck'&&b.kind!=='transport-median'&&b.maxY-b.minY>1.45&&b.maxX-b.minX>2.25&&b.maxZ-b.minZ>2.25;
function supportGrade(terrain,p,roof,sampleRoadLayers=null){
 if(!terrain)return null;
 if(roof?.kind==='bridge'){
  const rs=samples(p).map(q=>terrain.roadAt?.(q.x,q.z,{priorY:roof.y,radius:.12,allowWalk:true}));
  if(rs.some(q=>!q||Math.abs(q.y-roof.y)>.22))return null;
  const h=rs.map(q=>q.y);if(Math.max(...h)-Math.min(...h)>.20)return null;
  if(sampleRoadLayers){const actual=samples(p).map(q=>sampleRoadLayers(q.x,q.z,true)?.find(v=>Math.abs(v.y-roof.y)<.26)?.y);if(actual.some(v=>!Number.isFinite(v))||Math.max(...actual)-Math.min(...actual)>.22)return null;return Math.max(...actual)}
  return Math.max(...h);
 }
 if(samples(p).some(q=>terrain.waterAt?.(q.x,q.z,.06)))return null;
 const h=samples(p).map(q=>{const s=terrain.surfaceAt?.(q.x,q.z,{priorY:null,radius:.12});return s?.y??terrain.heightAt?.(q.x,q.z)});
 if(h.some(v=>!Number.isFinite(v))||Math.max(...h)-Math.min(...h)>.22)return null;
 return Math.max(...h);
}
function isSupport(b,c){
 if(c.kind==='roof')return b===c.support||(inside(c,b,.75)&&roofLike(b)&&Math.abs(b.maxY-c.surfaceY)<.30);
 if(c.kind==='bridge')return b.kind==='transport-deck'&&Math.abs(b.maxY-c.surfaceY)<.34;
 if(c.kind==='scenic-deck')return b===c.support||b.id===c.support?.id&&b.landingSurface==='scenic-deck'&&Math.abs(b.maxY-c.surfaceY)<.16;
 return false;
}
// Test full descent shaft and rotor footprint, rather than just the drone centre.
// Dynamic obstacles are never eligible supports.
export function clearLandingColumn(from,c,staticBoxes=[],movingBoxes=[]){
 if(!c||!finite(from.x,from.y,from.z,c.x,c.z,c.surfaceY,c.y)||from.y<c.y-EPS)return false;
 for(const b of staticBoxes){if(!validBox(b)||!nearBox(c,b))continue;if(isSupport(b,c))continue;
  if(b.maxY>c.surfaceY+.08&&b.minY<from.y+.26)return false;
 }
 for(const b of movingBoxes){if(!validBox(b)||!nearBox(c,b))continue;if(b.maxY>c.surfaceY+.035&&b.minY<from.y+.26)return false;}
 return true;
}
export function landingApproachClear(from,c,boxes=[]){
 const a=[from.x,from.y,from.z],b=[c.x,from.y,c.z];if(Math.hypot(a[0]-b[0],a[2]-b[2])<.005)return true;
 return !boxes.some(q=>validBox(q)&&q.minY<from.y+.27&&q.maxY>from.y-.25&&segmentHit(a,b,q,LANDING_RADIUS)!==null);
}
// Roof confirmation is deliberately separate: AABBs alone cannot prove the roof
// is visible, flat, or rendered. Use the actual static scene surface on demand.
export function createRoofLandingProbe({getScene,getDrone}={}){
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),normal=new T.Vector3(),matrix=new T.Matrix3(),instance=new T.Matrix4(),world=new T.Matrix4();
 function reject(o,drone){for(let p=o;p;p=p.parent){if(!p.visible||p===drone||p.userData?.noLanding)return true;if(/(shadow|rain|water|foam|bird|walker|npc|goldie|traffic|train|vehicle|ride|firework|reflection|sky|roof-light)/i.test(p.name||''))return true}return false}
 return (p,b,from)=>{
  const scene=getScene?.();if(!scene||!b)return null;scene.updateMatrixWorld(true);const drone=getDrone?.(),ys=[];
  for(const s of samples(p)){
   const top=Math.min(from.y-.08,b.maxY+4.0),bottom=Math.max(b.minY+.2,b.maxY-1.8);
   if(top<=bottom)return null;ray.set(new T.Vector3(s.x,top,s.z),down);ray.near=0;ray.far=top-bottom;
   const hits=ray.intersectObjects(scene.children,true),h=hits.find(x=>!reject(x.object,drone)&&x.face&&x.object.isMesh);
   if(!h)return null;const mat=Array.isArray(h.object.material)?h.object.material[h.face.materialIndex]:h.object.material;if(mat?.transparent&&mat.opacity<.85)return null;
   world.copy(h.object.matrixWorld);if(h.object.isInstancedMesh&&h.instanceId!==undefined){h.object.getMatrixAt(h.instanceId,instance);world.multiply(instance)}
   normal.copy(h.face.normal).applyMatrix3(matrix.getNormalMatrix(world)).normalize();if(normal.y<.85)return null;ys.push(h.point.y);
  }
  return Math.max(...ys)-Math.min(...ys)>.16?null:Math.max(...ys);
 };
}
// Landing candidate priority: exact project pad where valid; otherwise, live
// local dry ground, known road bridge deck, or geometrically verified roof.
// No horizontal relocation for free landings.
export function resolveLandingTarget(s,{terrain,staticBoxes=[],movingBoxes=[],pad=null,probeRoof=null,preview=false,sampleRoadLayers=null}={}){
 if(!s||!finite(s.x,s.y,s.z))return null;
 const boxes=staticBoxes.filter(validBox),moving=movingBoxes.filter(validBox),candidates=[];
 const accept=(c)=>{c.y=c.surfaceY+SKID_CLEARANCE;c.takeoffY=Math.max(c.surfaceY+3.0,c.kind==='roof'?c.support.maxY+2.65:c.surfaceY+2.65);if(c.y>s.y+EPS)return null;
  if(!clearLandingColumn(s,c,boxes,moving)||!landingApproachClear(s,c,[...boxes,...moving]))return null;return c};
 if(pad&&Math.hypot(s.x-pad.x,s.z-pad.z)<5.0){
  const t=supportGrade(terrain,pad,null);if(t!==null){
   // Destination remains logically a project pad; physical support is the
   // actual dry terrain / ground-level roadway, never a fictitious raised H.
   const measured=sampleRoadLayers?samples(pad).map(q=>(sampleRoadLayers(q.x,q.z,true)||[]).filter(v=>Math.abs(v.y-t)<.24).sort((a,b)=>Math.abs(a.y-t)-Math.abs(b.y-t))[0]?.y):[];
   const surfaceY=measured.length&&measured.every(Number.isFinite)&&Math.max(...measured)-Math.min(...measured)<=.22?Math.max(...measured):t;
   const c=accept({kind:'pad',pad,x:pad.x,z:pad.z,surfaceY,label:pad.name});if(c)return c
  }
 }
 // Actual graded road sections under the craft. Do not infer a bridge from water.
 const hits=terrain?._roadIndex?.hits?.(s.x,s.z)||[];
 for(const h of hits){if(!h.graded||h.r?.kind==='walk'||h.edge>-.80||h.y>s.y-SKID_CLEARANCE)continue;
  const surfaceY=supportGrade(terrain,s,{kind:'bridge',y:h.y},sampleRoadLayers);if(surfaceY!==null)candidates.push({kind:'bridge',x:s.x,z:s.z,surfaceY,label:'Clear bridge deck'});
 }
 const ground=supportGrade(terrain,s,null);if(ground!==null)candidates.push({kind:'ground',x:s.x,z:s.z,surfaceY:ground,label:'Clear ground'});
 // Explicit measured scenic decks are not public road bridges and are
 // not arbitrary low roof AABBs. Reuse actual nine-ray flat-surface proof
 // at execution; their separate kind preserves safe walking on the top.
 for(const b of boxes){if(b.kind!=='transport-deck'||b.landingSurface!=='scenic-deck'||!b.id||!inside(s,b)||b.maxY>s.y+.08)continue;
  const y=preview?b.maxY:probeRoof?.(s,b,s);if(Number.isFinite(y)&&Math.abs(b.maxY-y)<.08)candidates.push({kind:'scenic-deck',x:s.x,z:s.z,surfaceY:y,support:b,label:b.landingLabel||'Clear scenic deck',needsRoofProof:preview});
 }
 for(const b of boxes){if(!roofLike(b)||!inside(s,b)||b.maxY>s.y+.08)continue;
  const y=preview?b.maxY:probeRoof?.(s,b,s);if(Number.isFinite(y)&&Math.abs(b.maxY-y)<1.8)candidates.push({kind:'roof',x:s.x,z:s.z,surfaceY:y,support:b,label:preview?'Check rooftop':'Clear rooftop',needsRoofProof:preview});
 }
 candidates.sort((a,b)=>b.surfaceY-a.surfaceY);
 for(const c of candidates){const out=accept(c);if(out)return out}
 return null;
}
