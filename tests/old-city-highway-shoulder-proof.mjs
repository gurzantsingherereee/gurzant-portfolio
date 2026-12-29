// Actual city profile and rendered terrain, shared road grade, both geometry
// budgets. Road graph, forest terrain and gameplay route geometry remain fixed.
import assert from 'node:assert/strict';
import * as T from 'three';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile,createOrganicTerrain,auditOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
import {organicSample} from '../assets/drone/planning/organic-roads.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
import a from '../assets/drone/planning/organic-architecture-data.json' with {type:'json'};
import b from '../assets/drone/planning/organic-backlot-data.json' with {type:'json'};
import m from '../assets/drone/planning/metro-station-ground-protected.json' with {type:'json'};
const plots=a.lots.map(l=>({...l.bounds,y:l.building.y}));for(const l of a.clearanceRemoved||[])plots.splice(l.gradeOrder,0,{...l.bounds,y:l.y});
const opts={plots:[...plots,...b.lots.map(l=>({...l.bounds,y:l.building.y}))],protectedBounds:[...a.fixed,...m]},p=createOrganicTerrainProfile(ORGANIC_CITY,opts);
const affected=ORGANIC_CITY.roads.filter(r=>/^(ring-(east|southeast-east|southeast-south|northeast-east|northeast-west|south)|east-access-(north|south)|south-access-east)$/.test(r.id));
let maxShoulderSlope=0,shoulders=0,minAnalyticClearance=Infinity;
for(const r of affected){for(let d=2;d<r.path.length-2;d+=4){const q=organicSample(r,d);for(const side of [-1,1])for(let e=1;e<35;e+=.8){let f=o=>{const x=q.x+q.dz*side*(q.width/2+o),z=q.z-q.dx*side*(q.width/2+o);return p.waterAt(x,z)?null:p.heightAt(x,z)};const a=f(e),b=f(e+.8);if(a===null||b===null)continue;maxShoulderSlope=Math.max(maxShoulderSlope,Math.abs(a-b)/.8);shoulders++;}
for(const f of [-.48,-.25,0,.25,.48]){const x=q.x+q.dz*q.width*f,z=q.z-q.dx*q.width*f;minAnalyticClearance=Math.min(minAnalyticClearance,q.y-p.heightAt(x,z));}
}}
assert(maxShoulderSlope<1.20,'near-vertical urban highway bank returned: '+maxShoulderSlope);assert(minAnalyticClearance>=.07,'analytic terrain protrudes through road');
const audit=auditOrganicTerrain(p,{step:.8});assert.deepEqual(audit.wetRoadCounts,{});assert.deepEqual(audit.terrainRoadCounts,{});
for(const lite of [true,false]){const scene=new T.Scene(),t=createOrganicTerrain(scene,ORGANIC_CITY,{profile:p,lite});let minMeshClearance=Infinity,meshProbes=0,worst;
 for(const r of affected)for(let d=1;d<r.path.length-1;d+=1.8){const q=organicSample(r,d);for(const f of [-.45,-.25,0,.25,.45]){const x=q.x+q.dz*q.width*f,z=q.z-q.dx*q.width*f,h=grassMeshHeight(t.ground,t.stats.grid,x,z);assert(Number.isFinite(h));const clear=q.y-h;if(clear<minMeshClearance){minMeshClearance=clear;worst={id:r.id,x,z,y:q.y,h}}meshProbes++;}}
 console.log(JSON.stringify({lite,shoulders,maxShoulderSlope,minAnalyticClearance,minMeshClearance,meshProbes,worst,vertices:t.stats.vertices,triangles:t.stats.triangles}));
 // Account for polygonal interpolation at the exact road edge; the near
 // wheel tracks must never encounter a terrain spike through the asphalt.
 assert(minMeshClearance>=-.035,'rendered terrain intersects old highway asphalt '+JSON.stringify(worst));t.dispose();
}
