import test from 'node:test';import fs from 'node:fs';import assert from 'node:assert/strict';
import {advanceGroundRide,groundShape} from '../assets/drone/manual-traffic.js';
import {createRapierCollisionAdapter} from '../assets/drone/rapier-collision.js';
const shape={kind:'box',width:2.15,height:1.55,depth:4.65,offsetY:.775},road=()=>({y:0,kind:'road'}),
 base=(speed=0)=>({x:0,y:.1,z:0,yaw:0,groundSpeed:speed,groundKind:'road',vx:0,vz:0}),nearestRoad=()=>({distance:0,yaw:0,lane:{road:{kind:'arterial'}}});
const run=async f=>{const p=await createRapierCollisionAdapter();try{return await f(p)}finally{p.dispose()}};
function step(s,p,input,opts,now){return advanceGroundRide(s,input,1/30,{surfaceAt:road,nearestRoad,physics:p,now,...opts})}
function toContact(s,p,opts){for(let i=0;i<300;i++){step(s,p,{forward:1},opts,i/30);if(s.rideCollision)return i/30;}throw Error('no actual contact')}
const groundPos=s=>({x:s.x,y:s.y-.1,z:s.z});
test('actual Rapier swept contact with thin wall, bounded rebound, no overlap and backing away',()=>run(p=>{
 const s=base(),wall={id:'thin-wall',kind:'building',minX:-3,maxX:3,minY:0,maxY:3,minZ:-6.05,maxZ:-6},events=[],opts={staticBoxes:[wall],onImpact:e=>events.push(e)};
 const t=toContact(s,p,opts);assert(p.stats.shapeCasts>0&&events.length===1);assert(s.rideDamage.total>0&&s.groundSpeed<0&&s.groundSpeed>=-1.05);assert(s.z>-6+shape.depth/2);assert.equal(p.overlap({position:groundPos(s),shape,boxes:[wall],yaw:s.yaw}),null);
 assert(events[0].normal.z>.99&&events[0].kind==='building'&&events[0].toi<=1);
 const z=s.z;for(let i=1;i<=20;i++)step(s,p,{forward:-1},opts,t+i/30);assert(s.z>z+.2,'vehicle backs away from actual contact');assert.equal(events.length,1);
 console.log('Rapier actual wall',JSON.stringify({contactTime:t,impact:events[0].impact,reboundCleared:s.z-z,casts:p.stats.shapeCasts}));
}));
test('same Rapier controller stops before real tagged person, no body damage or collision response emitted',()=>run(p=>{
 const person={id:'walker-1',kind:'person',minX:-.225,maxX:.225,minY:0,maxY:1.7,minZ:-6.2,maxZ:-5.8},s=base(),events=[],rules=[];
 toContact(s,p,{staticBoxes:[person],onImpact:e=>events.push(e),onRule:k=>rules.push(k)});assert.equal(s.groundSpeed,0);assert.equal(s.rideDamage,undefined);assert.equal(events.length,0);assert(rules.includes('yield'));assert.equal(p.overlap({position:groundPos(s),shape,boxes:[person],yaw:s.yaw}),null);
}));
test('actual two-car OBB cast reports real other identity and both-car direction, elevated traffic & supporting decks do not block',()=>run(p=>{
 const v={id:'traffic-1',shape:groundShape('car'),pose:{x:0,y:0,z:-9,yaw:Math.PI,visible:true,velocity:2}},s=base(),events=[];
 toContact(s,p,{traffic:[v],onImpact:e=>events.push(e)});assert(s.rideDamage.total>0);assert.equal(events[0].other,v);assert.equal(events[0].npcSide,'front');assert(events[0].normal.z>.99&&s.groundSpeed<0);
 const support={kind:'transport-deck',id:'ground-support',minX:-4,maxX:4,minY:-1,maxY:0,minZ:-20,maxZ:2},upper={...v,pose:{...v.pose,y:6.5}};
 const fresh=base();for(let i=0;i<150;i++)step(fresh,p,{forward:1},{traffic:[upper],staticBoxes:[support]},i/30);assert(fresh.z<-9&&!fresh.rideCollision&&!fresh.rideDamage);
}));
test('surveyed rotated building corner: actual Rapier confirms legal route through empty AABB corner but blocks the real wall',()=>run(p=>{
 const theta=Math.PI/4,cs=Math.cos(theta),sn=Math.sin(theta);
 const corners=[[-.5,-4],[.5,-4],[.5,4],[-.5,4]].map(([x,z])=>({x:x*cs+z*sn,z:-8-x*sn+z*cs}));
 const box={kind:'building',id:'surveyed-rotated-lot',minX:Math.min(...corners.map(c=>c.x)),maxX:Math.max(...corners.map(c=>c.x)),minZ:Math.min(...corners.map(c=>c.z)),maxZ:Math.max(...corners.map(c=>c.z)),minY:0,maxY:8,corners};
 const s={...base(2),x:3.6,z:-9.6},legacy={...s};assert.equal(p.overlap({position:groundPos(s),shape,boxes:[box],yaw:0}),null);
 step(legacy,null,{forward:1},{staticBoxes:[box]},0);assert(legacy.rideCollision,'fixture must actually reproduce legacy false AABB block');
 for(let i=0;i<30;i++){step(s,p,{forward:1},{staticBoxes:[box]},i/30);assert(!s.rideCollision);assert.equal(p.overlap({position:groundPos(s),shape,boxes:[box],yaw:s.yaw}),null);}
 assert(s.z<-11.5,'actual vehicle traversed clear corner');
 const wallCar={...base(),x:0,z:-.5};toContact(wallCar,p,{staticBoxes:[box]});assert(wallCar.rideDamage.total>0);assert.equal(p.overlap({position:groundPos(wallCar),shape,boxes:[box],yaw:wallCar.yaw}),null);
 // Non-building kind may not be waived even when the surveyed corners would
 // be clear; the old protective transport/person rule remains authoritative.
 const tagged={...base(2),x:3.6,z:-9.6};step(tagged,p,{forward:1},{staticBoxes:[{...box,kind:'person'}]},0);assert(tagged.rideCollision&&!tagged.rideDamage);
 // If the overlap verifier is missing or errors, retain the conservative block.
 const err={...base(2),x:3.6,z:-9.6};step(err,{engine:'rapier3d',sweep:()=>null,overlap:()=>{throw Error('unavailable verifier')}},{forward:1},{staticBoxes:[box]},0);assert(err.rideCollision);
}));

test('real V5 surveyed Downtown tower lot corner uses original footprint, not its wider AABB',()=>run(p=>{
 const data=JSON.parse(fs.readFileSync(new URL('../assets/drone/planning/organic-architecture-data.json',import.meta.url))),original=data.colliders.find(c=>c.id.includes('tower-downtown-east-inner')),lot=data.lots.find(l=>l.id===original.id),box={...original,kind:'building',corners:lot.corners};
 assert.equal(box.corners.length,4);const y=box.minY,s={...base(2),x:box.maxX+.15,z:box.maxZ+1.9,y:y+.1},legacy={...s},opts={staticBoxes:[box],surfaceAt:()=>({y,kind:'road'})};
 assert.equal(p.overlap({position:groundPos(s),shape,boxes:[box],yaw:0}),null);
 step(legacy,null,{forward:1},opts,0);assert(legacy.rideCollision);
 step(s,p,{forward:1},opts,0);assert(!s.rideCollision&&s.z<legacy.z&&p.overlap({position:groundPos(s),shape,boxes:[box],yaw:0})===null);
 console.log('Original surveyed rotated tower geometry',box.id);
}));
