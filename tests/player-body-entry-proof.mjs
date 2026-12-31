// Actual live world DOM and licensed skinned player at emulated iPhone
// landscape/portrait. Renderer is an instrumented CPU double; not device FPS.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop');
const win=new Window({url:'https://air.test/'}),doc=win.document;
for(const [k,v] of Object.entries({window:win,document:doc,navigator:win.navigator,matchMedia:q=>({matches:!desktop&&q.includes('pointer'),addEventListener(){},removeEventListener(){}}),localStorage:win.localStorage}))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
Object.defineProperty(doc,'hidden',{value:false,writable:true,configurable:true});
Object.defineProperty(win.navigator,'maxTouchPoints',{value:desktop?0:5,configurable:true});
Object.defineProperty(win,'devicePixelRatio',{value:3,configurable:true});
const vv=new win.EventTarget();Object.assign(vv,{width:812,height:375,offsetLeft:47,offsetTop:0});Object.defineProperty(win,'visualViewport',{value:vv,configurable:true});
doc.head.innerHTML='<meta name="viewport" content="width=device-width, initial-scale=1">';
doc.body.innerHTML='<main><button data-drone-entry id="entry">Fly drone mode</button><p id="drone-entry-status"></p></main>';
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:String(t).length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
win.HTMLCanvasElement.prototype.getContext=function(t){return t==='2d'?ctx:null};
win.HTMLMediaElement.prototype.pause=function(){};win.HTMLMediaElement.prototype.play=()=>Promise.resolve();win.HTMLMediaElement.prototype.load=function(){};
globalThis.Image=class{constructor(){this.naturalWidth=512;this.naturalHeight=512}set src(v){this._src=v}get src(){return this._src}};
let next=1,now=1000;const callbacks=new Map();globalThis.requestAnimationFrame=cb=>{const id=next++;callbacks.set(id,cb);return id};globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
function step(dt=130){now+=dt;const queue=[...callbacks.values()];callbacks.clear();for(const cb of queue)cb(now)}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),q=s=>doc.querySelector(s),click=s=>{assert(q(s),s);q(s).click()};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
let stop;
try{
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js'),{buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const rendererStats={scene:null,renders:0};
 const renderer={setPixelRatio(){},setSize(){},shadowMap:{},render(scene){rendererStats.renders++;rendererStats.scene=scene},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),{MeshoptDecoder}=await import('three/addons/libs/meshopt_decoder.module.js');
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),modelCalls=[];
 const playerOptions={enabled:true,loadModel:async id=>{
   modelCalls.push(id);const b=await fs.readFile(new URL('../assets/drone/humans/'+id+'.glb',import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
 },loadTexture:async name=>{const b=await fs.readFile(new URL('../assets/drone/player-wardrobe/'+name,import.meta.url));assert.equal(b.toString('ascii',8,12),'WEBP');const t=new T.Texture();t.name=name;return t}};
 const runtime={forceLow:true,skipStartHub:true,playerOptions,createRenderer:()=>renderer,createScene:(_r,t,l,low,opts)=>buildScene(null,t,l,low,opts),createAudio:()=>audio};
 async function launch(){
  let done=false,error;const p=startDrone({entry:q('#entry'),onExit:()=>{},runtime}).then(v=>{stop=v;done=true},e=>{error=e;done=true});
  for(let i=0;i<100&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
  await p;if(error)throw error;assert.equal(typeof stop,'function');
  for(let i=0;i<22;i++)step();if(!q('.sweep-label').hidden)click('[data-skip-sweep]');if(!q('.zone-cinematic').hidden)click('[data-skip-zone]');step()
 }
 const rig=()=>rendererStats.scene?.getObjectByName('AIR-approved-Gurzant-player');
 async function until(ready){for(let i=0;i<160&&!ready();i++){await sleep(10);step()}assert(ready(),'actual game avatar unavailable')}
 function menu(){if(!q('.drone-interface').classList.contains('flight-menu-open'))click('[data-menu]')}
 function change(s,value){const e=q(s);assert(e,s);e.value=value;e.dispatchEvent(new win.Event('change',{bubbles:true}))}
 await launch();assert(q('.flight-body-actions').hidden,'not visible in flight');
 menu();click('[data-walk]');await until(()=>rig());step();assert.equal(q('.flight-body-actions').hidden,desktop,'touch action HUD only visible on mobile walking');
 const pose=()=>rig().parent.userData.character.realPose;
 function action(kind){if(desktop){const k={sit:'z',crouch:'x',jump:'j'}[kind];q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true}));q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));}else click('[data-player-action="'+kind+'"]')}
 action('sit');for(let i=0;i<5;i++)step();
 assert.equal(pose(),'sit');assert.equal(q('[data-player-action="sit"]').getAttribute('aria-pressed'),'true');
 action('sit');for(let i=0;i<5;i++)step();assert.equal(pose(),'idle');
 function key(k,type='keydown'){doc.dispatchEvent(new win.KeyboardEvent(type,{key:k,bubbles:true}));}
 if(desktop){const canvas=q('.flight-canvas');canvas.dispatchEvent(new win.KeyboardEvent('keydown',{key:'x',bubbles:true}));}else click('[data-player-action="crouch"]');
 for(let i=0;i<5;i++)step();assert.equal(pose(),'crouch');
 // Body action restores locomotion when the user deliberately moves.
 if(desktop)q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:'w',bubbles:true}));else click('[data-player-action="crouch"]');
 for(let i=0;i<5;i++)step();assert(!['crouch','sit'].includes(pose()));
 if(desktop)q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:'w',bubbles:true}));
 for(let i=0;i<8;i++)step();
 action('jump');step();assert.equal(pose(),'jump');for(let i=0;i<10;i++)step();assert.equal(pose(),'idle');
 menu();click('[data-wardrobe]');assert(q('.flight-body-actions').hidden);change('[data-wardrobe-outfit]','red');click('[data-wardrobe-apply]');await until(()=>rig()?.getObjectByName('m112_hipoly_81_bones_static')?.material.map.name==='red-jacket.webp');
 action('sit');for(let i=0;i<5;i++)step();assert.equal(pose(),'sit');
 menu();click('[data-walk]');step();assert(!rig());assert(q('.flight-body-actions').hidden);
 menu();click('[data-walk]');await until(()=>rig());step();assert.equal(pose(),'idle');
 menu();click('[data-reset]');step();assert(q('.flight-body-actions').hidden);
 menu();click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 console.log('Real AIR world in '+(desktop?'keyboard':'touch-button')+' mode: action HUD visibility, sit/crouch/jump, toggle/movement restoration, wardrobe, return to drone, Reset and Exit PASS (CPU test)');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
