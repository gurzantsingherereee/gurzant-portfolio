// Exact visible-instance submission for previously citywide static batches.
// Uses the original geometry/material/instance transforms without changing the
// authored physical set, LOD models, attribution, textures or interaction data.
// The scene callback runs before Three uploads instance attributes (including
// reflected cameras); original bytes and count are restored after each pass.
import * as T from 'three';

export function createStaticInstanceStream(scene,{tier='low',shadowActive=renderer=>!!renderer?.shadowMap?.enabled,minInstances=2,minTriangles=128}={}){
 const entries=new Map(),projection=new T.Matrix4(),frustum=new T.Frustum(),instance=new T.Matrix4(),matrix=new T.Matrix4(),box=new T.Box3();
 const previousBefore=scene.onBeforeRender,previousAfter=scene.onAfterRender;
 let disposed=false,active=[];
 const stats={batches:0,full:0,submitted:0,changed:0,uploads:0,culled:0};
 const visible=o=>{for(let p=o;p;p=p.parent)if(!p.visible)return false;return true};
 const sourceTriangles=(o)=>(o.geometry.index?.count??o.geometry.attributes.position.count)/3;
 // Streaming batches can register before their first populated selection.
 function add(mesh,{capacity=false}={}){
  const available=capacity?mesh?.instanceMatrix?.count:mesh?.count;
  if(disposed||!mesh?.isInstancedMesh||mesh.instanceColor||mesh.morphTexture||mesh.material?.transparent||Array.isArray(mesh.material)||available<minInstances||sourceTriangles(mesh)*available<minTriangles)return false;
  if(entries.has(mesh))return true;
  const a=mesh.instanceMatrix;
  const e={mesh,source:a.array,compact:new a.array.constructor(a.array.length),attribute:a,geometry:null,version:-1,fullCount:-1,worldValid:false,world:new T.Matrix4(),boxes:[],chosen:[],last:[],gpuCompact:false,active:false,fullUpload:false};
  a.setUsage(T.DynamicDrawUsage);entries.set(mesh,e);stats.batches=entries.size;return true;
 }
 function refresh(e){
  const {mesh,attribute:a}=e,count=mesh.count,g=mesh.geometry;
  const changed=e.geometry!==g||e.version!==a.version||e.source!==a.array||e.fullCount!==count;
  if(changed){
   if(e.source!==a.array||e.compact.length!==a.array.length){e.source=a.array;e.compact=new a.array.constructor(a.array.length)}
   e.geometry=g;e.fullCount=count;e.version=a.version;e.worldValid=false;e.last.length=0;e.fullUpload=true;
   if(!g.boundingBox)g.computeBoundingBox();
  }
  if(e.worldValid&&e.world.equals(mesh.matrixWorld))return;
  e.world.copy(mesh.matrixWorld);e.worldValid=true;
  for(let i=0;i<count;i++){
   mesh.getMatrixAt(i,instance);matrix.multiplyMatrices(mesh.matrixWorld,instance);
   (e.boxes[i]??=new T.Box3()).copy(g.boundingBox).applyMatrix4(matrix).expandByScalar(.035);
  }
 }
 function restore(){
  for(const e of active){e.attribute.array=e.source;e.mesh.count=e.fullCount;e.active=false}
  active.length=0;
 }
 function prepare(renderer,camera){
  restore();stats.full=stats.submitted=stats.culled=0;
  if(disposed||!camera?.isCamera)return stats;
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(projection);
  const shadows=shadowActive(renderer);
  for(const e of entries.values()){
   const o=e.mesh,a=e.attribute;if(!visible(o))continue;
   refresh(e);const full=e.fullCount,tri=sourceTriangles(o),baseVisible=!o.frustumCulled||frustum.intersectsObject(o);stats.full+=baseVisible?full*tri:0;
   // Never remove offscreen shadow casters from a separate active shadow pass.
   // They remain exact; other opaque instances can compact in Medium too.
   if(tier==='high'||o.castShadow&&shadows||!full){
    if(e.gpuCompact||e.fullUpload){a.clearUpdateRanges();a.needsUpdate=true;e.version=a.version;e.gpuCompact=false;e.fullUpload=false;e.last.length=0;stats.uploads++}
    stats.submitted+=baseVisible?full*tri:0;continue
   }
   const chosen=e.chosen;chosen.length=0;
   if(baseVisible)for(let i=0;i<full;i++)if(frustum.intersectsBox(e.boxes[i]))chosen.push(i);
   const n=chosen.length;stats.submitted+=n*tri;stats.culled+=full-n;
   if(n===full){
    if(e.gpuCompact||e.fullUpload){a.clearUpdateRanges();a.needsUpdate=true;e.version=a.version;e.gpuCompact=false;e.fullUpload=false;e.last.length=0;stats.uploads++}
    continue
   }
   const changed=e.fullUpload||n!==e.last.length||chosen.some((id,i)=>id!==e.last[i]);
   if(changed){for(let i=0;i<n;i++){const from=chosen[i]*16;e.compact.set(e.source.subarray(from,from+16),i*16)}e.last.length=0;e.last.push(...chosen);stats.changed++}
   a.array=e.compact;o.count=n;e.active=true;active.push(e);
   if(n&&(changed||!e.gpuCompact)){
    a.clearUpdateRanges();a.addUpdateRange(0,n*16);a.needsUpdate=true;e.version=a.version;e.gpuCompact=true;e.fullUpload=false;stats.uploads++;
   }
   // Zero-instance draw may be skipped by WebGL; preserve previous upload state
   // and force the next nonempty or full choice to upload its true source.
   if(!n){e.gpuCompact=false;e.fullUpload=true;}
  }
  return stats;
 }
 scene.onBeforeRender=function(renderer,rendered,camera){restore();previousBefore?.apply(this,arguments);prepare(renderer,camera)};
 scene.onAfterRender=function(){restore();previousAfter?.apply(this,arguments)};
 return{add,stats,prepare,restore,setTier(v){restore();tier=v},dispose(){if(disposed)return;restore();disposed=true;for(const e of entries.values()){if(e.gpuCompact){e.attribute.clearUpdateRanges();e.attribute.needsUpdate=true}}entries.clear();scene.onBeforeRender=previousBefore;scene.onAfterRender=previousAfter}};
}
