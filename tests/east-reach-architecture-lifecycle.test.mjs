import {test} from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {createServer} from 'vite';
test('the exact original detailed fallback remains visible before and after a photo source failure',async()=>{
 const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
 try {
  const {createEastReachArchitecture}=await server.ssrLoadModule('/assets/drone/east-reach-architecture.js');const scene=new T.Scene(),calls=[];
  const frontageFactory=(parent,placements)=>{const root=new T.Group();parent.add(root);for(const p of placements){const o=new T.Object3D();o.name=p.id;root.add(o)}let disposed=false;const out={root,ready:Promise.resolve(root),dispose(){disposed=true;root.removeFromParent();root.clear()},get disposed(){return disposed}};calls.push({placements,out});return out};
  let reject;const loadPhoto=()=>new Promise((_,r)=>reject=r);const bound={minX:-4,maxX:4,minZ:-4,maxZ:4,minY:0,maxY:10},homes=[{id:'tall',model:'House_3',x:0,y:0,z:0,yaw:0,bounds:bound},{id:'low',model:'House_2',x:20,y:0,z:0,yaw:0,bounds:bound}];
  const k=createEastReachArchitecture(scene,{homes,archProps:[]},{tier:'low',frontageFactory,loadPhoto,anchor:{x:0,z:0}});
  assert(await k.initialReady);assert.equal(calls.length,3);assert(k.root.getObjectByName('tall'));assert(k.root.getObjectByName('low'));assert.equal(k.stat.originalBuildings,2);
  reject(new Error('fixture network failure'));assert(await k.ready);assert.equal(k.stat.photoFallback,true);assert(k.root.getObjectByName('tall'));assert.equal(k.stat.photoBuildings,0);
  k.dispose();assert.equal(scene.children.length,0);assert(calls.every(c=>c.out.disposed));
 }finally{await server.close()}
});
