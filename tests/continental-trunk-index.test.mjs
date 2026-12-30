import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createContinentalTrunkIndex} from '../assets/drone/continental-trunk-index.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
const rand=n=>{let h=Math.imul(n^0x9e3779b9,0x85ebca6b);return ((h^(h>>>13))>>>0)/2**32;},near=(s,x,z,r)=>Math.hypot(x-s.x,z-s.z)<=r+s.radius;
test('ordered candidate index exactly preserves radius contacts, boundaries and large-query fallback',()=>{
 const sites=Array.from({length:1200},(_,i)=>({id:i,x:-280+rand(i*4)*279,z:-1400+rand(i*4+1)*279,radius:.2+rand(i*4+2)*.7}));
 const idx=createContinentalTrunkIndex(sites);assert(idx);
 let old=0,reduced=0;
 for(let i=0;i<4000;i++){const x=-300+rand(i*3+100)*320,z=-1420+rand(i*3+101)*320,r=[.1,.5,2,4,12,24,80,350][i%8];
  const c=idx.candidates(x,z,r);assert.deepEqual(c.filter(s=>near(s,x,z,r)),sites.filter(s=>near(s,x,z,r)));old+=sites.length;reduced+=c.length;}
 assert(reduced<old*.42);console.log({candidateChecksBaseline:old,candidateChecksIndexed:reduced,reduction:1-reduced/old});
});
test('actual North Connector and mountain forest collision/placement queries remain byte-identical across active LOD, movement and unload',()=>{
 const scene=new T.Scene(),base=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),highway=createContinentalHighway(scene,{terrain:base}),net=createCapitalNetwork(scene,{highway}),profile=net.profile;
 const linear=createContinentalTerrain(new T.Scene(),{profile,tier:'low',indexedTrunkQueries:false}),indexed=createContinentalTerrain(new T.Scene(),{profile,tier:'low'});
 const p={x:-90.25,z:-1185,y:profile.heightAt(-90.25,-1185)+1.75};
 function warm(p,frame=0){for(let i=0;i<65;i++){linear.prepare(p,{frameToken:frame+i});linear.update(p,{frameToken:frame+i});indexed.prepare(p,{frameToken:frame+i});indexed.update(p,{frameToken:frame+i});}}
 warm(p);
 const queries=Array.from({length:3000},(_,i)=>({x:p.x+(rand(i*3)-.5)*160,z:p.z+(rand(i*3+1)-.5)*160,r:[.5,1.2,2,4,5,9,12,18,24,80][i%10]}));
 for(const q of queries){assert.deepEqual(indexed.nearObstacles(q.x,q.z,q.r),linear.nearObstacles(q.x,q.z,q.r));assert.deepEqual(indexed.nearPlannedObstacles(q.x,q.z,q.r),linear.nearPlannedObstacles(q.x,q.z,q.r));}
 function bench(layer){const t=performance.now();let hits=0;for(let j=0;j<4;j++)for(const q of queries){hits+=layer.nearObstacles(q.x,q.z,q.r).length;hits+=layer.nearPlannedObstacles(q.x,q.z,q.r).length;}return{ms:performance.now()-t,hits};}
 bench(linear);bench(indexed);const a=[],b=[];for(let i=0;i<3;i++){a.push(bench(linear));b.push(bench(indexed));}assert.equal(a[0].hits,b[0].hits);const median=arr=>arr.map(x=>x.ms).sort((a,b)=>a-b)[1];
 console.log({trees:linear.stats.trees,realQueriesPerSample:queries.length*8,linearMedianMs:median(a),indexedMedianMs:median(b),speedRatio:median(a)/median(b),hits:a[0].hits});
 indexed.setTier('high');linear.setTier('high');const moved={...p,x:p.x-46,z:p.z-74};moved.y=profile.heightAt(moved.x,moved.z)+2;warm(moved,1000);
 for(const q of queries.slice(0,400)){assert.deepEqual(indexed.nearObstacles(q.x,q.z,q.r),linear.nearObstacles(q.x,q.z,q.r));assert.deepEqual(indexed.nearPlannedObstacles(q.x,q.z,q.r),linear.nearPlannedObstacles(q.x,q.z,q.r));}
 linear.update({x:0,z:0,y:3});indexed.update({x:0,z:0,y:3});assert.equal(indexed.stats.loaded,0);assert.deepEqual(indexed.nearPlannedObstacles(p.x,p.z,24),[]);assert.deepEqual(indexed.nearObstacles(p.x,p.z,24),[]);
 indexed.dispose();linear.dispose();net.dispose();highway.dispose();
});
