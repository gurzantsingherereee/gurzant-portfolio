// Original estate landscaping / architectural veneer and pinnate Low proxy.
// Pure actual source geometry proof; assembled 416-solid and route proof
// remains in coastal-villa-finish-proof and coastal-villa-driveway-proof.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createVillaProxyPalm,decorateVillaEstateUpgrade,VILLA_PLANTING_BOUNDS} from '../assets/drone/coastal-villa-finish.js';
const bounds=VILLA_PLANTING_BOUNDS;
let palmTriangles=0;
for(let i=0;i<8;i++){
 const palm=createVillaProxyPalm(193+i*719);
 for(const [type,g] of Object.entries(palm)){
  g.computeBoundingBox();const b=g.boundingBox,p=g.attributes.position,n=g.attributes.normal;
  assert(p.count===n.count&&g.attributes.uv.count===p.count);
  for(const a of [p,n])assert(Array.from(a.array).every(Number.isFinite));
  assert(b.min.y>=-.002&&b.max.y<=3.8);
  if(type==='trunk'){assert(b.min.x>=-.17&&b.max.x<=.17&&b.min.z>=-.17&&b.max.z<=.17);assert(b.max.y>=3.199&&b.max.y<=3.201);
    // Trunk radial normals point away from the centre (not inward).
    let out=0;for(let j=0;j<p.count;j++){const x=p.getX(j),z=p.getZ(j);out+=x*n.getX(j)+z*n.getZ(j)}assert(out>0);
  }else{assert(b.min.y>2.40);assert(Math.hypot(Math.max(-b.min.x,b.max.x),Math.max(-b.min.z,b.max.z))<2.8);assert(g.attributes.color.count===p.count);}
  palmTriangles+=g.index.count/3;
  g.dispose()
 }
}
assert(palmTriangles>2000&&palmTriangles<9000);
const mats={},mat=(color,..._)=>new T.MeshStandardMaterial({color});
for(const k of ['ivory','timber','charcoal','gold','warmStone'])mats[k]=mat('#fff');
const levels=[{n:'ground',lo:.12,hi:3.17,a:-16,b:-.65,z:8.8},{n:'middle',lo:3.47,hi:6.52,a:-16,b:-.93,z:8.7},{n:'penthouse',lo:6.82,hi:9.76,a:-16,b:-3.5,z:8.08}];
let visualParts=0,plantClumps=0,triangles=0;const pieces=[],created=[];
const result=decorateVillaEstateUpgrade({
 box:(...a)=>{assert.equal(a.length,7);const [x,y,z,w,h,d]=a;assert([x,y,z,w,h,d].every(Number.isFinite)&&w>0&&h>0&&d>0);assert(x-w/2>=-22.51&&x+w/2<=22.62);assert(Math.abs(z)+d/2<11.96);if(y-h/2<2.05&&y+h/2>0&&x>-22.25)assert(Math.abs(z)-d/2>2.40,'central entrance / route is clear');pieces.push(a);visualParts++;triangles+=12},
 add:(g,m,x,y,z,rx,ry,rz)=>{assert(g.attributes.color);assert(m?.isMaterial);const o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();g.applyMatrix4(o.matrix);g.computeBoundingBox();const b=g.boundingBox;
  assert(b.min.x>=bounds.minX-.001&&b.max.x<=bounds.maxX+.001);assert(Math.min(Math.abs(b.min.z),Math.abs(b.max.z))>=bounds.minZ-.001&&Math.max(Math.abs(b.min.z),Math.abs(b.max.z))<=bounds.maxZ+.001);
  assert(b.min.y>=.539&&b.max.y<1.03);triangles+=g.index.count/3;g.dispose();visualParts++;plantClumps++;
 },
 mat:(...a)=>{const m=mat(...a);created.push(m);return m},levels,...mats,roofTop:10.14,upper:3.47,third:6.82,floor:.12,pool:{x:-19.22,z:-6.81,w:5.62,d:7.42}
});
assert.equal(result.structuralChanges,0);assert.equal(plantClumps,40);assert.equal(result.plantClumps,40);assert.equal(result.decorativePieces,visualParts);assert(triangles<6500);
for(const m of [...Object.values(mats),...created])m.dispose();
console.log(JSON.stringify({palmProxies:8,palmTriangles,visualParts,plantClumps,upgradeTriangles:triangles,allPlantGeometryWithinExistingBeds:true,centralRouteClear:true,structuralChanges:0}));
