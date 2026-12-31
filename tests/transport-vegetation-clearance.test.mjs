import {test} from 'node:test';
import assert from 'node:assert/strict';
import {regionalTransportVegetationClear} from '../assets/drone/transport-vegetation-clearance.js';
test('all deterministic slot types respect scaled crowns, trunks and actual road/rail reservation',()=>{
 const profile={continentalRoadNear:(x,z,r=0)=>Math.abs(z)<=4+r,roadAt:(x,z)=>Math.abs(z)<4?{kind:'road',y:0}:null,capitalDevelopmentNear:(x,z,r=0)=>Math.abs(z-35)<5+r,waterAt:(x,z,r=0)=>x<-20-r};
 for(const kind of ['pine','fir','broadleaf']){assert(!regionalTransportVegetationClear(profile,{x:1,z:4.2,kind,scale:1.8}));assert(!regionalTransportVegetationClear(profile,{x:2,z:35,kind,scale:1}));assert(regionalTransportVegetationClear(profile,{x:2,z:17,kind,scale:1}));}
 assert(!regionalTransportVegetationClear(profile,{x:-30,z:17,kind:'broadleaf',scale:1}));
});
test('legacy exact-point road samplers cannot hide a trunk-edge overlap',()=>{
 const profile={roadAt:(x,z)=>Math.abs(z)<4?{kind:'road',y:0}:null};
 assert(!regionalTransportVegetationClear(profile,{x:0,z:4.18,kind:'pine',scale:1}));
 assert(regionalTransportVegetationClear(profile,{x:0,z:17,kind:'pine',scale:1}));
});
