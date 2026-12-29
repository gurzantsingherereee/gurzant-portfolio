// Actual assembled Three scene, authored pavement and static props, real
// Rapier shape casts. No GPU/physical device FPS assertion.
import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(t){return{width:String(t).length*12}}};
globalThis.document={createElement(tag){if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url)))),server=await createServer({root:process.cwd(),configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
try{
 const load=id=>server.ssrLoadModule('/assets/drone/'+id+'.js'),[{buildScene},{projects},{buildStreetRaceCourse,createStreetRace,streetRaceTestInput},{resolveGroundRideSurface,makeGroundColliderIndex},{createRapierCollisionAdapter},{LIMITS},{createStreetRacePresentation,streetRaceHud}]=await Promise.all(['scene','projects','street-race','manual-traffic','rapier-collision','flight','street-race-presenter'].map(load));
 for(const lite of [true,false]){
  const textures=new Map(projects.filter(q=>q.image).map(q=>[q.id,new T.Texture({width:512,height:512})])),logo=new T.Texture({width:193,height:184}),m=buildScene(null,textures,logo,lite,{deferHDR:true,laneCache:cache});
  try{
   await Promise.all([m.infill.ready,m.streetDetails.ready,m.avenue.ready]);const course=buildStreetRaceCourse(m.organicLaneNetwork),physics=await createRapierCollisionAdapter(),index=makeGroundColliderIndex();index.sync(m.colliders);
   const surfaceAt=(x,z,y)=>resolveGroundRideSurface(x,z,y,{surface:m.cityLife.roadSurface,terrain:m.terrainProfile,bounds:LIMITS,authored:m.walkSurface}),nearbyStatic=(s,r)=>{index.sync(m.colliders);return[...index.nearby(s,r)]};
   let hit=[],offroad=0,maxStep=0,probes=0;const race=createStreetRace(course,{laps:1,surfaceAt,nearbyStatic,physics,onImpact:e=>hit.push(e)});
   assert(race.restart(),race.snapshot().failure);
   const errors=[],presenter=createStreetRacePresentation(m.scene,{course,quality:lite?'low':'high',onError:e=>errors.push(String(e))}),first=race.snapshot();
   presenter.update(first,0,{time:'night'});const loaded=await presenter.ready();assert.equal(loaded,3);assert.deepEqual(errors,[]);
   presenter.update(first,.1,{time:'night'});assert(presenter.group.visible);assert.equal(presenter.group.children.length,4);
   const visuals=first.cars.slice(1).map(c=>{const v=presenter.group.getObjectByName(c.id),detail=v.getObjectByName('original-vehicle-SportCoupe');assert(v.visible&&detail?.visible);assert.deepEqual(v.position.toArray(),[c.state.x,c.state.y-.1,c.state.z]);let triangles=0;detail.traverse(o=>{if(o.isMesh)triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3});assert(triangles>300);return{raceId:c.id,triangles};});
   assert.equal(streetRaceHud(first,course).countdown,3);const gate=presenter.group.getObjectByName('Current surveyed checkpoint (visual only)');assert(gate.visible);assert.equal(gate.position.x,course.gates[0].x);
   let hint=course.start-18,prev=race.snapshot().cars.map(c=>({...c.state}));
   for(let f=0;f<8000&&race.snapshot().phase!=='finished';f++){
    const a=streetRaceTestInput(course,race.player,0,hint,.70);hint=a.along;const s=race.tick(.1,a.input);
    if(f%40===0){presenter.update(s,s.elapsed,{time:'night'});m.camera.position.set(s.player.x,s.player.y+3,s.player.z+6);m.update(s.player,s.elapsed,m.camera);}
    for(let i=0;i<s.cars.length;i++){const car=s.cars[i].state,delta=Math.hypot(car.x-prev[i].x,car.z-prev[i].z);maxStep=Math.max(maxStep,delta);assert(delta<1.7);if(car.groundKind!=='road')offroad++;const surface=surfaceAt(car.x,car.z,car.y-.1);assert(surface&&Math.abs(surface.y-(car.y-.1))<.25);prev[i]={...car};probes++;}
   }
   const s=race.snapshot();console.log(JSON.stringify({tier:lite?'low':'high',course:course.length,result:s.ranking,elapsed:s.elapsed,finishOrder:s.finishOrder,probes,maxStep,offroad,impacts:hit.map(e=>({car:e.car,other:e.other?.id,wall:e.wall?.bounds?.id,impact:e.impact})),rapier:physics.stats}));
   assert.equal(s.phase,'finished');assert(s.cars.every(c=>c.finishTime!==null),'each racer must finish');assert.equal(offroad,0);assert.equal(hit.length,0);presenter.update(s,s.elapsed,{time:'night'});assert(!gate.visible);assert.equal(streetRaceHud(s,course).phase,'finished');race.cancel();presenter.update(race.snapshot(),s.elapsed);assert(!presenter.group.visible);presenter.dispose();assert.equal(presenter.group.parent,null);assert.equal(presenter.group.children.length,0);console.log(JSON.stringify({presenterTier:lite?'low':'high',visuals,actualGLBs:true,onlyThreeRivals:true,exactWheelPlane:true,gateFollowsRealCourse:true,cleanCancelAndDispose:true,errors}));physics.dispose();
  }finally{m.dispose();textures.forEach(t=>t.dispose());logo.dispose();}
 }
}finally{await server.close();}
