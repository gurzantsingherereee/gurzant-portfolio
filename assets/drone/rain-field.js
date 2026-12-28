// Camera-relative line rain: retain the authored scatter and motion exactly.
// Generate seeds once (only if rain is actually used). The static vertex
// buffer is never rewritten for a frame, quality switch or camera movement.
import * as T from 'three';
import {tierBudget} from './visual-quality.js';
const scatter=n=>{const v=Math.sin(n*127.1+31.17)*43758.5453;return v-Math.floor(v)};
export function createRainField(scene){
 const capacity=tierBudget('high').rainCount,fall={value:0};
 const geometry=new T.BufferGeometry();geometry.setDrawRange(0,0);
 const material=new T.LineBasicMaterial({color:'#c3e5f7',transparent:true,opacity:.37,depthWrite:false});
 material.onBeforeCompile=shader=>{
  shader.uniforms.uAirRainFall=fall;
  shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform float uAirRainFall;')
   .replace('#include <begin_vertex>',`#include <begin_vertex>
 // Non-indexed consecutive endpoints share the same phase. Apply the tail
 // AFTER wrap, so no single streak stretches across the rain volume.
 transformed.y=18.-mod(position.y+uAirRainFall,30.)-.65*float(gl_VertexID&1);`);
 };
 material.customProgramCacheKey=()=>'air-static-rain-v1';
 const mesh=new T.LineSegments(geometry,material);mesh.name='city-camera-rain';mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);
 function prepare(){
  if(geometry.hasAttribute('position'))return;
  const a=new Float32Array(capacity*6);
  for(let i=0,j=0;i<capacity;i++,j+=6){
   const x=(scatter(i+200)-.5)*45,z=(scatter(i+400)-.5)*45,seed=scatter(i+600)*30;
   a[j]=x;a[j+1]=seed;a[j+2]=z;a[j+3]=x+.10;a[j+4]=seed;a[j+5]=z+.10;
  }
  geometry.setAttribute('position',new T.BufferAttribute(a,3));
 }
 return{mesh,fall,set(weather,tier){
  mesh.visible=weather==='rain';if(mesh.visible)prepare();
  geometry.setDrawRange(0,mesh.visible?Math.min(capacity,tierBudget(tier).rainCount)*2:0);
 },update(eye,seconds){
  if(!mesh.visible)return;mesh.position.copy(eye);fall.value=(seconds*21)%30;
 },dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}};
}
