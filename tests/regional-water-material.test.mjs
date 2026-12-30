import {test} from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {createRegionalWaterMaterial,regionalWaterUV,REGIONAL_WATER_PERIOD} from '../assets/drone/regional-water-material.js';
test('integer harmonic wave phase remains continuous at signed distant tile joins',()=>{
 for(const [x,z,dx,dz] of [[-824615,-390084,280,280],[431103,287981,280,-280],[240,-600,-280,280]]){
  const a=regionalWaterUV(140,101,x,z),b=regionalWaterUV(140-dx,101-dz,x+dx,z+dz);
  for(const [u,v] of [[a[0],b[0]],[a[1],b[1]]])assert(Math.abs((u-v)-Math.round(u-v))<1e-10);
  for(const [kx,kz] of [[117,83],[-231,127],[307,-139],[92,329],[7,13],[-11,5]])assert(Math.abs(Math.sin(2*Math.PI*(a[0]*kx+a[1]*kz))-Math.sin(2*Math.PI*(b[0]*kx+b[1]*kz)))<1e-10);
 }
 assert.equal(REGIONAL_WATER_PERIOD,256);
});
test('one stable shared PBR material tracks existing sky uniforms and tier detail without shader recompilation',()=>{
 const scene=new T.Scene(),skyUniform={clock:{value:7},sun:{value:new T.Vector3(0,1,0)},top:{value:new T.Color('#abc')},horizon:{value:new T.Color('#def')},night:{value:0},weather:{value:0}};
 const sky=new T.Mesh(new T.BoxGeometry(),new T.ShaderMaterial({uniforms:skyUniform}));scene.add(sky);
 const kit=createRegionalWaterMaterial(scene),m=kit.material,version=m.version;
 assert(m.isMeshStandardMaterial&&m.side===T.DoubleSide);assert.equal(kit.uniforms.airWaveTime,skyUniform.clock);
 kit.update(12,'medium');assert.equal(kit.uniforms.airWaveDetail.value,1);assert.equal(m.version,version);
 kit.update(17,'low');assert.equal(kit.uniforms.airWaveDetail.value,0);assert.equal(kit.uniforms.airWaveTime.value,7);
 const shader={uniforms:{},vertexShader:'#include <begin_vertex>',fragmentShader:'#include <normal_fragment_maps>\n#include <opaque_fragment>'};m.onBeforeCompile(shader);
 assert(shader.vertexShader.includes('attribute vec2 airWaterUV'));assert(shader.fragmentShader.includes('fwidth(p)'));assert(shader.fragmentShader.includes('inverseTransformDirection'));assert(shader.fragmentShader.includes('gl_FrontFacing'));
 kit.dispose();sky.geometry.dispose();sky.material.dispose();
});
