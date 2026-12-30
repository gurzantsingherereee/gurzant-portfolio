import assert from 'node:assert/strict';
import test from 'node:test';
import {advanceWalk,pedestrianClear} from '../assets/drone/pedestrian.js';
import {beginBodyAction,tickBodyAction,clearBodyAction} from '../assets/drone/player-body-actions.js';
const player=(over={})=>({x:0,y:.025,z:0,yaw:0,vx:0,vz:0,...over});
const floor=(x,z)=>({y:0,kind:'ground',terrainEdge:true});
const box=(minX,maxX,minZ,maxZ,minY,maxY)=>({minX,maxX,minZ,maxZ,minY,maxY});
test('actual moving jump integrates feet height and lands; repeat cannot restart midair',()=>{
 for(const dt of [1/60,1/30,.13]){
  const s=player();assert(beginBodyAction(s,'jump',0,[],floor));let highest=s.y,landed=false,raised=0;
  for(let i=0;i<90;i++){tickBodyAction(s,i*dt,true);if(s.walkAir)assert.equal(beginBodyAction(s,'jump',i*dt,[],floor),false);advanceWalk(s,{forward:1,sprint:true},dt,[],floor);highest=Math.max(highest,s.y);if(s.walkAir)raised++;else{landed=true;break;}}
  assert(landed&&raised>1);assert(highest>.59&&highest<.70,JSON.stringify({dt,highest}));assert(s.z<-1.1);assert.equal(s.y,.025);assert(!s.bodyAction);assert(!s.walkAir);
  const before=s.z;advanceWalk(s,{forward:1},dt,[],floor);assert(s.z<before);
 }
});
test('road shoulder step and low dry edge drop work without falling through surface',()=>{
 const shoulder=(_x,z)=>({y:z<-.3?0:.5,kind:z<-.3?'ground':'road',terrainEdge:true});
 const s=player({y:.525});for(let i=0;i<100;i++)advanceWalk(s,{forward:1},1/60,[],shoulder);assert(s.z<-2&&Math.abs(s.y-.025)<1e-9);
 s.yaw=Math.PI;for(let i=0;i<150;i++)advanceWalk(s,{forward:1},1/60,[],shoulder);assert(s.z>.3&&Math.abs(s.y-.525)<1e-9);
 const drop=(_x,z)=>({y:z<-.30?0:1.2,kind:z<-.3?'ground':'raised road'});
 const q=player({y:1.225});let airborne=false;for(let i=0;i<160;i++){advanceWalk(q,{forward:1},1/60,[],drop);airborne ||= !!q.walkAir;assert(q.y>=.025-1e-8);}assert(airborne&&q.z<-3&&Math.abs(q.y-.025)<1e-9&&!q.walkAir);
});
test('real jump cannot tunnel through walls, ceiling or unsupported wet terrain',()=>{
 const tall=box(-1,1,-1.60,-1.25,0,3),s=player();assert(beginBodyAction(s,'jump',0,[tall],floor));for(let i=0;i<30;i++){advanceWalk(s,{forward:1,sprint:true},.13,[tall],floor);assert(pedestrianClear(s,[tall]));}assert(s.z>-1.25);
 const lowCeiling=box(-1,1,-1,1,1.93,2.5);assert(!beginBodyAction(player(),'jump',0,[lowCeiling],floor));
 const highCeiling=box(-1,1,-1,1,2.12,2.5),q=player();assert(beginBodyAction(q,'jump',0,[highCeiling],floor));let peak=q.y;for(let i=0;i<30;i++){advanceWalk(q,{},.05,[highCeiling],floor);peak=Math.max(peak,q.y);assert(pedestrianClear(q,[highCeiling]));}assert(peak<.41);assert.equal(q.y,.025);
 const water=(_x,z)=>z<-.35?null:floor(),w=player();assert(beginBodyAction(w,'jump',0,[],water));for(let i=0;i<60;i++)advanceWalk(w,{forward:1},1/30,[],water);assert(w.z>=-.35&&w.y>=.025);
 const cliff=(_x,z)=>({y:z<-.35?-20:0,kind:'ground'}),c=player();for(let i=0;i<60;i++)advanceWalk(c,{forward:1},1/30,[],cliff);assert(c.z>=-.35&&c.y===.025);
});
test('clear jump on ride/reset or mode exit never leaves stale vertical state',()=>{
 const s=player();assert(beginBodyAction(s,'jump',0,[],floor));advanceWalk(s,{},1/30,[],floor);clearBodyAction(s);assert(!s.bodyAction&&!s.walkAir);
});
