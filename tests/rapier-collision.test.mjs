import test from 'node:test';
import assert from 'node:assert/strict';
import {createRapierCollisionAdapter} from '../assets/drone/rapier-collision.js';
const V=(x,y,z)=>({x,y,z}),sphere={kind:'sphere',radius:.5},car={kind:'box',width:2,height:1.5,depth:4,offsetY:.75},person={kind:'capsule',radius:.30,height:1.72,offsetY:.86};
const wall={id:'thin-wall',minX:-.10,maxX:.10,minY:0,maxY:4,minZ:-2,maxZ:2};
const eq=(a,b,e=.008)=>assert(Math.abs(a-b)<e,JSON.stringify({a,b,e}));
const run=async fn=>{const p=await createRapierCollisionAdapter();try{await fn(p)}finally{p.dispose()}};

test('actual Rapier WASM detects a swept sphere crossing a thin wall with normalized outward contact',()=>run(p=>{
 assert.equal(p.engine,'rapier3d');assert.equal(p.version,'0.19.3');
 const h=p.sweep({from:V(-8,2,0),to:V(8,2,0),shape:sphere,boxes:[wall]});
 assert(h&&h.id==='thin-wall');eq(h.toi,(8-.60)/16);assert(h.normal.x<-.99);eq(Math.hypot(h.normal.x,h.normal.y,h.normal.z),1,.0001);
 assert.equal(p.overlap({position:V(-2,2,0),shape:sphere,boxes:[wall]}),null);
 assert(p.overlap({position:V(0,2,0),shape:sphere,boxes:[wall]}).distance<0);
 assert(p.stats.shapeCasts>0&&p.stats.contacts>0);
}));
test('touching wall blocks inward movement but never impedes tangent motion or backing away',()=>run(p=>{
 const f=V(-.6,2,0);
 const h=p.sweep({from:f,to:V(.4,2,0),shape:sphere,boxes:[wall]});assert(h);eq(h.toi,0,.002);assert(h.normal.x<-.99);
 assert.equal(p.sweep({from:f,to:V(-.6,2,1.6),shape:sphere,boxes:[wall]}),null);
 assert.equal(p.sweep({from:f,to:V(-2,2,0),shape:sphere,boxes:[wall]}),null);
 assert.equal(p.sweep({from:V(-.57,2,0),to:V(-2,2,0),shape:sphere,boxes:[wall]}),null,'existing contact can separate');
}));
test('two measured OBB cars moving toward each other collide in continuous relative-motion query',()=>run(p=>{
 const other={id:'traffic-42',kind:'car',source:{id:'actual-traffic-source'},position:V(6,0,0),shape:car,yaw:-Math.PI/2,delta:V(-4,0,0)};
 const h=p.sweep({from:V(-6,0,0),to:V(3,0,0),shape:car,yaw:Math.PI/2,obstacles:[other]});
 assert(h&&h.id===other.id&&h.obstacle.source===other.source);eq(h.toi,8/13,.012);assert(h.normal.x<-.98,'outward normal from rotated other car points toward player');
 assert.equal(p.overlap({position:V(-6,0,0),shape:car,yaw:Math.PI/2,obstacles:[other]}),null);
}));
test('real person capsule stops a fast measured car, not a mere endpoint overlap',()=>run(p=>{
 const other={id:'ped-1',kind:'person',position:V(0,0,0),shape:person};
 const h=p.sweep({from:V(-7,0,0),to:V(7,0,0),shape:car,yaw:Math.PI/2,obstacles:[other]});
 assert(h&&h.id==='ped-1');eq(h.toi,(7-2-.3)/14,.01);assert(h.normal.x<-.99);
 assert.equal(p.overlap({position:V(0,3,0),shape:car,yaw:Math.PI/2,obstacles:[other]}),null);
}));
test('safe pedestrian/vehicle underpass, drone descent onto the real deck thickness, and floor support',()=>run(p=>{
 const deck={id:'elevated-grade',kind:'transport-deck',minX:-8,maxX:8,minY:5.92,maxY:6.50,minZ:-12,maxZ:12,groundWidth:16,groundLength:24,groundYaw:0};
 const ground={id:'road-support',minX:-20,maxX:20,minY:-.20,maxY:0,minZ:-20,maxZ:20};
 const boxes=[deck,ground];
 for(const shape of [person,car])assert.equal(p.sweep({from:V(-4,0,0),to:V(4,0,0),shape,yaw:Math.PI/2,boxes}),null);
 const d=p.sweep({from:V(0,9,0),to:V(0,4,0),shape:sphere,boxes});assert(d&&d.id===deck.id);eq(d.toi,(9-6.5-.5)/5);assert(d.normal.y>.99);
 assert.equal(p.sweep({from:V(-4,7.1,0),to:V(4,7.1,0),shape:sphere,boxes}),null);
}));
test('surveyed 4-corner oriented rectangle preserves open corner outside its broad AABB; convex footprints respected',()=>run(p=>{
 const theta=Math.PI/4,c=Math.cos(theta),s=Math.sin(theta);
 const corners=[[-.5,-4],[.5,-4],[.5,4],[-.5,4]].map(([x,z])=>({x:c*x+s*z,z:-s*x+c*z}));
 const rect={id:'angled-building',minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minY:0,maxY:4,minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z)),corners};
 const pos=V(2.7,1,-2.7);assert.equal(p.overlap({position:pos,shape:{kind:'sphere',radius:.25},boxes:[rect]}),null,'real polygon corner is genuine walkable clearance');
 assert(p.overlap({position:pos,shape:{kind:'sphere',radius:.25},boxes:[{...rect,corners:undefined}]}),'control confirms wider AABB would obstruct');
 const hit=p.sweep({from:V(-6,1,0),to:V(6,1,0),shape:sphere,boxes:[rect]});assert(hit&&hit.id===rect.id);assert(Math.abs(hit.normal.x)>.65&&Math.abs(hit.normal.z)>.65);
 const triangle={id:'triangle',minX:0,maxX:5,minY:0,maxY:3,minZ:0,maxZ:5,corners:[{x:0,z:0},{x:5,z:0},{x:0,z:5}]};
 assert.equal(p.overlap({position:V(4,1,4),shape:{kind:'sphere',radius:.2},boxes:[triangle]}),null);
 assert(p.overlap({position:V(1,1,1),shape:{kind:'sphere',radius:.2},boxes:[triangle]}));
}));
test('pure angular motion uses substep and endpoint contact instead of fictitious linear translation',()=>run(p=>{
 const carNarrow={kind:'box',width:1,height:1,depth:4,offsetY:.5},ob={id:'side-post',minX:1.68,maxX:1.95,minY:0,maxY:2,minZ:-.2,maxZ:.2};
 const h=p.sweep({from:V(0,0,0),to:V(0,0,0),shape:carNarrow,fromYaw:0,toYaw:Math.PI/2,boxes:[ob]});
 assert(h&&h.id===ob.id&&h.toi>0&&h.toi<1);
 assert.equal(p.overlap({position:V(0,0,0),shape:carNarrow,yaw:0,boxes:[ob]}),null);
}));
test('local broad phase skips far boxes; disposal and independent re-entry remain safe',async()=>{
 const p=await createRapierCollisionAdapter(),far=Array.from({length:1000},(_,i)=>({minX:100+i,maxX:101+i,minY:0,maxY:2,minZ:100,maxZ:102}));
 const h=p.sweep({from:V(-5,2,0),to:V(5,2,0),shape:sphere,boxes:[...far,wall]});assert(h);assert.equal(p.stats.broadRejected,1000);assert.equal(p.stats.candidates,1);p.dispose();p.dispose();
 assert.throws(()=>p.sweep({from:V(0,0,0),to:V(1,0,0),shape:sphere}),/disposed/);
 const fresh=await createRapierCollisionAdapter();try{assert.equal(fresh.stats.queries,0);assert(fresh.sweep({from:V(-5,2,0),to:V(5,2,0),shape:sphere,boxes:[wall]}))}finally{fresh.dispose()}
});
