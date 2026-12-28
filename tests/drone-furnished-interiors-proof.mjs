// Actual Three furnishing meshes, installed public campaign texture slots,
// visibility rays and physical walker coverage. Not a hardware FPS claim.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
globalThis.document={createElement(tag){if(tag==='canvas')return {width:640,height:200,getContext:()=>({fillRect(){},fillText(){}})};throw Error('Unexpected decoder allocated at room entry: '+tag)}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');const {INTERIORS,buildInterior}=await server.ssrLoadModule('/assets/drone/interiors.js');
 const {CAMPAIGN_PIXELS}=await server.ssrLoadModule('/assets/drone/campaign-media.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:CAMPAIGN_PIXELS[p.id][0],height:CAMPAIGN_PIXELS[p.id][1]})]));
 const ids=new Map([...textures].map(([id,t])=>[t,id])),logo=new T.Texture({width:193,height:184}),rows=[];
 for(const {id} of INTERIORS.filter(r=>r.id!=='house')){
  const m=buildInterior(id,textures,logo);m.enterWalk();m.scene.updateMatrixWorld(true);
  const start=m.camera.position.clone(),mesh=[],faces=[];let triangles=0,lights=0,risk=0;
  m.scene.traverse(o=>{
   if(o.isLight)lights++;if(o.isMesh){mesh.push(o);triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;if(ids.has(o.material.map))faces.push(o);if(o.castShadow)risk++}
  });
  assert(mesh.length<110,id+' excess mesh draws '+mesh.length);assert(triangles<130000,id+' too many interior triangles '+triangles);assert(lights<=3,id+' too many light passes');assert(!risk);
  assert(m.walkable(start.x,start.z));m.walkView(0,1.1);assert(m.camera.position.z<start.z,id+' entrance blocked');
  // Exhaustive .25m physical walk connectivity. At least half the open
  // floor is reachable and no furnishing corridor is a disconnected island.
  const points=[],keys=new Set(),cell=.25,nx=59,nz=62,minX=-7.25,minZ=-9.25;
  const encode=(x,z)=>x*nz+z,at=(x,z)=>[minX+x*cell,minZ+z*cell];
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++)if(m.walkable(...at(i,j)))keys.add(encode(i,j));
  const rootX=Math.round((start.x-minX)/cell),rootZ=Math.round((start.z-minZ)/cell);
  const seen=new Set(),queue=[[rootX,rootZ]];seen.add(encode(rootX,rootZ));
  for(let j=0;j<queue.length;j++){const [i,k]=queue[j];points.push(at(i,k));for(const [di,dk] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const x=i+di,z=k+dk,c=encode(x,z);if(x<0||z<0||x>=nx||z>=nz||!keys.has(c)||seen.has(c))continue;seen.add(c);queue.push([x,z]);
  }}
  assert(seen.size/keys.size>.82,id+' disconnected walkable area');
  assert(points.some(([x,z])=>Math.abs(x)<2.4&&z< -5.1),id+' rear display not reachable');
  // Verify the actual mounted art is correctly proportioned and an eye-height
  // reachable spot can see its center WITHOUT another opaque mesh in front.
  for(const o of faces){
   const p=o.geometry.parameters,id=ids.get(o.material.map),target=new T.Vector3();o.getWorldPosition(target);
   assert(Math.abs(p.width/p.height-CAMPAIGN_PIXELS[id][0]/CAMPAIGN_PIXELS[id][1])<.0001,id+' stretched');
   const forward=new T.Vector3(0,0,1).transformDirection(o.matrixWorld);
   const spots=points.filter(([x,z])=>{const d=Math.hypot(x-target.x,z-target.z),dot=(x-target.x)*forward.x+(z-target.z)*forward.z;return d>2.0&&d<5.8&&dot/d>.88}).sort((a,b)=>Math.hypot(a[0]-target.x,a[1]-target.z)-Math.hypot(b[0]-target.x,b[1]-target.z)).slice(0,110);
   assert(spots.some(([x,z])=>{const eye=new T.Vector3(x,1.65,z),dir=target.clone().sub(eye),distance=dir.length(),ray=new T.Raycaster(eye,dir.normalize(),0,distance+.03);return ray.intersectObjects(mesh,false).some(hit=>hit.object===o&&hit.distance<=distance+.02)&&!ray.intersectObjects(mesh,false).some(hit=>hit.object!==o&&hit.distance<distance-.035&&!hit.object.material.transparent)}),id+' has no clear reachable artwork view');
  }
  assert.equal(m.motionCount,id==='studio'||id==='retail-demo'?1:id==='disco'||id==='gallery'?2:0);
  const expected=id==='gallery'||id==='retail-demo'?15:id==='studio'?9:id==='disco'?2:id==='cafe'?2:id==='office-bestor'||id==='office-shftx'?1:id==='office-loveinstore'?2:0;assert.equal(faces.length,expected);
  m.update(1);m.update(3.5);rows.push({room:id,drawMeshes:mesh.length,triangles,lights,reachableCells:seen.size,walkableCells:keys.size,originalArtworks:faces.length,motion:m.motionCount});m.dispose();
 }
 console.log(JSON.stringify(rows,null,2));console.log('PASS: all nine non-house rooms, physical access and unobstructed original portfolio views.');textures.forEach(t=>t.dispose());logo.dispose();
}finally{await server.close()}
