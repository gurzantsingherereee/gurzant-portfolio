import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {collectWindowMaterials,windowIntensity,updateWindowMaterials,nearestLampPositions,lightLevel} from '../assets/drone/city-lighting.js';
test('building window emissions change with time without changing campaign or unlit materials',()=>{const root=new T.Group(),window=new T.MeshStandardMaterial({name:'glass-warm',emissive:'#814926',emissiveIntensity:1}),plain=new T.MeshStandardMaterial({name:'glass-smoke'}),ad=new T.MeshBasicMaterial({name:'campaign-original',color:'#f5ad25'});for(const m of [window,plain,ad])root.add(new T.Mesh(new T.BoxGeometry(1,1,1),m));const r=collectWindowMaterials(root);assert.equal(r.size,1);updateWindowMaterials(r,'night');assert.equal(window.emissiveIntensity,windowIntensity('night'));updateWindowMaterials(r,'day');assert(window.emissiveIntensity<1);assert.equal(ad.color.getHexString(),'f5ad25');assert.equal(plain.emissiveIntensity,1);});
test('nearest street light pool stays bounded to authored lamp positions and switches gradually by time preset',()=>{const p=Array.from({length:30},(_,i)=>({x:i*6,y:3.1,z:0}));const nearest=nearestLampPositions(p,{x:12,z:0},6,60);assert.equal(nearest.length,6);assert.equal(nearest[0].x,12);assert(lightLevel('night')>lightLevel('sunset'));assert.equal(lightLevel('day'),0);});

import {createLampIndex,createCityLighting} from '../assets/drone/city-lighting.js';
test('bounded 3-D lamp selection matches a stable brute-force oracle; skips far blocks and other storeys',()=>{
 const positions=Array.from({length:1000},(_,i)=>({x:(i%40-20)*12,z:(Math.floor(i/40)-12)*15,y:i%9===0?34:3.7}));
 positions.push({x:0,z:0,y:31},{x:0,z:0,y:3.7});
 const index=createLampIndex(positions);
 for(const [s,r,n] of [[{x:0,z:0,y:32},65,5],[{x:-34.4,z:27.8,y:2},44,2],[{x:9,z:3},52,3],[{x:0,z:0,y:90},65,5]]){
  const expected=positions.map((p,i)=>({p,i,dy:Number.isFinite(s.y)?p.y-s.y:0})).map(o=>({...o,d:(o.p.x-s.x)**2+(o.p.z-s.z)**2+o.dy**2})).filter(o=>Math.abs(o.dy)<=20&&o.d<r*r).sort((a,b)=>a.d-b.d||a.i-b.i).slice(0,n).map(o=>o.p);
  assert.deepEqual(index.nearest(s,n,r),expected);assert(index.candidates<positions.length/3);
 }
});
test('material registration spreads work across frames; late panes get the right exposure, restore on exit, and day never queries lamps',()=>{
 const scene=new T.Scene(),group=new T.Group(),geo=new T.BoxGeometry(),m=new T.MeshStandardMaterial({name:'warm-window',emissive:'#ffbb60',emissiveIntensity:.4,metalness:.72});
 for(let i=0;i<4000;i++)group.add(new T.Object3D());scene.add(group);
 const l=createCityLighting(scene,[{x:0,y:4,z:1}],{lite:true});l.set('day','clear');const s={x:0,y:1.4,z:0};
 l.update(s,0);assert(l.stats.scanLast>0&&l.stats.scanLast<=88);assert.equal(l.stats.scanPasses,0);assert.equal(l.stats.lampQueries,0);
 group.add(new T.Mesh(geo,m));for(let i=1;i<210;i++)l.update(s,i/30);
 assert(l.stats.scanPasses>=1);assert(l.stats.scanPeak<=88);assert.equal(m.emissiveIntensity,windowIntensity('day',.4));assert.equal(m.metalness,.52);
 l.set('night','rain');l.update(s,8);assert.equal(m.emissiveIntensity,windowIntensity('night',.4));assert.equal(l.stats.lampQueries,1);
 l.setEnvironment(true);assert.equal(m.metalness,.72);l.setEnvironment(false);assert.equal(m.metalness,.52);
 const first=l.lights[0].intensity;l.setTier('high');l.update(s,9);assert.equal(l.lights[0].intensity,first,'same fixture is not brighter just because graphics settings changed');
 l.dispose();assert.equal(m.emissiveIntensity,.4);assert.equal(m.metalness,.72);geo.dispose();m.dispose();
});
test('disposal and reused streamed materials restore baseline, including late material edits',()=>{
 const scene=new T.Scene(),m=new T.MeshStandardMaterial({name:'glass-warm',emissive:'#f0be91',emissiveIntensity:.2,metalness:.14});
 scene.add(new T.Mesh(new T.BoxGeometry(),m));const l=createCityLighting(scene,[]);l.set('night','clear');
 l.update({x:0,y:0,z:0},0);assert(l.materials.has(m));assert.equal(m.emissiveIntensity,.2*2.85);
 m.dispose();assert(!l.materials.has(m));assert.equal(m.emissiveIntensity,.2);
 // Three permits re-uploading the same Material after dispose, and asset
 // preparation may set metallicity after the first discovery pass.
 m.metalness=.86;l.update({x:0,y:0,z:0},4);assert(l.materials.has(m));assert.equal(m.metalness,.52);assert.equal(m.emissiveIntensity,.2*2.85);
 m.dispose();assert.equal(m.metalness,.86);assert.equal(m.emissiveIntensity,.2);l.dispose();
});
