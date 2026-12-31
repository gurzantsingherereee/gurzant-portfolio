// Actual Capital forest A/B, untouched original baseline option, CPU only.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate} from '../assets/drone/southeast-geography-candidate.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
installGLTFTestTransport();
function canvas(){const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}
globalThis.document={createElement(tag){return tag==='canvas'?canvas():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return{addEventListener(){},removeAttribute(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url)))),server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const sha=v=>createHash('sha256').update(v).digest('hex'),hashArray=a=>sha(Buffer.from(a.buffer,a.byteOffset,a.byteLength));
let model=null,baseline=null,highway=null;
try{
 const [{buildScene},{projects},forest]=await Promise.all(['scene','projects','forest-vegetation'].map(n=>server.ssrLoadModule('/assets/drone/'+n+'.js')));
 const baselinePath=process.argv.find(s=>s.startsWith('--original-source='))?.slice('--original-source='.length);
 let original=forest,originalHash=null;
 if(baselinePath){const source=fs.readFileSync(baselinePath,'utf8');originalHash=sha(source);const code=source.replace("from 'three'","from "+JSON.stringify(import.meta.resolve('three'))).replace("from './forest-foliage.js'","from "+JSON.stringify(new URL('../assets/drone/forest-foliage.js',import.meta.url).href));original=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));}
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})]));
 model=buildScene(null,textures,new T.Texture(),true,{deferHDR:true,laneCache});
 const a=model.forestVegetation,P=a.placements,trees=P.filter(p=>p.tree);assert.equal(P.length,2068);assert.equal(trees.length,685);
 const baselineScene=new T.Scene();baseline=original.createForestVegetation(baselineScene,P,{tier:'low',spatialSelection:false});
 const start=performance.now(),index=forest.createForestSelectionIndex(P),indexMS=performance.now()-start;
 function makeCase(tier,i,extra=false){const mode=i%4,key=['city','mountain','riparian','remote'][mode],tree=trees[(i*47)%trees.length],x=mode===0?-220+(i*41)%475:mode===1?tree.x:mode===2?570+(i*11)%38:2000+(i*31)%400,z=mode===0?-210+(i*53)%550:mode===1?tree.z:mode===2?-680+(i*37)%300:2000;
 const height=[2,12,54,90][extra?Math.floor(i/4)%4:(i*13)%4],y=model.terrainProfile.heightAt(x,z)||0,camera=new T.PerspectiveCamera(62,1.75,.1,1600),heading=i*.731;camera.position.set(x,y+height+2,z);camera.lookAt(x+Math.sin(heading)*100,y+Math.min(height,10),z+Math.cos(heading)*100);camera.updateMatrixWorld(true);return{tier,camera,context:{player:{x,y:y+height,z},height},key};}
 const cases=[];for(const t of ['low','medium','high'])for(let i=0;i<150;i++)cases.push(makeCase(t,i));
 const by=Object.fromEntries(['city','mountain','riparian','remote'].map(k=>[k,{queries:0,candidates:0,baseline:0,active:0}])),allSignatures=[],comp={old:0,selected:0,groupBuild:0},batchSizes=new Map(),kindCounts=new Map(),lastKeys={};
 for(const p of P)kindCounts.set(p.kind,(kindCounts.get(p.kind)||0)+1);
 a.root.traverse(o=>{if(o.isInstancedMesh){const k=o.userData.kind+':'+o.userData.forestLOD;batchSizes.set(k,(batchSizes.get(k)||0)+1)}});
 for(const q of cases){const old=original.selectForest(P,q.camera,q.tier,q.context),actual=forest.selectForest(P,q.camera,q.tier,q.context,index);assert.deepEqual(actual,old);allSignatures.push(actual);const stats=by[q.key],n=index.candidates(q.camera.position,forest.FOREST_BUDGETS[q.tier],q.context.height).length;stats.queries++;stats.candidates+=n;stats.baseline+=P.length;stats.active+=Object.values(old).reduce((n,v)=>n+v.length,0);
 // Exact key changes for this direct accepted-refresh corpus; not measured
 // GPU upload counts. Count only source-list scans from changed LOD batches.
 const keys=Object.fromEntries(Object.entries(old).map(([k,v])=>[k,v.join(',')+';'+q.tier+(k==='far'?';'+(q.context.height>=27?'aerial':Math.round(q.camera.position.x/4)+':'+Math.round(q.camera.position.z/4)):'')]));
 const changed=Object.keys(keys).filter(k=>keys[k]!==lastKeys[k]);if(changed.length)comp.groupBuild+=Object.values(old).reduce((n,v)=>n+v.length,0);
 for(const [key,mul] of batchSizes){const [kind,lod]=key.split(':');if(!changed.includes(lod))continue;comp.old+=mul*kindCounts.get(kind);comp.selected+=mul*old[lod].filter(i=>P[i].kind===kind).length;}Object.assign(lastKeys,keys);}
 function measure(fn){let sum=0;const t=performance.now();for(let repeat=0;repeat<3;repeat++)for(const q of cases){const r=fn(q);sum+=r.near.length+r.mid.length+r.far.length+r.under.length}return{ms:performance.now()-t,sum}}
 const linear=q=>original.selectForest(P,q.camera,q.tier,q.context),spatial=q=>forest.selectForest(P,q.camera,q.tier,q.context,index);
 measure(linear);measure(spatial);const before=[],after=[];for(let i=0;i<5;i++){const x=i%2?measure(spatial):measure(linear),y=i%2?measure(linear):measure(spatial);assert.equal(x.sum,y.sum);before.push((i%2?y:x).ms);after.push((i%2?x:y).ms);}
 const geomCache=new WeakMap(),texCache=new WeakMap();function geom(g){if(!geomCache.has(g))geomCache.set(g,sha(JSON.stringify({name:g.name,attrs:Object.fromEntries(Object.entries(g.attributes).map(([k,v])=>[k,[v.itemSize,v.normalized,hashArray(v.array)]])),index:g.index?hashArray(g.index.array):null})));return geomCache.get(g);}
 function tex(t){if(!t)return null;if(!texCache.has(t))texCache.set(t,{name:t.name,format:t.format,colorSpace:t.colorSpace,type:t.type,bytes:hashArray(t.source.data.data),width:t.source.data.width,height:t.source.data.height});return texCache.get(t);}
 function rendered(kit){const rows=[];kit.root.updateWorldMatrix(true,true);kit.root.traverse(o=>{if(!o.isInstancedMesh)return;const m=o.material;rows.push({name:o.name,count:o.count,visible:o.visible,castShadow:o.castShadow,receiveShadow:o.receiveShadow,ids:o.userData.instanceIds,geometry:geom(o.geometry),world:o.matrixWorld.elements,matrices:hashArray(o.instanceMatrix.array.subarray(0,o.count*16)),colors:o.instanceColor?hashArray(o.instanceColor.array.subarray(0,o.count*3)):null,mat:{name:m.name,color:m.color.toArray(),alphaTest:m.alphaTest,roughness:m.roughness,metalness:m.metalness,side:m.side,key:m.customProgramCacheKey(),map:tex(m.map)},matrixVersion:o.instanceMatrix.version,colorVersion:o.instanceColor?.version});});return{stats:{...kit.stats},hash:sha(JSON.stringify(rows))};}
 const renders=[],updates=[];for(const tier of ['low','medium','high'])for(let i=0;i<64;i++){const q=makeCase(tier,i,true);baseline.update(q.camera,tier,q.context);a.update(q.camera,tier,q.context);const expected=rendered(baseline),actual=rendered(a);assert.deepEqual(actual,expected);renders.push(actual);
 const n=a.stats.updates;for(let j=0;j<5;j++){baseline.update(q.camera,tier,q.context);a.update(q.camera,tier,q.context);}assert.equal(a.stats.updates,n);assert.deepEqual(rendered(a),rendered(baseline));updates.push(n);}
 // Actual accepted North Connector road cut re-seats existing surveyed
 // roots and colliders on its rendered floor without moving X/Z.
 const old=new Map(P.map(p=>[p.id,{x:p.x,y:p.y,z:p.z,centerY:p.center.y,r:p.sphere.radius}])),oldColliders=new Map(model.colliders.map(b=>[b.id,{...b}]));
 highway=createContinentalHighway(model.scene,{terrain:createContinentalProfile(model.terrainProfile,{capitalGround:model.organicTerrain.ground,capitalGrid:model.organicTerrain.stats.grid,geography:southeastGeographyCandidate}),groundMesh:model.organicTerrain.ground,material:model.roadMaterial?.material||model.roadMaterial});
 const regraded=highway.regradeForest(model),changed=P.filter(p=>p.y!==old.get(p.id).y);assert.equal(changed.length,regraded);assert(regraded>0);
 const byXZ=new Map(P.map(p=>[p.x+':'+p.z,p.y])),changedIds=new Set(changed.map(p=>p.id));assert.equal(baseline.regrade((x,z)=>byXZ.get(x+':'+z),p=>changedIds.has(p.id)),regraded);
 let trunkChecks=0;for(const p of P){const o=old.get(p.id);assert.equal(p.x,o.x);assert.equal(p.z,o.z);assert.equal(p.sphere.radius,o.r);assert(Math.abs(p.center.y-o.centerY-(p.y-o.y))<1e-9);if(p.tree){const q=model.colliders.find(b=>b.id===p.id),before=oldColliders.get(p.id);assert(q&&before);assert.equal(q.minX,before.minX);assert.equal(q.maxX,before.maxX);assert.equal(q.minZ,before.minZ);assert.equal(q.maxZ,before.maxZ);assert(Math.abs(q.minY-before.minY-(p.y-o.y))<1e-9);assert(Math.abs(q.maxY-before.maxY-(p.y-o.y))<1e-9);trunkChecks++;}}
 assert.deepEqual(rendered(a),rendered(baseline));for(let i=0;i<18;i++){const q=makeCase('high',i,true);baseline.update(q.camera,q.tier,q.context);a.update(q.camera,q.tier,q.context);assert.deepEqual(rendered(a),rendered(baseline));}
 function med(a){return [...a].sort((x,y)=>x-y)[2]}
 const release=new Set();a.root.traverse(o=>{if(o.isInstancedMesh)release.add(o.geometry)});let disposed=0;for(const g of release)g.addEventListener('dispose',()=>disposed++);
 baseline.dispose();baseline=null;highway.dispose();highway=null;model.dispose();model=null;assert.equal(disposed,release.size);
 console.log(JSON.stringify({originalBaselineSHA:originalHash,actualPlacements:P.length,treeCount:trees.length,underCount:P.length-trees.length,cells:index.cells,indexMS,selectionQueries:cases.length,exactOrderedSelectionSHA:sha(JSON.stringify(allSignatures)),regions:by,conditionalCompactionSourceIterations:comp,isolated1350QueryCPUms:{baseline:before,optimized:after,baselineMedian:med(before),optimizedMedian:med(after)},exactRenderSnapshots:renders.length,renderSnapshotSHA:sha(JSON.stringify(renders)),stationaryChecks:renders.length*5,regraded,postRegradeSnapshots:18,trunkChecks,disposedGeometries:disposed,physicalGPUFPS:'not tested'}));
}finally{baseline?.dispose();highway?.dispose();model?.dispose();await server.close()}
