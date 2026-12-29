import test from 'node:test';import assert from 'node:assert/strict';import {cycleSample,createDayCycle,DAY_CYCLE_SECONDS} from '../assets/drone/day-cycle.js';
test('20 minute cycle starts golden sunset, transitions smoothly, wraps',()=>{
 assert.equal(DAY_CYCLE_SECONDS,1200);
 assert.deepEqual(cycleSample(0),{from:'sunset',to:'night',mix:0,preset:'sunset'});
 assert.equal(cycleSample(300).mix,0);assert.equal(cycleSample(350).mix,.5);
 assert.equal(cycleSample(350).preset,'night');assert.equal(cycleSample(400).preset,'night');
 assert.equal(cycleSample(800).preset,'day');assert.equal(cycleSample(1199.99).preset,'sunset');assert.equal(cycleSample(1200).preset,'sunset');
 assert.ok(cycleSample(399.999).mix>.999);assert.ok(cycleSample(300.001).mix<.001);
});
test('manual presets are exact; paused and invalid time cannot advance cycle',()=>{
 const c=createDayCycle();assert.equal(c.sample().preset,'sunset');assert.equal(c.tick(1),null);c.set('night');assert.equal(c.sample().preset,'night');
 c.set('cycle');assert.equal(c.sample().preset,'sunset');c.tick(1);const before=c.seconds;assert.equal(c.tick(250,false),null);assert.equal(c.seconds,before);c.tick(NaN);assert.equal(c.seconds,before);c.tick(250);assert.equal(c.seconds,before+1);c.set('day');assert.equal(c.sample().preset,'day');c.set('cycle');assert.equal(c.seconds,0);
});
