import test from 'node:test';
import assert from 'node:assert/strict';
import {createBoatWaterQuery,SMALL_LAUNCH,marinaBoatObstacles} from '../assets/drone/boat-navigation.js';
const t={waterAt(x,z){return x<6&&Math.abs(z)<12?{level:0,kind:'river'}:null},heightAt(x,z){return x<4.7?-2:-.12}};
const box=(id,minX,maxX,minY,maxY,minZ,maxZ)=>({id,minX,maxX,minY,maxY,minZ,maxZ});
test('full virtual hull rejects land, thin shoals, boundaries and body/turn overlap',()=>{
 const q=createBoatWaterQuery({terrain:t,bounds:{minX:-10,maxX:10,minZ:-15,maxZ:15}});
 assert(q.inspect({x:0,z:0,yaw:0}).ok);
 assert.equal(q.inspect({x:4,z:0,yaw:0}).why,'shoal');
 assert.equal(q.inspect({x:5.9,z:0,yaw:0}).why,'shoal');
 assert.equal(q.inspect({x:-9.4,z:0,yaw:0}).why,'boundary');
 // Turning a 4.2m craft in a narrow boundary cannot push the bow out of bounds.
 const turn=q.sweep({x:-8.7,z:0,yaw:0},{x:-8.7,z:0,yaw:Math.PI/2});
 assert(!turn.ok);assert.equal(turn.blocked.why,'boundary');
});
test('real clearance distinguishes high bridge, low underside, underwater support and mid-sweep collider',()=>{
 const high=box('high-deck',-5,5,3,3.58,-1,1),low=box('low-deck',-5,5,.25,.83,-1,1),pillar=box('pier',-.35,.35,-3,3,-.20,.2);
 assert(createBoatWaterQuery({terrain:t,queryBoxes:()=>[high]}).inspect({x:0,z:0,yaw:0}).ok);
 assert.equal(createBoatWaterQuery({terrain:t,queryBoxes:()=>[low]}).inspect({x:0,z:0,yaw:0}).why,'overhead');
 const q=createBoatWaterQuery({terrain:t,queryBoxes:()=>[pillar]});
 const s=q.sweep({x:0,z:-8,yaw:Math.PI},{x:0,z:8,yaw:Math.PI});assert(!s.ok);assert.equal(s.blocked.obstacle,'pier');assert(s.pose.z<-2.1);
 assert.equal(createBoatWaterQuery({terrain:t,ceilingAt:()=>.5}).inspect({x:0,z:0,yaw:0}).why,'overhead');
});
test('dock has real collision slab; water changes are physical and must not snap onto a road',()=>{
 const docks=marinaBoatObstacles([{minX:-5,maxX:1,z:0,width:2.1}],-.35);
 assert.deepEqual(docks[0],{id:'marina-pontoon-0',minX:-5,maxX:1,minZ:-1.05,maxZ:1.05,minY:-.19999999999999998,maxY:.08000000000000002});
 assert.equal(createBoatWaterQuery({terrain:t,queryBoxes:()=>docks}).inspect({x:-3,z:0,yaw:0}).why,'solid');
 const discontinuity={waterAt(x){return{kind:'river',level:x<0?0:1}},heightAt(){return -3}};
 assert.equal(createBoatWaterQuery({terrain:discontinuity}).inspect({x:0,z:0,yaw:0}).why,'water-level-discontinuity');
});
