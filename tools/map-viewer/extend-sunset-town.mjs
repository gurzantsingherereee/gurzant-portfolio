// Preserve the exact accepted same-origin national atlas and add ONLY
// physical town paths/sites from the actual combined public game registry.
// Existing port/Astra geography, controls and place coordinates are retained.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {Window} from 'happy-dom';
const [base,svgFile,registryFile,out]=process.argv.slice(2);
if(!base||!svgFile||!registryFile||!out)throw Error('Usage: node tools/map-viewer/extend-sunset-town.mjs <accepted-atlas-dir> <actual-country.svg> <actual-town-registry.json> <offline.html>');
const sha=b=>createHash('sha256').update(b).digest('hex'),read=n=>fs.readFileSync(path.join(base,n)),manifest=JSON.parse(read('manifest.json'));
const zipped=Buffer.concat(manifest.chunks.map(c=>{const b=read(c.name);assert.equal(b.length,c.bytes);return b;}));assert.equal(sha(zipped),manifest.compressedSha256);const oldBody=gunzipSync(zipped).toString();assert.equal(sha(oldBody),manifest.bodySha256);const oldJS=read(manifest.viewerFile).toString();assert.equal(sha(oldJS),manifest.viewerSha256);const head=read('index.html').toString().match(/<head>([\s\S]*?)<\/head>/)?.[1];assert(head);
const dataLine=oldJS.match(/const DATA=(.*);/);assert(dataLine);const data=JSON.parse(dataLine[1]);assert.equal(data.places.length,118);assert.equal(data.counts.roads,201);assert(data.places.some(p=>p.id==='astra-snow-peak'&&p.height===1450));assert(data.places.some(p=>p.id==='sunset-cargo-harbour'&&p.majorBuiltSite));
const registry=JSON.parse(fs.readFileSync(registryFile,'utf8'));assert.equal(registry.nationalTransport,false);assert.equal(registry.localPassengerService,false);assert.equal(registry.locations.length,5);assert.equal(registry.roads.length,13);assert.equal(registry.walks.length,70);
const w=new Window(),doc=w.document;doc.body.innerHTML=oldBody;const actual=new w.DOMParser().parseFromString(fs.readFileSync(svgFile,'utf8'),'image/svg+xml'),nodes=(d,s)=>[...d.querySelectorAll(s)],points=(d,s)=>nodes(d,s).map(n=>n.getAttribute('points')),multiset=a=>{const m=new Map();for(const q of a)m.set(q,(m.get(q)||0)+1);return m;};
function added(before,after){const m=multiset(before),result=[];for(const n of after){const key=n.getAttribute('points'),count=m.get(key)||0;if(count)m.set(key,count-1);else result.push(n);}assert([...m.values()].every(n=>n===0),'existing physical geometry changed/missing');return result;}
for(const s of['[data-map-physical-highway]','[data-physical-rail-run]','[data-map-physical-runway]','[data-map-facility-deck]','[data-map-shoreline]','[data-map-island-shoreline]','[data-map-contour-metres]']){const a=points(doc,s),b=points(actual,s);assert.deepEqual(multiset(a),multiset(b),s);}
assert.equal(nodes(actual,'[data-map-rail-station]').length,29);assert.equal(nodes(actual,'[data-map-planned-route]').length,41);assert.equal(nodes(actual,'[data-map-physical-highway]').length,22);
const oldRoads=points(doc,'[data-map-physical-road]'),actualRoads=nodes(actual,'[data-map-physical-road]'),moreRoads=added(oldRoads,actualRoads),oldWalks=points(doc,'[data-physical-walks] polyline'),actualWalks=nodes(actual,'[data-physical-walks] polyline'),moreWalks=added(oldWalks,actualWalks);
assert.equal(actualRoads.length,214);assert.equal(moreRoads.length,13);assert.equal(moreWalks.length,70);assert(moreRoads.every(n=>!n.hasAttribute('data-map-physical-highway')));
const fmt=p=>p.x.toFixed(2)+','+p.z.toFixed(2),endpointKey=p=>fmt(p[0])+'|'+fmt(p.at(-1)),nodeEnds=n=>{const p=n.getAttribute('points').split(' ');return p[0]+'|'+p.at(-1);};assert.deepEqual(multiset(registry.roads.map(endpointKey)),multiset(moreRoads.map(nodeEnds)));assert.deepEqual(multiset(registry.walks.map(endpointKey)),multiset(moreWalks.map(nodeEnds)));
for(const p of registry.locations){assert(Number.isFinite(p.x)&&Number.isFinite(p.z));assert(actual.querySelector('[data-map-site="'+p.id+'"][data-planned="false"]'));assert(!data.places.some(q=>q.id===p.id));}
const main=registry.locations.find(p=>p.id==='sunset-logistics-city');assert(main?.majorBuiltSite);assert(actual.querySelector('[data-map-site="'+main.id+'"][data-map-major-built-site]'));
function normalized(node){const n=node.cloneNode(true);if(n.hasAttribute('data-map-stroke')){n.setAttribute('vector-effect','non-scaling-stroke');n.setAttribute('stroke-width',String(Number(n.getAttribute('data-map-stroke'))*1.65));}return n;}
let extraRoads='';for(const [i,n]of moreRoads.entries()){const shadow=n.previousElementSibling;assert(shadow?.getAttribute('points')===n.getAttribute('points'));const mark=normalized(n);mark.setAttribute('data-map-physical-road',String(201+i));extraRoads+=normalized(shadow).outerHTML+mark.outerHTML;}
const addGroup=(body,key,html)=>{const begin=body.indexOf('<g '+key+'=""');assert(begin>=0);const end=body.indexOf('</g>',begin);assert(end>begin);return body.slice(0,end)+html+body.slice(end);};
let body=addGroup(oldBody,'data-local-physical-roads',extraRoads);body=addGroup(body,'data-physical-walks',moreWalks.map(n=>n.outerHTML).join(''));
const details={
 'sunset-logistics-city':['city','Physically connected harbour town: 46 varied original mixed-use buildings, two freight workshops, eight lorries, passenger-road terminal and canteen, 2.16 km of connected public streets plus local yard access. No scheduled bus, national road or rail service.'],
 'sunset-passenger-terminal':['place','Physical local passenger-road terminal, covered public waiting area and two marked bus bays. No active scheduled bus or railway service.'],
 'sunset-industrial-west':['industry','Physical machine workshop and connected lorry loading yard. No working factory interior claimed.'],
 'sunset-industrial-east':['industry','Physical freight distribution and repair workshop with connected loading yard.'],
 'sunset-harbour-canteen':['place','Physical sheltered public canteen and seating linked to local walkways.']};
for(const p of registry.locations){const d=details[p.id];assert(d);data.places.push({id:p.id,name:p.name,x:p.x,z:p.z,category:d[0],status:'built',detail:d[1],...(p.majorBuiltSite?{majorBuiltSite:true}:{})});}
data.counts.roads=214;assert.equal(data.places.length,123);data.source='Accepted combined physical runtime export, southeast canonical geography, Astra snow peak and connected Sunset Harbour Town';
assert.equal(data.unresolved.length,0);
const js=oldJS.replace(dataLine[0],'const DATA='+JSON.stringify(data).replace(/</g,'\\u003c')+';');
const html='<!doctype html><html lang="en"><head>'+head+'</head><body>'+body+'<script>'+js+'</script></body></html>';
fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,html);
console.log(JSON.stringify({oldRoads:oldRoads.length,newRoads:moreRoads.length,oldWalks:oldWalks.length,newWalks:moreWalks.length,places:data.places.length,counts:data.counts,retainedAstra:true,retainedPort:true,offlineSha:sha(html)}));
w.happyDOM.cancelAsync();
