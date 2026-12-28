import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
// This is a CPU-only build/runtime integration smoke; canvas and decoded image objects are mocked.
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const T=await import('three');
const {createServer}=await import('vite');
const nativeFetch=globalThis.fetch,nativeRequest=globalThis.Request;
globalThis.self=globalThis;
globalThis.ProgressEvent=globalThis.ProgressEvent||class{constructor(type,init){Object.assign(this,{type},init)}};
globalThis.Request=class extends nativeRequest{constructor(input,init){if(typeof input==='string'&&input.startsWith('/'))input='http://bazaar-qa.local'+input;super(input,init)}};
globalThis.fetch=async(input,init)=>{
 const url=typeof input==='string'?input:input.url;
 if(url.startsWith('http://bazaar-qa.local/')){const pathname=new URL(url).pathname;return new Response(await fs.readFile(root+pathname),{status:200,headers:{'Content-Type':'application/octet-stream'}})}
 return nativeFetch(input,init);
};
globalThis.createImageBitmap=async()=>({width:96,height:96,close(){}});
class FakeImage {
 constructor(){this.listeners={};this.width=1200;this.height=1200;this.naturalWidth=1200;this.naturalHeight=1200}
 addEventListener(name,fn){this.listeners[name]=fn} removeEventListener(name){delete this.listeners[name]}
 set src(v){this._src=v;queueMicrotask(()=>this.listeners.load?.call(this))} get src(){return this._src}
}
const ctx={fillRect(){},fillText(){},strokeRect(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},putImageData(){},createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}}};
globalThis.document={createElement(name){if(name==='canvas')return {width:0,height:0,getContext:()=>ctx};if(name==='img')return new FakeImage();throw Error(name)},createElementNS(ns,name){if(name==='img')return new FakeImage();throw Error(name)}};
const server=await createServer({root,server:{middlewareMode:true},appType:'custom'});
try{
 const m=await server.ssrLoadModule('/assets/drone/old-bazaar.js');
 const scene=new T.Scene();
 const a=m.createOldBazaar(scene,new Map(),false,{x:100,z:-100});
 if(a.root.position.x!==100||a.root.position.z!==-100)throw Error('coordinate');
 if(a.colliders.length!==39)throw Error('colliders');
 await a.ready;
 let inst=0,count=0,pbr=0;
 a.root.traverse(o=>{if(o.isInstancedMesh){inst++;count+=o.count;if(o.material?.map&&o.material?.normalMap&&o.material?.roughnessMap&&o.material?.aoMap)pbr++}});
 if(inst===0||count===0||pbr===0)throw Error('GLB load, instancing, PBR failed');
 a.update({x:100,z:-100},0,'rain','night');a.update({x:100,z:-100},1.4,'clear','day');
 const r=m.createBazaarFrontage(scene,[{model:'House_3',x:0,z:0,yaw:0},{model:'Rickshaw',x:3,z:2,yaw:1.2}],true);await r.ready;
 let reuse=0;r.root.traverse(o=>{if(o.isInstancedMesh)reuse++});if(!reuse)throw Error('Reusable kit');
 console.log(JSON.stringify({ok:true,instanceDraws:inst,totalInstances:count,embeddedPbrInstancedDraws:pbr,colliders:a.colliders.length,reuseInstanceDraws:reuse,rootChildren:a.root.children.length,weatherAndAnimation:'pass'}));
 r.dispose();a.dispose();
 if(scene.children.length!==0)throw Error('dispose');
}finally{await server.close()}
