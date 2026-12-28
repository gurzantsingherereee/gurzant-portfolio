// CPU proof of the actual scene entry point, not a visual/GPU or browser benchmark.
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();function canvas(){const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(s){return{width:String(s).length*12}}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
try{
 const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');const [{buildScene},{projects,districtProjects},{DISTRICTS,LAUNCH,CONTACT},{surveyPlacement,LAMP_BOUNDS},{ORGANIC_CITY},{METRO_LOOP,METRO_ACCESS_PATHS}]=await Promise.all(['scene','projects','flight','organic-placement','planning/organic-plan','metro-network'].map(load));
 const a=JSON.parse(await fs.readFile('assets/drone/planning/organic-architecture-data.json')),b=JSON.parse(await fs.readFile('assets/drone/planning/organic-bus-bay-data.json'));
 const textures=new Map(projects.filter(p=>p.image).map(p=>{const t=new T.CanvasTexture(canvas());return[p.id,t]})),logo=new T.Texture({width:193,height:184});let m=buildScene(null,textures,logo,true,{deferHDR:true}),clock=0;
 try{
  for(const zone of [LAUNCH,...DISTRICTS,CONTACT]){const s={x:zone.x,y:10,z:zone.z};m.camera.position.set(zone.x,11,zone.z+5);for(let i=0;i<3;i++)m.update(s,clock+=.15,m.camera)}
  await Promise.all([m.surveyedLamps.ready,m.infill.ready,m.avenue.ready,m.streetDetails.ready,m.greenery.city.ready,m.greenery.avenue.ready]);
  assert(m.surveyedLamps.root.userData.actual,'actual CC0 lamp asset must load');
  const survey=surveyPlacement({graph:ORGANIC_CITY,lanes:[...m.organicLaneNetwork.lanes,...m.organicLaneNetwork.turns],railPaths:[METRO_LOOP],accessPaths:METRO_ACCESS_PATHS,fixed:[...a.fixed,...a.colliders,...(a.parks||[]).map(p=>p.bounds)],terrain:m.terrainProfile,busBays:b.reservations});
  const lamps=m.surveyedLamps.placements;assert(lamps.length>=80);for(const p of lamps){assert.equal(survey.fit(p.bounds),null,p.id+' footprint collision');assert(p.walkClearance>=.93-1e-6,p.id+' obstructs sidewalk');assert(!m.terrainProfile.waterAt(p.x,p.z,.25))}
  m.scene.updateMatrixWorld(true);
  const seen=new Set(),local=new T.Matrix4();let primitiveInstances=0;
  for(const mesh of m.surveyedLamps.root.children.filter(o=>o.isInstancedMesh)){
   mesh.geometry.computeBoundingBox();for(let i=0;i<mesh.count;i++){mesh.getMatrixAt(i,local);const actual=mesh.geometry.boundingBox.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(mesh.matrixWorld,local)),center=actual.getCenter(new T.Vector3());const p=lamps.reduce((a,b)=>Math.hypot(a.x-center.x,a.z-center.z)<=Math.hypot(b.x-center.x,b.z-center.z)?a:b);seen.add(p.id);primitiveInstances++;assert(actual.min.x>=p.bounds.minX-.025&&actual.max.x<=p.bounds.maxX+.025&&actual.min.z>=p.bounds.minZ-.025&&actual.max.z<=p.bounds.maxZ+.025,p.id+' actual primitive exceeds surveyed footprint')}
  }
  assert.equal(seen.size,lamps.length);
  const gallery=[];for(const [id,p] of m.galleryPlans){const zone=ORGANIC_CITY.anchors.find(z=>z.id===id);assert.equal(p.missing.length,0,id+' missing gallery item');assert.equal(p.placements.length,(districtProjects[id]||[]).length);for(const f of p.placements){
   // Visibility is player/camera streamed. Simulate an actual visitor on this
   // pad looking at this work, rather than raycasting an intentionally hidden
   // district while the stream is still centred on the last toured district.
   const viewer={x:zone.x,y:1.72,z:zone.z,walking:true,rideMode:'walk'};
   m.camera.position.set(viewer.x,viewer.y,viewer.z);m.camera.lookAt(f.x,f.y+f.h*.5,f.z);
   m.camera.updateMatrixWorld(true);
   for(let i=0;i<3;i++)m.update(viewer,clock+=.25,m.camera);
   m.scene.updateMatrixWorld(true);
   assert.equal(survey.conflict(f.bounds),null,f.id+' gallery road collision');const holder=m.scene.getObjectByName('Surveyed gallery '+f.item.id);assert(holder,f.id+' actual mounted geometry');const plane=holder.children.find(o=>o.name==='District gallery artwork '+f.item.id);assert(plane,f.id+' original image plane');const pos=plane.getWorldPosition(new T.Vector3()),eye=new T.Vector3(zone.x,1.72,zone.z),dir=pos.clone().sub(eye),dist=dir.length();const ray=new T.Raycaster(eye,dir.normalize(),0,dist+.03);const hits=ray.intersectObject(holder,true);assert(hits[0]?.object===plane,f.id+' own frame blocks image');
   // Actual visible static mesh rays from landing-pad eye to centre and four display quarters.
   const staticMeshes=[];m.scene.traverse(o=>{if(!o.isMesh||!o.visible)return;let n=o,ok=true;while(n){if(!n.visible||n===m.drone||/vehicle|train car|walker|pedestrian|rain/i.test(n.name||'')){ok=false;break}n=n.parent}if(ok)staticMeshes.push(o)});
   const blocked=[];const w=plane.geometry.parameters.width,h=plane.geometry.parameters.height;
   for(const [u,v] of [[0,0],[-.32,-.32],[-.32,.32],[.32,-.32],[.32,.32]]){const target=plane.localToWorld(new T.Vector3(u*w,v*h,0)),delta=target.clone().sub(eye),rr=new T.Raycaster(eye,delta.clone().normalize(),0,delta.length()+.025),result=rr.intersectObjects(staticMeshes,false);const first=result[0];if(first?.object!==plane)blocked.push({u,v,name:first?.object?.name||first?.object?.parent?.name||'unnamed',distance:first?.distance,targetDistance:delta.length()})}
   assert.deepEqual(blocked,[],f.id+' actual static gallery display occlusion');gallery.push({id:f.id,visibleOwnFrame:true,staticRays:5});}}
  const house=m.homeSite;assert(house&&house.entrance.room==='house','fictional Punjab home door must fit');assert.equal(survey.fit(house.bounds),null,'home collides with infrastructure');assert(m.interactionPoints.some(p=>p.room==='house'&&p.x===house.entrance.x));
  const root=m.fictionalHome.root,actualHome=new T.Box3().setFromObject(root);assert(actualHome.min.x>=house.bounds.minX-.05&&actualHome.max.x<=house.bounds.maxX+.05&&actualHome.min.z>=house.bounds.minZ-.05&&actualHome.max.z<=house.bounds.maxZ+.05,'actual home exceeds measured survey footprint');
  const rooms=m.cityDetails.interactionPoints.filter(p=>p.room);assert(rooms.some(p=>p.room==='cafe'));assert(rooms.some(p=>p.room==='disco'));assert(rooms.some(p=>p.room==='studio'));
  console.log(JSON.stringify({lamps:lamps.length,actualLampPrimitiveInstances:primitiveInstances,actualGalleryBoards:gallery.length,markers:m.districtMarkers.size,home:{x:house.x,z:house.z,door:house.door,entrance:house.entrance},walkDoors:rooms,collisionCount:0},null,2));
 }finally{m.dispose();textures.forEach(t=>t.dispose());logo.dispose()}
}finally{await server.close()}
