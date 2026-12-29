import test from 'node:test';
import assert from 'node:assert/strict';
import {MISSION_FOUNDATION_VERSION,defaultMissionFoundation,validateMissionFoundation,createMissionFoundation,FOUNDATION_RESET_PHRASE,MISSION_WALLET_REWARDS} from '../assets/drone/mission-foundation.js';
import {readProgress,saveProgress,stamp,startRace,raceStep,RINGS,deliveryStep,makePosters,photograph} from '../assets/drone/games.js';
import {DISTRICTS} from '../assets/drone/flight.js';
import {gameScore} from '../assets/drone/game-objective.js';
import {beginCareer,completeCareerChapter,CAREER_CHAPTERS} from '../assets/drone/career-story.js';
const storage=()=>{const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
const d=DISTRICTS[0],item={id:'haldirams',name:'Haldiram’s',image:'provided-game-art'};
const groups={[d.id]:[item,{id:'act-ii',name:'ACT II',image:'provided-game-art'}]},posterIds=makePosters(groups).map(p=>p.id);
const catalogs={projectIds:posterIds,posterIds};
function fresh(options={}){let clock=100;return createMissionFoundation({...catalogs,clock:()=>clock++,...options})}
const game=()=>readProgress(storage());
function runRace(f,p,t=500){const r=startRace(t),s=f.start('race',{race:r,progress:p});assert(s.ok);for(let i=0;i<RINGS.length;i++)raceStep(r,RINGS[i],t+(i+1)*1000,p);assert(r.done);return {r,s}}
function runDelivery(f,p){const delivery={done:false,target:d,item};const s=f.start('delivery',{delivery,progress:p});assert(s.ok);assert(deliveryStep(delivery,{x:d.x+.5,z:d.z+.5},p));return{delivery,s}}
test('default clean schema, fictional wallet/wanted OFF, old AIR score authoritative & unmodified',()=>{
 const f=fresh(),p=game();stamp(p,d.id);assert.equal(f.economy(p).legacyAIRPoints,10);
 assert.equal(f.economy(p).fictionalWallet.balance,0);assert.equal(f.economy(p).fictionalWallet.realMoney,false);
 assert.deepEqual(f.snapshot(),defaultMissionFoundation());assert.equal(f.snapshot().version,MISSION_FOUNDATION_VERSION);
 assert(!f.enableWallet(true,{fictionalConsent:true}).ok);assert(!f.enableWanted(true,{fictionalConsent:true}).ok);
 assert(!f.setWantedLevel(2,{source:'fictional-arcade'}).ok);assert.equal(f.snapshot().wanted.level,0);
});
test('actual eight-ring completion, legacy score preserved once and no stale/fake replay reward',()=>{
 const f=fresh(),p=game(),old=structuredClone(p);
 const race=startRace(40),s=f.start('race',{race,progress:p});assert(s.ok);
 assert(!f.start('race',{race:startRace(50),progress:p}).ok);
 assert(!f.complete(s.runId,{race,progress:p}).ok);
 assert(!f.complete(s.runId+1,{race,progress:p}).ok);
 assert.deepEqual(p,old);
 assert(f.pause(s.runId).ok);for(let i=0;i<RINGS.length;i++)raceStep(race,RINGS[i],(i+1)*1000,p);
 assert(!f.complete(s.runId,{race,progress:p}).ok);assert(f.resume(s.runId).ok);
 const done=f.complete(s.runId,{race,progress:p});assert(done.ok);assert.equal(done.walletAward,0);assert.equal(gameScore(p).points,100);
 assert(f.complete(s.runId,{race,progress:p}).duplicate);assert(!f.start('race',{race,progress:p}).ok);
 const next=runRace(f,p,50);assert(f.complete(next.s.runId,{race:next.r,progress:p}).ok);assert.equal(gameScore(p).points,100);
 assert.equal(f.snapshot().completed.length,2);assert(validateMissionFoundation(f.snapshot(),catalogs));
});
test('actual legacy delivery increment required; no duplicate or wrong object completion',()=>{
 const f=fresh(),p=game(),delivery={item,target:d,done:false};
 const q=f.start('delivery',{progress:p,delivery});assert(q.ok);
 assert(!f.complete(q.runId,{delivery:{...delivery,done:true},progress:p}).ok);
 assert(!deliveryStep(delivery,{x:d.x+20,z:d.z},p));
 assert(!f.complete(q.runId,{delivery,progress:p}).ok);
 assert(deliveryStep(delivery,{x:d.x,z:d.z},p));assert(!deliveryStep(delivery,{x:d.x,z:d.z},p));
 assert(f.complete(q.runId,{delivery,progress:p}).ok);
 assert.equal(f.economy(p).legacyAIRPoints,50);assert(f.complete(q.runId,{delivery,progress:p}).duplicate);
 assert(!f.start('delivery',{delivery,progress:p}).ok);
 const next=runDelivery(f,p);assert(f.complete(next.s.runId,{delivery:next.delivery,progress:p}).ok);
 assert.equal(f.economy(p).legacyAIRPoints,100);
});
test('actual makePosters and photograph unique collection; real career sequence and known case review',()=>{
 const f=fresh(),p=game(),posters=makePosters(groups);
 photograph(p,posters,item.id);const s=f.start('poster',{progress:p});assert(s.ok);
 assert.equal(s.state.active.baseline,1);assert(!f.complete(s.runId,{progress:p}).ok);
 photograph(p,posters,item.id);assert(!f.complete(s.runId,{progress:p}).ok);
 photograph(p,posters,posterIds[1]);assert(f.complete(s.runId,{progress:p}).ok);
 assert(!f.start('poster',{progress:p}).ok);assert.equal(gameScore(p).points,50);
 beginCareer(p);const c=f.start('career',{progress:p});assert(c.ok);
 assert(!completeCareerChapter(p,CAREER_CHAPTERS[4].room).ok);assert(!f.complete(c.runId,{progress:p}).ok);
 for(const chapter of CAREER_CHAPTERS)assert(completeCareerChapter(p,chapter.room).ok);
 assert(f.complete(c.runId,{progress:p}).ok);
 assert(!f.start('case-review',{target:'unknown-client',progress:p}).ok);
 const cr=f.start('case-review',{target:item.id,progress:p});assert(cr.ok);
 assert(!f.complete(cr.runId,{progress:p}).ok);p.reviewed.push(item.id);assert(f.complete(cr.runId,{progress:p}).ok);
 assert(!f.start('case-review',{target:item.id,progress:p}).ok);
});
test('explicit future fictional wallet opt-in rewards only proven mission attempts, separate balance and no replay cash import',()=>{
 const f=fresh({allowWallet:true,allowWanted:true}),p=game();stamp(p,d.id);
 assert(!f.enableWallet(true).ok);assert(f.enableWallet(true,{fictionalConsent:true}).ok);
 const {delivery,s}=runDelivery(f,p);const done=f.complete(s.runId,{delivery,progress:p});
 assert.equal(done.walletAward,MISSION_WALLET_REWARDS.delivery);assert.equal(f.economy(p).legacyAIRPoints,60);
 assert.equal(f.economy(p).fictionalWallet.balance,5);assert.equal(f.complete(s.runId,{delivery,progress:p}).walletAward,0);
 const q=runRace(f,p);assert.equal(f.complete(q.s.runId,{race:q.r,progress:p}).walletAward,10);assert.equal(f.economy(p).fictionalWallet.balance,15);
 assert.equal(f.economy(p).legacyAIRPoints,160);assert(validateMissionFoundation(f.snapshot(),catalogs));
 const reload=fresh({state:f.snapshot(),allowWallet:true});assert.equal(reload.economy(p).fictionalWallet.balance,15);
 assert.equal(reload.economy(p).fictionalWallet.enabled,false);assert.equal(reload.snapshot().completed.length,2);
});
test('wanted level bounded and default disabled; only phase authorization + explicit fictional consent, not ordinary activity',()=>{
 const f=fresh({allowWanted:true});assert(!f.enableWanted(true).ok);assert(!f.setWantedLevel(1,{source:'fictional-arcade'}).ok);
 assert(f.enableWanted(true,{fictionalConsent:true}).ok);assert(!f.setWantedLevel(4,{source:'fictional-arcade'}).ok);
 assert(!f.setWantedLevel(1,{source:'normal-traffic'}).ok);
 for(let n=1;n<=3;n++)assert(f.setWantedLevel(n,{source:'fictional-arcade'}).ok);
 assert.deepEqual(f.snapshot().wanted,{enabled:true,level:3});
 assert.deepEqual(fresh({state:f.snapshot(),allowWanted:true}).snapshot().wanted,{enabled:false,level:0});
 f.resetSession('exit');assert.deepEqual(f.snapshot().wanted,{enabled:false,level:0});
});
test('fail/restart/reset/reload is safe; fresh evidence and explicit destructive confirmation',()=>{
 const p=game(),f=fresh({allowWallet:true});f.enableWallet(true,{fictionalConsent:true});
 const a=startRace(10),s=f.start('race',{race:a,progress:p});assert(s.ok);
 assert(!f.restart(s.runId,{race:a,progress:p}).ok);
 assert(!f.restart(s.runId,{race:{},progress:p}).ok);assert.equal(f.snapshot().active.runId,s.runId);
 const b=startRace(20),restart=f.restart(s.runId,{race:b,progress:p});assert(restart.ok);assert(restart.runId>s.runId);
 assert.equal(f.snapshot().lastResult.reason,'restarted');assert(!f.complete(s.runId,{race:a,progress:p}).ok);
 assert(f.fail(restart.runId,'cancelled').ok);assert(!f.fail(restart.runId).ok);assert.equal(f.snapshot().ledger.length,0);
 const q=runDelivery(f,p);assert(f.complete(q.s.runId,{delivery:q.delivery,progress:p}).ok);
 const r=f.start('race',{race:startRace(44),progress:p});assert(r.ok);
 const reload=fresh({state:f.snapshot()});assert.equal(reload.snapshot().lastResult.reason,'interrupted');assert.equal(reload.snapshot().active,null);assert.equal(reload.economy(p).fictionalWallet.balance,5);
 assert(!reload.resetProgress('').ok);assert.equal(reload.snapshot().completed.length,1);
 reload.resetSession();assert.equal(reload.snapshot().completed.length,1);
 const nextRun=reload.snapshot().nextRun;assert(reload.resetProgress(FOUNDATION_RESET_PHRASE).ok);assert.deepEqual(reload.snapshot(),{...defaultMissionFoundation(),nextRun});
 const newRun=reload.start('race',{race:startRace(100),progress:p});assert(newRun.runId>=nextRun);assert(!reload.complete(r.runId,{progress:p}).ok);
});
test('strict validation denies malformed/future/forged-inconsistent data; snapshot isolation and old storage unchanged',()=>{
 const f=fresh(),p=game(),s=storage();saveProgress(s,p);const original=s.getItem('gurzant-air-v2');
 const bad=[{...defaultMissionFoundation(),version:99},{...defaultMissionFoundation(),nextRun:-1},{...defaultMissionFoundation(),wanted:{enabled:false,level:2}},{...defaultMissionFoundation(),wallet:{enabled:'true'}},{...defaultMissionFoundation(),unexpected:0},{...defaultMissionFoundation(),ledger:[{id:'reward:1',runId:1,missionId:'race',amount:10,reason:'mission-complete',at:1}]}];
 for(const v of bad){assert.equal(validateMissionFoundation(v,catalogs),null);assert.throws(()=>fresh({state:v}),/Invalid mission foundation/);}
 const q=runRace(f,p);assert(f.complete(q.s.runId,{race:q.r,progress:p}).ok);const originalState=f.snapshot();assert(validateMissionFoundation(originalState,catalogs));
 const tampered=f.snapshot();tampered.completed[0].status='failed';assert.equal(validateMissionFoundation(tampered,catalogs),null);assert.equal(f.snapshot().completed[0].status,'completed');
 assert.equal(s.getItem('gurzant-air-v2'),original);
});

test('bounded rolling history and capped ledger remain strict, small and idempotent across repeated real deliveries',()=>{
 const f=fresh({allowWallet:true}),p=game();f.enableWallet(true,{fictionalConsent:true});
 for(let i=0;i<150;i++){const q=runDelivery(f,p),r=f.complete(q.s.runId,{delivery:q.delivery,progress:p});assert(r.ok);assert.equal(r.walletAward,i<128?5:0);if(i>=128)assert.equal(r.walletStatus,'ledger-full')}
 const data=f.snapshot();assert.equal(data.completed.length,40);assert.equal(data.ledger.length,128);assert.equal(f.economy(p).fictionalWallet.balance,640);assert.equal(gameScore(p).points,7500);assert(validateMissionFoundation(data,catalogs));assert(JSON.stringify(data).length<60000);
 assert(!f.complete(1,{progress:p}).ok);assert.equal(f.economy(p).fictionalWallet.balance,640);
 const reloaded=fresh({state:data});assert.equal(reloaded.economy(p).fictionalWallet.balance,640);
});
