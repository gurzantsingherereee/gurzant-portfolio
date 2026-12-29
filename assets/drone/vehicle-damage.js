// Non-graphic fictional panel deformation and scuffing. Geometry is cloned
// only for a struck vehicle; no shared fleet asset is mutated.
import * as T from 'three';
const state=new WeakMap();
function sourceState(root){let s=state.get(root);if(!s){s={meshes:new Map(),signature:'',overlay:null};state.set(root,s)}return s}
export function clearVehicleDamage(root){const s=state.get(root);if(!s)return;for(const [o,base] of s.meshes){if(o.geometry!==base){o.geometry.dispose();o.geometry=base}}s.meshes.clear();s.overlay?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});s.overlay?.removeFromParent();state.delete(root)}
export function renderVehicleDamage(root,damage){
 // This is called from the frame loop. An undamaged or unchanged car should
 // not allocate a list, a state object or a signature string per frame.
 const a=Math.round((damage?.front||0)*100),b=Math.round((damage?.rear||0)*100),c=Math.round((damage?.left||0)*100),d=Math.round((damage?.right||0)*100);
 if(Math.max(a,b,c,d)<3){if(state.has(root))clearVehicleDamage(root);return;}
 const signature=(((a*101+b)*101+c)*101+d),s=sourceState(root);if(signature===s.signature)return;
 const levels=[a*.01,b*.01,c*.01,d*.01];
 // Recompute the deformation from the untouched source on every new impact.
 for(const [o,base] of s.meshes){if(o.geometry!==base){o.geometry.dispose();o.geometry=base}}
 s.meshes.clear();s.overlay?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});s.overlay?.removeFromParent();s.overlay=null;
 root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),bounds=new T.Box3(),scratch=new T.Vector3(),meshes=[];
 root.traverse(o=>{if(!o.isMesh||!o.visible)return;let p=o;while(p&&p!==root){if(!p.visible||/wheel|tire|tyre|rim|driver-cabin-protected/i.test(p.name))return;p=p.parent}if(!o.geometry?.attributes?.position)return;const mat=inv.clone().multiply(o.matrixWorld),g=o.geometry,n=g.userData.bodyVertexCount??g.attributes.position.count;
  // Protected wheel vertices on the one-batch proxy are never dented. Use
  // cached geometry extents conservatively; only scan vertices to deform.
  if(!g.boundingBox)g.computeBoundingBox();bounds.union(g.boundingBox.clone().applyMatrix4(mat));meshes.push({o,mat,n})});
 if(bounds.isEmpty())return;
 const max=bounds.max,min=bounds.min,cx=(min.x+max.x)/2,cz=(min.z+max.z)/2,hw=Math.max(.2,(max.x-min.x)/2),hl=Math.max(.5,(max.z-min.z)/2),low=min.y+(max.y-min.y)*.07,top=min.y+(max.y-min.y)*.62;
 for(const {o,mat,n} of meshes){const base=o.geometry,p=base.attributes.position;let copy=null,back=mat.clone().invert();for(let i=0;i<n;i++){const v=scratch.fromBufferAttribute(p,i).applyMatrix4(mat);if(v.y<low||v.y>top)continue;const x=(v.x-cx)/hw,z=(v.z-cz)/hl;let dx=0,dz=0;
  const shape=(amount,k,side)=>clamp((k-.72)/.28,0,1)*clamp(1-Math.abs(side)*.40,.25,1)*amount;
  dz+=.26*shape(levels[0],-z,x);dz-=.26*shape(levels[1],z,x);
  dx+=.18*shape(levels[2],-x,z);dx-=.18*shape(levels[3],x,z);
  if(Math.abs(dx)+Math.abs(dz)<.002)continue;if(!copy)copy=base.clone();v.x+=dx;v.z+=dz;v.y-=Math.min(.07,Math.abs(dx+dz)*.24);v.applyMatrix4(back);copy.attributes.position.setXYZ(i,v.x,v.y,v.z);
 }
 if(copy){copy.attributes.position.needsUpdate=true;copy.computeVertexNormals();copy.computeBoundingBox();copy.computeBoundingSphere();s.meshes.set(o,base);o.geometry=copy}}
 // Carbon-colored chipped bumper insert + irregular light scratches, localized to the damaged face.
 const overlay=new T.Group();overlay.name='original-impact-scuffs';const y=low+(top-low)*.48;
 // Place each mark on the *deformed* surface, rather than floating it on
 // the model's bounding box. A dart from outside samples the first panel.
 const ray=new T.Raycaster(),normalMatrix=new T.Matrix3(),partMeshes=meshes.map(it=>it.o);
 for(let i=0;i<4;i++){const a=levels[i];if(a<.06)continue;const face=i<2,sign=i===0||i===2?-1:1,wide=face?hw:hl,outer=face?(i===0?min.z:max.z):(i===2?min.x:max.x),depth=.014;
  const outward=new T.Vector3(face?0:sign,0,face?sign:0);
  const origin=new T.Vector3(face?cx:outer,y,face?outer:cz).addScaledVector(outward,.48);
  ray.set(origin.clone().applyMatrix4(root.matrixWorld),outward.clone().negate().transformDirection(root.matrixWorld));
  const hit=ray.intersectObjects(partMeshes,false)[0];if(!hit?.face)continue;
  const anchor=hit.point.clone().applyMatrix4(inv);
  const n=hit.face.normal.clone().applyNormalMatrix(normalMatrix.getNormalMatrix(inv.clone().multiply(hit.object.matrixWorld)));
  if(n.dot(outward)<0)n.negate();if(n.dot(outward)<.28)continue;
  const u=new T.Vector3().crossVectors(new T.Vector3(0,1,0),n).normalize(),up=new T.Vector3().crossVectors(n,u).normalize();
  const scale=Math.max(.16,Math.min(.72,wide*.65))*Math.sqrt(a);
  // The scratches have depth cues on light and dark paint, are deliberately
  // subtle at low impact energy, and share a single geometry and draw.
  const colours=[],verts=[],idx=[];
  const patch=(pts,tint)=>{const base=verts.length/3,col=new T.Color(tint);
   for(const [dx,dy] of pts){const p=anchor.clone().addScaledVector(u,dx*scale).addScaledVector(up,dy*scale).addScaledVector(n,depth*.32);verts.push(p.x,p.y,p.z);colours.push(col.r,col.g,col.b)}
   for(let j=1;j<pts.length-1;j++)idx.push(base,base+j,base+j+1)};
  patch([[-.46,-.032],[-.31,-.087],[.18,-.046],[.38,.024],[.06,.049]],'#323538');
  patch([[-.53,.081],[-.18,.073],[.42,.132],[.14,.127]],'#bbc1bd');
  patch([[-.23,-.115],[.17,-.10],[.35,-.061],[.11,-.082]],'#888e8b');
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colours,3));g.setIndex(idx);g.computeVertexNormals();
  const m=new T.MeshStandardMaterial({vertexColors:true,roughness:.89,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});overlay.add(new T.Mesh(g,m));
 }
 root.add(overlay);s.overlay=overlay;s.signature=signature;
}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
