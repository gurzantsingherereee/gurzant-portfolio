import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createOriginalInfillAssetPool} from '../assets/drone/infill-asset-pool.js';
function fixture(){
 const counts={geometry:0,material:0,texture:0,image:0,noUV:0};
 const image={width:2,height:2,close(){counts.image++}},texture=new T.Texture(image),material=new T.MeshStandardMaterial({map:texture,emissiveMap:texture,color:0xabc123});
 const good=new T.BoxGeometry(1,2,3),noUV=new T.BoxGeometry(2,3,4);noUV.deleteAttribute('uv');const root=new T.Group();
 root.add(new T.Mesh(good,material),new T.Mesh(good,material),new T.Mesh(noUV,material));
 good.addEventListener('dispose',()=>counts.geometry++);noUV.addEventListener('dispose',()=>counts.noUV++);material.addEventListener('dispose',()=>counts.material++);texture.addEventListener('dispose',()=>counts.texture++);
 return{root,counts,texture,material,good,noUV};
}
test('original infill leases isolate mutable node, material and texture wrappers; raw geometry and immutable image source live until final release',async()=>{
 const records=[],pool=createOriginalInfillAssetPool(async()=>{const q=fixture();records.push(q);return{scene:q.root};});
 const a=pool.acquire(),b=pool.acquire(),[A,B]=await Promise.all([a.ready,b.ready]),r=records[0];
 assert.deepEqual(pool.stats(),{loads:1,releases:0,refs:2,pending:false,decoded:true});
 assert.notEqual(A,B);assert.notEqual(A.children[0],B.children[0]);
 assert.equal(A.children[0].geometry,r.good);assert.equal(B.children[0].geometry,r.good);assert.equal(A.children[0].geometry,B.children[1].geometry);
 // Future missing-UV source must stay pristine when local facade adds UV.
 const gA=A.children[2].geometry,gB=B.children[2].geometry;assert.notEqual(gA,r.noUV);assert.notEqual(gA,gB);
 gA.setAttribute('uv',new T.BufferAttribute(new Float32Array(gA.attributes.position.count*2),2));assert.equal(gB.hasAttribute('uv'),false);assert.equal(r.noUV.hasAttribute('uv'),false);
 const mA=A.children[0].material,mB=B.children[0].material;assert.notEqual(mA,mB);assert.notEqual(mA,r.material);assert.equal(mA,A.children[1].material);
 const tA=mA.map,tB=mB.map;assert.notEqual(tA,tB);assert.notEqual(tA,r.texture);assert.equal(tA,mA.emissiveMap);assert.equal(tA.source,tB.source);assert.equal(tA.source,r.texture.source);
 mA.color.setHex(0xff0000);assert.equal(mB.color.getHex(),0xabc123);tA.offset.x=.75;assert.equal(tB.offset.x,0);A.position.x=9;assert.equal(B.position.x,0);
 let localTexture=0,localMaterial=0,localGeometry=0;
 tA.addEventListener('dispose',()=>localTexture++);mA.addEventListener('dispose',()=>localMaterial++);gA.addEventListener('dispose',()=>localGeometry++);
 a.dispose();a.dispose();assert.deepEqual([localTexture,localMaterial,localGeometry],[1,1,1]);assert.deepEqual(r.counts,{geometry:0,noUV:0,material:0,texture:0,image:0});assert.equal(pool.stats().refs,1);assert.equal(B.children[0].geometry,r.good);assert.equal(B.children[0].material.map.source,r.texture.source);
 b.dispose();assert.deepEqual(pool.stats(),{loads:1,releases:1,refs:0,pending:false,decoded:false});assert.deepEqual(r.counts,{geometry:1,noUV:1,material:1,texture:1,image:1});
 const c=pool.acquire();assert(await c.ready);assert.equal(records.length,2);c.dispose();assert.equal(pool.stats().releases,2);
});
test('pending original lease may be released early; a new consumer joins the one pending load; all abandoned resources retire',async()=>{
 let finish;const pool=createOriginalInfillAssetPool(()=>new Promise(r=>finish=r));
 const a=pool.acquire();await Promise.resolve();a.dispose();const b=pool.acquire();assert.equal(pool.stats().loads,1);
 const r=fixture();finish(r.root);assert.equal(await a.ready,null);assert(await b.ready);assert.equal(r.counts.image,0);b.dispose();assert.equal(r.counts.image,1);assert.equal(pool.stats().refs,0);
 let done;const empty=createOriginalInfillAssetPool(()=>new Promise(r=>done=r)),c=empty.acquire(),d=empty.acquire();await Promise.resolve();c.dispose();d.dispose();const rr=fixture();done(rr.root);assert.equal(await c.ready,null);assert.equal(await d.ready,null);assert.equal(rr.counts.image,1);assert.equal(empty.stats().releases,1);
});
test('failed shared original infill fetch does not poison a new lease or leak pending refs',async()=>{
 let rejects=0;const pool=createOriginalInfillAssetPool(async()=>{if(!rejects++)throw Error('fixture original fetch');return fixture().root});
 const a=pool.acquire(),b=pool.acquire();await assert.rejects(a.ready,/fixture original fetch/);await assert.rejects(b.ready,/fixture original fetch/);a.dispose();b.dispose();assert.equal(pool.stats().refs,0);
 const c=pool.acquire();assert(await c.ready);assert.equal(pool.stats().loads,2);c.dispose();assert.equal(pool.stats().releases,1);
});

