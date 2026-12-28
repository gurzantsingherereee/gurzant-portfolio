import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
import {Window} from 'happy-dom';
const win=new Window();let videoCount=0;
globalThis.document={createElement(tag){if(tag==='canvas')return {width:640,height:200,getContext:()=>({fillRect(){},fillText(){}})};
 if(tag==='video'){videoCount++;const video=win.document.createElement('video');video.play=()=>Promise.resolve();video.pause=()=>{};video.load=()=>{};return video}
 return win.document.createElement(tag);
}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const {buildInterior}=await server.ssrLoadModule('/assets/drone/interiors.js');
 const {CAMPAIGN_PIXELS}=await server.ssrLoadModule('/assets/drone/campaign-media.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:CAMPAIGN_PIXELS[p.id][0],height:CAMPAIGN_PIXELS[p.id][1]})]));
 const logo=new T.Texture({width:193,height:184});
 const g=buildInterior('gallery',textures,logo);
 assert.equal(videoCount,0,'No decoders at gallery entry');assert.equal(g.motionCount,2);
 const all=projects.filter(p=>p.image).map(p=>p.id);assert.equal(all.length,15);
 for(const id of all){const texture=textures.get(id),face=g.scene.children.find(o=>o.isMesh&&o.material.map===texture);assert(face,id+' actual campaign missing');const p=face.geometry.parameters;assert(Math.abs(p.width/p.height-CAMPAIGN_PIXELS[id][0]/CAMPAIGN_PIXELS[id][1])<.0001,id+' stretched artwork');}
 let messages=[];assert(g.playMotion(t=>messages.push(t)));assert.equal(videoCount,1);
 assert(g.playMotion(t=>messages.push(t),true));assert.equal(videoCount,2);
 g.stopMotion();assert(!g.motionPlaying);g.enterWalk();const start=g.camera.position.clone();assert(g.walkable(start.x,start.z));g.walkView(0,1.2);assert(g.camera.position.z<start.z);g.walkView(0,40);assert(g.camera.position.z>=-9.3);assert(!g.scene.children.some(o=>o.name.startsWith('Original motion ')));
 g.dispose();for(const t of textures.values())t.dispose();logo.dispose();
 const {roomForWalkEntrance}=await server.ssrLoadModule('/assets/drone/walk-entrances.js');assert.equal(roomForWalkEntrance({name:'CHAI CAFE',x:0,z:0}),'cafe');assert.equal(roomForWalkEntrance({name:'Villa gate',type:'gate',x:0,z:0}),null);assert.equal(roomForWalkEntrance({name:'Gurzant house',room:'house',x:1,z:2}),'house');
 console.log('Actual creative gallery: 15 source-correct campaign images, two motion clips, all contain-fit. Zero decoders at entry, explicit play/next/release passed.');
}finally{await server.close()}
