// Terrain profile regression: exact Float64 signed distances, heights, road and
// walking surfaces for fixed-seed real-city, mountain and shore samples.
// Run on prior source and optimized source, passing --expect=<reported SHA256>.
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {ORGANIC_CITY as plan} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile as P} from '../assets/drone/planning/organic-terrain.js';
const profile=P(plan);
const h=createHash('sha256'),vals=new Float64Array(4);let samples=0;let seed=0x481241df;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const start=performance.now();
for(let i=0;i<50000;i++){
 const region=i%4,x=region===0?-165+rnd()*55:region===1?125+rnd()*220:region===2?-235+rnd()*270:-350+rnd()*800,z=region===0?-100+rnd()*65:region===1?-330+rnd()*580:region===2?-580+rnd()*340:-700+rnd()*1020;
 vals.set([profile.heightAt(x,z),profile.lakeSigned(x,z),profile.riverSigned(x,z),profile.seaSigned(x,z)]);h.update(Buffer.from(vals.buffer));h.update(JSON.stringify([profile.waterAt(x,z),profile.waterAt(x,z,.34),profile.groundMaterialAt(x,z),profile.roadAt(x,z),profile.surfaceAt(x,z)]));samples++;
}
const ms=performance.now()-start,digest=h.digest('hex'),expected=process.argv.find(a=>a.startsWith('--expect='))?.slice(9);if(expected)assert.equal(digest,expected);
console.log(JSON.stringify({digest,samples,ms}));
