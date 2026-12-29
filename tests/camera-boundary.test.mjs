import test from 'node:test';
import assert from 'node:assert/strict';
import {cameraSegmentHit,protectFlightCamera} from '../assets/drone/camera-safety.js';
import {segmentHit} from '../assets/drone/collision.js';
const wall={minX:-8,maxX:0,minY:0,maxY:10,minZ:-10,maxZ:10};
test('padded face contact permits outward and tangential camera rays; blocks entry',()=>{
 const a=[.4,1.65,0];
 assert.equal(segmentHit(a,[4,1.65,0],wall,.4),0,'movement retains inclusive contact');
 assert.equal(cameraSegmentHit(a,[4,1.65,0],wall),null);
 assert.equal(cameraSegmentHit(a,[.4,1.65,4],wall),null);
 assert(cameraSegmentHit(a,[-4,1.65,0],wall)<1e-6);
 assert(cameraSegmentHit([2,1.65,0],[-4,1.65,0],wall)>.25);
 assert.equal(cameraSegmentHit([.4,1.65,10.4],[.4,1.65,0],wall),null);
 assert(cameraSegmentHit([.4,1.65,10.4],[-1,1.65,8],wall)<1e-6);
});
test('fallback camera chooses a genuine view when looking at a padded wall',()=>{
 for(const mode of ['walk','car','bike','cycle','drone','boat']) for(const firstPerson of [false,true]) {
  const state={x:.4,y:0,z:0,yaw:-Math.PI/2};
  const wanted=firstPerson?[.4,1.65,0]:[4,2.75,0];
  const p=protectFlightCamera({state,wanted,target:[-4,1.15,0],boxes:[wall],floorAt:()=>0,mode,firstPerson,manualLook:false});
  assert(p.position.every(Number.isFinite)&&p.target.every(Number.isFinite),mode);
  const distance=Math.hypot(...p.target.map((v,i)=>v-p.position[i]));
  const probe=p.target.map((v,i)=>p.position[i]+(v-p.position[i])*Math.min(1,1.25/distance));
  assert.equal(cameraSegmentHit(p.position,probe,wall),null,mode+' blocked near view '+JSON.stringify(p));
 }
});
