// Existing licensed face/rig identities. This is selection, not random skin tint.
// Keep the player and medical/forestry professional assets out of generic crowds.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const NPC_CIVILIAN_MODELS=Object.freeze(['Male_Adult_15','Male_Adult_08','Male_Adult_02','Female_Adult_05','Female_Adult_08','Female_Adult_14','Business_Female_01']);
export const MEDICAL_MODELS=Object.freeze(['Medical_Male_03','Medical_Female_02']);
export const FORESTRY_MODELS=Object.freeze(['Wood_Male_01']);
export function appearanceHash(key){let h=2166136261;for(const c of String(key??'')){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return h>>>0;}
// Lightweight, stable rest-mesh identity for the original one-draw fallback.
export function fallbackFaceStyle(identity,occupied=new Set()){
 if(identity==null)return 0;
 const first=appearanceHash(identity)%64;
 for(let i=0;i<64;i++){const style=1+(first+i)%64;if(!occupied.has(style))return style;}
 return first+1;
}
const rotated=(xs,n)=>xs.map((_,i)=>xs[(i+n)%xs.length]);
export function npcModelCandidates(variant,role,identity,primary){
 if(variant==='player')return ['Delivery_Male_01'];
 if(variant==='doctor'||role==='doctor')return rotated(MEDICAL_MODELS,appearanceHash(identity)%MEDICAL_MODELS.length);
 // Additional licensed adults can serve as rangers only with the original
 // duty kit applied by the upgrader. Keep the forestry specialist first.
 if(variant==='ranger'||role==='forest-guard')return [...FORESTRY_MODELS,...rotated(NPC_CIVILIAN_MODELS,appearanceHash(identity)%NPC_CIVILIAN_MODELS.length)];
 const general=rotated(NPC_CIVILIAN_MODELS,appearanceHash(identity)%NPC_CIVILIAN_MODELS.length);
 // Named roles keep their preferred existing face when available; anonymous
 // pedestrians use their stable identity seed rather than one ambient face.
 return variant!=='ambient'&&general.includes(primary)?[primary,...general.filter(x=>x!==primary)]:general;
}
export function chooseNPCModel(candidates,{used=new Set(),nearby=new Set(),remembered=null}={}){
 if(remembered&&candidates.includes(remembered)&&!used.has(remembered)&&!nearby.has(remembered))return remembered;
 return candidates.find(id=>!used.has(id)&&!nearby.has(id))||null;
}
// Original fictional forestry uniform accessories fitted in rest-pose metres.
// The licensed Wood_Male_01 is a forestry worker, not an official ranger model.
// A separately authored green curved duty vest, leaf service badge, utility
// pouch and shoulder radio make the role legible; no copied agency insignia.
export function forestDutyKit(avatar){
 const joint=avatar.getObjectByName('Bip01_Spine2')||avatar.getObjectByName('Bip01 Spine2');
 if(!joint)return null;avatar.updateMatrixWorld(true);
 const chest=avatar.worldToLocal(joint.getWorldPosition(new T.Vector3())),scale=chest.y/1.32122796;
 const g=new T.Group();g.name='Original AIR fictional forest ranger duty vest and radio';avatar.add(g);
 const verts=[],idx=[],n=28,rows=[[1.17,.191,.148],[1.245,.198,.158],[1.34,.216,.151],[1.43,.199,.137],[1.48,.149,.113]];
 for(let j=0;j<rows.length;j++){const [y,rx,rz]=rows[j];for(let i=0;i<=n;i++){const a=.22+(Math.PI*2-.44)*i/n;verts.push(Math.sin(a)*rx*scale,y*scale,Math.cos(a)*rz*scale-.013*scale);if(i&&j){const k=j*(n+1)+i;idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1)}}}
 const cloth=new T.MeshStandardMaterial({color:'#3e5940',roughness:.94,side:T.DoubleSide});
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();
 const vest=new T.Mesh(geo,cloth);vest.name='Fitted olive woodland duty vest';g.add(vest);
 const mat=(color,roughness=.85)=>new T.MeshStandardMaterial({color,roughness});
 const bag=mat('#2d4131'),dark=mat('#252d2e'),badge=mat('#b9b17b'),leaf=mat('#dce1ad');
 const mesh=(geometry,material,x,y,z,name)=>{const m=new T.Mesh(geometry,material);m.position.set(x*scale,y*scale,z*scale);m.scale.setScalar(scale);m.name=name;g.add(m);return m};
 for(const sign of [-1,1]){mesh(new T.BoxGeometry(.088,.096,.028),bag,sign*.103,1.28,.121,'Field utility pocket');mesh(new T.BoxGeometry(.094,.024,.026),cloth,sign*.103,1.329,.13,'Utility pocket flap')}
 const shield=new T.Shape();shield.moveTo(-.028,.025);shield.lineTo(.028,.025);shield.lineTo(.023,-.012);shield.lineTo(0,-.030);shield.lineTo(-.023,-.012);shield.closePath();
 mesh(new T.ShapeGeometry(shield),badge,-.106,1.402,.116,'Fictional forest service shield');
 const icon=mesh(new T.SphereGeometry(.015,8,5),leaf,-.106,1.404,.118,'Leaf emblem');icon.scale.set(.58*scale,1.1*scale,.24*scale);icon.rotation.z=-.35;
 mesh(new T.BoxGeometry(.052,.075,.028),dark,.106,1.42,.115,'Shoulder field radio');
 mesh(new T.CylinderGeometry(.004,.004,.074,6),dark,.123,1.49,.115,'Radio aerial');
 // Keep the small uniform within five material batches rather than nine
 // accessory draw calls. These original meshes are isolated per clone.
 for(const material of [cloth,bag,dark,badge,leaf]){
  const parts=g.children.filter(o=>o.isMesh&&o.material===material);if(parts.length<2)continue;
  const shapes=parts.map(o=>{o.updateMatrix();const a=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();a.deleteAttribute('uv');a.applyMatrix4(o.matrix);return a;});
  const merged=mergeGeometries(shapes,false);shapes.forEach(a=>a.dispose());if(!merged)continue;
  for(const o of parts){o.removeFromParent();o.geometry.dispose();}const o=new T.Mesh(merged,material);o.name=parts.map(x=>x.name).join(' / ');g.add(o);
 }
 avatar.updateMatrixWorld(true);joint.attach(g);return g;
}
