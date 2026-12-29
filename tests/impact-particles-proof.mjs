// Real Three.js InstancedMesh CPU proof, no browser/GPU performance claim.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createImpactParticles,visualImpactReaction} from '../assets/drone/impact-particles.js';
const scene=new T.Scene(),fx=createImpactParticles(scene,{tier:'low',seed:8}),M=new T.Matrix4(),P=new T.Vector3();
const impact={x:20,y:1.4,z:-5,normal:{x:1,y:0,z:0},speed:13,surface:'building',floorY:.1};
assert.equal(scene.children.length,1);assert.equal(fx.root.children.length,3);
const refs=fx.root.children.map(m=>[m,m.geometry,m.material,m.instanceMatrix]);
function check(tier,cap){
 const s=fx.stats;assert.equal(s.tier,tier);assert.equal(s.cap,cap);assert(s.active<=cap);assert.equal(s.instances.reduce((a,b)=>a+b,0),s.active);assert(s.draws<=3);
 for(const [m,g,mat,buffer] of refs){assert.equal(m.geometry,g);assert.equal(m.material,mat);assert.equal(m.instanceMatrix,buffer);assert.equal(m.visible,m.count>0);
  for(let j=0;j<m.count;j++){m.getMatrixAt(j,M);assert(M.elements.every(Number.isFinite));P.setFromMatrixPosition(M);assert(P.y>=.099);assert(P.length()<1000);}
 }
}
assert.equal(fx.emit({...impact,speed:1}),0);assert.equal(fx.emit({...impact,surface:'pedestrian'}),0);assert.equal(fx.emit({...impact,surface:'ground'}),0);assert.equal(fx.emit({...impact,x:NaN}),0);
const low=fx.emit(impact);assert(low>5);check('low',16);assert.equal(fx.emit(impact),0,'resting contact debounce');
fx.update(.06);for(const [m] of refs)for(let j=0;j<m.count;j++){m.getMatrixAt(j,M);P.setFromMatrixPosition(M);assert(P.x>20,'debris must start away from contact normal');}
for(let i=0;i<12;i++){fx.emit({...impact,x:24+i,speed:27});check('low',16);}
assert.equal(fx.stats.active,16);const lowPeak=fx.stats;
fx.setTier('high');for(let i=0;i<12;i++){fx.emit({...impact,x:40+i,surface:'vehicle',speed:100});check('high',40);}assert.equal(fx.stats.active,40);const highPeak=fx.stats;
assert(highPeak.instances.every(n=>n>0),'actual sparks, dust, shards present');
fx.setTier('medium');check('medium',28);assert.equal(fx.stats.active,28);
fx.setTier('low');assert.equal(fx.stats.active,16);check('low',16);
for(let i=0;i<42;i++){fx.update(1/60);check('low',16);}assert.equal(fx.stats.active,0);assert.equal(fx.stats.draws,0);
fx.emit(impact);fx.update(10);assert.equal(fx.stats.active,0,'suspended tab discards expired effect');
fx.emit(impact);fx.clear();assert.equal(fx.stats.active,0);
const r=visualImpactReaction({speed:1000,normal:{x:2,z:0},surface:'vehicle'});assert.equal(r.normal.x,1);assert(r.recoil<=.18);assert(r.impulse<=5.5);assert.equal(r.restitution,.19);assert.equal(visualImpactReaction({speed:0}).recoil,0);
let disposal=0;for(const [m,g,mat] of refs){m.addEventListener('dispose',()=>disposal++);g.addEventListener('dispose',()=>disposal++);mat.addEventListener('dispose',()=>disposal++);}
fx.dispose();fx.dispose();assert.equal(disposal,9);assert.equal(scene.children.length,0);assert.equal(fx.emit(impact),0);
console.log(JSON.stringify({lowPeak,highPeak,decay:'all expired after 0.7 sec',disposalEvents:disposal,nonGraphicSurfaces:['building','vehicle'],geometry:'actual fixed Three.js instanced buffers',gpuFps:'not measured'}));
