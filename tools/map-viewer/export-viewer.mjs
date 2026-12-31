// Build an offline, zoomable real-country atlas from the public game controller's
// exported SVG geometry. No invented physical routes, tiles, or portal map.
import fs from 'node:fs';
import path from 'node:path';
import {Window} from 'happy-dom';
import {createMapViewport} from '../../assets/drone/continent-map.js';
import {SOUTHEAST_COUNTRY_BOUNDS as bounds,SOUTHEAST_DESTINATIONS as planned,SOUTHEAST_RIVERS as rivers,SOUTHEAST_LAKES as lakes,SOUTHEAST_AIRPORT_SURVEYS as surveys,southeastGeographyCandidate} from '../../assets/drone/southeast-geography-candidate.js';
import {DISTRICTS,CONTACT,LAUNCH} from '../../assets/drone/flight.js';
import {HARVEST_VILLAGE} from '../../assets/drone/harvest-village-site.js';
import {HARVEST_TOWN,HARVEST_RESIDENTIAL} from '../../assets/drone/harvest-town-layout.js';
import {WOODLAND_HAMLET_SITES} from '../../assets/drone/woodland-hamlets-layout.js';
import {DESERT_SITE} from '../../assets/drone/continent-zoning.js';
import {CEDAR_JUNCTION_ZONE} from '../../assets/drone/cedar-junction.js';
import {EAST_REACH_SITE} from '../../assets/drone/east-reach-corridor.js';
import {EAST_REACH_VILLAGE} from '../../assets/drone/east-reach-village-layout.js';
import {EAST_INDUSTRY_SITE} from '../../assets/drone/east-reach-industry.js';
import {SYLVAN_WESTBANK} from '../../assets/drone/sylvan-westbank-road.js';
import {HARVEST_TRUNK_GATE} from '../../assets/drone/harvest-trunk-road.js';
import {CORAL_HOTEL} from '../../assets/drone/regional-hotel.js';
import {DAM_APPROACH} from '../../assets/drone/planning/mountain-dam-geography.js';
import {CAPITAL_NORTH_RIVER_BANK,CAPITAL_UPPER_POOL_BANK,CAPITAL_TRIBUTARY_POOL_BANK} from '../../assets/drone/capital-river-swim.js';
import {AIRFIELD_SPECS} from '../../assets/drone/country-airfields.js';
import {CHARTER_VERIFIED_ROUTES} from '../../assets/drone/civil-charter.js';
// Read only primitive coordinates from these authored modules; importing the
// complete render modules would load GLB assets and 3D code unnecessarily.
function primitiveSite(file,name){const raw=fs.readFileSync(new URL('../../assets/drone/'+file+'.js',import.meta.url),'utf8'),pattern=new RegExp('const '+name+"=Object\\.freeze\\(\\{id:'([^']+)',name:'([^']+)',x:([-0-9.]+),z:([-0-9.]+)"),m=raw.match(pattern);if(!m)throw Error('Missing exact authored site '+name);return{id:m[1],name:m[2],x:Number(m[3]),z:Number(m[4])}}
const WEST_MARKET_CENTRE=primitiveSite('west-ridge-market','WEST_MARKET_CENTRE'),SYLVAN_RIVERSIDE=primitiveSite('sylvan-riverbank-town','SITE'),ORCHARD_RIDGE_VILLAGE=primitiveSite('orchard-ridge-village','ORCHARD_RIDGE_VILLAGE');
const RIDGE_GREEN=primitiveSite('ridge-green-village','RIDGE_GREEN'),CARAVAN_QUARTER=primitiveSite('sandstone-caravan-layout','CARAVAN_QUARTER'),EAST_WORKYARD=primitiveSite('east-reach-workyard-layout','EAST_WORKYARD');
const ORCHARD_LANE=primitiveSite('orchard-lane','ORCHARD_LANE'),CORAL_OVERLOOK=primitiveSite('coral-coastal-access','CORAL_OVERLOOK');
const dir=process.argv[2],out=process.argv[3],requireAirports=process.argv.includes('--require-airports');
if(!dir||!out)throw Error('Usage: node tools/map-viewer/export-viewer.mjs <runtime-svg-dir> <viewer.html> [--require-airports]');
const window=new Window(),read=name=>new window.DOMParser().parseFromString(fs.readFileSync(path.join(dir,name),'utf8'),'image/svg+xml').documentElement;
const root=read('country.svg'),world=root.querySelector('[data-map-world]'),defs=root.querySelector('defs');
if(!world||!defs||world.querySelectorAll('[data-map-island-shoreline]').length!==3)throw Error('Expected approved canonical southeast runtime map');
const keyOf=n=>n.getAttribute('data-map-site')||n.getAttribute('data-map-rail-station');
const coordsFrom=(svg,n)=>{
 const m=svg.querySelector('[data-map-world]').getAttribute('transform').match(/translate\(100 100\) scale\(([^)]+)\) translate\(([^ ]+) ([^)]+)\)/);
 const cx=Number(n.getAttribute('cx')),cy=Number(n.getAttribute('cy'));if(!m||!n.hasAttribute('cx')||!n.hasAttribute('cy')||!Number.isFinite(cx+cy))return null;
 return{x:(cx-100)/+m[1]-Number(m[2]),z:(cy-100)/+m[1]-Number(m[3])};
};
const stationIds=new Map(),physicalIds=new Map(),captured=new Map();
for(const n of root.querySelectorAll('[data-map-site]'))if(n.dataset.planned==='false')physicalIds.set(keyOf(n),n.querySelector('title')?.textContent.replace(/ · surveyed site$/,'')||keyOf(n));
for(const n of root.querySelectorAll('[data-map-rail-station]')){const p=coordsFrom(root,n);if(!p)throw Error('Station coordinates missing '+keyOf(n));stationIds.set(keyOf(n),{id:keyOf(n),name:n.querySelector('title')?.textContent||keyOf(n),...p,category:'station',status:'built',detail:'Physical station on the runtime train or metro network.'});}
for(const file of fs.readdirSync(dir).filter(n=>n.endsWith('.svg'))){const doc=read(file);for(const n of doc.querySelectorAll('[data-map-site]')){if(n.getAttribute('display')==='none'||n.dataset.planned==='true')continue;const p=coordsFrom(doc,n);if(p)captured.set(keyOf(n),{id:keyOf(n),name:physicalIds.get(keyOf(n))||keyOf(n),...p});}}
const roads=[...world.querySelectorAll('[data-map-physical-road]')],rails=[...world.querySelectorAll('[data-physical-rail-run]')],runways=[...world.querySelectorAll('[data-map-physical-runway]')];
const counts={roads:roads.length,highways:roads.filter(n=>n.hasAttribute('data-map-physical-highway')).length,rails:rails.filter(n=>n.dataset.metroDash!=='true').length,metro:rails.filter(n=>n.dataset.metroDash==='true').length,stations:stationIds.size,airports:runways.length,plannedCorridors:world.querySelectorAll('[data-map-planned-route]').length};
if(requireAirports&&(runways.length!==3||AIRFIELD_SPECS.some(s=>!physicalIds.has(s.id))))throw Error('Merged proof missing all 3 physical airports');
const pList=[],put=(s,category,status,detail='')=>{if(Number.isFinite(s.x)&&Number.isFinite(s.z))pList.push({id:String(s.id),name:String(s.name),x:s.x,z:s.z,category,status,detail:detail||s.description||s.role||''});};
const category=s=>({urban:'city',coast:'coast',forest:'forest',farmland:'farm',desert:'desert'}[s.regionType]||'place');
for(const s of planned){const actual=s.id==='capital'||physicalIds.has(s.id);put(s,category(s),actual?'built':'planned',actual?'Existing geographic destination; surrounding development varies.':'Authored geographic destination. Full buildings and services are not claimed built.');}
const originalSites=[HARVEST_VILLAGE,HARVEST_TOWN,HARVEST_RESIDENTIAL,...WOODLAND_HAMLET_SITES,DESERT_SITE,CEDAR_JUNCTION_ZONE,EAST_REACH_SITE,EAST_REACH_VILLAGE,WEST_MARKET_CENTRE,SYLVAN_WESTBANK,SYLVAN_RIVERSIDE,ORCHARD_RIDGE_VILLAGE,HARVEST_TRUNK_GATE,CORAL_HOTEL,DAM_APPROACH,CAPITAL_NORTH_RIVER_BANK,CAPITAL_UPPER_POOL_BANK,CAPITAL_TRIBUTARY_POOL_BANK];
for(const s of originalSites)if(physicalIds.has(s.id))put(s,s.id==='sandstone-hamlet'?'desert':s.id.includes('woodland')?'forest':s.id.includes('harvest')||s.id==='central-basin'||s.id.includes('orchard')?'farm':s.id.includes('river')||s.id.includes('pool')||s.id.includes('dam')?'water':'place','built','Physical location from the actual game map registry.');
if(physicalIds.has(RIDGE_GREEN.id))put(RIDGE_GREEN,'city','built','Connected West Ridge neighbourhood: 30 homes and shops, two highway junctions, a local street loop and planted market square.');
if(physicalIds.has(CARAVAN_QUARTER.id))put(CARAVAN_QUARTER,'desert','built','Connected desert quarter: 26 carved stone frontages, shaded caravan market, two actual highway junctions and a physical walking route to Sandstone South station.');
if(physicalIds.has(EAST_WORKYARD.id))put(EAST_WORKYARD,'city','built','Inland works neighbourhood: 16 home/shop exteriors, two original workshops with loading courtyards, two existing village road junctions and a pedestrian canteen square. No port or working factory interior is claimed.');
if(physicalIds.has(ORCHARD_LANE.id))put(ORCHARD_LANE,'farm','built','Connected grassland orchard cooperative: 14 homes and shops, four covered produce stalls, two actual highway links, pedestrian paths and modest kitchen gardens. Existing Orchard Ridge and rail services are unchanged; no new station.');
if(physicalIds.has(CORAL_OVERLOOK.id))put(CORAL_OVERLOOK,'coast','built','Physical pedestrian-only hotel promenade and supported timber scenic overlook. Natural swim-bank access retained. No road, ferry or boat berth.');
// Current accepted runways serve as the authoritative airport point, not survey pins.
for(let i=0;i<runways.length;i++){const n=runways[i],s=AIRFIELD_SPECS[i];if(!s||!physicalIds.has(s.id))throw Error('Unverified runway/site association');const q=n.getAttribute('points').split(/\s+/).map(v=>v.split(',').map(Number)),a=q[0],b=q.at(-1);put({id:s.id,name:s.name,x:(a[0]+b[0])/2,z:(a[1]+b[1])/2},'airport','built',`Physical ${s.runway.toLocaleString('en-US')} m runway and road-connected airfield. Marker is actual runway centre; ${CHARTER_VERIFIED_ROUTES.some(r=>r.from===s.id&&physicalIds.has(r.to))?'Passenger charter available to '+CHARTER_VERIFIED_ROUTES.filter(r=>r.from===s.id&&physicalIds.has(r.to)).map(r=>AIRFIELD_SPECS.find(a=>a.id===r.to)?.name).join(', ')+'. Board on foot at the actual apron.':'No verified passenger charter service yet.'}`);}
for(const s of surveys)if(!runways.length)put(s,'airport','planned','Survey only; not a built airfield in this extraction.');
for(const s of stationIds.values())put(s,'station','built',s.detail);
for(const s of captured.values())if(!pList.some(p=>p.id===s.id))put(s,'place','built','Actual game map marker, projected back into original world metres.');
// Original city project districts stay visible/searchable at neighbourhood zoom.
for(const s of [...DISTRICTS,CONTACT,LAUNCH])put(s,'district','built',s.description);
// Built local field/industry labels are anchored only if exact merged public
// road paths reach the surveyed source footprint.
const roadCoords=roads.flatMap(n=>n.getAttribute('points').split(/\s+/).map(p=>p.split(',').map(Number)));
const nearRoad=(x,z,r)=>roadCoords.some(p=>Math.hypot(p[0]-x,p[1]-z)<r);
if(nearRoad(76595,-23000,300))put({id:'east-reach-farm-fields',name:'East Reach agricultural fields',x:76595,z:-23000},'farm','built','Existing field-lane network and crop plots in the actual surveyed agricultural extension.');
if(nearRoad(EAST_INDUSTRY_SITE.x,EAST_INDUSTRY_SITE.z,100))put(EAST_INDUSTRY_SITE,'industry','built','Surveyed logistics and industrial district adjacent to East Reach.');
for(const [id,name,dx,dz]of [['artisan-lanes','Sandstone Artisan Lanes',-82,4],['sunset-homes','Sandstone Sunset Homes',82,4],['southern-market','Sandstone South Market',0,67]])if(nearRoad(DESERT_SITE.x+dx,DESERT_SITE.z+dz,60))put({id,name,x:DESERT_SITE.x+dx,z:DESERT_SITE.z+dz},'desert','built','Named physical neighbourhood from sandstone-districts.js.');
put({id:'sandstone-desert',name:'Sandstone Desert',x:DESERT_SITE.x,z:DESERT_SITE.z},'desert','terrain','The actual authored desert biome, with local sandstone districts.');
for(const l of lakes)put(l,'water','terrain','Named water body from the same physical geography.');
for(const r of rivers){const p=r.points[Math.floor(r.points.length/2)];if(p)put({id:r.id,name:r.name,x:p[0],z:p[1]},'water','terrain','Authored river course; visible surface detail is streamed by the game.');}
const biomePoints=[['northern-mountains','Northern mountain terrain','mountain',-1450000,-1870000],['western-woodlands','Western woodland terrain','forest',-1420000,-1050000],['west-farmland','West agricultural land','farmland',-1600000,-500000]];
for(const [id,name,biome,x,z]of biomePoints){let best=null;for(let dx=-100000;dx<=100000;dx+=20000)for(let dz=-100000;dz<=100000;dz+=20000){let p={x:x+dx,z:z+dz};if(southeastGeographyCandidate(p.x,p.z).biome===biome&&(!best||Math.hypot(dx,dz)<best.d))best={...p,d:Math.hypot(dx,dz)};}if(best)put({id,name,...best},biome==='farmland'?'farm':biome,'terrain','Geographically sampled authored biome, not a claim of urban development.');}
const places=[...new Map(pList.map(s=>[s.id,s])).values()];
const unresolved=[...physicalIds.keys()].filter(id=>!places.some(s=>s.id===id));if(unresolved.length)console.log('Runtime markers not exported at any known zoom; omitted rather than inventing positions:',unresolved);
for(const n of world.querySelectorAll('[data-atlas-relief-image],[data-atlas-regional-relief]')){
 const fname=n.hasAttribute('data-atlas-relief-image')?'atlas-relief.webp':'atlas-capital-region.webp';n.setAttribute('href','data:image/webp;base64,'+fs.readFileSync(new URL('../../assets/drone/'+fname,import.meta.url)).toString('base64'));
}
world.removeAttribute('transform');
for(const n of world.querySelectorAll('[data-map-stroke]')){n.setAttribute('vector-effect','non-scaling-stroke');const s=Number(n.dataset.mapStroke)||1;n.setAttribute('stroke-width',String(s*1.65));}
for(const n of world.querySelectorAll('[data-metro-dash="true"]'))n.setAttribute('stroke-dasharray','4 3');
for(const n of world.querySelectorAll('[data-map-planned-dash]'))n.setAttribute('stroke-dasharray',n.dataset.mapPlannedDash.split(' ').map(v=>Number(v)*1.6).join(' '));
for(const n of world.querySelectorAll('[data-map-river-width]')){n.setAttribute('vector-effect','non-scaling-stroke');n.setAttribute('stroke-width','1.1');}
const src=fs.readFileSync(new URL('./viewer-template.html',import.meta.url),'utf8');
const config={bounds,places,counts,source:requireAirports?'Merged physical runtime export, southeast canonical geography':'Pre-merge southeast map export; final physical airport proof pending',unresolved};
const html=src.replace('<!--MAP_DEFS-->',defs.outerHTML).replace('<!--MAP_WORLD-->',world.outerHTML).replace('/*MAP_CONFIGURATION*/',JSON.stringify(config).replace(/</g,'\\u003c')).replace('/*SHARED_CAMERA*/',createMapViewport.toString().replace(/^function /,'function '));
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);
console.log(JSON.stringify({out,bytes:Buffer.byteLength(html),counts,places:places.length,unresolved}));
