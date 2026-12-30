import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {GARAGE as C,garageBays,rampHeight,garageSurface,garageBelow,splitAroundGarageRamp,cutGroundRect,createEstateGarage} from '../assets/drone/estate-garage.js';
const site={x:12,y:1.04,z:9,baseY:-.43};
test('ten unique full size B1 spaces and physically continuous eased ramp',()=>{
 const bays=garageBays();assert.equal(bays.length,10);assert.equal(new Set(bays.map(b=>b.id)).size,10);
 for(const b of bays){assert(b.w>2.18+.7&&b.l>4.65+.8);assert(b.x-b.w/2>C.x0&&b.x+b.w/2<C.x1);assert(b.z-b.l/2>=C.z0&&b.z+b.l/2<C.z1)}
 assert.equal(rampHeight(C.rampEnd),C.floor);assert(Math.abs(rampHeight(C.rampStart)-C.top)<1e-9);let max=0;
 for(let x=C.rampEnd;x<C.rampStart;x+=.05){const a=rampHeight(x),b=rampHeight(x+.05);assert(b>=a);max=Math.max(max,(b-a)/.05)}
 assert(max<Math.tan(.26),'nominal slope within existing road car controller');
});
test('deck elevation separation prevents basement spawn through the closed roof',()=>{
 const p={x:site.x,z:site.z};assert(!garageSurface(site,p.x,p.z,{spawnFromY:site.y+12}));assert(!garageSurface(site,p.x,p.z,{priorY:site.y+C.top}));
 const f=garageSurface(site,p.x,p.z,{priorY:site.y+C.floor+.1});assert.equal(f.y,site.y+C.floor);assert(garageBelow(site,{...p,y:f.y}));
 const r=garageSurface(site,site.x+C.rampStart,site.z+C.rampZ,{priorY:site.y+C.top+.1});assert(r?.garage);
});
test('slab split retains precisely outside area of true aperture',()=>{
 const x0=-22,x1=22,z0=-12,z1=12,parts=splitAroundGarageRamp(x0,x1,z0,z1);
 const a=parts.reduce((n,p)=>n+(p[1]-p[0])*(p[3]-p[2]),0),removed=(C.opening.maxX-C.opening.minX)*(C.opening.maxZ-C.opening.minZ);
 assert(Math.abs(a+removed-(x1-x0)*(z1-z0))<1e-8);
});
test('triangle cut preserves original vertices and world-outside UV; no inside triangles',()=>{
 const g=new T.PlaneGeometry(10,10,2,2);g.rotateX(-Math.PI/2);const m=new T.Mesh(g,new T.MeshBasicMaterial()),before=Array.from(g.attributes.position.array),bounds={minX:-1,maxX:2,minZ:-2,maxZ:1};cutGroundRect(m,bounds);
 assert.deepEqual(Array.from(g.attributes.position.array).slice(0,before.length),before);
 const ray=new T.Raycaster(),d=new T.Vector3(0,-1,0);
 for(let x=-4.9;x<4.9;x+=.23)for(let z=-4.9;z<4.9;z+=.23){
  ray.set(new T.Vector3(x,4,z),d);const inside=x>bounds.minX&&x<bounds.maxX&&z>bounds.minZ&&z<bounds.maxZ;assert.equal(ray.intersectObject(m).length>0,!inside);
 }
 g.dispose();m.material.dispose();
});
test('garage resources and original colliders mount and release cleanly',()=>{
 const root=new T.Group(),g=createEstateGarage(root,site,{lite:true});assert.equal(g.bays.length,10);assert(g.stats().headroom>3.2&&g.stats().draws<15);assert(g.solids.length>70);g.update({x:12,y:site.y+C.floor,z:9},'low');assert(g.group.visible);g.update({x:400,y:8,z:400},'high');assert(!g.group.visible);g.dispose();assert(!g.group.parent);
});
