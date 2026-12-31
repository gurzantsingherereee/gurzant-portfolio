import fs from 'node:fs';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
const [file,svgFile]=process.argv.slice(2);
const win=new Window({settings:{disableJavaScriptEvaluation:false}}),doc=win.document;
const html=fs.readFileSync(file,'utf8'),source=fs.readFileSync(svgFile,'utf8');
// Parse offline document, run just its own inline script. No network or 3D.
const script=html.match(/<script>([\s\S]*)<\/script>/)[1];let queued=[];win.requestAnimationFrame=fn=>{queued.push(fn);return queued.length};
doc.write(html.replace(/<script>[\s\S]*<\/script>/,''));win.eval(script);
const flush=()=>{for(let i=0;i<5&&queued.length;i++){const a=queued.splice(0);a.forEach(fn=>fn(16));}};
flush();
const app=win.__atlasTest,svg=doc.querySelector('#atlas'),q=id=>doc.getElementById(id);
assert(app&&svg);const old=new win.DOMParser().parseFromString(source,'image/svg+xml');
for(const attr of ['data-map-physical-road','data-physical-rail-run','data-map-physical-runway']){
 const vals=r=>[...r.querySelectorAll('['+attr+']')].map(n=>n.getAttribute('points'));
 assert.deepEqual(vals(svg),vals(old),attr);
}
assert.equal(svg.querySelectorAll('[data-map-island-shoreline]').length,3);
assert.equal(app.DATA.counts.airports,3);assert.equal(app.DATA.counts.stations,29);assert.equal(app.DATA.counts.roads,196);assert.equal(app.DATA.counts.highways,22);assert.equal(app.DATA.places.length,109);const rg=app.DATA.places.find(p=>p.id==='ridge-green');assert(rg&&rg.status==='built'&&rg.x===-17330&&rg.z===-7794);assert(app.DATA.places.some(p=>p.id==='sandstone-caravan-quarter'&&p.status==='built'&&p.category==='desert'&&p.x===19905&&p.z===19611));assert(app.DATA.places.some(p=>p.id==='east-reach-workyard'&&p.status==='built'&&p.category==='city'&&p.x===76288&&p.z===-22845));assert(app.DATA.places.some(p=>p.id==='sylvan-riverbank-town-orchard-lane'&&p.status==='built'&&p.category==='farm'&&p.x===-20800&&p.z===-8084));assert.equal(app.DATA.unresolved.length,0);
assert.equal(new Set(app.DATA.places.map(p=>p.id)).size,app.DATA.places.length);assert(app.DATA.places.every(p=>Number.isFinite(p.x+p.z)));
assert.equal(app.DATA.places.filter(p=>p.category==='airport'&&p.status==='built').length,3);
assert.equal(app.DATA.places.filter(p=>p.category==='airport'&&p.status==='planned').length,0);
const airportDetail=id=>app.DATA.places.find(p=>p.id===id)?.detail||'';assert(airportDetail('capital-airport').includes('Passenger charter available to West Ridge Airport, East Reach Airport'));assert(airportDetail('west-ridge-airfield').includes('Passenger charter available to Capital Airport'));assert(!airportDetail('west-ridge-airfield').includes('East Reach Airport'));assert(airportDetail('east-reach-airfield').includes('Passenger charter available to Capital Airport'));assert(!airportDetail('east-reach-airfield').includes('West Ridge Airport'));assert(!svg.querySelector('[data-map-air-charter]'),'no unverified flight path');
assert.equal(app.camera.snapshot().span,app.camera.maxSpan);q('zoomIn').click();flush();assert.equal(app.camera.snapshot().span,app.camera.maxSpan/2);
q('capital').click();flush();assert.equal(app.camera.snapshot().span,1300);assert.equal(app.selected.id,'capital');assert.equal(svg.querySelectorAll('[data-map-world]').length,1);
q('search').value='Sandstone';q('search').dispatchEvent(new win.Event('input'));flush();assert(q('placeCount').textContent.startsWith('5')||q('places').children.length>=4);assert([...q('places').children].some(b=>b.textContent.includes('Sandstone Desert')));
[...q('places').children].find(b=>b.textContent.includes('Sandstone Desert')).click();flush();assert.equal(app.selected.id,'sandstone-desert');assert(Math.abs(app.camera.snapshot().x-20000)<1);assert(Math.abs(app.camera.snapshot().z-20000)<1);
q('search').value='';q('search').dispatchEvent(new win.Event('input'));q('category').value='airport';q('category').dispatchEvent(new win.Event('change'));flush();assert.equal(q('places').children.length,3);q('places').children[1].click();flush();assert.equal(app.selected.category,'airport');assert.equal(app.camera.snapshot().span,7000);
q('category').value='all';q('category').dispatchEvent(new win.Event('change'));q('fit').click();flush();const before=app.camera.snapshot();
const planned=svg.querySelector('[data-map-planned-corridors]');assert.equal(planned.getAttribute('display'),'none');const future=doc.querySelector('[data-layer=future]');future.checked=true;future.dispatchEvent(new win.Event('change'));flush();assert.equal(planned.getAttribute('display'),'inline');
assert([...planned.children].some(n=>n.getAttribute('display')==='inline'));
svg.getBoundingClientRect=()=>({left:0,top:0,width:200,height:200});svg.setPointerCapture=()=>{};
const wheel=new win.WheelEvent('wheel',{deltaY:-100,clientX:100,clientY:100,cancelable:true});svg.dispatchEvent(wheel);flush();assert(app.camera.snapshot().span<before.span);
svg.dispatchEvent(new win.KeyboardEvent('keydown',{key:'End',bubbles:true,cancelable:true}));flush();assert.equal(app.camera.snapshot().span,1300);
const pointer=(type,pointerId,x,y)=>{const e=new win.PointerEvent(type,{pointerId,clientX:x,clientY:y,button:0,bubbles:true,cancelable:true});for(const[k,v]of Object.entries({pointerId,clientX:x,clientY:y,button:0}))if(e[k]===undefined)Object.defineProperty(e,k,{value:v});return svg.dispatchEvent(e)};
pointer('pointerdown',1,70,100);pointer('pointerdown',2,130,100);const pinch=app.camera.snapshot().span;pointer('pointermove',2,164,100);flush();assert(app.camera.snapshot().span<pinch);pointer('pointerup',1,70,100);pointer('pointerup',2,164,100);const x=app.camera.snapshot().x;pointer('pointerdown',3,100,100);pointer('pointermove',3,125,100);pointer('pointerup',3,125,100);flush();assert(app.camera.snapshot().x<x);
q('full').click();flush();assert.equal(app.camera.snapshot().span,app.camera.maxSpan);
console.log(JSON.stringify({places:app.DATA.places.length,counts:app.DATA.counts,search:true,filters:true,click:true,zoom:true,wheel:true,pinch:true,pan:true,oneMap:true,exactPaths:true}));
win.happyDOM.cancelAsync();
