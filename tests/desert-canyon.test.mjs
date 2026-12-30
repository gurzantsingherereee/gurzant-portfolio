import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {DESERT_SITE} from '../assets/drone/continent-zoning.js';
import {desertMesaHeight} from '../assets/drone/desert-relief.js';
import {sandstonePixels,createSandstoneMaps,meterProjectUV,buildDesertScrub,disposeScrub} from '../assets/drone/desert-visuals.js';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
const base=createOrganicTerrainProfile(ORGANIC_CITY),profile=createContinentalProfile(base),s=DESERT_SITE;
test('local desert relief protects all courtyard and both approach axes; actual real profile has high varied mesas',()=>{
 let peak=0,checks=0;
 for(let i=-425;i<=425;i+=5)for(let j=-425;j<=425;j+=5){
  const h=desertMesaHeight(s.x+i,s.z+j);assert(Number.isFinite(h)&&h>=0&&h<90);
  if(Math.abs(i)<38||Math.abs(j)<27)assert.equal(h,0);peak=Math.max(peak,h);checks++;
 }
 assert(peak>70);
 let yMin=Infinity,yMax=-Infinity;
 for(let z=s.z-300;z<=s.z+300;z+=7){const a=profile.heightAt(s.x,z),b=profile.heightAt(s.x,z+1);assert(Math.abs(a-b)<.1);assert(!profile.waterAt(s.x,z,.5));yMin=Math.min(yMin,a);yMax=Math.max(yMax,a);}
 assert(yMax-yMin<15);console.log('desert samples',checks,'mesa peak',peak,'corridor relief',yMax-yMin);
});
test('real terrain mesh and collision floor agree at canyon walls and hamlet entry',()=>{
 const scene=new T.Scene(),layer=createContinentalTerrain(scene,{profile,tier:'low'});const dest={x:s.x,z:s.z,y:profile.heightAt(s.x,s.z)+5};
 for(let i=0;i<80;i++){layer.prepare(dest,{frameToken:i});layer.update(dest,{frameToken:i});}layer.setOrigin(s.x,s.z);scene.updateMatrixWorld(true);
 let worst=0,samples=0;
 for(let u=-245;u<=245;u+=17.7)for(let v=-245;v<=245;v+=18.4){const x=s.x+u,z=s.z+v,r=new T.Raycaster(new T.Vector3(u,500,v),new T.Vector3(0,-1,0)),hit=r.intersectObjects(layer.root.children,true).find(h=>h.object.name==='Continental terrain (sampled physical floor)');assert(hit,JSON.stringify({u,v}));worst=Math.max(worst,Math.abs(hit.point.y-profile.heightAt(x,z)));samples++;}
 assert(worst<.002);assert(samples>500);console.log('canyon floor probes',samples,'worst render/physics error',worst);layer.dispose();
});
test('local stone maps deterministic, nonconstant and quality-bounded; metre UVs valid',()=>{
 const a=sandstonePixels(),b=sandstonePixels();for(const k of ['base','normal','arm']){assert.deepEqual(a[k],b[k]);assert.equal(a[k].length,256*256*4);assert(new Set(a[k]).size>20);}
 const low=createSandstoneMaps(true),medium=createSandstoneMaps(false);assert(!low.normal&&!low.arm);assert(medium.normal&&medium.arm);assert.equal(low.map.colorSpace,T.SRGBColorSpace);assert.equal(medium.normal.colorSpace,T.NoColorSpace);
 const box=new T.BoxGeometry(2,3,4).toNonIndexed();meterProjectUV(box);assert.equal(box.attributes.uv.count,box.attributes.position.count);assert([...box.attributes.uv.array].every(Number.isFinite));box.dispose();low.dispose();medium.dispose();
});
test('ground cover is instanced, low bounded, outside protected centre axes and real terrain',()=>{
 const g=buildDesertScrub(profile,{x:s.x,z:s.z},true),matrix=new T.Matrix4(),pos=new T.Vector3();
 assert.equal(g.children.length,3);let count=0;
 for(const m of g.children.filter(o=>o.isInstancedMesh)){assert(m.isInstancedMesh);assert(m.count<=100);for(let i=0;i<m.count;i++){m.getMatrixAt(i,matrix);pos.setFromMatrixPosition(matrix);assert((Math.abs(pos.x)>=21&&Math.abs(pos.z)>=21)||(Math.abs(pos.x)>=5.8&&Math.abs(pos.z)>=17));assert(Math.abs(pos.y-profile.heightAt(pos.x+s.x,pos.z+s.z))<.05);count++;}}
 assert(count>50);const path=g.children.find(o=>o.name.startsWith('Dry worn'));const positions=path.geometry.attributes.position;for(let i=0;i<positions.count;i++){const x=positions.getX(i),z=positions.getZ(i);assert(Math.abs(x)<5.3);assert(Math.abs(positions.getY(i)-profile.heightAt(x+s.x,z+s.z)-.032)<.0002);}disposeScrub(g);
});
