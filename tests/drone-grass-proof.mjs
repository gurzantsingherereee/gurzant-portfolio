// Actual Drone Mode entry-point proof, not a hand-created stand-alone terrain.
import assert from 'node:assert/strict';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(s){return{width:String(s).length*12}}};globalThis.document={createElement(tag){if(tag==='canvas')return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'}),load=id=>server.ssrLoadModule('/assets/drone/'+id+'.js');
let m;try{const [{buildScene},{projects},{GRASS_BUDGETS,grassMeshHeight},{inAvenueFootprint}]=await Promise.all(['scene','projects','grass-detail','avenue/layout'].map(load));const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})]));m=buildScene(null,textures,new T.Texture({width:193,height:184}),true,{deferHDR:true});let time=0;const travel=(x,z,h=2.6,n=24)=>{const y=m.terrainProfile.heightAt(x,z)+h,state={x,y,z,yaw:0};m.camera.position.set(x,y+.5,z);m.camera.lookAt(x,y,z-10);for(let i=0;i<n;i++)m.update(state,time+=.23,m.camera);return m.localGrass.stats.active;};
 const g=m.localGrass,mat=new T.Matrix4(),p=new T.Vector3();assert.equal(travel(-96,-75),0,'Low must draw no grass');
 m.setGraphics('high');const evidence=[];for(const [x,z] of [[-96,-75],[-125,-47],[-212,-47],[-9,-75],[136,-187],[-143,10],[-55,122],[-80,132]]){
  const active=travel(x,z);assert(active<=GRASS_BUDGETS.high.capacity,'High pop exceeds fixed instance budget');assert(g.stats.chunks<=40,'Grass cache grows without bound');let paved=0,wet=0,overlap=0,anchored=0,creative=0,grassMaxDist=0;const reserves=[...m.galleryPlans.values()].flatMap(v=>v.viewReserves).concat(m.cityDetails.campaignMounts.map(c=>({minX:Math.min(c.eye.x,c.x)-.45,maxX:Math.max(c.eye.x,c.x)+.45,minZ:Math.min(c.eye.z,c.z)-.45,maxZ:Math.max(c.eye.z,c.z)+.45})));
  for(let i=0;i<active;i++){g.mesh.getMatrixAt(i,mat);p.setFromMatrixPosition(mat);grassMaxDist=Math.max(grassMaxDist,Math.hypot(p.x-x,p.z-z));
   if(m.terrainProfile._roadIndex.hits(p.x,p.z).some(h=>h.edge<(h.r.kind==='walk'||h.r.grade?0:h.r.kind==='arterial'?1.85:h.r.kind==='local'?1.12:1.5)))paved++;
   if(m.terrainProfile.waterAt(p.x,p.z,.22))wet++;
   if(reserves.some(b=>b.minX<=p.x&&b.maxX>=p.x&&b.minZ<=p.z&&b.maxZ>=p.z))creative++;
   if(m.colliders.some(b=>b.minX<p.x+.15&&b.maxX>p.x-.15&&b.minZ<p.z+.15&&b.maxZ>p.z-.15&&(b.minY??-99)<p.y+.50))overlap++;
   const y=grassMeshHeight(m.organicTerrain.ground,m.organicTerrain.stats.grid,p.x,p.z);if(Math.abs(p.y-y-.004)<.002)anchored++;
   assert(!inAvenueFootprint(p.x,p.z,.4));
  }
  assert.equal(paved,0,'grass on pavement');assert.equal(wet,0,'grass in water');assert.equal(overlap,0,'grass in actual structure');assert.equal(creative,0,'grass in portfolio artwork optical reserve');assert.equal(anchored,active,'roots floating or buried');assert(grassMaxDist<=GRASS_BUDGETS.high.radius+.001);
  evidence.push({x,z,active,paved,wet,overlap,creative,anchored,cache:g.stats.chunks,maxDist:grassMaxDist.toFixed(2),triangles:g.stats.triangles});
 }
 assert(evidence.filter(v=>v.z===122||v.z===132).every(v=>v.active>300),'village approach has no local grass');
 assert(evidence.some(v=>v.active>550),'insufficient grass density in representative park');
 // Single-chunk construction is deliberately incremental. Observe the real
 // streaming queue until it is empty before measuring stationary wind uploads.
 travel(-96,-75,2.6,1);let waits=0;while(g.stats.pending&&waits++<80)travel(-96,-75,2.6,1);assert(!g.stats.pending&&g.stats.active>0,'local grass queue never settled');
 let uploads=g.stats.uploads;travel(-96,-75,2.6,8);assert.equal(g.stats.uploads,uploads,'stationary wind should not re-upload grass instances once the real chunk queue is settled');
 assert.equal(travel(-96,-75,24,3),0,'aerial grass not removed');m.setGraphics('medium');const mid=travel(-96,-75);assert(mid>0&&mid<=GRASS_BUDGETS.medium.capacity);m.setGraphics('low');assert.equal(travel(-96,-75),0);assert(!g.mesh.visible);console.log(JSON.stringify({low:0,medium:mid,high:evidence,maxTriangles:GRASS_BUDGETS.high.capacity*g.mesh.geometry.index.count/3,stationaryUploads:0,aerial:0,refreshCPU:{count:g.stats.updates,maxMs:+g.stats.maxRefreshMs.toFixed(2),meanMs:+(g.stats.totalRefreshMs/g.stats.updates).toFixed(2)}},null,2));
 m.dispose();assert(!g.root.parent,'grass scene not disposed');m=null;console.log('PASS: actual city grass placement, anchored roots, no road/water/structure overlaps, bounded cache/instances, Tier and altitude LOD, no stationary uploads, scene disposal.');
}finally{m?.dispose();await server.close();}
