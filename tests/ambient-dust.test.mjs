import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {createAmbientDust,DUST_CAP} from '../assets/drone/ambient-dust.js';
const ground={heightAt:()=>5,waterAt:(x,z)=>z<0?{kind:'sea',level:5}:null,groundMaterialAt:()=> 'grass'};
const tick=(m,p,seconds,opts={})=>{for(let i=0;i<seconds*60;i++)m.update(p,i/60,1/60,opts)};
test('dry near-ground drone/vehicle only; low off; bounded gpu data',()=>{
 const scene=new T.Scene(),d=createAmbientDust(scene,{terrain:ground,tier:'low'}),p={x:0,y:8,z:10,vx:0,vz:0,yaw:0};
 tick(d,p,5);assert.equal(d.stats.draws,0);assert.equal(d.stats.active,0);
 d.setTier('high');tick(d,p,5);assert.ok(d.stats.active>1);assert(d.stats.active<=DUST_CAP.high);
 assert.equal(d.mesh.geometry.drawRange.count,d.stats.active);assert.equal(d.stats.draws,1);
 d.setTier('medium');assert(d.stats.active<=DUST_CAP.medium);assert.equal(d.mesh.geometry.attributes.position.count,40);
 tick(d,{...p,y:25},3);assert.equal(d.stats.active,0);
 tick(d,{...p,y:5.1,vz:-8},4,{mode:'car'});assert.ok(d.stats.active>1);
 tick(d,{...p,y:5.1,vz:0},2,{mode:'car'});assert.equal(d.stats.active,0);
 tick(d,{...p,y:5.1,vz:-8},2,{mode:'car',weather:'rain'});assert.equal(d.stats.active,0);
 tick(d,{...p,z:-10},5);assert.equal(d.stats.active,0);
 d.dispose();assert.equal(scene.children.length,0);tick(d,p,2);assert.equal(d.stats.active,0);assert.equal(d.stats.closed,true);
});
test('same seed and input are deterministic; coordinates stay local at continental distances',()=>{
 const p={x:1125007.125,y:7,z:550010.25,vx:.3,vz:-.15,yaw:.35};
 const a=createAmbientDust(new T.Scene(),{terrain:ground,tier:'high',seed:1}),b=createAmbientDust(new T.Scene(),{terrain:ground,tier:'high',seed:1});
 tick(a,p,3);tick(b,p,3);assert(a.stats.active>0);assert.deepEqual(a.stats,b.stats);
 const aa=a.mesh.geometry.getAttribute('position').array,bb=b.mesh.geometry.getAttribute('position').array;assert.deepEqual(aa,bb);
 assert(Math.abs(a.mesh.position.x-p.x)<8);assert(Math.abs(a.mesh.position.z-p.z)<8);
 for(let i=0;i<a.stats.active;i++){assert(Math.abs(aa[i*3])<14);assert(Math.abs(aa[i*3+2])<14);assert(aa[i*3+1]>=5.08)}
 a.update({...p,x:p.x-50000},4,.01);assert.equal(a.stats.active,0);
 a.dispose();b.dispose();
});

test('surface-aware footsteps and subtle sand breeze share bounded pool',()=>{
 const scene=new T.Scene();let kind='gravel';const profile={heightAt:()=>5,waterAt:()=>null,groundMaterialAt:()=>kind};
 const d=createAmbientDust(scene,{terrain:profile,tier:'medium',seed:942});const p={x:10,y:5.025,z:10,yaw:0,vx:0,vz:-4.5};
 tick(d,p,3,{mode:'walk'});assert(d.stats.active>0);assert(d.stats.active<=DUST_CAP.medium);assert.equal(d.stats.draws,1);
 const widths=d.mesh.geometry.attributes.aDustSize.array.slice(0,d.stats.active);assert([...widths].every(n=>n<.55));
 kind='paving';tick(d,p,3,{mode:'walk'});assert.equal(d.stats.active,0);
 kind='grass';tick(d,p,3,{mode:'walk'});assert.equal(d.stats.active,0);
 kind='sand';d.setTier('high');tick(d,{...p,vz:0},4,{mode:'walk'});assert(d.stats.active>0&&d.stats.active<=5);assert.equal(d.stats.draws,1);
 tick(d,{...p,vz:0},2,{mode:'walk',weather:'rain'});assert.equal(d.stats.active,0);
 d.setTier('medium');tick(d,{...p,vz:0},4,{mode:'walk'});assert.equal(d.stats.active,0);
 d.setTier('low');tick(d,p,3,{mode:'walk'});assert.equal(d.stats.active,0);assert.equal(d.stats.draws,0);
 d.dispose();assert.equal(scene.children.length,0);
});
