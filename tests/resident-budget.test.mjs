import assert from 'node:assert/strict';
import {test} from 'node:test';
import {selectVisibleResidents} from '../assets/drone/resident-budget.js';
const p=Array.from({length:45},(_,i)=>({id:'p'+i,distance:i,ambient:i%5!==0,eligible:true}));
test('Near characters prioritized with explicit low/high caps and distance',()=>{const low=selectVisibleResidents(p,{radius:43,max:10});assert.equal(low.size,10);for(let i=0;i<=7;i++)assert(low.has('p'+i));const high=selectVisibleResidents(p,{radius:55,max:28});assert.equal(high.size,28);assert(high.has('p0'));});
test('Above-ground height turns off ground actors while camera frustum excludes distant behind-player actors',()=>{assert.equal(selectVisibleResidents(p,{heightAboveGround:28.1,maxHeight:28}).size,0);const set=selectVisibleResidents(p,{max:3,radius:43,inView:n=>n.id==='p30'});assert.deepEqual([...set],['p0','p1','p2']);assert.deepEqual([...selectVisibleResidents([{id:'behind',distance:20},{id:'visible',distance:24}],{inView:n=>n.id==='visible'})],['visible'])});
