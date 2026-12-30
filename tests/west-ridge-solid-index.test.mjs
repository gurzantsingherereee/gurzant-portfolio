// Exact survey broad-phase parity on inclusive AABB edge and actual authored
// country/market route, including static-block refusal and live callback order.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {setupWestRail} from './west-foothill-rail-fixture.js';
import {createWestFoothillRail} from '../assets/drone/west-foothill-rail.js';
import {combineRegionalShuttles} from '../assets/drone/regional-shuttle.js';
import {createWestRidgeOccupied,planWestRidgeRail} from '../assets/drone/west-ridge-rail.js';

test('immutable West Ridge solids preserve inclusive boundaries, malformed/large fallback and dynamic callback semantics',()=>{
 const boxes=Array.from({length:180},(_,i)=>({minX:(i%15-7)*16.13,maxX:(i%15-7)*16.13+5.5,minZ:Math.floor(i/15)*17.23-90,maxZ:Math.floor(i/15)*17.23-84}));
 boxes.push({minX:-1600,maxX:1600,minZ:-1,maxZ:1},{minX:16,maxX:16,minZ:16,maxZ:16},
  {minX:-Infinity,maxX:-1500,minZ:12,maxZ:19},{minX:3000000000,maxX:3000000001,minZ:0,maxZ:1},
  {minX:50,maxX:49,minZ:50,maxZ:49},{minX:NaN,maxX:2,minZ:0,maxZ:1});
 const market=boxes.slice(4,82).map(b=>({...b,minX:b.minX-18000,maxX:b.maxX-18000,minZ:b.minZ-7900,maxZ:b.maxZ-7900}));
 const moving={minX:900,maxX:901,minZ:-100,maxZ:-99},oldCalls=[],newCalls=[];
 const old=createWestRidgeOccupied(boxes,market,(...v)=>{oldCalls.push(v);return [moving]},false),
 next=createWestRidgeOccupied(boxes,market,(...v)=>{newCalls.push(v);return [moving]},true);
 let comparisons=0;
 function check(x,z,r){assert.equal(next(x,z,r),old(x,z,r),JSON.stringify({x,z,r}));comparisons++;}
 for(const b of [...boxes,...market,moving])for(const r of [0,.25,1.25,33.6])for(const eps of [-1e-7,0,1e-7]){
  check(b.minX-r+eps,b.minZ-r+eps,r);check(b.maxX+r+eps,b.maxZ+r+eps,r);
  check(b.minX-r+eps,(b.minZ+b.maxZ)/2,r);check((b.minX+b.maxX)/2,b.maxZ+r+eps,r);
 }
 for(let z=-200;z<200;z+=6.83)for(let x=-180;x<180;x+=5.51)check(x,z,.25);
 for(const r of [-1,Infinity,NaN,1e10])check(0,0,r);
 check(3e9,.6,.25);check(-2e9,16,.25);check(NaN,0,.25);
 assert.deepEqual(newCalls,oldCalls,'dynamic callback invoked at exactly same coordinates in the same order');
 assert(comparisons>16000);console.log({occupancyComparisons:comparisons,dynamicCalls:newCalls.length});
});

test('actual West Ridge rail planner returns identical 19km survey, pierDs, stations and both physical approaches',async()=>{
 const cache=await fs.mkdtemp(path.join(os.tmpdir(),'west-ridge-index-'));
 installGLTFTestTransport();
 const prevDocument=globalThis.document,fakeCanvas=()=>{const grad=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText(s){return {width:String(s).length*12}}};return{width:640,height:144,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}};
 globalThis.document={createElement(tag){if(tag==='canvas')return fakeCanvas();if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
 const server=await createServer({root:process.cwd(),configFile:false,cacheDir:cache,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
 let model;
 try{
  const {planWestRidgeMarket}=await server.ssrLoadModule('/assets/drone/west-ridge-market.js');
  const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js'),{projects}=await server.ssrLoadModule('/assets/drone/projects.js');
  const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
  model=buildScene(null,textures,logo,true,{deferHDR:true});
  const f=setupWestRail(),rail=createWestFoothillRail(f.scene,f.opts),network=combineRegionalShuttles(f.ra,rail),market=planWestRidgeMarket(f.west);assert(market&&rail);
  // Exactly the original full scene's startup collider collection, the
  // same source passed into the West Ridge survey by startDrone. No padded
  // synthetic fixture or generated duplicate boxes.
  const actualBounds=[...model.colliders];assert(actualBounds.length>1000);
  const opts={...f.opts,profile:market.profile,roadSample:(x,z)=>market.sample(x,z)||f.opts.roadSample(x,z),existingShuttle:network,westCorridor:f.west,westMarket:market,solidBounds:actualBounds};
  const oldDebug=[],newDebug=[],old=planWestRidgeRail({...opts,debug:oldDebug,indexedSolids:false}),next=planWestRidgeRail({...opts,debug:newDebug});assert(old&&next);
  assert.deepEqual(next,old);assert.deepEqual(newDebug,oldDebug);
  assert(old.length>19000&&old.probes>35000&&old.pierDs.length>2500&&old.approaches.length===2);
  // Deliberately occupy an exact surveyed ribbon point on the otherwise
  // real line; the optimized planner must reject with the same first cause.
  const row=old.rows[Math.floor(old.rows.length*.6)],block={minX:row.x-.5,maxX:row.x+.5,minZ:row.z-.5,maxZ:row.z+.5},
   blocked={...opts,solidBounds:[...opts.solidBounds,block]},a=[],b=[];
  assert.equal(planWestRidgeRail({...blocked,debug:a,indexedSolids:false}),null);
  assert.equal(planWestRidgeRail({...blocked,debug:b}),null);
  assert.deepEqual(a,b);assert.equal(a[0].reason,'solid');
  console.log({solidBounds:opts.solidBounds.length,marketBounds:market.solids.length,routeRows:old.rows.length,probes:old.probes,pierCount:old.pierDs.length,approachPoints:old.approaches.map(a=>a.points.length),distance:old.length,firstBlock:a[0]});
  network.dispose();f.original.dispose();
 }finally{model?.dispose();globalThis.document=prevDocument;await server.close();await fs.rm(cache,{recursive:true,force:true});}
});
