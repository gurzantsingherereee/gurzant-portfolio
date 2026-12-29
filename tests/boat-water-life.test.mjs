import {createWaterFlowField,installDirectionalWater} from '../assets/drone/water-flow-material.js';
import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {createBoatWaterQuery} from '../assets/drone/boat-navigation.js';
import {createBoatRideState,stepBoatRide,boatTouchInput,canDisembarkBoat} from '../assets/drone/boat-ride.js';
import {waterFlowAt,waterWaveNormal,WATER_FLOW_GLSL} from '../assets/drone/water-flow.js';
import {createWaterLife,WATER_LIFE_BUDGETS} from '../assets/drone/water-life.js';
const t={waterAt(x,z){if(Math.abs(x)>130||Math.abs(z)>130)return null;return{kind:x>0?'sea':'river',level:x>0?-.35:-.04}},heightAt(){return -2.7}};
test('boat throttle, reverse, touch steering and collision preserve the verified waterline',()=>{
 const nav=createBoatWaterQuery({terrain:t,bounds:{minX:-130,maxX:130,minZ:-130,maxZ:130},queryBoxes:()=>[{id:'pier',minX:15,maxX:17,minZ:-1,maxZ:1,minY:-3,maxY:2}]});
 const s=createBoatRideState({x:25,z:0,yaw:Math.PI/2},nav);assert(s);const hold=boatTouchInput(0,-1);assert.equal(hold.throttle,1);assert.equal(boatTouchInput(1,0).turn,-1);
 for(let i=0;i<100;i++)stepBoatRide(s,hold,.1,nav,{time:i*.1});
 assert(s.x>=19.1&&s.x<21,'whole hull stops outside real pier');assert.equal(s.y,-.35);assert(s.blocked);
 const stop=s.x;for(let i=0;i<25;i++)stepBoatRide(s,{throttle:-1},.1,nav);assert(s.x>stop+1);assert(s.speed<0);
 assert(!canDisembarkBoat(s,{boat:{x:25,z:0},walk:{x:25,z:2,y:.08}},()=>({y:.08}),nav),'moving boat cannot disembark');
});
test('original directional water phases vary with river/sea class and remain finite normalized normals',()=>{
 const profile={waterAt(x,z){return{kind:x<0?'sea':z===0?'lake':'river',level:0}},heightAt(){return -2}};
 const north=waterFlowAt(profile,148,-150),south=waterFlowAt(profile,215,30),sea=waterFlowAt(profile,-30,40),lake=waterFlowAt(profile,0,0);
 assert(north.z>0&&south.z>0&&south.x>0,'river moves downstream');assert(sea.wave>south.wave&&south.wave>lake.wave);assert.match(WATER_FLOW_GLSL,/airDirectionalWaterNormal/);
 const a=waterWaveNormal(210,30,0,south),b=waterWaveNormal(210,30,2,south);assert(Math.abs(Math.hypot(...a)-1)<1e-9);assert(a[1]>.98);assert.notDeepEqual(a,b);
});
test('fixed Three fish and wake batches remain inside water, tier budgets and lifecycle',()=>{
 const scene=new T.Scene(),life=createWaterLife(scene,{terrain:t,tier:'low'}),mesh=[...life.root.children],matrix=new T.Matrix4(),pos=new T.Vector3();
 for(let i=0;i<32;i++){const x=-50+i*.12;life.update({x,z:8},i*.15,{boat:{x,z:8,yaw:Math.PI/2,speed:3}});}
 assert(life.stats.riverFish>0);assert(life.stats.fish<=WATER_LIFE_BUDGETS.low.fish);assert(life.stats.wakes>0&&life.stats.wakes<=8);assert(life.stats.draws<=3);assert.equal(mesh.length,3);
 for(const m of mesh)for(let i=0;i<m.count;i++){m.getMatrixAt(i,matrix);pos.setFromMatrixPosition(matrix);assert(t.waterAt(pos.x,pos.z));assert(Math.abs(pos.y-t.waterAt(pos.x,pos.z).level)<.04)}
 life.setTier('high');for(let i=0;i<28;i++){const x=65+i*.10;life.update({x,z:8},6+i*.10,{boat:{x,z:8,yaw:-Math.PI/2,speed:8}});}
 assert(life.stats.seaFish>0);assert(life.stats.fish<=WATER_LIFE_BUDGETS.high.fish);assert(life.stats.wakes<=24);assert.equal(life.root.children.length,3);
 life.reset();assert.equal(life.stats.fish,0);assert(mesh.every(o=>o.count===0&&!o.visible));life.dispose();assert(!scene.children.includes(life.root));
});

test('tiny original flow texture and real shader hook are bounded, directional and safely reversible',()=>{
 const f=createWaterFlowField(t,{minX:-100,maxX:100,minZ:-100,maxZ:100},32);assert.equal(f.bytes.byteLength,4096);assert.equal(f.texture.generateMipmaps,false);
 const left=(16*32+4)*4,right=(16*32+27)*4;assert(f.bytes[left+2]<f.bytes[right+2],'river waves are weaker than sea');f.texture.dispose();
 const orig='void main(){vec3 n=normalize(vec3((a*.075+b*.035+c*.013)*(1.+weather),1.,(a*.043-b*.047+c*.012)*(1.+weather)));}';
 const mat=new T.ShaderMaterial({fragmentShader:orig,uniforms:{}}),effect=installDirectionalWater(mat,t);assert(effect.installed);assert.equal(effect.bytes,96*96*4);assert(mat.fragmentShader.includes('airDirectionalWaterNormal'));assert(mat.fragmentShader.includes('texture2D(airFlowField'));effect.dispose();assert.equal(mat.fragmentShader,orig);assert.equal(mat.uniforms.airFlowField,undefined);mat.dispose();
});

test('current PBR water normal hook preserves existing optional mirror shader and reverses independently',async()=>{
 const {WATER_FRAGMENT}=await import('../assets/drone/water-surface.js');
 const {createPlanarWaterReflection}=await import('../assets/drone/planar-water-reflection.js');
 const mat=new T.ShaderMaterial({fragmentShader:WATER_FRAGMENT,uniforms:{}}),scene=new T.Scene();
 const renderer={capabilities:{isWebGL2:true,maxTextureSize:4096},extensions:{has:()=>true}};
 const mirror=createPlanarWaterReflection(renderer,scene,mat),reflected=mat.fragmentShader;
 assert(mirror.stats.supported);assert(reflected.includes('airPlanarReflectionMap'));
 const flow=installDirectionalWater(mat,t);assert(flow.installed);
 assert(mat.fragmentShader.includes('slope=mix(slope,flowSlope,.42*currentBand)'));
 assert(mat.fragmentShader.includes('airPlanarReflectionMap'));
 assert(mat.fragmentShader.includes('slope*=1.+rain*.36;vec3 n=normalize(vec3(-slope.x,1.,-slope.y));'));
 assert.equal(flow.bytes,96*96*4);
 flow.dispose();assert.equal(mat.fragmentShader,reflected);assert.equal(mat.uniforms.airFlowField,undefined);
 mirror.dispose();assert.equal(mat.fragmentShader,WATER_FRAGMENT);
 mat.dispose();
});
