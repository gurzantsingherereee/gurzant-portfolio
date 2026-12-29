import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {FLEET_VARIANTS,makeFleetProxyGeometry} from '../assets/drone/fleet-visuals.js';
import {createVehicleLampController,maskVehicleLenses,vehicleLightState,trafficIndicator} from '../assets/drone/vehicle-lighting.js';
import {headlightPathClear,createTrafficHeadlights} from '../assets/drone/visual-quality.js';
test('all original fleet LODs recognize real front and rear lens vertices without new geometry',()=>{
 for(const [key,spec] of Object.entries(FLEET_VARIANTS))for(const lod of spec.threeLOD?['far','medium']:['far']){
  const g=makeFleetProxyGeometry(key,'#829e9c',lod),m=maskVehicleLenses(g,'proxy'),a=m.attribute;
  assert(m.count>12,key);assert.equal(a.count,g.attributes.position.count);assert.equal(a.array.BYTES_PER_ELEMENT,1);
  let f=0,r=0,l=0,h=0;for(let i=0;i<a.count;i++){const x=g.attributes.position.getX(i),z=g.attributes.position.getZ(i);if(a.getX(i)) {f++;assert(z<0,key+' front')}if(a.getY(i)){r++;assert(z>0,key+' rear')}if(a.getZ(i)){l++;assert(x<0)}if(a.getW(i)){h++;assert(x>0)}}
  assert(f&&r&&l&&h,key+' all sides');g.dispose();
 }
});
test('real optical state distinguishes brake, coasting, parking, signals and hazard; slow 1Hz',()=>{
 const m={};let a=vehicleLightState(m,{time:'day',speed:10,indicator:'left'},1);assert.equal(a.left,1);assert.equal(a.right,0);assert(a.head<.2);assert.equal(a.brake,0);
 a=vehicleLightState(m,{time:'night',speed:6,indicator:'left'},1.1);assert.equal(a.head,1);assert.equal(a.brake,1);
 a=vehicleLightState(m,{time:'night',speed:6,indicator:'left'},1.65);assert.equal(a.left,0);assert.equal(a.brake,0);
 a=vehicleLightState(m,{time:'night',speed:0,parked:true},2);assert.equal(a.head,0);assert.equal(a.brake,0);
 a=vehicleLightState(m,{time:'night',speed:0,hazard:true},2.1);assert.equal(a.left,1);assert.equal(a.right,1);
 const n={turnMap:new Map([['l',{angle:.9}],['r',{angle:-.9}],['s',{angle:.1}]])};assert.equal(trafficIndicator({pending:'l'},n),'left');assert.equal(trafficIndicator({arc:'r'},n),'right');assert.equal(trafficIndicator({arc:'s'},n),null);
});
test('lighting uniforms are actor-specific, geometry shared, safely released and re-bound on LOD changes',()=>{
 const geo=makeFleetProxyGeometry('Sedan','#829e9c'),mat=new T.MeshStandardMaterial({vertexColors:true}),r1=new T.Group(),r2=new T.Group();const a=new T.Mesh(geo,mat),b=new T.Mesh(geo,mat);a.name=b.name='traffic silhouette · Sedan';r1.add(a);r2.add(b);const c=createVehicleLampController();
 c.update(r1,{time:'night',speed:0,hazard:true},1);c.update(r2,{time:'day',speed:8},1);
 const compile=o=>{const s={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};o.material.onBeforeCompile(s);assert(s.vertexShader.includes('attribute vec4 airLampMask'));assert(s.fragmentShader.includes('totalEmissiveRadiance+=mix'));return s.uniforms.airVehicleLights.value.toArray()};
 assert.deepEqual(compile(a),[1,1.7799999999999998,1,1]);assert.deepEqual(compile(b),[.16,.07,0,0]);assert.equal(a.geometry,b.geometry);assert.notEqual(a.material,b.material);
 a.geometry=makeFleetProxyGeometry('Sedan','#db4455');c.update(r1,{time:'night',speed:5},1.1);assert(a.geometry.attributes.airLampMask);assert.equal(r1.children.length,1);
 c.dispose();assert.equal(a.material,mat);assert.equal(b.material,mat);geo.dispose();a.geometry.dispose();mat.dispose();
});
test('bounded single instanced headlight pass rejects actual walls and wrong road grade',()=>{
 const scene=new T.Scene(),cars=Array.from({length:20},()=>({type:'sedan',pose:{x:0,y:0,z:0,yaw:0,visible:true}})),surface={sample:()=>0},eye={x:0,z:0};let walls=[];
 const l=createTrafficHeadlights(scene,{queryBoxes:()=>walls});for(const [tier,cap] of [['low',6],['medium',9],['high',12]]){l.set(tier,'night');l.update(cars,surface,eye);assert.equal(l.mesh.count,cap)}
 walls=[{minX:-1,maxX:1,minZ:-4,maxZ:-3,minY:0,maxY:2}];l.update(cars,surface,eye);assert.equal(l.mesh.count,0);
 assert(!headlightPathClear([0,.6,-1],[[0,.04,-6]],()=>walls));walls=[];l.update(cars,{sample:()=>10},eye);assert.equal(l.mesh.count,0);
 l.set('high','day');l.update(cars,surface,eye);assert.equal(l.mesh.count,0);l.dispose();assert.equal(scene.children.length,0);
});
