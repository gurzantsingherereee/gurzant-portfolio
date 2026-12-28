import test from 'node:test';import assert from 'node:assert/strict';
import {planOrganicLandscape} from '../assets/drone/planning/organic-landscape-layout.js';
const terrain={heightAt:(x,z)=>x>40?2:0,waterAt:(x,z,r=0)=>z<-22+r};
const graph={bounds:{minX:-70,maxX:70,minZ:-65,maxZ:65},anchors:[{id:'launch',x:50,z:48}],roads:[{kind:'arterial',width:10,path:{points:[{x:-60,z:0},{x:60,z:0}]},sidewalk:1.8}],pedestrianLinks:[]};
const blockers=[{minX:-25,maxX:-9,minZ:15,maxZ:25}];
const opts={graph,terrain,blockers,railPaths:[{points:[{x:-40,z:-60},{x:-40,z:60}]}]};
test('deterministic dense trees remain off road, water, buildings and track; actual ground heights match',()=>{
 const a=planOrganicLandscape(opts),b=planOrganicLandscape(opts);assert.deepEqual(a,b);assert.ok(a.sites.length>10);
 for(const p of a.sites){assert.ok(Math.abs(p.z)>=6.8+p.radius);assert.ok(Math.abs(p.x+40)>=4.9+p.radius);assert.equal(p.y,terrain.heightAt(p.x,p.z));assert.ok(p.z>=-22+p.radius);assert.ok(Math.hypot(Math.max(-25-p.x,0,p.x+9),Math.max(15-p.z,0,p.z-25))>=p.radius+.35);}
});
