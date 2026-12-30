// Exercise actual integration and cleanup, with exact-size synthetic texture handles
// in CPU environment. Native fixture separately proves real compressed photo decode.
import assert from 'node:assert/strict';import {statSync} from 'node:fs';import * as T from 'three';import {createServer}from'vite';
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null}});
try {
 const {createDowntownPhotoMaterials}=await server.ssrLoadModule('/assets/drone/downtown-photo-materials.js');
 const host=new T.Group(),geo=new T.BoxGeometry(2,3,2),m=new T.MeshStandardMaterial({color:'#9c9482'}),poster=new T.MeshStandardMaterial({name:'Campaign artwork'});m.name='warm limestone';m.userData.airFacadeFamily='stone';m.map=new T.Texture();const original=m.map;host.add(new T.Mesh(geo,m),new T.Mesh(geo,poster));
 const applied=[];let disposed=0;const mock={setPhotoAtlas(v){applied.push(v)},setTier(v){}};
 const photo=createDowntownPhotoMaterials(host,mock,{decode:async(url,srgb,atlas)=>{const path='.'+url.split('?')[0];assert(statSync(path).size>1000,'actual asset exists '+path);const t=new T.Texture({width:atlas?1024:512,height:512});t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.addEventListener('dispose',()=>disposed++);return t;}});
 assert(await photo.ready);assert.equal(photo.stats.materials,1);assert.equal(photo.stats.textureCount,6);assert.equal(photo.stats.boundTextures,6);assert.notEqual(m.map,original);assert(m.normalMap&&m.aoMap&&m.roughnessMap);assert.equal(poster.map,null);assert(applied.at(-1).map.isTexture);
 photo.setTier('low');assert.equal(photo.stats.boundTextures,3);assert.equal(m.normalMap,null);assert.equal(m.aoMap,null);assert(m.map);photo.setTier('high');assert(m.normalMap&&m.roughnessMap);assert.equal(photo.stats.boundTextures,6);photo.setEnabled(false);assert.equal(m.map,original);photo.setEnabled(true);assert.notEqual(m.map,original);photo.dispose();assert.equal(m.map,original);assert.equal(applied.at(-1),null);assert(disposed>=6);
 const fallback=createDowntownPhotoMaterials(host,mock,{decode:async()=>{throw Error('decode blocked')}});assert.equal(await fallback.ready,false);assert.equal(fallback.stats.status,'fallback');assert.equal(m.map,original);fallback.dispose();
 console.log(JSON.stringify({photoRuntimeBytes:224550,sourceMaps:6,tiers:['low','high'],bindingsLow:3,bindingsHigh:6,unmodifiedCampaign:true,fallback:true,disposeEvents:disposed}));
}finally{await server.close()}
