import assert from 'node:assert/strict';
import test from 'node:test';
import {advanceWalk,WALK_SPEED,WALK_SPRINT_SPEED} from '../assets/drone/pedestrian.js';
import {RUN_SPEED} from '../assets/drone/player-run-gait.js';
import {walkBodyFacing,animateResidentTravel} from '../assets/drone/character-motion.js';
const player=()=>({x:0,y:.025,z:0,yaw:0,vx:0,vz:0}),floor=()=>({y:0,kind:'ground'});
test('actual accepted ordinary walking remains below real run gait threshold; Shift reaches 4.5m/s',()=>{
 for(const dt of [1/60,1/30,.13]){
  const s=player();for(let t=0;t<3;t+=dt)advanceWalk(s,{forward:1},dt,[],floor);
  assert(Math.abs(Math.hypot(s.vx,s.vz)-WALK_SPEED)<.001);assert(WALK_SPEED<RUN_SPEED-.2);assert(WALK_SPEED/.95<=1.8);
  for(let t=0;t<3;t+=dt)advanceWalk(s,{forward:1,sprint:true},dt,[],floor);
  assert(Math.abs(Math.hypot(s.vx,s.vz)-WALK_SPRINT_SPEED)<.001);assert.equal(WALK_SPRINT_SPEED,4.5);
 }
});
test('rendered own-body faces actual backwards or strafe movement; stop holds heading; idle control turn works',()=>{
 const s=player();let f=walkBodyFacing(s,null,1/60);
 for(let i=0;i<70;i++){advanceWalk(s,{forward:-1},1/60,[],floor);f=walkBodyFacing(s,f,1/60)}
 assert(Math.cos(f.yaw)<-.99);assert.equal(s.yaw,0);
 for(let i=0;i<90;i++){advanceWalk(s,{strafe:1},1/60,[],floor);f=walkBodyFacing(s,f,1/60)}
 assert(Math.sin(f.yaw)<-.99);assert.equal(s.yaw,0);
 s.vx=s.vz=0;const held=walkBodyFacing(s,f,1/60);assert.equal(held.yaw,f.yaw);
 s.yaw+=.3;const turned=walkBodyFacing(s,held,1/60);assert(Math.abs(turned.yaw-held.yaw-.3)<1e-8);
});
test('NPC pose follows measured movement rather than clamped navigation time; identical timestamp never retoggles idle',()=>{
 const calls=[],obj={position:{x:0,z:0},userData:{character:{animate:(t,s)=>calls.push([t,s])}}};
 animateResidentTravel(obj,0,.83);obj.position.z-=.83*.12;
 assert(Math.abs(animateResidentTravel(obj,.2,.83)-.498)<1e-9);assert.equal(calls.length,2);
 animateResidentTravel(obj,.2,0);assert.equal(calls.length,2,'same-frame duplicate update must not stop the visible gait');
 obj.position.z-=.83/60;assert(Math.abs(animateResidentTravel(obj,.2+1/60,.83)-.83)<1e-9);
 animateResidentTravel(obj,.25,.83);assert.equal(calls.at(-1)[1],0,'blocked root must not moonwalk');
 obj.position.x=100;assert.equal(animateResidentTravel(obj,.3,.83),.83,'new chunk position is not a stride');
 assert.equal(animateResidentTravel(obj,.35,0),0);assert.equal(calls.at(-1)[1],0);
});
