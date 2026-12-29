import test from 'node:test';
import assert from 'node:assert/strict';
import {protectFlightCamera} from '../assets/drone/camera-safety.js';
import {groundRideCameraPose} from '../assets/drone/physics-gameplay.js';
import {cameraPose} from '../assets/drone/flight.js';
import {walkCameraPose} from '../assets/drone/pedestrian.js';
import {cameraSmoothing} from '../assets/drone/camera-profiles.js';
import {segmentHit} from '../assets/drone/collision.js';
const delta=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const pose=(s,mode,index)=>mode==='drone'?cameraPose(s,index):mode==='walk'?walkCameraPose(s,index):groundRideCameraPose(s,mode,index);
test('safe local First Person to Follow transition eases out without reach-snap at 30/60 Hz',()=>{
 for(const mode of ['drone','walk','car','bike','cycle','boat'])for(const hz of [30,60]){
  const state={x:0,y:10,z:0,yaw:0},old=pose(state,mode,2),wanted=pose(state,mode,0);let prev=old,max=0,first=null;
  for(let i=0;i<hz/2;i++){
   const p=protectFlightCamera({state,wanted:wanted.position,target:wanted.target,mode,previous:prev.position,previousTarget:prev.target,smooth:cameraSmoothing(1/hz,{transitioning:true}),floorAt:()=>0,manualLook:false,transitioning:true});
   assert(p.position.every(Number.isFinite)&&p.target.every(Number.isFinite));
   max=Math.max(max,delta(p.position,prev.position));if(first===null){first=p;assert(p.hideOwn,'hide intersecting owned model during initial pullback')}
   prev=p;
  }
  assert(max<1.35,mode+' oversized single frame camera jump '+max);
  assert(delta(prev.position,wanted.position)<.5,mode+' did not settle near target in .5s');
 }
});
test('transitioning never bypasses actual wall or near-plane safety',()=>{
 const state={x:0,y:10,z:0,yaw:0},prev=pose(state,'car',2),want=pose(state,'car',0),wall={minX:-3,maxX:3,minY:0,maxY:30,minZ:1.2,maxZ:2.2};
 let p=prev;
 for(let i=0;i<30;i++){
  p=protectFlightCamera({state,wanted:want.position,target:want.target,mode:'car',previous:p.position,previousTarget:p.target,smooth:cameraSmoothing(1/60,{transitioning:true}),floorAt:()=>0,boxes:[wall],manualLook:false,transitioning:true});
  assert.equal(segmentHit(p.position,p.position,wall,.39),null,'eye remains outside wall');
  assert(p.position[2]<wall.minZ-.39,'never snaps behind wall');
 }
});
