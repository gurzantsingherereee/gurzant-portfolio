// Reproduce actual imported full capital scene + remote Harvest region in
// native Three.WebGLRenderer (Software Chromium is not phone/device FPS).
import * as T from 'three';
import {buildScene} from '../assets/drone/scene.js';
import {createArtworkStream} from '../assets/drone/artwork-stream.js';
import {freshFlight} from '../assets/drone/flight.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createRegionalFeatureStream,planRegionalFeatures} from '../assets/drone/regional-feature-stream.js';
import {createHarvestTown} from '../assets/drone/harvest-town.js';
import {HARVEST_VILLAGE} from '../assets/drone/harvest-village-site.js';
import {HARVEST_TOWN} from '../assets/drone/harvest-town-layout.js';
import {withFloatingOrigin} from '../assets/drone/world-origin.js';
import laneCacheURL from '../assets/drone/planning/organic-lane-cache-data.json.gz?url';
try{
 const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:false,powerPreference:'low-power'});renderer.setSize(390,844);renderer.setPixelRatio(Math.sqrt(185000/(390*844)));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.shadowMap.enabled=false;document.body.append(renderer.domElement);
 const bytes=new Uint8Array(await(await fetch(laneCacheURL)).arrayBuffer()),laneCache=bytes[0]===31&&bytes[1]===139?await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).json():JSON.parse(new TextDecoder().decode(bytes));
 const artwork=createArtworkStream({limit:1,radius:100,size:384}),model=buildScene(renderer,artwork.textures,artwork.logo,true,{deferHDR:true,laneCache}),scene=model.scene;
 const base=createContinentalProfile(model.terrainProfile,{capitalGround:model.organicTerrain.ground,capitalGrid:model.organicTerrain.stats.grid}),highway=createContinentalHighway(scene,{terrain:base,groundMesh:model.organicTerrain.ground,material:model.roadMaterial});highway.regradeForest(model);
 const profile=highway.profile,continent=createContinentalTerrain(scene,{profile,tier:'low'}),features=createRegionalFeatureStream(scene,{profile,tier:'low',nearObstacles:continent.nearPlannedObstacles,hasTileAt:continent.hasTileAt});
 model.setContinentalProfile(profile,{nearObstacles:continent.nearObstacles});
 const existing=planRegionalFeatures(HARVEST_VILLAGE,profile,{tier:'low',hasTileAt:()=>true,nearObstacles:()=>[]}),town=createHarvestTown(scene,{profile,tier:'low',physicalTileAt:continent.physicalTileAt,occupied:existing.occupied});
 await Promise.allSettled([model.infill.ready,model.roadMaterial.ready,model.avenueRoad.ready,model.streetDetails.ready,model.avenue.ready].filter(Boolean));
 const p={...freshFlight(),x:HARVEST_TOWN.x+28,z:HARVEST_TOWN.z+29,y:profile.heightAt(HARVEST_TOWN.x+28,HARVEST_TOWN.z+29)+9,walking:false,rideMode:'drone',yaw:0};
 model.camera.aspect=390/844;model.camera.fov=55;model.camera.updateProjectionMatrix();model.camera.position.set(p.x,p.y+2,p.z+8);model.camera.lookAt(HARVEST_TOWN.x,p.y-6,HARVEST_TOWN.z-7);model.drone.position.set(p.x,p.y,p.z);
 model.update(p,2,model.camera);for(let i=0;i<70;i++){continent.prepare(HARVEST_TOWN,{frameToken:i});continent.update(HARVEST_TOWN,{frameToken:i});}
 features.update(HARVEST_VILLAGE);town.update(HARVEST_TOWN);await Promise.all([features.ready,town.ready]);
 model.distantVista.mesh.visible=false;scene.updateMatrixWorld(true);
 let sceneNodes=0;scene.traverse(()=>sceneNodes++);
 const original=scene.updateMatrixWorld.bind(scene);let count=0,ms=0;
 scene.updateMatrixWorld=(...a)=>{const t=performance.now();count++;const r=original(...a);ms+=performance.now()-t;return r};
 function render(optimized){const t=performance.now();count=ms=0;withFloatingOrigin(scene,model.camera,()=>renderer.render(scene,model.camera),{rendererOwnsSceneMatrices:optimized});model.restoreRenderStreams();return{count,ms,frameMs:performance.now()-t,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,error:renderer.getContext().getError()}};
 render(false);render(true);
 window.matrixBench=()=>{const baseline=[],optimized=[];for(let i=0;i<12;i++){baseline.push(render(false));optimized.push(render(true));}return{sceneNodes,baseline,optimized,worldPositionRestored:scene.position.length()===0&&Math.abs(model.camera.position.x-p.x)<40,actualTown:town.stats,actualVillage:features.stats,glError:renderer.getContext().getError()};};
 window.matrixImage=optimized=>{render(optimized);return renderer.domElement.toDataURL('image/png')};
 window.matrixReady=true;
}catch(e){window.matrixError=String(e.stack||e);console.error(e)}
