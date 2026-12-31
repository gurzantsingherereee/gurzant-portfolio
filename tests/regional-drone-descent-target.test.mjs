// Source-level contract tests for regional wrappers that are defined inside
// terrain builders. Extract their exact methods without constructing Three.js
// scenes, then supply deterministic terrain and sample owners. Collision and
// flight.advance below are the production imports, not replacements.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {advance} from '../assets/drone/flight.js';
import {resolveMovement,aabb} from '../assets/drone/collision.js';
import {continuousDroneMove} from '../assets/drone/physics-gameplay.js';

const names=["cedar-junction","country-corridor","east-reach-corridor","east-reach-village-layout","country-airfields","east-reach-farms","east-reach-industry","orchard-lane","orchard-ridge-village","sandstone-districts","woodland-hamlets","arcade-expressway"];
const groundOwners=new Set(['cedar-junction','country-corridor','east-reach-corridor','east-reach-village-layout','country-airfields','orchard-lane','orchard-ridge-village']);
const sampleGate=new Set(['sandstone-districts','woodland-hamlets','arcade-expressway','world-inline']);
const locationGate=new Set(['orchard-lane','orchard-ridge-village']);
function expression(source,anchor){
 const start=source.indexOf(anchor);assert(start>=0,anchor);
 const open=source.indexOf('{',start);assert(open>=0);
 let depth=1,end=open+1;
 for(;depth&&end<source.length;end++){if(source[end]==='{')depth++;if(source[end]==='}')depth--;}
 assert.equal(depth,0);return source.slice(start,end);
}
const source=name=>readFileSync(new URL('../assets/drone/'+name+'.js',import.meta.url),'utf8');
const fixtures=new Map(names.map(n=>[n,expression(source(n),'placeFlight(')]));
fixtures.set('world-inline',expression(source('world'),'extended.placeFlight=').replace('extended.placeFlight=',''));
function instantiate(name,{ground=-.35,road=null,active=true,baseFloor=-Infinity}={}){
 const base={placeFlight(p){return{...p,y:Math.max(p.y,baseFloor),height:Math.max(p.height??p.y,baseFloor)}}};
 const context={base,profile:base,heightAt:()=>ground,sample:()=>road,localSample:()=>road,develop:()=>active,inside:()=>active,S:{},originalFlight:base.placeFlight,highestRegionalSurface:()=>road,capitalRoadside:null,cedarFrontages:null};
 const body=name==='world-inline'?fixtures.get(name):'({'+fixtures.get(name)+'}).placeFlight';
 return new Function(...Object.keys(context),'return '+body)(...Object.values(context));
}
const craft=(y,height)=>({x:0,z:0,y,height,yaw:0,vx:0,vz:0,vy:0,roll:0,pitch:0});
for(const name of fixtures.keys())test(name+' preserves target unless actual surface clearance demands a higher floor',()=>{
 const useGround=groundOwners.has(name),gatedBySample=sampleGate.has(name);
 const cases=[
 {y:120,h:80,ground:-.35,road:null},
 {y:120,h:80,ground:6.67,road:{y:7}},
 {y:8,h:3,ground:6.67,road:{y:7}},
 {y:50,h:48,ground:60,road:{y:61}},
 {y:20,h:30,ground:0,road:null},
 {y:20,h:undefined,ground:0,road:null},
 {y:120,h:80,ground:0,road:{y:2},active:false},
 {y:120,h:80,ground:0,road:null,baseFloor:100},
 {y:120,h:80,ground:100,road:{y:101}},
 {y:120,h:100,ground:0,road:{y:3},clearance:5},
 ];
 for(const c of cases){
  const {y,h,ground,road,active=true,baseFloor=-Infinity,clearance=2.6}=c;
  const pass=(locationGate.has(name)&&!active)||(gatedBySample&&!road);
  const extra=pass?-Infinity:Math.max(useGround?ground+clearance:-Infinity,road?road.y+clearance:-Infinity);
  const f=instantiate(name,c),s=craft(y,h),out=f(s,clearance);
  assert.equal(out.y,Math.max(y,baseFloor,extra),JSON.stringify(c));
  assert.equal(out.height,Math.max(h??y,baseFloor,extra),JSON.stringify(c));
  assert.equal(s.y,y,'input geometry not mutated');assert.equal(s.height,h,'input target not mutated');
 }
});
test('actual flight advance accumulates uninterrupted held descents and ascents through layered placements',()=>{
 const names=['cedar-junction','country-corridor','east-reach-corridor','east-reach-village-layout','country-airfields','east-reach-farms','east-reach-industry'];
 const apply=names.map(name=>instantiate(name));
 const place=p=>apply.reduce((s,f)=>f(s),p);
 const limits={minX:-2000,maxX:2000,far:-2000,near:2000,low:2.6,high:1000};
 const step=(s,d,count)=>{for(let k=0;k<count;k++){advance(s,{height:d,climbRate:4},1/60,limits);Object.assign(s,place(s))}};
 const s=craft(120,120);step(s,-1,600);assert(Math.abs(s.height-80)<1e-8);assert(s.y>80&&s.y<81);
 step(s,0,120);assert(Math.abs(s.height-80)<1e-8);assert(Math.abs(s.y-80)<.001);
 step(s,1,300);assert(Math.abs(s.height-100)<1e-8);assert(s.y>99&&s.y<100);
 step(s,-1,2400);assert.equal(s.height,2.6);assert(Math.abs(s.y-2.6)<.001);
});
test('actual vertical collision can still reset requested altitude; empty occupancy cannot',()=>{
 const descending=craft(10,5),old=craft(10,10);descending.y=8;
 assert.equal(resolveMovement(descending,old,[],.49),false);assert.equal(descending.height,5);
 const blocked=craft(8,5);assert.equal(resolveMovement(blocked,old,[aabb(0,8,0,2,2,2)],.49),true);
 assert.equal(blocked.y,10);assert.equal(blocked.height,10);
 const sweep=craft(8,5),hit=continuousDroneMove(sweep,old,[],{sweep:()=>({toi:.5,normal:{x:0,y:1,z:0}})});
 assert(hit);assert(sweep.y>8&&sweep.y<10);assert.equal(sweep.height,sweep.y);
 const clear=craft(8,5);assert.equal(continuousDroneMove(clear,old,[],{sweep:()=>null}),null);assert.equal(clear.height,5);
});
