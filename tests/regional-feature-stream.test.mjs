import assert from 'node:assert/strict';
import {test,before,after} from 'node:test';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
function canvas(){return{width:512,height:144,getContext:()=>new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient(){return{addColorStop(){}}},createLinearGradient(){return{addColorStop(){}}}}, {get(t,k){return k in t?t[k]:()=>{}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return canvas();return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
let server,api;
before(async()=>{server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});api=await server.ssrLoadModule('/assets/drone/regional-feature-stream.js')});
after(async()=>server?.close());
const flat=(biome='farmland')=>({
 heightAt(x,z){return 12+(x%1000)*.001+(z%1000)*.0005},
 waterAt(x,z,r=0){return Math.abs(z-9360)<12+r?{kind:'lake',level:8}:null},
 continentalRoadNear(x,z,r=0){return Math.abs(x-10000)<4+r},
 continentSample(x,z){return {biome}}
});
const p={x:10035,z:9400};
const treeQuery=()=>[],hasTileAt=()=>true;
test('deterministic dry layout, physical road reservation and tier budgets',()=>{
 const profile=flat(),{planRegionalFeatures,REGIONAL_FEATURE_BUDGETS}=api;
 const first=planRegionalFeatures(p,profile,{tier:'high'}),second=planRegionalFeatures(p,profile,{tier:'high'});
 assert.deepEqual(first,second);
 assert.ok(first.fields.length>=1&&first.settlements.length>=1);
 assert.ok(first.fields.length<=REGIONAL_FEATURE_BUDGETS.high.fields&&first.settlements.length<=REGIONAL_FEATURE_BUDGETS.high.settlements);
 for(const b of first.occupied){
  for(let x=b.minX;x<=b.maxX;x+=.5)for(let z=b.minZ;z<=b.maxZ;z+=.5){
   assert.equal(profile.waterAt(x,z,.5),null);
   assert.equal(profile.continentalRoadNear(x,z,.5),false);
  }
 }
 for(let i=0;i<first.occupied.length;i++)for(let j=i+1;j<first.occupied.length;j++){
  const a=first.occupied[i],b=first.occupied[j];
  assert.ok(a.maxX+.69<=b.minX||b.maxX+.69<=a.minX||a.maxZ+.69<=b.minZ||b.maxZ+.69<=a.minZ);
 }
 assert.deepEqual(planRegionalFeatures({x:0,z:0},profile),{fields:[],settlements:[],occupied:[]});
 const whollyWet={...profile,waterAt(){return{kind:'lake'}}};
 assert.equal(planRegionalFeatures(p,whollyWet).fields.length,0);
});
test('grassland roadside additions require current tile/tree clearance; no blind placement',()=>{
 const profile=flat('grassland'),{planRegionalFeatures}=api;
 assert.equal(planRegionalFeatures(p,profile).settlements.length,0);
 assert.equal(planRegionalFeatures(p,profile,{nearObstacles:treeQuery,hasTileAt:()=>false}).fields.length,0);
 const clear=planRegionalFeatures(p,profile,{nearObstacles:treeQuery,hasTileAt});
 assert.ok(clear.settlements.length&&clear.fields.length);
 const allBlocked=()=>[{minX:9700,maxX:10300,minZ:9100,maxZ:9600}];
 assert.equal(planRegionalFeatures(p,profile,{nearObstacles:allBlocked,hasTileAt}).occupied.length,0);
});
test('real original GLB modules load before enabling solids, crop ground samples and cleanup',async()=>{
 const scene=new T.Scene(),profile=flat(),{createRegionalFeatureStream}=api;
 const layer=createRegionalFeatureStream(scene,{profile,tier:'low',nearObstacles:treeQuery,hasTileAt});
 layer.update(p);assert.ok(layer.stats.fields);assert.equal(layer.stats.solid,0);
 assert.equal(await layer.ready,true);
 assert.ok(layer.stats.solid>0,JSON.stringify(layer.stats));
 const house=scene.getObjectByName('bazaar-instance-House_Dhaba');assert.ok(house);
 let meshes=0;scene.traverse(o=>{if(o.name==='bazaar-instance-House_Dhaba'){assert.ok(o.isInstancedMesh);meshes++;}});
 assert.ok(meshes>=8);
 const before=layer.stats,solids=layer.nearObstacles(p.x,p.z,1000);assert.ok(solids.length);
 layer.setOrigin({x:p.x,z:p.z});scene.updateMatrixWorld(true);
 for(const b of solids)assert.ok(Number.isFinite(b.minY)&&b.maxY>b.minY);
 // Actual decoded per-primitive bounds fit surveyed solid model envelopes,
 // even after render origin rebase; no protected or unloaded city asset used.
 const modelItems=layer.layout.settlements.flatMap(s=>s.items),inst=new T.Matrix4();
 scene.traverse(o=>{
  if(!o.isInstancedMesh||!o.name.startsWith('bazaar-instance-'))return;
  const items=modelItems.filter(q=>o.name==='bazaar-instance-'+q.model);
  o.geometry.computeBoundingBox();
  for(let i=0;i<o.count;i++){
   o.getMatrixAt(i,inst);
   const box=o.geometry.boundingBox.clone().applyMatrix4(inst).applyMatrix4(o.matrixWorld),b=items[i].bounds;
   box.translate(new T.Vector3(p.x,0,p.z));
   assert.ok(box.min.x>=b.minX-.01&&box.max.x<=b.maxX+.01&&box.min.z>=b.minZ-.01&&box.max.z<=b.maxZ+.01&&box.min.y>=b.minY-.01&&box.max.y<=b.maxY+.01,o.name);
  }
 });
 const soil=scene.getObjectByName('Ground-following rural crop furrows');assert.ok(soil);
 const v=new T.Vector3(),pos=soil.geometry.attributes.position;
 for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(soil.matrixWorld);assert.ok(Math.abs(v.y-profile.heightAt(v.x+p.x,v.z+p.z)-.026)<.001)}
 const crop=scene.getObjectByName('Original local crop leaf clumps');assert.ok(crop&&crop.count<=api.REGIONAL_FEATURE_BUDGETS.low.plants);
 assert.ok(before.triangles<14000);
 layer.update({x:0,z:0});assert.equal(layer.stats.draws,0);assert.equal(layer.nearObstacles(p.x,p.z,1000).length,0);
 layer.setTier('high');layer.update(p);assert.equal(await layer.ready,true);assert.ok(layer.stats.fields<=api.REGIONAL_FEATURE_BUDGETS.high.fields);
 layer.dispose();assert.equal(scene.children.length,0);
 console.log('Actual GLB + crop low-budget submitted:',JSON.stringify(before));
});
test('asset-load failure never creates invisible solid collisions',async()=>{
 const scene=new T.Scene(),{createRegionalFeatureStream}=api;
 const layer=createRegionalFeatureStream(scene,{profile:flat(),frontageFactory(parent){const root=new T.Group();parent.add(root);return {root,ready:Promise.reject(Error('asset unavailable')),dispose(){root.removeFromParent()}}}});
 layer.update(p);assert.equal(await layer.ready,false);assert.equal(layer.stats.solid,0);layer.dispose();
});
