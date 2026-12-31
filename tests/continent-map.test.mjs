import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createContinentMap,createMapViewport,continentMapProjection,formatMapDistance,inCityMapBounds,physicalWaterPath,physicalRailRuns,physicalTerrainWetMap} from '../assets/drone/continent-map.js';
const bounds={minX:-1332307.692,maxX:667692.308,minZ:-576923.077,maxZ:548076.923},cityBounds={minX:-265,maxX:310,minZ:-575,maxZ:262};
function fixture(extra={}){
 const window=new Window(),d=window.document,plot=d.createElement('div'),city=d.createElementNS('http://www.w3.org/2000/svg','svg'),marker=d.createElement('span'),pad=d.createElement('button');pad.className='flight-map-pad';pad.dataset.pad='food';pad.style.display='grid';plot.append(city,marker,pad);const panel=d.createElement('div');panel.className='flight-map';panel.innerHTML='<div class="flight-map-head"><span>Country map</span></div><button data-map-cmd="fit">Country</button><button data-map-cmd="locate">Locate</button>';panel.append(plot);d.body.append(panel);
 const rail=d.createElementNS('http://www.w3.org/2000/svg','polyline');rail.setAttribute('data-map-city-rail','');rail.setAttribute('points','0,0 30,50 0,0');city.append(rail);const station=d.createElementNS('http://www.w3.org/2000/svg','circle');station.setAttribute('data-map-city-station','metro-one');station.setAttribute('cx','30');station.setAttribute('cy','50');city.append(station);
 const m=createContinentMap({plot,cityMap:city,marker,bounds,coast:[[bounds.minX,bounds.minZ],[bounds.maxX,bounds.minZ],[bounds.maxX,bounds.maxZ]],rivers:[[[0,0],[4000,5000]]],destinations:[{x:0,z:0,id:'capital',name:'Capital',state:'existing-capital'},{x:50000,z:50000,id:'planned',name:'Planned destination',state:'planned-geography'}],cityBounds,districtPads:[{id:'food',x:30,z:50}],...extra});return{window,d,plot,city,marker,pad,m};
}
test('asymmetric world has same scale in both axes and full-country camera equals prior projection',()=>{const p=continentMapProjection(bounds),v=createMapViewport(bounds),a=p.project({x:bounds.minX,z:bounds.minZ}),b=p.project({x:bounds.maxX,z:bounds.maxZ}),c=p.project({x:0,z:0});assert.ok(Math.abs((b.x-a.x)/(b.y-a.y)-2000/1125)<1e-6);const q=v.project({x:0,z:0});assert.ok(Math.hypot(q.x-c.x,q.y-c.y)<1e-10);assert.equal(p.project(null),null);});
test('same persistent SVG from player follow to country, continuous zoom, pan and locate; restored district button remains clickable',()=>{
 const{m,plot,pad,city,marker}=fixture();const svg=m.svg;let hits=0;pad.addEventListener('click',()=>hits++);
 m.update({x:0,z:0,yaw:Math.PI/2});assert.equal(m.svg,svg);assert.equal(city.style.display,'none');assert.equal(marker.style.display,'none');assert.equal(pad.style.display,'grid');assert.match(svg.querySelector('[data-regional-player]').getAttribute('transform'),/rotate\(-90.00\)/);pad.click();assert.equal(hits,1);
 m.update({x:0,z:0,yaw:0},null,true);assert.equal(m.viewport.span,m.maxSpan);assert.equal(pad.style.display,'none');const before=m.viewport.span;m.zoom(2);assert.equal(m.viewport.span,before/2);m.locate();assert.equal(m.viewport.span,1300);assert.equal(pad.style.display,'grid');const projected=m.viewport;assert.ok(Math.abs(parseFloat(pad.style.left)-(100+(30-projected.x)*projected.scale)/2)<1e-10);
 m.pan(20,-15);const panned=m.viewport;assert.notEqual(panned.x,projected.x);m.update({x:200,z:200,yaw:0},null,true);assert.deepEqual(m.viewport,panned,'manual pan/zoom persists while menu remains open');m.update({x:200,z:200,yaw:0},null,false);assert.equal(m.viewport.span,440);assert.equal(svg.dataset.mapView,'follow');m.update({x:200,z:200,yaw:0},null,true);assert.equal(m.viewport.span,m.maxSpan);assert.equal(svg.dataset.mapView,'full-country');assert.equal(plot.querySelectorAll('[data-continent-map]').length,1);
 m.fit();assert.equal(m.viewport.span,m.maxSpan);m.dispose();assert.equal(city.style.display,'');assert.equal(marker.style.display,'');assert.equal(pad.style.display,'grid');assert.equal(plot.contains(svg),false);
});
test('anchor zoom mathematical invertibility and pan bounded over country',()=>{const v=createMapViewport(bounds);v.set(-25000,35000,200000);const before=v.unproject(122,83);v.zoom(2,122,83);const after=v.unproject(122,83);assert.ok(Math.hypot(before.x-after.x,before.z-after.z)<1e-8);v.pan(100000,100000);let s=v.snapshot();assert.ok(s.x>=bounds.minX&&s.z>=bounds.minZ);v.zoom(1e9);assert.equal(v.snapshot().span,v.minSpan);v.zoom(1e-9);assert.equal(v.snapshot().span,v.maxSpan);});
test('distance labels and bounds preserve existing semantics',()=>{assert.equal(formatMapDistance(75.2),'75 m');assert.equal(formatMapDistance(1600),'1.6 km');assert.equal(formatMapDistance(1332307),'1332 km');assert.equal(formatMapDistance(NaN),'—');assert.equal(inCityMapBounds({x:0,z:-5},{minX:-10,maxX:10,far:-10,near:10}),true);});
test('physical roads/rails and stations share actual coordinates; do not join invalid gaps or draw planned roads',()=>{
 const path=[{x:4000,z:5000},{x:20000,z:5000},null,{x:31000,z:7000},{x:40000,z:10000}],road=[{x:910,z:-1160},{x:10000,z:9000},{x:20000,z:19975}],stations=[{id:'real-a',x:4000,z:5000,name:'A'},{id:'real-b',x:40000,z:10000,name:'B'}];
 const{m}=fixture({localRails:[path],localRailStations:stations,localRoads:[road],countryRoads:[road]});assert.equal(physicalRailRuns([path]).length,2);const rails=m.svg.querySelectorAll('[data-physical-rail-run]');assert.equal(rails.length,3);assert.equal(m.svg.querySelectorAll('[data-map-physical-road]').length,1);assert.match(rails[1].getAttribute('points'),/20000.00,5000.00$/);assert.match(rails[2].getAttribute('points'),/^31000.00,7000.00/);
 m.update({x:30,z:50,yaw:0},null,true);let p=m.viewport;const dot=m.svg.querySelector('[data-map-rail-station="metro-one"]');assert.ok(Math.abs(Number(dot.getAttribute('cx'))-(100+(30-p.x)*p.scale))<1e-10);assert.ok(Math.abs(Number(dot.getAttribute('cy'))-(100+(50-p.z)*p.scale))<1e-10);assert.equal(m.svg.querySelectorAll('[data-map-rail-station]').length,3);
 assert.equal(m.svg.querySelector('[data-map-site="planned"]').getAttribute('data-planned'),'true');m.locate();p=m.viewport;assert.equal(Number(dot.getAttribute('cx')),100);assert.equal(Number(dot.getAttribute('cy')),100);
 m.pan(300,300);assert.equal(m.svg.querySelector('[data-regional-player]').getAttribute('display'),'none');m.dispose();
});
test('keyboard controls pan and zoom accessible map, no separate map node',()=>{const{m,plot,window}=fixture();m.update({x:0,z:0,yaw:0},null,true);const old=m.viewport.span;plot.dispatchEvent(new window.KeyboardEvent('keydown',{key:'+',bubbles:true,cancelable:true}));assert.equal(m.viewport.span,old/2);plot.dispatchEvent(new window.KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}));assert.equal(m.viewport.span,1300);const x=m.viewport.x;plot.dispatchEvent(new window.KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true,cancelable:true}));assert.ok(m.viewport.x>x);plot.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Home',bubbles:true,cancelable:true}));assert.equal(m.viewport.span,m.maxSpan);m.dispose();});
test('actual indexed clipped water triangles retained, roads layer above water',async()=>{const THREE=await import('three');const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([550,0,-537,553,0,-540,557,5.3,-545,562,5.3,-548],3));geometry.setIndex([0,1,2,1,3,2]);const mesh=new THREE.Mesh(geometry);mesh.name='actual water';const path=physicalWaterPath(mesh);assert.equal(path,'M550.00,-537.00L553.00,-540.00L557.00,-545.00ZM553.00,-540.00L562.00,-548.00L557.00,-545.00Z');const{m}=fixture({localWaterMeshes:[mesh],localRoads:[[{x:550,z:-537},{x:562,z:-548}]]});m.update({x:557,z:-545,yaw:0});const layer=m.svg.querySelector('[data-local-physical-water]');assert.equal(layer.children[0].getAttribute('d'),path);assert.equal(layer.nextElementSibling.getAttribute('data-local-physical-roads'),'');m.dispose();geometry.dispose();mesh.material.dispose();});
test('coast detail uses surveyed dry physical samples only; no fictional island or routes',()=>{const cove={x:420000,z:280000,span:90};const{m}=fixture({cove,biomeAt:()=>({biome:'ocean',waterKind:'ocean'}),terrainSample:(x,z)=>({distance:Math.hypot(x-cove.x,z-cove.z)<35?12:-3})});assert(m.svg.querySelector('[data-map-physical-coastal-land]'));assert(m.svg.querySelector('[data-map-site="coral-rocky-island"]'));m.dispose();const{m:dry}=fixture({cove,biomeAt:()=>({biome:'ocean',waterKind:'ocean'}),terrainSample:()=>({distance:-3})});assert.equal(dry.svg.querySelector('[data-map-physical-coastal-land]'),null);dry.dispose();});
test('wheel and two-finger pinch drive same geographic viewport, drag pans and ends cleanly',()=>{
 const{m,plot,window}=fixture();plot.getBoundingClientRect=()=>({left:0,top:0,width:200,height:200});plot.setPointerCapture=()=>{};
 m.update({x:0,z:0,yaw:0},null,true);m.locate();const original=m.viewport.span;
 plot.dispatchEvent(new window.WheelEvent('wheel',{deltaY:-100,clientX:100,clientY:100,bubbles:true,cancelable:true}));assert(m.viewport.span<original);
 const down=(id,x,y)=>plot.dispatchEvent(new window.PointerEvent('pointerdown',{pointerId:id,clientX:x,clientY:y,pointerType:'touch',button:0,bubbles:true,cancelable:true})),move=(id,x,y)=>plot.dispatchEvent(new window.PointerEvent('pointermove',{pointerId:id,clientX:x,clientY:y,pointerType:'touch',bubbles:true,cancelable:true})),up=id=>plot.dispatchEvent(new window.PointerEvent('pointerup',{pointerId:id,pointerType:'touch',bubbles:true,cancelable:true}));
 down(1,70,100);down(2,130,100);const pre=m.viewport.span;move(2,160,100);assert(m.viewport.span<pre);up(2);const x=m.viewport.x;move(1,85,100);assert(m.viewport.x<x);up(1);const after=m.viewport;move(1,115,100);assert.deepEqual(m.viewport,after);m.dispose();
});

test('physical capital shore water comes from sampled world terrain, not separate coarse atlas; one shape persists across zoom',()=>{const sample=(x,z)=>({distance:x+z*.25-5});const sampled=physicalTerrainWetMap(sample,{outer:140,step:70,inner:0,fine:14});assert(sampled.samples>0&&sampled.path.includes('5.00,0.00'));const{m}=fixture({capitalTerrainSample:sample});const wet=m.svg.querySelector('[data-map-sampled-water]'),path=wet.getAttribute('d');assert(path.length>0);m.update({x:0,z:0,yaw:0},null,true);m.locate();assert.equal(m.svg.querySelector('[data-map-sampled-water]'),wet);assert.equal(wet.getAttribute('d'),path);m.fit();assert.equal(wet.getAttribute('d'),path);m.dispose();});
test('future corridors are opt-in visible only at overview, while built paths and markers remain physically sourced',()=>{
 const road={points:[[-100000,0],[100000,0]]},rail={points:[[-100000,20000],[100000,20000]]};
 const{m}=fixture({plannedRoads:[road],plannedRails:[rail],localRoads:[[{x:15,z:15},{x:20,z:20}]]});
 const layer=m.svg.querySelector('[data-map-planned-corridors]'),geom=layer.children[0].getAttribute('points');
 assert.equal(layer.children.length,2);assert.equal(m.futureVisible,false);
 m.update({x:0,z:0,yaw:0},null,true);assert.equal(layer.getAttribute('display'),'none');
 m.setFutureVisible(true);assert.equal(layer.getAttribute('display'),'inline');assert.equal(layer.children[0].getAttribute('points'),geom);
 assert.equal(m.svg.querySelectorAll('[data-map-physical-road]').length,1);
 m.locate();assert.equal(layer.getAttribute('display'),'none');assert.equal(m.futureVisible,true);
 m.fit();assert.equal(layer.getAttribute('display'),'inline');m.update({x:0,z:0,yaw:0},null,false);assert.equal(layer.getAttribute('display'),'none');
 m.update({x:0,z:0,yaw:0},null,true);m.setFutureVisible(false);assert.equal(layer.getAttribute('display'),'none');m.dispose();
});

test('canonical satellite atlas uses two static geographically registered relief images, not per-entry biome sampling or SVG blur',()=>{
 const canonical={minX:-2200000,maxX:520000,minZ:-2240000,maxZ:560000};let sampled=0;const{m}=fixture({bounds:canonical,biomeAt:()=>{sampled++;return {biome:'forest'}}});
 assert.equal(sampled,0);const raster=m.svg.querySelector('[data-atlas-relief-image]'),region=m.svg.querySelector('[data-atlas-regional-relief]');
 assert(raster&&region);assert.equal(raster.getAttribute('x'),String(canonical.minX));assert.equal(raster.getAttribute('width'),String(canonical.maxX-canonical.minX));assert.equal(region.getAttribute('x'),'-120000');
 assert.equal(m.svg.querySelector('#air-atlas-biome-soft'),null);
 m.update({x:0,z:0,yaw:0},null,true);assert.equal(region.getAttribute('display'),'none');m.locate();assert.equal(region.getAttribute('display'),'inline');assert.equal(m.svg.querySelector('[data-atlas-relief-image]'),raster);
 m.fit();assert.equal(region.getAttribute('display'),'none');assert.equal(m.svg.querySelector('[data-atlas-regional-relief]'),region);m.dispose();
});
test('physical local relief shades reuse exact signed-water height samples and hide at broad atlas zoom',()=>{
 let reads=0;const sample=(x,z)=>{reads++;return {height:20+x*.02+z*.03,distance:x+z*.25-5}};
 const {m}=fixture({capitalTerrainSample:sample}),local=m.svg.querySelector('[data-map-physical-capital-terrain]'),shade=local.querySelector('[data-map-physical-relief]');
 assert.equal(reads,Number(local.dataset.samples));assert(shade.children.length>0);
 const wet=local.querySelector('[data-map-sampled-water]'),d=wet.getAttribute('d');
 m.update({x:0,z:0,yaw:0},null,true);assert.equal(local.getAttribute('display'),'none');
 m.locate();assert.equal(local.getAttribute('display'),'inline');assert.equal(wet.getAttribute('d'),d);
 assert.equal(reads,Number(local.dataset.samples));m.dispose();
});
test('island coast and real runways use one map; airport surveys remain planned and are hidden at national zoom',()=>{
 const {m}=fixture({islands:[[[10000,10000],[15000,10000],[15000,15000]]],airportSurveys:[{id:'survey-only',name:'Survey only',x:5000,z:5000},{id:'survey-built',name:'Survey built',x:1000,z:1000}],localSites:[{id:'actual-airport',name:'Real airfield',x:1100,z:1000,builtAirport:true}],localRunways:[[{x:700,z:1000},{x:1500,z:1000}]]});
 assert.equal(m.svg.querySelectorAll('[data-map-island-shoreline]').length,1);
 assert.equal(m.svg.querySelectorAll('[data-map-physical-runway]').length,1);
 assert.equal(m.svg.querySelectorAll('[data-map-airport-survey]').length,1);
 assert(m.svg.querySelector('[data-map-built-airport]'));
 m.update({x:0,z:0,yaw:0},null,true);m.setFutureVisible(true);assert.equal(m.svg.querySelector('[data-map-airport-survey]').getAttribute('display'),'none');
 m.setSpan(20000);m.locate();m.setSpan(20000);assert.equal(m.svg.querySelector('[data-map-airport-survey]').getAttribute('display'),'inline');m.dispose();
});

test('remote Coastal terrain follow never recentres the full country or its Capital on menu reopen',()=>{
 const canonical={minX:-2200000,maxX:520000,minZ:-2240000,maxZ:560000};
 const {m,plot}=fixture({bounds:canonical}),actual=m.svg,remote={x:431110,z:287924,yaw:1};
 m.update(remote,null,false);assert.equal(m.viewport.span,440);assert.equal(actual.dataset.mapView,'follow');const panel=plot.closest('.flight-map');assert.equal(panel.getAttribute('aria-label'),'Nearby navigation');assert.equal(panel.querySelector('[data-map-cmd=locate]').textContent,'You nearby');
 assert.match(actual.querySelector('[data-regional-player]').getAttribute('transform'),/translate\(100.00 100.00\)/);
 m.update(remote,null,true);assert.equal(actual.dataset.mapView,'full-country');assert.equal(m.viewport.span,m.maxSpan);assert.equal(panel.querySelector('.flight-map-head span').textContent,'Country overview');
 const marker=actual.querySelector('[data-map-site="capital"]');assert.equal(Number(marker.getAttribute('cx')),151);assert.equal(Number(marker.getAttribute('cy')),151);
 m.locate();assert.equal(actual.dataset.mapView,'nearby-detail');assert.equal(m.viewport.span,1300);assert.equal(panel.querySelector('.flight-map-head span').textContent,'Nearby detail');
 m.update({...remote,x:431111},null,true);assert.equal(m.viewport.x,remote.x,'manual nearby view does not follow the player while open');
 m.update(remote,null,false);m.update(remote,null,true);assert.equal(m.viewport.span,m.maxSpan);assert.equal(Number(marker.getAttribute('cx')),151);assert.equal(Number(marker.getAttribute('cy')),151);assert.equal(plot.querySelectorAll('[data-continent-map]').length,1);
 m.dispose();
});


test('major physically built local port is labelled nationally but planned coastal site remains separate',()=>{
 const canonical={minX:-2200000,maxX:520000,minZ:-2240000,maxZ:560000},port={id:'sunset-cargo-harbour',name:'Sunset Cargo Harbour',x:24415.84577161719,z:-1494819.5020721215,majorBuiltSite:true,regionType:'urban',transportStatus:'local roads and berths only; national routes planned'},planned={id:'sunset-surf',name:'Sunset Surf',x:19762.4946,z:-1504204.4372,state:'planned-geography'},road=[{x:port.x,z:port.z},{x:port.x+100,z:port.z}],deck=[{x:port.x,z:port.z},{x:port.x+10,z:port.z},{x:port.x+10,z:port.z+10},{x:port.x,z:port.z+10}];
 const {m}=fixture({bounds:canonical,destinations:[planned],localSites:[port],localRoads:[road],localFacilityDecks:[deck]});
 m.update(port,null,true);const svg=m.svg,marker=svg.querySelector('[data-map-major-built-site]'),plannedMarker=svg.querySelector('[data-map-site="sunset-surf"]'),facility=svg.querySelector('[data-map-physical-facility-decks]');
 assert.equal(marker.getAttribute('display'),'inline');assert.equal(marker.dataset.planned,'false');assert.match(marker.textContent,/local roads and berths only/);assert.equal(plannedMarker.dataset.planned,'true');assert.equal(facility.getAttribute('display'),'none');assert.equal(svg.querySelectorAll('[data-map-physical-highway]').length,0);assert.equal(svg.querySelectorAll('[data-map-physical-road]').length,1);
 assert.ok([...svg.querySelectorAll('text')].some(n=>n.textContent==='Sunset Cargo Harbour'),'national port name visible, not a renamed planned site');
 m.locate();assert.equal(marker.getAttribute('display'),'inline');assert.equal(facility.getAttribute('display'),'inline');assert.equal(facility.querySelectorAll('[data-map-facility-deck]').length,1);assert.equal(m.svg,svg);m.fit();assert.equal(facility.getAttribute('display'),'none');m.dispose();
});
