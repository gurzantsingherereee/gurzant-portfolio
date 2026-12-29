/* Real rendered transport road triangles and collider geometry, not a staged
   synthetic bridge. CPU Three scene proof, no browser FPS claim. */
import assert from 'node:assert/strict';import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
function canvas(){return{width:512,height:512,getContext:()=>({fillRect(){},strokeRect(){},fillText(){},beginPath(){},arc(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},measureText(s){return{width:s.length*12}},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return{addColorStop(){}}},createLinearGradient(){return{addColorStop(){}}}})}}globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'}),load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
let m;
try{
 const [{buildScene},{projects},{protectFlightCamera,cameraRoadFloor},{cameraPose}]=await Promise.all(['scene','projects','camera-safety','flight'].map(load));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
 m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache});
 const terrain=m.terrainProfile,sampler=m.cityLife.roadSurface;
 const floor=(s,x,z)=>cameraRoadFloor(Math.max(terrain.heightAt(x,z),terrain.waterAt(x,z)?.level??-Infinity),sampler.sampleLayers(x,z,true),s.y,-.12);
 const solid=(p,b,r=.4)=>p[0]>b.minX-r&&p[0]<b.maxX+r&&p[1]>b.minY-r&&p[1]<b.maxY+r&&p[2]>b.minZ-r&&p[2]<b.maxZ+r;
 const boxes=m.colliders.filter(b=>Number.isFinite(b.minX)&&Number.isFinite(b.maxY));
 const deckRows=boxes.filter(b=>b.kind==='transport-deck'&&b.maxY>4.5&&b.groundWidth>=7);
 let above=null,under=null;
 for(const b of deckRows){
  const cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,yaw=b.groundYaw||0,dx=Math.sin(yaw),dz=Math.cos(yaw);
  for(const side of [-1,1]){
   const x=cx+dz*side*2.9,z=cz-dx*side*2.9,g=terrain.heightAt(x,z),deck=sampler.sampleLayers(x,z,true).find(q=>q.kind==='road'&&Math.abs(q.y-b.maxY)<.25);
   if(!deck||terrain.waterAt(x,z)||deck.y-g<3.8)continue;
   const local=boxes.filter(q=>q.minX<x+15&&q.maxX>x-15&&q.minZ<z+15&&q.maxZ>z-15);
   const s={x,z,y:deck.y+.9,yaw,rideMode:'drone'};
   if(local.some(q=>solid([x,s.y+.48,z],q,.42)))continue;
   // Prior eye below the same real deck models the transition out of the
   // recorded highway occlusion; a pitched down/stale target cannot drag it
   // back through pavement during interpolation.
   const wanted=cameraPose(s,0,0,-.1),prior=[wanted.position[0],g+1.6,wanted.position[2]],p=protectFlightCamera({state:s,wanted:wanted.position,target:wanted.target,boxes:local,floorAt:(a,c)=>floor(s,a,c),mode:'drone',previous:prior,previousTarget:[x,deck.y-.3,z],smooth:.12});
   if(!above&&p.position[1]>=deck.y+.48&&!local.some(q=>solid(p.position,q,.39))){above={position:p.position,target:p.target,bounds:[b.minY,b.maxY],deckY:deck.y,ground:g,player:[x,s.y,z]}}
   // A real dry underpass has separate ground/surface levels. Find and
   // retain one with enough headroom for a genuine drone follow eye.
   const v={x,z,y:g+1.45,yaw,rideMode:'drone'},want=cameraPose(v,1),eye=want.position;
   if(!under&&b.minY>g+3.2&&!local.some(q=>solid([x,v.y+.48,z],q,.42))){
    const u=protectFlightCamera({state:v,wanted:eye,target:want.target,boxes:local,floorAt:(a,c)=>floor(v,a,c),mode:'drone',previous:[eye[0],deck.y+2,eye[2]],previousTarget:[x,g+1.5,z],smooth:.24});
    if(u.position[1]<b.minY-.4&&u.position[1]>g+.47&&!local.some(q=>solid(u.position,q,.39))){under={position:u.position,target:u.target,bounds:[b.minY,b.maxY],deckY:deck.y,ground:g,player:[x,v.y,z]}}
   }
   if(above&&under)break;
  }if(above&&under)break;
 }
 assert(above,'must reproduce camera above an actual surveyed highway deck');assert(under,'must retain flight below an actual surveyed elevated dry deck');
 m.scene.updateMatrixWorld(true);for(const s of [above,under]){
  const eye=new T.Vector3(...s.position),target=new T.Vector3(...s.target),dir=target.sub(eye).normalize(),ray=new T.Raycaster(eye,dir,0,.18);
  assert.equal(ray.intersectObject(m.transport.group,true).length,0,'actual rendered highway near-plane is clear');
 }
 console.log(JSON.stringify({deckRows:deckRows.length,above,under,renderedNearPlaneHits:0,cameraFloorAboveClear:true,underpassPreserved:true},null,2));
}finally{m?.dispose();await server.close()}
