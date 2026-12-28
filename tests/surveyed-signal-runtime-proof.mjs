// Real network, original signal GLBs, reserved approaches and production signal phases; CPU runtime test, not device GPU FPS.
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
function canvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const graph=JSON.parse(fs.readFileSync(new URL('../assets/drone/planning/organic-city-graph.json',import.meta.url)));
const {sampleLane,createOrganicTraffic}=await import('../assets/drone/planning/organic-lane-network.js');
const {organicWidthAt}=await import('../assets/drone/planning/organic-plan.js');
const {METRO_LOOP}=await import('../assets/drone/metro-network.js');
const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
const {makeArchitectureCorridors,corridorConflict}=await import('../assets/drone/planning/organic-block-architecture.js');
const kit=fs.readFileSync(new URL('../assets/drone/street-infrastructure/urban-infrastructure-lite.glb',import.meta.url));
const proto=(await new GLTFLoader().parseAsync(kit.buffer.slice(kit.byteOffset,kit.byteOffset+kit.byteLength),'')).scene.getObjectByName('TrafficSignal');
const localBounds=new T.Box3().setFromObject(proto,true);assert(localBounds.max.z>.5&&localBounds.max.y>3.9);
const rail=makeArchitectureCorridors([{id:'rail',width:8.2,path:{points:METRO_LOOP.points}}],.25);
const corners=(b)=>[b.minX,(b.minX+b.maxX)/2,b.maxX].flatMap(x=>[b.minZ,(b.minZ+b.maxZ)/2,b.maxZ].map(z=>({x,z})));
function verifyLens(scene,p,state){
 const root=scene.getObjectByName('Organic street details'),temp=new T.Matrix4(),pos=new T.Vector3(),lit=[];
 for(const x of root.children){if(!x.name.startsWith('infrastructure-TrafficSignal-')||!x.name.endsWith('-on')||!x.visible)continue;
  for(let i=0;i<x.count;i++){x.getMatrixAt(i,temp);pos.setFromMatrixPosition(temp);if(Math.hypot(pos.x-p.x,pos.z-p.z)<1){lit.push(x.name.split('-').at(-2));break;}}}
 assert(lit.length>0&&lit.every(k=>k===state),'actual lit lens at '+p.id+' wanted '+state+' got '+lit.join(','));
}
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 for(const lite of [true,false]){
  const tier=lite?'low':'high',textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
  const m=buildScene(null,textures,logo,lite,{deferHDR:true,laneCache});let streetBits;try{
   assert.equal(m.organicTraffic.signalSnapshot().length,0,'no invisible signals before GLB actually mounts');assert(!m.colliders.some(b=>b.kind==='traffic-signal-post'));
   await m.infill.ready;streetBits=await m.streetDetails.ready;assert(streetBits,'actual infrastructure kit loaded');
   assert.equal(m.signalCoverage.status,'ready');
   const heads=m.streetDetails.placements.filter(p=>p.kind==='signal'),sim=m.organicTraffic,net=m.organicLaneNetwork,cs=sim.signalSnapshot();
   assert.equal(m.signalCoverage.unpowered,0);assert(cs.length>=3);assert.equal(m.signalCoverage.heads,heads.length);
   const assigned=new Set(),k=l=>l.roadId+':'+l.direction;
   const roads=makeArchitectureCorridors(graph.roads.map(r=>({...r,widthSamples:r.path.cumulative.map(d=>organicWidthAt(r,d))})),.1); // conservative road-centre corridor as a second check
   let entries=0,stops=0,verges=0,sidewalks=0;
   for(const c of cs){const j=net.nodes.find(n=>n.id===c.id),approaches=[...new Set(j.incoming.map(i=>net.laneMap.get(i)).filter(l=>l.spawnable&&l.next.length).map(k))].sort();
    assert.deepEqual(c.approaches,approaches);const suite=[];
    for(const key of approaches){
     const lane=j.incoming.map(i=>net.laneMap.get(i)).find(l=>l.spawnable&&l.next.length&&k(l)===key),rd=lane.road,end=lane.direction===1?rd.b:rd.a,p=heads.find(h=>h.junction===end&&h.road===lane.roadId&&h.side===lane.direction);
     assert(p&& !assigned.has(p.id),key);assigned.add(p.id);
     const obstacles=m.colliders.filter(b=>b.id?.startsWith(p.id+'-'));assert.equal(obstacles.length,3);assert(obstacles.every(b=>!corridorConflict(b,rail)&&!corridorConflict(b,roads)),p.id+' separated collision geometry');
     const q=sampleLane(rd.path,p.along),facing=new T.Vector3(Math.sin(p.yaw),0,Math.cos(p.yaw)),left=(p.x-q.x)*q.dz-(p.z-q.z)*q.dx;
     assert(facing.x*q.dx*lane.direction+facing.z*q.dz*lane.direction<-.995,p.id+' face incoming traffic');
     assert(left*lane.direction>rd.width/2-.1,p.id+' post on left side of arriving carriageway');
     const bounds=new T.Box3().copy(localBounds).applyMatrix4(new T.Matrix4().compose(new T.Vector3(p.x,p.y,p.z),new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),p.yaw),new T.Vector3(1,1,1)));
     const b={minX:bounds.min.x,maxX:bounds.max.x,minZ:bounds.min.z,maxZ:bounds.max.z};assert(!corridorConflict(b,rail),p.id+' actual head/rail');assert(!corridorConflict(b,roads),p.id+' actual head/carriageway centreline');
     for(const v of corners(b)){assert(!m.terrainProfile.waterAt(v.x,v.z,.5));assert(!m.cityLife.roadSurface.sampleLayers(v.x,v.z,false).some(h=>Math.abs(h.y-p.y)<.7),p.id+' actual head over driving triangles')}
     if(p.footing==='verge'){verges++;assert(Math.abs(m.terrainProfile.heightAt(p.x,p.z)-p.y)<.001)}else{sidewalks++;const s=m.cityLife.roadSurface.sampleKind(p.x,p.z,p.y);assert(s?.kind==='sidewalk'&&Math.abs(s.y-p.y)<.06,p.id+' real sidewalk under foot')}
     suite.push({key,p,l:lane});
    }
    m.streetDetails.update(j,10+entries,tier);for(const {p} of suite)verifyLens(m.scene,p,sim.signalState(p));
    // Dedicated real-AI vehicle at the end of a red approach. Keep all
    // reservations/interlocks enabled. It must wait, then take a green turn.
    const one=createOrganicTraffic(net,{maxVehicles:1,types:['sedan'],seed:17}),coverage=one.configureSignals(heads);assert.equal(coverage.heads,heads.length);
    const chosen=suite.find(q=>one.signalState(q.p)==='red'&&q.l.spawnTypes.includes('sedan'));assert(chosen,'red sedan approach');
    let laneQueries=0;const original=net.closestLane;net.closestLane=(...a)=>{laneQueries++;return original(...a)};
    assert(one.manualSignalAllows({x:9900,y:.1,z:9800},{x:9900,y:.1,z:9801}));assert.equal(laneQueries,0,'no citywide lane scans away from signals');net.closestLane=original;
    const ingress=sampleLane(chosen.l.path,Math.max(.01,chosen.l.path.length-.4));ingress.y+=.1;
    let actualTurn=null;for(const id of chosen.l.next){const t=net.turnMap.get(id);for(let along=.2;along<t.path.length-.1;along+=.2){const pt=sampleLane(t.path,along);if(net.closestLane(pt,{priorY:pt.y,maxDistance:.1})?.lane?.id===t.id){pt.y+=.1;actualTurn=pt;break}}if(actualTurn)break}
    assert(actualTurn,'true manual turn sample');assert.equal(one.manualSignalAllows(actualTurn,ingress),false,'red gives a courtesy notification');
    assert(one.manualSignalAllows(actualTurn,actualTurn),'no repeated warning already inside the turn');
    const v=one.vehicles[0],l=chosen.l,d=Math.max(.01,l.path.length-.08);
    Object.assign(v,{active:true,arc:l.id,dist:d,wait:0,speed:2.0,pose:{...sampleLane(l.path,d),visible:true,velocity:2,distance:0}});
    let waited=false,crossed=false;
    for(let i=0;i<2400&&!crossed;i++){one.update(j,1/30,i/30);const turn=net.turnMap.get(v.arc);
     if(v.arc===l.id&&one.signalState(chosen.p)==='red'&&v.speed===0)waited=true;
     if(turn){assert.equal(turn.junction,j.id);assert.equal(one.signalState(chosen.p),'green','only actual green admits the chosen car');crossed=true}
    }assert(waited&&crossed,j.id+' actual wait and entry');stops++;entries++;
   }
   assert.equal(assigned.size,heads.length);
   // Freeze spatial selection, drive a full phase cycle only through the real
   // controller, and ensure the three on/off GLB lens batches change immediately.
   const marker=heads[0],j=graph.nodes[marker.junction];m.streetDetails.update(j,99,tier);const colours=new Set();
   for(let i=0;i<130;i++){sim.update(j,.25,100+i*.25);const state=sim.signalState(marker);verifyLens(m.scene,marker,state);colours.add(state)}
   assert.deepEqual([...colours].sort(),['green','red','yellow']);console.log(JSON.stringify({tier,completeJunctions:cs.length,physicalHeads:heads.length,unpowered:m.signalCoverage.unpowered,verges,sidewalks,sedanStops:stops,legalEntries:entries,stationaryLensPhases:[...colours]}));
  }finally{m.dispose();textures.forEach(t=>t.dispose());logo.dispose()}
 }
}finally{await server.close()}
