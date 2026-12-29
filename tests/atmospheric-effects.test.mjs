import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createAtmosphericEffects,bindLeafTransmission,atmosphericLightWeights,ATMOSPHERIC_LIGHT_BUDGET} from '../assets/drone/atmospheric-effects.js';
test('only High contributes; daylight/weather fade without full-screen passes',()=>{
 assert.equal(ATMOSPHERIC_LIGHT_BUDGET.draws,1);assert.equal(ATMOSPHERIC_LIGHT_BUDGET.triangles,2);assert.equal(ATMOSPHERIC_LIGHT_BUDGET.renderTargets,0);
 for(const tier of ['low','medium'])assert.deepEqual(atmosphericLightWeights({tier,sunY:.1}),{shafts:0,transmission:0});
 const active=atmosphericLightWeights({tier:'high',sunY:.1});
 assert.ok(active.shafts>.8&&active.transmission>0);
 const fog=atmosphericLightWeights({tier:'high',sunY:.1,weather:.65});
 assert.ok(fog.shafts>0&&fog.shafts<active.shafts);
 assert.ok(fog.transmission<active.transmission);
 assert.equal(atmosphericLightWeights({tier:'high',sunY:.1,weather:1}).shafts,0);
 for(const input of [{night:1},{enabled:false},{sunY:-.1}])assert.deepEqual(atmosphericLightWeights({tier:'high',sunY:.1,...input}),{shafts:0,transmission:0});
});
test('single depth-tested solar quad follows actual camera and sun; behind/off-screen hides',()=>{
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(52,1.6,.15,3800),sun={value:new T.Vector3(0,.10,-1).normalize()},night={value:0},weather={value:0};
 const fx=createAtmosphericEffects(scene,{tier:'high',sun,night,weather});fx.update(camera,2);
 assert.equal(fx.stats.shafts,1);assert.equal(fx.stats.triangles,2);assert.ok(fx.mesh.material.depthTest&&!fx.mesh.material.depthWrite&&fx.mesh.material.transparent);
 assert.equal(fx.mesh.castShadow,false);assert.equal(fx.mesh.material.blending,T.AdditiveBlending);
 const old=fx.mesh.position.clone();camera.position.set(300,50,80);fx.update(camera,3);
 const shifted=fx.mesh.position.clone().sub(old);assert.ok(shifted.distanceTo(camera.position)<1e-8);
 camera.rotation.y=Math.PI;fx.update(camera,4);assert.equal(fx.stats.shafts,0);assert.ok(fx.stats.transmission>0);
 camera.rotation.y=0;weather.value=1;fx.update(camera,5);assert.equal(fx.stats.shafts,0);
 weather.value=0;night.value=1;fx.update(camera,6);assert.equal(fx.stats.transmission,0);
 night.value=0;fx.update(camera,7);fx.setTier('low');assert.equal(fx.stats.shafts,0);assert.equal(fx.stats.transmission,0);
 fx.dispose();assert.equal(scene.children.length,0);
});
test('material callback chains and inserts transmission after existing directional-shadow attenuation',()=>{
 const mat=new T.MeshStandardMaterial(),old=function(s){s.flag=1;},key=()=> 'existing-shader';
 mat.onBeforeCompile=old;mat.customProgramCacheKey=key;
 const u={value:.085},b=bindLeafTransmission(mat,u),shader={uniforms:{},fragmentShader:'#include <common>\n#include <lights_fragment_begin>\n#include <lights_fragment_end>'};
 assert.ok(b);mat.onBeforeCompile(shader);assert.equal(shader.flag,1);assert.equal(shader.uniforms.uAirLeafTransmission,u);
 assert.ok(shader.fragmentShader.indexOf('airLeafBack')>shader.fragmentShader.indexOf('directionalLightShadow = directionalLightShadows'));
 assert.equal(shader.fragmentShader.match(/uniform float uAirLeafTransmission/g).length,1);
 assert.equal(shader.fragmentShader.match(/float airLeafBack/g).length,1);
 assert.ok(mat.customProgramCacheKey().startsWith('existing-shader'));
 b.restore();assert.equal(mat.onBeforeCompile,old);assert.equal(mat.customProgramCacheKey,key);
 assert.equal(bindLeafTransmission(new T.MeshBasicMaterial(),u),null);
 mat.dispose();
});
test('multiple explicit leaf materials are bound once and restore safely on dispose',()=>{
 const scene=new T.Scene(),fx=createAtmosphericEffects(scene),m=new T.MeshStandardMaterial(),other=new T.MeshStandardMaterial(),old=m.onBeforeCompile,oldOther=other.onBeforeCompile;
 assert.equal(fx.bindFoliage(m),true);const hook=m.onBeforeCompile;assert.equal(fx.bindFoliage(m),true);assert.equal(m.onBeforeCompile,hook);
 assert.equal(fx.bindFoliage(other),true);assert.equal(fx.stats.foliageMaterials,2);
 other.dispose();assert.equal(fx.stats.foliageMaterials,1);assert.equal(other.onBeforeCompile,oldOther);
 fx.dispose();assert.equal(m.onBeforeCompile,old);assert.equal(fx.stats.foliageMaterials,0);m.dispose();
});
