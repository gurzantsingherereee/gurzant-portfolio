import test from 'node:test';
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createMissionFoundation,defaultMissionFoundation,validateMissionFoundation} from '../assets/drone/mission-foundation.js';
import {createSaveManager,SAVE_KEY} from '../assets/drone/save-manager.js';
import {startRace,raceStep,RINGS,deliveryStep} from '../assets/drone/games.js';
import {DISTRICTS} from '../assets/drone/flight.js';
import {buildPhoneShell} from '../assets/drone/phone-ui.js';
import {createLocalLifeEconomy,defaultLocalLifeEconomy,validateLocalLifeEconomy,localLifeExtension} from '../assets/drone/local-life-economy.js';
import {buildLocalLifePanel} from '../assets/drone/local-life-ui.js';
const d=DISTRICTS[0],item={id:'haldirams',name:'Haldiram’s',image:'provided-game-art'},projectIds=[item.id],posterIds=[];
const catalog={projects:projectIds,posters:posterIds};
const opts={catalog,extensions:{foundation:v=>v===undefined?defaultMissionFoundation():validateMissionFoundation(v,{projectIds,posterIds}),lifeeconomy:localLifeExtension}};
function store(){const m=new Map();return{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}}
function mount(storage=store(),{canRest=()=>false,allowWallet=true}={}){
 const saves=createSaveManager(storage,opts),progress=saves.progress;
 let now=100;
 const f=createMissionFoundation({state:progress.foundation,projectIds,posterIds,allowWallet,clock:()=>now++});
 const life=createLocalLifeEconomy({state:progress.lifeeconomy,missionManager:f,clock:()=>now++,canRest});
 const persist=()=>{progress.foundation=f.snapshot();progress.lifeeconomy=life.saveState();return saves.save()};
 return{f,progress,life,saves,persist,storage};
}
function earnDelivery({f,progress}){const delivery={target:d,item,done:false};const begun=f.start('delivery',{delivery,progress});assert(begun.ok);assert(deliveryStep(delivery,{x:d.x,z:d.z},progress));return{...f.complete(begun.runId,{delivery,progress}),runId:begun.runId,delivery}}
function earnRace({f,progress}){const race=startRace(100),begun=f.start('race',{race,progress});assert(begun.ok);for(let i=0;i<RINGS.length;i++)raceStep(race,RINGS[i],100+(i+1)*1000,progress);return f.complete(begun.runId,{race,progress})}
test('default-off, explicit consent, actual verified mission earnings, no pre-enable income, no duplicate token or collection debit',()=>{
 const m=mount(),{life,f,progress}=m;
 assert.deepEqual(life.saveState(),defaultLocalLifeEconomy());assert.equal(life.snapshot().wallet.balance,0);assert(!life.snapshot().enabled);
 assert(!life.setEnabled(true).ok);assert(!life.collect('cycle-source').ok);
 assert.equal(earnDelivery(m).walletAward,0);assert.equal(progress.deliveries,1);assert.equal(life.snapshot().wallet.balance,0);
 assert(life.setEnabled(true,{fictionalConsent:true}).ok);assert(!life.collect('cycle-source').ok);
 const delivered=earnDelivery(m);assert.equal(delivered.walletAward,5);assert.equal(f.complete(delivered.runId,{delivery:delivered.delivery,progress}).walletAward,0);
 assert.equal(life.collect('cycle-source').amount,-5);assert.equal(life.collect('cycle-source').duplicate,true);assert.equal(life.snapshot().wallet.balance,0);assert.equal(progress.deliveries,2);
 assert.equal(earnRace(m).walletAward,10);assert.equal(life.collect('bike-source').amount,-8);assert.equal(life.snapshot().wallet.balance,2);assert(!life.collect('car-source').ok);
 assert(!life.collect('__proto__').ok);assert.equal(life.snapshot().catalog.filter(x=>x.owned).length,2);
 assert.equal(life.snapshot().ledger.filter(x=>x.amount<0).length,2);assert(m.persist());
 assert(validateLocalLifeEconomy(life.saveState()));assert(validateMissionFoundation(f.snapshot(),{projectIds,posterIds}));
 const denied=mount(store(),{allowWallet:false});assert(!denied.life.setEnabled(true,{fictionalConsent:true}).ok);
});
test('save extension migrates additively; reload defaults OFF and retains actual collection and token balance; failed save is session only',()=>{
 const m=mount();m.life.setEnabled(true,{fictionalConsent:true});earnRace(m);m.life.collect('bike-source');assert(m.persist());
 const old=JSON.parse(m.storage.getItem(SAVE_KEY));assert.equal(old.bestRace,8);assert.equal(old.lifeeconomy.collections.length,1);
 const restored=mount(m.storage);assert.equal(restored.life.snapshot().wallet.balance,2);assert(!restored.life.snapshot().enabled);assert.equal(restored.life.snapshot().feed.length,0);assert(restored.life.collect('bike-source').duplicate);assert(!restored.life.collect('cycle-source').ok);
 assert.equal(restored.progress.bestRace,8);assert.deepEqual(restored.life.saveState(),old.lifeeconomy);
 // Older versioned reader missing our extension preserves unknown data.
 const rollback=createSaveManager(m.storage,{catalog,extensions:{foundation:opts.extensions.foundation}});assert(!rollback.save());assert.equal(JSON.parse(m.storage.getItem(SAVE_KEY)).lifeeconomy.collections.length,1);
 let fail=false;const backing=store(),flaky={...backing,setItem(k,v){if(fail)throw Error('denied');backing.setItem(k,v)}};const temp=mount(flaky);temp.life.setEnabled(true,{fictionalConsent:true});earnRace(temp);assert(temp.persist());
 fail=true;assert(temp.life.collect('bike-source').ok);assert(!temp.persist());assert.equal(temp.life.snapshot().wallet.balance,2);
 const tmp=mount(flaky);assert.equal(tmp.life.snapshot().wallet.balance,10);assert(!tmp.life.snapshot().catalog.find(x=>x.id==='bike-source').owned);
});
test('strict state validation, impossible spend does not mint tokens or overwrite collection, confirmed full reset clears extension',()=>{
 const m=mount();
 for(const bad of [{version:2,collections:[]},{...defaultLocalLifeEconomy(),collections:[{id:'bike-source',amount:-1,at:1}]},{...defaultLocalLifeEconomy(),collections:[{id:'bike-source',amount:-8,at:1},{id:'bike-source',amount:-8,at:1}]},{...defaultLocalLifeEconomy(),collections:[{id:'x',amount:-8,at:1}]},{...defaultLocalLifeEconomy(),realCurrency:1}])assert.equal(validateLocalLifeEconomy(bad),null);
 const state={...defaultLocalLifeEconomy(),collections:[{id:'bike-source',amount:-8,at:1}]};const impossible=createLocalLifeEconomy({state,missionManager:m.f});assert(!impossible.snapshot().wallet.available);assert.equal(impossible.snapshot().wallet.balance,null);assert(!impossible.setEnabled(true,{fictionalConsent:true}).ok);assert.deepEqual(impossible.saveState(),state);
 m.life.setEnabled(true,{fictionalConsent:true});earnRace(m);m.life.collect('bike-source');assert(m.persist());assert(!m.saves.reset({confirmed:false}));assert(m.saves.reset({confirmed:true,extensions:{foundation:{...defaultMissionFoundation(),nextRun:m.f.snapshot().nextRun}}}));assert.deepEqual(mount(m.storage).life.saveState(),defaultLocalLifeEconomy());
});
test('stamina stays optional; no walking restriction, bounded active time, safe-house context and reset lifecycle',()=>{
 let safe=false;const m=mount(store(),{canRest:()=>safe}),{life}=m;
 for(let i=0;i<300;i++)life.tick(1,{mode:'walk',active:true,moving:true,sprinting:true});assert.equal(life.snapshot().stamina,100);assert(life.canSprint());
 life.setEnabled(true,{fictionalConsent:true});for(let i=0;i<100;i++)life.tick(1,{mode:'car',active:true,moving:true,sprinting:true});assert.equal(life.snapshot().stamina,100);
 for(let i=0;i<100;i++)life.tick(1,{mode:'walk',active:false,moving:true,sprinting:true});assert.equal(life.snapshot().stamina,100);
 for(let i=0;i<103;i++)life.tick(1,{mode:'walk',active:true,moving:true,sprinting:true});assert.equal(life.snapshot().stamina,0);assert(!life.canSprint());assert(!life.rest().ok);
 for(let i=0;i<40;i++)life.tick(.1,{mode:'walk',active:true,moving:true,sprinting:false});assert.equal(life.snapshot().stamina,12);assert(life.canSprint());
 safe=true;assert(life.rest().ok);assert.equal(life.snapshot().stamina,100);assert(life.rest().duplicate);assert.equal(life.snapshot().feed.filter(x=>x.kind==='rest').length,1);
 earnRace(m);life.collect('bike-source');life.resetSession();assert(!life.snapshot().enabled);assert.equal(life.snapshot().stamina,100);assert(!life.snapshot().wallet.enabled);assert.equal(life.snapshot().wallet.balance,2);assert.equal(life.snapshot().feed.length,0);assert(life.snapshot().catalog.find(x=>x.id==='bike-source').owned);
});
test('feed strictly local enumerated game events, bounded at 12, duplicate suppression and no arbitrary messages',()=>{
 const {life}=mount();
 assert(!life.recordEvent('news',{id:'Anything external'}));assert(!life.recordEvent('mission-start',{id:'real brand',runId:1}));assert(!life.recordEvent('mission-start',{id:'race',runId:0}));
 assert(life.recordEvent('mission-start',{id:'street-race',runId:1}));assert(!life.recordEvent('mission-start',{id:'street-race',runId:1}));
 for(let i=1;i<=30;i++)assert(life.recordEvent('mission-complete',{id:'race',runId:i}));
 assert.equal(life.snapshot().feed.length,12);assert(life.snapshot().feed.every(x=>x.text==='Ring race completed.'));
 const s=life.snapshot();s.feed[0].text='mutated';assert.equal(life.snapshot().feed[0].text,'Ring race completed.');
});
test('actual phone callbacks retain existing apps, optional game panel consent, collection persistence denial and house rest',()=>{
 const w=new Window(),doc=w.document,m=mount();let panel,calls=0;const shell=buildPhoneShell(doc,{points:10,balance:0,lifeEnabled:false,onGameLife:()=>{calls++;panel=buildLocalLifePanel(doc,{life:m.life,save:()=>false});doc.body.append(panel)}});doc.body.append(shell);assert.equal(shell.querySelectorAll('[data-phone-app]').length,10);shell.querySelector('[data-phone-app=wallet]').click();shell.querySelector('[data-phone-game-life]').click();assert.equal(calls,1);assert(panel.querySelector('[data-life-collect=bike-source]').disabled);panel.querySelector('[data-life-toggle]').click();assert(m.life.snapshot().enabled);assert(panel.querySelector('[data-life-rest]').disabled);assert(panel.querySelector('[data-life-outcome]').textContent.includes('session only'));
 earnRace(m); // rebuild after another actual game session earns tokens
 panel.remove();panel=buildLocalLifePanel(doc,{life:m.life,save:()=>false});doc.body.append(panel);
 panel.querySelector('[data-life-collect=bike-source]').click();assert(panel.querySelector('[data-life-collect=bike-source]').disabled);assert(panel.querySelector('[data-life-outcome]').textContent.includes('session only'));assert(panel.querySelector('[data-life-balance]').textContent.includes('Play tokens: 2'));assert(panel.querySelector('[data-life-feed]').textContent.includes('Roadster source finish collected.'));w.happyDOM.cancelAsync();
});
test('new challenge receipts are bound to live start/finish, one reward, monotonic IDs, explicit cancellation and reload',()=>{
 const m=mount(),{life}=m;const raceInitial=()=>({phase:'countdown',failure:null,laps:2,ranking:[{id:'street-race-player',finishTime:null,lap:0}]});let race=raceInitial();
 assert(!life.beginChallenge('street-race',()=>race).ok);life.setEnabled(true,{fictionalConsent:true});
 const b=life.beginChallenge('street-race',()=>race);assert(b.ok);assert(!life.beginChallenge('street-race',()=>race).ok);
 assert(!life.completeChallenge({...b.ticket}).ok);assert(!life.completeChallenge(b.ticket).ok);
 race={...race,phase:'finished',failure:'Time limit reached',ranking:[{id:'street-race-player',finishTime:null,lap:1}],finishOrder:[]};
 assert(!life.completeChallenge(b.ticket).ok);assert.equal(life.snapshot().wallet.balance,0);assert(life.cancelChallenge(b.ticket));
 race=raceInitial();const c=life.beginChallenge('street-race',()=>race);assert(c.ok);assert(c.ticket.id>b.ticket.id);
 race={...race,phase:'finished',failure:null,ranking:[{id:'street-race-player',finishTime:180.123,lap:2}],finishOrder:['street-race-player']};
 assert.equal(life.completeChallenge(c.ticket).amount,12);assert(!life.completeChallenge(c.ticket).ok);assert(!life.beginChallenge('street-race',()=>race).ok);
 let arcade={phase:'active',wantedLevel:3,remainingSeconds:35,outcome:null};const a=life.beginChallenge('fictional-arcade',()=>arcade);assert(a.ok);arcade={phase:'complete',wantedLevel:0,remainingSeconds:0,outcome:'tagged'};assert(!life.completeChallenge(a.ticket).ok);life.cancelChallenge(a.ticket);
 arcade={phase:'active',wantedLevel:1,remainingSeconds:45,outcome:null};const a2=life.beginChallenge('fictional-arcade',()=>arcade);arcade={phase:'complete',wantedLevel:0,remainingSeconds:0,outcome:'escape'};assert.equal(life.completeChallenge(a2.ticket).amount,5);
 let journal={active:true,complete:false,total:3,recorded:2,ids:['deer-0-0','deer-0-1']};const j=life.beginChallenge('wildlife-photo',()=>journal);assert(j.ok);
 const result={ok:true,recorded:3,total:3,complete:true};journal={...journal,complete:true,recorded:3,ids:['deer-0-0','deer-0-1','deer-1-2']};
 assert(!life.completeChallenge(j.ticket).ok,'journal completion requires actual final action result');assert.equal(life.completeChallenge(j.ticket,{result}).amount,10);
 assert.equal(life.snapshot().wallet.balance,27);assert.equal(life.snapshot().ledger.length,3);assert(life.collect('car-source').ok);assert(m.persist());
 const n=mount(m.storage);assert.equal(n.life.snapshot().wallet.balance,15);assert.equal(n.life.saveState().receipts.length,3);assert(!n.life.completeChallenge(j.ticket,{result}).ok);assert(n.life.setEnabled(true,{fictionalConsent:true}).ok);journal={...journal,complete:false,recorded:2,ids:['deer-0-0','deer-0-1']};assert(!n.life.beginChallenge('wildlife-photo',()=>journal).ok,'one wildlife reward ever');
 const invalid=structuredClone(n.life.saveState());invalid.receipts[0].amount=100;assert.equal(validateLocalLifeEconomy(invalid),null);
 const duplicate=structuredClone(n.life.saveState());duplicate.receipts.push({...duplicate.receipts.at(-1),runId:duplicate.nextChallenge,id:'challenge:'+duplicate.nextChallenge});duplicate.nextChallenge++;assert.equal(validateLocalLifeEconomy(duplicate),null);
});
test('challenge receipt storage caps, aborted and disabled missions cannot award',()=>{
 const {life}=mount();life.setEnabled(true,{fictionalConsent:true});let s={phase:'active',wantedLevel:2,remainingSeconds:35,outcome:null};const held=life.beginChallenge('fictional-arcade',()=>s);life.setEnabled(false);s={phase:'complete',wantedLevel:0,remainingSeconds:0,outcome:'escape'};assert(!life.completeChallenge(held.ticket).ok);assert.equal(life.snapshot().wallet.balance,0);
 life.setEnabled(true,{fictionalConsent:true});for(let i=0;i<64;i++){s={phase:'active',wantedLevel:2,remainingSeconds:35,outcome:null};const q=life.beginChallenge('fictional-arcade',()=>s);assert(q.ok);s={phase:'complete',wantedLevel:0,remainingSeconds:0,outcome:'escape'};assert(life.completeChallenge(q.ticket).ok);}
 s={phase:'active',wantedLevel:2,remainingSeconds:35,outcome:null};assert.equal(life.beginChallenge('fictional-arcade',()=>s).reason,'receipt-limit');assert.equal(life.saveState().receipts.length,64);assert.equal(life.snapshot().wallet.balance,320);assert(validateLocalLifeEconomy(life.saveState()));
});
