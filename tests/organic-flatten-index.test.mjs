import {test} from 'node:test';import assert from 'node:assert/strict';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import architecture from '../assets/drone/planning/organic-architecture-data.json' with {type:'json'};
import backlot from '../assets/drone/planning/organic-backlot-data.json' with {type:'json'};
import metro from '../assets/drone/planning/metro-station-ground-protected.json' with {type:'json'};
const graded=architecture.lots.map(l=>({...l.bounds,y:l.building.y}));for(const l of architecture.clearanceRemoved||[])graded.splice(l.gradeOrder,0,{...l.bounds,y:l.y});
const plots=[...graded,...backlot.lots.map(l=>({...l.bounds,y:l.building.y}))],protectedBounds=[...architecture.fixed,...metro],opts={plots,protectedBounds};
const indexed=createOrganicTerrainProfile(ORGANIC_CITY,opts),baseline=createOrganicTerrainProfile(ORGANIC_CITY,{...opts,indexedFlatten:false});
const pts=[];for(let z=-730;z<=730;z+=8.7)for(let x=-730;x<=730;x+=8.1)pts.push([x,z]);
for(const b of [...plots,...protectedBounds])for(const dx of [-5,-4.9999,-.001,0,.001,4.9999,5])for(const dz of [-5,-4.9999,0,.001,4.9999,5])pts.push([b.minX+dx,b.minZ+dz],[b.maxX+dx,b.maxZ+dz]);
test('complete actual flatten survey exact source-order height, including overlapping plot edges and 5m cutoff',()=>{
 let before=0,after=0;const a=[],b=[];
 const run=(p,out)=>{const t=performance.now();for(const [x,z] of pts)out.push(p.heightAt(x,z));return performance.now()-t;};
 before=run(baseline,a);after=run(indexed,b);assert.deepEqual(b,a);assert(a.every(Number.isFinite));console.log({pads:plots.length+protectedBounds.length+4,points:pts.length,exact:true,exhaustiveMs:before,indexedMs:after});
 for(const [x,z] of pts.filter((_,i)=>i%71===0)){assert.deepEqual(indexed.waterAt(x,z,.34),baseline.waterAt(x,z,.34));assert.deepEqual(indexed.surfaceAt(x,z),baseline.surfaceAt(x,z));assert.deepEqual(indexed.roadAt(x,z),baseline.roadAt(x,z));}
});
