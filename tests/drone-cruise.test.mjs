import test from 'node:test';import assert from 'node:assert/strict';
import {advance,smoothAngle,freshFlight} from '../assets/drone/flight.js';
import {createCruiseTarget,cruiseCommand,CRUISE_MAX_SPEED} from '../assets/drone/drone-cruise.js';
const bounds={minX:-10000,maxX:10000,far:-10000,near:10000,low:2.6,high:3500},floorAt=(x,z)=>Math.max(0,Math.sin(z*.002)*90);
test('real-time simulated cruise climbs first, reaches 500+ km/h, follows terrain and brakes without teleport',()=>{
 let s=freshFlight();const target={x:200,z:-5500,name:'Northern Ridge'},p=createCruiseTarget(s,target,{bounds});assert(p.long);
 let peak=0,minClear=Infinity,steps=0,arrived=false,prior={...s};
 for(let i=0;i<60*180;i++){const q=cruiseCommand(s,p,{floorAt,bounds});assert(q.valid);if(q.arrived){arrived=true;break;}
  s.yaw=smoothAngle(s.yaw,q.yaw,1-Math.exp(-4/60));advance(s,q.input,1/60,{...bounds,low:floorAt(s.x,s.z)+2.6});
  const v=Math.hypot(s.vx,s.vz);peak=Math.max(peak,v);minClear=Math.min(minClear,s.y-floorAt(s.x,s.z));
  assert(Math.hypot(s.x-prior.x,s.z-prior.z)<=CRUISE_MAX_SPEED/60+.03);
  assert(Math.abs(s.roll)<=.601&&Math.abs(s.pitch)<=.621);prior={...s};steps++;
 }
 assert(arrived);assert(peak*3.6>500&&peak<=220.001);assert(minClear>=2.59);assert(Math.hypot(s.x-target.x,s.z-target.z)<2.4);assert(Math.hypot(s.vx,s.vz)<1.7);
 console.log({peakKmh:peak*3.6,simulationSeconds:steps/60,minimumClearance:minClear,arrivalDistance:Math.hypot(s.x-target.x,s.z-target.z)});
});
test('bounded options reject out-of-world points and low altitude command never exceeds safe speed',()=>{
 const s=freshFlight();assert.equal(createCruiseTarget(s,{x:12000,z:0},{bounds}),null);
 assert.equal(createCruiseTarget(s,{x:0,z:0},{bounds}),null);
 const plan=createCruiseTarget(s,{x:4000,z:0},{bounds}),q=cruiseCommand(s,plan,{floorAt:()=>0,bounds:{high:50}});
 assert.equal(q.input.x,0);assert.equal(q.input.z,0);assert.equal(q.targetY,50);assert(q.input.height>0);
});
test('ordinary launch speed remains identical, high speed attitude only clamps the visual bank',()=>{
 const s=freshFlight();for(let i=0;i<240;i++)advance(s,{forward:1,speed:13.5},1/60,{...bounds});
 assert(Math.abs(Math.hypot(s.vx,s.vz)-13.5)<.01);assert(Math.abs(s.pitch+.189)<.01);
 const high={...freshFlight(),y:1000,height:1000};for(let i=0;i<240;i++)advance(high,{forward:1,speed:220},1/60,bounds);
 assert(Math.hypot(high.vx,high.vz)*3.6>790);assert(Math.abs(high.pitch)<=.62);
});
