// CPU-only geometric visibility proof: inspect actual decoded triangles in
// panel-local coordinates, rather than a small set of centre/interior rays.
import * as T from 'three';
export function panelTriangles(face,roots,{maxZ=19,minZ=-3.8,marginX=8,marginY=8,filter=()=>true}={}){
 const center=face.getWorldPosition(new T.Vector3()),rotation=face.getWorldQuaternion(new T.Quaternion()),inverse=new T.Matrix4().compose(center,rotation,new T.Vector3(1,1,1)).invert();
 const {width,height}=face.geometry.parameters,min=[-width/2-marginX,-height/2-marginY,minZ],max=[width/2+marginX,height/2+marginY,maxZ];
 const rows=[],tmp=new T.Vector3(),local=new T.Matrix4(),world=new T.Matrix4(),bb=new T.Box3();
 function read(o,m,instance){
  if(!filter(o,instance))return;const g=o.geometry,p=g?.attributes?.position;if(!p)return;
  local.multiplyMatrices(inverse,m);if(!g.boundingBox)g.computeBoundingBox();bb.copy(g.boundingBox).applyMatrix4(local);
  if([0,1,2].some(i=>bb.min.getComponent(i)>max[i]||bb.max.getComponent(i)<min[i]))return;
  const a=g.index?.array,N=a?.length??p.count,pos=Array(p.count);
  const pt=i=>pos[i]||(pos[i]=tmp.fromBufferAttribute(p,i).applyMatrix4(local).toArray());
  for(let i=0;i<N;i+=3){const tri=[pt(a?a[i]:i),pt(a?a[i+1]:i+1),pt(a?a[i+2]:i+2)];
   if([0,1,2].some(k=>Math.min(...tri.map(v=>v[k]))>max[k]||Math.max(...tri.map(v=>v[k]))<min[k]))continue;
   rows.push({tri,source:o.name||o.material?.name||o.type});
  }
 }
 for(const root of roots)if(root)root.traverseVisible(o=>{if(!o.isMesh||!o.visible||o===face)return;if(o.isInstancedMesh){for(let i=0;i<o.count;i++){o.getMatrixAt(i,world);world.premultiply(o.matrixWorld);read(o,world,i)}}else read(o,o.matrixWorld,null)});
 return{rows,center,rotation,width,height,local:world=>world.clone().applyMatrix4(inverse)};
}
function clip(vertices,axis,value,sign){
 const result=[];for(let i=0;i<vertices.length;i++){
  const a=vertices[i],b=vertices[(i+1)%vertices.length],da=(a[axis]-value)*sign,db=(b[axis]-value)*sign;if(da>=0)result.push(a);
  if((da>=0)!==(db>=0)){const t=da/(da-db);result.push(a.map((x,i)=>x+t*(b[i]-x)))}
 }return result;
}
// Exact intersection of every host triangle with the entire front plane's
// rectangular prism. A thin horizontal rail between all sampling rows cannot
// pass this test. Report the actual frontmost distance where it meets art.
export function frontmostHost(panel,margin=0){
 let front=-Infinity,source=null;for(const row of panel.rows){
  let v=row.tri;for(const [a,b,s] of [[0,-panel.width/2-margin,1],[0,panel.width/2+margin,-1],[1,-panel.height/2-margin,1],[1,panel.height/2+margin,-1]]){v=clip(v,a,b,s);if(!v.length)break}
  if(v.length){const z=Math.max(...v.map(p=>p[2]));if(z>front){front=z;source=row.source}}
 }return{front,source};
}
export function geometryRays(rows){
 const mesh=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(rows.flatMap(r=>r.tri.flat()),3)),new T.MeshBasicMaterial({side:T.DoubleSide}));mesh.updateMatrixWorld(true);
 const ray=new T.Raycaster(),dir=new T.Vector3();
 return{trace(from,to,farPadding=.025){
  dir.subVectors(to,from);const l=dir.length();ray.set(from,dir.normalize());ray.near=.008;ray.far=l-farPadding;return ray.intersectObject(mesh)[0]||null;
 },dispose(){mesh.geometry.dispose();mesh.material.dispose()}};
}
export function gridVisibility(panel,eyes,{samples=17}={}){
 const ray=geometryRays(panel.rows),target=new T.Vector3(),report=[];try{
  for(const eye of eyes){let blocked=0,total=0;for(let j=0;j<samples;j++)for(let k=0;k<samples;k++){
   target.set((j/(samples-1)-.5)*panel.width*.995,(k/(samples-1)-.5)*panel.height*.995,0);total++;
   if(ray.trace(eye,target))blocked++;
  }report.push({eye:eye.toArray().map(x=>+x.toFixed(2)),blocked,total})}
 }finally{ray.dispose()}return report;
}
