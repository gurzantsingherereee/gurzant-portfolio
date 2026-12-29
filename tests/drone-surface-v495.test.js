import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {originalPaverPBR} from '../assets/drone/road-materials.js';import {citySurface} from '../assets/drone/surface-shaders.js';import {createWaterSurface,WATER_FRAGMENT} from '../assets/drone/water-surface.js';
const hook=m=>{const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};m.onBeforeCompile(shader);return shader};
test('matching original paving color and tangent normals describe the same staggered geometry',()=>{
 const {map,normal}=originalPaverPBR();assert.equal(map.image.width,256);assert.equal(map.colorSpace,T.SRGBColorSpace);assert.equal(normal.colorSpace,T.NoColorSpace);assert.equal(normal.image.width,map.image.width);assert(map.generateMipmaps&&normal.generateMipmaps);
 const a=map.image.data,n=normal.image.data,at=(x,y)=>((y*256+x)*4);assert(a[at(0,12)]<a[at(20,12)]-35,'grout should be darker than original paver face');
 let minZ=255,nonflat=0;for(let i=0;i<n.length;i+=4){minZ=Math.min(minZ,n[i+2]);if(Math.abs(n[i]-128)>10||Math.abs(n[i+1]-128)>10)nonflat++;}
 assert(minZ>=230&&nonflat>1000,'beveled faces need measurable, bounded tangent normals');map.dispose();normal.dispose();
});
test('wet road, concrete and soil retain live quality and clock, do not touch campaign art',()=>{
 const wet={value:0,detail:{value:0},clock:{value:2}};for(const kind of ['road','concrete','terrain']){const m=new T.MeshStandardMaterial();citySurface(m,kind,wet);const key=m.customProgramCacheKey(),s=hook(m);assert.equal(s.uniforms.uCityWet,wet);assert.equal(s.uniforms.uCityDetail,wet.detail);assert.equal(s.uniforms.uCityClock,wet.clock);assert(s.fragmentShader.includes('cityFootprint'));wet.detail.value=2;wet.value=1;assert.equal(key,m.customProgramCacheKey());m.dispose();}
 const paving=new T.MeshStandardMaterial();paving.userData.cityNearNormal=true;paving.normalMap=new T.Texture();citySurface(paving,'concrete',wet);assert(hook(paving).fragmentShader.includes('if(uCityDetail>.5){\n#include <normal_fragment_maps>'));paving.normalMap.dispose();paving.dispose();
 const artwork=new T.MeshBasicMaterial({toneMapped:false,fog:false});const before=artwork.onBeforeCompile;citySurface(artwork,'terrain',wet);assert.equal(artwork.onBeforeCompile,before);assert(!artwork.userData.citySurface);artwork.dispose();
});
test('shared water uses real sky uniforms and bounded analytic reflection, no reflection render target',()=>{
 const sky={top:{value:new T.Color('#697ba1')},hdrSky:{value:null},hdrMix:{value:0},hdrRotation:{value:0},hdrExposure:{value:1}};const w=createWaterSurface(sky,true);assert.equal(w.uniforms.skyTop,sky.top);assert.equal(w.uniforms.hdrSky,sky.hdrSky);assert.equal(w.uniforms.hdrMix,sky.hdrMix);assert.equal(w.uniforms.detail.value,0);assert.equal(w.uniforms.rain.value,0);assert(w.material.isShaderMaterial);assert(WATER_FRAGMENT.includes('.0204+.9796'));assert(WATER_FRAGMENT.includes('if(detail>.5)elevation')); assert(WATER_FRAGMENT.includes('detail>1.5&&hdrMix>.01'));assert.equal((WATER_FRAGMENT.match(/texture2D\(/g)||[]).length,2);assert(WATER_FRAGMENT.includes('if(detail>.5&&p.y<-.31'));assert.equal(w.uniforms.coastLookup.value.image.width,1024);assert(!WATER_FRAGMENT.includes('sampler2D depth'));assert(!WATER_FRAGMENT.includes('sampler2D screen'));w.dispose();
});
