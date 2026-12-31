// Actual startup CPU stage profile using the same live DOM/Three setup and
// a renderer double. Inspector samples are not hardware GPU/FPS or wall-time claims.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30;
const win=new Window({url:'https://air.test/?debug=1'}),doc=win.document;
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
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js');
 const renderer={setPixelRatio(){},setSize(){},shadowMap:{},render(){},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 const t=performance.now();let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 const deadline=Date.now()+240000;
 while(!done&&Date.now()<deadline){await sleep(10);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 assert(done);await launched;if(initError)throw initError;assert.equal(typeof stop,'function');assert(q('.flight-loading').hidden);
 for(let i=0;i<40;i++)step(130);
 if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();
 if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();
 for(let i=0;i<30;i++)step(33.34);
 assert.equal(q('.drone-interface').dataset.playerPhase,'flying');
 const {Session}=await import('node:inspector'),session=new Session();session.connect();const post=(name,params={})=>new Promise((resolve,reject)=>session.post(name,params,(e,v)=>e?reject(e):resolve(v)));await post('Profiler.enable');await post('Profiler.setSamplingInterval',{interval:500});await post('Profiler.start');
 const startDebug=q('[data-air-debug]').textContent;
 const key=(type,k)=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent(type,{key:k,bubbles:true}));
 let idleMs=[],flyMs=[];
 const dt=desktop?1000/60:1000/30;
 for(let i=0;i<160;i++){const s=performance.now();step(dt);idleMs.push(performance.now()-s)}
 key('keydown','w');
 for(let i=0;i<160;i++){const s=performance.now();step(dt);flyMs.push(performance.now()-s)}
 key('keyup','w');
 steps_unused:for(let i=0;i<5;i++)step(dt);
 const wall=idleMs.reduce((a,b)=>a+b,0)+flyMs.reduce((a,b)=>a+b,0);
 const ms=a=>{const sort=[...a].sort((a,b)=>a-b);return {sum:a.reduce((a,b)=>a+b,0),median:sort[Math.floor(a.length*.5)],p95:sort[Math.floor(a.length*.95)],p99:sort[Math.floor(a.length*.99)]}};
 console.log(JSON.stringify({startDebug,endDebug:q('[data-air-debug]').textContent,idle:ms(idleMs),flight:ms(flyMs)}));
 const {profile}=await post('Profiler.stop');session.disconnect();const nodes=new Map(profile.nodes.map(n=>[n.id,n])),times=new Map(),total=new Map(),parents=new Map();for(const n of profile.nodes)for(const id of n.children||[])parents.set(id,n.id);
 for(let i=0;i<profile.samples.length;i++){const dt=profile.timeDeltas[i],id=profile.samples[i];times.set(id,(times.get(id)||0)+dt);for(let n=id;n;n=parents.get(n))total.set(n,(total.get(n)||0)+dt)}
 const result=list=>[...list].sort((a,b)=>b[1]-a[1]).slice(0,25).map(([id,us])=>{const f=nodes.get(id).callFrame;return{ms:Math.round(us/1000),selfMs:Math.round((times.get(id)||0)/1000),fn:f.functionName,file:f.url.split('/').at(-1),line:f.lineNumber+1}});
 console.log(JSON.stringify({wallMs:wall,topSelf:result(times),topInclusive:result(total)},null,2));stop();stop=null;
}finally{stop?.();await server.close();await win.happyDOM.abort();}
