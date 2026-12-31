import fs from 'node:fs';
import path from 'node:path';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
const [offline,folder]=process.argv.slice(2),sha=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(fs.readFileSync(path.join(folder,'manifest.json'),'utf8')),html=fs.readFileSync(offline,'utf8');
const body=html.match(/<body>([\s\S]*?)<script>/)[1],js=html.match(/<script>([\s\S]*)<\/script>/)[1],head=html.match(/<head>([\s\S]*?)<\/head>/)[1];
const index=fs.readFileSync(path.join(folder,'index.html'),'utf8');
assert.equal(sha(html),manifest.offlineSha256);assert.equal(index.match(/<head>([\s\S]*?)<\/head>/)[1],head);
const compressed=Buffer.concat(manifest.chunks.map(c=>{const b=fs.readFileSync(path.join(folder,c.name));assert.equal(b.length,c.bytes);assert(b.length<=320000);return b}));
assert.equal(sha(compressed),manifest.compressedSha256);assert.equal(gunzipSync(compressed).toString('utf8'),body);assert.equal(sha(body),manifest.bodySha256);
assert.equal(fs.readFileSync(path.join(folder,manifest.viewerFile),'utf8'),js);assert.equal(sha(js),manifest.viewerSha256);
assert(!/<script>([\s\S]*?)<\/script>/.test(index),'No inline script under site CSP');assert(index.includes('src="./'+manifest.bootFile+'"'));
assert(!/https?:\/\//.test(fs.readFileSync(path.join(folder,manifest.bootFile),'utf8')),'Bootstrap must request only same-origin static chunks');
// Exercise the actual hosted bootstrap using local same-origin mock fetch.
// No browser network or 3D game load; verify its reconstructed DOM and viewer.
const win=new Window(),doc=win.document;doc.write(index.replace(/<script[^>]*>[\s\S]*?<\/script>/,''));
const queued=[];globalThis.document=doc;globalThis.window=win;globalThis.requestAnimationFrame=fn=>{queued.push(fn);return queued.length};
const requested=[];globalThis.fetch=async u=>{assert.equal(u.protocol,'file:');const resolved=path.resolve(decodeURIComponent(u.pathname));assert(resolved.startsWith(path.resolve(folder)+path.sep));requested.push(path.basename(resolved));return new Response(fs.readFileSync(resolved))};
await import(new URL('file://'+path.resolve(folder,manifest.bootFile)));
for(const f of queued.splice(0))f(16);
assert.equal(win.__atlasTest.DATA.counts.airports,3);assert.equal(win.__atlasTest.DATA.places.length,110);assert.equal(win.__atlasTest.DATA.counts.roads,196);assert(win.__atlasTest.DATA.places.some(p=>p.id==='coral-haven-overlook'&&p.status==='built'&&p.category==='coast'&&p.x===431131.71997708466&&p.z===287960.54317846266));assert(win.__atlasTest.DATA.places.some(p=>p.id==='sylvan-riverbank-town-orchard-lane'&&p.status==='built'&&p.category==='farm'&&p.x===-20800&&p.z===-8084));assert(win.__atlasTest.DATA.places.some(p=>p.id==='ridge-green'&&p.status==='built'&&p.x===-17330&&p.z===-7794));assert(win.__atlasTest.DATA.places.some(p=>p.id==='sandstone-caravan-quarter'&&p.status==='built'&&p.category==='desert'&&p.x===19905&&p.z===19611));assert(win.__atlasTest.DATA.places.some(p=>p.id==='east-reach-workyard'&&p.status==='built'&&p.category==='city'&&p.x===76288&&p.z===-22845));assert.equal(doc.querySelectorAll('[data-map-world]').length,1);assert.equal([...doc.querySelectorAll('[data-physical-walks] polyline')].filter(n=>n.getAttribute('points').split(' ').map(p=>p.split(',').map(Number)).every(([x,z])=>x>431080&&x<431150&&z>287935&&z<287990)).length,5);
const ap=id=>win.__atlasTest.DATA.places.find(p=>p.id===id)?.detail||'';assert(ap('capital-airport').includes('Passenger charter available to West Ridge Airport, East Reach Airport'));assert(ap('west-ridge-airfield').includes('Passenger charter available to Capital Airport'));assert(!ap('west-ridge-airfield').includes('East Reach Airport'));assert(ap('east-reach-airfield').includes('Passenger charter available to Capital Airport'));assert(!ap('east-reach-airfield').includes('West Ridge Airport'));
assert.deepEqual(requested.sort(),manifest.chunks.map(c=>c.name).sort());
doc.querySelector('#zoomIn').click();assert.equal(win.__atlasTest.camera.snapshot().span,win.__atlasTest.camera.maxSpan/2);
console.log(JSON.stringify({identicalOfflineBody:true,identicalViewerCode:true,offlineHash:manifest.offlineSha256,chunks:manifest.chunks,compressedBytes:manifest.compressedBytes,hostedBootstrap:true,places:win.__atlasTest.DATA.places.length,airports:win.__atlasTest.DATA.counts.airports,scope:'same origin only; external scripts compatible with existing CSP'}));
win.happyDOM.cancelAsync();
