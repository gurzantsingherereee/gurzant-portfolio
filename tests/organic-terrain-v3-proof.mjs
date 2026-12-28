import fs from 'node:fs';import assert from 'node:assert/strict';import * as THREE from 'three';
import {createOrganicTerrainProfile as P,createOrganicTerrain as M,auditOrganicTerrain as A} from '../assets/drone/planning/organic-terrain.js';
import {NORTH_SAMPLES,SOUTH_SAMPLES,coastX,coastZ,seaSigned,MARINA} from '../assets/drone/planning/organic-geography-v3.js';
const graph=JSON.parse(fs.readFileSync(process.argv[2]||'assets/drone/planning/organic-city-graph.json')),p=P(graph);
const specOnly=P({roads:[],bounds:{minX:-265,maxX:300,minZ:-265,maxZ:235}});
assert.equal(specOnly.waterAt(147,-151).kind,'river');assert.equal(specOnly.waterAt(213,26).kind,'river');assert.equal(specOnly.waterAt(300,235).kind,'sea');
assert.equal(specOnly.waterAt(-140,-69).kind,'lake');assert(specOnly.waterAt(-280,80));assert(!specOnly.waterAt(0,5));
assert.equal(specOnly.heightAt(142,-49),.025);assert(!specOnly.waterAt(142,-49,.3));
// Actual sea occupies a plane beneath the land mesh; no unmasked inland water.
for(let z=-650;z<=650;z+=5)for(let x=-650;x<=650;x+=5)if(!specOnly.waterAt(x,z))assert.ok(specOnly.heightAt(x,z)>specOnly.cfg.waterLevels.sea,`nominal dry terrain below sea at ${x},${z}`);
assert(specOnly.naturalHeightAt(145,197)>10);assert(specOnly.naturalHeightAt(0,5)<1);
for(const a of graph.anchors||[]){assert(!p.waterAt(a.x,a.z,.3),a.id);}
for(const [x,z] of NORTH_SAMPLES.slice(0,-1))assert(specOnly.waterAt(x,z)||z===-134,`north centerline ${x},${z}`);
for(const [x,z] of SOUTH_SAMPLES)if(z> -38.8)assert(specOnly.waterAt(x,z),`south centerline ${x},${z}`);
// Flood-fill a 1 m sampling raster using the exact same wet mask: north river really joins sea.
// Reject a detached pond just visually touching the downstream coastline.
const minX=105,maxX=350,minZ=-341,maxZ=290,w=maxX-minX+1,h=maxZ-minZ+1,vis=new Uint8Array(w*h),queue=[];
const pos=(x,z)=>(z-minZ)*w+(x-minX);function add(x,z){if(x<minX||x>maxX||z<minZ||z>maxZ)return;const i=pos(x,z);if(vis[i]||!specOnly.waterAt(x,z))return;vis[i]=1;queue.push([x,z]);}add(147,-151);let joined=false;
for(let i=0;i<queue.length;i++){const [x,z]=queue[i];if(specOnly.waterAt(x,z).kind==='sea'){joined=true;break;}add(x+1,z);add(x-1,z);add(x,z+1);add(x,z-1);}
assert(joined,'north channel must be connected to southeast sea under shared water mask');
assert.equal(specOnly.surfaceAt(213,26),null);assert.equal(specOnly.surfaceAt(213,26,{vehicle:true}),null);
assert(specOnly.placeFlight({x:213,z:26,y:-30},2.6).y>2.5);
const z=MARINA.piers[0][0].z,x=coastX(z)-6;assert.equal(specOnly.surfaceAt(x,z,{priorY:.08}).kind,'marina pier');assert.equal(specOnly.surfaceAt(x,z,{priorY:.08,vehicle:true}),null);
const output={status:'PASS geography independent; see graph audit',graphStatus:graph.status||'unknown',riverConnectedToSea:joined,floodSamples:queue.length,anchorsDry:(graph.anchors||[]).length,quayY:specOnly.heightAt(142,-49),hillY:specOnly.naturalHeightAt(145,197),mesh:[]};
for(const lite of [true,false]){
 const scene=new THREE.Scene(),t=M(scene,graph,{profile:p,lite});
 const g=t.ground.geometry;assert(g.attributes.normal.array.every(Number.isFinite));assert(g.index.array.every(i=>i<g.attributes.position.count));assert(g.attributes.normal.array[1]>.99);
 for(const child of t.root.children.filter(c=>c.name.includes('winding river'))){assert(child.geometry.attributes.normal.array.every(Number.isFinite));const normals=child.geometry.attributes.normal.array;const ys=Array.from({length:normals.length/3},(_,i)=>normals[i*3+1]);assert(ys.filter(v=>v<-.5).length===0,child.name);}
 output.mesh.push(t.stats);t.dispose();assert.equal(scene.children.length,0);
}
const a=A(p,{step:.7});output.graphAudit={wet:a.wetRoadCounts,buried:a.terrainRoadCounts,validBridges:a.bridges,minShore:a.minShore};assert.deepEqual(a.wetRoadCounts,{},'V3 ungraded pavement in water');assert.deepEqual(a.terrainRoadCounts,{},'V3 terrain protrudes through road');assert.ok(a.bridges.length>=6&&a.bridges.every(b=>b.minClearance>=.42));console.log(JSON.stringify(output,null,2));
