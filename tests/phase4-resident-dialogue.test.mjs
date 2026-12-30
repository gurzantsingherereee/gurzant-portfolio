import {test} from 'node:test';import assert from 'node:assert/strict';import {Window} from 'happy-dom';
import {RESIDENTS} from '../assets/drone/npc-characters.js';
import {RESIDENT_ROLES,walkerIdentity,beginResidentConversation,answerResidentConversation,validateResidentMemory,buildResidentDialogue} from '../assets/drone/phase4-resident-dialogue.js';
import {validateWildlife} from '../assets/drone/phase5-local-life.js';
import {createSaveManager} from '../assets/drone/save-manager.js';
import {externalTrafficPoses,externalVehicleBounds} from '../assets/drone/external-traffic.js';
test('fictional adult role catalog uses three differentiated looks, five lines, two replies',()=>{
 assert(RESIDENT_ROLES.length>=16);assert.equal(new Set(RESIDENT_ROLES.map(x=>x.key)).size,RESIDENT_ROLES.length);
 for(const r of RESIDENT_ROLES){assert.equal(new Set(r.looks).size,3);assert.equal(new Set(r.lines).size,5);assert.equal(r.answer.length,2)}
 const set=new Set(Array.from({length:32},(_,i)=>walkerIdentity(i).roleKey));assert(set.size>=12);
});
test('named conversation visits, repeat memory + two real UI choices, project reference preserved',()=>{
 const resident=RESIDENTS[0],p={npcVisits:{[resident.id]:2}},c=beginResidentConversation(resident,p);
 assert.equal(c.visits,3);assert.equal(c.projectId,resident.project);assert(c.caption.includes('GAME FICTION'));
 const win=new Window(),wrap=buildResidentDialogue(win.document,c,{project:{name:'Haldiram',url:'/work/'},onChoose:id=>answerResidentConversation(c,id,p)});win.document.body.append(wrap);
 const buttons=wrap.querySelectorAll('[data-resident-choice]');assert.equal(buttons.length,2);buttons[0].click();assert.match(wrap.querySelector('[role=status]').textContent,/gallery/);assert.equal(buttons[0].getAttribute('aria-pressed'),'true');
 assert.equal(p.residentmemory[resident.id].state,'focused');buttons[1].click();assert.equal(buttons[0].getAttribute('aria-pressed'),'false');assert.equal(p.residentmemory[resident.id].state,'reflective');assert.equal(wrap.querySelector('a').getAttribute('href'),'/work/');
 const repeat=beginResidentConversation(resident,p);assert(repeat.text.includes('Pichhli baar'));assert.equal(repeat.visits,4);assert(!answerResidentConversation(c,'work',p).ok,'stale dialogue denied');assert(!answerResidentConversation(repeat,'untrusted',p).ok);win.close();
});
test('local memory remains separate from old resident counts, strict save extension and roundtrip',()=>{
 const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
 const options={catalog:{npcs:RESIDENTS.map(x=>x.id)},extensions:{residentmemory:validateResidentMemory,wildlife:validateWildlife}};
 const save=createSaveManager(storage,options),p=save.progress,local={...walkerIdentity(3),id:'transit-walker-3-0'};const c=beginResidentConversation(local,p);assert.equal(c.visits,1);assert(answerResidentConversation(c,'city',p).ok);assert(!p.npcVisits[local.id]);p.wildlife={active:true,seen:['deer-0-0'],visits:2,complete:false};assert(save.save());const loaded=createSaveManager(storage,options);assert.deepEqual(loaded.progress.residentmemory,p.residentmemory);assert.deepEqual(loaded.progress.wildlife,p.wildlife);assert(!validateResidentMemory({'transit-walker-3-0':{visits:1,last:'bad',state:'friendly'}}));assert(!validateWildlife({...p.wildlife,seen:['deer-9-99']}));assert(!validateWildlife({...p.wildlife,complete:true}));assert(!validateWildlife({...p.wildlife,seen:['deer-0-0','deer-0-0']}));
});
test('external actor occupancy accepts actual finite dimensions; grade and distance preserved',()=>{
 const state={x:0,y:1,z:0,externalTraffic:[{id:'race-1',x:1,y:3,z:0,yaw:Math.PI/2,visible:true,footprint:{w:1.8,l:4,h:1.4}},{x:4,y:0,z:0,yaw:0,visible:false,footprint:{w:2,l:4,h:2}},{x:10,y:0,z:0,yaw:NaN,footprint:{w:2,l:4,h:1.5}}]};
 const poses=externalTrafficPoses(state);assert.equal(poses.length,1);const bounds=externalVehicleBounds(state);assert.equal(bounds.length,1);assert(Math.abs(bounds[0].minY-3)<.001&&Math.abs(bounds[0].maxY-4.4)<.001);assert(Math.abs(bounds[0].maxX-bounds[0].minX-4)<.001);assert.equal(externalVehicleBounds({...state,x:200}).length,0);assert.equal(externalTrafficPoses({externalTraffic:Array(25).fill(poses[0])}).length,12);
});
test('nearby woodland Ranger and Willow café host have bounded fictional dialogue memory',()=>{
 const p={};const ranger=beginResidentConversation({id:'pinewatch-ranger',roleKey:'forest-guard',name:'Ranger',role:'Forest ranger'},p),host=beginResidentConversation({id:'willow-host',roleKey:'woodland-cafe-host',name:'Café host',role:'Lake café host'},p);assert(ranger?.caption.includes('GAME FICTION'));assert(host.text.includes('Willow Bay'));assert.equal(host.projectId,null);const response=answerResidentConversation(host,'city',p);assert(response.ok&&response.text.includes('Pinewatch Ranger Station'));assert(validateResidentMemory(p.residentmemory));assert(!beginResidentConversation({id:'woodland-arbitrary-id',roleKey:'woodland-cafe-host'},p));
});
