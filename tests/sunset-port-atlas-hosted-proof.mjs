// Verify deterministic hosted atlas payload against actual accepted port registry.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {Window} from 'happy-dom';
const argv=process.argv.slice(2);
const [folder='../air-sunset-port-atlas-new',previous='../shared-latest-base/public/atlas',registryFile='../air-sunset-port-map-desktop-final/sunset-port-registry.json',offline='../DRONE_WORLD_SUNSET_Atlas.html']=argv;
const read=(dir,name)=>fs.readFileSync(path.join(dir,name)),hash=b=>createHash('sha256').update(b).digest('hex');
function payload(dir){
 const manifest=JSON.parse(read(dir,'manifest.json'));
 const compressed=Buffer.concat(manifest.chunks.map(c=>{const b=read(dir,c.name);assert.equal(b.length,c.bytes);assert(b.length<=320000);return b;}));
 assert.equal(hash(compressed),manifest.compressedSha256);const body=gunzipSync(compressed);assert.equal(hash(body),manifest.bodySha256);assert.equal(body.length,manifest.bodyBytes);
 const js=read(dir,manifest.viewerFile);assert.equal(hash(js),manifest.viewerSha256);return{manifest,body:body.toString(),js:js.toString()};
}
const next=payload(folder),old=payload(previous),registry=JSON.parse(fs.readFileSync(registryFile));
assert.equal(hash(fs.readFileSync(offline)),next.manifest.offlineSha256);
assert(next.body.includes('data-map-physical-facility-decks'));assert.equal(registry.nationalTransport,false);
const win=new Window({url:'https://air.test/atlas/'}),doc=win.document;
doc.body.innerHTML=next.body;
const oldWin=new Window(),oldDoc=oldWin.document;oldDoc.body.innerHTML=old.body;
const points=(d,selector)=>Array.from(d.querySelectorAll(selector)).map(n=>n.getAttribute('points'));
const roads=points(doc,'[data-map-physical-road]'),oldRoads=points(oldDoc,'[data-map-physical-road]');assert.equal(oldRoads.length,196);assert.equal(roads.length,201);assert.deepEqual(roads.slice(0,196),oldRoads);
assert.deepEqual(points(doc,'[data-physical-rail-run]'),points(oldDoc,'[data-physical-rail-run]'));assert.deepEqual(points(doc,'[data-map-physical-runway]'),points(oldDoc,'[data-map-physical-runway]'));assert.equal(doc.querySelectorAll('[data-map-facility-deck]').length,5);
const oldWalks=points(oldDoc,'[data-physical-walks] polyline'),newWalks=points(doc,'[data-physical-walks] polyline');assert.deepEqual(newWalks.slice(0,-2),oldWalks);
assert.equal(doc.querySelectorAll('[data-map-physical-highway]').length,22);
win.eval(next.js);
const controls=win.__atlasTest;assert.ok(controls);controls.paint();
assert.equal(controls.DATA.places.length,116);assert.equal(controls.DATA.counts.roads,201);
for(const s of registry.locations){const record=controls.DATA.places.find(p=>p.id===s.id);assert.ok(record);assert.equal(record.x,s.x);assert.equal(record.z,s.z);assert.equal(record.status,'built');}
const port=controls.DATA.places.find(p=>p.id==='sunset-cargo-harbour'),planned=controls.DATA.places.find(p=>p.id==='sunset-surf');
assert.equal(planned.status,'planned');assert.equal(port.majorBuiltSite,true);assert.match(port.detail,/National road\/rail connections remain unbuilt/);
const national=doc.querySelector('[data-place-id=sunset-cargo-harbour]');assert.ok(national);assert.equal(national.getAttribute('transform'),'translate(152.482 60.243)');
assert.equal(doc.querySelector('[data-map-physical-facility-decks]').getAttribute('display'),'none');
doc.querySelector('#search').value='Sunset Cargo Harbour';doc.querySelector('#search').dispatchEvent(new win.Event('input'));controls.paint();assert.equal(doc.querySelector('#places').children.length,1);
controls.choose(port,true);controls.paint();assert.equal(doc.querySelector('#placeName').textContent,port.name);assert.equal(doc.querySelector('[data-place-id=sunset-cargo-harbour]').getAttribute('transform'),'translate(100.000 100.000)');assert.equal(doc.querySelector('[data-map-physical-facility-decks]').getAttribute('display'),'inline');
doc.querySelector('#search').value='';doc.querySelector('#fit').click();controls.paint();assert.equal(doc.querySelector('[data-map-physical-facility-decks]').getAttribute('display'),'none');assert.equal(controls.camera.snapshot().span,controls.camera.maxSpan);
console.log(JSON.stringify({locations:controls.DATA.places.length,roads:roads.length,retainedRoads:oldRoads.length,highways:22,physicalDecks:5,portNational:'152.482,60.243',plannedSunsetSurf:true,chunkCount:next.manifest.chunks.length,bodyHash:next.manifest.bodySha256,offlineHash:next.manifest.offlineSha256,search:true,zoom:true,fit:true}));
win.happyDOM.cancelAsync();oldWin.happyDOM.cancelAsync();
