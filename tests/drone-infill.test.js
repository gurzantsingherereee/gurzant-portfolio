import test from 'node:test';import assert from 'node:assert/strict';
import {planInfillBuilding,INFILL_MODELS} from '../assets/drone/infill-layout.js';
import {DISTRICTS} from '../assets/drone/flight.js';
test('infill is dimension-constrained and faces actual road vector, with different district architectural palettes',()=>{const names=new Set();for(const d of DISTRICTS)for(let i=0;i<6;i++){const b=[d.x+12,d.z+10,9,11.5,10.5,0],road={x:b[0]+16,z:b[1]-3},p=planInfillBuilding(b,i,road);assert(p.w<=b[3]+.0001&&p.d<=b[4]+.0001);assert(p.scale>0&&p.h>=4);assert(Math.abs(p.yaw-Math.atan2(16,-3))<1e-6);assert(INFILL_MODELS[p.model]);names.add(p.model)}assert.equal(names.size,10)});
