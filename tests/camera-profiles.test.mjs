import test from 'node:test';import assert from 'node:assert/strict';
import {CAMERA_PROFILES,cameraFov,cameraBoom,cameraSmoothing} from '../assets/drone/camera-profiles.js';
import {cameraPose} from '../assets/drone/flight.js';import {walkCameraPose} from '../assets/drone/pedestrian.js';import {groundRideCameraPose} from '../assets/drone/physics-gameplay.js';
import {protectFlightCamera,cameraSegmentHit} from '../assets/drone/camera-safety.js';
const pose=(s,mode,index,yaw=0,pitch=0,speed=0)=>mode==='drone'?cameraPose(s,index,yaw,pitch):mode==='walk'?walkCameraPose(s,index,yaw,pitch):groundRideCameraPose(s,mode,index,yaw,pitch,speed);
const modes=['walk','car','bike','cycle','jeep','dirtbike','boat','drone'];
test('mode-specific profile data and actual neutral camera poses agree through complete rotations',()=>{
 const expected={walk:[3.5,1.7],car:[6,2.2],jeep:[6.8,2.8],dirtbike:[4.9,2.15],bike:[4.5,1.8],cycle:[4.1,1.9],boat:[6.5,2.5],drone:[7,3],interior:[2,1.6]};
 for(const [mode,p] of Object.entries(CAMERA_PROFILES)){assert.deepEqual(p.follow,expected[mode]);assert(p.follow[0]>p.close[0]&&p.close[0]>p.eye[0]);}
 for(const mode of modes)for(const index of [0,1,2])for(let i=0;i<=144;i++){
  const s={x:10,y:8,z:-11,yaw:i*Math.PI/36},p=pose(s,mode,index),{distance,height}=cameraBoom(mode,index);
  const forwardX=-Math.sin(s.yaw),forwardZ=-Math.cos(s.yaw),offsetX=p.position[0]-s.x,offsetZ=p.position[2]-s.z;
  assert(Math.abs(offsetX*forwardX+offsetZ*forwardZ-(index===2?distance:-distance))<1e-7);
  assert(Math.abs(p.position[1]-s.y-height)<1e-7);
  const p2=protectFlightCamera({state:s,wanted:p.position,target:p.target,mode,firstPerson:index===2,floorAt:()=>0});
  assert.deepEqual(p2.position,p.position,'free pose changed '+mode+'/'+index);
  assert(p2.hideOwn===(index===2));
 }
});
test('FOV is bounded and class-specific; speed responds without excessive portrait distortion',()=>{
 assert.equal(cameraFov('walk',0),60);assert.equal(cameraFov('car',0),62);assert.equal(cameraFov('car',0,{speed:100}),75);
 assert.equal(cameraFov('bike',0),65);assert.equal(cameraFov('drone',0),65);assert.equal(cameraFov('interior',0),70);
 for(const mode of modes)for(const i of [0,1,2])for(const portrait of [true,false]){
  const slow=cameraFov(mode,i,{portrait}),fast=cameraFov(mode,i,{portrait,speed:100});
  assert(fast>=slow&&fast<=(portrait?80:75));
  assert(cameraBoom(mode,i,100).distance-cameraBoom(mode,i,0).distance<=1.16);
 }
});
test('switch both directions through each view, including boosted ground rides, at 30Hz and 60Hz',()=>{
 for(const mode of modes)for(const hz of [30,60])for(const [from,to] of [[0,1],[1,2],[2,0],[0,2],[2,1],[1,0]]){
  const s={x:0,y:8,z:0,yaw:.8},wanted=pose(s,mode,to,0,0,36);let p=pose(s,mode,from,0,0,36),max=0;
  for(let i=0;i<hz/2;i++){
   const n=protectFlightCamera({state:s,wanted:wanted.position,target:wanted.target,boxes:[],mode,firstPerson:to===2,floorAt:()=>0,previous:p.position,previousTarget:p.target,manualLook:false,smooth:cameraSmoothing(1/hz,{transitioning:true}),transitioning:true});
   max=Math.max(max,Math.hypot(...n.position.map((v,k)=>v-p.position[k])));p=n;
  }
  assert(max<1.4,mode+' oversized step '+max);
  assert(Math.hypot(...p.position.map((v,k)=>v-wanted.position[k]))<.54,mode+' not settled '+from+' -> '+to);
 }
});
test('neutral ride close camera no longer misclassifies profile height as intentional pitch',()=>{
 const s={x:.4,y:0,z:0,yaw:0},wall={minX:-6,maxX:0,minY:0,maxY:10,minZ:-6,maxZ:6};
 for(const mode of ['car','bike','cycle','jeep','dirtbike','boat'])for(const i of [0,1,2]){
  const p=pose(s,mode,i),safe=protectFlightCamera({state:s,wanted:p.position,target:p.target,mode,firstPerson:i===2,floorAt:()=>0,boxes:[wall]});
  const d=safe.target.map((v,k)=>v-safe.position[k]),length=Math.hypot(...d);
  assert(Math.abs(d[1]/length)<.85);assert.equal(cameraSegmentHit(safe.position,safe.position.map((v,k)=>v+d[k]/length*.18),wall,.01),null);
 }
});
