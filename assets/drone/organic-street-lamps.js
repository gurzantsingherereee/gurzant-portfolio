import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import lampUrl from './avenue/street-lamp.glb?url';
import {LAMP_BOUNDS} from './organic-placement.js';
// Existing licensed Poly Haven CC0 street lamp. Every visual instance and physical pole uses
// the same independently surveyed placement. Fallback uses the same footprint if decoding fails.
export function createSurveyedStreetLamps(scene,plan,{lite=false,load=null}={}){
 const root=new T.Group();root.name='Surveyed street lamps';scene.add(root);root.userData.placements=plan.placements;
 const fallback=new T.Group();fallback.name='Surveyed street lamp geometry fallback';root.add(fallback);
 const owned=[],batches=[],v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(1,1,1),axis=new T.Vector3(0,1,0),matrix=new T.Matrix4();
 let closed=false,source=null,tier=lite?'low':'high';
 function batch(geo,mat,relative,target,list,name){const o=new T.InstancedMesh(geo,mat,list.length);o.name=name;for(let i=0;i<list.length;i++){const p=list[i];o.setMatrixAt(i,matrix.compose(v.set(p.x,p.y,p.z),q.setFromAxisAngle(axis,p.yaw),s).multiply(relative))}o.castShadow=tier!=='low';o.receiveShadow=true;o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();target.add(o);batches.push(o);return o}
 const post=new T.CylinderGeometry(.061,.148,3.65,9),head=new T.BoxGeometry(LAMP_BOUNDS.w,.16,LAMP_BOUNDS.d),metal=new T.MeshStandardMaterial({color:'#40545a',metalness:.65,roughness:.42}),glow=new T.MeshStandardMaterial({color:'#ffe5b4',emissive:'#ffcc82',emissiveIntensity:.5});
 owned.push(post,head,metal,glow);
 const groups=new Map();for(const p of plan.placements){const k=Math.floor(p.x/72)+':'+Math.floor(p.z/72);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(p)}
 for(const [k,list] of groups){batch(post,metal,new T.Matrix4().makeTranslation(0,1.825,0),fallback,list,'surveyed-lamp-fallback-post-'+k);batch(head,glow,new T.Matrix4().makeTranslation(0,3.79,0),fallback,list,'surveyed-lamp-fallback-head-'+k)}
 const ready=(load?Promise.resolve().then(load):fetch(lampUrl).then(r=>{if(!r.ok)throw Error('street lamp unavailable');return r.arrayBuffer()}).then(b=>new GLTFLoader().parseAsync(b,''))).then(asset=>{
  source=asset.scene||asset;if(closed){disposeSource(source);return false}source.updateMatrixWorld(true);const inv=source.matrixWorld.clone().invert();
  source.traverse(m=>{if(!m.isMesh)return;const rel=inv.clone().multiply(m.matrixWorld);for(const [k,list] of groups)batch(m.geometry,m.material,rel,root,list,'surveyed-lamp-actual-'+k)});
  fallback.visible=false;root.userData.actual=true;return root;
 }).catch(e=>{if(!closed)console.warn('Street lamp geometry fallback:',e.message);return root});
 function disposeSource(src){const gs=new Set(),ms=new Set(),ts=new Set();src?.traverse(o=>{if(o.isMesh){gs.add(o.geometry);for(const m of [].concat(o.material)){ms.add(m);for(const x of Object.values(m))if(x?.isTexture)ts.add(x)}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>t.dispose())}
 return {root,ready,placements:plan.placements,setTier(t){tier=t;for(const o of batches)o.castShadow=t!=='low'},dispose(){if(closed)return;closed=true;root.removeFromParent();batches.forEach(o=>o.dispose());owned.forEach(o=>o.dispose());if(source)disposeSource(source)}};
}
