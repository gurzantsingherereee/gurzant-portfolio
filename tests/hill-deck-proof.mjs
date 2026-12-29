import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const gradient=()=>({addColorStop(){}});globalThis.document={createElement(tag){if(tag==='canvas')return{width:512,height:512,getContext(){return new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(){return{width:140}}},{get:(o,k)=>k in o?o[k]:()=>{}})}};if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz'))),server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'}),load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
let m;
try{
 const [{buildScene},{projects},{CONTACT,LIMITS},{resolvePedestrianFloor,pedestrianClear,prepareWalkObstacles,walkCameraPose},{resolveGroundRideSurface},{groundRideCameraPose},{protectFlightCamera,cameraRoadFloor},{grassMeshHeight}]=await Promise.all(['scene','projects','flight','pedestrian','manual-traffic','physics-gameplay','camera-safety','grass-detail'].map(load));
 const tex=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});m=buildScene(null,tex,logo,true,{deferHDR:true,laneCache});let time=0;
 const visit=(x,y,z)=>{m.camera.position.set(x,y+6,z+7);m.camera.lookAt(x,y,z);for(let i=0;i<5;i++)m.update({x,y,z,yaw:0},time+=.12,m.camera);m.scene.updateMatrixWorld(true)};
 visit(CONTACT.x,10,CONTACT.z);const hill=m.cityDetails.chunks.get('contact');assert(hill?.visible,'contact detail streamed');const camera=m.camera;
 const visible=o=>{for(let p=o;p;p=p.parent)if(p.visible===false)return false;return true;};
 const ground=m.organicTerrain.ground,grid=m.organicTerrain.stats.grid,terrain=m.terrainProfile,roadSurface=m.cityLife.roadSurface;
 const color=o=>o.material?.color?.getHexString?.()??'none';
 const samples=[];
 function trace(root,x,z,cap=40){const ray=new T.Raycaster(new T.Vector3(x,cap,z),new T.Vector3(0,-1,0));return ray.intersectObject(root,true).filter(h=>h.object.isMesh&&visible(h.object)).map(h=>({y:+h.point.y.toFixed(4),face:h.faceIndex,object:h.object.name||h.object.parent.name,material:color(h.object),normal:h.face?.normal?.toArray()}));}
 function floor(x,z,opts){return m.forestCabin?.walkSurface(x,z,opts)??m.villa?.walkSurface(x,z,opts)??resolvePedestrianFloor(x,z,opts,{terrain,roadSurface,authoredSurface:m.walkSurface});}
 for(const [label,x,z] of [['deck-centre',63,106],['deck-west',55,107],['deck-east',71,110],['stage-centre',86,110],['stage-edge',90,108],['at-rail',63,112],['after-deck',63,113]]){
  const terrainY=terrain.heightAt(x,z),p=floor(x,z,{priorY:terrainY+.025}),vehicle=resolveGroundRideSurface(x,z,terrainY,{surface:roadSurface,terrain,bounds:LIMITS,authored:m.walkSurface});
  const solids=m.colliders.filter(b=>b.minX<=x&&b.maxX>=x&&b.minZ<=z&&b.maxZ>=z&&b.maxY>terrainY+.15).map(b=>({id:b.id||'anonymous',kind:b.kind,minY:b.minY,maxY:b.maxY}));
  const visibleHits=trace(hill,x,z).filter(h=>h.y<8);
  samples.push({label,x,z,terrainY,meshGroundY:grassMeshHeight(ground,grid,x,z),pedestrian:p?.y,vehicle:vehicle?.y,solids,visibleHits:visibleHits.slice(0,4)});
 }
 console.log('HILL_ACTUAL_SURFACES',JSON.stringify(samples));
 const {HILL_WALKABLE_SURFACES,hillSurfaceSolids}=await load('city-details');
 const {advanceWalk}=await load('pedestrian'),{safeGroundSpawn,advanceGroundRide}=await load('manual-traffic'),{createRoofLandingProbe,resolveLandingTarget}=await load('free-landing');
 const solids=prepareWalkObstacles(m.colliders);
 const roofProbe=createRoofLandingProbe({getScene:()=>m.scene,getDrone:()=>m.drone});
 const localLanding=(s,preview=false)=>resolveLandingTarget(s,{terrain,staticBoxes:m.colliders.filter(b=>b.minX<s.x+6&&b.maxX>s.x-6&&b.minZ<s.z+6&&b.maxZ>s.z-6),movingBoxes:[],probeRoof:roofProbe,preview,sampleRoadLayers:roadSurface.sampleLayers});
 const supported=[];
 for(const p of HILL_WALKABLE_SURFACES){
  const center=samples.find(q=>q.x===p.x&&q.z===p.z);assert(center&&Math.abs(center.visibleHits[0].y-p.top)<.001);
  const ob=m.colliders.find(b=>b.id===p.id);assert(ob&&ob.maxY===p.top&&ob.landingSurface==='scenic-deck');
  assert(!pedestrianClear({x:p.x,y:center.terrainY+.025,z:p.z},solids,.34),'cannot stand inside visible deck');
  const up=floor(p.x,p.z,{priorY:p.top+.025});assert(up&&Math.abs(up.y-p.top)<.001);assert(pedestrianClear({x:p.x,y:up.y+.025,z:p.z},solids,.34),'top is clear');
  const spawn=floor(p.x,p.z,{spawnFromY:5});assert(spawn&&Math.abs(spawn.y-p.top)<.001);
  // The authored support must not teleport a ground walker/driver up.
  assert.equal(m.cityDetails.walkSurface(p.x,p.z,{priorY:-.075}),null);
  const air={x:p.x,z:p.z,y:12},preview=localLanding(air,true),landing=localLanding(air);
  assert(preview?.kind==='scenic-deck'&&landing?.kind==='scenic-deck');assert(Math.abs(landing.surfaceY-p.top)<.001);
  const invalid=resolveLandingTarget(air,{terrain,staticBoxes:[ob],probeRoof:()=>null});assert.equal(invalid,null,'AABB alone cannot approve landing');
  for(let x=p.x-p.w/2+.3;x<p.x+p.w/2-.2;x+=.7)for(let z=p.z-p.d/2+.3;z<p.z+p.d/2-.2;z+=.7){const grade=terrain.roadAt(x,z,{priorY:null});assert(!grade||grade.kind==='walk path','new solid crosses actual public road');}
  // Check actual lateral sweep while on top: remain supported at the real y.
  let w={x:p.x,z:p.z,y:p.top+.025,yaw:-Math.PI/2,vx:0,vz:0,walking:true};for(let i=0;i<40;i++)advanceWalk(w,{forward:.9},.035,solids,floor);assert(w.x>p.x+.8&&Math.abs(w.y-(p.top+.025))<.02);
  supported.push({id:p.id,surfaceY:p.top,landing,walkDistance:w.x-p.x});
 }
 const top=HILL_WALKABLE_SURFACES[0],s={x:top.x-top.w/2-2.5,z:top.z,y:terrain.heightAt(top.x-top.w/2-2.5,top.z)+.025,vx:0,vz:0,yaw:-Math.PI/2,walking:true};assert(pedestrianClear(s,solids,.34));for(let i=0;i<130;i++)advanceWalk(s,{forward:1},.035,solids,floor);assert(s.x<top.x-top.w/2+.02,'walker crossed solid platform side');
 const stage=HILL_WALKABLE_SURFACES[1],point={x:75,z:110,y:terrain.heightAt(75,110),yaw:-Math.PI/2,exact:true},rideSurface=(x,z,expectedY)=>resolveGroundRideSurface(x,z,expectedY,{surface:roadSurface,terrain,bounds:LIMITS,authored:m.walkSurface});
 let car=safeGroundSpawn(point,'car',{surfaceAt:rideSurface,staticBoxes:m.colliders});assert(car,'actual dry vehicle spawn beside stage');for(let i=0;i<125;i++)advanceGroundRide(car,{forward:1},.035,{mode:'car',surfaceAt:rideSurface,staticBoxes:m.colliders,traffic:[],now:i*.035});assert(car.x<stage.x-stage.w/2+0.01,'car passed through stage');assert(car.rideCollision||car.groundSpeed<.1);
 console.log('HILL_FIXED',JSON.stringify({supported,wallStop:{walk:s.x,car:car.x},hillSolidCount:hillSurfaceSolids().length}));

 // Survey camera-only substantial static authored primitives across actual
 // built district chunks. Check a triangle witness inside each recorded bound;
 // no camera-only record may be present in real physical colliders.
 const [{DISTRICTS,LAUNCH}]=await Promise.all([load('flight')]);let witnesses=0,cameraCount=0;
 for(const zone of [LAUNCH,...DISTRICTS,CONTACT]){visit(zone.x,10,zone.z);const group=m.cityDetails.chunks.get(zone.id);if(!group)continue;
  for(const q of m.cityDetails.cameraSolids.filter(b=>b.id.startsWith('camera-only-'+group.name+'-'))){cameraCount++;assert.equal(q.kind,'camera-only');assert(!m.colliders.includes(q)&&!m.colliders.some(b=>b.id===q.id));let witnessed=false;const x=(q.minX+q.maxX)/2,z=(q.minZ+q.maxZ)/2,y=(q.minY+q.maxY)/2;
   for(const [origin,dir] of [[new T.Vector3(x,q.maxY+.08,z),new T.Vector3(0,-1,0)],[new T.Vector3(q.minX-.08,y,z),new T.Vector3(1,0,0)],[new T.Vector3(x,y,q.minZ-.08),new T.Vector3(0,0,1)],[new T.Vector3(x,y,q.maxZ+.08),new T.Vector3(0,0,-1)],[new T.Vector3(q.maxX+.08,y,z),new T.Vector3(-1,0,0)]]){const ray=new T.Raycaster(origin,dir);if(ray.intersectObject(group,true).some(h=>visible(h.object)&&h.point.x>=q.minX-.02&&h.point.x<=q.maxX+.02&&h.point.y>=q.minY-.02&&h.point.y<=q.maxY+.02&&h.point.z>=q.minZ-.02&&h.point.z<=q.maxZ+.02)){witnessed=true;break}}
   assert(witnessed,'no actual triangle witness '+q.id);witnesses++;
  }
 }
 assert(cameraCount>0&&cameraCount===witnesses);console.log('CAMERA_ONLY_STATIC_TRIANGLES',JSON.stringify({cameraCount,witnesses,ids:m.cityDetails.cameraSolids.map(q=>q.id)}));
}finally{m?.dispose();await server.close();}
