// Site-specific original hydraulic structure. Existing physical road remains
// the top deck. All concrete and steel is real surveyed geometry with solid
// envelopes, no invisible gate and no added road segment.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {DAM_CREST,damPoint,damLocal} from './planning/mountain-dam-geography.js';
import {MOUNTAIN_ROADS} from './planning/mountain-geography.js';
import {organicSample,organicRoadRibbon} from './planning/organic-roads.js';
import {createDamConcreteMaps,damMeterSurface} from './mountain-dam-material.js';
export const DAM_CREST_ARC=46.6940566;
export const DAM_CREST_ROAD=MOUNTAIN_ROADS.find(r=>r.id==='mountain-south-lakeshore');
export function createMountainDamStructure(scene,profile,{lite=false}={}){
 const root=new T.Group();root.name='Mountain reservoir dam · structural crest and gated spillway';scene.add(root);const materials=new Set(),geometries=new Set(),solids=[];
 const maps=createDamConcreteMaps(),concrete=new T.MeshStandardMaterial({color:'#e1e5e3',map:maps.map,vertexColors:true,roughness:.94}),dark=new T.MeshStandardMaterial({color:'#667472',vertexColors:true,roughness:.72,metalness:.2}),steel=new T.MeshStandardMaterial({color:'#899ba2',vertexColors:true,roughness:.39,metalness:.66}),stone=new T.MeshStandardMaterial({color:'#c8cdcb',map:maps.map,vertexColors:true,roughness:.97});[concrete,dark,steel,stone].forEach(m=>materials.add(m));let tier=null;
 function setTier(value){if(value===tier)return;const previous=tier;tier=value;const detail=value!=='low';for(const m of [concrete,stone]){m.normalMap=detail?maps.normal:null;m.roughnessMap=detail?maps.arm:null;m.aoMap=detail?maps.arm:null;m.normalScale.set(.52,.52);m.aoMapIntensity=.65;m.needsUpdate=true}if(previous&&previous!=='low'&&!detail){maps.normal.dispose();maps.arm.dispose()}if(detail){maps.normal.needsUpdate=true;maps.arm.needsUpdate=true}for(const m of root.children){m.castShadow=value==='high';m.receiveShadow=value!=='low'}}

 function box(name,x,y,z,w,h,l,yaw,material,solid=true){const g=new T.BoxGeometry(w,h,l);geometries.add(g);const m=new T.Mesh(g,material);m.name=name;m.position.set(x,y,z);m.rotation.y=yaw;m.receiveShadow=!lite;m.castShadow=!lite;root.add(m);if(solid){const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw)),dx=(w*c+l*s)*.5,dz=(w*s+l*c)*.5;solids.push({id:'dam-'+solids.length,kind:'dam structure',minX:x-dx,maxX:x+dx,minY:y-h/2,maxY:y+h/2,minZ:z-dz,maxZ:z+dz,groundWidth:w,groundLength:l,groundYaw:yaw})}return m}
 const yaw=Math.atan2(-DAM_CREST.nx,-DAM_CREST.nz);
 const localBox=(name,s,n,y,w,h,l,mat,solid=true)=>{const [x,z]=damPoint(s,n);return box(name,x,y,z,w,h,l,yaw,mat,solid)};
 // Cross-beam has unobstructed 4.9m central opening. Exact road top remains
 // an independent visible asphalt mesh with the original source lane geometry.
 for(let d=DAM_CREST_ARC-13;d<DAM_CREST_ARC+13;d+=.75){const p=organicSample(DAM_CREST_ROAD,d+.375),bearing=Math.atan2(-p.dx,-p.dz),top=p.y-.065;box('Concrete road-bearing crest slab',p.x,top-.31,p.z,6.7,.62,.78,bearing,concrete);
  const [,n]=damLocal(p.x,p.z);if(Math.abs(n)>3.05){const bottom=Math.min(top-.6,profile.heightAt(p.x,p.z)-.4);if(top-.62-bottom>.06)box('Grounded structural dam core',p.x,(bottom+top-.62)/2,p.z,6.6,top-.62-bottom,.78,bearing,concrete)}
  // Full protective edge rails outside the six-metre driving surface.
  for(const side of [-1,1]){const x=p.x+p.dz*side*3.27,z=p.z-p.dx*side*3.27;box('Crest parapet protective rail',x,p.y+.46,z,.22,.92,.79,bearing,stone);}
 }
 // Abutments at the actual channel sides with an open low-level culvert.
 for(const side of [-1,1]){
  localBox('Anchored culvert abutment',0,side*3.0,5.80,.96,3.05,7.5,concrete);
  localBox('Recessed gate guide column',-3.45,side*2.48,5.82,.36,3.0,.44,dark);
  localBox('Concrete downstream wing wall',5.8,side*3.25,5.51,.48,2.3,4.6,stone);
 }
 // Authentic protective debris grate: steel bars, open gaps let water pass
 // but not a human/craft. No invisible blanket collision across the mouth.
 for(let n=-2.25;n<=2.26;n+=.45)localBox('Open steel spillway debris grate',-3.45,n,5.80,.10,3.0,.12,steel);
 localBox('Grate maintenance crosspiece',-3.45,0,7.12,5.05,.18,.23,steel);
 localBox('Grate lower foundation sill',-3.45,0,4.29,5.05,.22,.32,concrete);
 // Continuous galvanized cap follows the existing parapet top. Flush
 // guide gauge marks and maintenance plates stay on the existing structure.
 for(const side of [-1,1]){
  const g=organicRoadRibbon(DAM_CREST_ROAD,DAM_CREST_ARC-12.8,DAM_CREST_ARC+12.8,{width:.17,offset:()=>side*3.27,raise:.923,depth:0});if(g){geometries.add(g);const cap=new T.Mesh(g,steel);cap.name='Parapet galvanized cap trim';root.add(cap)}
  localBox('Gate guide stainless face plate',-3.675,side*2.48,5.92,.26,2.55,.012,steel,false);
  for(let i=0;i<10;i++)localBox('Gate guide painted staff level mark',-3.682,side*2.48,4.80+i*.24,.25,.065,.008,dark,false);
 }
 for(const side of [-1,1])localBox('Maintenance guide fastening plate',-3.68,side*2.48,6.95,.30,.23,.018,dark,false);
 const groups=new Map();for(const m of [...root.children]){m.updateMatrix();const g=m.geometry.clone().applyMatrix4(m.matrix);damMeterSurface(g,m.name,m.material===steel||m.material===dark);const list=groups.get(m.material)||[];list.push(g);groups.set(m.material,list);m.removeFromParent();m.geometry.dispose();geometries.delete(m.geometry)}for(const [mat,list] of groups){const g=mergeGeometries(list);list.forEach(g=>g.dispose());geometries.add(g);const m=new T.Mesh(g,mat);m.name='Dam structural batch · '+mat.color.getHexString();m.castShadow=!lite;m.receiveShadow=!lite;root.add(m)}
 setTier(lite?'low':'high');
 return{root,solids,setTier,materials:maps,stats:{materialBytes:maps.bytes,solids:solids.length,openingWidth:4.9,minimumSoffit:7.18,bars:11},dispose(){root.removeFromParent();for(const g of geometries)g.dispose();for(const m of materials)m.dispose();maps.dispose();}};
}
