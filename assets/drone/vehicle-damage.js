// Non-graphic fictional panel deformation and scuffing. Geometry is cloned
// only for a struck vehicle; no shared fleet asset is mutated.
import * as T from 'three';
const state=new WeakMap();
function sourceState(root){let s=state.get(root);if(!s){s={meshes:new Map(),signature:'',overlay:null};state.set(root,s)}return s}
export function clearVehicleDamage(root){const s=state.get(root);if(!s)return;for(const [o,base] of s.meshes){if(o.geometry!==base){o.geometry.dispose();o.geometry=base}}s.meshes.clear();s.overlay?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});s.overlay?.removeFromParent();state.delete(root)}
export function renderVehicleDamage(root,damage){
 const levels=['front','rear','left','right'].map(k=>Math.round(100*(damage?.[k]||0))/100),signature=levels.join(',');let s=sourceState(root);if(signature===s.signature)return;
 if(!levels.some(x=>x>.025)){if(s.meshes.size||s.overlay)clearVehicleDamage(root);return}
 // Recompute the deformation from the untouched source on every new impact.
 for(const [o,base] of s.meshes){if(o.geometry!==base){o.geometry.dispose();o.geometry=base}}
 s.meshes.clear();s.overlay?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});s.overlay?.removeFromParent();s.overlay=null;
 root.updateWorldMatrix(true,true);const inv=root.matrixWorld.clone().invert(),bounds=new T.Box3(),scratch=new T.Vector3(),meshes=[];
 root.traverse(o=>{if(!o.isMesh||!o.visible)return;let p=o;while(p&&p!==root){if(!p.visible||/wheel|tire|tyre|rim/i.test(p.name))return;p=p.parent}if(!o.geometry?.attributes?.position)return;const mat=inv.clone().multiply(o.matrixWorld),g=o.geometry;for(let i=0;i<g.attributes.position.count;i++)bounds.expandByPoint(scratch.fromBufferAttribute(g.attributes.position,i).applyMatrix4(mat));meshes.push({o,mat})});
 if(bounds.isEmpty())return;
 const max=bounds.max,min=bounds.min,cx=(min.x+max.x)/2,cz=(min.z+max.z)/2,hw=Math.max(.2,(max.x-min.x)/2),hl=Math.max(.5,(max.z-min.z)/2),low=min.y+(max.y-min.y)*.07,top=min.y+(max.y-min.y)*.62;
 for(const {o,mat} of meshes){const base=o.geometry,p=base.attributes.position;let copy=null,back=mat.clone().invert();for(let i=0;i<p.count;i++){const v=scratch.fromBufferAttribute(p,i).applyMatrix4(mat);if(v.y<low||v.y>top)continue;const x=(v.x-cx)/hw,z=(v.z-cz)/hl;let dx=0,dz=0;
  const shape=(amount,k,side)=>clamp((k-.72)/.28,0,1)*clamp(1-Math.abs(side)*.40,.25,1)*amount;
  dz+=.26*shape(levels[0],-z,x);dz-=.26*shape(levels[1],z,x);
  dx+=.18*shape(levels[2],-x,z);dx-=.18*shape(levels[3],x,z);
  if(Math.abs(dx)+Math.abs(dz)<.002)continue;if(!copy)copy=base.clone();v.x+=dx;v.z+=dz;v.y-=Math.min(.07,Math.abs(dx+dz)*.24);v.applyMatrix4(back);copy.attributes.position.setXYZ(i,v.x,v.y,v.z);
 }
 if(copy){copy.attributes.position.needsUpdate=true;copy.computeVertexNormals();copy.computeBoundingBox();copy.computeBoundingSphere();s.meshes.set(o,base);o.geometry=copy}}
 // Carbon-colored chipped bumper insert + irregular light scratches, localized to the damaged face.
 const overlay=new T.Group();overlay.name='original-impact-scuffs';const y=low+(top-low)*.55;
 for(let i=0;i<4;i++){const a=levels[i];if(a<.06)continue;const face=i<2,sign=i===0||i===2?-1:1,wide=face?hw:hl,outer=face?(i===0?min.z:max.z):(i===2?min.x:max.x),depth=.014;
  const g=new T.BufferGeometry(),v=[];const pts=[[-.48,-.1],[.10,-.17],[.42,-.03],[.26,.12],[-.35,.14]],scale=Math.max(.18,Math.min(1,wide*.85))*Math.sqrt(a);
  for(const [u,h] of pts)v.push(face?cx+u*scale:outer-sign*.15*a-sign*depth,y+h*Math.sqrt(a),face?outer-sign*.23*a+sign*depth:cz+u*scale);
  g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex([0,1,2,0,2,3,0,3,4]);g.computeVertexNormals();const m=new T.MeshStandardMaterial({color:'#242a2c',roughness:.95,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2});overlay.add(new T.Mesh(g,m));
 }
 root.add(overlay);s.overlay=overlay;s.signature=signature;
}
function clamp(x,a,b){return Math.max(a,Math.min(b,x))}
