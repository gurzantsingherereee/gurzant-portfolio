import test from 'node:test';import assert from 'node:assert/strict';
import {AIR_EVENT,createAirEventBus} from '../assets/drone/air-event-bus.js';
test('typed events reject unknown/invalid payload before subscribers run',()=>{
 const bus=createAirEventBus(),seen=[];bus.on(AIR_EVENT.ECONOMY_CHANGED,p=>seen.push(p));
 assert.throws(()=>bus.emit('anything',{}),/Unknown/);assert.throws(()=>bus.on('anything',()=>{}),/Unknown/);
 assert.throws(()=>bus.emit(AIR_EVENT.ECONOMY_CHANGED,{balance:-1,delta:5,reason:'test'}),/Invalid/);
 assert.throws(()=>bus.emit(AIR_EVENT.ECONOMY_CHANGED,{balance:4,delta:NaN,reason:'test'}),/Invalid/);assert.equal(seen.length,0);
 const event=bus.emit(AIR_EVENT.ECONOMY_CHANGED,{balance:5,delta:5,reason:'test'});assert.equal(event.sequence,1);assert(Object.isFrozen(event));assert(Object.isFrozen(event.payload));assert.equal(seen[0].balance,5);
});
test('registered extensions are validated; duplicate types do not redefine the contract',()=>{
 const bus=createAirEventBus({types:{'race.checkpoint':p=>Number.isInteger(p.index)&&p.index>=0}});
 assert(bus.hasType('race.checkpoint'));assert.throws(()=>bus.define('race.checkpoint',()=>true),/already defined/);
 assert.throws(()=>bus.define('not-valid',null),/required/);assert.throws(()=>bus.emit('race.checkpoint',{index:-1}),/Invalid/);
 const received=[];bus.on('race.checkpoint',p=>received.push(p.index));bus.emit('race.checkpoint',{index:0});assert.deepEqual(received,[0]);
});
test('nested delivery is FIFO, subscriber errors isolated and once listener disposes before callback',()=>{
 const log=[],errors=[],bus=createAirEventBus({onError:(e,event)=>errors.push([e.message,event.sequence])}),type=AIR_EVENT.WANTED_CHANGED;
 bus.on(type,p=>{log.push('first'+p.level);if(p.level===1)bus.emit(type,{level:2});});
 bus.on(type,p=>{log.push('once'+p.level);throw Error('deliberate listener test')},{once:true});
 bus.on(type,p=>log.push('last'+p.level));bus.emit(type,{level:1});
 assert.deepEqual(log,['first1','once1','last1','first2','last2']);assert.deepEqual(errors,[['deliberate listener test',1]]);assert.equal(bus.listenerCount(type),2);
});
test('scope removes only its own listeners across room exit; full exit releases all',()=>{
 const bus=createAirEventBus(),a=bus.scope('room'),b=bus.scope('mission'),type=AIR_EVENT.MISSION_CHANGED,log=[];
 a.on(type,()=>log.push('room'));b.on(type,()=>log.push('mission'));a.on(type,()=>log.push('once'),{once:true});
 bus.emit(type,{id:'poster',status:'active'});assert.deepEqual(log,['room','mission','once']);assert.equal(bus.listenerCount(),2);
 assert(a.dispose());assert.equal(a.dispose(),false);assert.equal(bus.listenerCount(),1);assert.throws(()=>a.on(type,()=>{}),/disposed/);assert.throws(()=>a.emit(type,{id:'poster',status:'active'}),/disposed/);
 bus.emit(type,{id:'poster',status:'done'});assert.deepEqual(log,['room','mission','once','mission']);
 assert(bus.dispose());assert(b.disposed);assert.equal(bus.listenerCount(),0);assert.equal(bus.dispose(),false);assert.throws(()=>bus.emit(type,{id:'poster',status:'done'}),/disposed/);
});
test('subscription removed mid-delivery does not receive stale callback',()=>{
 const bus=createAirEventBus(),type=AIR_EVENT.WANTED_CHANGED;let called=0,off;
 bus.on(type,()=>off());off=bus.on(type,()=>called++);bus.emit(type,{level:0});assert.equal(called,0);assert.equal(off(),false);
});
test('recursive event cascade is bounded with explicit diagnostic',()=>{
 const errors=[],bus=createAirEventBus({onError:e=>errors.push(e.message)}),type=AIR_EVENT.WANTED_CHANGED;let count=0;
 bus.on(type,()=>{count++;bus.emit(type,{level:0});});bus.emit(type,{level:0});assert.equal(count,1000);assert.match(errors[0],/exceeded/);
 bus.dispose();
});
