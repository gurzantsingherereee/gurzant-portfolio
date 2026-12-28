import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {VISUAL_TIERS,moodFor,supportsReflection,makeVisualReadability,shouldRefreshSelection,createTrafficContacts,createTrafficHeadlights} from '../assets/drone/visual-quality.js';
import {citySurface} from '../assets/drone/surface-shaders.js';
import {createCityLighting} from '../assets/drone/city-lighting.js';
test('GPU costs bounded; every night/weather preset keeps readable ambient and no low HDR',()=>{
 assert.equal(VISUAL_TIERS.low.shadowHz,0);assert.equal(VISUAL_TIERS.low.envSize,0);
 assert(VISUAL_TIERS.medium.shadowHz<VISUAL_TIERS.high.shadowHz);
 for(const t of ['day','sunset','night'])for(const w of ['clear','rain','fog'])for(const tier of ['low','medium','high']){
  const p=moodFor(t,w,tier);assert(p.ambient>=.83);assert(p.direct>0);assert(p.fogDensity>0&&p.fogDensity<=.010);
 }
 assert(!supportsReflection(null));assert(!supportsReflection({capabilities:{isWebGL2:true,maxTextureSize:2048},extensions:{has:()=>false}}));assert(supportsReflection({capabilities:{isWebGL2:true,maxTextureSize:2048},extensions:{has:x=>x==='EXT_color_buffer_float'}}));
});
test('no-env metallic fallback is reversible and never touches campaign texture/Basic materials or roughness',()=>{
 const root=new T.Group(),canvas=new T.Texture(),m=new T.MeshStandardMaterial({metalness:.92,roughness:.28,map:canvas,name:'glass-pane'}),a=new T.MeshBasicMaterial({name:'campaign',map:canvas});
 root.add(new T.Mesh(new T.BoxGeometry(1,1,1),m),new T.Mesh(new T.BoxGeometry(1,1,1),a));const q=makeVisualReadability();q.scan(root);assert.equal(m.metalness,.52);assert.equal(m.roughness,.28);assert.equal(m.map,canvas);assert.equal(a.map,canvas);
 q.setEnvironment(true);assert.equal(m.metalness,.92);q.setEnvironment(false);assert.equal(m.metalness,.52);q.dispose();assert.equal(m.metalness,.92);
});
test('material switches quality through live uniform without creating new shader program',()=>{
 const wet={value:0,detail:{value:2}},m=new T.MeshStandardMaterial();citySurface(m,'road',wet);const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};
 m.onBeforeCompile(shader);assert.equal(shader.uniforms.uCityDetail,wet.detail);assert(shader.fragmentShader.includes('if(uCityDetail>.5)'));assert(shader.fragmentShader.includes('if(uCityDetail>1.5)'));const k=m.customProgramCacheKey();wet.detail.value=0;assert.equal(shader.uniforms.uCityDetail.value,0);assert.equal(m.customProgramCacheKey(),k);
});
test('visual streaming cadence reacts immediately to steep turns or teleports',()=>{
 const last={x:2,y:3,z:4,t:8,forward:{x:0,y:0,z:1}};
 assert(!shouldRefreshSelection(last,{x:2.1,y:3,z:4.1},{x:0,y:0,z:1},8.04,'low'));
 assert(shouldRefreshSelection(last,{x:2.1,y:3,z:4.1},{x:0,y:0,z:-1},8.04,'low'));
 assert(shouldRefreshSelection(last,{x:200,y:3,z:4.1},{x:0,y:0,z:1},8.04,'low'));
 assert(shouldRefreshSelection(last,{x:2.1,y:3,z:4.1},{x:0,y:0,z:1},8.15,'low'));
});
test('two cheap nearest night lamps Low, five High; fixed pool no shadows or dynamic count per radius',()=>{
 const scene=new T.Scene(),positions=Array.from({length:10},(_,i)=>({x:i*5,y:3,z:0})),l=createCityLighting(scene,positions,{lite:true});
 l.set('night','rain');l.update({x:0,z:0},0);assert.equal(l.lights.filter(x=>x.visible).length,2);assert(l.lights.every(x=>!x.castShadow));assert(l.lights[0].intensity>0);
 l.update({x:600,z:600},1);assert.equal(l.lights.filter(x=>x.visible).length,2);assert(l.lights.every(x=>x.intensity===0));
 l.setTier('high');l.update({x:0,z:0},2);assert.equal(l.lights.filter(x=>x.visible).length,5);l.set('day','clear');l.update({x:0,z:0},3);assert(l.lights.every(x=>!x.visible));l.dispose();
});
test('instanced contact shadows bounded and only rendered at compatible actual road height',()=>{
 const root=new T.Scene(),p=createTrafficContacts(root,new T.Texture());p.set('low','night');const cars=Array.from({length:28},(_,i)=>({type:'bus',pose:{visible:true,x:i,z:0,y:6.5,yaw:0}}));p.update(cars,{sample:(x,z,y)=>x<3?null:y+.015},{x:0,z:0});assert.equal(p.mesh.count,16);assert(!p.mesh.material.depthWrite);assert(!p.mesh.castShadow);const mat=new T.Matrix4();p.mesh.getMatrixAt(0,mat);assert(Math.abs(mat.elements[13]-6.548)<.0001);p.update(cars,{sample:()=>0},{x:0,z:0});assert.equal(p.mesh.count,0);p.dispose();
});

test('night headlight pools use one bounded emissive draw, reject wrong grade, vanish in day',()=>{
 const root=new T.Scene(),p=createTrafficHeadlights(root);const cars=Array.from({length:20},(_,i)=>({type:'sedan',pose:{x:i*.5,z:0,y:6.5,yaw:0,visible:true}}));
 p.set('low','night');p.update(cars,{sample:(x,z,y)=>y+.016},{x:0,z:0});assert.equal(p.mesh.count,6);assert(p.mesh.visible);assert.equal(p.mesh.material.blending,T.AdditiveBlending);assert(!p.mesh.castShadow);
 const M=new T.Matrix4();p.mesh.getMatrixAt(0,M);assert(M.elements[14]<-4);assert(Math.abs(M.elements[13]-6.564)<.0001);
 p.update(cars,{sample:(x,z,y)=>.06},{x:0,z:0});assert.equal(p.mesh.count,0);
 p.set('high','day');p.update(cars,{sample:(x,z,y)=>y},{x:0,z:0});assert(!p.mesh.visible);p.dispose();
});

import {createRainField} from '../assets/drone/rain-field.js';
test('rain keeps the exact authored trajectories without per-frame CPU buffers in any tier',()=>{
 const scene=new T.Scene(),r=createRainField(scene),g=r.mesh.geometry,eye=new T.Vector3(17,24,-30);
 assert(!g.hasAttribute('position'));assert(!r.mesh.visible);r.set('clear','high');assert.equal(g.drawRange.count,0);
 const rnd=n=>{const raw=Math.sin(n*127.1+31.17)*43758.5453;return raw-Math.floor(raw)};
 const shader={uniforms:{},vertexShader:T.ShaderLib.basic.vertexShader};r.mesh.material.onBeforeCompile(shader);
 assert.equal(shader.uniforms.uAirRainFall,r.fall);assert(shader.vertexShader.includes('float(gl_VertexID&1)'));
 r.set('rain','low');assert.equal(g.drawRange.count,480);const attr=g.attributes.position,version=attr.version;
 const values=new Float32Array(attr.array);assert.equal(values.byteLength,850*6*4);
 for(const tier of ['low','medium','high','low']){
  r.set('rain',tier);assert.equal(g.attributes.position,attr);
  assert.equal(g.drawRange.count,2*VISUAL_TIERS[tier].rainCount);
  for(const sec of [0,.57,1.409,70,601.4]){
   r.update(eye,sec);assert(r.mesh.position.equals(eye));
   for(const i of [0,17,VISUAL_TIERS[tier].rainCount-1])for(const end of [0,1]){
    const k=i*6+end*3,a=attr.array;
    assert(Math.abs((eye.x+a[k])-(eye.x+(rnd(i+200)-.5)*45+end*.1))<.00001);
    assert(Math.abs((eye.z+a[k+2])-(eye.z+(rnd(i+400)-.5)*45+end*.1))<.00001);
    assert(Math.abs((18-(a[k+1]+r.fall.value)%30-.65*end)-(18-(rnd(i+600)*30+sec*21)%30-.65*end))<.00001);
   }
  }
 }
 assert.equal(attr.version,version);assert.deepEqual(attr.array,values);
 r.set('fog','high');const last=r.fall.value;r.update(new T.Vector3(33,8,9),700);assert(!r.mesh.visible);assert.equal(g.drawRange.count,0);assert.equal(r.fall.value,last);
 r.dispose();assert(!r.mesh.parent);
});
