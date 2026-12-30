import test from 'node:test';
import assert from 'node:assert/strict';
import {SAVE_KEY,SAVE_SCHEMA_VERSION,SAVE_LEGACY_KEY,SAVE_BACKUP_KEY,SAVE_REPAIR_KEY,SAVE_RESET_KEY,SAVE_PRE_RESET_KEY,SAVE_LIMITS,createSaveManager,normalizeProgress} from '../assets/drone/save-manager.js';
import {readProgress,saveProgress} from '../assets/drone/games.js';
const store=(raw)=>{const m=new Map();if(raw!==undefined)m.set(SAVE_KEY,raw);return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))}};
const catalog={projects:['haldirams','bestor'],posters:['haldirams'],stamps:['food','beauty'],npcs:['chai'],missions:['haldirams']};
const options={catalog};
const jpg='data:image/jpeg;base64,/9j/2Q==',png='data:image/png;base64,iVBORw0KGgo=';
test('legacy flat saves migrate without writing on read and preserve each existing field and exact raw backup',()=>{
 const old={stamps:['food','beauty'],bestRace:6.25,deliveries:3,posters:['haldirams'],photos:9,bestDance:900,observations:{haldirams:'Pack first'},colour:'mint',trail:true,secrets:['airport'],reviewed:['bestor'],gallery:[jpg,png],mission:'haldirams',radio:'desi',career:{active:true,completed:['home','bestor']},venues:{seen:['studio-screening-demo'],saved:['studio-screening-demo'],last:'studio-screening-demo'},wardrobe:{outfit:'red',paggColor:'cream'},npcVisits:{chai:7},goldieVisits:12,audioMix:{master:.2,music:.5,effects:.8,ambience:1},removedLegacy:'preserve me'};
 const raw=JSON.stringify(old),s=store(raw),m=createSaveManager(s,options);assert.equal(m.status.kind,'legacy');assert.equal(s.getItem(SAVE_LEGACY_KEY),null);assert.equal(s.getItem(SAVE_KEY),raw);
 const {removedLegacy,...expected}=old;assert.deepEqual(m.progress,{schemaVersion:SAVE_SCHEMA_VERSION,...expected,bestFolkDance:0,bestHarvestDance:0});m.progress.deliveries++;
 assert(m.save());assert.equal(s.getItem(SAVE_LEGACY_KEY),raw);assert.equal(m.status.persisted,true);const updated=s.getItem(SAVE_KEY);assert.equal(JSON.parse(updated).deliveries,4);
 m.progress.photos++;assert(m.save());assert.equal(s.getItem(SAVE_BACKUP_KEY),updated);assert.equal(s.getItem(SAVE_LEGACY_KEY),raw);assert.deepEqual(createSaveManager(s,options).progress,m.progress);
});
test('sanitize malicious/invalid fields, bound typed collections and respect actual catalogs',()=>{
 const raw=JSON.parse('{"schemaVersion":0,"stamps":["food","food","unknown"],"reviewed":["bestor","__proto__","unprovided"],"posters":["haldirams","fake"],"deliveries":"-2","bestRace":"Infinity","photos":1e20,"bestDance":99999,"goldieVisits":"9","observations":{"haldirams":"hello","constructor":"bad","unknown":"no"},"npcVisits":{"chai":"8","fake":999},"mission":"bestor","secrets":["airport","bad"],"career":{"active":true,"completed":["home","studio"]},"venues":{"seen":["studio-screening-demo"],"saved":["bestor-hub-demo"],"last":"newatoms-identity"},"wardrobe":{"outfit":"unsupported","paggColor":"cream"},"radio":"__proto__","colour":"wrong","trail":"false"}');
 raw.gallery=[jpg,'https://example.com/private','data:image/svg+xml;base64,abcd','data:image/png;base64,'+'a'.repeat(SAVE_LIMITS.galleryImageChars),...Array(15).fill(png)];
 raw.bestFolkDance=5000;raw.bestHarvestDance=5500;raw.observations.haldirams='a'.repeat(999);
 const p=normalizeProgress(raw,options);assert.deepEqual(p.stamps,['food','beauty'].slice(0,1));assert.deepEqual(p.reviewed,['bestor']);assert.deepEqual(p.posters,['haldirams']);assert.equal(p.deliveries,0);assert.equal(p.bestRace,null);assert.equal(p.photos,0);assert.equal(p.bestDance,3100);assert.equal(p.bestFolkDance,3100);assert.equal(p.bestHarvestDance,3100);assert.equal(p.goldieVisits,9);assert.equal(p.observations.haldirams.length,180);assert.deepEqual(Object.keys(p.observations),['haldirams']);assert.deepEqual(p.npcVisits,{chai:8});assert.equal(p.mission,null);assert.deepEqual(p.secrets,['airport']);assert.deepEqual(p.career,{active:true,completed:['home']});assert.deepEqual(p.venues,{seen:['studio-screening-demo'],saved:[],last:'studio-screening-demo'});assert.deepEqual(p.wardrobe,{outfit:'explorer',paggColor:'cream'});assert.equal(p.radio,'off');assert.equal(p.colour,'original');assert.equal(p.trail,false);assert.deepEqual(p.audioMix,{master:.3,music:1,effects:1,ambience:1});assert.equal(p.gallery.length,10);assert(p.gallery.every(x=>x===jpg||x===png));assert.equal(Object.prototype.bad,undefined);
});
test('corrupt and future records are never overwritten; recover last-good or archived legacy for session-only play',()=>{
 const legacy=JSON.stringify({stamps:['food'],deliveries:7}),s=store('{broken');s.m.set(SAVE_LEGACY_KEY,legacy);
 let m=createSaveManager(s,options);assert.equal(m.status.kind,'recovered');assert.equal(m.progress.deliveries,7);assert.equal(m.status.writable,false);assert(!m.save());assert(!m.reset());assert.equal(s.getItem(SAVE_KEY),'{broken');
 const future=JSON.stringify({schemaVersion:99,deliveries:88,secretNew:'keep'});s.m.set(SAVE_KEY,future);s.m.set(SAVE_BACKUP_KEY,JSON.stringify(normalizeProgress({deliveries:4},options)));
 m=createSaveManager(s,options);assert.equal(m.progress.deliveries,4);assert(!m.save());assert.equal(s.getItem(SAVE_KEY),future);
 const unknown=JSON.stringify({...normalizeProgress({},options),futureField:{v:1}});s.m.set(SAVE_KEY,unknown);m=createSaveManager(s,options);assert(!m.status.writable);assert.equal(s.getItem(SAVE_KEY),unknown);
});
test('versioned repair preserves exact source rather than silently losing unknown removed IDs',()=>{
 const raw=JSON.stringify({...normalizeProgress({},options),posters:['haldirams','old-retired-poster'],deliveries:-3}),s=store(raw);
 const m=createSaveManager(s,options);assert.equal(m.status.kind,'repair');assert.deepEqual(m.progress.posters,['haldirams']);assert.equal(m.progress.deliveries,0);assert(m.save());assert.equal(s.getItem(SAVE_REPAIR_KEY),raw);assert.equal(JSON.parse(s.getItem(SAVE_KEY)).deliveries,0);
});
test('storage unavailable/read-only/no-op/quota and concurrent save all stay honest and non-destructive',()=>{
 const raw=JSON.stringify({deliveries:7}),readonly={getItem:k=>k===SAVE_KEY?raw:null};let m=createSaveManager(readonly,options);assert.equal(m.progress.deliveries,7);assert(!m.save());assert.equal(m.status.kind,'unavailable');
 m=createSaveManager(null,options);assert(!m.save());assert.equal(m.status.persisted,false);
 m=createSaveManager({getItem:()=>null,setItem:()=>{}},options);assert(!m.save());assert.equal(m.status.persisted,false);
 const legacy=store(raw);legacy.setItem=()=>{throw Error('quota')};m=createSaveManager(legacy,options);assert(!m.save());assert.equal(legacy.getItem(SAVE_KEY),raw);
 const s=store(),a=createSaveManager(s,options),b=createSaveManager(s,options);a.progress.deliveries=2;assert(a.save());b.progress.deliveries=3;assert(!b.save());assert.equal(b.status.writable,false);assert.equal(JSON.parse(s.getItem(SAVE_KEY)).deliveries,2);
 const current=store(JSON.stringify(normalizeProgress({deliveries:4},options)));const set=current.setItem;current.setItem=(k,v)=>k===SAVE_KEY?(()=>{throw Error('quota')})():set(k,v);
 m=createSaveManager(current,options);m.progress.deliveries++;assert(!m.save());assert.equal(JSON.parse(current.getItem(SAVE_KEY)).deliveries,4);assert.equal(current.getItem(SAVE_BACKUP_KEY),current.getItem(SAVE_KEY));
});
test('extension fields validated strictly; an older reader cannot erase a newer extension or future nested version',()=>{
 const options2={...options,extensions:{foundation:v=>v===undefined?{version:1,completed:[]}:v?.version===1&&Array.isArray(v.completed)&&v.completed.every(x=>x==='race')?{version:1,completed:[...new Set(v.completed)]}:null}};
 const s=store(),m=createSaveManager(s,options2);assert.deepEqual(m.progress.foundation,{version:1,completed:[]});m.progress.foundation.completed.push('race','race');assert(m.save());
 const loaded=createSaveManager(s,options2);assert.deepEqual(loaded.progress.foundation.completed,['race']);
 const old=createSaveManager(s,options);assert(!old.status.writable);assert(!old.save());
 const raw=JSON.stringify({...loaded.progress,foundation:{version:99,payload:'future'}});s.m.set(SAVE_KEY,raw);assert(!createSaveManager(s,options2).save());assert.equal(s.getItem(SAVE_KEY),raw);
 const fresh=createSaveManager(store(),options2);fresh.progress.foundation={version:99};assert(!fresh.save());
});
test('reset requires explicit confirmation, retains in-memory identity, and legacy API remains readable',()=>{
 const s=store(),m=createSaveManager(s,options);const p=m.progress;p.deliveries=6;assert(m.save());assert(!m.reset());assert.equal(p.deliveries,6);assert(m.reset({confirmed:true}));assert.equal(m.progress,p);assert.equal(p.deliveries,0);assert.equal(readProgress(s,options).deliveries,0);assert.equal(JSON.parse(s.getItem(SAVE_PRE_RESET_KEY)).deliveries,6);
 const p2=readProgress(s);p2.stamps.push('food');assert(saveProgress(s,p2));assert.deepEqual(readProgress(s).stamps,['food']);
});

test('explicit corrupt reset archives original and keeps recoverable previous progress; no automatic erase',()=>{
 const s=store('{broken-json'),backup=JSON.stringify(normalizeProgress({deliveries:7},options));s.m.set(SAVE_BACKUP_KEY,backup);
 const m=createSaveManager(s,options),p=m.progress;assert.equal(p.deliveries,7);assert.equal(m.status.canReset,true);assert(!m.reset());assert.equal(s.getItem(SAVE_KEY),'{broken-json');assert(m.reset({confirmed:true}));assert.equal(m.progress,p);assert.equal(p.deliveries,0);assert.equal(s.getItem(SAVE_RESET_KEY),'{broken-json');assert.equal(s.getItem(SAVE_BACKUP_KEY),backup);
 const denied=store('{other-corrupt');denied.setItem=()=>{throw Error('quota')};const d=createSaveManager(denied,options);assert(!d.reset({confirmed:true}));assert.equal(denied.getItem(SAVE_KEY),'{other-corrupt');
 const future=store(JSON.stringify({schemaVersion:9,deliveries:3}));const f=createSaveManager(future,options);assert.equal(f.status.canReset,false);assert(!f.reset({confirmed:true}));
});
test('audio mix clamps finite individual levels and persists without mutating legacy defaults',()=>{
 const s=store(),m=createSaveManager(s,options);assert.deepEqual(m.progress.audioMix,{master:.3,music:1,effects:1,ambience:1});m.progress.audioMix={master:.65,music:0,effects:1.5,ambience:NaN};assert(m.save());assert.deepEqual(createSaveManager(s,options).progress.audioMix,{master:.65,music:0,effects:1,ambience:1});
});

test('new optional extension defaults are additive even after an earlier repair archive',()=>{
 const current=JSON.stringify(normalizeProgress({deliveries:3},options)),s=store(current);s.m.set(SAVE_REPAIR_KEY,'older preserved damaged source');
 const added={...options,extensions:{foundation:v=>v===undefined?{version:1}:v?.version===1?v:null}};
 const m=createSaveManager(s,added);assert.equal(m.status.kind,'current');assert.deepEqual(m.progress.foundation,{version:1});assert(m.save());assert.equal(s.getItem(SAVE_REPAIR_KEY),'older preserved damaged source');assert.equal(s.getItem(SAVE_BACKUP_KEY),current);assert.equal(JSON.parse(s.getItem(SAVE_KEY)).deliveries,3);
});

test('confirmed reset retains exact pre-reset progress separately and applies monotonic extension override in a single write',()=>{
 const opts={...options,extensions:{foundation:v=>v===undefined?{version:1,nextRun:1}:v?.version===1&&Number.isSafeInteger(v.nextRun)&&v.nextRun>0?{version:1,nextRun:v.nextRun}:null}};
 const s=store(),m=createSaveManager(s,opts),p=m.progress;p.deliveries=5;p.foundation.nextRun=19;assert(m.save());const earlier=s.getItem(SAVE_KEY);p.deliveries=7;assert(m.save());const original=s.getItem(SAVE_KEY);
 assert(!m.reset({confirmed:true,extensions:{deliveries:99}}));assert.equal(p.deliveries,7);assert(m.reset({confirmed:true,extensions:{foundation:{version:1,nextRun:19}}}));assert.equal(p,m.progress);assert.equal(p.deliveries,0);assert.deepEqual(p.foundation,{version:1,nextRun:19});assert.equal(s.getItem(SAVE_PRE_RESET_KEY),original);assert.equal(s.getItem(SAVE_BACKUP_KEY),earlier);
 const reset=s.getItem(SAVE_KEY);assert(m.save());assert.equal(s.getItem(SAVE_KEY),reset);assert.equal(s.getItem(SAVE_BACKUP_KEY),earlier);p.photos++;assert(m.save());assert.equal(s.getItem(SAVE_PRE_RESET_KEY),original);
});
test('recheck after archive write rejects a tab change interleaved before save/reset primary commit',()=>{
 const old=JSON.stringify(normalizeProgress({deliveries:4},options)),external=JSON.stringify(normalizeProgress({deliveries:9},options));
 for(const archiveKey of [SAVE_BACKUP_KEY,SAVE_PRE_RESET_KEY]){
  const s=store(old),put=s.setItem;s.setItem=(k,v)=>{put(k,v);if(k===archiveKey)put(SAVE_KEY,external)};
  const m=createSaveManager(s,options);m.progress.deliveries=5;
  const ok=archiveKey===SAVE_BACKUP_KEY?m.save():m.reset({confirmed:true});
  assert.equal(ok,false);assert.equal(s.getItem(SAVE_KEY),external);assert.equal(m.status.writable,false);assert.match(m.status.reason,/another session/);assert.equal(m.progress.deliveries,5);
 }
 const s=store('{corrupt'),put=s.setItem;s.setItem=(k,v)=>{put(k,v);if(k===SAVE_RESET_KEY)put(SAVE_KEY,external)};
 const m=createSaveManager(s,options);assert(!m.reset({confirmed:true}));assert.equal(s.getItem(SAVE_KEY),external);assert.equal(s.getItem(SAVE_RESET_KEY),'{corrupt');
});
