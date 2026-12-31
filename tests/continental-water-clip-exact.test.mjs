import test from 'node:test';
import assert from 'node:assert/strict';
import {clipContinentalWaterTriangle} from '../assets/drone/planning/continental-terrain.js';

const E=2600,L=-.35+.02;
const mix=(a,b,t)=>a+(b-a)*t;
const interp=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),level:mix(a.level,b.level,t),height:mix(a.height,b.height,t),distance:mix(a.distance,b.distance,t),kind:a.kind||b.kind});
function clip(poly,value){const out=[];if(!poly.length)return out;let a=poly.at(-1),da=value(a);for(const b of poly){const db=value(b);if((da>=0)!==(db>=0))out.push(interp(a,b,da/(da-db)));if(db>=0)out.push(b);a=b;da=db;}return out;}
// Independent exact old algorithm (including order, boundary inequalities,
// duplicate vertices and interpolated metadata).
function previous(tri){
 const wet=clip(tri,p=>p.level-p.height);if(wet.length<3)return [];
 const inner=clip(clip(clip(clip(wet,p=>p.x+E),p=>E-p.x),p=>p.z+E),p=>E-p.z),raised=clip(inner,p=>p.level-L);
 const mid=clip(clip(wet,p=>p.x+E),p=>E-p.x);
 return [clip(wet,p=>-E-p.x),clip(wet,p=>p.x-E),clip(mid,p=>-E-p.z),clip(mid,p=>p.z-E),raised].filter(p=>p.length>=3);
}
function vertex(x,z,level,height,i=0){return{x,z,level,height,distance:i+.123,kind:i%2?'river':'sea'};}
test('exact retained water polygon order, vertices and metadata across all edges and raised levels',()=>{
 let seed=2197;const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(next()*a.length)];
 const offsets=[-14,-1e-7,-1e-12,0,1e-12,1e-7,14],levels=[-.35,L-1e-12,L,L+1e-12,.65,10];
 let checked=0;
 const check=tri=>{const actual=clipContinentalWaterTriangle(tri),expected=previous(tri);assert.deepEqual(actual,expected,JSON.stringify(tri));checked++;};
 // Regression: an entirely southern/northern triangle straddles x=2600
 // and must be split between original east and middle strip, not emitted whole.
 for(const side of [-1,1])for(const z of [-3000,3000])check([vertex(side*(E-1e-12),z,-.35,-.8),vertex(side*(E+14),z,-.35,-.5),vertex(side*(E+14),z+14,-.35,1)]);
 for(let n=0;n<30000;n++){
  const region=n%6,x=region===0?next()*4000-2000:region===1?pick([-4000,4000]):region===2?pick([-E,E])+pick(offsets):region===3?pick([-E,E])+pick(offsets):region===4?next()*5600000-2800000:next()*9000-4500;
  const z=region===0?next()*4000-2000:region===1?pick([-4000,4000]):region===2?pick([-E,E])+pick(offsets):region===3?pick([-3000,3000]):region===4?next()*5600000-2800000:next()*9000-4500;
  const tri=Array.from({length:3},(_,i)=>{const level=region===0?pick([-.35,L-1e-7,L-2e-7]):pick(levels);return vertex(x+pick(offsets),z+pick(offsets),level,level+pick([-.8,0,.4,-1e-12,1e-12]),i);});
  if(tri.some(p=>p.height<p.level))check(tri);
 }
 // Unexpected nonfinite or extreme values keep original clipping behaviour.
 for(const value of [NaN,Infinity,-Infinity,1e308,-1e308])for(const prop of ['x','z','height','level']){
  const tri=[vertex(2800,3000,-.35,-2),vertex(2814,3000,-.35,-2,1),vertex(2800,3014,-.35,-2,2)];tri[1][prop]=value;check(tri);
 }
 assert(checked>18000);console.log({checked});
});
