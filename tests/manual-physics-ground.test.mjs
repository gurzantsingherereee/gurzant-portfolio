import test from 'node:test';
import assert from 'node:assert/strict';
import {advanceGroundRide,groundShape} from '../assets/drone/manual-traffic.js';
const floor=(x,z,y)=>({y:0,kind:'road'}),base=(speed=5,yaw=0)=>({x:0,z:0,y:.1,yaw,groundSpeed:speed,groundKind:'road',vx:0,vz:0});
const road=()=>({distance:0,yaw:0,lane:{road:{kind:'arterial'}}});
const advance=(state,opts,now=1,input={forward:1})=>advanceGroundRide(state,input,.05,{surfaceAt:floor,nearestRoad:road,now,...opts});
const wall={id:'wall',kind:'building',minX:-2,maxX:2,minY:0,maxY:4,minZ:-3,maxZ:-2.4};
const fake=hit=>({sweep(req){return hit(req)}});
test('optional exact shape and foot reference; supporting deck and mountable kerb rejected, overhead and oriented rail retained',()=>{
 let calls=0;const support={kind:'transport-deck',minX:-3,maxX:3,minY:-.8,maxY:.06,minZ:-4,maxZ:4};
 const low={kind:'transport-median',minX:2,maxX:3,minY:0,maxY:.14,minZ:-4,maxZ:4};
 const overhead={kind:'transport-deck',minX:-3,maxX:3,minY:1.05,maxY:1.8,minZ:-4,maxZ:-3};
 const rail={kind:'transport-guardrail',minX:4,maxX:5.5,minY:0,maxY:1,minZ:-3,maxZ:3,groundYaw:.7,groundWidth:.14,groundLength:4};
 const car={id:'traffic-1',pose:{x:0,y:0,z:-6,yaw:Math.PI,velocity:2,visible:true},shape:groundShape('car')};
 const physics=fake(r=>{calls++;assert.deepEqual(r.shape,{kind:'box',width:2.15,height:1.55,depth:4.65,offsetY:.775});
  assert.equal(r.from.y,0);assert.equal(r.to.y,0);assert.equal(r.fromYaw,0);assert.equal(r.toYaw,0);assert(!r.boxes.includes(support));assert(!r.boxes.includes(low));assert(r.boxes.includes(overhead));assert(r.boxes.includes(rail));assert.equal(r.obstacles[0].source,car);assert.deepEqual(r.obstacles[0].position,{x:0,y:0,z:-6});return null;});
 const s=base();advance(s,{physics,staticBoxes:[support,low,overhead,rail],traffic:[car]});assert(calls>0);assert(s.z<0);assert(!s.rideCollision);
});
test('earliest wall contact, bounded forward rebound and callback geometry; cooldown suppresses duplicate damage and rebound',()=>{
 const s=base(),impacts=[],physics=fake(r=>({toi:.35,normal:{x:0,y:0,z:1},obstacle:r.boxes[0],kind:'building',id:'wall'}));
 advance(s,{physics,staticBoxes:[wall],onImpact:e=>impacts.push(e)},1);
 assert(s.rideCollision);assert(s.groundSpeed<0&&s.groundSpeed>=-1.05);assert(s.z<=0&&s.z>-.075);assert.equal(impacts.length,1);
 assert.equal(impacts[0].wall.bounds,wall);assert.equal(impacts[0].toi,.35);assert.equal(impacts[0].surface,'building');assert.equal(impacts[0].normal.z,1);assert(s.rideDamage.total>0);
 const damage=s.rideDamage.total;s.groundSpeed=5;advance(s,{physics,staticBoxes:[wall],onImpact:e=>impacts.push(e)},1.1);assert.equal(s.groundSpeed,0);assert.equal(s.rideDamage.total,damage);assert.equal(impacts.length,1);
 s.groundSpeed=5;advance(s,{physics,staticBoxes:[wall],onImpact:e=>impacts.push(e)},1.7);assert(s.rideDamage.total>damage);assert.equal(impacts.length,2);assert.equal(s.lastImpactAt,1.7);
});
test('backing into an obstacle rebounds in the forward direction',()=>{
 const s=base(-3),back={...wall,minZ:2.4,maxZ:3};
 advance(s,{physics:fake(r=>({toi:.4,normal:{x:0,y:0,z:-1},obstacle:r.boxes[0],kind:'building'})),staticBoxes:[back]},1,{forward:-1});assert(s.rideCollision);assert(s.groundSpeed>0&&s.groundSpeed<=1.05);
});
test('traffic object identity and actual both-car damage callback survive a substep cast',()=>{
 const car={id:'traffic-2',pose:{x:0,y:0,z:-4.8,yaw:Math.PI,velocity:2,visible:true},shape:groundShape('car')},s=base(),events=[];
 const physics=fake(req=>({toi:.1,normal:{x:0,y:0,z:1},obstacle:req.obstacles[0],id:car.id,kind:'vehicle'}));
 advance(s,{physics,traffic:[car],onImpact:e=>events.push(e)});assert(s.rideDamage.total>0);assert.equal(events[0].other,car);assert.equal(events[0].npcSide,'front');assert(events[0].impact>6);assert.equal(events[0].kind,'vehicle');assert(s.groundSpeed<0);
});
test('person tagged contact comes to a stop without body damage, impact callback, rebound or graphic response',()=>{
 const person={...wall,id:'person-1',kind:'person'},s=base(),events=[],rules=[];
 const physics=fake(r=>({toi:.4,normal:{x:0,y:0,z:1},obstacle:r.boxes[0],id:'person-1',kind:'person'}));
 advance(s,{physics,staticBoxes:[person],onImpact:e=>events.push(e),onRule:k=>rules.push(k)});
 assert(s.rideCollision);assert.equal(s.groundSpeed,0);assert(!s.rideDamage);assert.equal(events.length,0);assert(rules.includes('yield'));
 // A missing/non-ready adapter cannot reintroduce harm through tagged JS fallback.
 const fallback=base();advance(fallback,{physics:{},staticBoxes:[person],onImpact:e=>events.push(e)});assert(fallback.rideCollision);assert.equal(fallback.groundSpeed,0);assert(!fallback.rideDamage);assert.equal(events.length,0);
});
test('null cast retains exact legacy wall/no-overlap safety; grade and water remain physical wheel constraints',()=>{
 const s=base();advance(s,{physics:fake(()=>null),staticBoxes:[wall]});assert(s.rideCollision);assert(s.z>=-.075);
 let casts=0;const wet=base();advance(wet,{physics:fake(()=>{casts++;return null}),surfaceAt:()=>null});assert.equal(casts,0);assert.equal(wet.groundSpeed,0);
});

test('vertical contact retains its normal and stops without invented horizontal rebound',()=>{
 const s=base(),events=[];advance(s,{physics:fake(r=>({toi:.5,normal:{x:0,y:-1,z:0},obstacle:r.boxes[0],kind:'building'})),staticBoxes:[wall],onImpact:e=>events.push(e)});
 assert.equal(s.groundSpeed,0);assert.deepEqual(events[0].normal,{x:0,y:-1,z:0});
});
