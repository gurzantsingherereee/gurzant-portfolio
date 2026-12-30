import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createStreetLampAssetPool} from '../assets/drone/street-lamp-asset.js';

function fixture(){
 const events={geometry:0,texture:0,bitmap:0,sourceMaterial:0};
 const image={width:4,height:4,close(){events.bitmap++}},texture=new T.Texture(image);
 texture.addEventListener('dispose',()=>events.texture++);
 const geometry=new T.BoxGeometry(1,2,1);geometry.addEventListener('dispose',()=>events.geometry++);
 const material=new T.MeshStandardMaterial({name:'street_lamp_01_glass',map:texture,color:'#fff0c2'});
 material.addEventListener('dispose',()=>events.sourceMaterial++);
 const root=new T.Group();
 for(let i=0;i<2;i++){const mesh=new T.Mesh(geometry,material);mesh.position.x=i*6;root.add(mesh)}
 return {root,geometry,material,texture,events};
}
test('full lamp source fetched once; exact geometry/texture shared, independent material/node leases',async()=>{
 const f=fixture();let loads=0;
 const pool=createStreetLampAssetPool(async()=>{loads++;return {scene:f.root}});
 const avenue=pool.acquire('same-full-glb'),survey=pool.acquire('same-full-glb');
 const [a,b]=await Promise.all([avenue.ready,survey.ready]);
 assert.equal(loads,1);assert.notEqual(a,b);assert.notEqual(a.children[0],b.children[0]);
 assert.equal(a.children[0].geometry,f.geometry);assert.equal(b.children[0].geometry,f.geometry);
 const am=a.children[0].material,bm=b.children[0].material;
 assert.equal(am.map,f.texture);assert.equal(bm.map,f.texture);assert.notEqual(am,bm);
 assert.equal(am,a.children[1].material);assert.equal(bm,b.children[1].material);
 bm.emissive.set('#ffcc82');bm.emissiveIntensity=.55;
 assert.equal(am.emissive.getHex(),f.material.emissive.getHex());assert.notEqual(am.emissive.getHex(),bm.emissive.getHex());
 let disposedA=0,disposedB=0;am.addEventListener('dispose',()=>disposedA++);bm.addEventListener('dispose',()=>disposedB++);
 avenue.dispose();avenue.dispose();
 assert.equal(disposedA,1);assert.equal(disposedB,0);assert.deepEqual(f.events,{geometry:0,texture:0,bitmap:0,sourceMaterial:0});
 survey.dispose();
 assert.equal(disposedB,1);assert.deepEqual(f.events,{geometry:1,texture:1,bitmap:1,sourceMaterial:1});
});
test('early exit never mounts late clone; re-entry while pending can reuse decode, then final release frees source',async()=>{
 let finish,loads=0;
 const f=fixture(),pool=createStreetLampAssetPool(()=>{loads++;return new Promise(resolve=>finish=resolve)});
 const abandoned=pool.acquire('lamp');abandoned.dispose();
 const reenter=pool.acquire('lamp');
 await Promise.resolve();assert.equal(loads,1);finish(f.root);
 assert.equal(await abandoned.ready,null);assert(await reenter.ready);
 assert.equal(f.events.geometry,0);reenter.dispose();assert.equal(f.events.geometry,1);
});
test('all leases closed before decode frees uncached resources and future entry reloads',async()=>{
 let resolver,loads=0;
 const pool=createStreetLampAssetPool(()=>{loads++;return new Promise(resolve=>resolver=resolve)});
 const one=pool.acquire('lamp');one.dispose();
 await Promise.resolve();const first=fixture();resolver(first.root);
 assert.equal(await one.ready,null);assert.equal(first.events.geometry,1);
 const two=pool.acquire('lamp');await Promise.resolve();assert.equal(loads,2);
 const second=fixture();resolver(second.root);assert(await two.ready);two.dispose();
 assert.equal(second.events.geometry,1);
});
test('failed shared load releases cache, subsequent entry retries without invalidating replacement',async()=>{
 let attempt=0;const f=fixture();
 const pool=createStreetLampAssetPool(async()=>{if(++attempt===1)throw Error('decode failed');return f.root});
 const a=pool.acquire('lamp'),b=pool.acquire('lamp');
 const errors=await Promise.allSettled([a.ready,b.ready]);assert(errors.every(r=>r.status==='rejected'));
 assert.equal(attempt,1);
 const c=pool.acquire('lamp');assert(await c.ready);assert.equal(attempt,2);
 a.dispose();b.dispose();assert.equal(f.events.geometry,0);
 c.dispose();assert.equal(f.events.geometry,1);
});
