// Original non-solid bank detail, all actual rendered terrain anchors.
// Excludes roads, water, old solid volumes and other plant footprints.
import * as T from 'three';
import {DAM_CREST,damPoint} from './planning/mountain-dam-geography.js';
import {mountainRoadHit} from './planning/mountain-geography.js';
import {createGrassGeometry,grassMeshHeight} from './grass-detail.js';
const frac=x=>x-Math.floor(x),hash=(a,b=0)=>frac(Math.sin(a*127.1+b*311.7+17.33)*43758.5453);
export const DAM_SCENIC_BUDGETS=Object.freeze({low:{stones:24,tufts:35,radius:140,height:65},medium:{stones:52,tufts:85,radius:240,height:105},high:{stones:86,tufts:138,radius:320,height:155}});
const nearBox=(x,z,b,p)=>x>b.minX-p&&x<b.maxX+p&&z>b.minZ-p&&z<b.maxZ+p;
export function planDamScenery(profile,ground,grid,{solids=[],forest=[]}={}){
 const under=[],stones=[],tufts=[],accepted=[];
 const at=(x,z)=>grassMeshHeight(ground,grid,x,z),clear=(x,z,r,type)=>{
  const y=at(x,z),road=mountainRoadHit(x,z);if(!Number.isFinite(y)||profile.waterAt(x,z,r+.30)||(road?.edge??Infinity)<r+1.45)return false;
  if(solids.some(b=>nearBox(x,z,b,r+.25))||forest.some(b=>Math.hypot(x-b.x,z-b.z)<r+Math.min(1.6,b.radius??.54)+.3))return false;
  if(accepted.some(b=>Math.hypot(x-b.x,z-b.z)<r+b.radius+.03))return false;
  const corners=[[r,0],[-r,0],[0,r],[0,-r],...[[-.7,-.7],[-.7,.7],[.7,-.7],[.7,.7]].map(([a,b])=>[a*r,b*r])];if(corners.some(([a,b])=>!Number.isFinite(at(x+a,z+b))||Math.abs(at(x+a,z+b)-y)>Math.max(.15,r*(type==='stone'?.9:.7))||profile.waterAt(x+a,z+b)))return false;
  return true;
 };
 function add(s,n,i,kind){
  const [x,z]=damPoint(s,n),scale=kind==='under'?.37+hash(i,2)*.23:kind==='stone'?.075+hash(i,3)*.14:.58+hash(i,4)*.55,radius=kind==='under'?.96*scale:kind==='stone'?scale*1.18:.30*scale;
  if(!clear(x,z,radius,kind))return;
  const y=at(x,z),yaw=hash(i,8)*Math.PI*2,row={id:'dam-'+kind+'-'+i,x,y,z,yaw,scale,radius};accepted.push(row);
  if(kind==='under')under.push({...row,kind:i%3===0?'shrub':'fern'});else if(kind==='stone')stones.push(row);else tufts.push(row);
 }
 for(let i=0;i<240;i++){
  const s=-20+hash(i,11)*91,n=(i%2?1:-1)*(4.5+hash(i,12)*10.6);
  if(i%4===0&&Math.abs(s)>6&&under.length<38)add(s,n,i,'under');
  if(i%3===0&&stones.length<86)add(s+.31,n+.24,i,'stone');
  if(tufts.length<138)add(s+.71,n-.36,i,'tuft');
 }
 return {under,stones,tufts,accepted};
}
export function createDamScenicGround(scene,plan,{tier='high'}={}){
 const root=new T.Group();root.name='Measured dam bank stone and living grass';scene.add(root);
 const grassGeo=createGrassGeometry(),rockGeo=new T.IcosahedronGeometry(1,1),p=rockGeo.attributes.position;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),n=.88+hash(Math.round(x*300+y*40),Math.round(z*300))*.22;p.setXYZ(i,x*n,y*n,z*n)}rockGeo.computeVertexNormals();
 const grassMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide}),rockMat=new T.MeshStandardMaterial({color:'#9d9887',roughness:.96});
 const grass=new T.InstancedMesh(grassGeo,grassMat,Math.max(1,plan.tufts.length)),rocks=new T.InstancedMesh(rockGeo,rockMat,Math.max(1,plan.stones.length));grass.name='Original AIR anchored verge grass clusters';rocks.name='Original AIR rounded granite bank chips';root.add(grass,rocks);
 const dummy=new T.Object3D(),tint=new T.Color();function fill(mesh,rows,isRock){rows.forEach((r,i)=>{dummy.position.set(r.x,r.y+(isRock?r.scale*.10:0),r.z);dummy.rotation.set(isRock?.08:0,r.yaw,isRock?.18:0);dummy.scale.set(r.scale,r.scale*(isRock?.60:1),r.scale*(isRock?.83:1));dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(isRock){const n=.77+hash(i,3)*.22;tint.setRGB(n,n*.99,n*.97);mesh.setColorAt(i,tint)}});mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere()}
 fill(grass,plan.tufts,false);fill(rocks,plan.stones,true);let current=null,last=null;const stats={stones:0,tufts:0,draws:0,triangles:0};
 function setTier(value){if(!DAM_SCENIC_BUDGETS[value]||value===current)return;current=value;const b=DAM_SCENIC_BUDGETS[value];grass.count=Math.min(plan.tufts.length,b.tufts);rocks.count=Math.min(plan.stones.length,b.stones);grass.castShadow=false;rocks.castShadow=value==='high';grass.receiveShadow=value!=='low';rocks.receiveShadow=value!=='low';if(last)update(...last);}
 function update(pos,height=0){last=[pos,height];const b=DAM_SCENIC_BUDGETS[current];root.visible=Math.hypot(pos.x-DAM_CREST.x,pos.z-DAM_CREST.z)<b.radius&&height<b.height;grass.visible=grass.count>0;rocks.visible=rocks.count>0;const active=root.visible;Object.assign(stats,{stones:active?rocks.count:0,tufts:active?grass.count:0,draws:active?Number(rocks.visible)+Number(grass.visible):0,triangles:active?(grassGeo.index?.count??grassGeo.attributes.position.count)*grass.count/3+(rockGeo.index?.count??rockGeo.attributes.position.count)*rocks.count/3:0})}
 setTier(tier);update(DAM_CREST,0);
 return{root,stats,update,setTier,dispose(){root.removeFromParent();grass.dispose();rocks.dispose();grassGeo.dispose();rockGeo.dispose();grassMat.dispose();rockMat.dispose()}};
}
