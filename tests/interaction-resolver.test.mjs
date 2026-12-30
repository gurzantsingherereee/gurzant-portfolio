import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveInteraction,createInteractionResolver,contextIdentity,nativeInputOwns} from '../assets/drone/interaction-resolver.js';
import {nearContext,bazaarContexts,stationContexts} from '../assets/drone/pedestrian.js';
import {DISTRICTS} from '../assets/drone/flight.js';
const S=(over={})=>({phase:'flying',rideMode:'walk',worldActive:true,roomActive:false,mobile:false,state:{x:0,y:.1,z:0,yaw:0,walking:true},npc:null,vehicles:[],shops:[],stations:[],pads:[],companion:null,...over});
const door={name:'CHAI CAFE',x:2,z:0,y:.1,zone:'food'},registered={name:'Surveyed Door',x:2,z:0,y:.1,zone:'studio',room:'studio',interactionId:'studio-screening-demo',nx:-1,nz:0};
const npc={id:'chai',name:'Harjit',distance:1},pet={name:'Goldie',x:1,z:0,y:.1},station={name:'Station',zone:'food',x:2,z:0,y:.1},district={id:'food',name:'Old Bazaar',x:2,z:0,y:.1};
const lead=(s,intent='display',extra={})=>resolveInteraction(s,{intent,...extra});
test('existing nearContext rank and stable exact tie order: doorway > transit > district > named person > inspection > eligible Goldie',()=>{
 const traffic={type:'compact',slot:{id:'car-13'},pose:{visible:true,x:.4,z:0,y:.1}};
 const cases=[
  [{shops:[door],stations:[station],pads:[district],npc,vehicles:[traffic],companion:pet},'shop','room.enter','Enter CHAI CAFE'],
  [{stations:[station],pads:[district],npc,vehicles:[traffic],companion:pet},'metro','metro.open','Metro / Station'],
  [{pads:[district],npc,vehicles:[traffic],companion:pet},'district','district.open','Explore Old Bazaar'],
  [{npc,vehicles:[traffic],companion:pet},'npc','npc.talk','Talk to Harjit'],
  [{vehicles:[traffic],companion:pet},'vehicle','vehicle.inspect','Inspect Compact car'],
  [{companion:pet},'companion','pet.meet','Meet Goldie'],
  [{shops:[{name:'Pocket park',type:'park',x:.4,y:0,z:0}]},'shop','scenery.inspect','Inspect Pocket park']
 ];
 for(const [data,kind,type,label] of cases){const s=S(data),p=lead(s),e=lead(s,'key-e'),tap=lead(s,'context-tap',{expectedKey:p.prompt.key});assert.equal(p.prompt.kind,kind);assert.equal(p.prompt.label,label);assert.equal(p.action,null);assert.equal(e.prompt.key,p.prompt.key);assert.equal(e.action.type,type);assert.equal(tap.action.type,type);assert.equal(tap.consume,true);assert.equal(nearContext(s.state,{npc:s.npc,vehicles:s.vehicles,shops:s.shops,stations:s.stations,pads:s.pads,companion:s.companion}).kind,kind);}
});
test('explicit parked ownership beats dock and every other candidate; a moving vehicle can never be entered',()=>{
 const parked={x:1,z:0,y:.1,rideMode:'bike',rideDamage:{front:.2}},s=S({ownRide:parked,boatBoardable:true,npc,shops:[door],companion:pet});
 assert.equal(lead(s).prompt.label,'Enter my bike');let q=lead(s,'key-e');assert.equal(q.action.type,'ride.enter-owned');assert.equal(q.action.mode,'bike');assert.equal(q.action.value,parked);
 q=lead({...s,ownRide:null},'key-e');assert.equal(q.action.type,'boat.board');
 assert.equal(lead(S({vehicles:[{type:'suv',pose:{visible:true,x:.5,z:0,y:.1}}]}),'key-e').action.type,'vehicle.inspect');
});
test('real registered approach obeys front side and measured radius, no room invented for unregistered storefront',()=>{
 assert.equal(lead(S({shops:[registered]}),'key-e').action.room,'studio');
 assert.equal(lead(S({state:{x:4,y:.1,z:0},shops:[registered]})).prompt,null);
 assert.equal(lead(S({state:{x:-1,y:.1,z:0},shops:[registered]})).prompt,null);
 const unknown={...registered,name:'Not a real doorway',room:'invented',interactionId:null};assert.equal(lead(S({shops:[unknown]}),'key-e').action.type,'scenery.inspect');
});
test('current source real station, district, bazaar thresholds preserve legacy result',()=>{
 const sites=[...bazaarContexts.slice(0,5),...stationContexts.slice(0,5),...DISTRICTS];
 for(const site of sites){
  const data=DISTRICTS.includes(site)?{pads:[site]}:stationContexts.includes(site)?{stations:[site]}:{shops:[site]},s=S({state:{x:site.x,y:site.y??0,z:site.z,walking:true},...data});
  const old=nearContext(s.state,{npc:null,vehicles:[],shops:s.shops,stations:s.stations,pads:s.pads});assert.equal(lead(s).prompt?.kind,old?.kind);assert.equal(lead(s,'key-e').prompt?.value,old?.value);
 }
});
test('drone E is held height-up, space exact landing; landing display does not run exact probe',()=>{
 let queried=0;const s=S({rideMode:'drone',landingPreview:()=>{queried++;return null},npc:()=>{throw Error('no outdoor scan from drone')}});
 assert.equal(lead(s).prompt,null);assert.equal(queried,0);assert.equal(lead(s,'key-e').action.type,'input.height-up');assert.equal(lead(s,'key-e',{repeat:true}).action.type,'input.height-up');
 assert.equal(lead(s,'key-space').action.type,'landing.try-exact');assert.equal(queried,0);
 assert.equal(lead(s,'land-display').prompt.ready,false);assert.equal(queried,1);assert.equal(lead(s,'land-tap').action,null);
 const ready={...s,landingPreview:{kind:'roof',x:3,y:15,z:2}};assert.equal(lead(ready,'land-tap',{expectedKey:'land'}).action.type,'landing.try-exact');
});
test('walking Space is jump even next to a context; E and native inputs remain independent',()=>{const s=S({npc,shops:[door]});assert.equal(lead(s,'key-space').action.type,'body.jump');assert.equal(lead(s,'key-e').action.type,'room.enter');assert.equal(lead(s,'key-space',{repeat:true}).action,null);assert.equal(lead(s,'key-space',{nativeBlocked:true}).action,null);});
test('vehicle and boat E owner matches desktop/mobile, boat exit request still validated off dock',()=>{
 for(const mode of ['car','bike','cycle','jeep','dirtbike']){
  const s=S({rideMode:mode});assert.equal(lead(s).prompt,null);assert.equal(lead(s,'key-e').action.type,'ride.exit');assert.equal(lead(s,'key-space').action,null);assert.equal(lead(s,'key-e',{repeat:true}).action,null);
  const m={...s,mobile:true};assert.equal(lead(m).prompt.label,'Exit vehicle');assert.equal(lead(m,'context-tap').action.type,'ride.exit');
 }
 const boat=S({rideMode:'boat',boatDocked:false});assert.equal(lead(boat).prompt,null);assert.equal(lead(boat,'key-e').action.type,'boat.exit');assert.equal(lead(boat,'key-space').action.type,'boat.exit');assert.equal(lead(boat,'context-tap').action,null);
 const docked={...boat,boatDocked:true};assert.equal(lead(docked).prompt.label,'Dock / disembark');assert.equal(lead(docked,'context-tap').action.type,'boat.exit');
});
test('room venue exact E and tap owner, no outdoor candidate leak, no venue is quiet',()=>{
 const s=S({phase:'interior',rideMode:'walk',worldActive:false,roomActive:true,roomVenue:{id:'studio-screening-demo',label:'Talk to Design guide'},npc:()=>{throw Error('indoor should never scan street')}});
 assert.equal(lead(s).prompt.key,'room:studio-screening-demo');assert.equal(lead(s,'key-e').action.type,'room.venue');assert.equal(lead(s,'context-tap').action.value.id,'studio-screening-demo');assert.equal(lead(s,'key-space').action,null);
 assert.equal(lead({...s,roomVenue:null},'key-e').action,null);assert.equal(lead({...s,roomActive:false},'key-e').action,null);
});
test('landed Space returns via actual takeoff owner (including walking-return panel), free landing only has floating tap',()=>{
 const s=S({phase:'landed',worldActive:false,rideMode:'walk',walkingReturn:true});assert.equal(lead(s,'key-space').action.type,'landing.takeoff');assert.equal(lead(s,'land-display').prompt,null);assert.equal(lead(s,'land-tap').action,null);
 const roof={...s,rideMode:'drone',freeLanding:{kind:'roof',x:0,y:10,z:1}};assert.equal(lead(roof,'land-display').prompt.key,'takeoff');assert.equal(lead(roof,'land-tap').action.type,'landing.takeoff');
});
test('modal/hidden/native, transition and repeated input cannot trigger duplicate actions',()=>{
 let queries=0;const s=S({npc:()=>{queries++;return npc}});
 for(const q of [{modalOpen:true},{hidden:true},{worldActive:false},{phase:'loading'},{phase:'takingoff'},{phase:'autofly'},{phase:'metro'}])for(const intent of ['key-e','context-tap','key-space'])assert.equal(lead({...s,...q},intent).action,null);
 assert.equal(lead(s,'key-e',{nativeBlocked:true}).owner,'native');assert.equal(lead(s,'key-e',{repeat:true}).action,null);assert.equal(queries,0);
 assert.equal(lead(s,'key-f').action.mode,'drone');assert.equal(lead({...s,rideMode:'drone'},'key-f').action.mode,'walk');
 const none=lead(S(),'key-e');assert.equal(none.action.type,'walk.no-context');assert.equal(lead(S(),'context-tap').action,null);
});
test('fresh activation and optional prompt token: stale touch never opens a different target, blocked owner never falls through',()=>{
 let calls=[],s=S({shops:[door],npc});const adapter=createInteractionResolver(()=>s,{'room.enter':v=>{calls.push(v.name);return false;},'npc.talk':v=>calls.push(v.name)});
 let p=adapter.display().prompt;assert.equal(p.kind,'shop');s=S({npc});const stale=adapter.activate({intent:'context-tap',expectedKey:p.key});assert.equal(stale.reason,'stale-target');assert.equal(stale.executed,false);assert.deepEqual(calls,[]);
 assert.equal(adapter.activate({intent:'key-e'}).action.type,'npc.talk');assert.deepEqual(calls,['Harjit']);
 s=S({shops:[door],npc});p=adapter.display().prompt;const r=adapter.activate({intent:'context-tap',expectedKey:p.key});assert.equal(r.executed,true);assert.equal(r.outcome,false);assert.deepEqual(calls,['Harjit','CHAI CAFE']);
 assert.equal(contextIdentity('vehicle',{slot:{id:'v1'},pose:{x:1,z:2}}),contextIdentity('vehicle',{slot:{id:'v1'},pose:{x:99,z:2}}));
});
test('native input: textareas, video, links and focused buttons own native keyboard behaviour',()=>{
 const target=(kind)=>({closest:q=>q.includes(kind)?{kind}:null});
 for(const kind of ['input','textarea','video','select','a,','[contenteditable'])assert(nativeInputOwns({target:target(kind)}),kind);
 const button={},dom={closest:q=>q==='button'?button:null};assert(nativeInputOwns({target:dom},{space:true}));assert(!nativeInputOwns({target:dom},{space:true,landButton:button}));assert(!nativeInputOwns({target:dom}));
 assert(nativeInputOwns({target:{isContentEditable:true}}));
});

test('exact Sylvan shop threshold stays accessible beside a local pedestrian, otherwise talk remains available',()=>{
 const local={id:'sylvan-riverbank-town-shop-sylvan-inner-20',name:'Lunch counter',type:'scenery',x:1,z:0,y:.1,frontageFocus:true};
 assert.equal(lead(S({shops:[local],npc}),'key-e').action.type,'scenery.inspect');
 assert.equal(lead(S({shops:[{...local,frontageFocus:false}],npc}),'key-e').action.type,'npc.talk');
 assert.equal(lead(S({shops:[{...local,x:2}],npc}),'key-e').action.type,'npc.talk');
 assert.equal(lead(S({shops:[local,registered],npc}),'key-e').action.type,'room.enter');
});
