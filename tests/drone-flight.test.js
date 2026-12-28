import test from 'node:test';
import assert from 'node:assert/strict';
import { PAD, LIMITS, freshFlight, advance, canLand } from '../assets/drone/flight.js';
test('flight remains inside the map and height range', () => {
 const s=freshFlight();
 for(let i=0;i<1200;i++) advance(s,{x:1,z:-1,height:1},1/60);
 assert.equal(s.x,LIMITS.x);assert.equal(s.z,LIMITS.far);assert.equal(s.height,LIMITS.high);
 for(let i=0;i<1200;i++) advance(s,{x:-1,z:1,height:-1},1/60);
 assert.equal(s.x,-LIMITS.x);assert.equal(s.z,LIMITS.near);assert.equal(s.height,LIMITS.low);
});
test('landing requires proximity to the Food pad', () => {
 assert(canLand({x:PAD.x,z:PAD.z}));assert(!canLand(freshFlight()));
});
test('velocity eases toward input and settles after input stops', () => {
 const s=freshFlight();advance(s,{x:1,z:0,height:0},1/60);
 assert(s.vx>0 && s.vx<8.8);
 for(let i=0;i<180;i++)advance(s,{x:0,z:0,height:0},1/60);
 assert(Math.abs(s.vx)<1e-4);
});
