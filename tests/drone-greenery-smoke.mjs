// Actual compressed GLTFLoader/meshopt CPU parse, LOD safety and fallback regression. No GPU/FPS claim.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
function mockCanvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return mockCanvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {GREENERY_ROOTS,GREENERY_BUDGETS,createGreeneryLayer}=await server.ssrLoadModule('/assets/drone/greenery.js');
 const {AVENUE,AVENUE_HOUSES,CROSSINGS,BUS_STOP,toWorld}=await server.ssrLoadModule('/assets/drone/avenue/layout.js');
 const {distanceToRoadNetwork,distanceToRailNetwork,distanceToMetroAccess}=await server.ssrLoadModule('/assets/drone/traffic-paths.js');
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 for(const lite of [false,true]){
  const tier=lite?'low':'high',model=buildScene(null,textures,logo,lite,{deferHDR:true});
  const source=await model.greenery.assets.ready;assert(source,'Actual meshopt-compressed GLB parsed');
  for(const name of GREENERY_ROOTS)assert(source.getObjectByName(name),name);
  assert(await model.avenue.ready,'Existing villa fallback geometry loaded');assert(await model.greenery.avenue.ready);assert(await model.greenery.city.ready);
  const a=model.greenery.avenue,c=model.greenery.city;
  assert(c.placements.length>3,'Generic replacement candidates available');
  for(const p of c.placements){assert(distanceToRoadNetwork(p)>=11.4);assert(distanceToRailNetwork(p)>=8.6);assert(distanceToMetroAccess(p)>=5.0);}
  for(const p of a.placements.filter(p=>p.name==='FlowerVerge')){
   assert(Math.abs(p.x)>AVENUE.roadWidth/2+2.0);assert(CROSSINGS.every(z=>Math.abs(z-p.z)>.9));
   assert(AVENUE_HOUSES.every(h=>Math.abs(h.z-p.z)>1.55));
   if(p.x>0)assert(Math.abs(p.z-BUS_STOP.z)>3.3);
  }
  const pos=toWorld(0,0,5);model.camera.position.set(pos.x,5,pos.z+6);model.update(pos,2,model.camera);
  const aSelected=a.selected,oldPlants=model.avenue.root.getObjectByName('avenue-old-greenery');assert(aSelected.size>0);assert(oldPlants);
  const oldTotal=a.placements.filter(p=>p.kind!=='accent').length,oldHidden=a.placements.filter(p=>p.kind!=='accent'&&aSelected.has(p.id)).length;
  assert.equal(oldPlants.userData.visiblePlacements,oldTotal-oldHidden,'Paired old plants disappear only when detailed replacement is active');
  for(const kind of ['palm','tree','hedge','accent'])assert(a.placements.filter(p=>p.kind===kind&&aSelected.has(p.id)).length<=GREENERY_BUDGETS.avenue[tier][kind]);
  let activeMeshes=0,pbr=0;a.root.traverse(m=>{if(m.isInstancedMesh&&m.count>0){activeMeshes++;if(m.material.map&&m.material.normalMap)pbr++}});assert(activeMeshes>0);assert(pbr>0);
  // quality changes at a stationary camera immediately repopulate active matrices.
  model.setGraphics('low');const lowCount=a.selected.size;model.setGraphics('high');const highCount=a.selected.size;assert(highCount>lowCount,'High LOD selects more detailed sites at same position');model.setGraphics(tier);
  const cp=c.placements[0];c.update(cp);assert(c.selected.size>0);assert(c.selected.size<=GREENERY_BUDGETS.city[tier].tree+GREENERY_BUDGETS.city[tier].palm);
  const crowns=model.scene.getObjectByName('generic-tree-fallback-crown');assert.equal(crowns.count,model.greenery.sites.length-c.selected.size);
  c.update({x:1000,z:1000});assert.equal(c.selected.size,0);assert.equal(crowns.count,model.greenery.sites.length,'Far trees stay visible using cheap fallback');
  console.log(JSON.stringify({tier,actualRoots:GREENERY_ROOTS.length,avenueSites:a.placements.length,streetSites:model.greenery.sites.length,streetDetailedCandidates:c.placements.length,highCount,lowCount,activeMeshes,pbr,clearance:'pass',fallback:'pass'}));
  model.dispose();
 }
 // A failed download must leave pre-existing old geometry and selected set unchanged.
 const sc=new T.Scene(),failed=createGreeneryLayer(sc,{ready:Promise.resolve(null)},[{id:'p',name:'PalmCoconut',kind:'palm',x:0,y:0,z:0}],{kind:'city',onSelection(){throw Error('Should not hide fallback on failed source')}});
 failed.update({x:0,z:0});assert.equal(await failed.ready,false);assert.equal(failed.selected.size,0);failed.dispose();
 textures.forEach(t=>t.dispose());logo.dispose();console.log('Greenery compressed source, both quality modes, fallbacks, switching, clearance and disposal passed (CPU).');
}finally{await server.close()}
