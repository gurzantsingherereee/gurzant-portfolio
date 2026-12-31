import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createContinentMap,continentMapProjection,formatMapDistance,inCityMapBounds} from '../assets/drone/continent-map.js';
const bounds={minX:-1332307.692,maxX:667692.308,minZ:-576923.077,maxZ:548076.923},cityBounds={minX:-265,maxX:310,minZ:-575,maxZ:262};
function fixture(){const window=new Window(),d=window.document,plot=d.createElement('div'),city=d.createElementNS('http://www.w3.org/2000/svg','svg'),marker=d.createElement('span'),pad=d.createElement('button');pad.className='flight-map-pad';pad.style.display='grid';plot.append(city,marker,pad);d.body.append(plot);const m=createContinentMap({plot,cityMap:city,marker,bounds,coast:[[bounds.minX,bounds.minZ],[bounds.maxX,bounds.minZ],[bounds.maxX,bounds.maxZ]],rivers:[[[0,0],[4000,5000]]],destinations:[{x:0,z:0,name:'Capital'},{x:50000,z:50000,name:'Planned destination'}],cityBounds});return{window,d,plot,city,marker,pad,m};}
test('asymmetric map uses identical physical scale on both axes',()=>{const p=continentMapProjection(bounds),a=p.project({x:bounds.minX,z:bounds.minZ}),b=p.project({x:bounds.maxX,z:bounds.maxZ}),c=p.project({x:0,z:0});assert.ok(Math.abs((b.x-a.x)/(b.y-a.y)-2000/1125)<1e-6);assert.ok(c.x>100);assert.ok(c.y>100);assert.equal(p.project(null),null);});
test('switches on real authored boundary, preserves existing HUD and restores every pad',()=>{const {d,plot,city,marker,pad,m}=fixture();assert.equal(m.update({x:310,z:262,yaw:0}),false);assert.equal(m.svg.style.display,'none');assert.equal(m.update({x:311,z:262,yaw:Math.PI/2},{x:0,z:0}),true);assert.equal(m.svg.style.display,'block');assert.equal(city.style.display,'none');assert.equal(marker.style.display,'none');assert.equal(pad.style.display,'none');assert.match(m.svg.querySelector('[data-regional-player]').getAttribute('transform'),/rotate\(-90.00\)/);assert.equal(m.svg.querySelector('[data-regional-guide]').getAttribute('display'),null);const p2=d.createElement('button');p2.className='flight-map-pad';plot.append(p2);m.update({x:1000,z:262,yaw:0});assert.equal(p2.style.display,'none');assert.equal(m.svg.querySelector('[data-regional-guide]').getAttribute('display'),'none');assert.equal(m.update({x:0,z:0,yaw:0}),false);assert.equal(city.style.display,'');assert.equal(marker.style.display,'');assert.equal(pad.style.display,'grid');assert.equal(p2.style.display,'');m.update({x:1000,z:262,yaw:0});m.dispose();assert.equal(city.style.display,'');assert.equal(plot.contains(m.svg),false);});
test('distance labels are appropriately scaled and bounds accept existing flight keys',()=>{assert.equal(formatMapDistance(75.2),'75 m');assert.equal(formatMapDistance(1600),'1.6 km');assert.equal(formatMapDistance(1332307),'1332 km');assert.equal(formatMapDistance(NaN),'—');assert.equal(inCityMapBounds({x:0,z:-5},{minX:-10,maxX:10,far:-10,near:10}),true);});

test('near-capital regional navigation pans at true local scale; long-distance overview remains available',()=>{
 const {d,plot,city,marker,m}=fixture();
 const physical=[{x:-100,z:-525},{x:-100,z:-700},{x:-120,z:-1100}];m.setLocalRoads([physical]);
 const roads=m.svg.querySelector('[data-local-physical-roads]');assert.equal(roads.children.length,2);
 assert.match(roads.lastElementChild.getAttribute('points'),/-120.00,-1100.00$/);
 assert.equal(m.update({x:-100,z:-900,yaw:0},{x:5,z:0}),true);assert.equal(m.mapMode,'local');
 assert.equal(m.svg.dataset.mapScale,'local');assert.equal(m.svg.querySelector('[data-regional-local]').getAttribute('display'),'inline');
 const transform=m.svg.querySelector('[data-local-world]').getAttribute('transform');assert.match(transform,/translate\(100 900\)/);
 assert.match(m.svg.querySelector('[data-regional-player]').getAttribute('transform'),/translate\(100.00 100.00\)/);
 assert.equal(m.svg.querySelector('[data-regional-destination]').getAttribute('display'),'none');
 m.update({x:-100,z:-910,yaw:0},{x:-100,z:-930});assert.notEqual(m.svg.querySelector('[data-local-world]').getAttribute('transform'),transform);
 assert.equal(m.svg.querySelector('[data-regional-destination]').getAttribute('display'),null);
 m.update({x:-100,z:-910,yaw:0},{x:5,z:0},true);assert.equal(m.mapMode,'continent');assert.equal(m.svg.querySelector('[data-continent-overview]').getAttribute('display'),'inline');
 m.update({x:90000,z:-90000,yaw:0});assert.equal(m.mapMode,'continent');
 m.update({x:0,z:0,yaw:0});assert.equal(m.mapMode,'city');assert.equal(city.style.display,'');m.dispose();
});

test('physical long-distance corridor keeps local road navigation outside city range and appears on overview',()=>{const {d,plot,city,marker,m:old}=fixture();old.dispose();const route=[{x:910,z:-1160},{x:10000,z:9000},{x:20000,z:19975}],m=createContinentMap({plot,cityMap:city,marker,bounds,cityBounds,localRoads:[route],countryRoads:[route],localCorridorNear:p=>Math.abs(p.x-10000)<30&&Math.abs(p.z-9000)<30});m.update({x:10000,z:9000,yaw:1});assert.equal(m.mapMode,'local');assert.equal(m.svg.querySelector('[data-local-physical-roads]').children.length,2);m.update({x:10000,z:9000,yaw:1},null,true);assert.equal(m.mapMode,'continent');assert(m.svg.querySelector('[data-overview-physical-road]'));m.update({x:12000,z:9100,yaw:0});assert.equal(m.mapMode,'continent');m.dispose();});

test('local river cartography uses actual indexed and unindexed clipped water triangles; roads remain above water',async()=>{
 const THREE=await import('three'),{physicalWaterPath}=await import('../assets/drone/continent-map.js');
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute([550,0,-537,553,0,-540,557,5.3,-545,562,5.3,-548],3));geometry.setIndex([0,1,2,1,3,2]);const mesh=new THREE.Mesh(geometry);mesh.name='actual water';
 const path=physicalWaterPath(mesh);assert.equal(path,'M550.00,-537.00L553.00,-540.00L557.00,-545.00ZM553.00,-540.00L562.00,-548.00L557.00,-545.00Z');
 const {d,plot,city,marker,m:old}=fixture();old.dispose();
 const n=createContinentMap({plot,cityMap:city,marker,bounds,cityBounds,localWaterMeshes:[mesh],localRoads:[[{x:550,z:-537},{x:562,z:-548}]]});
 n.update({x:557,z:-545,yaw:0});assert.equal(n.mapMode,'local');const layer=n.svg.querySelector('[data-local-physical-water]');assert.equal(layer.children[0].getAttribute('d'),path);assert.equal(layer.nextElementSibling.getAttribute('data-local-physical-roads'),'');n.dispose();geometry.dispose();mesh.material.dispose();
});

test('explicit nearby, fitted real rail and whole country views share one physical coordinate space even in capital',()=>{
 const {d,plot,city,marker,pad,m:old}=fixture();old.dispose();
 const rail=d.createElementNS('http://www.w3.org/2000/svg','polyline');rail.setAttribute('data-map-city-rail','');rail.setAttribute('points','0,0 30,50 0,0');city.append(rail);
 const station=d.createElementNS('http://www.w3.org/2000/svg','circle');station.setAttribute('data-map-city-station','metro-one');station.setAttribute('cx','30');station.setAttribute('cy','50');city.append(station);
 const paths=[[{x:4000,z:5000},{x:20000,z:5000},null,{x:31000,z:7000},{x:40000,z:10000}],[{x:31000,z:7000},{x:31000,z:18000}]];
 const stations=[{id:'real-a',x:4000,z:5000,name:'A'},{id:'real-b',x:40000,z:10000,name:'B'}];
 const m=createContinentMap({plot,cityMap:city,marker,bounds,cityBounds,localRails:paths,localRailStations:stations});
 for(const selector of ['[data-local-physical-rails]','[data-overview-physical-rails]','[data-network-physical-rails]']){
  const layer=m.svg.querySelector(selector);assert.equal(layer.querySelectorAll('[data-physical-rail-run]').length,4);assert.equal(layer.querySelectorAll('[data-map-rail-station]').length,3);
 }
 m.update({x:30,z:50,yaw:0},null,'continent');assert.equal(m.mapMode,'continent');assert.equal(pad.style.display,'none');
 const p=continentMapProjection(bounds).project({x:30,z:50}),dot=m.svg.querySelector('[data-overview-physical-rails] [data-map-rail-station="metro-one"]');
 assert.equal(Number(dot.getAttribute('cx')),p.x);assert.equal(Number(dot.getAttribute('cy')),p.y);
 assert.match(m.svg.querySelector('[data-regional-player]').getAttribute('transform'),new RegExp('translate\\('+p.x.toFixed(2)+' '+p.y.toFixed(2)+'\\)'));
 m.update({x:30,z:50,yaw:0},null,'rail');assert.equal(m.mapMode,'rail');const nd=m.svg.querySelector('[data-network-physical-rails] [data-map-rail-station="metro-one"]');assert.equal(m.playerOutsideRailNetwork,false);
 assert.match(m.svg.querySelector('[data-regional-player]').getAttribute('transform'),new RegExp('translate\\('+Number(nd.getAttribute('cx')).toFixed(2)+' '+Number(nd.getAttribute('cy')).toFixed(2)+'\\)'));
 m.update({x:12000,z:5000,yaw:0},null,'auto');assert.equal(m.mapMode,'local','near line between stations in absence of road');
 m.update({x:25000,z:6000,yaw:0},null,'auto');assert.equal(m.mapMode,'continent','invalid path gap must not fabricate route');
 m.update({x:80000,z:90000,yaw:0},null,'rail');assert.equal(m.playerOutsideRailNetwork,true);
 assert.equal(m.svg.querySelector('[data-regional-player]').getAttribute('display'),'none');
 m.update({x:30,z:50,yaw:0},null,'auto');assert.equal(m.mapMode,'city');assert.equal(pad.style.display,'grid');assert.equal(city.querySelectorAll('[data-map-city-rail]').length,1);
 m.dispose();
});
