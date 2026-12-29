// Validate actual visible skyline instanced meshes, not planning colliders.
// Standalone proof exercises elevated expressways at real rendered road grade.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
function canvas(){const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(s){return{width:String(s).length*12}}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'}),laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js'),{ORGANIC_CITY,planNearest}=await server.ssrLoadModule('/assets/drone/planning/organic-plan.js'),{organicSample}=await server.ssrLoadModule('/assets/drone/planning/organic-roads.js'),{projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 for(const lite of [true,false]){
  const m=buildScene(null,textures,logo,lite,{deferHDR:true,laneCache}),tier=lite?'Low':'High';
  try{
   m.scene.updateMatrixWorld(true);const skyline=[],meshSet=new Set(),matrix=new T.Matrix4();
   // These top-level instanced unit-cube batches include the original unnamed
   // bodies, roof caps and facade windows. Inspect actual world matrices in each
   // rather than trusting new labels or a parallel placement list.
   for(const mesh of m.scene.children){if(!mesh.visible||!mesh.isInstancedMesh||mesh.geometry.type!=='BoxGeometry')continue;
    mesh.geometry.computeBoundingBox();
    for(let i=0;i<mesh.count;i++){
     mesh.getMatrixAt(i,matrix);const b=mesh.geometry.boundingBox.clone().applyMatrix4(matrix.premultiply(mesh.matrixWorld)),c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());
     if(Math.hypot(c.x,c.z)<282||size.x<4||size.z<.07||size.y<.1)continue;
     skyline.push({mesh,b,i,id:mesh.name||'unnamed-perimeter-cube',x:+c.x.toFixed(2),z:+c.z.toFixed(2),h:+size.y.toFixed(2)});meshSet.add(mesh);
    }
   }
   const bodies=skyline.filter(q=>q.h>4);assert.equal(bodies.length,0,'obsolete disconnected skyline cubes must not render');assert(!m.colliders.some(b=>String(b.id).startsWith('perimeter-skyline-')),'obsolete skyline must not leave invisible collision');const lots=['organic-architecture-data','organic-backlot-data'].flatMap(name=>JSON.parse(fs.readFileSync(new URL('../assets/drone/planning/'+name+'.json',import.meta.url))).lots);assert.equal(m.infillPlacements.length,lots.filter(l=>!m.campusSite?.replace.includes(l.id)).length,'exact surveyed architecture retained');assert.equal(m.infill.stats.buildings,m.infillPlacements.length);
   const intersections=new Map(),rayHits=new Map(),surfaceMiss=[],ray=new T.Raycaster(),dir=new T.Vector3(),eye=new T.Vector3();let samples=0,rays=0;
   for(const road of ORGANIC_CITY.roads){
    for(let d=0;d<=road.path.length;d+=.5){
     const p=organicSample(road,d);
     // At each full-width cross-section, inspect the actual elevated deck's
     // 0.15–3.65m swept vehicle envelope, allowing different vertical levels.
     const half=p.width/2-.16,reach=half+2;
     const local=skyline.filter(q=>p.x+reach>=q.b.min.x&&p.x-reach<=q.b.max.x&&p.z+reach>=q.b.min.z&&p.z-reach<=q.b.max.z&&q.b.max.y>p.y+.15&&q.b.min.y<p.y+3.65);
     if(!local.length)continue;samples++;
     for(const f of [-.43,-.31,-.18,0,.18,.31,.43]){
      const x=p.x+p.dz*p.width*f,z=p.z-p.dx*p.width*f;
      for(const q of local){if(x<=q.b.min.x||x>=q.b.max.x||z<=q.b.min.z||z>=q.b.max.z)continue;
       const key=road.id+':'+q.x+':'+q.z;if(!intersections.has(key))intersections.set(key,{road:road.id,along:+d.toFixed(2),grade:+p.y.toFixed(2),building:[q.x,q.z,q.h],laneOffset:f});
      }
     }
    }
    if(road.kind!=='expressway')continue;
    // Real driver/close-camera forward rays on every expressway near the
    // perimeter. Keep both approach directions, not a view from above.
    for(let d=7;d<road.path.length-7;d+=2){
     const p=organicSample(road,d);
     if(Math.hypot(p.x,p.z)<245)continue;
     for(const side of [-1,1]){
      const x=p.x+p.dz*p.width*.31*side,z=p.z-p.dx*p.width*.31*side,deck=m.cityLife.roadSurface.sampleKind(x,z,p.y);
      if(!deck||Math.abs(deck.y-p.y)>.33){surfaceMiss.push([road.id,+d.toFixed(2),p.y]);continue;}
      eye.set(x,deck.y+1.5,z);
      for(const yaw of [-1,1]){
       dir.set(p.dx*yaw,0,p.dz*yaw).normalize();ray.set(eye,dir);ray.near=.18;ray.far=9;
       // A curve may reveal a roadside face outside the lane ahead, so only
       // call a hit a blocker if the hit point is inside the actual road width
       // at the same level. The envelope scan above also covers road edges.
       const hits=ray.intersectObjects([...meshSet],false);rays++;
       for(const h of hits){
        const found=skyline.find(q=>q.mesh===h.object&&q.i===h.instanceId);
        if(!found)continue;
        const at=h.point;
        const near=planNearest(at,road);
        if(near.distance<near.width/2-.16&&Math.abs(at.y-near.y-1.5)<.6)rayHits.set(road.id+':'+found.x+':'+found.z,{road:road.id,at:[...at.toArray().map(v=>+v.toFixed(2))],building:[found.x,found.z,found.h],distance:+h.distance.toFixed(2)});
       }
      }
     }
    }
   }
   console.log(JSON.stringify({tier,bodies:bodies.length,skylinePrimitives:skyline.length,actualElevatedDeckChecks:rays,closeSamples:samples,obstructions:[...intersections.values()],driverViewRayHits:[...rayHits.values()],deckProbeExceptions:surfaceMiss.length,renderer:'actual Three.js scene / CPU raycasts; not GPU screenshots'}));
   assert.equal(surfaceMiss.length,0,tier+' actual elevated road surface is missing during obstruction test');
   assert(rays>=3200,'proof must cover the peripheral expressways, not a subset of visible chunks');
   assert.equal(intersections.size,0,tier+' physical road penetrated by visible skyline mesh');
   assert.equal(rayHits.size,0,tier+' road-level forward ray encounters skyline inside lane');
  }finally{m.dispose()}
 }
 textures.forEach(x=>x.dispose());logo.dispose();
}finally{await server.close()}
