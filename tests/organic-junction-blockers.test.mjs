import assert from 'node:assert/strict';import test from 'node:test';
import {createJunctionBlockerQuery} from '../assets/drone/planning/organic-roads.js';
const legacy=(boxes,q)=>boxes.some(o=>q.x>o.minX&&q.x<o.maxX&&q.z>o.minZ&&q.z<o.maxZ&&q.y>o.minY-.02&&q.y<o.maxY+.02);
test('junction broad phase returns exactly legacy strict vertical/planar tests, including cell boundaries and large bounds',()=>{
 let seed=1234;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296,boxes=[];
 for(let i=0;i<800;i++){const x=rand()*1000-500,z=rand()*1000-500,y=rand()*10-2;boxes.push({minX:x,maxX:x+rand()*12,minZ:z,maxZ:z+rand()*12,minY:y,maxY:y+rand()*8});}
 boxes.push({minX:-16,maxX:16,minZ:-16,maxZ:16,minY:2,maxY:3},{minX:-12000,maxX:12000,minZ:300,maxZ:340,minY:10,maxY:15},{minX:-Infinity,maxX:Infinity,minZ:100,maxZ:101,minY:0,maxY:1});
 const fast=createJunctionBlockerQuery(boxes);
 for(let i=0;i<25000;i++){const q={x:rand()*1200-600,z:rand()*1200-600,y:rand()*20-4};assert.equal(fast(q),legacy(boxes,q));}
 for(const b of boxes.slice(-3))for(const x of [b.minX,b.maxX,(b.minX+b.maxX)/2,0])for(const z of [b.minZ,b.maxZ,(b.minZ+b.maxZ)/2])for(const y of [b.minY-.02,b.minY,b.maxY,b.maxY+.02]){const q={x,y,z};assert.equal(fast(q),legacy(boxes,q));}
});
