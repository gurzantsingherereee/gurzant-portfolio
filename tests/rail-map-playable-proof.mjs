// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import {mkdirSync,writeFileSync} from "node:fs";
import assert from 'node:assert/strict';
import {SOUTHEAST_MAINLAND as CAPITAL_BAY_COAST,SOUTHEAST_ISLANDS,southeastGeographyCandidate as capitalBayGeography} from '../assets/drone/southeast-geography-candidate.js';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {DAM_APPROACH as site,damLocal} from '../assets/drone/planning/mountain-dam-geography.js';
import {SUNSET_HARBOUR_SITE} from '../assets/drone/sunset-cargo-harbour.js';
import {sunsetPortLocal} from '../assets/drone/sunset-port-geography.js';
import {MOUNTAIN_ROADS} from '../assets/drone/planning/mountain-geography.js';
import {organicSample} from '../assets/drone/planning/organic-roads.js';
import * as T from 'three';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),portrait=process.argv.includes('--portrait'),target=desktop?60:30;
const siteId=site.id;
const win=new Window({url:'https://air.test/?debug=1'}),doc=win.document;
for(const [k,v] of Object.entries({window:win,document:doc,navigator:win.navigator,matchMedia:q=>({matches:!desktop&&q.includes('pointer'),addEventListener(){},removeEventListener(){}}),localStorage:win.localStorage}))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
Object.defineProperty(doc,'hidden',{value:false,writable:true,configurable:true});
Object.defineProperty(win.navigator,'maxTouchPoints',{value:desktop?0:5,configurable:true});
Object.defineProperty(win,'devicePixelRatio',{value:3,configurable:true});
const vv=new win.EventTarget();Object.assign(vv,portrait?{width:390,height:844,offsetLeft:0,offsetTop:0}:{width:812,height:375,offsetLeft:47,offsetTop:0});Object.defineProperty(win,'visualViewport',{value:vv,configurable:true});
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
 // The real public entry handler must fail back to portfolio without loading
 // the flight if the real browser lacks WebGL. This reproduces the observed cloud result.
 await server.ssrLoadModule('/assets/drone/entry.js');click('[data-drone-entry]');
 // Under concurrent CPU proof load, the two intentional entry/fade timers may
 // run later than their combined nominal 1830ms. Wait for actual readiness.
 const fallbackDeadline=Date.now()+8000;
 while(q('[data-drone-entry]').disabled&&Date.now()<fallbackDeadline)await sleep(50);
 assert(q('#drone-entry-status').textContent.includes('WebGL 2 is unavailable'));assert(!q('.drone-interface'));assert(!q('[data-drone-entry]').disabled);
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js'),{buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};let lastState=null;
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.cam=cam;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 const deadline=Date.now()+240000;while(!done&&Date.now()<deadline){await sleep(10);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}assert(done,'startup timeout');
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),vv.width+'px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),vv.offsetLeft+'px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,vv.width);assert.equal(rendererStats.h,vv.height);if(desktop){assert(rendererStats.r<=1);assert(vv.width*vv.height*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(vv.width*vv.height*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();



 // Inspect actual public map controls; one map DOM and exact measured paths.
 const map=q('.flight-map'),plot=q('.flight-map-plot'),svg=q('[data-continent-map]'),range=q('[data-map-range]');assert(map&&plot&&svg&&range);
 const out=process.env.MAP_PROOF_DIR||'../one-country-map-evidence';mkdirSync(out,{recursive:true});
 const snap=name=>writeFileSync(out+'/'+name+'.svg',svg.outerHTML.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
 const same=()=>{assert.equal(q('[data-continent-map]'),svg);assert.equal(doc.querySelectorAll('[data-continent-map]').length,1);assert.equal(svg.style.display,'block');assert.equal(q('.flight-city-map').style.display,'none');};
 const advance=()=>{for(let i=0;i<8;i++)step(130);same();},span=()=>Number(svg.dataset.mapSpan);
 assert(svg.querySelectorAll('[data-physical-rail-run]').length>3);const ids=()=>Array.from(svg.querySelectorAll('[data-map-rail-station]')).map(n=>n.dataset.mapRailStation);
 const atlasCoast=svg.querySelector('[data-map-shoreline]');assert(atlasCoast);const coastString=CAPITAL_BAY_COAST.map(([x,z])=>x.toFixed(2)+','+z.toFixed(2)).join(' ');assert.equal(atlasCoast.getAttribute('points'),coastString);assert.equal(svg.querySelectorAll('[data-map-island-shoreline]').length,SOUTHEAST_ISLANDS.length);assert.equal(svg.querySelector('[data-map-atlas-hydro]').getAttribute('clip-path'),'url(#air-atlas-land-clip)');assert.equal(capitalBayGeography(0,0).isLand,true);assert(capitalBayGeography(0,0).coastDistance<1000);assert.equal(capitalBayGeography(-230000,540000).waterKind,'ocean');
 const sampled=svg.querySelector('[data-map-sampled-water]');assert(sampled&&sampled.getAttribute('d').length>1000);const waterD=sampled.getAttribute('d');assert(waterD.includes(',2800.00'),'physical local sea must meet sample boundary into actual bay');const railGeometry=Array.from(svg.querySelectorAll('[data-physical-rail-run]')).map(n=>n.getAttribute('points'));const initialIds=ids(),rails=svg.querySelectorAll('[data-physical-rail-run]').length,roads=svg.querySelectorAll('[data-map-physical-road]').length;assert(initialIds.length>=29&&initialIds.includes('rail-north-quarter'));
 assert(roads>5);assert.equal(svg.querySelectorAll('[data-map-site][data-planned="true"]').length>8,true);
 const actualAirfields=rendererStats.scene.getObjectByName('AIR surveyed country airports');assert(actualAirfields);const physicalAirfields=actualAirfields.userData.airfieldSummary;assert.equal(physicalAirfields.length,3);
 const airportNodes=Array.from(svg.querySelectorAll('[data-map-built-airport][data-planned="false"]')),runwayNodes=Array.from(svg.querySelectorAll('[data-map-physical-runway]'));
 assert.deepEqual(airportNodes.map(n=>n.getAttribute('data-map-site')).sort(),physicalAirfields.map(s=>s.id).sort());assert.equal(runwayNodes.length,3);assert.equal(svg.querySelectorAll('[data-map-airport-survey]').length,0,'built airports supersede surveyed placeholders');assert(svg.querySelectorAll('[data-map-physical-highway]').length>0);assert(svg.querySelector('[data-physical-rail-run][data-metro-dash="true"]'),'actual local metro separately mapped');
 for(const [i,site] of physicalAirfields.entries()){const points=runwayNodes[i].getAttribute('points').split(' ').map(x=>x.split(',').map(Number));assert.equal(points.length,2);for(let k=0;k<2;k++){assert(Math.hypot(points[k][0]-site.runway[k].x,points[k][1]-site.runway[k].z)<.02,'actual runway map coordinates agree with scene');}}
 console.log('Actual built airports, runway and highway map paths',JSON.stringify({airports:physicalAirfields.map(s=>s.id),runways:runwayNodes.length,highways:svg.querySelectorAll('[data-map-physical-highway]').length}));

 assert(svg.querySelector('[data-map-site="sylvan-riverbank-town-orchard"][data-planned="false"]'),'actual connected Orchard Ridge map site');assert(svg.querySelector('[data-map-site="ridge-green"][data-planned="false"]'),'actual Ridge Green map site');assert(svg.querySelector('[data-map-site="sandstone-caravan-quarter"][data-planned="false"]'),'actual connected Caravan Quarter desert map site');assert(svg.querySelector('[data-map-site="east-reach-workyard"][data-planned="false"]'),'actual East Reach Works Quarter map site');assert(svg.querySelector('[data-map-site="sylvan-riverbank-town-orchard-lane"][data-planned="false"]'),'actual Orchard Lane map site');assert.equal(roads,201,'196 retained physical road runs plus exactly five surveyed Sunset local service roads');const portLines=[...svg.querySelectorAll('[data-map-physical-road]')].filter(n=>n.getAttribute('points').split(' ').every(p=>{const [x,z]=p.split(',').map(Number),l=sunsetPortLocal(x,z);return Math.abs(l.u)<450&&l.v>170&&l.v<540;}));assert.equal(portLines.length,5);assert(portLines.every(n=>!n.hasAttribute('data-map-physical-highway')),'local port roads never registered as national highways');const portRoot=rendererStats.scene.getObjectByName('Sunset cargo harbour · local physical district'),portRegistry=portRoot?.userData.harbourSummary;assert(portRegistry&&portRegistry.roads.length===5&&portRegistry.walks.length===2&&portRegistry.decks.length===5&&portRegistry.nationalTransport===false);writeFileSync(out+'/sunset-port-registry.json',JSON.stringify(portRegistry));assert.equal(svg.querySelectorAll('[data-map-facility-deck]').length,5);assert(!doc.querySelector('[data-place="sunset-cargo-harbour"]'),'no new port teleport');assert(svg.querySelector('[data-map-site="coral-haven-overlook"][data-planned="false"]'),'actual Coral overlook marker');assert(!doc.querySelector('[data-place="coral-haven-overlook"]'),'no overlook teleport');const shoreWalks=[...svg.querySelectorAll('[data-physical-walks] polyline')].map(n=>n.getAttribute('points').split(' ').map(p=>p.split(',').map(Number))).filter(p=>p.every(([x,z])=>x>431080&&x<431150&&z>287935&&z<287990));assert.equal(shoreWalks.length,5,'actual pedestrian paths only on existing walk layer');assert(!doc.querySelector('[data-place="sylvan-riverbank-town-orchard-lane"]'),'no Orchard Lane teleport');assert(!doc.querySelector('[data-place="east-reach-workyard"]'),'no new Works Quarter teleport');assert(!doc.querySelector('[data-place="sandstone-caravan-quarter"]'),'no new Caravan teleport destination');assert(!doc.querySelector('[data-place="sylvan-riverbank-town-orchard"]'),'no new teleport destination');
 if(!overlay.classList.contains('flight-menu-open'))click('[data-menu]');advance();const country=span();assert(country>2000000);assert.equal(svg.dataset.mapView,'full-country');assert.equal(q('.flight-map-head span').textContent,'Country overview');assert.equal(q('[data-map-cmd=locate]').textContent,'You nearby');const capitalMarker=svg.querySelector('[data-map-site="capital"]');assert.equal(Number(capitalMarker.getAttribute('cx')),151);assert.equal(Number(capitalMarker.getAttribute('cy')),151);const portMarker=svg.querySelector('[data-map-major-built-site][data-map-site="sunset-cargo-harbour"]');assert(portMarker&&portMarker.dataset.planned==='false'&&portMarker.getAttribute('display')==='inline');assert.match(portMarker.textContent,/local roads and berths only; national routes planned/);assert.equal(svg.querySelector('[data-map-site="sunset-surf"]').dataset.planned,'true');assert.equal(svg.querySelector('[data-map-physical-facility-decks]').getAttribute('display'),'none');assert(svg.querySelector('[data-atlas-biomes]'));const raster=svg.querySelector('[data-atlas-relief-image]'),regionRelief=svg.querySelector('[data-atlas-regional-relief]');assert(raster&&regionRelief);assert.equal(regionRelief.getAttribute('display'),'none');assert(!svg.querySelector('#air-atlas-biome-soft'));snap('country');
 const future=q('[data-map-future]'),futureLayer=svg.querySelector('[data-map-planned-corridors]');assert(future&&futureLayer&&futureLayer.children.length===41);assert.equal(future.checked,false);assert.equal(futureLayer.getAttribute('display'),'none');future.checked=true;future.dispatchEvent(new win.Event('change',{bubbles:true}));advance();assert.equal(futureLayer.getAttribute('display'),'inline');assert([...svg.querySelectorAll('[data-map-airport-survey]')].every(n=>n.getAttribute('display')==='none'));snap('country-planned');future.checked=false;future.dispatchEvent(new win.Event('change',{bubbles:true}));advance();assert.equal(futureLayer.getAttribute('display'),'none');

 click('[data-map-cmd="in"]');advance();assert.equal(span(),country/2);click('[data-map-cmd="in"]');advance();assert.equal(span(),country/4);assert.deepEqual(ids(),initialIds);snap('country-zoom');
 click('[data-map-cmd="locate"]');advance();assert.equal(span(),1300);assert.equal(regionRelief.getAttribute('display'),'inline');assert.equal(svg.querySelector('[data-atlas-relief-image]'),raster);assert(q('.flight-map-pad').style.display==='grid'||Array.from(plot.querySelectorAll('.flight-map-pad')).some(b=>b.style.display==='grid'));const oldTransform=svg.querySelector('[data-map-world]').getAttribute('transform');plot.dispatchEvent(new win.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));advance();assert.notEqual(svg.querySelector('[data-map-world]').getAttribute('transform'),oldTransform);snap('city-panned');
 click('[data-map-cmd="locate"]');advance();snap('nearby');
 range.value='385';range.dispatchEvent(new win.Event('input',{bubbles:true}));advance();assert(span()>10000&&span()<country);snap('rail-region');
 const zoom=span();advance();assert.equal(span(),zoom,'manual zoom persists while open');if(overlay.classList.contains('flight-menu-open'))click('[data-menu]');advance();assert.equal(span(),440);assert.equal(svg.dataset.mapView,'follow');assert.equal(q('.flight-map').getAttribute('aria-label'),'Nearby navigation');click('[data-menu]');advance();assert.equal(span(),country);assert.equal(svg.dataset.mapView,'full-country');assert.equal(Number(capitalMarker.getAttribute('cx')),151);assert.equal(Number(capitalMarker.getAttribute('cy')),151);snap('country-reopened');
 // Zoom on the actual major-built port using the same public wheel and drag
 // controls; exact local surveyed deck polygons are only displayed nearby.
 plot.getBoundingClientRect=()=>({left:0,top:0,width:200,height:200});plot.setPointerCapture=()=>{};
 const wheel=(x,y)=>{const e=new win.WheelEvent('wheel',{deltaY:-180,clientX:x,clientY:y,bubbles:true,cancelable:true}); // HappyDOM WheelEvent omits MouseEvent client coordinates.
 if(!Number.isFinite(e.clientX))Object.defineProperties(e,{clientX:{value:x},clientY:{value:y}});plot.dispatchEvent(e);};
 const pos=()=>({x:Number(portMarker.getAttribute('cx')),y:Number(portMarker.getAttribute('cy'))});
 let p0=pos();wheel(p0.x,p0.y);advance();p0=pos();
 const ptr=(type,x,y)=>plot.dispatchEvent(new win.PointerEvent(type,{pointerId:1,button:0,clientX:x,clientY:y,pointerType:'mouse',bubbles:true,cancelable:true}));ptr('pointerdown',p0.x,p0.y);ptr('pointermove',100,100);ptr('pointerup',100,100);advance();
 for(let i=0;i<30&&span()>9000;i++){const p=pos();wheel(p.x,p.y);advance();assert.equal(portMarker.getAttribute('display'),'inline','wheel anchored to actual port marker must keep it in view');}
 assert(span()<12000);assert.equal(svg.querySelector('[data-map-physical-facility-decks]').getAttribute('display'),'inline');assert.equal(portMarker.getAttribute('display'),'inline');snap('sunset-harbour');
 click('[data-map-cmd="fit"]');advance();assert.equal(span(),country);assert.deepEqual(ids(),initialIds);assert.equal(svg.querySelector('[data-map-sampled-water]'),sampled);assert.equal(sampled.getAttribute('d'),waterD);assert.equal(svg.querySelector('[data-map-shoreline]'),atlasCoast);assert.equal(atlasCoast.getAttribute('points'),coastString);assert.deepEqual(Array.from(svg.querySelectorAll('[data-physical-rail-run]')).map(n=>n.getAttribute('points')),railGeometry);
 console.log('One geographic map controller',JSON.stringify({country,rails,stations:initialIds.length,roads,capitalShoreSamples:Number(svg.querySelector('[data-map-physical-capital-terrain]').dataset.samples),capitalCoastMetres:capitalBayGeography(0,0).coastDistance,physicalSeaReachesSampleBoundary:waterD.includes(',2800.00'),physicalCoral:!!svg.querySelector('[data-map-physical-coastal-land]'),menuOpen:overlay.classList.contains('flight-menu-open')}));
 click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 console.log('One persistent country map: actual capital Menu, zoom+/−, locate, pan, slider, nearby follow, reopen country, fit, Exit PASS (CPU renderer double).');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
