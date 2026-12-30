// Immutable WORLD-SPACE static batches retain their complete
// geometry for collision, road sampling, camera rays and inspection. Only
// Low/Medium rendering submits exact visible cells for each actual eye or shadow eye.
// Material batching remains one draw; no repeated vertex arrays, no topology
// simplification, no missing triangles within the camera frustum.
import * as T from 'three';
export const STATIC_RENDER_CELL_METRES=48;
export function partitionStaticTriangles(geometry,size=STATIC_RENDER_CELL_METRES){
 const p=geometry?.attributes?.position,index=geometry?.index?.array,vertices=index?.length??p?.count;if(!p||vertices%3||!Number.isFinite(size)||size<=0)return null;
 const bins=new Map(),a=p.array,keys=new Array(vertices/3),at=i=>(index?index[i]:i)*3;
 for(let i=0,j=0;i<vertices;i+=3,j++){
  const u=at(i),v=at(i+1),w=at(i+2),x=(a[u]+a[v]+a[w])/3,z=(a[u+2]+a[v+2]+a[w+2])/3,k=Math.floor(x/size)+','+Math.floor(z/size);
  let b=bins.get(k);if(!b){b={key:k,count:0,box:new T.Box3()};bins.set(k,b)}
  b.count+=3;keys[j]=b;const min=b.box.min,max=b.box.max;
  for(const q of [u,v,w]){min.x=Math.min(min.x,a[q]);min.y=Math.min(min.y,a[q+1]);min.z=Math.min(min.z,a[q+2]);max.x=Math.max(max.x,a[q]);max.y=Math.max(max.y,a[q+1]);max.z=Math.max(max.z,a[q+2]);}
 }
 const cells=[...bins.values()],packed=new (index?.constructor??Uint32Array)(vertices);let offset=0;
 for(const b of cells){b.start=offset;b.write=offset;offset+=b.count}
 for(let j=0;j<keys.length;j++){const b=keys[j],i=j*3;packed[b.write++]=index?index[i]:i;packed[b.write++]=index?index[i+1]:i+1;packed[b.write++]=index?index[i+2]:i+2}
 for(const b of cells)delete b.write;
 return{cells,packed,triangles:vertices/3};
}
export function createStaticTriangleStream(mesh,{tier='low',size=STATIC_RENDER_CELL_METRES,minTriangles=2500}={}){
 const g=mesh?.geometry;if(!g||(g.index?.count??g.attributes.position.count)/3<minTriangles||Array.isArray(mesh.material)||mesh.material?.wireframe||g.groups.length>1)return null;
 const part=partitionStaticTriangles(g,size);if(!part||part.cells.length<3)return null;
 const originalIndex=g.index,originalArray=originalIndex?.array,compactArray=new part.packed.constructor(part.packed.length),compact=originalIndex||new T.BufferAttribute(compactArray,1);compact.setUsage(T.DynamicDrawUsage);
 const projection=new T.Matrix4(),frustum=new T.Frustum();
 // Keep exact world bounds for static batches. Camera movement changes the
 // frustum only. A parent transform or origin shift invalidates every box.
 const worldBoxes=part.cells.map(()=>new T.Box3()),world=new T.Matrix4(),eye=new T.Matrix4();
 let worldValid=false,eyeValid=false;
 // Regional road cut/fill may re-seat the original terrain's Y coordinates
 // after this stream is constructed. The packed triangle membership remains
 // valid, but every local AABB must be rebuilt from the live vertices.
 let positionRef=g.attributes.position,positionVersion=positionRef.version;
 function refreshChangedPositions(){
  const p=g.attributes.position;
  if(p===positionRef&&p.version===positionVersion)return;
  positionRef=p;positionVersion=p.version;worldValid=false;eyeValid=false;
  for(const cell of part.cells){
   const min=cell.box.min,max=cell.box.max;cell.box.makeEmpty();
   for(let i=cell.start;i<cell.start+cell.count;i++){const j=part.packed[i],x=p.getX(j),y=p.getY(j),z=p.getZ(j);
    min.x=Math.min(min.x,x);min.y=Math.min(min.y,y);min.z=Math.min(min.z,z);
    max.x=Math.max(max.x,x);max.y=Math.max(max.y,y);max.z=Math.max(max.z,z);
   }
  }
 }
 let chosen=[],last=[],count=0,active=false,priorRange=null,disposed=false,needsCompactUpload=false,gpuIndexIsCompact=false;
 const stats={full:part.triangles,submitted:part.triangles,cells:part.cells.length,selected:part.cells.length,updates:0,compactBytes:compactArray.byteLength};
 const previousBefore=mesh.onBeforeRender,previousAfter=mesh.onAfterRender,previousBeforeShadow=mesh.onBeforeShadow,previousAfterShadow=mesh.onAfterShadow;
 function restore(){if(!active)return;if(originalIndex)originalIndex.array=originalArray;g.setIndex(originalIndex);g.setDrawRange(priorRange.start,priorRange.count);active=false;priorRange=null}
 function select(camera){
  if(disposed||tier==='high'||!camera?.isCamera){eyeValid=false;stats.submitted=part.triangles;stats.selected=part.cells.length;return null}
  refreshChangedPositions();
  camera.updateWorldMatrix(true,false);
  projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  if(!worldValid||!world.equals(mesh.matrixWorld)){
   world.copy(mesh.matrixWorld);
   for(let i=0;i<worldBoxes.length;i++)worldBoxes[i].copy(part.cells[i].box).applyMatrix4(world).expandByScalar(.08);
   worldValid=true;eyeValid=false;
  }
  // No thresholds: even tiny turns, zooms and alternate cameras must be exact.
  if(eyeValid&&eye.equals(projection))return count===part.packed.length?null:count;
  eye.copy(projection);eyeValid=true;
  frustum.setFromProjectionMatrix(projection);
  chosen.length=0;
  let changed=false;
  for(let i=0;i<worldBoxes.length;i++){
   if(!frustum.intersectsBox(worldBoxes[i]))continue;
   if(last[chosen.length]!==i)changed=true;
   chosen.push(i);
  }
  if(changed||chosen.length!==last.length){
   count=0;for(const i of chosen){const b=part.cells[i],src=part.packed.subarray(b.start,b.start+b.count);compactArray.set(src,count);count+=b.count}
   needsCompactUpload=true;const old=last;last=chosen;chosen=old;stats.updates++;
  }
  stats.submitted=count/3;stats.selected=last.length;
  // Do not add an index when all triangles survive. The exact source draw
  // remains available at the original cheap single draw for aerial framing.
  return count===part.packed.length?null:count;
 }
 function prepare(camera,geometry){
  if(geometry!==g)return;const n=select(camera);
  if(n===null){if(originalIndex&&gpuIndexIsCompact){originalIndex.clearUpdateRanges();originalIndex.needsUpdate=true;gpuIndexIsCompact=false;needsCompactUpload=true}return;}
  priorRange={start:g.drawRange.start,count:g.drawRange.count};active=true;
  if(originalIndex)originalIndex.array=compactArray;
  g.setIndex(compact);g.setDrawRange(0,n);
  if(count>0&&(needsCompactUpload||originalIndex&&!gpuIndexIsCompact)){compact.clearUpdateRanges();compact.addUpdateRange(0,count);compact.needsUpdate=true;needsCompactUpload=false;}
  gpuIndexIsCompact=true;
 };
 // Three calls onBeforeShadow after its geometry lookup but before
 // renderBufferDirect; indexed attributes are uploaded at binding setup.
 // Select the independent sun/spot camera, never replay the previous main
 // camera's compressed index in a shadow pass. This also protects Medium.
 mesh.onBeforeRender=function(renderer,scene,camera,geometry,material,group){
  restore();previousBefore?.apply(this,arguments);prepare(camera,geometry);
 };
 mesh.onAfterRender=function(...args){restore();previousAfter?.apply(this,args)};
 mesh.onBeforeShadow=function(renderer,object,camera,shadowCamera,geometry,material,group){
  restore();previousBeforeShadow?.apply(this,arguments);prepare(shadowCamera,geometry);
 };
 mesh.onAfterShadow=function(...args){restore();previousAfterShadow?.apply(this,args)};
 // Indexed sources reuse one GPU attribute, swapping equal-sized CPU arrays
 // only during rendering; nonindexed ones acquire one compact GPU attribute.
 // Register before Three's allocation so disposal also frees that index.
 g.addEventListener('dispose',()=>{if(disposed)return;restore();disposed=true;g.setIndex(compact);mesh.onBeforeRender=previousBefore;mesh.onAfterRender=previousAfter;mesh.onBeforeShadow=previousBeforeShadow;mesh.onAfterShadow=previousAfterShadow});
 const handle={stats,select,restore,setTier(next){if(tier===next)return;restore();if(originalIndex&&gpuIndexIsCompact&&next==='high'){originalIndex.clearUpdateRanges();originalIndex.needsUpdate=true;gpuIndexIsCompact=false;needsCompactUpload=true}tier=next;eyeValid=false;last.length=0;count=0;stats.submitted=part.triangles;stats.selected=part.cells.length}};
 mesh.userData.staticTriangleStream=handle;return handle;
}
