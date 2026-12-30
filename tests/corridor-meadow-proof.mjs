import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrainProfile,createOrganicTerrain} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {execFileSync} from 'node:child_process';
import {writeFileSync,unlinkSync,existsSync} from 'node:fs';
const baseline=new URL('../assets/drone/planning/continental-terrain-before.js',import.meta.url);
if(existsSync(baseline))throw Error('Remove temporary baseline module first');
writeFileSync(baseline,execFileSync('git',['show','dc0b8104f04f8d92e998d841fe97c6b287f30c40:assets/drone/planning/continental-terrain.js']));
process.on('exit',()=>unlinkSync(baseline));
const {createContinentalTerrain:before}=await import(baseline.href);
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createWestHarvestCorridor} from '../assets/drone/west-harvest-corridor.js';
import {createServer} from 'vite';
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
const {planWestRidgeMarket}=await server.ssrLoadModule('/assets/drone/west-ridge-market.js');
import {createSylvanWestbankRoad} from '../assets/drone/sylvan-westbank-road.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createCedarJunction} from '../assets/drone/cedar-junction.js';
import {createCountryCorridor} from '../assets/drone/country-corridor.js';
import {createEastReachCorridor} from '../assets/drone/east-reach-corridor.js';
import {corridorMeadowWeight} from '../assets/drone/corridor-meadow.js';
const scene=new T.Scene(),p=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:p,lite:true}),hw=createContinentalHighway(scene,{terrain:createContinentalProfile(p,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground}),west=createWestHarvestCorridor(scene,{base:hw.profile,highway:hw}),market=planWestRidgeMarket(west),sylvan=createSylvanWestbankRoad(scene,{base:market.profile,market,existingWest:west,oldSolids:market.solids}),capital=createCapitalNetwork(scene,{highway:hw}),cedar=createCedarJunction(scene,{base:capital}),first=createCountryCorridor(scene,{base:cedar.profile,cedar}),east=createEastReachCorridor(scene,{base:first.profile,existing:first});
assert(sylvan&&east);let probes=0,totalUnder=0,totalChanged=0;
for(const [route,targets] of [[sylvan,[.1,.43,.68,.92]],[east,[.12,.45,.75,.96]]]){
 const a=new T.Scene(),b=new T.Scene(),old=before(a,{profile:route.profile,tier:'medium'}),next=createContinentalTerrain(b,{profile:route.profile,tier:'medium'});
 for(const t of targets){const row=route.sections[Math.floor(route.sections.length*t)],pos={x:row.x,z:row.z,y:route.profile.heightAt(row.x,row.z)+3};
  assert(corridorMeadowWeight(pos.x,pos.z)>.5);
  for(let i=0;i<105;i++){old.update(pos);next.update(pos);if(!old.stats.pending&&!next.stats.pending)break;}
  const gather=layer=>{const m=new Map();layer.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)'||o.name==='Continental water surface')m.set(o.parent.name+o.name,o.geometry)});return m};
  const g=gather(old),h=gather(next);assert.equal(g.size,h.size);let changed=0;
  for(const [key,v] of g){const w=h.get(key);assert(w);for(const k of ['position','normal','uv'])if(v.attributes[k])assert.deepEqual(v.attributes[k].array,w.attributes[k].array);assert.deepEqual(v.index?.array,w.index?.array);if(v.attributes.color&&!v.attributes.color.array.every((x,i)=>x===w.attributes.color.array[i]))changed++;}
  assert.deepEqual(old.nearPlannedObstacles(pos.x,pos.z,200),next.nearPlannedObstacles(pos.x,pos.z,200));assert.deepEqual(old.nearObstacles(pos.x,pos.z,100),next.nearObstacles(pos.x,pos.z,100));
  b.updateMatrixWorld(true);const ray=new T.Raycaster(),terrain=[];next.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')terrain.push(o)});let checked=0;next.root.traverse(o=>{if(o.name==='Continental forest fern under leaf'||o.name==='Continental forest shrub under leaf'||o.name==='Corridor dry verge grass clumps'){for(let i=0;i<o.count;i++){const m=new T.Matrix4(),v=new T.Vector3();o.getMatrixAt(i,m);v.setFromMatrixPosition(m);assert(!route.profile.waterAt(v.x,v.z,.5));assert(!route.profile.continentalRoadNear(v.x,v.z,2.5));assert(!route.profile.capitalDevelopmentNear(v.x,v.z,3));ray.set(new T.Vector3(v.x,v.y+30,v.z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(terrain,false)[0];assert(hit&&Math.abs(hit.point.y-v.y+(o.name==='Corridor dry verge grass clumps'?.006:0))<.002);checked++;}}});
  console.log(JSON.stringify({x:pos.x,z:pos.z,biome:route.profile.continentSample(pos.x,pos.z).biome,changedTiles:changed,before:old.stats.visibleForest,after:next.stats.visibleForest,checked}));assert(next.stats.visibleForest.under<=65);totalChanged+=changed;totalUnder+=checked;probes++;
 }
 const q=route.sections[Math.floor(route.sections.length*.74)],p={x:q.x,z:q.z,y:route.profile.heightAt(q.x,q.z)+2};next.setTier('high');for(let i=0;i<150;i++){next.update(p);if(!next.stats.pending)break;}assert(next.stats.corridorCover.active>0&&next.stats.corridorCover.active<=800&&next.stats.corridorCover.draws===1);const high=next.stats.corridorCover;next.setOrigin(70000,-10000);next.update(p);assert.deepEqual(next.stats.corridorCover,high);next.setTier('low');assert.equal(next.stats.corridorCover.active,0);next.update(p);assert.equal(next.stats.corridorCover.triangles,0);old.dispose();next.dispose();
}
assert(totalChanged>0&&totalUnder>0);console.log({probes,totalUnder,totalChanged});
await server.close();
