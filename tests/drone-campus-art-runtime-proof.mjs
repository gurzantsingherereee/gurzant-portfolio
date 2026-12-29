/* Actual runtime, real campus meshes and shared original campaign texture objects.
   Controlled image decode/events and CPU renderer only; not a device pixel benchmark. */
import assert from 'node:assert/strict';
import * as T from 'three';
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const win=new Window({url:'https://air.test/'});
for(const [key,value] of Object.entries({window:win,document:win.document,navigator:win.navigator,matchMedia:()=>({matches:true}),localStorage:win.localStorage}))Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
Object.defineProperty(document,'hidden',{value:false,configurable:true});
document.body.innerHTML='<main><button id="entry">Fly</button></main>';
let next=1,now=1000;const callbacks=new Map();
globalThis.requestAnimationFrame=fn=>{const id=next++;callbacks.set(id,fn);return id};
globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
function step(dt=130){now+=dt;const current=[...callbacks.values()];callbacks.clear();for(const fn of current)fn(now)}
function steps(n,dt=130){for(let i=0;i<n;i++)step(dt)}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function context(){return{fillStyle:'',strokeStyle:'',font:'',textAlign:'',textBaseline:'',lineWidth:1,filter:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return{addColorStop(){}}}}}
win.HTMLCanvasElement.prototype.getContext=function(kind){return kind==='2d'?context():null};
win.HTMLCanvasElement.prototype.toDataURL=()=> 'data:image/png;base64,AAAA';
win.HTMLCanvasElement.prototype.toBlob=fn=>fn(new win.Blob(['image'],{type:'image/png'}));
let mediaPlays=0;win.HTMLMediaElement.prototype.pause=function(){};win.HTMLMediaElement.prototype.play=()=>{mediaPlays++;return Promise.resolve()};win.HTMLMediaElement.prototype.load=function(){};
const requested=[];
globalThis.Image=class{constructor(){this.naturalWidth=1200;this.naturalHeight=800;}set src(v){this._src=v;if(v){requested.push(v);queueMicrotask(()=>{if(this._src===v)this.onload?.()})}}get src(){return this._src}};
const decoded=process.argv.includes('--decoded');
if(decoded){
 // Optional native CPU decode of the exact checked-in WebPs through the actual
 // stream; no dependencies ship to the site, no remote requests or GPU claim.
 const {createCanvas,Image:NativeImage}=createRequire(import.meta.url)('@napi-rs/canvas');
 win.HTMLCanvasElement.prototype.getContext=function(kind){
  if(kind!=='2d')return null;let c=this._nativeCanvas;
  if(!c||c.width!==this.width||c.height!==this.height)c=this._nativeCanvas=createCanvas(this.width||1,this.height||1);
  const ctx=c.getContext('2d');return new Proxy(ctx,{get:(o,k)=>k==='drawImage'?(im,...args)=>o.drawImage(im?._nativeCanvas||im,...args):typeof o[k]==='function'?o[k].bind(o):o[k],set:(o,k,v)=>{o[k]=v;return true}});
 };
 globalThis.Image=class extends NativeImage{set src(v){
  if(!v)return;if(typeof v!=='string'||!v.startsWith('/assets/')||v.includes('..'))throw Error('Unexpected nonlocal source');
  requested.push(v);super.src=fs.readFileSync(path.resolve(process.cwd(),'.'+decodeURIComponent(v)))
 }};
}
const server=await createServer({configFile:false,logLevel:'error',optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
const click=s=>{const el=document.querySelector(s);assert(el,s);el.click()};
const visible=s=>{const el=document.querySelector(s);return !!el&&!el.hidden&&!el.closest('[hidden]')};
const change=(s,value)=>{const e=document.querySelector(s);assert(e,s);e.value=value;e.dispatchEvent(new win.Event('change',{bubbles:true}))};
let stopped=0,muted=false,renders=0,liveScene=null,lastWalk=null;
try{
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js');
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {DISTRICTS,CONTACT}=await server.ssrLoadModule('/assets/drone/flight.js');
 const renderer=()=>({setSize(){},setPixelRatio(){},shadowMap:{},render(sc,cam){renders++;renderedCamera=cam;renderedScene=sc},dispose(){},forceContextLoss(){}});
 const runtime={forceLow:true,skipStartHub:true,campusPrototype:true,createRenderer:renderer,createScene:(_r,t,l,low,opts)=>{catalogTextures=t;const m=buildScene(null,t,l,low,opts),update=m.update;liveScene=m;m.update=(s,...rest)=>{lastWalk=s;return update(s,...rest)};return m},createAudio:()=>({radio(){},mute(v){muted=v},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}})};
 let renderedCamera=null,renderedScene=null,catalogTextures=null;
 async function start(rt=runtime){
  let done=false,error=null,result;
  const p=startDrone({entry:document.querySelector('#entry'),onExit(){stopped++},runtime:rt}).then(v=>{done=true;result=v},e=>{done=true;error=e});
  for(let i=0;i<40&&!done;i++){await pause(0);step();}
  await Promise.race([p,pause(2000).then(()=>{if(!done)throw Error('startup hung')})]);
  if(error)throw error;assert.equal(typeof result,'function');return result;
 }
 const exit=await start();steps(17);if(visible('.sweep-label'))click('[data-skip-sweep]');steps(4);await pause(430);
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js'),{CAMPAIGN_PIXELS}=await server.ssrLoadModule('/assets/drone/campaign-media.js');
 const url=id=>projects.find(p=>p.id===id).image;
 const campus=liveScene.campus,site=liveScene.campusSite.site;assert(campus&&site,'actual staged Eastbank building');
 const ids=campus.entrances.map(d=>d.art);assert.deepEqual(ids,['bestor','newatoms','haldirams']);
 const initial=requested.filter(v=>projects.some(p=>p.image===v));assert(!initial.includes(url('bestor'))&&!initial.includes(url('newatoms')),'do not fetch new campus work at launch');assert(initial.includes(url('haldirams')),'default original food stream remains');
 const place=d=>Object.assign(lastWalk,{x:site.x+d,z:site.z,y:18,height:18,vx:0,vz:0});
 // No other campaign district is within the ordinary 125m mobile radius at
 // this east-side approach. Crossing 85m alone must request the new lobby art.
 place(85.5);steps(8);await pause(20);assert(!requested.includes(url('newatoms'))&&!requested.includes(url('bestor')),'outside near-campus threshold');
 place(84.5);steps(8);await pause(20);steps(2);
 for(const id of ids){assert(requested.includes(url(id)),id+' not loaded by actual near-campus cadence');assert.equal(catalogTextures.get(id).userData.campaignReady,true,id+' original ready');}
 assert(campus.root.visible&&campus.artFaces.length===3);
 if(decoded)for(const id of ids){
  const c=catalogTextures.get(id).image,p=c.getContext('2d').getImageData(0,0,c.width,c.height).data,colors=new Set();
  for(let i=0;i<p.length;i+=4*541)colors.add(p[i]+','+p[i+1]+','+p[i+2]);assert(colors.size>8,id+' original image pixels actually decoded');
 }
 for(const face of campus.artFaces){const id=face.userData.scenicCampaignId,t=catalogTextures.get(id),p=face.geometry.parameters;assert.equal(face.material.map,t,'same shared existing stream object '+id);assert(t.userData.campaignReady&&t.isCanvasTexture);assert(Math.abs(p.width/p.height-CAMPAIGN_PIXELS[id][0]/CAMPAIGN_PIXELS[id][1])<.0001,'native aspect '+id);assert(face.visible&&face.parent===campus.root)}
 const n=requested.length;steps(18);await pause(15);assert.equal(requested.length,n,'repeated near-campus checks do not fetch duplicate images or video');assert.equal(mediaPlays,0,'no music/video decode');
 const released=new Set();for(const id of ids)catalogTextures.get(id).addEventListener('dispose',()=>released.add(id));
 exit();assert.equal(stopped,1);assert.equal(released.size,3,'all three actual shared lobby texture objects released on exit');
 console.log(JSON.stringify({initialOriginalRequests:initial.length,nearCampusIds:ids,actualArtFaces:campus.artFaces.length,readyTextures:3,releasedTextures:released.size,nativeDecoded:decoded,mediaPlays}));
 console.log('PASS: real staged runtime outside/inside 85m, same actual mounted artwork textures, native aspect, no additional startup or repeat loading, and complete exit disposal.');
}finally{await server.close();win.happyDOM.cancelAsync()}
