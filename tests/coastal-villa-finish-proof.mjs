// Original material maps and real assembled villa geometry, not GPU/FPS.
import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import {createHash} from 'node:crypto';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
import {createVillaSurfaceTextures,projectVillaUV,decorateVillaExterior} from '../assets/drone/coastal-villa-finish.js';
const cv=()=>{const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:String(s).length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}};
globalThis.document={createElement(tag){return tag==='canvas'?cv():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const finish=createVillaSurfaceTextures();assert.equal(finish.textures.length,12);const mapBytes=finish.textures.reduce((s,t)=>s+t.image.data.byteLength,0);
assert.equal(mapBytes,1966080);for(const k of ['stone','wood','paver','mosaic']){const t=finish[k];assert.equal(t.map.colorSpace,T.SRGBColorSpace);assert.equal(t.normalMap.colorSpace,T.NoColorSpace);assert.equal(t.roughnessMap.colorSpace,T.NoColorSpace);assert(t.map.generateMipmaps&&t.normalMap.generateMipmaps&&t.roughnessMap.generateMipmaps);assert(t.map.wrapS===T.RepeatWrapping&&t.map.wrapT===T.RepeatWrapping);for(const x of [t.map,t.normalMap,t.roughnessMap])assert(x.image.data.some((v,i)=>i%4===0&&v!==x.image.data[0]));}
finish.textures.forEach(t=>t.dispose());
const g=new T.BoxGeometry(8,3,.2).toNonIndexed();g.translate(2,3,1);projectVillaUV(g,2);const uv=g.attributes.uv,ys=g.attributes.normal;assert.equal(Math.max(...uv.array),3);assert.equal(Math.min(...uv.array),-1);assert.equal(uv.count,ys.count);g.dispose();
let decor=0,occupied=0;const mats={},mat=(...a)=>new T.MeshStandardMaterial({color:a[0]});
for(const t of ['ivory','timber','charcoal','gold','warmStone','pavers','green','leaf'])mats[t]=mat('#ffffff');
const pieces=[];
const levels=[{n:'ground',lo:.12,hi:3.17,a:-16,b:-.65,z:8.8},{n:'middle',lo:3.47,hi:6.52,a:-16,b:-.93,z:8.7},{n:'penthouse',lo:6.82,hi:9.76,a:-16,b:-3.5,z:8.08}];
const pool={x:-19.22,z:-6.81,w:5.62,d:7.42};
const stat=decorateVillaExterior({box:(...q)=>{const [x,y,z,w,h,d]=q;assert(q.length===7);assert([x,y,z,w,h,d].every(Number.isFinite));pieces.push({x,y,z,w,h,d});decor++;},add:(g,m,x,y,z)=>{assert(Math.abs(z)>=9.91&&Math.abs(z)<=11.53);g.dispose();decor++;},mat,...mats,levels,roofTop:10.14,upper:3.47,third:6.82,floor:.12,pool});
assert.equal(stat.structuralChanges,0);assert.equal(stat.decorativePieces,decor);assert(decor>160&&decor<430);
for(const p of pieces){assert(p.x-p.w/2>=-22.51&&p.x+p.w/2<=22.62,'finish leaves existing parcel/gate veneer');assert(p.z-p.d/2>=-12&&p.z+p.d/2<=12);if(p.y-p.h/2<2.05&&p.y+p.h/2>0&&p.x+p.w/2>-22.25&&Math.abs(p.z)<2.4)occupied++;}
assert.equal(occupied,0,'open central entry route obstructed visually');Object.values(mats).forEach(m=>m.dispose());
const cache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz')));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});let m;
try{
 const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');const [{buildScene},{projects}]=await Promise.all(['scene','projects'].map(load));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})])),logo=new T.Texture();m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache:cache});const v=m.villa;assert(v&&v.root.userData.exteriorFinish.structuralChanges===0);
 function metrics(v){let triangles=0,meshes=0;const vertex=new Set();v.root.traverse(o=>{if(!o.isMesh)return;meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;for(const t of ['map','normalMap','roughnessMap'])if(o.material[t]?.name?.startsWith('AIR villa original'))vertex.add(o.material[t].name)});return{triangles,meshes,materials:vertex.size,solidCount:v.solids.length,solidDigest:createHash('sha256').update(JSON.stringify(v.solids)).digest('hex')}}
 const actual=metrics(v);assert.equal(actual.solidCount,543);assert.equal(actual.materials,12);
 // A new approved structural basement/driveway necessarily changes the whole-villa digest.
 assert(v.garage&&v.site.garageEntry&&v.garage.bays.length===10);
 assert.equal(actual.solidDigest,'2316704cec792eddf55c9c5af36a9d308da1c2cbf1375397dbb87fb9adebdc25');
 console.log(JSON.stringify({actual,mapBytes,decor,noCentralRouteTrim:occupied===0,basementAndOriginalMaterials:true}));
 textures.forEach(t=>t.dispose());logo.dispose();
}finally{m?.dispose();await server.close()}
