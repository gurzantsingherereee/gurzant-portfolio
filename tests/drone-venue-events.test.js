import assert from 'node:assert/strict';
import test from 'node:test';
import {VENUE_EVENTS,venueForRoom,venueState,venueCollection,seeVenue,saveVenueBookmark,nearVenueContext} from '../assets/drone/venue-events.js';
import {roomForWalkEntrance} from '../assets/drone/walk-entrances.js';
import {nearContext} from '../assets/drone/pedestrian.js';
import {readProgress,saveProgress} from '../assets/drone/games.js';
test('Original optional venue events have distinct explicit IDs and refuse mismatched door props',()=>{
 assert.equal(new Set(VENUE_EVENTS.map(v=>v.id)).size,VENUE_EVENTS.length);
 for(const event of VENUE_EVENTS){assert.equal(venueForRoom(event.room,event.id),event);assert.equal(venueForRoom('house',event.id),null);assert(roomForWalkEntrance({room:event.room,x:3,z:-2,interactionId:event.id}))}
 assert.equal(venueForRoom('studio','unverified-venue'),null);assert.equal(roomForWalkEntrance({room:'invented-client',x:0,z:0}),null);
});
test('Seen and bookmarked remain separate; resume cannot invent visits, duplicate rewards, or unlock a required gate',()=>{
 const p={venues:{seen:['fake','bestor-hub-demo','bestor-hub-demo'],saved:['newatoms-identity','fake'],last:'unverified'}};
 assert.deepEqual(venueState(p),{seen:['bestor-hub-demo'],saved:[],last:'bestor-hub-demo'});
 assert(!seeVenue(p,'newatoms-identity',{resume:true}));assert(!saveVenueBookmark(p,'newatoms-identity'));
 assert(seeVenue(p,'studio-screening-demo'));assert(saveVenueBookmark(p,'studio-screening-demo'));assert(!saveVenueBookmark(p,'studio-screening-demo'));
 let raw='';const storage={getItem:()=>raw,setItem:(_,v)=>raw=v};assert(saveProgress(storage,p));const restored=readProgress(storage);
 assert.equal(venueCollection(restored).entries.length,2);assert.equal(venueState(restored).saved.length,1);assert(seeVenue(restored,'bestor-hub-demo',{resume:true}));assert.equal(venueState(restored).seen.length,2);assert.equal(venueState(restored).last,'bestor-hub-demo');
});
test('Nearby guide wins an incidental exhibit but must be truly within sight and reachable',()=>{
 const eye={x:0,z:0},forward={x:0,z:-1},guide={id:'g',kind:'guide',x:.2,z:-2.5},display={id:'d',kind:'display',x:0,z:-1};
 assert.equal(nearVenueContext(eye,forward,[display,guide]).id,'g');
 assert.equal(nearVenueContext(eye,forward,[display,{...guide,z:2.5}]).id,'d');
 assert.equal(nearVenueContext(eye,forward,[guide],()=>false),null);
 assert.equal(nearVenueContext(eye,forward,[{...guide,z:-3}]),null);
});
test('Real physical door at its threshold wins; named NPC wins incidental shops away from door',()=>{
 const s={x:0,z:0,y:0},npc={distance:3,name:'Real named resident'},shops=[{name:'Lamp',x:.3,z:0,y:0}];
 assert.equal(nearContext(s,{npc,shops,pads:[]}).kind,'npc');
 const door={id:'tech-park-bestor',x:2.2,z:0,y:0,room:'office-bestor',interactionId:'bestor-hub-demo',nx:-1,nz:0,name:'Product demo'};
 assert.equal(nearContext(s,{npc,shops:[...shops,door],pads:[]}).value.id,door.id);
 assert.equal(nearContext({...s,x:3.1},{npc,shops:[door],pads:[]}).kind,'npc','do not open through behind doorway');
 assert.equal(nearContext(s,{shops:[{...door,x:4.0}],pads:[]}),null,'not an area-wide portal');
});
