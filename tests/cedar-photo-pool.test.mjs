import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createServer} from 'vite';
import {createOriginalInfillAssetPool} from '../assets/drone/infill-asset-pool.js';

function rawFixture(){
 const counts={geometry:0,material:0,texture:0,image:0},closed=[];
 const makeTexture=(id)=>{const image={width:2,height:2,close(){closed.push(id);counts.image++}},t=new T.Texture(image);t.name=id;t.addEventListener('dispose',()=>counts.texture++);return t};
 const raw=new T.Group(),geometry=new T.BoxGeometry(1,1,1);geometry.translate(0,.5,0);geometry.addEventListener('dispose',()=>counts.geometry++);
 const materials=['brick','stone'].map(kind=>{const map=makeTexture(kind+'-albedo'),normal=makeTexture(kind+'-normal'),arm=makeTexture(kind+'-arm');const m=new T.MeshStandardMaterial({map,normalMap:normal,roughnessMap:arm,aoMap:arm,metalnessMap:arm});m.name='cedar-real-'+kind;m.addEventListener('dispose',()=>counts.material++);return m});
 for(const [i,name] of ['InfillTownhouse','InfillBalcony'].entries()){const model=new T.Group();model.name=name;model.add(new T.Mesh(geometry,materials[i]));raw.add(model)}
 return{raw,geometry,materials,counts,closed};
}
const serverConfig={configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'};
const bounds={minX:-4,maxX:4,minZ:-4,maxZ:4,minY:0,maxY:10};
const homes=[{id:'tall',model:'House_3',x:0,y:0,z:0,yaw:0,bounds},{id:'low',model:'House_2',x:20,y:0,z:0,yaw:0,bounds}];
const plan={homes,archProps:[]};
const mountMesh=(kit)=>kit.root.getObjectByName('east-photo-instance-InfillTownhouse');
function factoryFixture({breakFinish=false}={}){
 const base=new T.MeshStandardMaterial({color:0xffc5a3});base.name='brick';const g=new T.BoxGeometry(1,1,1),calls=[];
 const frontageFactory=(parent,placements)=>{const root=new T.Group();parent.add(root);for(const p of placements){const mesh=new T.InstancedMesh(g,base,1);mesh.name=p.id;mesh.setMatrixAt(0,new T.Matrix4().makeTranslation(p.x,0,p.z));mesh.setColorAt(0,new T.Color('#aa7744'));if(breakFinish&&p.id==='low')mesh.setColorAt=()=>{throw Error('fixture finish write')};root.add(mesh)}
 const out={root,ready:Promise.resolve(root),disposed:false,dispose(){this.disposed=true;root.removeFromParent();root.clear()}};calls.push(out);return out};
 return{frontageFactory,calls,base,g};
}
const drain=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
test('Cedar shared photo wrappers retain independent Low/Medium/High bindings; last lease closes each raw bitmap once',async()=>{
 const server=await createServer(serverConfig);try{
 const {createCedarPhotoKit}=await server.ssrLoadModule('/assets/drone/cedar-real-style.js');
 const q=rawFixture(),pool=createOriginalInfillAssetPool(async()=>q.raw),a=pool.acquire(),b=pool.acquire(),[A,B]=await Promise.all([a.ready,b.ready]);
 const aa=A.children[0].children[0].material,bb=B.children[0].children[0].material;assert.notEqual(aa,bb);assert.notEqual(aa.map,bb.map);assert.equal(aa.map.source,bb.map.source);assert.equal(A.children[0].children[0].geometry,q.geometry);
 const ka=createCedarPhotoKit(A,'high',{ownsOriginalMaps:false}),kb=createCedarPhotoKit(B,'high',{ownsOriginalMaps:false});const bn=bb.normalMap,ba=bb.roughnessMap,an=aa.normalMap;
 let detached=0;an.addEventListener('dispose',()=>detached++);
 ka.setTier('low');assert.equal(detached,1);assert.equal(aa.normalMap,null);assert.equal(aa.roughnessMap,null);assert.equal(bb.normalMap,bn);assert.equal(bb.roughnessMap,ba);assert.equal(q.counts.image,0);
 ka.setTier('medium');assert.equal(aa.normalMap,null);assert(aa.roughnessMap);assert.equal(aa.aoMap,aa.roughnessMap);ka.setTier('high');assert.equal(aa.normalMap,an);assert.equal(bb.normalMap,bn);
 ka.dispose();a.dispose();assert.equal(q.counts.image,0);assert.equal(q.counts.geometry,0);assert.equal(kb.stats().boundTextures,6);assert.equal(bb.normalMap,bn);
 kb.dispose();b.dispose();assert.deepEqual(q.counts,{geometry:1,material:2,texture:6,image:6});assert.equal(new Set(q.closed).size,6);assert.deepEqual(pool.stats(),{loads:1,releases:1,refs:0,pending:false,decoded:false});
 }finally{await server.close()}
});
test('regional East Reach holders independently own finish clones; pending abandonment, reentry, and final retirement',async()=>{
 const server=await createServer(serverConfig);try{
 const {createEastReachArchitecture}=await server.ssrLoadModule('/assets/drone/east-reach-architecture.js');
 let complete,requests=0;const q=rawFixture(),pool=createOriginalInfillAssetPool(()=>{requests++;return new Promise(r=>complete=r)}),scene=new T.Scene();
 const mount=(tier)=>{const f=factoryFixture(),k=createEastReachArchitecture(scene,plan,{tier,frontageFactory:f.frontageFactory,cedarAssetPool:pool,anchor:{x:0,z:0}});return {k,...f}};
 const a=mount('low'),b=mount('high');await Promise.all([a.k.initialReady,b.k.initialReady]);await drain();assert.equal(pool.stats().refs,2);assert.equal(requests,1);
 assert(a.k.root.getObjectByName('tall'));a.k.dispose();assert.equal(pool.stats().refs,1);complete(q.raw);assert.equal(await a.k.ready,false);assert.equal(await b.k.ready,true);assert.equal(b.k.stat.photoBuildings,1);assert(!b.k.root.getObjectByName('tall'));assert(mountMesh(b.k));
 const c=mount('medium');assert(await c.k.ready);assert.equal(pool.stats().refs,2);assert.equal(requests,1);assert.equal(mountMesh(c.k).geometry,mountMesh(b.k).geometry);
 const bm=mountMesh(b.k).material,cm=mountMesh(c.k).material,finishB=b.k.root.getObjectByName('low').material,finishC=c.k.root.getObjectByName('low').material;
 assert.notEqual(bm,cm);assert.equal(bm.map.source,cm.map.source);assert.notEqual(finishB,finishC);assert.equal(finishB.map,bm.map);assert.equal(finishC.map,cm.map);assert(bm.normalMap);assert.equal(cm.normalMap,null);
 c.k.setTier('low');assert.equal(cm.roughnessMap,null);assert.equal(finishC.roughnessMap,null);assert(bm.roughnessMap);assert(finishB.roughnessMap);assert.equal(q.counts.image,0);
 let finishDisposed=0;finishC.addEventListener('dispose',()=>{assert.equal(finishC.map,null);assert.equal(q.counts.image,0);finishDisposed++});c.k.dispose();assert.equal(finishDisposed,1);assert.equal(q.counts.image,0);assert.equal(q.counts.geometry,0);assert(bm.normalMap);assert.equal(pool.stats().refs,1);
 b.k.dispose();assert.equal(q.counts.image,6);assert.equal(q.counts.geometry,1);assert.equal(scene.children.length,0);assert.equal(pool.stats().refs,0);
 const d=mount('low');await d.k.initialReady;await drain();assert.equal(requests,2);const fresh=rawFixture();complete(fresh.raw);assert(await d.k.ready);d.k.dispose();assert.equal(fresh.counts.image,6);assert.equal(pool.stats().releases,2);
 }finally{await server.close()}
});
test('shared photo failure leaves each exact older facade fallback intact and finish-write errors restore original binding',async()=>{
 const server=await createServer(serverConfig);try{
 const {createEastReachArchitecture}=await server.ssrLoadModule('/assets/drone/east-reach-architecture.js');
 const scene=new T.Scene(),q=rawFixture();let requests=0;const pool=createOriginalInfillAssetPool(async()=>{if(++requests===1)throw Error('fixture shared decode failure');return q.raw});
 const mount=(breakFinish=false)=>{const f=factoryFixture({breakFinish}),k=createEastReachArchitecture(scene,plan,{tier:'high',frontageFactory:f.frontageFactory,cedarAssetPool:pool,anchor:{x:0,z:0}});return{k,...f}};
 const a=mount(),b=mount();assert(await a.k.ready);assert(await b.k.ready);assert.equal(requests,1);assert.equal(pool.stats().refs,0);for(const {k,calls} of[a,b]){assert.equal(k.stat.photoFallback,true);assert.equal(k.stat.photoBuildings,0);assert(k.root.getObjectByName('tall'));assert.equal(calls[2].disposed,false);k.dispose()}
 const c=mount(true),original=c.k.root.getObjectByName('low'),colour=original.instanceColor.array.slice();assert(await c.k.ready);assert.equal(c.k.stat.photoFallback,true);assert(c.k.root.getObjectByName('tall'));assert.equal(original.material,c.base);assert.deepEqual(original.instanceColor.array,colour);assert.equal(c.k.stat.photoMaterials,0);assert.equal(pool.stats().refs,0);assert.equal(q.counts.image,6);c.k.dispose();assert.equal(scene.children.length,0);
 }finally{await server.close()}
});
