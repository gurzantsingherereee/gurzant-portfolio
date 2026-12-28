// Next-phase opt-in real scene inspection: surveyed city route, actual meshes,
// original artwork, walker collider and existing campaign-host retention.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {panelTriangles,gridVisibility} from './campaign-visibility-geometry.mjs';
installGLTFTestTransport();
function canvas(){const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(s){return{width:String(s).length*12}}};return {width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')throw Error('Campus must not start a decoder');return {}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const load=id=>server.ssrLoadModule('/assets/drone/'+id+'.js');
 const {buildScene}=await load('scene'),{projects,districtProjects}=await load('projects'),{CAMPAIGN_PIXELS}=await load('campaign-media'),
  {TECH_PARK_REPLACED_LOT,TECH_PARK_PRESERVED_TOWER,techParkWalkSurface}=await load('tech-park'),{DISTRICTS}=await load('flight'),{advanceWalk,resolvePedestrianFloor,walkSurface,prepareWalkObstacles}=await load('pedestrian');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:CAMPAIGN_PIXELS[p.id][0],height:CAMPAIGN_PIXELS[p.id][1]})])),logo=new T.Texture({width:193,height:184});
 const laneCache=JSON.parse(gunzipSync(readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
 const m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache,campusPrototype:true});assert(m.campus&&m.campusSite,'full surveyed lane-aware scene must accept candidate');
 assert(!m.colliders.some(b=>b.id===TECH_PARK_REPLACED_LOT));assert(m.colliders.some(b=>b.id===TECH_PARK_PRESERVED_TOWER));
 const s={x:178.2,z:-137,y:1};m.camera.position.set(167,4,-137);m.camera.lookAt(190,5,-137);m.camera.updateMatrixWorld(true);
 m.setGraphics('high');for(let i=0;i<15;i++)m.update(s,i*.3,m.camera);
 await Promise.all([m.infill.ready,m.streetDetails.ready,m.avenue.ready,m.greenery.city.ready,m.greenery.avenue.ready]);
 m.scene.updateMatrixWorld(true);
 const tech=DISTRICTS.find(d=>d.id==='tech'),bestor=m.cityDetails.campaignPlanner.select(tech,districtProjects.tech,m.colliders).mounts.find(p=>p.item.id==='bestor');
 assert(bestor,'Bestor board remains in the campaign survey');assert.equal(bestor.lot,TECH_PARK_PRESERVED_TOWER);
 const actual=m.cityDetails.campaignMounts.find(c=>c.id==='bestor');assert(actual,'Bestor board still instantiated');assert.equal(actual.lot,TECH_PARK_PRESERVED_TOWER);
 // Preserve all previously authored road and rail graphs, avoid false
 // visual access from merely placing a prompt near an impossible entrance.
 const walk=(x,z,opts)=>resolvePedestrianFloor(x,z,opts,{terrain:m.terrainProfile,roadSurface:m.cityLife.roadSurface,authoredSurface:m.walkSurface,fallback:walkSurface});
 const obstacles=prepareWalkObstacles(m.colliders),doorChecks=[];
 for(const door of m.campus.entrances){
  assert.equal(door.nx,-1);assert.equal(door.nz,0);const initial=walk(177.12,door.z,{priorY:.415});
  assert(initial&&initial.kind==='road',door.id+' actual road missing');
  const sidewalk=walk(178.17,door.z,{priorY:initial.y+.025});
  assert(sidewalk?.kind==='sidewalk'&&Math.abs(sidewalk.y-initial.y)<.18,door.id+' physical sidewalk does not connect to asphalt');
  const walker={x:177.12,y:initial.y+.025,z:door.z,yaw:-Math.PI/2,vx:0,vz:0};
  for(let frame=0;frame<100;frame++)advanceWalk(walker,{forward:1},1/30,obstacles,walk);
  assert(walker.x>184.05,door.id+' approach blocked '+JSON.stringify(walker));
  assert(Math.abs(walker.z-door.z)<.10);assert(Math.abs(walker.y-.475)<.08);
  doorChecks.push({key:door.id,room:door.room,door:{x:door.x,z:door.z,y:door.y},arrived:walker.x});
 }
 // The retained Bestor display must not be occluded by the new campus;
 // raycast the exact original board from its surveyed street eye to 17x17
 // samples against the actual newly constructed geometry.
 const panel=panelTriangles(actual.face,[m.campus.root]);
 const eye=panel.local(new T.Vector3(actual.eye.x,actual.eye.y,actual.eye.z)),vis=gridVisibility(panel,[eye],{samples:17});
 assert.equal(vis[0].blocked,0,'campus occludes retained Bestor art');
 for(const face of m.campus.artFaces){assert(Math.abs(face.geometry.parameters.width/face.geometry.parameters.height-CAMPAIGN_PIXELS[face.userData.scenicCampaignId][0]/CAMPAIGN_PIXELS[face.userData.scenicCampaignId][1])<1.e-6);}
 let meshes=0,triangles=0,pointLights=0;m.campus.root.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3}if(o.isLight)pointLights++});
 assert(meshes<45&&triangles<10000&&!pointLights);
 console.log(JSON.stringify({site:m.campusSite.site,retainedBestorHost:actual.lot,bestorSamples:vis[0].total,blocked:vis[0].blocked,removed:TECH_PARK_REPLACED_LOT,meshes,triangles,pointLights,doors:doorChecks},null,2));
 m.campus.update({x:-250,z:100},'low');assert(!m.campus.root.visible);m.campus.update(s,'low');assert(m.campus.root.visible);m.dispose();assert(!m.campus.root.parent);textures.forEach(t=>t.dispose());logo.dispose();
 console.log('Actual campus opt-in site, street-level paths, untouched Bestor mount, and bounded local geometry PASS.');
}finally{await server.close()}
