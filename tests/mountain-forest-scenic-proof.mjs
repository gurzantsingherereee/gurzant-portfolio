import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {planContinentalHighway} from '../assets/drone/continental-highway.js';
import {mountainForestWeight,mountainForestSlopeSafe} from '../assets/drone/mountain-forest-detail.js';
const base=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),highway=planContinentalHighway(base),profile=highway.profile,scene=new T.Scene(),stream=createContinentalTerrain(scene,{profile,tier:'low'}),p={x:-108,z:-1210,y:profile.heightAt(-108,-1210)+3};
for(let i=0;i<55;i++){stream.prepare(p,{frameToken:i});stream.update(p,{frameToken:i});}
const trees=stream.nearPlannedObstacles(p.x,p.z,64),near=stream.nearObstacles(p.x,p.z,18),plannedNear=stream.nearPlannedObstacles(p.x,p.z,18);
assert(trees.length>45,'wooded approach remains sparse');assert.equal(near.length,plannedNear.length,'no invisible colliders or lost nearby rendered trunks');
let probes=0;
for(const b of trees){const x=(b.minX+b.maxX)/2,z=(b.minZ+b.maxZ)/2;if(mountainForestWeight(x,z)<.08)continue;
 assert(mountainForestSlopeSafe(profile,x,z),'tree on steep terrain');assert(!profile.waterAt(x,z,.5)&&!profile.continentalRoadNear?.(x,z,.50),'tree enters road or water');
 assert(Math.abs(b.minY-profile.heightAt(x,z))<.04,'floating tree roots');probes++;
}
for(const q of highway.sections.filter(q=>q.z<-850))assert.equal(stream.nearObstacles(q.x,q.z,2.5).filter(b=>profile.continentalRoadNear((b.minX+b.maxX)/2,(b.minZ+b.maxZ)/2,.6)).length,0,'road obstructed');
const low=stream.stats.visibleForest;stream.setTier('high');for(let i=55;i<95;i++)stream.update(p,{frameToken:i});const high=stream.stats.visibleForest;
assert.deepEqual(stream.nearPlannedObstacles(p.x,p.z,18).map(b=>b.id).sort(),plannedNear.map(b=>b.id).sort(),'near positions shifted with LOD');
assert(low.draws<23&&high.draws<25&&high.triangles<180000,'bounded instanced scenic forest workloads');
console.log(JSON.stringify({view:p,treesWithin64m:trees.length,clearGroundedTrunkProbes:probes,visibleNear:near.length,low,high,roadObstructions:0}));stream.dispose();
