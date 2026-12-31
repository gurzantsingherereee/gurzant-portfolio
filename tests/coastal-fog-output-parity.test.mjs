// Source-order and numerical contract for the original coastal fog fix.
// This is not a native GPU shader compile or physical-device FPS claim.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from 'three';
import {getUnlitUniformColorSpace} from 'three/src/renderers/shaders/UniformsUtils.js';
import {WATER_FRAGMENT} from '../assets/drone/water-surface.js';
import {moodFor} from '../assets/drone/visual-quality.js';
const scene=readFileSync(new URL('../assets/drone/scene.js',import.meta.url),'utf8');
const sky=scene.slice(scene.indexOf('const sky=new T.Mesh'),scene.indexOf('scene.add(sky)'));
const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
const mix=(a,b,t)=>a.map((x,i)=>x*(1-t)+b[i]*t);
const map=(m,v)=>m.map(r=>r.reduce((s,k,i)=>s+k*v[i],0));
const A=[[.59719,.35458,.04823],[.076,.90834,.01566],[.0284,.13383,.83777]];
const B=[[1.60475,-.53108,-.07367],[-.10208,1.10813,-.00605],[-.00327,-.07276,1.07602]];
// Exact coefficient/order of the installed Three r180 ACES fragment.
const aces=(c,exposure)=>map(B,map(A,c.map(v=>v*exposure/.6)).map(v=>(v*(v+.0245786)-.000090537)/(v*(.983729*v+.432951)+.238081))).map(v=>Math.max(0,Math.min(1,v)));
const encode=(linear,space)=>new T.Color().setRGB(...linear).getRGB(new T.Color(),space).toArray();
const vec=v=>new T.Color(v).toArray();
const direct={outputColorSpace:T.SRGBColorSpace,getRenderTarget:()=>null};
const intermediate={outputColorSpace:T.SRGBColorSpace,getRenderTarget:()=>({isXRRenderTarget:false,texture:{colorSpace:T.LinearSRGBColorSpace}})};
const xr={outputColorSpace:T.SRGBColorSpace,getRenderTarget:()=>({isXRRenderTarget:true,texture:{colorSpace:T.SRGBColorSpace}})};
const moodGrid=()=>['sunset','day','night'].flatMap(time=>['clear','rain','fog','snow'].flatMap(weather=>['low','high'].map(tier=>moodFor(time,weather,tier))));
const waterFactor=(distance,storm)=>smooth(105,800-storm*370,distance);
function stageOrder(s,parts){let prior=-1;for(const k of parts){const i=s.indexOf(k);assert(i>prior,k+' stage order');prior=i;}}
test('installed Three standard fog uses output-space fog after tone mapping and colorspace; custom horizon and water match that ordering',()=>{
 assert.equal(T.REVISION,'180');stageOrder(T.ShaderLib.physical.fragmentShader,['#include <tonemapping_fragment>','#include <colorspace_fragment>','#include <fog_fragment>']);
 assert(T.ShaderChunk.colorspace_fragment.includes('linearToOutputTexel( gl_FragColor )'));
 assert(T.ShaderChunk.fog_fragment.includes('mix( gl_FragColor.rgb, fogColor, fogFactor )'));
 for(const k of ['0.59719','0.90834','1.60475','0.983729','toneMappingExposure / 0.6'])assert(T.ShaderChunk.tonemapping_pars_fragment.includes(k),k);
 assert.equal(getUnlitUniformColorSpace(direct),T.SRGBColorSpace);
 assert.equal(getUnlitUniformColorSpace(intermediate),T.LinearSRGBColorSpace);
 assert.equal(getUnlitUniformColorSpace(xr),T.SRGBColorSpace);
 stageOrder(WATER_FRAGMENT,['float dist=length(cameraPosition-p),airHazeAmount=smoothstep(105.,800.-weather*370.,dist);','#include <tonemapping_fragment>','#include <colorspace_fragment>','gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(haze,1.)).rgb,airHazeAmount);']);
 stageOrder(sky,['c=mix(c,haze,weather*.52);','float airHorizonVisibility=smoothstep(-.025,.075,d.y);','c+=stars*night','#include <tonemapping_fragment>','#include <colorspace_fragment>','gl_FragColor.rgb=mix(linearToOutputTexel(vec4(haze,1.)).rgb,gl_FragColor.rgb,airHorizonVisibility);']);
 assert(!WATER_FRAGMENT.includes('col=mix(col,haze,'));assert(!sky.includes('c=mix(haze,c,'));
 assert(WATER_FRAGMENT.includes('if(airHazeAmount>0.)gl_FragColor.rgb='));assert(sky.includes('if(airHorizonVisibility<1.)gl_FragColor.rgb='));
 assert(scene.includes('skyUniform.haze.value.set(p.fogColor)')&&scene.includes('scene.fog.color.set(p.fogColor)'));
 assert(scene.includes("color(skyUniform.haze.value,'fogColor')")&&scene.includes("color(scene.fog.color,'fogColor')"));
});
test('actual mood colors reproduce measured old direct-sRGB mismatch and exact corrected far haze at every exposure',()=>{
 const sunset=vec(moodFor('sunset','clear','low').fogColor),old=encode(aces(sunset,1.08),T.SRGBColorSpace),standard=encode(sunset,T.SRGBColorSpace);
 const d=old.map((x,i)=>(x-standard[i])*255);
 for(const [i,expected] of [9.31172,21.05860,22.43077].entries())assert(Math.abs(d[i]-expected)<.0001,JSON.stringify(d));
 for(const p of moodGrid())for(const exposure of [.45,.8,1.08,1.4,2.2]){
  const haze=vec(p.fogColor),expected=encode(haze,getUnlitUniformColorSpace(direct));
  const surface=encode(aces([.12,.51,.71],exposure),T.SRGBColorSpace),skyColor=encode(aces([.7,.2,.09],exposure),T.SRGBColorSpace);
  assert.deepEqual(mix(surface,expected,waterFactor(800-p.storm*370,p.storm)),expected);
  assert.deepEqual(mix(expected,skyColor,smooth(-.025,.075,-.025)),expected);
  // Standard exponential fog asymptotically reaches the same encoded hue.
  const fogFactor=1-Math.exp(-p.fogDensity*p.fogDensity*3800*3800);
  assert(fogFactor>1-1e-15,JSON.stringify(p));
 }
});
test('near water and above-horizon sky preserve exact direct output; intermediate blend is bounded and monotonic',()=>{
 for(const p of moodGrid())for(const exposure of [.6,1.08,1.8])for(const col of [[.02,.1,.2],[.8,.5,.14],[2.6,1.2,.5]]){
  const haze=vec(p.fogColor),target=encode(haze,T.SRGBColorSpace),base=encode(aces(col,exposure),T.SRGBColorSpace);
  for(const distance of [0,15,104.999,105])assert.deepEqual(mix(base,target,waterFactor(distance,p.storm)),base);
  for(const up of [.075,.1,.5,1])assert.deepEqual(mix(target,base,smooth(-.025,.075,up)),base);
  let last=-1;for(let distance=105;distance<=800;distance+=5){
   const f=waterFactor(distance,p.storm);assert(f>=last);last=f;const result=mix(base,target,f);
   assert(result.every((v,i)=>v>=Math.min(base[i],target[i])-1e-12&&v<=Math.max(base[i],target[i])+1e-12));
  }
 }
});
test('linear non-XR composer/reflection pass keeps the original linear blend exactly, including day cycle',()=>{
 const space=getUnlitUniformColorSpace(intermediate);assert.equal(space,T.LinearSRGBColorSpace);
 for(const p of moodGrid())for(const color of [[.03,.4,.2],[2.1,.8,.9]]){
  const haze=vec(p.fogColor),hazeOut=encode(haze,space),colOut=encode(color,space);
  for(const f of [0,.2,.5,.85,1]){
   assert.deepEqual(mix(colOut,hazeOut,f),mix(color,haze,f));
   assert.deepEqual(mix(hazeOut,colOut,f),mix(haze,color,f));
  }
 }
 for(const weather of ['clear','rain','fog','snow']){
  const a=vec(moodFor('day',weather,'high').fogColor),b=vec(moodFor('night',weather,'high').fogColor);
  for(const t of [0,.1,.5,.9,1]){const haze=mix(a,b,t),target=encode(haze,T.SRGBColorSpace);assert.deepEqual(mix([.1,.8,.5],target,1),target);}
 }
});
