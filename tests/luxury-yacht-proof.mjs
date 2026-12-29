import assert from 'node:assert/strict';
import * as T from 'three';
import {createLuxuryYacht,LUXURY_YACHT,luxuryYachtBounds} from '../assets/drone/luxury-yacht.js';
const yacht=createLuxuryYacht({lite:true}),origin=new T.Scene(),dimensions=LUXURY_YACHT;
origin.add(yacht.group);assert.equal(yacht.group.userData.pilotable,false);assert.equal(dimensions.bow,'-Z');
const tiers=[];
for(const tier of ['low','high','medium','low']){
 yacht.setTier(tier);const active=yacht.group.children.filter(o=>o.visible);assert.equal(active.length,1);
 const box=new T.Box3();let materials=new Set(),tris=0,normalErrors=0,verts=0;
 for(const m of active[0].children){
  assert(m.isMesh&&!m.material.transparent,'solid matte/tinted materials avoid alpha sorting overhead');
  const geo=m.geometry,p=geo.getAttribute('position'),n=geo.getAttribute('normal'),uv=geo.getAttribute('uv');
  assert(p.array.every(Number.isFinite)&&n.array.every(Number.isFinite)&&uv.array.every(Number.isFinite));
  assert.equal(p.count,n.count);assert.equal(p.count,uv.count);
  for(let i=0;i<n.count;i++){const l=Math.hypot(n.getX(i),n.getY(i),n.getZ(i));if(l!==0&&Math.abs(l-1)>1e-4)normalErrors++;}
  materials.add(m.material);box.union(geo.boundingBox);tris+=(geo.index?.count||p.count)/3;verts+=p.count;
 }
 assert.equal(normalErrors,0);assert(materials.size<=13);
 assert(box.min.x>=dimensions.minX-.001&&box.max.x<=dimensions.maxX+.001);
 assert(box.min.y>=dimensions.minY-.001&&box.max.y<=dimensions.maxY+.001);
 assert(box.min.z>=dimensions.minZ-.001&&box.max.z<=dimensions.maxZ+.001);
 assert(box.max.z-box.min.z>=15.65&&box.max.x-box.min.x>4.05&&box.max.y-box.min.y>5.7,'authored dimensions were not actually rendered');
 for(const yaw of [0,.37,Math.PI/2,Math.PI]){
  yacht.group.position.set(-274,-.35,66);yacht.group.rotation.y=yaw;yacht.group.updateMatrixWorld(true);
  const reserve=luxuryYachtBounds({x:-274,z:66,yaw,waterLevel:-.35,padding:.15});
  const v=new T.Vector3();for(const m of active[0].children){const p=m.geometry.getAttribute('position');for(let i=0;i<p.count;i+=3){v.fromBufferAttribute(p,i).applyMatrix4(m.matrixWorld);assert(v.x>=reserve.minX-.002&&v.x<=reserve.maxX+.002&&v.y>=reserve.minY-.002&&v.y<=reserve.maxY+.002&&v.z>=reserve.minZ-.002&&v.z<=reserve.maxZ+.002,'transformed vertex outside registered yacht bounds');}}
 }
 tiers.push({tier,draws:materials.size,triangles:tris,vertices:verts,bounds:[box.min.toArray(),box.max.toArray()]});
}
assert(yacht.stats.low.triangles<6000&&yacht.stats.high.triangles<10000&&yacht.stats.low.triangles/yacht.stats.high.triangles<.62);
assert.equal(yacht.group.children.length,2,'repeated tier change must reuse cached LOD');
const glow=yacht.group.children[0].children.find(o=>o.material.name==='Warm cabin light').material;
yacht.setEnvironment('day');const day=glow.emissiveIntensity;yacht.setEnvironment('night');assert(glow.emissiveIntensity>day*5);
let disposes=0;const geos=yacht.group.children.flatMap(g=>g.children.map(o=>o.geometry));geos.forEach(g=>g.addEventListener('dispose',()=>disposes++));
yacht.dispose();assert.equal(origin.children.length,0);assert.equal(disposes,geos.length);yacht.dispose();assert.equal(disposes,geos.length);
console.log(JSON.stringify({status:'PASS original yacht actual geometry, rotations, LOD, material glow and disposal',dimensions,tiers,disposes}));
