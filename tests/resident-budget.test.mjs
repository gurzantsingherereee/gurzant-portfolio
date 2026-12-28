import assert from 'node:assert/strict';
import {test} from 'node:test';
import {selectVisibleResidents} from '../assets/drone/resident-budget.js';
const p=Array.from({length:45},(_,i)=>({id:'p'+i,distance:i,ambient:i%5!==0,eligible:true}));
test('Near characters prioritized with explicit low/high caps and distance',()=>{const low=selectVisibleResidents(p,{radius:43,max:10});assert.equal(low.size,10);for(let i=0;i<=7;i++)assert(low.has('p'+i));const high=selectVisibleResidents(p,{radius:55,max:28});assert.equal(high.size,28);assert(high.has('p0'));});
test('Above-ground height turns off ground actors while camera frustum excludes distant behind-player actors',()=>{assert.equal(selectVisibleResidents(p,{heightAboveGround:28.1,maxHeight:28}).size,0);const set=selectVisibleResidents(p,{max:3,radius:43,inView:n=>n.id==='p30'});assert.deepEqual([...set],['p0','p1','p2']);assert.deepEqual([...selectVisibleResidents([{id:'behind',distance:20},{id:'visible',distance:24}],{inView:n=>n.id==='visible'})],['visible'])});
import {characterMotion,presentCharacter,planCharacter,duePose,residentPoseRate} from '../assets/drone/character-motion.js';
test('AI can check a route at 6 Hz while close poses update 18/24 Hz, far stays at 6 Hz',()=>{
 for(const [real,d,lite,expected] of [[true,3,true,18],[true,4,false,24],[true,14,false,12],[false,3,false,6],[true,32,true,6]]){
  const m=characterMotion();let count=0;for(let i=0;i<120;i++)if(duePose(m,i/120,residentPoseRate(real,d,lite)))count++;assert.equal(count,expected)
 }
});
test('Visual position stays on its short accepted segment and headings cross ±π by the shortest route',()=>{
 const o={position:{x:5,y:2,z:8,set(x,y,z){Object.assign(this,{x,y,z})}},rotation:{y:Math.PI-.1}},m=characterMotion();
 planCharacter(o,m,0,5.12,2.04,8.1,-Math.PI+.1,.17);presentCharacter(o,m,.085);assert(Math.abs(o.position.x-5.06)<1e-8);assert(Math.abs(o.rotation.y-Math.PI)<1e-7);
 presentCharacter(o,m,4);assert.equal(o.position.x,5.12);assert.equal(m.duration,0)
});
test('Walking keeps nearby residents warm when turning the camera, still within the existing hard cap',()=>{
 const candidates=[{id:'named',ambient:false,distance:10},{id:'turning',ambient:true,distance:15,wasVisible:true},{id:'far',ambient:true,distance:36},{id:'new',ambient:true,distance:15}];
 const set=selectVisibleResidents(candidates,{max:2,walking:true,inView:()=>false});assert.deepEqual([...set],['named','turning']);
 assert.equal(selectVisibleResidents(candidates,{max:2,walking:false,heightAboveGround:51,maxHeight:28}).size,0)
});
